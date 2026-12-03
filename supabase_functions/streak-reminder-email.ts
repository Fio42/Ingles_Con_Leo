// ============================================================
// Inglés con Leo — Edge Function: streak-reminder-email
//
// Manda un correo a los miembros que practicaron AYER (así que
// tienen una racha activa) pero todavía NO han practicado HOY,
// para avisarles antes de que se les rompa la racha.
//
// Cómo se ejecuta sola: no la llama el navegador de nadie. La
// dispara el Cron de Supabase (pg_cron + pg_net) una vez al día,
// según el SQL que está en supabase_schema.sql, a las 13:00 UTC
// (8am hora de Cancún/Quintana Roo, UTC-5). Revisado 2026-09-25
// junto con el resto de correos automáticos (pedido de Leo de evitar
// mandar de noche/madrugada): esta ya cae dentro de la ventana buena
// (8am-9pm hora de Cancún) porque solo corre una vez al día a una
// hora fija, así que no necesitó ningún cambio.
//
// Sobre las zonas horarias (importante): "hoy" y "ayer" aquí se
// calculan usando la hora de México (UTC-6, México ya no usa
// horario de verano desde 2022), no la hora de cada usuario. Para
// la mayoría de tu audiencia (México y Latinoamérica) esto es
// correcto o casi correcto; para alguien en una zona horaria muy
// distinta, el aviso podría llegar un poco "adelantado" o
// "atrasado" cerca de la medianoche. No es perfecto, pero es
// suficiente para este caso, igual que las ventanas de seguridad
// de upgrade-nudge-emails.ts.
//
// No manda nada dos veces el mismo día: usa la columna
// streak_reminder_last_sent (fecha) en profiles.
//
// Reutiliza exactamente el mismo Resend y el mismo remitente
// (hola@inglesconleo.com) que ya usan los demás correos del sitio.
//
// Variables de entorno (Supabase -> Edge Functions -> Secrets):
//   SUPABASE_URL               (ya viene puesta sola)
//   SUPABASE_SERVICE_ROLE_KEY  la "service_role" key, la misma que
//                              ya usan los demás correos automáticos.
//   RESEND_API_KEY             la misma que ya usan los demás
//                              correos del sitio.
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

// ---- Baja de correos (ver email-unsubscribe.ts) ----
// Misma firma que en email-unsubscribe.ts: si cambias una, cambia las
// dos (y la de streak-reminder-email.ts).
const UNSUB_PAGE = 'https://inglesconleo.com/baja.html'
async function unsubToken(userId: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(SUPABASE_SERVICE_ROLE_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode('unsub:' + userId)))
  return Array.from(sig).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32)
}
async function unsubLinks(userId: string): Promise<{ page: string; oneClick: string }> {
  const t = await unsubToken(userId)
  const qs = `u=${encodeURIComponent(userId)}&t=${t}`
  return {
    page: `${UNSUB_PAGE}?${qs}`,
    oneClick: `${SUPABASE_URL}/functions/v1/email-unsubscribe?${qs}`,
  }
}

// México (la mayoría de la audiencia) es UTC-6 todo el año.
const MEXICO_UTC_OFFSET_HOURS = -6
const TIME_BUDGET_MS = 100_000
const CLAIM_LEASE_MINUTES = 15

Deno.serve(async (req: Request) => {
  if (!(await internalSecretOk(req.headers.get('x-internal-secret')))) {
    return json({ ok: false, error: 'unauthorized' }, 401)
  }
  try {
    const now = new Date(Date.now() + MEXICO_UTC_OFFSET_HOURS * 3600_000)
    const todayStr = now.toISOString().slice(0, 10)
    const yesterday = new Date(now)
    yesterday.setUTCDate(yesterday.getUTCDate() - 1)
    const yesterdayStr = yesterday.toISOString().slice(0, 10)

    // Quiénes practicaron ayer (posible racha activa) y quiénes ya
    // practicaron hoy (a esos no hace falta avisarles). Se leen TODAS
    // las filas por páginas (auditoría 2026-09-30): Supabase corta
    // cualquier consulta en 1000 filas y aquí hay varias sesiones por
    // persona, así que sin paginar, con suficiente actividad, algunos
    // miembros con racha nunca entraban en la lista.
    const practicedYesterday = await fetchUserIdsForDate(yesterdayStr)
    const practicedToday = await fetchUserIdsForDate(todayStr)
    if (!practicedYesterday || !practicedToday) {
      console.error('Error buscando quién practicó ayer/hoy')
      return json({ ok: false }, 200)
    }

    const yaHoy = new Set(practicedToday)
    const candidatos = Array.from(new Set(practicedYesterday)).filter((id) => !yaHoy.has(id))

    // Presupuesto de tiempo en vez de un tope fijo de 500 (que dejaba a
    // los demás sin aviso para siempre): se procesan todos hasta ~100 s.
    // Lo ya mandado queda marcado con la fecha de hoy, así que una
    // segunda ejecución continúa donde se quedó sin repetir a nadie.
    const startedAt = Date.now()
    let sent = 0
    for (const userId of candidatos) {
      if (Date.now() - startedAt > TIME_BUDGET_MS) {
        console.error('Presupuesto de tiempo agotado; quedaron candidatos sin procesar. Volver a ejecutar la función.')
        break
      }
      const didSend = await sendIfStillEligible(userId, todayStr)
      if (didSend) sent++
    }

    return json({ ok: true, sent, candidatos: candidatos.length }, 200)
  } catch (e) {
    console.error(e)
    return json({ ok: false }, 200)
  }
})

