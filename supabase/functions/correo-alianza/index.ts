// correo-alianza (7 dic 2026): envía UN correo a una organización aliada, por Resend, desde la dirección institucional.
// Seguridad sin secretos nuevos: solo envía filas de public.alianzas_contactos con canal = 'correo' y estado = 'aprobado'
// (solo el servidor puede marcarlas: RLS sin políticas, y Leo autoriza cada una). Cada fila se reclama de forma atómica
// (aprobado -> enviando) antes de enviar, así que no puede salir dos veces aunque se llame varias veces.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, authorization, apikey', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } })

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
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'Leo, Inglés con Leo <hola@inglesconleo.com>', to: [row.destinatario], reply_to: 'inglesconleoreal@gmail.com', subject: row.asunto, text: row.mensaje }),
    })
    const t = await r.json().catch(() => ({}))
    ok = r.ok; info = ok ? String((t as { id?: string }).id || '') : JSON.stringify(t).slice(0, 300)
  } catch (e) { info = String(e).slice(0, 300) }
  await sb.from('alianzas_contactos').update({ estado: ok ? 'enviado' : 'error', enviado_at: ok ? new Date().toISOString() : null, respuesta_proveedor: info }).eq('id', row.id)
  return json({ ok, resend_id: ok ? info : undefined, reason: ok ? undefined : 'resend' }, ok ? 200 : 502)
})
