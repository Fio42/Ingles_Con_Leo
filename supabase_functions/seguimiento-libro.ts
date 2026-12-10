// ============================================================
// Inglés con Leo — Edge Function: seguimiento-libro (9 dic 2026)
// Un solo correo, 10 días después de comprar el libro, a quien NO es miembro de pago al momento del envío:
// agradece y presenta la academia con naturalidad (personaliza según los errores; se puede empezar gratis; US$2 al mes).
// Reglas (Leo): sin reembolsos, sin descuentos, sin promesas de resultados en plazos, sin insistir (un solo correo por compra), respeta la baja
// de correos comerciales y nada antes del 19 dic 2026. Activado con aprobación de Leo (9 dic 2026, 21:24).
// Solo a compradores con CUENTA en el sitio (aceptaron recibir correos y tienen enlace de baja); a quien
// compró sin cuenta no se le escribe.
// Llamada: POST con x-internal-secret. { "prueba": true } devuelve a quién se le enviaría, sin enviar.
// ============================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.2'
const ACTIVO = true   // aprobado por Leo el 9 dic 2026 (21:24); nunca antes de NO_ANTES_DE
const NO_ANTES_DE = Date.parse('2026-12-19T00:00:00-05:00')
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY') || ''
const MAIL_URL = (Deno.env.get('MARKETING_MAIL_URL') ?? '').startsWith('https://') ? Deno.env.get('MARKETING_MAIL_URL')! : 'https://api.resend.com/emails'
const FROM_EMAIL = 'Inglés con Leo <hola@inglesconleo.com>'
const REPLY_TO_EMAIL = 'inglesconleoreal@gmail.com'
const sb = createClient(SUPABASE_URL, SERVICE_ROLE)

async function secretOk(s: string | null) { if (!s) return false; const { data, error } = await sb.rpc('internal_secret_ok', { p_secret: s }); return !error && data === true }
// Misma firma que upgrade-nudge-emails y email-unsubscribe.
async function unsubLinks(userId: string) {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(SERVICE_ROLE), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode('unsub:' + userId)))
  const t = Array.from(sig).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32)
  const qs = `u=${encodeURIComponent(userId)}&t=${t}`
  return { page: `https://inglesconleo.com/baja.html?${qs}`, oneClick: `${SUPABASE_URL}/functions/v1/email-unsubscribe?${qs}` }
}
const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c])