// Todos los user_id con al menos una sesión en una fecha, paginado
// (orden fijo por id). Devuelve null si alguna página falla.
async function fetchUserIdsForDate(dateStr: string): Promise<string[] | null> {
  const ids: string[] = []
  for (let page = 0; page < 50; page++) {
    const { data, error } = await supabase
      .from('progress_sessions')
      .select('user_id')
      .eq('date', dateStr)
      .order('id', { ascending: true })
      .range(page * 1000, page * 1000 + 999)
    if (error) {
      console.error('Error leyendo progress_sessions:', error)
      return null
    }
    ids.push(...(data || []).map((r: { user_id: string }) => r.user_id))
    if (!data || data.length < 1000) break
  }
  return ids
}

// Revisa TODO otra vez justo antes de mandar (no confía en la lista de
// candidatos, que pudo quedar vieja mientras se mandaban los correos
// anteriores de esta misma corrida): que siga sin practicar hoy, que
// siga siendo miembro, y que no se le haya mandado ya este aviso hoy.
// Pausa por rebote no permanente: la pone la base de datos por DIRECCION de correo, sin vencimiento (9999-12-31).
// Reversible: delete from email_suppressions where email = ... NO afecta el
// acceso a la academia ni la recuperacion de contrasena ni los avisos de cobro.
function isEmailPaused(row: { email_paused_until?: string | null } | null | undefined): boolean {
  const t = row && row.email_paused_until ? Date.parse(row.email_paused_until) : NaN
  return Number.isFinite(t) && t > Date.now()
}
const notPausedFilter = () => `email_paused_until.is.null,email_paused_until.lt.${new Date().toISOString()}`

