// ============================================================
// Inglés con Leo — Edge Function: mp-webhook
//
// Mercado Pago llama a esta URL cada vez que pasa algo con una
// suscripción (se activa, se paga, se cancela, se pausa). Esta
// función:
//   1. Recibe el aviso (solo trae un id, no hay que confiar en
//      los datos que manda directamente).
//   2. Le pregunta a la API de Mercado Pago los datos reales de
//      esa suscripción (usando el Access Token, que es secreto).
//   3. Si está "authorized" (pagando), activa is_member=true en
//      la fila de profiles que tenga ese id de usuario.
//   4. Si se cancela o se pausa, la desactiva.
//   5. Si es la primera vez que se activa (no ya era miembro),
//      le manda un correo de bienvenida usando Resend.
//
// El id de usuario viaja en "external_reference" (lo puso
// create-checkout al crear la suscripción), así que no importa
// con qué correo haya pagado la persona en Mercado Pago.
//
// Variables de entorno (Supabase -> Edge Functions -> Secrets):
//   MP_ACCESS_TOKEN            Access Token de PRODUCCIÓN de Mercado Pago
//   SUPABASE_URL               (ya viene puesta sola)
//   SUPABASE_SERVICE_ROLE_KEY  la "service_role" key (Project Settings -> API).
//                              Esta SÍ es secreta — nunca va en el sitio web,
//                              solo acá como secreto de la función.
//   RESEND_API_KEY             API Key de Resend, para mandar el correo
//                              de bienvenida (resend.com -> API Keys).
// ============================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const MP_ACCESS_TOKEN = Deno.env.get('MP_ACCESS_TOKEN')!
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')!
// Respaldo de correo (2026-11-15): por defecto los correos salen directo por Resend. Si algun dia Resend
// pausa los envios, basta crear el secreto MAIL_API_URL con la direccion de la funcion mail-relay
// (y MAIL_PROVIDER=brevo en esa funcion). Sin ese secreto no cambia nada.
const MAIL_API_URL = Deno.env.get('MAIL_API_URL') || 'https://api.resend.com/emails'

const FROM_EMAIL = 'Inglés con Leo <hola@inglesconleo.com>'
// Para que si alguien responde el correo de bienvenida, te llegue a ti
// (tu dominio no tiene bandeja de entrada propia todavía).
const REPLY_TO_EMAIL = 'inglesconleoreal@gmail.com'

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

// Registro central de errores (ver error-monitoring.sql). A prueba de fallos: nunca lanza ni espera
// más de 2 s, así que si el registro falla el flujo del usuario sigue exactamente igual. Solo se
// mandan textos fijos y códigos, nunca datos del alumno; la base los limpia otra vez.
async function reportServerError(kind: string, section: string, message: string, code: string, severity: string) {
  let timer: any
  try {
    const base = `${kind}|${section}|${code}|${message}`.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '#').replace(/\d+/g, '#').slice(0, 200)
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(base))
    const fp = Array.from(new Uint8Array(buf)).slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('')
    await Promise.race([
      Promise.resolve(supabase.rpc('log_app_error', {
        p_fp: fp, p_kind: kind, p_source: 'server', p_severity: severity, p_section: section, p_message: message,
        p_error_name: null, p_stack_top: null, p_code: code, p_release: null, p_browser: null, p_platform: null, p_sample: null,
      })).then(() => {}, () => {}),
      new Promise((resolve) => { timer = setTimeout(resolve, 2000) }),
    ])
  } catch (_) { /* el registro de errores nunca rompe nada */ } finally { clearTimeout(timer) }
}

