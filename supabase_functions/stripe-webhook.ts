// ============================================================
// Inglés con Leo — Edge Function: stripe-webhook
//
// Stripe llama a esta URL cada vez que pasa algo con una
// suscripción (se completa el pago, se cancela, se actualiza).
// Esta función:
//   1. Verifica que el aviso venga realmente de Stripe (usando la
//      firma que manda en el header "Stripe-Signature" y el
//      "signing secret" del webhook, que es secreto).
//   2. Si el pago se completó (checkout.session.completed), activa
//      is_member=true en profiles y guarda el stripe_customer_id
//      (para poder identificar a este usuario en avisos futuros,
//      que ya no traen su id directamente).
//   3. Si es la primera vez que se activa (no ya era miembro), le
//      manda un correo de bienvenida usando Resend, igual que hace
//      mp-webhook.ts para Mercado Pago.
//   4. Si la suscripción se cancela o queda en un estado que ya no
//      es válido, desactiva is_member. Excepción (2026-10-20): si falla
//      una RENOVACIÓN (past_due) hay 72 h de gracia y un correo amable;
//      ver "Gracia por cobro fallido" más abajo.
//
// El id de usuario viaja en "client_reference_id" SOLO en el
// primer aviso (checkout.session.completed), por eso ese aviso es
// el único momento en que guardamos stripe_customer_id: de ahí en
// adelante, los avisos de esa suscripción se identifican por ese
// customer id en vez del id de usuario.
//
// Variables de entorno (Supabase -> Edge Functions -> Secrets):
//   STRIPE_SECRET_KEY          la misma Secret key de stripe-checkout
//   STRIPE_WEBHOOK_SECRET      el "Signing secret" que Stripe te da
//                              al crear el webhook (empieza con
//                              whsec_...). Ver DEVLOG para instrucciones.
//   SUPABASE_URL               (ya viene puesta sola)
//   SUPABASE_SERVICE_ROLE_KEY  la "service_role" key (Project Settings -> API).
//                              Esta SÍ es secreta — nunca va en el sitio web,
//                              solo acá como secreto de la función.
//   RESEND_API_KEY             la misma que ya usa mp-webhook.ts para
//                              mandar el correo de bienvenida (los
//                              secretos de Supabase se comparten entre
//                              todas las funciones, así que si ya la
//                              tienes puesta no hay que agregarla de nuevo).
// ============================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const STRIPE_WEBHOOK_SECRET = Deno.env.get('STRIPE_WEBHOOK_SECRET')!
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

// Estados de suscripción de Stripe que SÍ cuentan como miembro activo.
const ACTIVE_STATUSES = new Set(['active', 'trialing'])

// ---- Gracia por cobro fallido (2026-10-20) ----
// Cuando falla la RENOVACIÓN, Stripe pone la suscripción en 'past_due' y
// reintenta el cobro varios días. Antes se quitaba el acceso en el mismo
// instante del primer fallo. Ahora:
//   - 'past_due': el miembro conserva el acceso PAYMENT_GRACE_HOURS horas
//     contadas desde el PRIMER fallo (profiles.payment_failed_at). Los
//     avisos repetidos de reintentos NO mueven esa fecha.
//   - Si paga antes (vuelve 'active'): se borra payment_failed_at y todo
//     sigue normal.
//   - Si pasan las 72 h sin cobrar: lo suspende la tarea programada de la
//     base de datos suspend_expired_payment_grace() (ver la migración
//     20261020160000_payment_grace.sql), porque Stripe no avisa justo a
//     la hora 72.
//   - Cancelación definitiva ('canceled', evento .deleted, 'unpaid',
//     'incomplete_expired'...): SIN gracia, se quita el acceso al instante.
// payment_failed_at también sirve para que upgrade-nudge-emails no le mande
// campañas de "hazte miembro" a quien ya tiene una suscripción por cobrar.
const PAYMENT_GRACE_HOURS = 72
// Estados definitivos: se borra todo rastro del cobro pendiente.
const TERMINAL_STATUSES = new Set(['canceled', 'incomplete_expired'])

// Quien llama a las columnas nuevas sin que la migración esté aplicada
// recibe este error de Postgres (columna inexistente).
function isMissingColumnError(error: any): boolean {
  return !!error && (error.code === '42703' || error.code === 'PGRST204' || /column .* does not exist|could not find the .* column/i.test(String(error.message || '')))
}

