// ============================================================
// Inglés con Leo — Edge Function: compras (9 dic 2026)
// «Mis compras»: vuelve a entregar los productos comprados y registra las compras.
//   POST { accion: 'descargar', id }      con la sesión del alumno (Authorization: Bearer <jwt>):
//        solo si la compra es de esa cuenta, devuelve un enlace firmado de 10 minutos.
//   GET  ?accion=clic&c=<id>&t=<firma>   enlace del correo de seguimiento: cuenta el clic (una vez por compra
//        para el total de «con clic»; además suma clics) y redirige a la práctica gratis.
//   POST { accion: 'sincronizar', dias }  con x-internal-secret: lee en Stripe (solo lectura) las sesiones
//        pagadas de productos y las registra en public.compras (idempotente por stripe_session_id).
//        La llama un trabajo programado cada hora: la compra queda registrada aunque no descarguen.
// No guarda correos: solo el hash sha256 del correo del comprador (para vincular por titularidad).
// Productos futuros: agregar una entrada en PRODUCTOS (precio de Stripe + archivo privado).
// ============================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.2'
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const STRIPE = Deno.env.get('STRIPE_SECRET_KEY') || ''
const sb = createClient(SUPABASE_URL, SERVICE_ROLE)

type Producto = { priceEnv: string; bucket: string; archivo: string }
const PRODUCTOS: Record<string, Producto> = {
  'libro-100-errores': { priceEnv: 'LIBRO_PRICE_ID', bucket: 'libros', archivo: 'Ingles_con_Leo_100_errores_comunes.pdf' },
}
const cors = {
  'Access-Control-Allow-Origin': 'https://inglesconleo.com',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
}
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } })
async function sha256(t: string) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t.trim().toLowerCase())))
  return Array.from(h).map((b) => b.toString(16).padStart(2, '0')).join('')
}
async function secretOk(s: string | null) { if (!s) return false; const { data, error } = await sb.rpc('internal_secret_ok', { p_secret: s }); return !error && data === true }
async function stripeGet(path: string, params: Record<string, string> = {}) {
  const r = await fetch(`https://api.stripe.com/v1/${path}?${new URLSearchParams(params)}`, { headers: { Authorization: `Bearer ${STRIPE}` } })
  const j = await r.json(); if (!r.ok) throw new Error(path + ': ' + JSON.stringify(j).slice(0, 200)); return j
}
function productoDePrecio(priceId: string): string | null {
  for (const [k, p] of Object.entries(PRODUCTOS)) if ((Deno.env.get(p.priceEnv) || '') === priceId) return k
  return null
}
async function registrarSesion(session: any): Promise<string | null> {
  if (!session || session.mode !== 'payment' || session.payment_status !== 'paid') return null
  const items: any[] = session.line_items?.data || []
  const prod = items.map((li) => productoDePrecio(li?.price?.id || '')).find(Boolean) || null
  if (!prod) return null
  const email = session.customer_details?.email || session.customer_email || ''
  const { error } = await sb.from('compras').upsert({
    producto: prod, proveedor: 'stripe', stripe_session_id: session.id,
    email_hash: email ? await sha256(email) : null,
    monto: (session.amount_total ?? 0) / 100, moneda: session.currency,
    comprado_at: new Date((session.created || Date.now() / 1000) * 1000).toISOString(),
  }, { onConflict: 'stripe_session_id', ignoreDuplicates: true })
  if (error) throw new Error('registrar: ' + error.message)
  return prod
}

// Firma del enlace de clic (misma en seguimiento-libro).
async function firmaClic(id: number) {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(SERVICE_ROLE), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode('clic:' + id)))
  return Array.from(sig).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32)
}
const DESTINO = 'https://inglesconleo.com/practica.html?utm_source=correo&utm_medium=seguimiento&utm_campaign=libro'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method === 'GET') {
    const u = new URL(req.url)
    if (u.searchParams.get('accion') === 'clic') {
      const id = Number(u.searchParams.get('c')), t = String(u.searchParams.get('t') || '')
      try { if (Number.isInteger(id) && id > 0 && t === (await firmaClic(id))) await sb.rpc('compras_registrar_clic', { p_id: id }) } catch (_) {}
    }
    return new Response(null, { status: 302, headers: { Location: DESTINO } })   // siempre lleva a la práctica, haya o no firma válida
  }
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)
  const body = await req.json().catch(() => ({}))
  try {
    if (body.accion === 'sincronizar') {
      if (!(await secretOk(req.headers.get('x-internal-secret')))) return json({ error: 'unauthorized' }, 401)
      const dias = Math.min(365, Math.max(1, Number(body.dias) || 2))
      const desde = String(Math.floor(Date.now() / 1000) - dias * 86400)
      let after = '', vistas = 0, registradas = 0
      for (let pag = 0; pag < 20; pag++) {
        const j = await stripeGet('checkout/sessions', { limit: '100', 'created[gte]': desde, status: 'complete', ...(after ? { starting_after: after } : {}) })
        for (const s of j.data) {
          if (s.mode !== 'payment' || s.payment_status !== 'paid') continue
          vistas++
          const full = await stripeGet('checkout/sessions/' + encodeURIComponent(s.id), { 'expand[]': 'line_items' })
          if (await registrarSesion(full)) registradas++
        }
        if (!j.has_more || !j.data.length) break
        after = j.data[j.data.length - 1].id
      }
      return json({ ok: true, sesiones_pagadas: vistas, de_productos: registradas })
    }
    if (body.accion === 'descargar') {
      const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
      if (!jwt) return json({ error: 'no_session' }, 401)
      const { data: ud, error: ue } = await sb.auth.getUser(jwt)
      if (ue || !ud?.user) return json({ error: 'no_session' }, 401)
      const id = Number(body.id)
      if (!Number.isInteger(id) || id <= 0) return json({ error: 'bad_request' }, 400)
      const { data: c } = await sb.from('compras').select('id, producto, user_id').eq('id', id).maybeSingle()
      if (!c || c.user_id !== ud.user.id) return json({ error: 'not_found' }, 404)
      const p = PRODUCTOS[c.producto]
      if (!p) return json({ error: 'unknown_product' }, 404)
      const { data: s, error: se } = await sb.storage.from(p.bucket).createSignedUrl(p.archivo, 600, { download: p.archivo })
      if (se || !s?.signedUrl) return json({ error: 'sign_failed' }, 500)
      return json({ url: s.signedUrl })
    }
    return json({ error: 'bad_request' }, 400)
  } catch (e) {
    console.error('compras:', String(e).slice(0, 300))
    return json({ error: 'server_error' }, 500)
  }
})
