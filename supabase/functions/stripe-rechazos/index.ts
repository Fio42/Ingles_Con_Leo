// ============================================================
// Inglés con Leo — Edge Function: stripe-rechazos
//
// SEGUNDO webhook de Stripe, separado del de pagos (stripe-webhook no cambia).
// Solo escucha charge.failed y solo REGISTRA el rechazo (no toca membresías,
// cobros ni suscripciones). Después, un temporizador envía UN correo de ayuda
// según la causa real, solo a alumnos NUEVOS (primer pago) que sigan sin pagar
// por ninguna de las 3 pasarelas. Las renovaciones fallidas siguen con su aviso
// de siempre (payment-recovery-emails).
//
// Seguridad: firma de Stripe verificada (HMAC-SHA256, tolerancia 5 min, comparación
// en tiempo constante) con el secreto guardado en Vault; eventos duplicados se
// descartan por event_id (único). Acciones internas con x-internal-secret:
//   { "accion": "configurar" } crea el endpoint en Stripe (si no existe) y guarda su firma en Vault
//   { "accion": "enviar" }     envía los correos pendientes (lo llama el temporizador)
//   { "accion": "revisar" }    igual que enviar, pero sin enviar nada
// ============================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const STRIPE = Deno.env.get('STRIPE_SECRET_KEY')!
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')!
const MAIL_URL = (Deno.env.get('MARKETING_MAIL_URL') ?? '').startsWith('https://') ? Deno.env.get('MARKETING_MAIL_URL')! : 'https://api.resend.com/emails'
const FROM_EMAIL = 'Leo de Inglés con Leo <hola@inglesconleo.com>'
const REPLY_TO_EMAIL = 'inglesconleoreal@gmail.com'
const SELF_URL = `${SUPABASE_URL}/functions/v1/stripe-rechazos`
const MIN_ESPERA_MS = 10 * 60 * 1000          // da tiempo a que reintente o pague por otro medio
const MAX_EDAD_MS = 3 * 24 * 3600 * 1000      // rechazos viejos no se avisan
const H24 = 24 * 3600 * 1000

const sb = createClient(SUPABASE_URL, SERVICE_KEY)
const stripeGet = async (path: string) => {
  const r = await fetch(`https://api.stripe.com/v1/${path}`, { headers: { Authorization: `Bearer ${STRIPE}` } })
  const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 200)); return j
}

async function secretOk(s: string | null): Promise<boolean> {
  if (!s) return false
  const { data, error } = await sb.rpc('internal_secret_ok', { p_secret: s })
  return !error && data === true
}

