// ============================================================
// Inglés con Leo — Edge Function: paypal-webhook
//
// PayPal llama a esta URL cada vez que pasa algo con una
// suscripción (se activa, se cancela, se suspende). Esta función:
//   1. Verifica que el aviso venga realmente de PayPal, llamando a
//      la API de verificación de firmas de PayPal (así no hay que
//      implementar a mano el algoritmo de firma).
//   2. Si la suscripción se activó (BILLING.SUBSCRIPTION.ACTIVATED),
//      activa is_member=true en profiles y guarda el id de la
//      suscripción (para identificar a este usuario en avisos
//      futuros, como la cancelación).
//   3. Si es la primera vez que se activa (no ya era miembro), le
//      manda un correo de bienvenida usando Resend, igual que hacen
//      mp-webhook.ts y stripe-webhook.ts.
//   4. Si la suscripción se cancela, suspende o expira, desactiva
//      is_member.
//
// El id de usuario viaja en "custom_id" (lo puso paypal-checkout al
// crear la suscripción), así que no importa con qué correo haya
// pagado la persona dentro de PayPal.
//
// Variables de entorno (Supabase -> Edge Functions -> Secrets):
//   PAYPAL_CLIENT_ID           la misma Client ID de paypal-checkout
//   PAYPAL_CLIENT_SECRET       el mismo Secret de paypal-checkout
//   PAYPAL_WEBHOOK_ID          el id del webhook que crees en PayPal
//                              (developer.paypal.com -> tu app ->
//                              Webhooks -> Add Webhook). Ver DEVLOG
//                              para instrucciones.
//   PAYPAL_MODE                'live' o 'sandbox', igual que en
//                              paypal-checkout.ts
//   PAYPAL_PLAN_ID_ANNUAL      (OPCIONAL, 2026-11-19) id del Plan ANUAL de
//                              PayPal ($20 USD cada 12 meses). Sin el, esta
//                              funcion se comporta exactamente como antes
//                              (solo mensual). NO se borra al apagar la venta
//                              del anual (eso lo hace PAYPAL_ANNUAL_CHECKOUT en
//                              paypal-checkout.ts): asi quien ya contrato el
//                              anual sigue siendo atendido.
//   SUPABASE_URL                (ya viene puesta sola)
//   SUPABASE_SERVICE_ROLE_KEY   la "service_role" key (Project Settings -> API).
//                               Esta SÍ es secreta — nunca va en el sitio web,
//                               solo acá como secreto de la función.
//   RESEND_API_KEY              la misma que ya usan mp-webhook.ts y
//                               stripe-webhook.ts para mandar el correo
//                               de bienvenida (los secretos de Supabase se
//                               comparten entre todas las funciones, así
//                               que si ya la tienes puesta no hay que
//                               agregarla de nuevo).
// ============================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const PAYPAL_CLIENT_ID = Deno.env.get('PAYPAL_CLIENT_ID')!
const PAYPAL_CLIENT_SECRET = Deno.env.get('PAYPAL_CLIENT_SECRET')!
const PAYPAL_WEBHOOK_ID = Deno.env.get('PAYPAL_WEBHOOK_ID')!
const PAYPAL_MODE = (Deno.env.get('PAYPAL_MODE') || 'live').trim().toLowerCase()
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')!
// Respaldo de correo (2026-11-15): por defecto los correos salen directo por Resend. Si algun dia Resend
// pausa los envios, basta crear el secreto MAIL_API_URL con la direccion de la funcion mail-relay
// (y MAIL_PROVIDER=brevo en esa funcion). Sin ese secreto no cambia nada.
const MAIL_API_URL = Deno.env.get('MAIL_API_URL') || 'https://api.resend.com/emails'

const PAYPAL_API_BASE = PAYPAL_MODE === 'sandbox'
  ? 'https://api-m.sandbox.paypal.com'
  : 'https://api-m.paypal.com'