export const ASUNTO = 'Un consejo para seguir mejorando tu inglés'
async function firmaClic(id: number) {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(SERVICE_ROLE), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode('clic:' + id)))
  return Array.from(sig).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32)
}
export function cuerpo(nombre: string, baja: string, url: string) {
  const hola = nombre ? `Hola, ${esc(nombre)}:` : 'Hola:'
  return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1d2233;line-height:1.55;font-size:16px">
<p>${hola}</p>
<p>Gracias por comprar <b>«100 errores comunes en inglés»</b>. Que confíes en lo que preparo me motiva a seguir creando material.</p>
<p>Un consejo para aprovecharlo: elige pocos errores por día y escribe una frase tuya con cada uno. Escribir tus propios ejemplos ayuda a que la forma correcta se quede.</p>
<p>Si quieres practicar esos mismos temas, puedes hacerlo gratis en la Academia: cada día tienes ejercicios gratis que se corrigen al momento, con la explicación de cada respuesta, y algunos cursos completos para empezar.</p>
<p style="margin:26px 0"><a href="${url}" style="background:#2b5cff;color:#fff;text-decoration:none;padding:13px 22px;border-radius:12px;font-weight:bold;display:inline-block">Practicar gratis</a></p>
<p>Si un día quieres ir más allá, la membresía cuesta US$2 al mes. Con ella la Academia personaliza tu práctica según tus errores: repasas lo que fallaste hasta dominarlo. También tienes todos los cursos, práctica sin límite y Riso AI, nuestro asistente con inteligencia artificial, que te explica cada ejercicio cuando lo necesitas.</p>
<p>Un abrazo,<br>Profe Leo<br><b>Inglés con Leo. Inglés sin miedo.</b></p>
<p style="color:#8a90a0;font-size:12px;margin-top:30px">Recibes este correo porque compraste el libro y tienes una cuenta en Inglés con Leo. <a href="${baja}" style="color:#8a90a0">No quiero recibir más correos</a>.</p>
</div>`
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  if (!(await secretOk(req.headers.get('x-internal-secret')))) return new Response('Unauthorized', { status: 401 })
  const body = await req.json().catch(() => ({}))
  // Verificación del enlace de baja: SOLO para cuentas de prueba (tabla cuentas_prueba).
  if (body.accion === 'enlace_baja_prueba') {
    const { data: tp } = await sb.from('cuentas_prueba').select('user_id').eq('user_id', String(body.user_id || '')).maybeSingle()
    if (!tp) return Response.json({ error: 'solo_cuentas_de_prueba' }, { status: 400 })
    return Response.json(await unsubLinks(tp.user_id))
  }
  const prueba = body.prueba === true || !ACTIVO || Date.now() < NO_ANTES_DE
  await sb.rpc('compras_vincular_todas')
  const hasta = new Date(Date.now() - 10 * 86400e3).toISOString(), desde = new Date(Date.now() - 40 * 86400e3).toISOString()   // 10 días después de comprar (ventana de 30 días para no perder a nadie si un día no corre)
  const { data: compras } = await sb.from('compras').select('id, user_id, comprado_at').eq('producto', 'libro-100-errores')
    .is('seguimiento_enviado_at', null).not('user_id', 'is', null).lte('comprado_at', hasta).gte('comprado_at', desde)
  const out: any[] = []
  for (const c of compras ?? []) {
    const { data: p } = await sb.from('profiles').select('id, email, display_name, is_member, email_opt_out_at, email_invalid, email_paused_until').eq('id', c.user_id).maybeSingle()
    // Consentimiento y estado AL MOMENTO DEL ENVÍO: miembros de pago fuera; baja de correos, correo inválido, pausa o
    // correo suprimido (rebote o queja) también fuera.
    if (!p || p.is_member || p.email_opt_out_at || p.email_invalid || (p.email_paused_until && Date.parse(p.email_paused_until) > Date.now()) || !p.email) { out.push({ compra: c.id, omitido: true }); continue }
    const { count: sup } = await sb.from('email_suppressions').select('email', { count: 'exact', head: true }).eq('email', String(p.email).toLowerCase())
    if (sup) { out.push({ compra: c.id, omitido: true }); continue }
    if (prueba) { out.push({ compra: c.id, se_enviaria: true }); continue }
    // Se marca ANTES de enviar: nunca dos correos por la misma compra.
    const { data: marcada } = await sb.from('compras').update({ seguimiento_enviado_at: new Date().toISOString() }).eq('id', c.id).is('seguimiento_enviado_at', null).select('id').maybeSingle()
    if (!marcada) continue
    const l = await unsubLinks(p.id)
    const r = await fetch(MAIL_URL, { method: 'POST', headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json', 'x-mail-flow': 'marketing' },
      body: JSON.stringify({ from: FROM_EMAIL, to: [p.email], reply_to: REPLY_TO_EMAIL, subject: ASUNTO, html: cuerpo((p.display_name || '').split(' ')[0], l.page, `${SUPABASE_URL}/functions/v1/compras?accion=clic&c=${c.id}&t=${await firmaClic(c.id)}`),
        headers: { 'List-Unsubscribe': `<${l.oneClick}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } }) })
    // Si el envío falló (p. ej. cupo diario del proveedor), se libera la marca para reintentar mañana: un solo correo igual.
    if (!r.ok) await sb.from('compras').update({ seguimiento_enviado_at: null }).eq('id', c.id)
    out.push({ compra: c.id, enviado: r.ok })
  }
  return Response.json({ activo: ACTIVO, prueba, resultados: out })
})
