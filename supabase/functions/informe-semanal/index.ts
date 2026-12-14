// ============================================================
// Inglés con Leo — Edge Function: informe-semanal
// Cada lunes envía a Leo un informe corto de crecimiento (public.informe_semanal): registros, activación,
// retención D1/D7/D30, miembros nuevos, bajas, neto, actividad, seguimientos, pagos recuperados y mejoras por tema.
// Solo lectura de la base; un correo a la semana, solo a Leo. Llamada: POST con x-internal-secret.
//   { "accion": "enviar" } envía · { "accion": "ver" } devuelve el HTML sin enviar.
// ============================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.2'

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')!
const PARA = 'inglesconleoreal@gmail.com'
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string))
const pct = (a: number, b: number) => (b > 0 ? Math.round((100 * a) / b) + ' %' : '-')
// 14 dic 2026 (Leo): cada métrica dice su período. Fechas en formato «7 dic».
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const fecha = (iso: string, mas = 0) => { if (!iso) return '-'; const d = new Date(String(iso).slice(0, 10) + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + mas); return d.getUTCDate() + ' ' + MES[d.getUTCMonth()] }

function html(r: any, ia: any = {}, conv: any = {}, her: any = {}): string {
  const s = (r.semanas || []) as any[]
  const w = s[1] || {}   // última semana COMPLETA (s[0] es la semana en curso)
  const prev = s[2] || {}
  const delta = (k: string) => { const a = Number(w[k] || 0), b = Number(prev[k] || 0); return a === b ? '=' : (a > b ? '▲ ' : '▼ ') + Math.abs(a - b) }
  const fila = (t: string, v: unknown, d = '') => `<tr><td style="padding:6px 10px;border-bottom:1px solid #eee;">${esc(t)}</td><td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:right;"><b>${esc(v)}</b></td><td style="padding:6px 10px;border-bottom:1px solid #eee;color:#6b7280;text-align:right;">${esc(d)}</td></tr>`
  const tabla = (t: string, filas: string) => `<h3 style="margin:22px 0 6px;font-size:15px;">${esc(t)}</h3><table style="border-collapse:collapse;width:100%;font-size:14px;">${filas}</table>`
  const sem = 'semana del ' + fecha(w.semana) + ' al ' + fecha(w.semana, 6)
  const hoy = 'al ' + fecha(String(r.generado || ''))
  const d7txt = (x: any) => (x.d7_elegibles > 0 && x.d7_elegibles === x.registros ? pct(x.d7, x.d7_elegibles) : (x.d7_elegibles > 0 ? pct(x.d7, x.d7_elegibles) + '*' : 'pendiente'))
  const hist = s.slice(1).map((x) => `<tr><td style="padding:4px 8px;">${esc(x.semana)}</td><td style="padding:4px 8px;text-align:right;">${x.registros}</td><td style="padding:4px 8px;text-align:right;">${pct(x.d1, x.d1_elegibles)}</td><td style="padding:4px 8px;text-align:right;">${d7txt(x)}</td><td style="padding:4px 8px;text-align:right;">${x.nuevos_miembros}</td><td style="padding:4px 8px;text-align:right;">${x.bajas}</td><td style="padding:4px 8px;text-align:right;">${x.sesiones_por_activo ?? '-'}</td><td style="padding:4px 8px;text-align:right;">${x.pct_activos_2_dias ?? '-'} %</td></tr>`).join('')
  const canales = (r.canales_28d || []).map((c: any) => fila(c.canal, c.registros, c.miembros + ' miembros')).join('')
  return `<!DOCTYPE html><html lang="es"><body style="font-family:Arial,Helvetica,sans-serif;color:#1B2333;max-width:620px;margin:0 auto;padding:20px;">
<h2 style="margin:0 0 4px;">Informe semanal de Inglés con Leo</h2>
<p style="margin:0;color:#6b7280;">Semana del ${esc(fecha(w.semana))} al ${esc(fecha(w.semana, 6))} (lunes a domingo). Cambios contra la semana anterior. Generado ${esc(fecha(String(r.generado || '')))}.</p>
${tabla('Alumnos (' + sem + ')', fila('Registros nuevos', w.registros, delta('registros')) + fila('Practicaron (activación)', pct(w.practicaron, w.registros), w.practicaron + ' de ' + w.registros) + fila('Volvieron al día siguiente (D1)', pct(w.d1, w.d1_elegibles), w.d1 + ' de ' + (w.d1_elegibles ?? 0) + ' que ya tuvieron su día siguiente') + fila('Alumnos activos', w.alumnos_activos, delta('alumnos_activos')))}
${tabla('Membresías', fila('Miembros (' + hoy + ')', r.miembros_hoy) + fila('Nuevos miembros (semana)', w.nuevos_miembros, delta('nuevos_miembros')) + fila('Bajas (semana)', w.bajas, delta('bajas')) + fila('Crecimiento neto (semana)', w.neto) + fila('Miembros que practicaron en la semana', w.miembros_activos) + fila('Miembros sin practicar 14+ días (' + hoy + ')', r.miembros_inactivos_14d, 'práctica; no cuenta solo abrir la academia'))}
${tabla('Personalización y seguimiento (' + sem + ')', fila('Sesiones por alumno activo', w.sesiones_por_activo ?? '-', 'antes: ' + (prev.sesiones_por_activo ?? '-')) + fila('Activos que practicaron 2+ días', (w.pct_activos_2_dias ?? '-') + ' %', 'antes: ' + (prev.pct_activos_2_dias ?? '-') + ' %') + fila('Temas que mejoraron', w.mejoras_tema) + fila('Seguimientos enviados (solo los aprobados por Leo)', w.seguimientos_enviados, (w.seguimientos_volvieron || 0) + ' volvieron a practicar') + fila('Pagos rechazados de alumnos nuevos', w.pagos_rechazados, (w.pagos_recuperados || 0) + ' recuperados'))}
${tabla('Días de práctica, pagos y permanencia (' + hoy + ', ventanas indicadas)', (() => {
  const g = r.dias_gratis_60d || {}, pm = (r.permanencia_segun_practica_mes1 || []) as any[], b = r.bajas_90d || {}
  const f1 = fila('Practicaron 1 día gratis y pagaron (60 días)', pct(g.un_dia_pagaron || 0, g.un_dia || 0), (g.un_dia_pagaron || 0) + ' de ' + (g.un_dia || 0))
  const f2 = fila('Volvieron otro día gratis y pagaron después', pct(g.dos_o_mas_pagaron || 0, g.dos_o_mas || 0), (g.dos_o_mas_pagaron || 0) + ' de ' + (g.dos_o_mas || 0))
  const f3 = pm.map((x) => fila('Miembros con ' + String(x.practica_mes1).replace('dias', 'días') + ' de práctica el 1er mes que siguen', pct(x.siguen, x.miembros), x.siguen + ' de ' + x.miembros)).join('')
  const f4 = fila('Bajas en los últimos 90 días', b.total ?? 0, (b.por_pago_fallido ?? 0) + ' por pago fallido · ' + (b.practicaron_0_1_dias_como_miembro ?? 0) + ' practicaron 0-1 días')
  const f5 = fila('Miembros de 7 a 30 días con 0-1 días de práctica (' + hoy + ')', r.miembros_nuevos_sin_practicar_7d ?? 0, 'en riesgo')
  return f1 + f2 + f3 + f4 + f5
})())}
${tabla('Oferta personal en la meta diaria (acumulado desde su inicio, ' + hoy + ')', ((r.oferta_personal || []) as any[]).map((o) => fila(o.variante === 'personal' ? 'Personalizada' : 'Control (tarjeta de siempre)', o.vieron + ' vieron',
  o.clic + ' clic · ' + o.visitaron_membresia + ' visitas · ' + o.intentaron_pagar + ' intentos · ' + o.pagaron + ' pagaron (' + pct(o.pagaron, o.vieron) + ')')).join('') || fila('Todavía sin vistas', '-'))}
${tabla('Publicidad pagada (Meta, por anuncio, acumulado desde el 4 dic, ' + hoy + ')', ((r.publicidad || []) as any[]).map((x) => fila(x.campana, x.registros + ' registros',
  x.miembros + ' miembros · US$' + x.ingresos_usd + ' ingresos' + (x.gasto_mxn != null ? ' · gasto $' + x.gasto_mxn + ' MXN · $' + (x.costo_por_miembro_mxn ?? '-') + ' MXN por miembro' : ' · gasto sin anotar'))).join('') || fila('Todavía sin registros de anuncios', '-'))}
${tabla('Asistentes de IA (ChatGPT, Copilot, Gemini, Perplexity)', (() => {
  const c = ((ia.citas || []) as any[]), u = c[0], v = c[1]
  const f1 = u ? fila('Citas en Copilot y Bing (' + u.desde + ' a ' + u.hasta + ')', u.citas, v ? 'antes: ' + v.citas : '') + fila('Páginas citadas por día (promedio, ' + u.desde + ' a ' + u.hasta + ')', u.paginas ?? '-', v ? 'antes: ' + (v.paginas ?? '-') : '') : fila('Citas en Copilot', 'sin anotar', 'Bing AI Performance')
  const rec = (u && Array.isArray(u.recomendacion) ? u.recomendacion : []).map((x: any) => fila('Consulta asociada a citas de IA: «' + x.consulta + '» (' + u.desde + ' a ' + u.hasta + ')', x.citas + ' citas', x.cuota + ' % de las citas de esa consulta')).join('')
  const ll = ((ia.llegadas_28d || []) as any[]).map((x) => fila('Llegaron desde ' + x.canal + ' (28 días)', x.registros + ' registros', x.practicaron + ' practicaron · ' + x.miembros + ' miembros')).join('') || fila('Registros desde asistentes de IA (28 días)', 0)
  return f1 + rec + ll
})())}
${tabla('Riso: revisión con IA en conversaciones guiadas (7 días)', (() => {
  const c = (conv.conteos || {}) as Record<string, number>, g = (k: string) => Number(c[k] || 0)
  const total = g('estado:correcta') + g('estado:casi') + g('estado:incorrecta') + g('estado:fuera_de_contexto') + g('fallo')
  const topes = Object.keys(c).filter((k) => k.indexOf('tope:') === 0).reduce((a, k) => a + Number(c[k] || 0), 0)
  if (!total && !topes) return fila('Todavía sin revisiones', '-')
  return fila('Revisiones con IA', total, (conv.alumnos ?? 0) + ' alumnos') + fila('Aceptadas como correctas', g('estado:correcta'), pct(g('estado:correcta'), total))
    + fila('Casi correctas / incorrectas / fuera de contexto', g('estado:casi') + ' / ' + g('estado:incorrecta') + ' / ' + g('estado:fuera_de_contexto'))
    + fila('Sin poder revisar (no se marcan como error)', g('fallo') + topes, topes + ' por tope · ' + g('fallo') + ' por fallo')
    + fila('Costo real', 'US$' + (conv.usd ?? 0), (conv.neuronas ?? 0) + ' neuronas')
})())}
${tabla('Herramientas nuevas: Mis palabras y constancias (7 días)', (() => {
  const n = (k: string) => Number(her[k] || 0), o = (her.palabras_origen_periodo || {}) as Record<string, number>
  if (!n('usuarios_herramientas')) return fila('Todavía sin uso', '-', 'conversaciones y ruta laboral: en Google Analytics')
  return fila('Alumnos con Mis palabras', n('palabras_alumnos_total'), n('palabras_alumnos_nuevos') + ' nuevos en la semana')
    + fila('Palabras guardadas en la semana', n('palabras_guardadas_periodo'), Object.keys(o).map((k) => ({ guardada: 'guardadas a mano', error: 'de sus errores', repaso: 'del repaso' } as Record<string, string>)[k] + ' ' + o[k]).join(' · '))
    + fila('Alumnos que repasaron', n('repaso_alumnos_periodo'), n('palabras_aprendidas_periodo') + (n('palabras_aprendidas_periodo') === 1 ? ' palabra aprendida' : ' palabras aprendidas'))
    + fila('Constancias creadas en la semana', n('constancias_emitidas_periodo'), n('constancias_total') + ' en total · ' + n('constancias_compartidas') + ' compartidas')
    + fila('Constancias de cuentas gratis', n('constancias_alumnos_gratis'), n('constancias_gratis_que_pagaron') + ' de ellas pagaron después')
    + fila('Usaron alguna y volvieron a practicar otro día', pct(n('volvieron_a_practicar'), n('usuarios_herramientas')), n('volvieron_a_practicar') + ' de ' + n('usuarios_herramientas'))
})())}
${tabla('Canales de llegada (28 días)', canales || fila('Sin datos todavía', '-'))}
<h3 style="margin:22px 0 6px;font-size:15px;">Últimas semanas</h3>
<table style="border-collapse:collapse;width:100%;font-size:13px;"><tr style="color:#6b7280;"><td style="padding:4px 8px;">Semana</td><td style="padding:4px 8px;text-align:right;">Registros</td><td style="padding:4px 8px;text-align:right;">D1</td><td style="padding:4px 8px;text-align:right;">D7</td><td style="padding:4px 8px;text-align:right;">Altas</td><td style="padding:4px 8px;text-align:right;">Bajas</td><td style="padding:4px 8px;text-align:right;">Ses./activo</td><td style="padding:4px 8px;text-align:right;">2+ días</td></tr>${hist}</table>
<p style="margin:22px 0 0;font-size:12px;color:#6b7280;">D1 y D7 solo cuentan cuentas que ya tuvieron ese día completo (D1: el día siguiente; D7: los días 7 a 13). «pendiente» o * = la semana aún no tiene esos días completos. Actividad = sesiones de práctica (abrir la academia no cuenta). Sin cuentas de prueba. Generado automáticamente por la academia.</p>
</body></html>`
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  const { data: ok } = await sb.rpc('internal_secret_ok', { p_secret: req.headers.get('x-internal-secret') || '' })
  if (ok !== true) return new Response('Unauthorized', { status: 401 })
  const body = await req.json().catch(() => ({}))
  const { data, error } = await sb.rpc('informe_semanal', { p_semanas: 7 })
  if (error) return Response.json({ error: error.message }, { status: 500 })
  const { data: ia } = await sb.rpc('informe_ia')   // si falla, el informe sale igual sin esta sección
  const { data: conv } = await sb.rpc('riso_conv_resumen', { p_dias: 7 })   // idem
  const { data: her } = await sb.rpc('informe_herramientas', { p_dias: 7 })   // idem
  const h = html(data, ia || {}, conv || {}, her || {})
  if (body.accion !== 'enviar') return new Response(h, { headers: { 'content-type': 'text/html; charset=utf-8' } })
  const w = (data.semanas || [])[1] || {}
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: 'Informe Inglés con Leo <hola@inglesconleo.com>', to: [PARA], subject: `Informe semanal: ${w.registros ?? 0} registros, ${w.nuevos_miembros ?? 0} miembros nuevos`, html: h, tags: [{ name: 'flow', value: 'informe_semanal' }] }) })
  const j = await r.json().catch(() => ({}))
  return Response.json({ ok: r.ok, id: j?.id ?? null })
})
