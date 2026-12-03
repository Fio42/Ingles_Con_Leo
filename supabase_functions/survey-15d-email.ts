// ============================================================
// Inglés con Leo — Edge Function: survey-15d-email
//
// Manda UNA encuesta corta a cada miembro que lleva entre 15 y 22
// días pagando (SURVEY_MIN_DAYS / SURVEY_MAX_DAYS abajo), para
// preguntarle qué tan útil le ha parecido la membresía y qué le
// gustaría que mejoráramos. Nunca se manda dos veces a la misma
// persona (queda marcado en profiles.survey_15d_sent_at).
//
// No es una plataforma nueva de emails: reutiliza exactamente el
// mismo Resend y el mismo remitente (hola@inglesconleo.com) que ya
// usan los webhooks de pago y upgrade-nudge-emails.ts.
//
// Cómo se ejecuta sola: no la llama el navegador de nadie. La
// dispara el Cron de Supabase (pg_cron + pg_net) una vez por hora,
// según el SQL que está en supabase_schema.sql.
//
// El correo trae un link a https://inglesconleo.com/encuesta.html?t=TOKEN
// con un token al azar y único por persona (no hace falta que
// inicie sesión para responder). Ese token se guarda en
// profiles.survey_15d_token y lo valida submit-survey.ts cuando
// llega la respuesta.
//
// Revisa is_member justo antes de mandar cada correo (no antes), así
// que si alguien cancela justo antes de que le toque, no le llega.
//
// Variables de entorno (Supabase -> Edge Functions -> Secrets):
//   SUPABASE_URL               (ya viene puesta sola)
//   SUPABASE_SERVICE_ROLE_KEY  la "service_role" key. Si ya la usas
//                              en los webhooks de pago, es la misma.
//   RESEND_API_KEY             la misma que ya usan los webhooks de
//                              pago para el correo de bienvenida.
// ============================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')!
// Correos de marketing (no criticos): si existe el secreto MARKETING_MAIL_URL (la funcion mail-relay),
// salen por ese relevo (hoy Brevo) y NO gastan el cupo diario de Resend (100 al dia en el plan gratis),
// que queda reservado para contrasena, pagos y bienvenida de miembros. Sin el secreto, todo sigue igual.
// Revertir: borrar el secreto MARKETING_MAIL_URL en Supabase.
const MARKETING_MAIL_URL = (Deno.env.get('MARKETING_MAIL_URL') ?? '').startsWith('https://') ? Deno.env.get('MARKETING_MAIL_URL')! : 'https://api.resend.com/emails'

const FROM_EMAIL = 'Inglés con Leo <hola@inglesconleo.com>'
const REPLY_TO_EMAIL = 'inglesconleoreal@gmail.com'
const SURVEY_URL_BASE = 'https://inglesconleo.com/encuesta.html'

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

// Solo el Cron puede llamar esta función (2026-10-01): manda el header
// x-internal-secret con la llave 'internal_functions_secret' de Supabase
// Vault, revisada con public.internal_secret_ok (solo service_role).
async function internalSecretOk(secret: string | null): Promise<boolean> {
  if (!secret) return false
  // Reintenta si la consulta falla (p. ej. "JWT issued at future" al
  // arrancar con el reloj un poco adelantado). Una llave mala no falla:
  // devuelve false y se rechaza de inmediato.
  for (let intento = 1; intento <= 3; intento++) {
    const { data, error } = await supabase.rpc('internal_secret_ok', { p_secret: secret })
    if (!error) return data === true
    console.error(`Error revisando la llave interna (intento ${intento}):`, error)
    if (intento < 3) await new Promise((r) => setTimeout(r, 1000))
  }
  return false
}

const SURVEY_MIN_DAYS = 15
const SURVEY_MAX_DAYS = 22 // ventana de seguridad: si el Cron dejó de
                            // correr por unos días, esto evita mandar
                            // la encuesta semanas tarde. Fuera de esta
                            // ventana, simplemente no se manda.

const CLAIM_LEASE_MINUTES = 15
const MAX_PER_RUN = 200 // tope de correos por corrida, por si acaso