// Plan ANUAL de PayPal (2026-11-19). Opcional y con respaldo vacio: sin el, nada de lo anual se activa.
const PAYPAL_PLAN_ID_ANNUAL = (Deno.env.get('PAYPAL_PLAN_ID_ANNUAL') || '').trim()
const ANNUAL_PRICE = 20
const ANNUAL_CURRENCY = 'USD'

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

// Eventos de PayPal que SÍ cuentan como "ya no es miembro activo".
const CANCEL_EVENTS = new Set([
  'BILLING.SUBSCRIPTION.CANCELLED',
  'BILLING.SUBSCRIPTION.SUSPENDED',
  'BILLING.SUBSCRIPTION.EXPIRED',
])

Deno.serve(async (req: Request) => {
  try {
    const rawBody = await req.text()
    const headers = Object.fromEntries(req.headers.entries())

    const isValid = await verifyPaypalSignature(rawBody, headers)
    if (!isValid) {
      console.error('Firma de PayPal inválida, aviso ignorado.')
      await reportServerError('webhook', 'paypal-webhook', 'Firma de PayPal invalida', 'bad_signature', 'warning')
      return new Response('invalid signature', { status: 400 })
    }

    const event = JSON.parse(rawBody)
    const type = event.event_type
    const resource = event.resource || {}

    // ---- Plan ANUAL de PayPal (2026-11-19) ----
    // Solo entra aqui lo que PayPal identifica como del plan anual (PAYPAL_PLAN_ID_ANNUAL configurado). Lo demas, en
    // especial TODO lo mensual, sigue por el codigo de abajo sin ningun cambio.
    if (PAYPAL_PLAN_ID_ANNUAL && type === 'BILLING.SUBSCRIPTION.ACTIVATED' && resource.plan_id === PAYPAL_PLAN_ID_ANNUAL) {
      const r = await activateAnnualFromPaypal(String(resource.id || ''), null)
      // 'retry': PayPal aun no muestra el cobro o no se pudo confirmar -> 503 para que reintente el aviso.
      return r === 'retry' ? new Response('retry', { status: 503 }) : new Response('ok', { status: 200 })
    }
    if (PAYPAL_PLAN_ID_ANNUAL && type === 'PAYMENT.SALE.COMPLETED' && resource.billing_agreement_id) {
      const r = await handleAnnualSale(String(resource.billing_agreement_id), resource)
      if (r === 'retry') return new Response('retry', { status: 503 })
      if (r === 'done') return new Response('ok', { status: 200 })
      // 'not_annual': no es del plan anual (o no se pudo saber) -> sigue el flujo mensual de siempre, abajo.
    }
    // Cancelar el plan ANUAL detiene la renovacion pero conserva el acceso hasta la fecha ya pagada (2026-11-19).
    // SUSPENDED y EXPIRED del anual, y TODO lo mensual, siguen quitando el acceso al instante como siempre.
    if (PAYPAL_PLAN_ID_ANNUAL && type === 'BILLING.SUBSCRIPTION.CANCELLED' && resource.id) {
      const r = await handleAnnualCancellation(String(resource.id), resource.plan_id)
      if (r === 'done') return new Response('ok', { status: 200 })
      // 'not_annual': no es del anual -> sigue el flujo mensual de siempre, abajo.
    }

    if (type === 'BILLING.SUBSCRIPTION.ACTIVATED') {
      const userId = resource.custom_id
      const subscriptionId = resource.id
      const paypalEmail = resource.subscriber && resource.subscriber.email_address

      if (userId) {
        // Primero vemos si YA era miembro, para no mandar el correo
        // de bienvenida otra vez en cada aviso futuro.
        const { data: existing } = await supabase
          .from('profiles')
          .select('is_member, email')
          .eq('id', userId)
          .maybeSingle()

        const yaEraMiembro = !!(existing && existing.is_member)
        const correoDestino = (existing && existing.email) || paypalEmail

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
        // no existiera todavía, esto la crea directamente en vez de no
        // hacer nada. Si ya existe, la actualiza normal (no borra el
        // resto de sus columnas).
        const { error } = await supabase
          .from('profiles')
          .upsert(
            {
              id: userId,
              email: correoDestino,
              is_member: true,
              ...(esNuevo ? { member_since: new Date().toISOString() } : {}),
              paypal_subscription_id: subscriptionId,
            },
            { onConflict: 'id' }
          )
        if (error) {
          console.error('Error activando miembro (PayPal):', error)
          await reportServerError('payment', 'paypal-webhook', 'Error activando miembro tras un pago', 'activate_' + (error.code || 'db'), 'critical')
        }
        if (correoDestino) {
          await ensureMemberWelcome(userId, correoDestino)
        }
        // subscriptionDetails solo se llena si de verdad se hizo una
        // consulta a la API de PayPal más abajo (para poder reusarla en
        // refreshNextRenewal sin pedir el mismo dato dos veces). Si se
        // deja en null, refreshNextRenewal simplemente hace su propia
        // consulta normal, igual que siempre.
        let subscriptionDetails: any = null
        let sePidioDetalleAparte = false
        if (esNuevo) {
          // Monto real del primer cobro: primero se busca en el propio
          // aviso (algunos avisos de PayPal ya traen billing_info), y
          // solo si no viene ahí se consulta la suscripción aparte.
          let lastPaymentAmount = resource.billing_info && resource.billing_info.last_payment && resource.billing_info.last_payment.amount
          if (!lastPaymentAmount && subscriptionId) {
            subscriptionDetails = await fetchPaypalSubscriptionDetails(subscriptionId)
            sePidioDetalleAparte = true
            lastPaymentAmount = subscriptionDetails && subscriptionDetails.billing_info && subscriptionDetails.billing_info.last_payment && subscriptionDetails.billing_info.last_payment.amount
          }
          // Si por lo que sea PayPal todavía no trae el monto real en
          // ningún lado, se usa el precio fijo del plan mensual como
          // último respaldo (PayPal solo ofrece mensual, $2 USD, ver
          // PAYPAL_PLAN_ID en paypal-checkout.ts).
          const valorPago = lastPaymentAmount ? parseFloat(lastPaymentAmount.value) : 2
          const moneda = lastPaymentAmount ? lastPaymentAmount.currency_code : 'USD'
          fireMetaSubscribeInBackground({
            userId,
            email: correoDestino,
            value: valorPago,
            currency: moneda,
            eventId: `paypal_subscribe_${subscriptionId}`,
          })
        }
        // Próxima fecha de cobro, para la "zona de silencio" de los
        // correos de reactivación de miembros (ver
        // upgrade-nudge-emails.ts). El aviso de activación no siempre
        // trae esta fecha, así que se consulta aparte (reusando
        // subscriptionDetails solo si de verdad ya se pidió arriba; si
        // no, refreshNextRenewal hace su propia consulta, igual que
        // siempre).
        if (subscriptionId) {
          await refreshNextRenewal(subscriptionId, sePidioDetalleAparte ? subscriptionDetails : undefined)
        }
      }
    } else if (CANCEL_EVENTS.has(type)) {
      const subscriptionId = resource.id
      if (subscriptionId) {
        const { error } = await supabase
          .from('profiles')
          .update({ is_member: false })
          .eq('paypal_subscription_id', subscriptionId)
        if (error) {
          console.error('Error desactivando miembro (PayPal):', error)
          await reportServerError('payment', 'paypal-webhook', 'Error desactivando miembro', 'deactivate_' + (error.code || 'db'), 'error')
        }
      }
    } else if (type === 'BILLING.SUBSCRIPTION.RE-ACTIVATED') {
      // Una suscripción SUSPENDIDA (por ejemplo por cobros fallidos) que
      // se vuelve a activar manda este evento, NO el de ACTIVATED. Antes
      // se ignoraba y la persona se quedaba sin acceso aunque ya
      // estuviera pagando (2026-10-20). Aquí solo se RECUPERA a quien ya
      // era miembro: no crea perfiles, no manda bienvenida ni evento a Meta.
      const subscriptionId = resource.id
      if (subscriptionId) {
        const resultado = await reactivateMemberFromPaypal(subscriptionId)
        if (resultado === 'unavailable') {
          // PayPal no pudo confirmarse en este momento: se responde 503
          // para que PayPal reintente el aviso en vez de perder la
          // reactivación para siempre.
          return new Response('retry', { status: 503 })
        }
      }
    } else if (type === 'PAYMENT.SALE.COMPLETED') {
      // Se dispara en cada cobro recurrente ya hecho de una
      // suscripción (no solo en la activación). Se usa SOLO para
      // mantener next_renewal_at al día mes a mes: no toca is_member
      // ni ninguna otra columna.
      const billingAgreementId = resource.billing_agreement_id
      if (billingAgreementId) {
        // onlyAdvance: un aviso repetido o atrasado nunca puede
        // devolver la fecha a una anterior (ver refreshNextRenewal).
        await refreshNextRenewal(billingAgreementId, undefined, true)
      }
    }

    return new Response('ok', { status: 200 })
  } catch (e) {
    // Devolvemos 200 igual para que PayPal no reintente sin parar;
    // el error queda en los logs de la función para revisar.
    console.error(e)
    await reportServerError('payment', 'paypal-webhook', 'Excepcion no controlada: ' + String((e as Error)?.message ?? e).slice(0, 150), 'exception', 'critical')
    return new Response('ok', { status: 200 })
  }
})

