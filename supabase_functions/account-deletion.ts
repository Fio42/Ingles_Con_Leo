// ============================================================
// Inglés con Leo — Edge Function: account-deletion (2026-12-01)
//
// Eliminación definitiva de la cuenta (requisito de Google Play y derecho de
// supresión de privacidad.html). Plazo máximo: 7 días naturales.
// Distinto de cancelar la membresía: aquí se cortan las renovaciones Y se borra la cuenta.
//
// Acciones (POST JSON):
//   { action:'status' }                    -> sesión del alumno: su última solicitud
//   { action:'request', confirm_email, reason?, source? }
//                                          -> sesión del alumno (iniciada hace 12 h o menos)
//                                             + su correo escrito igual: verificación de identidad.
//                                             Corta renovaciones (Stripe, Mercado Pago, PayPal),
//                                             registra la solicitud y envía acuse al alumno y aviso a Leo.
//   { action:'process', request_id }       -> SOLO con x-internal-secret (vault). Reintenta la cancelación
//                                             si quedó pendiente, borra los datos (icl_delete_account_data)
//                                             y envía el correo de resolución.
//   { action:'process_due' }               -> SOLO con x-internal-secret. Procesa las que vencen en <= 24 h.
//                                             Hoy NO hay tarea programada; para automatizar basta un pg_cron.
//
// Secretos (los mismos que ya usan las demás funciones): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
// RESEND_API_KEY, STRIPE_SECRET_KEY, MP_ACCESS_TOKEN, PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_MODE.
// Despliegue: npx supabase functions deploy account-deletion --no-verify-jwt --use-api
// (verify_jwt desactivado porque pg_net llama sin JWT; la función hace su propia autenticación).
// ============================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY') || ''
const MAIL_API_URL = Deno.env.get('MAIL_API_URL') || 'https://api.resend.com/emails'
const STRIPE_SECRET_KEY = Deno.env.get('STRIPE_SECRET_KEY') || ''
const MP_ACCESS_TOKEN = Deno.env.get('MP_ACCESS_TOKEN') || ''
const PAYPAL_CLIENT_ID = Deno.env.get('PAYPAL_CLIENT_ID') || ''
const PAYPAL_CLIENT_SECRET = Deno.env.get('PAYPAL_CLIENT_SECRET') || ''
const PAYPAL_API_BASE = (Deno.env.get('PAYPAL_MODE') || '').toLowerCase() === 'sandbox'
  ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com'

const FROM_EMAIL = 'Inglés con Leo <hola@inglesconleo.com>'
const REPLY_TO_EMAIL = 'inglesconleoreal@gmail.com'
const ADMIN_EMAIL = Deno.env.get('ACCOUNT_DELETION_NOTIFY_EMAIL') || 'inglesconleoreal@gmail.com'
const MAX_SESSION_AGE_S = 12 * 3600
const ALLOWED_ORIGINS = ['https://inglesconleo.com', 'https://www.inglesconleo.com']

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })

function cors(req: Request): Record<string, string> {
  const o = req.headers.get('origin') || ''
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(o) ? o : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  }
}
function json(req: Request, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(req), 'Content-Type': 'application/json' } })
}

async function internalSecretOk(secret: string | null): Promise<boolean> {
  if (!secret) return false
  for (let i = 1; i <= 3; i++) {
    const { data, error } = await supabase.rpc('internal_secret_ok', { p_secret: secret })
    if (!error) return data === true
    if (i < 3) await new Promise((r) => setTimeout(r, 1000))
  }
  return false
}

function jwtPayload(token: string): Record<string, unknown> | null {
  try {
    const p = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(p + '==='.slice((p.length + 3) % 4)))
  } catch { return null }
}
// Momento del último inicio de sesión real (contraseña, Google, enlace de recuperación), según el token.
function lastSignInSeconds(token: string): number {
  const p = jwtPayload(token)
  const amr = Array.isArray(p?.amr) ? (p!.amr as Array<{ timestamp?: number }>) : []
  return amr.reduce((m, a) => Math.max(m, Number(a?.timestamp) || 0), 0)
}

