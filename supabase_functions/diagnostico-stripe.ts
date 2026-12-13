// ============================================================
// Inglés con Leo — Edge Function: diagnostico-stripe (SOLO LECTURA, 9 dic 2026)
// Solo hace GET a la API de Stripe y SELECT en profiles. No crea, cambia ni reenvía nada.
// Devuelve, sin correos ni nombres: endpoints de webhook, eventos con entrega fallida y
// diferencias entre suscripciones de Stripe y membresías del sitio.
// Llamada: POST con cabecera x-internal-secret. Cuerpo opcional { "dias": 3 }.
// ============================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.2'
const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const STRIPE = Deno.env.get('STRIPE_SECRET_KEY')!
async function secretOk(s: string | null) { if (!s) return false; const { data, error } = await sb.rpc('internal_secret_ok', { p_secret: s }); return !error && data === true }
async function get(path: string, params: Record<string, string> = {}) {
  const r = await fetch(`https://api.stripe.com/v1/${path}?${new URLSearchParams(params)}`, { headers: { Authorization: `Bearer ${STRIPE}` } })
  const j = await r.json(); if (!r.ok) throw new Error(path + ': ' + JSON.stringify(j).slice(0, 200)); return j
}
async function listAll(path: string, params: Record<string, string>, max = 2000) {
  const out: any[] = []; let after = ''
  while (out.length < max) { const j = await get(path, { ...params, limit: '100', ...(after ? { starting_after: after } : {}) }); out.push(...j.data); if (!j.has_more || !j.data.length) break; after = j.data[j.data.length - 1].id }
  return out
}
const corto = (id: string) => id ? id.slice(0, 6) + '…' + id.slice(-4) : null
const fecha = (s: number) => s ? new Date(s * 1000).toISOString() : null
Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  if (!(await secretOk(req.headers.get('x-internal-secret')))) return new Response('Unauthorized', { status: 401 })
  const body = await req.json().catch(() => ({}))
  const dias = Math.min(30, Math.max(1, Number(body.dias) || 3))
  try {
    if (body.modo === 'buscar_nombre') {   // 13 dic 2026: ¿a qué cuenta del sitio corresponde un pago con este nombre? Sin devolver nombres ni correos.
      const sinTilde = (x: string) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      const buscado = sinTilde(body.nombre).trim(); if (buscado.length < 3) return Response.json({ error: 'nombre corto' }, { status: 400 })
      const desdeN = String(Math.floor(Date.now() / 1000) - Math.min(730, Math.max(30, Number(body.dias_atras) || 365)) * 86400)
      const hash = async (e: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(e.trim().toLowerCase())))).map(b => b.toString(16).padStart(2, '0')).join('')
      const { data: perf } = await sb.from('profiles').select('id,email')
      const porHash: Record<string, string> = {}
      for (const p of perf ?? []) if (p.email) porHash[await hash(p.email)] = p.id
      const out: any[] = []
      for (const c of await listAll('charges', { 'created[gte]': desdeN }, 2000)) {
        const nom = sinTilde(c.billing_details?.name || ''), correo = c.billing_details?.email || c.receipt_email || ''
        if (!nom.includes(buscado)) continue
        const h = correo ? await hash(correo) : null
        out.push({ origen: 'cobro', creado: fecha(c.created), monto: c.amount / 100, moneda: c.currency, estado: c.status, descripcion: c.description, cliente: corto(c.customer), cuenta_sitio: h ? (porHash[h] || null) : null, tiene_correo: !!correo })
      }
      for (const x of await listAll('checkout/sessions', { 'created[gte]': desdeN }, 2000)) {
        const nom = sinTilde(x.customer_details?.name || ''), correo = x.customer_details?.email || ''
        if (!nom.includes(buscado) || x.payment_status !== 'paid') continue
        const h = correo ? await hash(correo) : null
        out.push({ origen: 'checkout', creado: fecha(x.created), monto: (x.amount_total ?? 0) / 100, moneda: x.currency, modo: x.mode, enlace_pago: corto(x.payment_link || ''), cuenta_sitio: h ? (porHash[h] || null) : null, cuenta_ref: x.client_reference_id || null, tiene_correo: !!correo })
      }
      return Response.json({ coincidencias: out })
    }
    if (body.modo === 'pagos') {   // solo lectura: cobros y sesiones de pago recientes, sin correos ni nombres
      const desdeP = String(Math.floor(Date.now() / 1000) - dias * 86400)
      const cobros = (await listAll('charges', { 'created[gte]': desdeP }, 200)).map((c: any) => ({ creado: fecha(c.created), monto: c.amount / 100, moneda: c.currency, estado: c.status, descripcion: c.description, cliente: corto(c.customer), pais_tarjeta: c.payment_method_details?.card?.country ?? null, factura: corto(c.invoice), reembolsado: c.refunded, motivo_fallo: c.failure_code ?? null }))
      const facturas = (await listAll('invoices', { 'created[gte]': desdeP }, 100)).map((f: any) => ({ creada: fecha(f.created), total: f.total / 100, moneda: f.currency, estado: f.status, motivo: f.billing_reason, cliente: corto(f.customer), lineas: (f.lines?.data ?? []).map((l: any) => ({ desc: l.description, monto: l.amount / 100, precio: corto(l.pricing?.price_details?.price ?? l.price?.id ?? ''), periodo_fin: fecha(l.period?.end) })) }))
      const ses = await listAll('checkout/sessions', { 'created[gte]': desdeP }, 300)
      const porEstado: Record<string, number> = {}, porUsuario: Record<string, number> = {}, porHora: Record<string, number> = {}
      ses.forEach((x: any) => { const k = `${x.status}/${x.payment_status}`; porEstado[k] = (porEstado[k] || 0) + 1; const u = corto(x.client_reference_id || x.customer || x.id) as string; porUsuario[u] = (porUsuario[u] || 0) + 1; const h = new Date(x.created * 1000).toISOString().slice(0, 13); porHora[h] = (porHora[h] || 0) + 1 })
      const muestra = ses.slice(0, 12).map((x: any) => ({ creada: fecha(x.created), estado: x.status, pago: x.payment_status, monto: (x.amount_total ?? 0) / 100, moneda: x.currency, modo: x.mode, usuario: corto(x.client_reference_id || ''), ui: x.ui_mode, origen: x.metadata?.origen ?? x.metadata?.source ?? null }))
      return Response.json({ dias, cobros, facturas, sesiones: { total: ses.length, por_estado: porEstado, por_usuario: porUsuario, por_hora: porHora, muestra } })
    }
    const cuenta = await get('account')
    const endpoints = (await get('webhook_endpoints', { limit: '20' })).data.map((w: any) => ({ id: corto(w.id), url: w.url, status: w.status, livemode: w.livemode, creado: fecha(w.created), api: w.api_version, eventos: w.enabled_events?.length, descripcion: w.description || null }))
    const desde = String(Math.floor(Date.now() / 1000) - dias * 86400)
    const fallidos = (await listAll('events', { delivery_success: 'false', 'created[gte]': desde }, 300)).map((e: any) => ({ id: corto(e.id), tipo: e.type, creado: fecha(e.created), livemode: e.livemode, api: e.api_version, pendientes: e.pending_webhooks, objeto: e.data?.object?.object, estado: e.data?.object?.status ?? null, tamano: JSON.stringify(e).length }))
    const todos = await listAll('events', { 'created[gte]': desde }, 500)
    const porTipo: Record<string, number> = {}; todos.forEach((e: any) => { porTipo[e.type] = (porTipo[e.type] || 0) + 1 })
    // Conciliación: suscripciones de Stripe frente a membresías del sitio
    const subs = await listAll('subscriptions', { status: 'all' }, 2000)
    const porCliente: Record<string, any[]> = {}; subs.forEach((s: any) => { (porCliente[s.customer] ??= []).push(s) })
    const { data: perfiles } = await sb.from('profiles').select('id,is_member,stripe_customer_id,paypal_subscription_id,next_renewal_at').not('stripe_customer_id', 'is', null)
    const { data: pruebas } = await sb.from('cuentas_prueba').select('user_id')
    const prueba = new Set((pruebas ?? []).map((p: any) => p.user_id))
    const difs: any[] = []
    const activo = (s: any) => ['active', 'trialing', 'past_due'].includes(s.status)
    for (const p of perfiles ?? []) {
      const ss = porCliente[p.stripe_customer_id] ?? []
      const vivo = ss.find(activo)
      const caso = { perfil: corto(p.id), prueba: prueba.has(p.id), es_miembro: p.is_member, paypal: !!p.paypal_subscription_id, subs: ss.map((s: any) => ({ estado: s.status, fin_periodo: fecha(s.current_period_end ?? s.items?.data?.[0]?.current_period_end), cancela_al_final: s.cancel_at_period_end, livemode: s.livemode })), renovacion_sitio: p.next_renewal_at }
      if (p.is_member && !vivo && !p.paypal_subscription_id) difs.push({ tipo: 'miembro_sin_suscripcion_activa', ...caso })
      else if (!p.is_member && vivo) difs.push({ tipo: 'suscripcion_activa_sin_membresia', ...caso })
      else if (vivo && p.next_renewal_at) { const fin = (vivo.current_period_end ?? vivo.items?.data?.[0]?.current_period_end) * 1000; if (fin && Math.abs(fin - Date.parse(p.next_renewal_at)) > 2 * 86400e3) difs.push({ tipo: 'renovacion_distinta', ...caso }) }
    }
    const conocidos = new Set((perfiles ?? []).map((p: any) => p.stripe_customer_id))
    const huerfanas = subs.filter((s: any) => activo(s) && !conocidos.has(s.customer)).map((s: any) => ({ cliente: corto(s.customer), estado: s.status, livemode: s.livemode, creada: fecha(s.created) }))
    return Response.json({ cuenta: { id: corto(cuenta.id), livemode_clave: STRIPE.startsWith('sk_live') || STRIPE.startsWith('rk_live') }, dias, endpoints, eventos_por_tipo: porTipo, eventos_con_entrega_fallida: fallidos, conciliacion: { perfiles_con_stripe: (perfiles ?? []).length, suscripciones_stripe: subs.length, activas_stripe: subs.filter(activo).length, diferencias: difs, suscripciones_activas_sin_perfil: huerfanas } })
  } catch (e) { return Response.json({ error: String(e).slice(0, 300) }, { status: 500 }) }
})