// PayPal no manda un secreto de firma como Stripe: en vez de eso,
// hay que reenviarle el aviso completo (con sus headers de firma) a
// su propia API de verificación, y ella responde si es válido o no.
async function verifyPaypalSignature(rawBody: string, headers: Record<string, string>): Promise<boolean> {
  if (!PAYPAL_WEBHOOK_ID) return false
  const transmissionId = headers['paypal-transmission-id']
  const transmissionTime = headers['paypal-transmission-time']
  const certUrl = headers['paypal-cert-url']
  const authAlgo = headers['paypal-auth-algo']
  const transmissionSig = headers['paypal-transmission-sig']
  if (!transmissionId || !transmissionTime || !certUrl || !authAlgo || !transmissionSig) {
    return false
  }

  const accessToken = await getPaypalAccessToken()
  if (!accessToken) return false

  let webhookEvent: unknown
  try {
    webhookEvent = JSON.parse(rawBody)
  } catch (_e) {
    return false
  }

  try {
    const res = await fetch(`${PAYPAL_API_BASE}/v1/notifications/verify-webhook-signature`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        transmission_id: transmissionId,
        transmission_time: transmissionTime,
        cert_url: certUrl,
        auth_algo: authAlgo,
        transmission_sig: transmissionSig,
        webhook_id: PAYPAL_WEBHOOK_ID,
        webhook_event: webhookEvent,
      }),
    })
    const data = await res.json()
    return data.verification_status === 'SUCCESS'
  } catch (e) {
    console.error('Error verificando firma de PayPal:', e)
    return false
  }
}