async function sendIfStillEligible(userId: string, todayStr: string): Promise<boolean> {
  const { data: prof } = await supabase
    .from('profiles')
    .select('email, is_member, streak_reminder_last_sent, email_opt_out_at, email_invalid, email_paused_until, last_marketing_email_at')
    .eq('id', userId)
    .maybeSingle()
  if (!prof || !prof.is_member || !prof.email) return false
  if (prof.email_opt_out_at) return false // se dio de baja de estos correos
  if (prof.email_invalid) return false // rebotó o marcó spam: no se le escribe más
  if (isEmailPaused(prof)) return false // pausa temporal por rebote no permanente (reversible)
  if (prof.streak_reminder_last_sent === todayStr) return false

  const { data: hoy } = await supabase
    .from('progress_sessions')
    .select('id')
    .eq('user_id', userId)
    .eq('date', todayStr)
    .limit(1)
  if (hoy && hoy.length) return false // ya practicó hoy, se adelantó al correo

  const streakCount = await computeCurrentStreak(userId)
  if (streakCount < 1) return false // sin racha activa no tiene sentido este correo

  // Reserva con "lease" (auditoría 2026-09-30): streak_reminder_claimed_at
  // marca "alguien está mandando este aviso ahora". Solo UNA ejecución
  // logra la reserva (evita doble envío en ejecuciones simultáneas). Si el
  // envío falla, se libera en el acto. Si el proceso muriera a media
  // operación, la reserva caduca sola a los CLAIM_LEASE_MINUTES y una
  // nueva ejecución el mismo día puede volver a intentarlo: nunca queda
  // bloqueada para siempre. Solo al confirmar el envío se escribe
  // streak_reminder_last_sent (lo que de verdad cierra el día).
  const leaseCutoff = new Date(Date.now() - CLAIM_LEASE_MINUTES * 60000).toISOString()
  const { data: reclamado, error: claimError } = await supabase
    .from('profiles')
    .update({ streak_reminder_claimed_at: new Date().toISOString() })
    .eq('id', userId)
    .or(`and(or(streak_reminder_last_sent.is.null,streak_reminder_last_sent.neq.${todayStr}),or(streak_reminder_claimed_at.is.null,streak_reminder_claimed_at.lt.${leaseCutoff}))`)
    .select('id')
  if (claimError) {
    console.error(`Error reservando el aviso de racha para ${userId}:`, claimError)
    return false
  }
  if (!reclamado || !reclamado.length) return false

  // Freno global compartido con upgrade-nudge-emails (2026-10-08): máx. 1
  // correo no transaccional por usuario cada 24h (profiles.last_marketing_email_at).
  // Se reserva el lugar de forma atómica; si otro correo lo tomó, este se
  // pospone (se libera la reserva y el Cron de otro día lo vuelve a intentar).
  const slotIso = new Date().toISOString()
  const slotCutoff = new Date(Date.now() - (24 * 60 - 15) * 60000).toISOString()
  const { data: slot } = await supabase
    .from('profiles')
    .update({ last_marketing_email_at: slotIso })
    .eq('id', userId)
    .or(`last_marketing_email_at.is.null,last_marketing_email_at.lt.${slotCutoff}`)
    .select('id')
  if (!slot || !slot.length) {
    await supabase.from('profiles').update({ streak_reminder_claimed_at: null }).eq('id', userId)
    return false
  }

  let okToSend = false
  try {
    okToSend = await sendEmail(prof.email, streakCount, userId)
  } catch (e) {
    console.error('Error inesperado mandando aviso de racha:', e)
  }
  if (!okToSend) {
    await supabase.from('profiles').update({ streak_reminder_claimed_at: null }).eq('id', userId)
    await supabase.from('profiles').update({ last_marketing_email_at: prof.last_marketing_email_at ?? null }).eq('id', userId).eq('last_marketing_email_at', slotIso)
    return false
  }
  const { error } = await supabase
    .from('profiles')
    .update({ streak_reminder_last_sent: todayStr, streak_reminder_claimed_at: null })
    .eq('id', userId)
  if (error) console.error(`Error marcando streak_reminder_last_sent para ${userId}:`, error)
  return true
}

// Cuenta cuántos días seguidos lleva practicando este usuario, contando
// hacia atrás desde ayer (a estas alturas ya sabemos que hoy todavía no
// practicó). Usa la misma lógica de "streak freeze" que la página de
// miembros (computeActiveStreakDates() en app.js): tolera UN solo día
// salteado sin romper la racha, pero dos huecos seguidos sí la cortan.
async function computeCurrentStreak(userId: string): Promise<number> {
  const { data, error } = await supabase
    .from('progress_sessions')
    .select('date')
    .eq('user_id', userId)
    .order('date', { ascending: false })
    .limit(400)
  if (error || !data) return 0

  const practicedSet = new Set(data.map((r: { date: string }) => r.date))
  const now = new Date(Date.now() + MEXICO_UTC_OFFSET_HOURS * 3600_000)
  const cursor = new Date(now)
  cursor.setUTCDate(cursor.getUTCDate() - 1) // arrancamos en "ayer"

  let streak = 0
  let freezeAvailable = true
  while (true) {
    const cursorStr = cursor.toISOString().slice(0, 10)
    if (practicedSet.has(cursorStr)) {
      streak++
    } else if (freezeAvailable) {
      freezeAvailable = false
    } else {
      break
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1)
  }
  return streak
}

