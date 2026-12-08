// correo-alianza (7 dic 2026): envía UN correo a una organización aliada, por Resend, desde la dirección institucional.
// Seguridad sin secretos nuevos: solo envía filas de public.alianzas_contactos con canal = 'correo' y estado = 'aprobado'
// (solo el servidor puede marcarlas: RLS sin políticas, y Leo autoriza cada una). Cada fila se reclama de forma atómica
// (aprobado -> enviando) antes de enviar, así que no puede salir dos veces aunque se llame varias veces.
// 8 dic 2026: versión HTML con la firma de Leo (foto real), además del texto plano. Las respuestas vuelven a hola@ (regla de Leo).
import { createClient } from 'jsr:@supabase/supabase-js@2'

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, authorization, apikey', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } })

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const enlaces = (s: string) => s.replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)»])/g, '<a href="$1" style="color:#1a56db">$1</a>')
  .replace(/(^|[\s(])([\w.+-]+@[\w-]+\.[\w.]+)/g, '$1<a href="mailto:$2" style="color:#1a56db">$2</a>')

const FIRMA_TXT = '\n\n--\nLeo\nFundador y profesor | Inglés con Leo\nAprende inglés a tu ritmo.\nhttps://inglesconleo.com'
const FIRMA_HTML = `
<table cellpadding="0" cellspacing="0" border="0" style="margin-top:22px;border-collapse:collapse;font-family:Arial,Helvetica,sans-serif">
<tr><td style="padding:0 14px 0 0;vertical-align:middle"><img src="https://inglesconleo.com/leo-firma.png" width="64" height="64" alt="Profe Leo" style="display:block;border-radius:50%;width:64px;height:64px"></td>
<td style="border-left:3px solid #1e3a8a;padding:2px 0 2px 14px;vertical-align:middle;line-height:1.35">
<div style="font-size:20px;font-weight:bold;color:#0f2454">Leo</div>
<div style="font-size:14px;color:#333">Fundador y profesor | <b style="color:#0f2454">Inglés con Leo</b></div>
<div style="font-size:13px;color:#667">Aprende inglés a tu ritmo.</div>
<div style="font-size:14px;margin-top:4px"><a href="https://inglesconleo.com/?utm_source=firma&utm_medium=correo" style="color:#1a56db;font-weight:bold;text-decoration:none">inglesconleo.com</a></div>
<div style="font-size:12px;margin-top:3px"><a href="https://www.youtube.com/@inglesconleooficial" style="color:#555">YouTube</a> &middot; <a href="https://www.instagram.com/inglesconleooficial" style="color:#555">Instagram</a> &middot; <a href="https://www.facebook.com/share/19c4zQLsEn/" style="color:#555">Facebook</a></div>
</td></tr></table>`

// Quita del cuerpo la despedida antigua («Leo (Profe Leo)\nInglés con Leo · hola@…»), porque la firma ya la incluye.
const sinCierreViejo = (t: string) => t.replace(/\n+Leo \(Profe Leo\)\s*\n[^\n]*inglesconleo\.com[^\n]*\s*$/i, '\n\nLeo').replace(/\s+$/, '')

function html(cuerpo: string) {
  const parrafos = cuerpo.split(/\n{2,}/).map(p => '<p style="margin:0 0 14px">' + enlaces(esc(p)).replace(/\n/g, '<br>') + '</p>').join('')
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#1d2433;max-width:640px">${parrafos}${FIRMA_HTML}</div>`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ ok: false, reason: 'method' }, 405)
  const body = await req.json().catch(() => ({}))
  const id = Number(body && body.id)
  if (!Number.isInteger(id) || id <= 0) return json({ ok: false, reason: 'bad_input' }, 400)
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: row } = await sb.from('alianzas_contactos').update({ estado: 'enviando' })
    .eq('id', id).eq('estado', 'aprobado').eq('canal', 'correo').select().maybeSingle()
  if (!row) return json({ ok: false, reason: 'no_aprobado' }, 409)
  let ok = false, info = ''
  try {
    const cuerpo = sinCierreViejo(String(row.mensaje || ''))
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'Leo, Inglés con Leo <hola@inglesconleo.com>', to: [row.destinatario], reply_to: 'hola@inglesconleo.com', subject: row.asunto, text: cuerpo + FIRMA_TXT, html: html(cuerpo) }),
    })
    const t = await r.json().catch(() => ({}))
    ok = r.ok; info = ok ? String((t as { id?: string }).id || '') : JSON.stringify(t).slice(0, 300)
  } catch (e) { info = String(e).slice(0, 300) }
  await sb.from('alianzas_contactos').update({ estado: ok ? 'enviado' : 'error', enviado_at: ok ? new Date().toISOString() : null, respuesta_proveedor: info }).eq('id', row.id)
  return json({ ok, resend_id: ok ? info : undefined, reason: ok ? undefined : 'resend' }, ok ? 200 : 502)
})