// Ventana horaria (ajustado 2026-09-25 por pedido de Leo), misma
// idea que en upgrade-nudge-emails.ts: 8am-9pm hora de Cancún es la
// ventana preferida, pero no es candado duro (una encuesta que quede
// lista a las 10-11pm sale normal). Lo único que sí se bloquea de
// verdad es la madrugada (1am-7:59am hora de Cancún); la ventana de
// elegibilidad de esta encuesta es de 7 días (15-22 días de
// membresía), así que no hay ningún riesgo de perdérsela por esperar
// a la siguiente pasada del Cron. América/Cancún es UTC-5 todo el
// año, sin horario de verano.
const CANCUN_UTC_OFFSET_HOURS = -5
const BLOCKED_HOUR_LOCAL_START = 1 // 1:00am hora de Cancún
const BLOCKED_HOUR_LOCAL_END = 7 // hasta las 7:59am hora de Cancún
function isGoodSendHour(now: number): boolean {
  const utcHour = new Date(now).getUTCHours()
  const localHour = (utcHour + CANCUN_UTC_OFFSET_HOURS + 24) % 24
  const isMadrugada = localHour >= BLOCKED_HOUR_LOCAL_START && localHour <= BLOCKED_HOUR_LOCAL_END
  return !isMadrugada
}

Deno.serve(async (req: Request) => {
  if (!(await internalSecretOk(req.headers.get('x-internal-secret')))) {
    return json({ ok: false, error: 'unauthorized' }, 401)
  }
  try {
    // Modo manual (uso puntual desde el botón "Test" de Supabase, NO lo
    // usa el Cron): si el cuerpo trae "manual_emails", manda la encuesta
    // SOLO a esos correos exactos, sin mirar la ventana de días de más
    // abajo. Sigue revisando is_member=true antes de mandarla, y sigue
    // marcando survey_15d_sent_at, para que el Cron normal no la vuelva
    // a mandar después. Si el cuerpo viene vacío (así lo manda el Cron),
    // esto no hace nada y sigue el modo automático normal.
    try {
      const body = await req.json()
      if (body && Array.isArray(body.manual_emails) && body.manual_emails.length) {
        let sentManual = 0
        for (const email of body.manual_emails) {
          if (typeof email !== 'string' || !email) continue
          const { data: prof } = await supabase.from('profiles').select('id, is_member, survey_15d_sent_at').eq('email', email).maybeSingle()
          if (!prof || !prof.is_member) continue
          const didSend = await sendSurveyIfStillEligible(prof.id, email, true)
          if (didSend) sentManual++
        }
        return json({ ok: true, manual: true, sentManual }, 200)
      }
    } catch (_e) {
      // Sin cuerpo JSON (o vacío): seguimos con el modo automático normal.
    }

    const now = Date.now()
    const from = new Date(now - SURVEY_MAX_DAYS * 86400000).toISOString()
    const to = new Date(now - SURVEY_MIN_DAYS * 86400000).toISOString()

    const { data: candidates, error } = await supabase
      .from('profiles')
      .select('id, email, member_since')
      .eq('is_member', true)
      .is('survey_15d_sent_at', null)
      .is('email_opt_out_at', null)
      .eq('email_invalid', false)
      .or(notPausedFilter())
      .gte('member_since', from)
      .lte('member_since', to)
      .order('member_since', { ascending: true })
      .limit(MAX_PER_RUN)
    if (error) console.error('Error buscando candidatos para la encuesta:', error)

    let sent = 0
    if (isGoodSendHour(now)) {
      for (const p of candidates || []) {
        const didSend = await sendSurveyIfStillEligible(p.id, p.email)
        if (didSend) sent++
      }
    }

    return json({ ok: true, sent }, 200)
  } catch (e) {
    console.error(e)
    return json({ ok: false }, 200)
  }
})

// Revisa is_member EN ESTE MOMENTO (no el valor que traía la lista de
// candidatos) y, si sigue siendo miembro, genera un token al azar,
// manda el correo con el link de la encuesta, y marca que ya se le
// mandó (para no repetirlo nunca).
// Pausa por rebote no permanente: la pone la base de datos por DIRECCION de correo, sin vencimiento (9999-12-31).
// Reversible: delete from email_suppressions where email = ... NO afecta el
// acceso a la academia ni la recuperacion de contrasena ni los avisos de cobro.
function isEmailPaused(row: { email_paused_until?: string | null } | null | undefined): boolean {
  const t = row && row.email_paused_until ? Date.parse(row.email_paused_until) : NaN
  return Number.isFinite(t) && t > Date.now()
}
const notPausedFilter = () => `email_paused_until.is.null,email_paused_until.lt.${new Date().toISOString()}`