function esc(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
}
function fecha(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Mexico_City' }).format(new Date(iso))
  } catch { return iso.slice(0, 10) }
}
function layout(title: string, body: string): string {
  return `<!doctype html><html lang="es"><body style="margin:0;background:#0b0f1a;font-family:Arial,Helvetica,sans-serif;color:#e8edf8">
<div style="max-width:560px;margin:0 auto;padding:28px 22px">
<p style="font-size:20px;font-weight:bold;margin:0 0 18px;color:#fff">Inglés con <span style="color:#5b8cff">Leo</span></p>
<h1 style="font-size:20px;margin:0 0 14px;color:#fff">${title}</h1>${body}
<p style="font-size:13px;color:#9aa7c2;margin-top:26px">¿Dudas? Responde a este correo o escríbenos a hola@inglesconleo.com.</p>
</div></body></html>`
}
async function sendMail(to: string, subject: string, html: string): Promise<boolean> {
  if (!RESEND_API_KEY) return false
  try {
    const send = () => fetch(MAIL_API_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json', 'x-mail-flow': 'critical' },
      body: JSON.stringify({ from: FROM_EMAIL, to: [to], reply_to: REPLY_TO_EMAIL, subject, html }),
    })
    let res = await send()
    if (res.status === 429) { await new Promise((r) => setTimeout(r, 1200)); res = await send() }
    if (!res.ok) console.error('account-deletion mail', res.status, (await res.text()).slice(0, 300))
    return res.ok
  } catch (e) { console.error('account-deletion mail', e); return false }
}

// ---------- Suscripciones: cortar renovaciones para que no haya cobros posteriores ----------
type SubResult = { provider: string; id: string; action: string; ok: boolean; detail?: string }

