// ============================================================
// Inglés con Leo — Edge Function: seguimiento-personal
//
// Envía seguimientos educativos personales (firmados por Leo) que están
// en public.seguimientos con estado 'aprobado'. Justo antes de cada envío
// vuelve a revisar al alumno:
//   - baja de correos, dirección inválida o pausa  -> omitido
//   - ya no es miembro                             -> omitido
//   - volvió a practicar después de crear el texto -> omitido (no hace falta)
//   - recibió otro correo en las últimas 48 h      -> espera (sigue aprobado)
//   - renovación en las próximas 48 h              -> espera hasta después del cobro
//   - condicion 'despues_del_pago': espera a que next_renewal_at avance
//     (cobro confirmado) y que no haya pago fallido
// Sale por el mismo relevo de marketing que los demás correos (respeta
// email_suppressions) con baja de un clic, y responde al correo de Leo.
// Cada envío se marca en lifecycle_emails (marcar_correo_enviado) para que
// los demás flujos respeten sus frenos.
//
// Llamada: POST con cabecera x-internal-secret (Vault internal_functions_secret).
//   { "accion": "revisar" }            -> solo decisiones y vista previa, no envía
//   { "accion": "enviar", "ids": [..] } -> envía los aprobados (todos o esos ids)
// ============================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')!
const MAIL_URL = (Deno.env.get('MARKETING_MAIL_URL') ?? '').startsWith('https://') ? Deno.env.get('MARKETING_MAIL_URL')! : 'https://api.resend.com/emails'
const FROM_EMAIL = 'Leo de Inglés con Leo <hola@inglesconleo.com>'
const REPLY_TO_EMAIL = 'inglesconleoreal@gmail.com'
const H48 = 48 * 3600 * 1000

const sb = createClient(SUPABASE_URL, SERVICE_KEY)

async function secretOk(s: string | null): Promise<boolean> {
  if (!s) return false
  for (let i = 0; i < 3; i++) {
    const { data, error } = await sb.rpc('internal_secret_ok', { p_secret: s })
    if (!error) return data === true
    await new Promise((r) => setTimeout(r, 800))
  }
  return false
}

// Misma firma que email-unsubscribe.ts / upgrade-nudge-emails.
async function unsubLinks(userId: string) {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(SERVICE_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode('unsub:' + userId)))
  const t = Array.from(sig).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32)
  const qs = `u=${encodeURIComponent(userId)}&t=${t}`
  return { page: `https://inglesconleo.com/baja.html?${qs}`, oneClick: `${SUPABASE_URL}/functions/v1/email-unsubscribe?${qs}` }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const FONT = 'Arial, Helvetica, sans-serif'
const PS = `margin:0 0 16px; font-family:${FONT}; font-size:16px; line-height:1.6; color:#1B2333;`

// Solo enlaces a inglesconleo.com; cualquier otro queda como texto.
function inline(s: string): string {
  return esc(s).replace(/\[([^\]]+)\]\((https:\/\/inglesconleo\.com\/[^\s)]*)\)/g,
    (_m, t, u) => `<a href="${u}" style="color:#3554F0; font-weight:bold;">${t}</a>`)
}

export function renderCuerpo(cuerpo: string): { html: string; text: string } {
  const bloques = cuerpo.replace(/\r/g, '').trim().split(/\n\s*\n/)
  const html = bloques.map((b) => {
    const lineas = b.split('\n')
    if (lineas.every((l) => l.startsWith('- '))) {
      return `<ul style="margin:0 0 16px; padding-left:22px; font-family:${FONT}; font-size:16px; line-height:1.6; color:#1B2333;">` +
        lineas.map((l) => `<li>${inline(l.slice(2))}</li>`).join('') + '</ul>'
    }
    return `<p style="${PS}">${lineas.map(inline).join('<br>')}</p>`
  }).join('\n')
  const text = cuerpo.replace(/\[([^\]]+)\]\((https:\/\/inglesconleo\.com\/[^\s)]*)\)/g, '$1: $2')
  return { html, text }
}