async function sendSurveyIfStillEligible(userId: string, email: string | null, manual: boolean = false): Promise<boolean> {
  if (!email) return false
  const { data: fresh } = await supabase
    .from('profiles')
    .select('is_member, email_opt_out_at, survey_15d_sent_at, survey_15d_token, email_invalid, email_paused_until, last_marketing_email_at')
    .eq('id', userId)
    .maybeSingle()
  if (!fresh || !fresh.is_member) return false
  if (fresh.email_opt_out_at) return false // se dio de baja de los correos
  if (fresh.email_invalid) return false // rebotó o marcó spam: no se le escribe más
  if (isEmailPaused(fresh)) return false // pausa temporal por rebote no permanente (reversible)
  if (fresh.survey_15d_sent_at) return false // ya se mandó

  // Si ya había un token de un intento anterior que quedó a medias, se
  // reutiliza: así, aunque el correo anterior sí hubiera salido, su link
  // sigue funcionando.
  const token = fresh.survey_15d_token || crypto.randomUUID()
  const surveyUrl = `${SURVEY_URL_BASE}?t=${token}`

  // Reserva con "lease" (auditoría 2026-09-30): survey_15d_claimed_at
  // marca "alguien está mandando esta encuesta ahora". Solo UNA ejecución
  // logra la reserva. Si el envío falla, se libera en el acto. Si el
  // proceso muriera a media operación, la reserva caduca sola a los
  // CLAIM_LEASE_MINUTES y el Cron (cada hora) lo reintenta: nunca queda
  // bloqueada para siempre ni se pierde la encuesta. survey_15d_sent_at
  // solo se escribe al confirmar el envío.
  const leaseCutoff = new Date(Date.now() - CLAIM_LEASE_MINUTES * 60000).toISOString()
  const { data: reclamado, error: claimError } = await supabase
    .from('profiles')
    .update({ survey_15d_claimed_at: new Date().toISOString(), survey_15d_token: token })
    .eq('id', userId)
    .is('survey_15d_sent_at', null)
    .or(`survey_15d_claimed_at.is.null,survey_15d_claimed_at.lt.${leaseCutoff}`)
    .select('id')
  if (claimError) {
    console.error(`Error reservando la encuesta para ${userId}:`, claimError)
    return false
  }
  if (!reclamado || !reclamado.length) return false

  // Freno global compartido con upgrade-nudge-emails (2026-10-08): máx. 1
  // correo no transaccional por usuario cada 24h. Si otro correo tomó el
  // lugar, la encuesta se pospone (el Cron de cada hora la reintenta).
  let slotIso: string | null = null
  if (!manual) {
    slotIso = new Date().toISOString()
    const slotCutoff = new Date(Date.now() - (24 * 60 - 15) * 60000).toISOString()
    const { data: slot } = await supabase
      .from('profiles')
      .update({ last_marketing_email_at: slotIso })
      .eq('id', userId)
      .or(`last_marketing_email_at.is.null,last_marketing_email_at.lt.${slotCutoff}`)
      .select('id')
    if (!slot || !slot.length) {
      await supabase.from('profiles').update({ survey_15d_claimed_at: null }).eq('id', userId)
      return false
    }
  }

  let okToSend = false
  try {
    okToSend = await sendViaResend(email, 'Tu opinión sobre Inglés con Leo es importante para mí', htmlEncuesta(surveyUrl))
  } catch (e) {
    console.error('Error inesperado mandando la encuesta:', e)
  }
  if (!okToSend) {
    await supabase.from('profiles').update({ survey_15d_claimed_at: null }).eq('id', userId)
    if (slotIso) {
      await supabase.from('profiles').update({ last_marketing_email_at: fresh.last_marketing_email_at ?? null }).eq('id', userId).eq('last_marketing_email_at', slotIso)
    }
    return false
  }
  const { error } = await supabase
    .from('profiles')
    .update({ survey_15d_sent_at: new Date().toISOString(), survey_15d_claimed_at: null })
    .eq('id', userId)
  if (error) console.error(`Error marcando survey_15d_sent_at para ${userId}:`, error)
  return true
}