async function stopStripe(customerId: string): Promise<SubResult[]> {
  const out: SubResult[] = []
  if (!STRIPE_SECRET_KEY) return [{ provider: 'stripe', id: customerId, action: 'none', ok: false, detail: 'sin_llave' }]
  const h = { Authorization: `Bearer ${STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' }
  const res = await fetch(`https://api.stripe.com/v1/subscriptions?customer=${encodeURIComponent(customerId)}&status=all&limit=20`, { headers: h })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) return [{ provider: 'stripe', id: customerId, action: 'list', ok: false, detail: String(data?.error?.message || res.status) }]
  for (const s of (data.data || [])) {
    const st = String(s.status)
    if (['canceled', 'incomplete_expired'].includes(st)) continue
    if (['active', 'trialing'].includes(st)) {
      if (s.cancel_at_period_end) { out.push({ provider: 'stripe', id: s.id, action: 'ya_sin_renovacion', ok: true }); continue }
      // Ya pagó el periodo actual: no se renueva al terminar (no hay más cobros).
      const r = await fetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(s.id)}`, { method: 'POST', headers: h, body: 'cancel_at_period_end=true' })
      out.push({ provider: 'stripe', id: s.id, action: 'sin_renovacion', ok: r.ok, detail: r.ok ? undefined : String(r.status) })
    } else {
      // past_due / unpaid / incomplete / paused: se cancela ya para que no haya reintentos de cobro.
      const r = await fetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(s.id)}`, { method: 'DELETE', headers: h })
      out.push({ provider: 'stripe', id: s.id, action: 'cancelada', ok: r.ok, detail: r.ok ? undefined : String(r.status) })
    }
  }
  return out
}
async function stopMercadoPago(preapprovalId: string): Promise<SubResult> {
  if (!MP_ACCESS_TOKEN) return { provider: 'mercadopago', id: preapprovalId, action: 'none', ok: false, detail: 'sin_llave' }
  const h = { Authorization: `Bearer ${MP_ACCESS_TOKEN}`, 'Content-Type': 'application/json' }
  const g = await fetch(`https://api.mercadopago.com/preapproval/${encodeURIComponent(preapprovalId)}`, { headers: h })
  const cur = await g.json().catch(() => ({}))
  if (g.ok && String(cur.status) === 'cancelled') return { provider: 'mercadopago', id: preapprovalId, action: 'ya_cancelada', ok: true }
  const r = await fetch(`https://api.mercadopago.com/preapproval/${encodeURIComponent(preapprovalId)}`, { method: 'PUT', headers: h, body: JSON.stringify({ status: 'cancelled' }) })
  return { provider: 'mercadopago', id: preapprovalId, action: 'cancelada', ok: r.ok, detail: r.ok ? undefined : String(r.status) }
}
async function stopPaypal(subId: string): Promise<SubResult> {
  if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) return { provider: 'paypal', id: subId, action: 'none', ok: false, detail: 'sin_llave' }
  const t = await fetch(`${PAYPAL_API_BASE}/v1/oauth2/token`, {
    method: 'POST',
    headers: { Authorization: 'Basic ' + btoa(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  })
  const tok = (await t.json().catch(() => ({}))).access_token
  if (!tok) return { provider: 'paypal', id: subId, action: 'token', ok: false, detail: String(t.status) }
  const h = { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' }
  const g = await fetch(`${PAYPAL_API_BASE}/v1/billing/subscriptions/${encodeURIComponent(subId)}`, { headers: h })
  const cur = await g.json().catch(() => ({}))
  if (g.ok && ['CANCELLED', 'EXPIRED'].includes(String(cur.status))) return { provider: 'paypal', id: subId, action: 'ya_cancelada', ok: true }
  const r = await fetch(`${PAYPAL_API_BASE}/v1/billing/subscriptions/${encodeURIComponent(subId)}/cancel`, {
    method: 'POST', headers: h, body: JSON.stringify({ reason: 'Solicitud de eliminación de cuenta' }),
  })
  return { provider: 'paypal', id: subId, action: 'cancelada', ok: r.ok || r.status === 204, detail: r.ok ? undefined : String(r.status) }
}
async function stopAll(ids: { stripe_customer_id?: string | null; mp_preapproval_id?: string | null; paypal_subscription_id?: string | null }): Promise<SubResult[]> {
  const res: SubResult[] = []
  const safe = async (fn: () => Promise<SubResult | SubResult[]>, provider: string, id: string) => {
    try { const r = await fn(); Array.isArray(r) ? res.push(...r) : res.push(r) }
    catch (e) { res.push({ provider, id, action: 'error', ok: false, detail: String(e).slice(0, 120) }) }
  }
  if (ids.stripe_customer_id) await safe(() => stopStripe(ids.stripe_customer_id!), 'stripe', ids.stripe_customer_id)
  if (ids.mp_preapproval_id) await safe(() => stopMercadoPago(ids.mp_preapproval_id!), 'mercadopago', ids.mp_preapproval_id)
  if (ids.paypal_subscription_id) await safe(() => stopPaypal(ids.paypal_subscription_id!), 'paypal', ids.paypal_subscription_id)
  return res
}

// ---------- Acciones ----------
async function processOne(id: string): Promise<{ ok: boolean; error?: string }> {
  const { data: r } = await supabase.from('account_deletion_requests').select('*').eq('id', id).maybeSingle()
  if (!r) return { ok: false, error: 'not_found' }
  if (r.status !== 'received') return { ok: false, error: 'not_open' }
  // 1) Si alguna renovación no se pudo cortar, se reintenta. Si sigue fallando NO se borra nada
  //    (sin cuenta no habría cómo revisarla) y se avisa a Leo para hacerlo a mano.
  const subs = r.subscriptions || {}
  const pend = (subs.results || []).filter((x: SubResult) => !x.ok)
  if (pend.length) {
    const again = await stopAll(subs.ids || {})
    const failed = again.filter((x) => !x.ok)
    await supabase.from('account_deletion_requests').update({ subscriptions: { ...subs, results: again, retried_at: new Date().toISOString() } }).eq('id', id)
    if (failed.length) {
      const msg = 'No se pudo cortar la renovación: ' + failed.map((f) => `${f.provider} ${f.id} (${f.detail || f.action})`).join(', ')
      await supabase.from('account_deletion_requests').update({ last_error: msg }).eq('id', id)
      await sendMail(ADMIN_EMAIL, `Eliminación de cuenta BLOQUEADA: ${r.email}`, layout('Revisar a mano antes de borrar', `<p>${esc(msg)}</p><p>Solicitud ${esc(id)}. Cancela la suscripción en la pasarela y vuelve a procesar.</p>`))
      return { ok: false, error: 'subscription_pending' }
    }
  }
  // 2) Borrado de datos
  const { data: counts, error } = await supabase.rpc('icl_delete_account_data', { p_request_id: id })
  if (error) {
    await supabase.from('account_deletion_requests').update({ last_error: String(error.message).slice(0, 300) }).eq('id', id)
    return { ok: false, error: 'delete_failed' }
  }
  // 3) Confirmación de resolución
  const sent = await sendMail(r.email, 'Tu cuenta de Inglés con Leo fue eliminada', layout('Tu cuenta fue eliminada',
    `<p>Como pediste, eliminamos tu cuenta de Inglés con Leo y los datos asociados: perfil, progreso, resultados, cursos, insignias y uso de Riso AI. Tus comentarios públicos quedaron como «Usuario eliminado».</p>
<p>Por obligación legal conservamos solo lo mínimo: el registro de esta solicitud y los comprobantes de pago que guardan Stripe, Mercado Pago o PayPal.</p>
<p>Si algún día quieres volver, puedes crear una cuenta nueva cuando quieras. Gracias por haber aprendido con nosotros.</p>`))
  await supabase.from('account_deletion_requests').update({ completed_email_at: sent ? new Date().toISOString() : null }).eq('id', id)
  return { ok: true, ...(counts ? {} : {}) }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(req) })
  if (req.method !== 'POST') return json(req, 405, { ok: false, error: 'method' })
  let body: Record<string, unknown> = {}
  try { body = await req.json() } catch { return json(req, 400, { ok: false, error: 'bad_json' }) }
  const action = String(body.action || '')

  // ----- Acciones internas (Leo vía SQL / futura tarea programada) -----
  if (action === 'process' || action === 'process_due') {
    if (!(await internalSecretOk(req.headers.get('x-internal-secret')))) return json(req, 401, { ok: false, error: 'unauthorized' })
    if (action === 'process') return json(req, 200, await processOne(String(body.request_id || '')))
    const limit = new Date(Date.now() + 24 * 3600 * 1000).toISOString()
    const { data: due } = await supabase.from('account_deletion_requests').select('id').eq('status', 'received').lte('due_at', limit).limit(20)
    const results = []
    for (const d of due || []) results.push({ id: d.id, ...(await processOne(d.id)) })
    return json(req, 200, { ok: true, results })
  }

  // ----- Acciones del alumno: sesión válida -----
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  if (!token) return json(req, 401, { ok: false, error: 'no_session' })
  const { data: u, error: uerr } = await supabase.auth.getUser(token)
  const user = u?.user
  if (uerr || !user || !user.email) return json(req, 401, { ok: false, error: 'no_session' })

  if (action === 'status') {
    const { data } = await supabase.from('account_deletion_requests').select('id,status,requested_at,due_at')
      .eq('user_id', user.id).order('requested_at', { ascending: false }).limit(1).maybeSingle()
    return json(req, 200, { ok: true, request: data || null })
  }

  if (action !== 'request') return json(req, 400, { ok: false, error: 'bad_action' })

  // Verificación de identidad: sesión iniciada hace 12 h o menos + correo escrito igual al de la cuenta.
  const signedAt = lastSignInSeconds(token)
  if (!signedAt || Date.now() / 1000 - signedAt > MAX_SESSION_AGE_S) return json(req, 403, { ok: false, error: 'reauth_required' })
  const typed = String(body.confirm_email || '').trim().toLowerCase()
  if (typed !== user.email.toLowerCase()) return json(req, 400, { ok: false, error: 'email_mismatch' })

  const { data: open } = await supabase.from('account_deletion_requests').select('id,requested_at,due_at')
    .eq('user_id', user.id).eq('status', 'received').maybeSingle()
  if (open) return json(req, 200, { ok: true, already: true, request: open })

  const { data: prof } = await supabase.from('profiles').select('stripe_customer_id,mp_preapproval_id,paypal_subscription_id,is_member').eq('id', user.id).maybeSingle()
  const ids = { stripe_customer_id: prof?.stripe_customer_id || null, mp_preapproval_id: prof?.mp_preapproval_id || null, paypal_subscription_id: prof?.paypal_subscription_id || null }
  const source = ['web', 'app_android', 'pwa'].includes(String(body.source)) ? String(body.source) : 'web'
  const reason = body.reason ? String(body.reason).replace(/<[^>]*>/g, '').slice(0, 500) : null

  const { data: ins, error: ierr } = await supabase.from('account_deletion_requests')
    .insert({ user_id: user.id, email: user.email, source, reason, subscriptions: { ids, was_member: !!prof?.is_member } })
    .select('id,requested_at,due_at').single()
  if (ierr || !ins) {
    // Doble clic: la otra petición ya la creó.
    const { data: again } = await supabase.from('account_deletion_requests').select('id,requested_at,due_at').eq('user_id', user.id).eq('status', 'received').maybeSingle()
    if (again) return json(req, 200, { ok: true, already: true, request: again })
    return json(req, 500, { ok: false, error: 'insert_failed' })
  }

  const results = (ids.stripe_customer_id || ids.mp_preapproval_id || ids.paypal_subscription_id) ? await stopAll(ids) : []
  const subsOk = results.every((x) => x.ok)
  await supabase.from('account_deletion_requests').update({ subscriptions: { ids, was_member: !!prof?.is_member, results } }).eq('id', ins.id)

  const limite = fecha(ins.due_at)
  const subsHtml = results.length
    ? (subsOk
      ? '<p>Tu membresía ya no se renovará: no habrá más cobros.</p>'
      : '<p>Estamos cancelando la renovación de tu membresía. Si se hiciera algún cobro después de hoy, te lo devolvemos.</p>')
    : ''
  const okUser = await sendMail(user.email, 'Recibimos tu solicitud para eliminar tu cuenta', layout('Recibimos tu solicitud',
    `<p>Recibimos tu solicitud para eliminar tu cuenta de Inglés con Leo (${esc(user.email)}).</p>
<p>La eliminaremos a más tardar el <b>${esc(limite)}</b> y te avisaremos por correo cuando esté hecho.</p>${subsHtml}
<p>Si no fuiste tú o cambiaste de opinión, responde a este correo antes de esa fecha.</p>`))
  const okAdmin = await sendMail(ADMIN_EMAIL, `Eliminación de cuenta: ${user.email} (vence ${limite})`, layout('Nueva solicitud de eliminación',
    `<p><b>Cuenta:</b> ${esc(user.email)}<br><b>Origen:</b> ${esc(source)}<br><b>Vence:</b> ${esc(limite)}<br><b>Era miembro:</b> ${prof?.is_member ? 'sí' : 'no'}</p>
<p><b>Suscripciones:</b> ${results.length ? results.map((x) => `${esc(x.provider)} ${esc(x.action)} ${x.ok ? 'OK' : 'FALLÓ ' + esc(x.detail || '')}`).join('<br>') : 'ninguna'}</p>
${reason ? `<p><b>Motivo:</b> ${esc(reason)}</p>` : ''}
<p>Para procesarla (SQL Editor de Supabase):<br><code>select public.icl_procesar_eliminacion('${ins.id}');</code></p>`))
  await supabase.from('account_deletion_requests').update({
    received_email_at: okUser ? new Date().toISOString() : null,
    admin_notified_at: okAdmin ? new Date().toISOString() : null,
  }).eq('id', ins.id)

  return json(req, 200, { ok: true, request: ins, subscriptions_ok: subsOk, had_subscription: results.length > 0 })
})