// ---------- Firma de Stripe ----------
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return r === 0
}
async function firmaValida(raw: string, header: string, secret: string): Promise<boolean> {
  const parts = Object.fromEntries(header.split(',').map((kv) => kv.split('=') as [string, string]).filter((x) => x.length === 2).map(([k, v]) => [k.trim(), v]))
  const t = Number(parts['t'])
  if (!t || Math.abs(Date.now() / 1000 - t) > 300) return false
  const firmas = header.split(',').filter((kv) => kv.trim().startsWith('v1=')).map((kv) => kv.trim().slice(3))
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${raw}`)))
  const hex = Array.from(mac).map((b) => b.toString(16).padStart(2, '0')).join('')
  return firmas.some((f) => timingSafeEqual(f, hex))
}

// ---------- Causa real del rechazo ----------
export function causaDe(c: any): string {
  const all = [c?.failure_code, c?.outcome?.reason, c?.outcome?.type].map((x) => String(x || ''))
  const has = (...k: string[]) => all.some((x) => k.includes(x))
  if (has('highest_risk_level', 'elevated_risk_level', 'fraudulent', 'merchant_blacklist', 'blocked', 'stolen_card', 'lost_card', 'pickup_card')) return 'seguridad'
  if (has('insufficient_funds', 'partner_insufficient_funds')) return 'saldo'
  if (has('currency_not_supported', 'transaction_not_allowed', 'card_not_supported', 'not_permitted', 'invalid_account', 'restricted_card')) return 'internacional'
  if (has('card_velocity_exceeded', 'withdrawal_count_limit_exceeded')) return 'velocidad'
  return 'generico'
}

// ---------- Correo ----------
const EXPLICACION: Record<string, string> = {
  saldo: 'Tu banco nos indicó que la tarjeta no tenía saldo disponible para este pago. Pasa mucho con tarjetas de débito: basta con revisar el saldo o usar otra tarjeta.',
  internacional: 'Tu banco no aceptó un cobro en dólares desde el extranjero. Muchas tarjetas de débito vienen con las compras internacionales apagadas: puedes activarlas en la app de tu banco o usar otra forma de pago.',
  velocidad: 'Tu banco frenó el pago porque hubo varios intentos seguidos. Es una protección normal: espera unas horas antes de intentarlo de nuevo o usa otra forma de pago.',
  seguridad: 'El sistema de seguridad del procesador de pagos no pudo aprobar esta tarjeta. Suele resolverse usando otra tarjeta u otra forma de pago.',
  generico: 'Tu banco no aprobó el pago y no nos dio el motivo. Lo más rápido suele ser llamar a tu banco o usar otra forma de pago.',
}
const PAGAR = 'https://inglesconleo.com/miembros.html?pagar=1'
function alternativas(pais: string | null): string {
  return pais === 'MX'
    ? `Puedes pagar con otra tarjeta, con PayPal o con Mercado Pago, que está pensado para México y cobra en pesos mexicanos. Todas están en la misma página: [Completar mi membresía](${PAGAR})`
    : `Puedes pagar con otra tarjeta o con PayPal, donde puedes usar tu saldo de PayPal o una tarjeta. Si estás en México, también tienes Mercado Pago. Todas están en la misma página: [Completar mi membresía](${PAGAR})`
}
function primerNombre(raw: string | null): string {
  const f = String(raw || '').trim().split(/\s+/)[0] || ''
  if (f.includes('@')) return ''
  const c = f.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ'\-]/g, '').slice(0, 20)
  return c.length < 2 ? '' : c.charAt(0).toLocaleUpperCase('es') + c.slice(1).toLocaleLowerCase('es')
}
export function cuerpoRechazo(nombre: string, causa: string, pais: string | null): string {
  return [
    nombre ? `Hola, ${nombre}:` : 'Hola:',
    'Soy Leo. Vi que intentaste activar tu membresía y el pago no se completó. Te cuento qué pasó y cómo resolverlo.',
    EXPLICACION[causa] ?? EXPLICACION.generico,
    alternativas(pais),
    'Si algo no funciona, respóndeme este correo y te ayudo personalmente.',
    'Un abrazo,\nLeo',
  ].join('\n\n')
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const FONT = 'Arial, Helvetica, sans-serif'
function html(cuerpo: string, unsub: string): string {
  const ps = cuerpo.split(/\n\n/).map((b) => `<p style="margin:0 0 16px; font-family:${FONT}; font-size:16px; line-height:1.6; color:#1B2333;">` +
    b.split('\n').map((l) => esc(l).replace(/\[([^\]]+)\]\((https:\/\/inglesconleo\.com\/[^\s)]*)\)/g, (_m, t, u) => `<a href="${u}" style="color:#3554F0; font-weight:bold;">${t}</a>`)).join('<br>') + '</p>').join('\n')
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0; padding:24px 16px; background:#FFFFFF;"><div style="max-width:560px;">${ps}<p style="margin:28px 0 0; font-family:${FONT}; font-size:12px; line-height:1.6; color:#8A909C;">Inglés con Leo · inglesconleo.com<br><a href="${unsub}" style="color:#8A909C;">Ya no quiero recibir estos correos</a></p></div></body></html>`
}
async function unsubLinks(userId: string) {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(SERVICE_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode('unsub:' + userId)))
  const t = Array.from(sig).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32)
  const qs = `u=${encodeURIComponent(userId)}&t=${t}`
  return { page: `https://inglesconleo.com/baja.html?${qs}`, oneClick: `${SUPABASE_URL}/functions/v1/email-unsubscribe?${qs}` }
}

// ---------- 1) Aviso de Stripe ----------
async function registrar(ev: any): Promise<string> {
  if (ev?.type !== 'charge.failed') return 'ignorado'
  const c = ev.data?.object ?? {}
  let tipo = 'desconocido'
  try {
    if (c.invoice) {
      const inv = await stripeGet(`invoices/${encodeURIComponent(String(c.invoice))}`)
      tipo = inv.billing_reason === 'subscription_create' ? 'nuevo' : inv.billing_reason === 'subscription_cycle' ? 'renovacion' : 'desconocido'
    }
  } catch (_e) { /* sin factura legible: queda desconocido y no se escribe */ }
  let email = String(c.billing_details?.email || c.receipt_email || '').toLowerCase()
  if (!email && c.customer) { try { email = String((await stripeGet(`customers/${encodeURIComponent(String(c.customer))}`)).email || '').toLowerCase() } catch (_e) { /* */ } }
  let userId: string | null = null
  if (email) { const { data } = await sb.from('profiles').select('id').ilike('email', email).limit(1); userId = data?.[0]?.id ?? null }
  if (tipo === 'desconocido' && userId) {
    // Sin factura: si nunca fue miembro, es un primer pago.
    const { data: p } = await sb.from('profiles').select('member_since, stripe_customer_id').eq('id', userId).maybeSingle()
    if (p && !p.member_since && !p.stripe_customer_id) tipo = 'nuevo'
  }
  const card = c.payment_method_details?.card ?? {}
  const { error } = await sb.from('pagos_rechazados').insert({
    event_id: ev.id, charge_id: c.id, user_id: userId, creado: new Date((c.created || ev.created) * 1000).toISOString(), tipo,
    causa: causaDe(c), failure_code: c.failure_code ?? null, decline_code: c.outcome?.reason ?? null,
    outcome_type: c.outcome?.type ?? null, outcome_reason: c.outcome?.reason ?? null,
    pais_tarjeta: card.country ?? null, tipo_tarjeta: card.funding ?? null,
    correo_estado: tipo === 'nuevo' && userId ? 'pendiente' : 'no_aplica',
  })
  if (error && !String(error.message).includes('duplicate')) throw new Error(error.message)
  return error ? 'duplicado' : 'registrado'
}