// Aplica un cambio a la fila del cliente de Stripe SOLO si el aviso no es
// más viejo que el último que ya se aplicó (Stripe no garantiza el orden de
// entrega: un 'past_due' viejo llegando tarde no debe pisar una recuperación).
async function updateByCustomer(customerId: string, payload: Record<string, unknown>, eventIso: string): Promise<{ applied: boolean; error: any }> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ ...payload, stripe_event_at: eventIso })
    .eq('stripe_customer_id', customerId)
    .or(`stripe_event_at.is.null,stripe_event_at.lte.${eventIso}`)
    .select('id')
  return { applied: !!(data && data.length), error }
}

async function handleSubscriptionChange(type: string, obj: any, eventCreated: unknown): Promise<void> {
  const customerId = obj.customer as string
  const eventIso = new Date(typeof eventCreated === 'number' ? eventCreated * 1000 : Date.now()).toISOString()
  const status: string = type === 'customer.subscription.deleted' ? 'canceled' : String(obj.status || '')
  const isActive = type === 'customer.subscription.updated' && ACTIVE_STATUSES.has(status)
  const isGrace = type === 'customer.subscription.updated' && status === 'past_due'

  // Próxima fecha de renovación (para la "zona de silencio" de los correos
  // de reactivación de miembros, ver upgrade-nudge-emails.ts). Stripe movió
  // este dato de la suscripción al "item" a partir de la versión de API
  // 2025-03-31 ("basil"); se revisa primero ahí y, si no está, el campo
  // viejo. Si no viene ninguno, no se escribe nada (no se inventa una fecha).
  const periodEndUnix = obj.items?.data?.[0]?.current_period_end ?? obj.current_period_end

  if (isGrace) {
    // Primer fallo: se guarda la fecha UNA sola vez (si ya hay una, los
    // reintentos no la reinician). is_member NO se toca: sigue como estaba.
    const { data: claimed, error } = await supabase
      .from('profiles')
      .update({ payment_failed_at: eventIso, stripe_event_at: eventIso })
      .eq('stripe_customer_id', customerId)
      .is('payment_failed_at', null)
      .or(`stripe_event_at.is.null,stripe_event_at.lte.${eventIso}`)
      .select('id')
    if (error) {
      // Migración sin aplicar: se vuelve al comportamiento de antes (quitar
      // el acceso) en vez de dejar a alguien con acceso sin límite.
      console.error('Error guardando gracia de pago (Stripe):', error)
      await reportServerError('payment', 'stripe-webhook', 'Error guardando gracia de pago', 'grace_' + (error.code || 'db'), 'critical')
      if (isMissingColumnError(error)) {
        await supabase.from('profiles').update({ is_member: false }).eq('stripe_customer_id', customerId)
      }
      return
    }
    if (!(claimed && claimed.length)) {
      // Ya había un fallo registrado (reintento): solo se refresca el orden de avisos.
      await supabase.from('profiles').update({ stripe_event_at: eventIso }).eq('stripe_customer_id', customerId)
        .or(`stripe_event_at.is.null,stripe_event_at.lte.${eventIso}`)
    } else {
      // Primer fallo del episodio: abre el seguimiento (recordatorio, aviso de pausa y seguimientos).
      await openRecovery(customerId, eventIso)
    }
    await ensurePaymentFailedEmail(customerId, obj)
    return
  }

  const updatePayload: Record<string, unknown> = {}
  if (isActive) {
    updatePayload.is_member = true
    // Recuperación: se limpia todo lo del cobro fallido para que un fallo
    // futuro vuelva a tener su propia gracia y su propio aviso.
    updatePayload.payment_failed_at = null
    updatePayload.payment_failed_email_sent_at = null
    updatePayload.payment_failed_email_claimed_at = null
    if (periodEndUnix) updatePayload.next_renewal_at = new Date(periodEndUnix * 1000).toISOString()
  } else {
    // Cancelación definitiva o cualquier estado que ya no es válido: sin gracia.
    updatePayload.is_member = false
    if (TERMINAL_STATUSES.has(status)) {
      updatePayload.payment_failed_at = null
      updatePayload.payment_failed_email_sent_at = null
      updatePayload.payment_failed_email_claimed_at = null
    }
  }

  let { applied, error } = await updateByCustomer(customerId, updatePayload, eventIso)
  if (error && isMissingColumnError(error)) {
    // Migración sin aplicar: se usa el comportamiento de antes, sin columnas nuevas.
    const legacy: Record<string, unknown> = { is_member: updatePayload.is_member }
    if (updatePayload.next_renewal_at) legacy.next_renewal_at = updatePayload.next_renewal_at
    const r = await supabase.from('profiles').update(legacy).eq('stripe_customer_id', customerId)
    error = r.error
    applied = !r.error
  }
  if (error) {
    console.error('Error actualizando miembro (Stripe):', error)
    await reportServerError('payment', 'stripe-webhook', 'Error actualizando miembro', 'update_' + (error.code || 'db'), 'error')
    return
  }
  if (!applied) return // aviso viejo o cliente desconocido: no se hace nada
  if (isActive) await closeRecovery(customerId, 'paid')

  if (status === 'unpaid') {
    // Reintentos agotados pero la suscripción sigue existiendo y por cobrar:
    // sin acceso, y se deja marcada para no mandarle campañas de conversión.
    await supabase.from('profiles').update({ payment_failed_at: eventIso })
      .eq('stripe_customer_id', customerId).is('payment_failed_at', null)
  }
}