async function sendViaResend(to: string, subject: string, html: string): Promise<boolean> {
  try {
    const res = await fetch(MARKETING_MAIL_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'x-mail-flow': 'marketing',
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [to],
        reply_to: REPLY_TO_EMAIL,
        subject,
        html,
      }),
    })
    if (!res.ok) {
      const detalle = await res.text()
      console.error('Error mandando correo con Resend:', detalle)
      return false
    }
    return true
  } catch (e) {
    console.error('Error mandando correo con Resend:', e)
    return false
  }
}

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function htmlEncuesta(surveyUrl: string): string {
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>¿Cómo va tu experiencia con Inglés con Leo?</title>
<style>
@media (max-width:600px){ .icl-card{padding:26px 20px !important;} .icl-h1{font-size:22px !important;} }
@media (prefers-color-scheme: dark){ .icl-bg{background-color:#0B0F19 !important;} .icl-card{background-color:#151A26 !important; border-color:#2A3142 !important;} .icl-text{color:#E7E9EF !important;} .icl-h1{color:#FFFFFF !important;} .icl-muted{color:#A3AAB8 !important;} .icl-box{background-color:#1C2440 !important;} }
</style></head>
<body style="margin:0; padding:0; background-color:#F2F3F5;">
<div style="display:none; max-height:0; overflow:hidden; opacity:0; color:transparent;">Tu opinión es fundamental para seguir mejorando Inglés con Leo.&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="icl-bg" bgcolor="#F2F3F5" style="background-color:#F2F3F5;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
<tr><td bgcolor="#0B0F19" style="background-color:#0B0F19; border-radius:14px 14px 0 0; padding:18px 28px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td valign="middle" width="44"><img src="https://inglesconleo.com/logo.png" width="44" height="44" alt="Leo" style="display:block; font-family:Arial, Helvetica, sans-serif; font-size:11px; color:#0B0F19; width:44px; height:44px; border:0; border-radius:22px; background-color:#FFFFFF;"></td>
<td valign="middle" style="padding-left:12px; font-family:Arial, Helvetica, sans-serif;"><span style="font-size:17px; font-weight:bold; color:#FFFFFF;">Inglés con Leo</span><br><span style="font-size:12px; color:#9DB0FF;">Academia de inglés &middot; Método Leo</span></td>
</tr></table></td></tr>
<tr><td height="4" bgcolor="#3554F0" style="background-color:#3554F0; height:4px; font-size:0; line-height:0;">&nbsp;</td></tr>
<tr><td class="icl-card" bgcolor="#FFFFFF" style="background-color:#FFFFFF; padding:34px 34px 30px; border:1px solid #E4E6EB; border-top:0; border-radius:0 0 14px 14px;">
<p class="icl-text" style="margin:0 0 6px; font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#1B2333;">¡Hola!</p><h1 class="icl-h1" style="margin:0 0 18px; font-family:Arial, Helvetica, sans-serif; font-size:24px; line-height:1.3; color:#0B0F19;">¿Cómo va tu experiencia con Inglés con Leo?</h1><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">Ya llevas un par de semanas en la academia. Tu experiencia con Inglés con Leo es muy importante para mí. Tus comentarios me permiten identificar qué funciona y qué podemos mejorar para ofrecerte una mejor experiencia de aprendizaje.</p><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">Son solo 3 preguntas rápidas y un espacio para lo que quieras contarme.</p><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:10px auto 26px;"><tr><td align="center" bgcolor="#3554F0" style="background-color:#3554F0; border-radius:10px;"><a href="${surveyUrl}" style="display:inline-block; padding:15px 32px; font-family:Arial, Helvetica, sans-serif; font-size:16px; font-weight:bold; line-height:1.2; color:#FFFFFF; text-decoration:none; border-radius:10px;">Responder la encuesta &rarr;</a></td></tr></table><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333; font-size:13px; color:#6B7280;">No necesitas iniciar sesión: el enlace es personal y ya sabe quién eres.</p><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">Gracias por ayudarme a mejorar la academia.</p><p class="icl-text" style="margin:22px 0 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.4; color:#1B2333;"><strong>Profe Leo</strong><br><span class="icl-muted" style="font-size:13px; color:#6B7280;">Fundador de Inglés con Leo</span></p>
</td></tr>
<tr><td align="center" class="icl-muted" style="padding:16px 18px 0; font-family:Arial, Helvetica, sans-serif; font-size:12px; line-height:1.6; color:#8A909C;">Recibes este correo porque eres miembro de Inglés con Leo.</td></tr>
</table></td></tr></table>
</body></html>`
}