async function getPaypalAccessToken(): Promise<string | null> {
  try {
    const res = await fetch(`${PAYPAL_API_BASE}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + btoa(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    })
    const data = await res.json()
    if (!res.ok || !data.access_token) {
      console.error('Error obteniendo token de PayPal:', data)
      return null
    }
    return data.access_token
  } catch (e) {
    console.error(e)
    return null
  }
}

// Consulta el detalle completo de una suscripción en PayPal (incluye
// billing_info.next_billing_time y billing_info.last_payment.amount).
// Se comparte entre refreshNextRenewal y el evento Subscribe de Meta
// para no pedirle a PayPal el mismo dato dos veces.
async function fetchPaypalSubscriptionDetails(subscriptionId: string): Promise<any | null> {
  try {
    const accessToken = await getPaypalAccessToken()
    if (!accessToken) return null
    const res = await fetch(`${PAYPAL_API_BASE}/v1/billing/subscriptions/${subscriptionId}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (!res.ok) return null
    return await res.json()
  } catch (e) {
    console.error('Error consultando la suscripción de PayPal:', e)
    return null
  }
}

// Reactivación de una suscripción de PayPal que estaba suspendida.
// NO se confía solo en el aviso: se le pregunta a PayPal en este
// momento cómo está la suscripción, y solo se reactiva si:
//   1. PayPal la reporta ACTIVE ahora mismo,
//   2. es del plan de la tienda (PAYPAL_PLAN_ID, si está configurado),
//   3. ya pertenece a un perfil que la tiene guardada
//      (paypal_subscription_id): nunca se crea un perfil ni se adivina
//      el usuario por el aviso.
// Devuelve: 'reactivated' | 'already_member' | 'not_active' |
//           'wrong_plan' | 'no_profile' | 'unavailable' (no se pudo
//           consultar a PayPal o la base: conviene reintentar).
// Solo toca is_member; la fecha de renovación se refresca aparte.
async function reactivateMemberFromPaypal(subscriptionId: string): Promise<string> {
  try {
    const details = await fetchPaypalSubscriptionDetails(subscriptionId)
    if (!details) return 'unavailable'
    if (details.id && details.id !== subscriptionId) return 'not_active'
    if (String(details.status || '').toUpperCase() !== 'ACTIVE') return 'not_active'
    const expectedPlan = Deno.env.get('PAYPAL_PLAN_ID') || ''
    if (expectedPlan && details.plan_id && details.plan_id !== expectedPlan && !(PAYPAL_PLAN_ID_ANNUAL && details.plan_id === PAYPAL_PLAN_ID_ANNUAL)) {
      await reportServerError('payment', 'paypal-webhook', 'Reactivacion de un plan que no es el de la tienda', 'reactivate_wrong_plan', 'warning')
      return 'wrong_plan'
    }
    const { data: profile, error: readError } = await supabase
      .from('profiles')
      .select('id, is_member')
      .eq('paypal_subscription_id', subscriptionId)
      .maybeSingle()
    if (readError) {
      console.error('Error buscando perfil para reactivar (PayPal):', readError)
      return 'unavailable'
    }
    if (!profile) {
      await reportServerError('payment', 'paypal-webhook', 'Reactivacion sin perfil que tenga esa suscripcion', 'reactivate_no_profile', 'warning')
      return 'no_profile'
    }
    if (profile.is_member) {
      await refreshNextRenewal(subscriptionId, details)
      return 'already_member'
    }
    const { error } = await supabase
      .from('profiles')
      .update({ is_member: true })
      .eq('paypal_subscription_id', subscriptionId)
      .eq('is_member', false)
    if (error) {
      console.error('Error reactivando miembro (PayPal):', error)
      await reportServerError('payment', 'paypal-webhook', 'Error reactivando miembro', 'reactivate_' + (error.code || 'db'), 'critical')
      return 'unavailable'
    }
    await refreshNextRenewal(subscriptionId, details)
    return 'reactivated'
  } catch (e) {
    console.error('Error reactivando miembro (PayPal):', e)
    return 'unavailable'
  }
}

// ---- Plan ANUAL de PayPal (2026-11-19) ----
// Cobro del plan anual confirmado con datos de PayPal. Fuente: el aviso de pago (PAYMENT.SALE.COMPLETED) si lo hay,
// y si no el ultimo cobro de la suscripcion (billing_info.last_payment). Devuelve:
//   { value, currency }  cobro de $20 USD confirmado
//   'none'               PayPal aun no muestra ningun cobro (puede tardar unos segundos)
//   'wrong'              hay un cobro pero NO es de $20 USD (plan mal configurado): no se da acceso
function confirmedAnnualPayment(details: any, sale: any | null): { value: number; currency: string } | 'none' | 'wrong' {
  let value: number | null = null
  let currency = ''
  if (sale) {
    if (String(sale.state || '').toLowerCase() !== 'completed') return 'none'
    value = sale.amount ? Number(sale.amount.total) : NaN
    currency = sale.amount ? String(sale.amount.currency || '').toUpperCase() : ''
  } else {
    const lp = details && details.billing_info && details.billing_info.last_payment
    if (!lp || !lp.amount) return 'none'
    value = Number(lp.amount.value)
    currency = String(lp.amount.currency_code || '').toUpperCase()
  }
  if (Number.isFinite(value) && value === ANNUAL_PRICE && currency === ANNUAL_CURRENCY) return { value, currency }
  return 'wrong'
}

// Activa el acceso de quien contrato el plan ANUAL, solo despues de confirmar con PayPal: la suscripcion (id y estado
// ACTIVE), que sea del plan anual y el cobro de $20 USD. El usuario sale del custom_id que PayPal guarda en la
// suscripcion (no de un dato suelto). Es seguro repetirla: un aviso duplicado solo refresca la fecha, sin bienvenida
// ni evento a Meta de nuevo. Devuelve 'ok' (atendido o ignorado a proposito) o 'retry' (PayPal debe reintentar el aviso).
async function activateAnnualFromPaypal(subscriptionId: string, sale: any | null, prefetched?: any): Promise<'ok' | 'retry'> {
  try {
    if (!subscriptionId) return 'ok'
    const details = prefetched || await fetchPaypalSubscriptionDetails(subscriptionId)
    if (!details) return 'retry'
    if (details.id !== subscriptionId || details.plan_id !== PAYPAL_PLAN_ID_ANNUAL) {
      await reportServerError('payment', 'paypal-webhook', 'Aviso del plan anual que no coincide con la suscripcion en PayPal', 'annual_plan_mismatch', 'warning')
      return 'ok'
    }
    if (String(details.status || '').toUpperCase() !== 'ACTIVE') return 'ok'
    const payment = confirmedAnnualPayment(details, sale)
    if (payment === 'none') return 'retry'
    if (payment === 'wrong') {
      await reportServerError('payment', 'paypal-webhook', 'Cobro del plan anual distinto de 20 USD: no se dio acceso', 'annual_wrong_amount', 'critical')
      return 'ok'
    }
    const userId = typeof details.custom_id === 'string' ? details.custom_id : ''
    if (!userId) {
      await reportServerError('payment', 'paypal-webhook', 'Suscripcion anual sin usuario asociado (custom_id)', 'annual_no_user', 'critical')
      return 'ok'
    }
    const paypalEmail = details.subscriber && details.subscriber.email_address
    const { data: existing, error: readError } = await supabase
      .from('profiles')
      .select('is_member, email, paypal_subscription_id')
      .eq('id', userId)
      .maybeSingle()
    if (readError) {
      console.error('Error leyendo el perfil (PayPal anual):', readError)
      return 'retry'
    }
    const correoDestino = (existing && existing.email) || paypalEmail
    if (existing && existing.is_member) {
      if (existing.paypal_subscription_id === subscriptionId) {
        // Aviso repetido o renovacion: solo la fecha (nunca hacia atras) y la bienvenida si faltara. Sin Meta.
        await refreshNextRenewal(subscriptionId, details, true)
        if (correoDestino) await ensureMemberWelcome(userId, correoDestino)
        return 'ok'
      }
      // Ya era miembro por otra suscripcion: no se pisa nada. Se avisa porque puede haber un cobro doble por devolver.
      await reportServerError('payment', 'paypal-webhook', 'Plan anual pagado por una cuenta que ya tenia membresia: revisar cobro doble', 'annual_duplicate_subscription', 'critical')
      return 'ok'
    }
    const ahora = new Date().toISOString()
    if (existing) {
      // Un solo paso atomico: solo UNA copia del aviso logra pasar de no-miembro a miembro (filtra is_member=false).
      const { data: reclamado, error } = await supabase
        .from('profiles')
        .update({ is_member: true, member_since: ahora, member_welcome_sent_at: null, member_welcome_claimed_at: null, paypal_subscription_id: subscriptionId })
        .eq('id', userId)
        .eq('is_member', false)
        .select('id')
      if (error) {
        console.error('Error activando miembro anual (PayPal):', error)
        await reportServerError('payment', 'paypal-webhook', 'Error activando miembro anual tras un pago', 'annual_activate_' + (error.code || 'db'), 'critical')
        return 'retry'
      }
      if (!reclamado || !reclamado.length) {
        // Otra copia del mismo aviso ganó la carrera: ella ya activo, mando la bienvenida y el evento. Aqui solo la fecha.
        await refreshNextRenewal(subscriptionId, details, true)
        return 'ok'
      }
    } else {
      const { error } = await supabase
        .from('profiles')
        .upsert({ id: userId, email: paypalEmail, is_member: true, member_since: ahora, paypal_subscription_id: subscriptionId }, { onConflict: 'id' })
      if (error) {
        console.error('Error creando miembro anual (PayPal):', error)
        await reportServerError('payment', 'paypal-webhook', 'Error activando miembro anual tras un pago', 'annual_activate_' + (error.code || 'db'), 'critical')
        return 'retry'
      }
    }
    if (correoDestino) await ensureMemberWelcome(userId, correoDestino)
    // Meta: una sola vez por suscripcion (solo la copia que activo), con el importe REAL del cobro.
    fireMetaSubscribeInBackground({
      userId,
      email: correoDestino,
      value: payment.value,
      currency: payment.currency,
      eventId: `paypal_subscribe_${subscriptionId}`,
    })
    await refreshNextRenewal(subscriptionId, details)
    return 'ok'
  } catch (e) {
    console.error('Error en el plan anual de PayPal:', e)
    return 'retry'
  }
}

// Cancelacion del plan ANUAL: NO quita el acceso. Deja anotado hasta cuando esta pagado (paypal_access_until, que es el
// next_renewal_at guardado al confirmar el cobro) y de que suscripcion es (paypal_access_sub). Una tarea de la base de datos
// (suspend_expired_paypal_annual, ver supabase/migrations/20261119180000_paypal_annual_access_until.sql) quita el acceso al
// llegar esa fecha, y solo si la cuenta sigue ligada a esa misma suscripcion (si despues contrato otra, no se le toca).
// Si no hay fecha futura guardada, o la base no tiene aun las columnas, se aplica la regla de siempre (quitar el acceso)
// y se avisa: es mejor cortar que regalar acceso sin fecha. Es seguro repetirla.
async function handleAnnualCancellation(subscriptionId: string, planIdFromEvent: any): Promise<'done' | 'not_annual'> {
  let planId = typeof planIdFromEvent === 'string' ? planIdFromEvent : ''
  if (!planId) {
    const details = await fetchPaypalSubscriptionDetails(subscriptionId)
    planId = details && typeof details.plan_id === 'string' ? details.plan_id : ''
  }
  if (planId !== PAYPAL_PLAN_ID_ANNUAL) return 'not_annual'
  const { data: prof, error: readError } = await supabase
    .from('profiles')
    .select('id, is_member, next_renewal_at')
    .eq('paypal_subscription_id', subscriptionId)
    .maybeSingle()
  const removeNow = async () => {
    const { error } = await supabase.from('profiles').update({ is_member: false }).eq('paypal_subscription_id', subscriptionId)
    if (error) {
      console.error('Error desactivando miembro anual (PayPal):', error)
      await reportServerError('payment', 'paypal-webhook', 'Error desactivando miembro', 'deactivate_' + (error.code || 'db'), 'error')
    }
  }
  if (readError) {
    console.error('Error leyendo el perfil (cancelacion anual):', readError)
    await removeNow()
    return 'done'
  }
  if (!prof) return 'done'
  const until = prof.next_renewal_at ? Date.parse(String(prof.next_renewal_at)) : NaN
  if (!prof.is_member || Number.isNaN(until) || until <= Date.now()) {
    await removeNow()
    return 'done'
  }
  const { error } = await supabase
    .from('profiles')
    .update({ paypal_access_until: new Date(until).toISOString(), paypal_access_sub: subscriptionId })
    .eq('paypal_subscription_id', subscriptionId)
  if (error) {
    console.error('Error guardando el fin de acceso anual (PayPal):', error)
    await reportServerError('payment', 'paypal-webhook', 'No se pudo guardar el fin de acceso del anual (falta aplicar la migracion?): se quito el acceso', 'annual_access_until_' + (error.code || 'db'), 'critical')
    await removeNow()
  }
  return 'done'
}

// PAYMENT.SALE.COMPLETED: solo si la suscripcion es del plan ANUAL se atiende aqui. Si PayPal no responde o no es del
// anual, devuelve 'not_annual' y el aviso sigue por el flujo mensual de siempre (que no depende de esta consulta).
async function handleAnnualSale(billingAgreementId: string, sale: any): Promise<'done' | 'retry' | 'not_annual'> {
  const details = await fetchPaypalSubscriptionDetails(billingAgreementId)
  if (!details || details.plan_id !== PAYPAL_PLAN_ID_ANNUAL) return 'not_annual'
  const r = await activateAnnualFromPaypal(billingAgreementId, sale, details)
  return r === 'retry' ? 'retry' : 'done'
}

// Guarda billing_info.next_billing_time (si viene) en next_renewal_at.
// No toca is_member ni nada más: es solo para saber cuándo NO mandar
// los correos de reactivación de miembros (ver
// upgrade-nudge-emails.ts). Si PayPal no trae esa fecha por lo que
// sea, no se escribe nada (no se inventa una fecha aproximada).
// Acepta un "prefetched" opcional (el mismo detalle que ya se haya
// consultado para el evento Subscribe de Meta) para no repetir la
// llamada a la API de PayPal.
async function refreshNextRenewal(subscriptionId: string, prefetched?: any | null, onlyAdvance = false) {
  try {
    const data = prefetched !== undefined ? prefetched : await fetchPaypalSubscriptionDetails(subscriptionId)
    const nextBillingTime = data && data.billing_info && data.billing_info.next_billing_time
    if (nextBillingTime) {
      // La fecha es siempre la que devuelve PayPal en este momento,
      // nunca una calculada a mano. Si no es una fecha valida, no se escribe.
      if (Number.isNaN(Date.parse(String(nextBillingTime)))) return
      let query = supabase
        .from('profiles')
        .update({ next_renewal_at: nextBillingTime })
        .eq('paypal_subscription_id', subscriptionId)
      if (onlyAdvance) {
        // Solo se escribe si la fecha nueva es POSTERIOR a la guardada
        // (o no hay ninguna): evita que eventos duplicados o fuera de
        // orden pisen una fecha correcta con una vieja.
        query = query.or(`next_renewal_at.is.null,next_renewal_at.lt.${new Date(nextBillingTime).toISOString()}`)
      }
      const { error } = await query
      if (error) console.error('Error guardando next_renewal_at (PayPal):', error)
    }
  } catch (e) {
    console.error('Error consultando la próxima renovación (PayPal):', e)
  }
}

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