// Busca el enlace seguro de Stripe para pagar la factura pendiente con otra
// tarjeta (hosted_invoice_url). No se usa el portal de cliente porque su
// enlace caduca a los pocos minutos y un correo se abre horas después.
// Solo se acepta una factura abierta, del mismo cliente y con un enlace
// https://invoice.stripe.com/...; si algo no cuadra devuelve null.
async function findPaymentLink(subscription: any, customerId: string): Promise<string | null> {
  try {
    const secret = Deno.env.get('STRIPE_SECRET_KEY') || ''
    const invoiceId = typeof subscription.latest_invoice === 'string' ? subscription.latest_invoice : subscription.latest_invoice?.id
    if (!secret || !invoiceId) return null
    const res = await fetch(`https://api.stripe.com/v1/invoices/${encodeURIComponent(invoiceId)}`, {
      headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return null
    const inv = await res.json()
    const url = String(inv.hosted_invoice_url || '')
    if (inv.customer !== customerId || inv.status !== 'open') return null
    if (!/^https:\/\/invoice\.stripe\.com\/[A-Za-z0-9_\-\/?=&%.]+$/.test(url)) return null
    return url
  } catch (e) {
    console.error('Error buscando el enlace de pago (Stripe):', e)
    return null
  }
}

// Seguimiento de cobros fallidos (payment-recovery-emails.ts, migración 20261116120000). A prueba de
// fallos: si la tabla o las funciones aún no existen, solo queda un aviso en los registros y todo lo
// demás (gracia, correo de pago fallido, activación) funciona exactamente igual.
async function openRecovery(customerId: string, eventIso: string): Promise<void> {
  try {
    const { error } = await supabase.rpc('payment_recovery_open', { p_customer: customerId, p_started: eventIso })
    if (error) console.error('No se pudo abrir el seguimiento de cobro fallido:', error)
  } catch (e) {
    console.error('No se pudo abrir el seguimiento de cobro fallido:', e)
  }
}
async function closeRecovery(customerId: string, reason: string): Promise<void> {
  try {
    const { error } = await supabase.rpc('payment_recovery_close', { p_customer: customerId, p_reason: reason })
    if (error) console.error('No se pudo cerrar el seguimiento de cobro fallido:', error)
  } catch (e) {
    console.error('No se pudo cerrar el seguimiento de cobro fallido:', e)
  }
}

// Aviso amable de "tu pago no pasó". Una sola vez por episodio de fallo:
// payment_failed_email_sent_at lo cierra (se borra al recuperarse el pago) y
// payment_failed_email_claimed_at es una reserva corta para que dos avisos
// simultáneos de Stripe no manden dos correos. Es un correo de la cuenta
// (cobro), por eso NO respeta la baja de correos de práctica/marketing;
// solo se omite si el correo está marcado como rebotado.
const PAYMENT_EMAIL_LEASE_MINUTES = 15
async function ensurePaymentFailedEmail(customerId: string, subscription: any): Promise<void> {
  try {
    const { data: row } = await supabase
      .from('profiles')
      .select('id, email, email_invalid, payment_failed_at, payment_failed_email_sent_at')
      .eq('stripe_customer_id', customerId)
      .maybeSingle()
    if (!row || !row.email || row.email_invalid || !row.payment_failed_at || row.payment_failed_email_sent_at) return
    const leaseCutoff = new Date(Date.now() - PAYMENT_EMAIL_LEASE_MINUTES * 60000).toISOString()
    const { data: reclamado } = await supabase
      .from('profiles')
      .update({ payment_failed_email_claimed_at: new Date().toISOString() })
      .eq('id', row.id)
      .is('payment_failed_email_sent_at', null)
      .not('payment_failed_at', 'is', null)
      .or(`payment_failed_email_claimed_at.is.null,payment_failed_email_claimed_at.lt.${leaseCutoff}`)
      .select('id')
    if (!reclamado || !reclamado.length) return
    const link = await findPaymentLink(subscription, customerId)
    const ok = await mandarCorreoPagoFallido(row.email, link)
    await supabase
      .from('profiles')
      .update(ok ? { payment_failed_email_sent_at: new Date().toISOString(), payment_failed_email_claimed_at: null } : { payment_failed_email_claimed_at: null })
      .eq('id', row.id)
  } catch (e) {
    console.error('Error en ensurePaymentFailedEmail:', e)
  }
}

async function mandarCorreoPagoFallido(destinatario: string, link: string | null): Promise<boolean> {
  for (let intento = 1; intento <= 3; intento++) {
    try {
      const res = await fetch(MAIL_API_URL, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${RESEND_API_KEY}`, 'x-mail-flow': 'transactional', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: FROM_EMAIL,
          to: [destinatario],
          reply_to: REPLY_TO_EMAIL,
          subject: 'No pudimos cobrar tu membresía de Inglés con Leo',
          html: htmlPagoFallido(link),
        }),
      })
      if (res.ok) return true
      console.error(`Error mandando correo de pago fallido (intento ${intento}):`, await res.text())
    } catch (e) {
      console.error(`Error mandando correo de pago fallido (intento ${intento}):`, e)
    }
    if (intento < 3) await new Promise((r) => setTimeout(r, 1200 * intento))
  }
  return false
}

function htmlPagoFallido(link: string | null): string {
  const boton = link
    ? `<p style="text-align:center; margin:28px 0;">
      <a href="${link.replace(/"/g, '&quot;')}"
         style="background-color:#253ECC; color:#ffffff; text-decoration:none;
                padding:12px 24px; border-radius:8px; font-size:15px; display:inline-block;">
        Actualizar mi método de pago
      </a>
    </p>
    <p style="color:#666; font-size:13px; line-height:1.5;">
      El enlace es de Stripe, nuestra plataforma de pagos. Ahí puedes pagar con otra tarjeta de forma segura.
    </p>`
    : `<p style="color:#333; font-size:15px; line-height:1.6;">
      Si quieres actualizar tu método de pago o tienes dudas, responde a este correo y te ayudamos.
    </p>`
  return `
<div style="font-family: Arial, Helvetica, sans-serif; background-color:#faf6ef; padding:32px 16px;">
  <div style="max-width:520px; margin:0 auto; background-color:#ffffff; border-radius:12px; padding:32px; border:1px solid #eee2cf;">
    <h1 style="color:#253ECC; font-size:22px; margin-top:0;">Tu pago no pasó</h1>
    <p style="color:#333; font-size:15px; line-height:1.6;">
      Hola. Intentamos renovar tu membresía de Inglés con Leo y tu banco no aprobó el cobro.
      Suele pasar por saldo insuficiente, una tarjeta vencida o un bloqueo temporal, y casi siempre se arregla rápido.
    </p>
    <p style="color:#333; font-size:15px; line-height:1.6;">
      No te preocupes: tu acceso sigue activo durante los próximos ${Math.round(PAYMENT_GRACE_HOURS / 24)} días. Stripe volverá a intentar el cobro por su cuenta,
      y si el pago pasa, no tienes que hacer nada.
    </p>
    ${boton}
    <p style="color:#333; font-size:15px; line-height:1.6;">
      Si ya lo resolviste, ignora este mensaje.
    </p>
    <p style="color:#333; font-size:15px; line-height:1.6; margin-bottom:0;">
      Gracias por confiar en Inglés con Leo.<br><strong>Profe Leo</strong>
    </p>
  </div>
</div>
`.trim()
}

Deno.serve(async (req: Request) => {
  try {
    const rawBody = await req.text()
    const signatureHeader = req.headers.get('Stripe-Signature') || ''
    const check = await verifyStripeSignature(rawBody, signatureHeader, STRIPE_WEBHOOK_SECRET)
    if (check !== 'ok') {
      // Mismo rechazo de siempre (400, no se procesa nada). Solo cambia el aviso, para saber de dónde vino:
      //   sin_firma  -> no viene de Stripe (robots o pruebas): informativo
      //   vencida    -> firma real pero vieja (más de 5 min): posible reenvío malicioso
      //   no_coincide/mal_formada -> revisar el secreto STRIPE_WEBHOOK_SECRET si se repite
      console.error('Firma de Stripe rechazada (' + check + '), aviso ignorado.')
      const msg = check === 'sin_firma' ? 'Llamada sin firma de Stripe (no viene de Stripe)'
        : check === 'vencida' ? 'Firma de Stripe vencida (mas de 5 minutos)'
        : 'Firma de Stripe no coincide'
      await reportServerError('webhook', 'stripe-webhook', msg, 'firma_' + check, check === 'sin_firma' ? 'info' : 'warning')
      return new Response('invalid signature', { status: 400 })
    }

    const event = JSON.parse(rawBody)
    const type = event.type
    const obj = event.data && event.data.object

    if (type === 'checkout.session.completed' && obj) {
      const userId = obj.client_reference_id
      const customerId = obj.customer
      if (userId && obj.mode === 'subscription') {
        // Primero vemos si YA era miembro, para no mandar el correo
        // de bienvenida otra vez en cada aviso futuro (por ejemplo si
        // alguna vez se vuelve a suscribir).
        const { data: existing } = await supabase
          .from('profiles')
          .select('is_member, email')
          .eq('id', userId)
          .maybeSingle()

        const yaEraMiembro = !!(existing && existing.is_member)
        // Plan comprado (anual o mensual) leído de la suscripción en Stripe. Si no se puede
        // saber (Stripe no responde), queda null y se manda el correo de siempre.
        const subInfo = await detectSubscriptionInfo(obj)
        const plan = subInfo.plan
        const correoDestino = (existing && existing.email) || obj.customer_details?.email || obj.customer_email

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
        const { error } = await supabase
          .from('profiles')
          .upsert(
            { id: userId, email: correoDestino, is_member: true, ...(esNuevo ? { member_since: new Date().toISOString() } : {}), stripe_customer_id: customerId },
            { onConflict: 'id' }
          )
        if (error) {
          console.error('Error activando miembro (Stripe):', error)
          await reportServerError('payment', 'stripe-webhook', 'Error activando miembro tras un pago', 'activate_' + (error.code || 'db'), 'critical')
        }
        // Una compra nueva borra cualquier cobro fallido anterior (si no, la
        // tarea de gracia podría suspender a quien acaba de volver a pagar).
        // Aparte y sin mirar el resultado: si la migración de la gracia aún
        // no está aplicada esto falla en silencio y no afecta la activación.
        await supabase
          .from('profiles')
          .update({ payment_failed_at: null, payment_failed_email_sent_at: null, payment_failed_email_claimed_at: null })
          .eq('id', userId)
        if (customerId) await closeRecovery(String(customerId), 'paid')
        await saveRenewalDate(userId, subInfo.periodEnd)
        if (correoDestino) {
          await ensureMemberWelcome(userId, correoDestino, plan)
        }
        if (esNuevo) {
          // amount_total/currency son el monto REAL cobrado en esta sesión
          // (Stripe ya ajusta el precio según el país), así que no hay que
          // inventar ni hardcodear el valor mensual/anual acá.
          const valorPago = typeof obj.amount_total === 'number' ? obj.amount_total / 100 : 2
          const moneda = (obj.currency || 'usd').toUpperCase()
          fireMetaSubscribeInBackground({
            userId,
            email: correoDestino,
            value: valorPago,
            currency: moneda,
            eventId: `stripe_subscribe_${obj.id}`,
          })
        }
      }
    } else if ((type === 'customer.subscription.updated' || type === 'customer.subscription.deleted') && obj) {
      const customerId = obj.customer
      if (customerId) {
        await handleSubscriptionChange(type, obj, event.created)
      }
    }

    return new Response('ok', { status: 200 })
  } catch (e) {
    // Devolvemos 200 igual para que Stripe no reintente sin parar;
    // el error queda en los logs de la función para revisar.
    console.error(e)
    await reportServerError('payment', 'stripe-webhook', 'Excepcion no controlada: ' + String((e as Error)?.message ?? e).slice(0, 150), 'exception', 'critical')
    return new Response('ok', { status: 200 })
  }
})

// Verifica la firma que manda Stripe en el header "Stripe-Signature"
// (formato "t=TIMESTAMP,v1=FIRMA"), calculando el HMAC-SHA256 del
// mismo cuerpo con el "signing secret" y comparándolo. Así nos
// asegura que el aviso viene de Stripe y no de cualquiera que le
// pegue a esta URL.
async function verifyStripeSignature(payload: string, signatureHeader: string, secret: string): Promise<'ok' | 'sin_firma' | 'mal_formada' | 'vencida' | 'no_coincide'> {
  if (!signatureHeader) return 'sin_firma'
  if (!secret) return 'no_coincide'
  // Stripe puede mandar VARIAS firmas v1 (cuando se rota el secreto): vale si coincide cualquiera.
  let timestamp = ''
  const firmas: string[] = []
  for (const p of signatureHeader.split(',')) {
    const i = p.indexOf('=')
    if (i < 0) continue
    const k = p.slice(0, i).trim(), v = p.slice(i + 1).trim()
    if (k === 't') timestamp = v
    else if (k === 'v1' && v) firmas.push(v)
  }
  if (!/^\d+$/.test(timestamp) || !firmas.length) return 'mal_formada'

  const signedPayload = `${timestamp}.${payload}`
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const sigBuffer = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signedPayload))
  const computedSig = Array.from(new Uint8Array(sigBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')

  if (!firmas.some((f) => timingSafeEqualHex(f, computedSig))) return 'no_coincide'
  // Tolerancia recomendada por Stripe: 5 minutos. Cada reintento de Stripe trae fecha nueva, así que no afecta entregas reales.
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return 'vencida'
  return 'ok'
}

// Comparación en tiempo constante (no revela cuántos caracteres coinciden).
function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

// ---- Plan comprado (2026-11-15) ----
// 'annual' | 'monthly' | null (null = no se pudo saber; se trata como mensual y no se rompe nada).
type Plan = 'annual' | 'monthly' | null

// La sesión de checkout no dice si el plan es anual, así que se consulta la suscripción en Stripe
// (el intervalo del precio es la fuente de verdad; la etiqueta metadata.plan que pone stripe-checkout
// es el respaldo). Con tiempo límite de 5 s: si Stripe tarda o falla, devuelve null.
async function detectPlan(session: any): Promise<Plan> {
  return (await detectSubscriptionInfo(session)).plan
}

// (2026-11-17) La misma consulta a la suscripcion devuelve ademas el FIN DEL PERIODO
// pagado (mensual o anual), para guardarlo desde el primer pago confirmado. Si Stripe no
// responde o no trae la fecha, queda null y no se escribe nada (no se inventa una fecha;
// la completa el siguiente aviso de la suscripcion).
async function detectSubscriptionInfo(session: any): Promise<{ plan: Plan; periodEnd: string | null }> {
  const none = { plan: null as Plan, periodEnd: null as string | null }
  try {
    const secret = Deno.env.get('STRIPE_SECRET_KEY') || ''
    const subId = typeof session?.subscription === 'string' ? session.subscription : session?.subscription?.id
    if (!secret || !subId) return none
    const res = await fetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(subId)}`, {
      headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return none
    const sub = await res.json()
    let plan: Plan = null
    const interval = sub?.items?.data?.[0]?.price?.recurring?.interval
    if (interval === 'year') plan = 'annual'
    else if (interval === 'month') plan = 'monthly'
    else if (sub?.metadata?.plan === 'annual') plan = 'annual'
    else if (sub?.metadata?.plan === 'monthly') plan = 'monthly'
    // Stripe movio este dato al "item" desde la API 2025-03-31 ("basil"): se mira primero ahi.
    const endUnix = sub?.items?.data?.[0]?.current_period_end ?? sub?.current_period_end
    const periodEnd = typeof endUnix === 'number' && Number.isFinite(endUnix) && endUnix > 0 ? new Date(endUnix * 1000).toISOString() : null
    return { plan, periodEnd }
  } catch (e) {
    console.error('Error detectando el plan (Stripe):', e)
    return none
  }
}

// Guarda el fin del periodo pagado SOLO si no hay fecha o la guardada es mas vieja: un aviso
// atrasado del primer pago nunca pisa una fecha mas nueva (p. ej. de una renovacion).
// Aparte y sin romper la activacion si falla.
async function saveRenewalDate(userId: string, periodEndIso: string | null): Promise<void> {
  if (!periodEndIso) return
  try {
    const { error } = await supabase
      .from('profiles')
      .update({ next_renewal_at: periodEndIso })
      .eq('id', userId)
      .or(`next_renewal_at.is.null,next_renewal_at.lt.${periodEndIso}`)
    if (error) console.error('No se pudo guardar next_renewal_at:', error)
  } catch (e) {
    console.error('No se pudo guardar next_renewal_at:', e)
  }
}

async function mandarCorreoBienvenida(destinatario: string, plan: Plan = null): Promise<boolean> {
  const anual = plan === 'annual'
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
          subject: anual ? '¡Comienza tu año de aprendizaje con Inglés con Leo!' : '¡Tu membresía de Inglés con Leo ya está activa!',
          html: anual ? HTML_BIENVENIDA_ANUAL : HTML_BIENVENIDA,
          text: anual ? TEXT_BIENVENIDA_ANUAL : TEXT_BIENVENIDA,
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
async function ensureMemberWelcome(userId: string, email: string, plan: Plan = null): Promise<void> {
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
    const ok = await mandarCorreoBienvenida(email, plan)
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

// Bienvenida para quien compra el plan ANUAL (2026-11-15). Mismo estilo que HTML_BIENVENIDA, pero
// reconoce la decisión de comprometerse un año y lo guía a construir el hábito. Sin promesas extra:
// no menciona renovaciones, descuentos ni reembolsos.
const HTML_BIENVENIDA_ANUAL = `
<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>¡Comienza tu año de aprendizaje con Inglés con Leo!</title>
<style>
@media (max-width:600px){ .icl-card{padding:26px 20px !important;} .icl-h1{font-size:22px !important;} }
@media (prefers-color-scheme: dark){ .icl-bg{background-color:#0B0F19 !important;} .icl-card{background-color:#151A26 !important; border-color:#2A3142 !important;} .icl-text{color:#E7E9EF !important;} .icl-h1{color:#FFFFFF !important;} .icl-muted{color:#A3AAB8 !important;} .icl-box{background-color:#1C2440 !important;} }
</style></head>
<body style="margin:0; padding:0; background-color:#F2F3F5;">
<div style="display:none; max-height:0; overflow:hidden; opacity:0; color:transparent;">Doce meses para avanzar a tu ritmo con el Método Leo.&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="icl-bg" bgcolor="#F2F3F5" style="background-color:#F2F3F5;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
<tr><td bgcolor="#0B0F19" style="background-color:#0B0F19; border-radius:14px 14px 0 0; padding:18px 28px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td valign="middle" width="44"><img src="https://inglesconleo.com/icon-192.png" width="44" height="44" alt="Inglés con Leo" style="display:block; font-family:Arial, Helvetica, sans-serif; font-size:11px; color:#FFFFFF; width:44px; height:44px; border:0; border-radius:10px;"></td>
<td valign="middle" style="padding-left:12px; font-family:Arial, Helvetica, sans-serif;"><span style="font-size:17px; font-weight:bold; color:#FFFFFF;">Inglés con Leo</span><br><span style="font-size:12px; color:#9DB0FF;">Academia de inglés &middot; Método Leo</span></td>
</tr></table></td></tr>
<tr><td height="4" bgcolor="#3554F0" style="background-color:#3554F0; height:4px; font-size:0; line-height:0;">&nbsp;</td></tr>
<tr><td class="icl-card" bgcolor="#FFFFFF" style="background-color:#FFFFFF; padding:34px 34px 30px; border:1px solid #E4E6EB; border-top:0; border-radius:0 0 14px 14px;">
<h1 class="icl-h1" style="margin:0 0 18px; font-family:Arial, Helvetica, sans-serif; font-size:24px; line-height:1.3; color:#0B0F19;">¡Te doy la bienvenida a la Academia Inglés con Leo!</h1><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">Gracias por elegir el plan anual y confiar en mi método de enseñanza.</p><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">He creado esta academia basándome en más de 12 años de experiencia enseñando inglés, con un método probado que da resultados y que te permite aprender de manera sencilla, práctica y efectiva.</p><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333; margin-bottom:6px;">Ahora tienes doce meses para avanzar a tu ritmo y aprovechar todo lo que incluye tu membresía:</p><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 20px;"><tr><td valign="top" style="padding:5px 10px 5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#3554F0; font-weight:bold;">&#10003;</td><td class="icl-text" style="padding:5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#1B2333;">Cursos paso a paso con evaluaciones e insignias.</td></tr><tr><td valign="top" style="padding:5px 10px 5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#3554F0; font-weight:bold;">&#10003;</td><td class="icl-text" style="padding:5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#1B2333;">Práctica ilimitada de ejercicios.</td></tr><tr><td valign="top" style="padding:5px 10px 5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#3554F0; font-weight:bold;">&#10003;</td><td class="icl-text" style="padding:5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#1B2333;">Plan de estudio personalizado.</td></tr><tr><td valign="top" style="padding:5px 10px 5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#3554F0; font-weight:bold;">&#10003;</td><td class="icl-text" style="padding:5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#1B2333;">Repaso de errores y seguimiento de tu progreso.</td></tr><tr><td valign="top" style="padding:5px 10px 5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#3554F0; font-weight:bold;">&#10003;</td><td class="icl-text" style="padding:5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#1B2333;">Clases interactivas y mucho más.</td></tr></table><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">También quiero presentarte a Riso AI, el asistente de la academia.</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 22px;"><tr><td class="icl-box" bgcolor="#EEF1FE" style="background-color:#EEF1FE; border-left:4px solid #3554F0; border-radius:10px; padding:16px 18px; font-family:Arial, Helvetica, sans-serif;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr><td valign="top" width="64" style="padding:0 14px 0 0;"><img src="https://inglesconleo.com/riso/img/riso-correo.png" width="64" height="95" alt="Riso AI" style="display:block; width:64px; height:95px; border:0;"></td><td valign="top"><p style="margin:0 0 6px; font-size:12px; font-weight:bold; letter-spacing:0.6px; text-transform:uppercase; color:#3554F0;">Riso AI, el asistente de la academia</p><p class="icl-text" style="margin:0; font-size:15px; line-height:1.6; color:#1B2333;">Potenciado por inteligencia artificial, Riso AI complementa mi método de enseñanza, ayudándote a comprender mejor tus errores, aclarar tus dudas y reforzar lo aprendido.</p></td></tr></table></td></tr></table><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:10px auto 26px;"><tr><td align="center" bgcolor="#3554F0" style="background-color:#3554F0; border-radius:10px;"><a href="https://inglesconleo.com/miembros.html" style="display:inline-block; padding:15px 32px; font-family:Arial, Helvetica, sans-serif; font-size:16px; font-weight:bold; line-height:1.2; color:#FFFFFF; text-decoration:none; border-radius:10px;">Comenzar mi aprendizaje &rarr;</a></td></tr></table><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">Mi recomendación es sencilla: dedica unos minutos al inglés con regularidad y avanza a tu propio ritmo.</p><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">Quiero que sepas que estamos aquí para ayudarte. Tu opinión es fundamental para seguir mejorando la academia.</p><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">Si tienes alguna duda o sugerencia, responde directamente a este correo. Leeré personalmente tus comentarios.</p><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">Gracias por confiar en mi método.</p><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;"><strong>¡Seguimos aprendiendo!</strong></p><p class="icl-text" style="margin:22px 0 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.4; color:#1B2333;"><strong>Profe Leo</strong><br><span class="icl-muted" style="font-size:13px; color:#6B7280;">Fundador de Inglés con Leo</span></p>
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
// Version de texto plano de la bienvenida (la misma informacion que el HTML, para clientes sin HTML).
const TEXT_BIENVENIDA_ANUAL = `¡Te doy la bienvenida a la Academia Inglés con Leo!

Gracias por elegir el plan anual y confiar en mi método de enseñanza.

He creado esta academia basándome en más de 12 años de experiencia enseñando inglés, con un método probado que da resultados y que te permite aprender de manera sencilla, práctica y efectiva.

Ahora tienes doce meses para avanzar a tu ritmo y aprovechar todo lo que incluye tu membresía:
- Cursos paso a paso con evaluaciones e insignias.
- Práctica ilimitada de ejercicios.
- Plan de estudio personalizado.
- Repaso de errores y seguimiento de tu progreso.
- Clases interactivas y mucho más.

También quiero presentarte a Riso AI, el asistente de la academia.

Potenciado por inteligencia artificial, Riso AI complementa mi método de enseñanza, ayudándote a comprender mejor tus errores, aclarar tus dudas y reforzar lo aprendido.

Comenzar mi aprendizaje: https://inglesconleo.com/miembros.html

Mi recomendación es sencilla: dedica unos minutos al inglés con regularidad y avanza a tu propio ritmo.

Quiero que sepas que estamos aquí para ayudarte. Tu opinión es fundamental para seguir mejorando la academia.

Si tienes alguna duda o sugerencia, responde directamente a este correo. Leeré personalmente tus comentarios.

Gracias por confiar en mi método.

¡Seguimos aprendiendo!

Profe Leo
Fundador de Inglés con Leo`