// ---- Meta Conversions API: avisa a Meta (Facebook/Instagram Ads) que
// alguien se volvió miembro de pago DE VERDAD (no un simple clic ni un
// registro gratis: es el mismo momento en que se manda el correo de
// bienvenida, justo después de confirmar is_member=true por primera
// vez). Se usa el evento estándar "Subscribe" (no "Purchase": este es
// un pago recurrente/suscripción, no una compra única).
//
// Es intencional que sea código repetido en stripe-webhook.ts,
// paypal-webhook.ts y mp-webhook.ts en vez de un archivo compartido:
// cada uno se pega como una Edge Function independiente en el
// Dashboard de Supabase (copiar/pegar un solo archivo), así que no
// hay forma de importar un archivo local entre ellas.
//
// Variables de entorno nuevas (Supabase -> Edge Functions -> Secrets,
// hay que agregarlas en ESTA función):
//   META_CAPI_ACCESS_TOKEN      Token de "Conversions API" del pixel de
//                               Meta. Se genera en Meta Events Manager ->
//                               elige el pixel "InglesconLeo" -> pestaña
//                               "Configuración" -> sección "Conversions
//                               API" -> "Generar token de acceso". Es
//                               secreto: nunca va en el sitio web.
//   META_CAPI_TEST_EVENT_CODE   Opcional, SOLO mientras se hacen pruebas.
//                               Se obtiene en Events Manager -> pestaña
//                               "Probar eventos" (empieza con "TEST"). Con
//                               esto puesto, los eventos aparecen ahí en
//                               vivo pero NO cuentan como reales para las
//                               campañas. Hay que borrar este secreto (o
//                               dejarlo vacío) para que los eventos de
//                               verdad se registren normal.
// Si META_CAPI_ACCESS_TOKEN no está configurado todavía, esta función
// simplemente no manda nada (no rompe la activación de la membresía).
const META_PIXEL_ID = '2182739922655837' // mismo id que meta-pixel.js, no es secreto
const META_CAPI_ACCESS_TOKEN = Deno.env.get('META_CAPI_ACCESS_TOKEN') || ''
const META_CAPI_TEST_EVENT_CODE = Deno.env.get('META_CAPI_TEST_EVENT_CODE') || ''

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text)
  const hashBuffer = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function trackMetaSubscribe(opts: {
  userId: string
  email?: string | null
  value: number
  currency: string
  eventId: string
}) {
  if (!META_CAPI_ACCESS_TOKEN) return
  try {
    const userData: Record<string, unknown> = {
      external_id: await sha256Hex(opts.userId),
    }
    if (opts.email) {
      userData.em = [await sha256Hex(opts.email.trim().toLowerCase())]
    }
    const payload: Record<string, unknown> = {
      data: [{
        event_name: 'Subscribe',
        event_time: Math.floor(Date.now() / 1000),
        // event_id fijo por transacción: si Stripe/PayPal/Mercado Pago
        // reenvían el mismo aviso (reintentos), Meta descarta el
        // duplicado en vez de contar dos "nuevos miembros".
        event_id: opts.eventId,
        action_source: 'website',
        event_source_url: 'https://inglesconleo.com/miembros.html',
        user_data: userData,
        custom_data: { value: opts.value, currency: opts.currency },
      }],
    }
    if (META_CAPI_TEST_EVENT_CODE) payload.test_event_code = META_CAPI_TEST_EVENT_CODE
    const res = await fetch(`https://graph.facebook.com/v21.0/${META_PIXEL_ID}/events?access_token=${META_CAPI_ACCESS_TOKEN}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      // Limite duro para que, si Meta esta lento o no responde, esto no se
      // quede colgado indefinidamente (ver fireMetaSubscribeInBackground:
      // esto ya corre en segundo plano y no bloquea la respuesta al
      // webhook, pero igual conviene no dejar la conexion abierta).
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) console.error('Error mandando evento Subscribe a Meta:', await res.text())
  } catch (e) {
    console.error('Error mandando evento Subscribe a Meta:', e)
  }
}

// Dispara el evento Subscribe SIN esperar a que termine, para que una
// falla o lentitud de Meta nunca retrase ni ponga en riesgo la
// respuesta al webhook real de pago (la activacion de la membresia ya
// se guardo en Supabase antes de llegar aqui, eso es lo que de verdad
// importa). trackMetaSubscribe ya atrapa sus propios errores, asi que
// esta promesa nunca rechaza.
//
// EdgeRuntime.waitUntil es la API que da el runtime de Supabase Edge
// Functions (Deno Deploy) justo para esto: tareas de "despues de
// responder" (logging, analitica) que no deben demorar la respuesta.
// Si por lo que sea no existe (por ejemplo corriendo esto fuera de ese
// runtime), simplemente se deja correr la promesa de todas formas.
function fireMetaSubscribeInBackground(opts: {
  userId: string
  email?: string | null
  value: number
  currency: string
  eventId: string
}) {
  const promise = trackMetaSubscribe(opts)
  const runtime = (globalThis as any).EdgeRuntime
  if (runtime && typeof runtime.waitUntil === 'function') {
    runtime.waitUntil(promise)
  }
}

Deno.serve(async (req: Request) => {
  try {
    const url = new URL(req.url)
    let topic = url.searchParams.get('type') || url.searchParams.get('topic')
    let id = url.searchParams.get('data.id') || url.searchParams.get('id')

    if (req.method === 'POST') {
      try {
        const body = await req.json()
        topic = topic || body.type || body.topic
        id = id || (body.data && body.data.id) || body.id
      } catch (_e) {
        // sin cuerpo JSON, seguimos con lo que haya en la URL
      }
    }

    if (!topic || !id) {
      return new Response('ignored', { status: 200 })
    }

    if (topic === 'subscription_preapproval' || topic === 'preapproval') {
      const res = await fetch(`https://api.mercadopago.com/preapproval/${id}`, {
        headers: { Authorization: `Bearer ${MP_ACCESS_TOKEN}` },
      })
      const data = await res.json()
      const userId = data.external_reference
      const status = data.status // 'authorized' | 'paused' | 'cancelled' | 'pending'

      if (userId) {
        if (status === 'authorized') {
          // Primero vemos si YA era miembro, para no mandar el correo
          // de bienvenida otra vez en cada aviso futuro (por ejemplo
          // el cobro del mes siguiente también dispara este webhook).
          const { data: existing } = await supabase
            .from('profiles')
            .select('is_member, email')
            .eq('id', userId)
            .maybeSingle()

          const yaEraMiembro = !!(existing && existing.is_member)
          const correoDestino = (existing && existing.email) || data.payer_email

          // Reclamo atómico de "pasó de gratis a miembro" (auditoría
          // 2026-09-30): los proveedores de pago a veces mandan el mismo
          // aviso dos veces casi al mismo tiempo. Antes, ambas copias
          // leían is_member=false a la vez y las dos mandaban la
          // bienvenida (y el evento a Meta). Ahora solo UNA copia logra
          // este update (filtra is_member=false) y esa es la que manda.
          let esNuevo = false
          if (!yaEraMiembro) {
            const { data: reclamado } = await supabase
              .from('profiles')
              .update({ is_member: true, member_since: new Date().toISOString(), member_welcome_sent_at: null, member_welcome_claimed_at: null })
              .eq('id', userId)
              .eq('is_member', false)
              .select('id')
            if (reclamado && reclamado.length) esNuevo = true
            else if (!existing) esNuevo = true // fila inexistente: el upsert de abajo la crea
          }

          // upsert en vez de update: si por lo que sea la fila de profiles
          // no existiera todavía (por ejemplo alguien la borró a mano por
          // error, o algo raro pasó justo al crear la cuenta), esto la
          // crea directamente en vez de no hacer nada. Si ya existe, la
          // actualiza normal (no borra el resto de sus columnas).
          // Próxima fecha de cobro, para la "zona de silencio" de los
          // correos de reactivación de miembros (ver
          // upgrade-nudge-emails.ts). Solo se guarda si Mercado Pago
          // la trae en este aviso (no se inventa una fecha si no
          // viene). Se refresca cada vez que llega este webhook, así
          // que se mantiene al día mientras Mercado Pago lo siga
          // mandando en cada ciclo.
          const upsertPayload: Record<string, unknown> = {
            id: userId,
            email: correoDestino,
            is_member: true,
            ...(esNuevo ? { member_since: new Date().toISOString() } : {}),
            mp_preapproval_id: id,
            mp_preapproval_status: status,
          }
          if (data.next_payment_date) upsertPayload.next_renewal_at = data.next_payment_date

          const { error } = await supabase
            .from('profiles')
            .upsert(upsertPayload, { onConflict: 'id' })
          if (error) {
            console.error('Error activando miembro:', error)
            await reportServerError('payment', 'mp-webhook', 'Error activando miembro tras un pago', 'activate_' + (error.code || 'db'), 'critical')
          }
          if (correoDestino) {
            await ensureMemberWelcome(userId, correoDestino)
          }
          if (esNuevo) {
            // Monto real de esta suscripción, tal cual lo devuelve Mercado
            // Pago en el mismo objeto que ya se consultó arriba (no hay
            // que inventarlo). PRICE_MXN de create-checkout.ts ($40 MXN/
            // mes) queda solo como respaldo por si algún día ese campo no
            // viniera.
            const autoRecurring = data.auto_recurring || {}
            const valorPago = typeof autoRecurring.transaction_amount === 'number' ? autoRecurring.transaction_amount : 40
            const moneda = autoRecurring.currency_id || 'MXN'
            fireMetaSubscribeInBackground({
              userId,
              email: correoDestino,
              value: valorPago,
              currency: moneda,
              eventId: `mp_subscribe_${id}`,
            })
          }
        } else if (status === 'cancelled' || status === 'paused') {
          const { error } = await supabase
            .from('profiles')
            .update({
              is_member: false,
              mp_preapproval_id: id,
              mp_preapproval_status: status,
            })
            .eq('id', userId)
          if (error) {
            console.error('Error desactivando miembro:', error)
            await reportServerError('payment', 'mp-webhook', 'Error desactivando miembro', 'deactivate_' + (error.code || 'db'), 'error')
          }
        }
      }
    }

    return new Response('ok', { status: 200 })
  } catch (e) {
    // Devolvemos 200 igual para que Mercado Pago no reintente sin
    // parar; el error queda en los logs de la función para revisar.
    console.error(e)
    await reportServerError('payment', 'mp-webhook', 'Excepcion no controlada: ' + String((e as Error)?.message ?? e).slice(0, 150), 'exception', 'critical')
    return new Response('ok', { status: 200 })
  }
})