// ---------- 2) Envío (temporizador) ----------
async function pagoPorOtroMedio(userId: string, email: string, desde: string): Promise<string | null> {
  const { data: p } = await sb.from('profiles').select('is_member, member_since, paypal_subscription_id, mp_preapproval_status').eq('id', userId).maybeSingle()
  if (!p) return 'sin_cuenta'
  if (p.is_member) return 'ya_es_miembro'
  if (p.member_since && Date.parse(p.member_since) > Date.parse(desde)) return 'ya_pago'
  if (p.mp_preapproval_status === 'authorized') return 'mercado_pago_activo'
  if (p.paypal_subscription_id) return 'paypal_en_curso'
  // Stripe: ¿algún cobro exitoso con ese correo después del rechazo?
  try {
    const s = await stripeGet(`charges/search?query=${encodeURIComponent(`status:'succeeded' AND billing_details.email:'${email.replace(/'/g, '')}' AND created>${Math.floor(Date.parse(desde) / 1000)}`)}&limit=1`)
    if (s.data?.length) return 'stripe_pagado'
  } catch (e) { console.error('busqueda Stripe no disponible; se usa is_member (webhook de pagos):', e) }
  return null
}

async function procesar(enviarDeVerdad: boolean) {
  const ahora = Date.now()
  const { data: filas } = await sb.from('pagos_rechazados').select('*').eq('correo_estado', 'pendiente').order('creado').limit(50)
  const out: unknown[] = []
  for (const r of filas ?? []) {
    const edad = ahora - Date.parse(r.creado)
    if (edad < MIN_ESPERA_MS) { out.push({ id: r.id, d: 'espera' }); continue }
    const marcar = async (estado: string, motivo: string | null) => { if (enviarDeVerdad) await sb.from('pagos_rechazados').update({ correo_estado: estado, motivo }).eq('id', r.id).eq('correo_estado', 'pendiente') }
    if (edad > MAX_EDAD_MS) { await marcar('omitido', 'muy_viejo'); out.push({ id: r.id, d: 'omitido', m: 'muy_viejo' }); continue }
    const { data: p } = await sb.from('profiles').select('email, display_name, email_opt_out_at, email_invalid, email_paused_until, lifecycle_emails').eq('id', r.user_id).maybeSingle()
    if (!p?.email) { await marcar('omitido', 'sin_cuenta'); out.push({ id: r.id, d: 'omitido', m: 'sin_cuenta' }); continue }
    if (p.email_opt_out_at || p.email_invalid) { await marcar('omitido', 'preferencias'); out.push({ id: r.id, d: 'omitido', m: 'preferencias' }); continue }
    if (p.email_paused_until && Date.parse(p.email_paused_until) > ahora) { out.push({ id: r.id, d: 'espera', m: 'pausa' }); continue }
    const ya = await pagoPorOtroMedio(r.user_id, String(p.email), r.creado)
    if (ya) { await marcar('omitido', ya); out.push({ id: r.id, d: 'omitido', m: ya }); continue }
    // Un solo aviso por persona cada 24 h (varios rechazos seguidos = un correo).
    const { data: prev } = await sb.from('pagos_rechazados').select('id').eq('user_id', r.user_id).eq('correo_estado', 'enviado').gte('enviado_at', new Date(ahora - H24).toISOString()).limit(1)
    if (prev?.length) { await marcar('omitido', 'ya_avisado_24h'); out.push({ id: r.id, d: 'omitido', m: 'ya_avisado_24h' }); continue }
    if (!enviarDeVerdad) { out.push({ id: r.id, d: 'enviaria', causa: r.causa, pais: r.pais_tarjeta }); continue }
    const { data: claim } = await sb.from('pagos_rechazados').update({ correo_estado: 'enviado', enviado_at: new Date().toISOString() }).eq('id', r.id).eq('correo_estado', 'pendiente').select('id')
    if (!claim?.length) continue
    const cuerpo = cuerpoRechazo(primerNombre(p.display_name), r.causa, r.pais_tarjeta)
    const u = await unsubLinks(r.user_id)
    const asunto = 'Tu pago no se completó, pero tiene solución'
    let ok = false, provId: string | null = null, err = ''
    try {
      const res = await fetch(MAIL_URL, { method: 'POST', headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json', 'x-mail-flow': 'transactional' },
        body: JSON.stringify({ from: FROM_EMAIL, to: [p.email], reply_to: REPLY_TO_EMAIL, subject: asunto, html: html(cuerpo, u.page),
          text: cuerpo.replace(/\[([^\]]+)\]\((https:\/\/inglesconleo\.com\/[^\s)]*)\)/g, '$1: $2') + `\n\n--\nBaja de correos: ${u.page}`,
          headers: { 'List-Unsubscribe': `<${u.oneClick}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
          tags: [{ name: 'flow', value: 'pago_rechazado' }, { name: 'causa', value: r.causa }] }) })
      const b = await res.json().catch(() => ({}))
      ok = res.ok && !b?.skipped; provId = b?.id ?? null; if (!ok) err = b?.skipped ? 'supresion' : JSON.stringify(b).slice(0, 200)
    } catch (e) { err = String(e).slice(0, 200) }
    if (!ok) { await sb.from('pagos_rechazados').update({ correo_estado: 'pendiente', enviado_at: null, motivo: 'error_envio: ' + err }).eq('id', r.id); out.push({ id: r.id, d: 'error', m: err }); continue }
    await sb.from('pagos_rechazados').update({ proveedor_id: provId, motivo: null }).eq('id', r.id)
    // Marca el envío para los frenos globales y cierra los correos de «pago a medias» de este intento (no se duplican).
    await sb.rpc('marcar_correo_enviado', { p_uid: r.user_id, p_clave: 'pago_rechazado' })
    await sb.rpc('marcar_correo_enviado', { p_uid: r.user_id, p_clave: 'checkout_abandoned' })
    await sb.rpc('marcar_correo_enviado', { p_uid: r.user_id, p_clave: 'checkout_followup' })
    out.push({ id: r.id, d: 'enviado', causa: r.causa })
  }
  return out
}

// ---------- 3) Configurar el endpoint en Stripe ----------
async function configurar() {
  const lista = await stripeGet('webhook_endpoints?limit=100')
  const existente = (lista.data ?? []).find((w: any) => w.url === SELF_URL)
  const { data: guardado } = await sb.rpc('secreto_stripe_rechazos_leer')
  if (existente && guardado) return { ya_existia: true, eventos: existente.enabled_events, estado: existente.status }
  if (existente && !guardado) return { error: 'existe_sin_secreto: borrar el endpoint en Stripe y volver a configurar' }
  const body = new URLSearchParams({ url: SELF_URL, 'enabled_events[]': 'charge.failed', description: 'Inglés con Leo: solo registra cobros rechazados (no toca pagos)' })
  const r = await fetch('https://api.stripe.com/v1/webhook_endpoints', { method: 'POST', headers: { Authorization: `Bearer ${STRIPE}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body })
  const j = await r.json()
  if (!r.ok) return { error: JSON.stringify(j).slice(0, 300) }
  const { error } = await sb.rpc('secreto_stripe_rechazos_guardar', { p: j.secret })
  if (error) return { error: 'no_se_guardo_el_secreto: ' + error.message }
  return { creado: true, eventos: j.enabled_events, estado: j.status }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  const sig = req.headers.get('stripe-signature')
  if (sig) {
    const raw = await req.text()
    const { data: secret } = await sb.rpc('secreto_stripe_rechazos_leer')
    if (!secret || !(await firmaValida(raw, sig, String(secret)))) return new Response('Bad signature', { status: 400 })
    try { const r = await registrar(JSON.parse(raw)); return Response.json({ ok: true, r }) }
    catch (e) { console.error('stripe-rechazos', e); return new Response('Error', { status: 500 }) }   // Stripe reintenta
  }
  if (!(await secretOk(req.headers.get('x-internal-secret')))) return new Response('Unauthorized', { status: 401 })
  const body = await req.json().catch(() => ({}))
  try {
    if (body.accion === 'configurar') return Response.json(await configurar())
    if (body.accion === 'enviar') return Response.json({ resultados: await procesar(true) })
    return Response.json({ resultados: await procesar(false) })
  } catch (e) {
    return Response.json({ error: String(e).slice(0, 300) }, { status: 500 })
  }
})