function shell(asunto: string, cuerpoHtml: string, unsubPage: string): string {
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(asunto)}</title></head>
<body style="margin:0; padding:0; background:#FFFFFF;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:24px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;"><tr><td>
${cuerpoHtml}
<p style="margin:28px 0 0; font-family:${FONT}; font-size:12px; line-height:1.6; color:#8A909C;">Inglés con Leo · inglesconleo.com<br>
<a href="${unsubPage}" style="color:#8A909C;">Ya no quiero recibir estos correos</a></p>
</td></tr></table></td></tr></table></body></html>`
}

type Fila = { id: number; user_id: string; asunto: string; cuerpo: string; condicion: string; renovacion_ref: string | null; creado: string }

async function decidir(f: Fila, ahora: number): Promise<{ d: 'enviar' | 'esperar' | 'omitir'; motivo?: string; email?: string }> {
  const { data: p } = await sb.from('profiles').select('email, is_member, email_opt_out_at, email_invalid, email_paused_until, last_marketing_email_at, last_practice_at, free_last_practice_at, next_renewal_at, payment_failed_at').eq('id', f.user_id).maybeSingle()
  if (!p || !p.email) return { d: 'omitir', motivo: 'sin_cuenta' }
  if (p.email_opt_out_at) return { d: 'omitir', motivo: 'pidio_no_recibir_correos' }
  if (p.email_invalid) return { d: 'omitir', motivo: 'correo_invalido' }
  if (p.email_paused_until && Date.parse(p.email_paused_until) > ahora) return { d: 'esperar', motivo: 'correo_en_pausa' }
  if (!p.is_member) return { d: 'omitir', motivo: 'ya_no_es_miembro' }
  const { data: s } = await sb.from('progress_sessions').select('created_at').eq('user_id', f.user_id).order('created_at', { ascending: false }).limit(1)
  const ult = Math.max(Date.parse(p.last_practice_at ?? '') || 0, Date.parse(p.free_last_practice_at ?? '') || 0, Date.parse(s?.[0]?.created_at ?? '') || 0)
  if (ult > Date.parse(f.creado)) return { d: 'omitir', motivo: 'volvio_a_practicar' }
  if (p.last_marketing_email_at && ahora - Date.parse(p.last_marketing_email_at) < H48) return { d: 'esperar', motivo: 'correo_reciente' }
  if (p.payment_failed_at) return { d: 'esperar', motivo: 'pago_pendiente' }
  const renov = Date.parse(p.next_renewal_at ?? '') || 0
  if (f.condicion === 'despues_del_pago') {
    const ref = Date.parse(f.renovacion_ref ?? '') || 0
    if (!renov || renov <= ref) return { d: 'esperar', motivo: 'esperando_cobro' }
  } else if (renov && renov > ahora && renov - ahora < H48) {
    return { d: 'esperar', motivo: 'renovacion_en_48h' }
  }
  return { d: 'enviar', email: p.email }
}

async function enviar(f: Fila, email: string): Promise<{ ok: boolean; id?: string; err?: string }> {
  const u = await unsubLinks(f.user_id)
  const { html, text } = renderCuerpo(f.cuerpo)
  try {
    const res = await fetch(MAIL_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json', 'x-mail-flow': 'marketing' },
      body: JSON.stringify({
        from: FROM_EMAIL, to: [email], reply_to: REPLY_TO_EMAIL, subject: f.asunto,
        html: shell(f.asunto, html, u.page), text: text + `\n\n--\nInglés con Leo\nBaja de correos: ${u.page}`,
        headers: { 'List-Unsubscribe': `<${u.oneClick}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
        tags: [{ name: 'flow', value: 'seguimiento_personal' }],
      }),
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, err: JSON.stringify(body).slice(0, 300) }
    if (body && body.skipped) return { ok: false, err: 'bloqueado_por_supresion' }
    return { ok: true, id: body?.id ?? null }
  } catch (e) {
    return { ok: false, err: String(e).slice(0, 300) }
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  if (!(await secretOk(req.headers.get('x-internal-secret')))) return new Response('Unauthorized', { status: 401 })
  const body = await req.json().catch(() => ({}))
  const accion = body.accion === 'enviar' ? 'enviar' : 'revisar'
  let q = sb.from('seguimientos').select('id, user_id, asunto, cuerpo, condicion, renovacion_ref, creado').in('estado', ['aprobado'])
  if (Array.isArray(body.ids) && body.ids.length) q = q.in('id', body.ids)
  const { data: filas, error } = await q.order('id')
  if (error) return Response.json({ error: error.message }, { status: 500 })
  const ahora = Date.now()
  const out: unknown[] = []
  for (const f of (filas ?? []) as Fila[]) {
    const dec = await decidir(f, ahora)
    if (accion === 'revisar') { out.push({ id: f.id, decision: dec.d, motivo: dec.motivo ?? null }); continue }
    if (dec.d === 'omitir') {
      await sb.from('seguimientos').update({ estado: 'omitido', motivo: dec.motivo }).eq('id', f.id).eq('estado', 'aprobado')
      out.push({ id: f.id, decision: 'omitido', motivo: dec.motivo }); continue
    }
    if (dec.d === 'esperar') {
      await sb.from('seguimientos').update({ motivo: dec.motivo }).eq('id', f.id)
      out.push({ id: f.id, decision: 'espera', motivo: dec.motivo }); continue
    }
    // Reclamar la fila antes de enviar para no duplicar si dos llamadas coinciden.
    const { data: claim } = await sb.from('seguimientos').update({ estado: 'enviado', enviado_at: new Date().toISOString(), motivo: null }).eq('id', f.id).eq('estado', 'aprobado').select('id')
    if (!claim || !claim.length) { out.push({ id: f.id, decision: 'ya_reclamado' }); continue }
    const r = await enviar(f, dec.email!)
    if (!r.ok) {
      await sb.from('seguimientos').update({ estado: 'aprobado', enviado_at: null, motivo: 'error_envio: ' + (r.err ?? '') }).eq('id', f.id)
      out.push({ id: f.id, decision: 'error', motivo: r.err }); continue
    }
    await sb.from('seguimientos').update({ proveedor_id: r.id ?? null }).eq('id', f.id)
    await sb.rpc('marcar_correo_enviado', { p_uid: f.user_id, p_clave: 'seguimiento_personal' })
    out.push({ id: f.id, decision: 'enviado' })
  }
  return Response.json({ accion, total: out.length, resultados: out })
})