async function sendEmail(destinatario: string, streakCount: number, userId: string): Promise<boolean> {
  try {
    const links = await unsubLinks(userId)
    const doFetch = () => fetch(MARKETING_MAIL_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'x-mail-flow': 'marketing',
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [destinatario],
        reply_to: REPLY_TO_EMAIL,
        subject: 'Un pequeño paso para mantener tu racha 🔥',
        html: buildHtmlRacha(streakCount, links.page),
        headers: {
          'List-Unsubscribe': `<${links.oneClick}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      }),
    })
    // Resend limita a ~2 envíos por segundo: si responde 429, se espera
    // un momento y se reintenta una vez (este aviso corre solo 1 vez al día).
    let res = await doFetch()
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 1200))
      res = await doFetch()
    }
    if (!res.ok) {
      const detalle = await res.text()
      console.error('Error mandando correo de racha:', detalle)
      return false
    }
    return true
  } catch (e) {
    console.error('Error mandando correo de racha:', e)
    return false
  }
}

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function buildHtmlRacha(streakCount: number, unsubUrl: string): string {
  const dias = streakCount === 1 ? 'día' : 'días'
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>Un pequeño paso para mantener tu racha</title>
<style>
@media (max-width:600px){ .icl-card{padding:26px 20px !important;} .icl-h1{font-size:22px !important;} }
@media (prefers-color-scheme: dark){ .icl-bg{background-color:#0B0F19 !important;} .icl-card{background-color:#151A26 !important; border-color:#2A3142 !important;} .icl-text{color:#E7E9EF !important;} .icl-h1{color:#FFFFFF !important;} .icl-muted{color:#A3AAB8 !important;} .icl-box{background-color:#1C2440 !important;} }
</style></head>
<body style="margin:0; padding:0; background-color:#F2F3F5;">
<div style="display:none; max-height:0; overflow:hidden; opacity:0; color:transparent;">Un ejercicio corto hoy y tu racha sigue en pie.&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="icl-bg" bgcolor="#F2F3F5" style="background-color:#F2F3F5;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
<tr><td bgcolor="#0B0F19" style="background-color:#0B0F19; border-radius:14px 14px 0 0; padding:18px 28px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td valign="middle" width="44"><img src="https://inglesconleo.com/logo.png" width="44" height="44" alt="Leo" style="display:block; font-family:Arial, Helvetica, sans-serif; font-size:11px; color:#0B0F19; width:44px; height:44px; border:0; border-radius:22px; background-color:#FFFFFF;"></td>
<td valign="middle" style="padding-left:12px; font-family:Arial, Helvetica, sans-serif;"><span style="font-size:17px; font-weight:bold; color:#FFFFFF;">Inglés con Leo</span><br><span style="font-size:12px; color:#9DB0FF;">Academia de inglés &middot; Método Leo</span></td>
</tr></table></td></tr>
<tr><td height="4" bgcolor="#3554F0" style="background-color:#3554F0; height:4px; font-size:0; line-height:0;">&nbsp;</td></tr>
<tr><td class="icl-card" bgcolor="#FFFFFF" style="background-color:#FFFFFF; padding:34px 34px 30px; border:1px solid #E4E6EB; border-top:0; border-radius:0 0 14px 14px;">
<p class="icl-text" style="margin:0 0 6px; font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#1B2333;">¡Hola!</p><h1 class="icl-h1" style="margin:0 0 18px; font-family:Arial, Helvetica, sans-serif; font-size:24px; line-height:1.3; color:#0B0F19;">Un pequeño paso para mantener tu racha 🔥</h1><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">Llevas <strong>${streakCount} ${dias} seguidos</strong> practicando en Inglés con Leo. Esa constancia es la que hace avanzar tu inglés.</p><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">Hoy todavía no registras práctica. Con un ejercicio corto mantienes tu racha y sigues sumando.</p><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:10px auto 26px;"><tr><td align="center" bgcolor="#3554F0" style="background-color:#3554F0; border-radius:10px;"><a href="https://inglesconleo.com/practica-miembros.html" style="display:inline-block; padding:15px 32px; font-family:Arial, Helvetica, sans-serif; font-size:16px; font-weight:bold; line-height:1.2; color:#FFFFFF; text-decoration:none; border-radius:10px;">Practicar ahora &rarr;</a></td></tr></table><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;"><strong>¡Seguimos aprendiendo!</strong></p><p class="icl-text" style="margin:22px 0 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.4; color:#1B2333;"><strong>Profe Leo</strong><br><span class="icl-muted" style="font-size:13px; color:#6B7280;">Fundador de Inglés con Leo</span></p>
</td></tr>
<tr><td align="center" class="icl-muted" style="padding:16px 18px 0; font-family:Arial, Helvetica, sans-serif; font-size:12px; line-height:1.6; color:#8A909C;">Recibes este correo porque eres miembro de Inglés con Leo.<br><a href="${unsubUrl}" style="color:#8A909C;">Ya no quiero recibir estos correos</a></td></tr>
</table></td></tr></table>
</body></html>`
}
