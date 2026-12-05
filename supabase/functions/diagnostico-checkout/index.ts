// ============================================================
// Inglés con Leo — Edge Function: diagnostico-checkout (SOLO LECTURA)
//
// Resume, sin datos personales, por qué no se completan los pagos con Stripe:
// cargos fallidos (código de error, país y tipo de tarjeta) y sesiones de
// checkout abiertas/expiradas/completadas. No crea ni cambia nada en Stripe.
// Llamada: POST con cabecera x-internal-secret. Cuerpo opcional { "dias": 60 }.
// ============================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.2'

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const STRIPE = Deno.env.get('STRIPE_SECRET_KEY')!

async function secretOk(s: string | null): Promise<boolean> {
  if (!s) return false
  const { data, error } = await sb.rpc('internal_secret_ok', { p_secret: s })
  return !error && data === true
}

async function listAll(path: string, params: Record<string, string>, max = 1000): Promise<any[]> {
  const out: any[] = []
  let after = ''
  while (out.length < max) {
    const qs = new URLSearchParams({ ...params, limit: '100', ...(after ? { starting_after: after } : {}) })
    const r = await fetch(`https://api.stripe.com/v1/${path}?${qs}`, { headers: { Authorization: `Bearer ${STRIPE}` } })
    const j = await r.json()
    if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 300))
    out.push(...j.data)
    if (!j.has_more || !j.data.length) break
    after = j.data[j.data.length - 1].id
  }
  return out
}

const inc = (o: Record<string, number>, k: string) => { o[k] = (o[k] || 0) + 1 }

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  if (!(await secretOk(req.headers.get('x-internal-secret')))) return new Response('Unauthorized', { status: 401 })
  const body = await req.json().catch(() => ({}))
  const dias = Math.min(120, Math.max(1, Number(body.dias) || 60))
  const desde = String(Math.floor(Date.now() / 1000) - dias * 86400)
  try {
    if (body.modo === 'webhooks') {
      const r = await fetch('https://api.stripe.com/v1/webhook_endpoints?limit=20', { headers: { Authorization: `Bearer ${STRIPE}` } })
      const j = await r.json()
      return Response.json({ webhooks: (j.data ?? []).map((w: any) => ({ url: w.url, status: w.status, eventos: w.enabled_events, api: w.api_version })) })
    }
    const charges = await listAll('charges', { 'created[gte]': desde })
    const cargos = { ok: 0, fallidos: 0, por_motivo: {} as Record<string, number>, fallidos_por_pais_tarjeta: {} as Record<string, number>, ok_por_pais_tarjeta: {} as Record<string, number>, fallidos_por_tipo: {} as Record<string, number>, personas_con_fallo: 0, personas_con_fallo_que_luego_pagaron: 0 }
    const porCliente: Record<string, { fallo: boolean; ok: boolean }> = {}
    for (const c of charges) {
      const card = c.payment_method_details?.card ?? {}
      const pais = card.country || '?'
      const who = c.customer || c.billing_details?.email || c.id
      porCliente[who] ??= { fallo: false, ok: false }
      if (c.status === 'succeeded') { cargos.ok++; inc(cargos.ok_por_pais_tarjeta, pais); porCliente[who].ok = true }
      else if (c.status === 'failed') {
        cargos.fallidos++
        inc(cargos.por_motivo, `${c.failure_code || '?'} / ${c.outcome?.reason || c.outcome?.type || '?'}`)
        inc(cargos.fallidos_por_pais_tarjeta, pais)
        inc(cargos.fallidos_por_tipo, `${card.brand || '?'} ${card.funding || '?'}`)
        porCliente[who].fallo = true
      }
    }
    for (const v of Object.values(porCliente)) { if (v.fallo) { cargos.personas_con_fallo++; if (v.ok) cargos.personas_con_fallo_que_luego_pagaron++ } }

    const sessions = await listAll('checkout/sessions', { 'created[gte]': desde })
    const sesiones = { total: sessions.length, por_estado: {} as Record<string, number>, usuarios_distintos: 0, usuarios_sin_completar: 0 }
    const porUsuario: Record<string, boolean> = {}
    for (const s of sessions) {
      inc(sesiones.por_estado, `${s.status}/${s.payment_status}`)
      const u = s.client_reference_id || s.id
      porUsuario[u] = porUsuario[u] || s.status === 'complete'
    }
    sesiones.usuarios_distintos = Object.keys(porUsuario).length
    sesiones.usuarios_sin_completar = Object.values(porUsuario).filter((x) => !x).length
    return Response.json({ dias, cargos, sesiones })
  } catch (e) {
    return Response.json({ error: String(e).slice(0, 300) }, { status: 500 })
  }
})