async function mandarCorreoBienvenida(destinatario: string): Promise<boolean> {
  // Hasta 3 intentos (Resend a veces responde 429 o falla un instante).
  for (let intento = 1; intento <= 3; intento++) {
    try {
      const res = await fetch(MAIL_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${RESEND_API_KEY}`,
          'x-mail-flow': 'critical',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: FROM_EMAIL,
          to: [destinatario],
          reply_to: REPLY_TO_EMAIL,
          subject: '¡Tu membresía de Inglés con Leo ya está activa!',
          html: HTML_BIENVENIDA,
          text: TEXT_BIENVENIDA,
        }),
      })
      if (res.ok) return true
      const detalle = await res.text()
      console.error(`Error mandando correo de bienvenida (intento ${intento}):`, detalle)
    } catch (e) {
      console.error(`Error mandando correo de bienvenida (intento ${intento}):`, e)
    }
    if (intento < 3) await new Promise((r) => setTimeout(r, 1200 * intento))
  }
  return false
}

// Bienvenida de miembro con reintento seguro (auditoría 2026-09-30).
// member_welcome_sent_at = ya se mandó (lo único que la cierra).
// member_welcome_claimed_at = "alguien la está mandando ahora" (lease de
// WELCOME_LEASE_MINUTES: solo una ejecución a la vez, y si el proceso
// muriera la reserva caduca sola). La membresía ya quedó activa ANTES
// de llamar esto, así que un fallo de Resend nunca afecta el acceso; y
// si la bienvenida falla, el barrido de upgrade-nudge-emails (cada 30
// min) y cualquier aviso repetido del proveedor la reintentan.
const WELCOME_LEASE_MINUTES = 15
async function ensureMemberWelcome(userId: string, email: string): Promise<void> {
  try {
    const { data: row } = await supabase
      .from('profiles')
      .select('is_member, member_welcome_sent_at')
      .eq('id', userId)
      .maybeSingle()
    if (!row || !row.is_member || row.member_welcome_sent_at) return
    const leaseCutoff = new Date(Date.now() - WELCOME_LEASE_MINUTES * 60000).toISOString()
    const { data: reclamado } = await supabase
      .from('profiles')
      .update({ member_welcome_claimed_at: new Date().toISOString() })
      .eq('id', userId)
      .is('member_welcome_sent_at', null)
      .or(`member_welcome_claimed_at.is.null,member_welcome_claimed_at.lt.${leaseCutoff}`)
      .select('id')
    if (!reclamado || !reclamado.length) return
    const ok = await mandarCorreoBienvenida(email)
    await supabase
      .from('profiles')
      .update(ok ? { member_welcome_sent_at: new Date().toISOString(), member_welcome_claimed_at: null } : { member_welcome_claimed_at: null })
      .eq('id', userId)
  } catch (e) {
    console.error('Error en ensureMemberWelcome:', e)
  }
}

const HTML_BIENVENIDA = `
<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>¡Tu membresía de Inglés con Leo ya está activa!</title>
<style>
@media (max-width:600px){ .icl-card{padding:26px 20px !important;} .icl-h1{font-size:22px !important;} }
@media (prefers-color-scheme: dark){ .icl-bg{background-color:#0B0F19 !important;} .icl-card{background-color:#151A26 !important; border-color:#2A3142 !important;} .icl-text{color:#E7E9EF !important;} .icl-h1{color:#FFFFFF !important;} .icl-muted{color:#A3AAB8 !important;} .icl-box{background-color:#1C2440 !important;} }
</style></head>
<body style="margin:0; padding:0; background-color:#F2F3F5;">
<div style="display:none; max-height:0; overflow:hidden; opacity:0; color:transparent;">Comienza a aprender con el Método Leo y descubre todo lo que incluye tu membresía.&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="icl-bg" bgcolor="#F2F3F5" style="background-color:#F2F3F5;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
<tr><td bgcolor="#0B0F19" style="background-color:#0B0F19; border-radius:14px 14px 0 0; padding:18px 28px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td valign="middle" width="44"><img src="https://inglesconleo.com/icon-192.png" width="44" height="44" alt="Inglés con Leo" style="display:block; font-family:Arial, Helvetica, sans-serif; font-size:11px; color:#FFFFFF; width:44px; height:44px; border:0; border-radius:10px;"></td>
<td valign="middle" style="padding-left:12px; font-family:Arial, Helvetica, sans-serif;"><span style="font-size:17px; font-weight:bold; color:#FFFFFF;">Inglés con Leo</span><br><span style="font-size:12px; color:#9DB0FF;">Academia de inglés &middot; Método Leo</span></td>
</tr></table></td></tr>
<tr><td height="4" bgcolor="#3554F0" style="background-color:#3554F0; height:4px; font-size:0; line-height:0;">&nbsp;</td></tr>
<tr><td class="icl-card" bgcolor="#FFFFFF" style="background-color:#FFFFFF; padding:34px 34px 30px; border:1px solid #E4E6EB; border-top:0; border-radius:0 0 14px 14px;">
<h1 class="icl-h1" style="margin:0 0 18px; font-family:Arial, Helvetica, sans-serif; font-size:24px; line-height:1.3; color:#0B0F19;">¡Te doy la bienvenida a la Academia Inglés con Leo!</h1><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">He creado esta academia basándome en más de 12 años de experiencia enseñando inglés, con un método probado que da resultados y que te permite aprender de manera sencilla, práctica y efectiva.</p><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333; margin-bottom:6px;"><strong>Tu membresía incluye:</strong></p><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 20px;"><tr><td valign="top" style="padding:5px 10px 5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#3554F0; font-weight:bold;">&#10003;</td><td class="icl-text" style="padding:5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#1B2333;">Cursos paso a paso con evaluaciones e insignias.</td></tr><tr><td valign="top" style="padding:5px 10px 5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#3554F0; font-weight:bold;">&#10003;</td><td class="icl-text" style="padding:5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#1B2333;">Práctica ilimitada de ejercicios.</td></tr><tr><td valign="top" style="padding:5px 10px 5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#3554F0; font-weight:bold;">&#10003;</td><td class="icl-text" style="padding:5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#1B2333;">Plan de estudio personalizado.</td></tr><tr><td valign="top" style="padding:5px 10px 5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#3554F0; font-weight:bold;">&#10003;</td><td class="icl-text" style="padding:5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#1B2333;">Repaso de errores y seguimiento de tu progreso.</td></tr><tr><td valign="top" style="padding:5px 10px 5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#3554F0; font-weight:bold;">&#10003;</td><td class="icl-text" style="padding:5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#1B2333;">Clases interactivas y mucho más.</td></tr></table><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">También quiero presentarte a Riso AI, el asistente de la academia.</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 22px;"><tr><td class="icl-box" bgcolor="#EEF1FE" style="background-color:#EEF1FE; border-left:4px solid #3554F0; border-radius:10px; padding:16px 18px; font-family:Arial, Helvetica, sans-serif;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr><td valign="top" width="64" style="padding:0 14px 0 0;"><img src="https://inglesconleo.com/riso/img/riso-correo.png" width="64" height="95" alt="Riso AI" style="display:block; width:64px; height:95px; border:0;"></td><td valign="top"><p style="margin:0 0 6px; font-size:12px; font-weight:bold; letter-spacing:0.6px; text-transform:uppercase; color:#3554F0;">Riso AI, el asistente de la academia</p><p class="icl-text" style="margin:0; font-size:15px; line-height:1.6; color:#1B2333;">Potenciado por inteligencia artificial, Riso AI complementa mi método de enseñanza, ayudándote a comprender mejor tus errores, aclarar tus dudas y reforzar lo aprendido.</p></td></tr></table></td></tr></table><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:10px auto 26px;"><tr><td align="center" bgcolor="#3554F0" style="background-color:#3554F0; border-radius:10px;"><a href="https://inglesconleo.com/miembros.html" style="display:inline-block; padding:15px 32px; font-family:Arial, Helvetica, sans-serif; font-size:16px; font-weight:bold; line-height:1.2; color:#FFFFFF; text-decoration:none; border-radius:10px;">Comenzar mi aprendizaje &rarr;</a></td></tr></table><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">Quiero que sepas que estamos aquí para ayudarte. Tu opinión es fundamental para que Inglés con Leo siga creciendo y mejorando.</p><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">Si tienes alguna duda, sugerencia o necesitas ayuda, responde directamente a este correo. Leeré personalmente tus comentarios.</p><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">Gracias por confiar en mi método y formar parte de esta comunidad.</p><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;"><strong>¡Seguimos aprendiendo!</strong></p><p class="icl-text" style="margin:22px 0 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.4; color:#1B2333;"><strong>Profe Leo</strong><br><span class="icl-muted" style="font-size:13px; color:#6B7280;">Fundador de Inglés con Leo</span></p>
</td></tr>
<tr><td align="center" class="icl-muted" style="padding:16px 18px 0; font-family:Arial, Helvetica, sans-serif; font-size:12px; line-height:1.6; color:#8A909C;">Recibes este correo porque activaste tu membresía en Inglés con Leo.<br>inglesconleo.com</td></tr>
</table></td></tr></table>
</body></html>
`.trim()

// Version de texto plano de la bienvenida (la misma informacion que el HTML, para clientes sin HTML).
const TEXT_BIENVENIDA = `¡Te doy la bienvenida a la Academia Inglés con Leo!

He creado esta academia basándome en más de 12 años de experiencia enseñando inglés, con un método probado que da resultados y que te permite aprender de manera sencilla, práctica y efectiva.

Tu membresía incluye:
- Cursos paso a paso con evaluaciones e insignias.
- Práctica ilimitada de ejercicios.
- Plan de estudio personalizado.
- Repaso de errores y seguimiento de tu progreso.
- Clases interactivas y mucho más.

También quiero presentarte a Riso AI, el asistente de la academia.

Potenciado por inteligencia artificial, Riso AI complementa mi método de enseñanza, ayudándote a comprender mejor tus errores, aclarar tus dudas y reforzar lo aprendido.

Comenzar mi aprendizaje: https://inglesconleo.com/miembros.html

Quiero que sepas que estamos aquí para ayudarte. Tu opinión es fundamental para que Inglés con Leo siga creciendo y mejorando.

Si tienes alguna duda, sugerencia o necesitas ayuda, responde directamente a este correo. Leeré personalmente tus comentarios.

Gracias por confiar en mi método y formar parte de esta comunidad.

¡Seguimos aprendiendo!

Profe Leo
Fundador de Inglés con Leo`
