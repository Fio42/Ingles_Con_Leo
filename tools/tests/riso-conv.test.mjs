/* Riso · respaldo con IA en conversaciones guiadas (servidor: supabase/functions/leo-ai/riso-conv.mjs; navegador:
   riso/riso-guia.js). Sin red ni base: dependencias simuladas. Uso: node tools/tests/riso-conv.test.mjs */
import assert from 'assert'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { createRequire } from 'module'
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const require = createRequire(import.meta.url)
const C = await import(path.join(root, 'supabase/functions/leo-ai/riso-conv.mjs'))
const G = globalThis.RisoGuia
let ok = 0, fail = 0
const tests = []
const test = (n, fn) => tests.push([n, fn])

function deps(o = {}) {
  const llamadas = []
  return {
    llamadas,
    rpc: async (fn, args) => { llamadas.push(fn); if (o.rpc && o.rpc[fn]) return o.rpc[fn](args); if (fn === 'riso_conv_reserve') return { data: { status: 'ok' } }; return { data: null } },
    llamarModelo: async (m) => { llamadas.push('modelo'); llamadas.mensajes = m; return o.modelo ? o.modelo(m) : { ok: true, raw: JSON.stringify({ estado: 'correcta', explicacion: 'Está bien dicho y es natural.', correccion: '' }), usage: { input: 400, output: 40 } } },
    ahora: () => 0, log: () => {}
  }
}
const RID = 'req_abcdef123'
const cafe = (turno, respuesta) => ({ request_id: RID, guion: 'cafeteria', turno, respuesta })

test('la copia del servidor de riso-guia.js es idéntica a la del navegador', () => {
  const a = fs.readFileSync(path.join(root, 'riso/riso-guia.js'), 'utf8'), b = fs.readFileSync(path.join(root, 'supabase/functions/leo-ai/riso-guia.js'), 'utf8')
  assert.strictEqual(a, b, 'copia desactualizada: cp riso/riso-guia.js supabase/functions/leo-ai/riso-guia.js')
})
test('respuesta que los patrones reconocen: NO llama a la base ni a la IA', async () => {
  const d = deps(); const r = await C.procesarConv('u1', cafe(1, 'A medium, please.'), d)
  assert.deepStrictEqual(r, { ok: true, answer: { programado: true } }); assert.strictEqual(d.llamadas.length, 0)
})
test('error conocido del guion: lo corrige el patrón, sin IA', async () => {
  const d = deps(); const r = await C.procesarConv('u1', cafe(1, 'A median please'), d)
  assert.ok(r.answer.programado); assert.strictEqual(d.llamadas.length, 0)
})
test('respuesta válida no prevista: reserva, llama a la IA y cierra con neuronas reales', async () => {
  const d = deps(); const r = await C.procesarConv('u1', cafe(1, 'Regular size, please'), d)
  assert.strictEqual(r.ok, true); assert.strictEqual(r.answer.estado, 'correcta')
  assert.deepStrictEqual(d.llamadas.slice(0, 3), ['riso_conv_reserve', 'modelo', 'riso_conv_finish'])
  const user = d.llamadas.mensajes[1].content
  assert.ok(/En la cafetería/.test(user) && /Pide uno mediano/.test(user) && /Regular size, please/.test(user))
})
test('guion o turno inexistente: bad_context, sin gastar', async () => {
  for (const b of [{ ...cafe(99, 'hi') }, { request_id: RID, guion: 'inventado', turno: 0, respuesta: 'hi' }]) {
    const d = deps(); const r = await C.procesarConv('u1', b, d); assert.strictEqual(r.reason, 'bad_context'); assert.strictEqual(d.llamadas.length, 0)
  }
})
test('entrada inválida o larga: no gasta', async () => {
  const d = deps()
  assert.strictEqual((await C.procesarConv('u1', { ...cafe(1, 'x'), request_id: 'corto' }, d)).reason, 'bad_input')
  assert.strictEqual((await C.procesarConv('u1', cafe(1, 'a'.repeat(201)), d)).reason, 'too_long')
  assert.strictEqual((await C.procesarConv('u1', cafe(1, '   '), d)).reason, 'bad_input')
  assert.strictEqual(d.llamadas.length, 0)
})
test('datos personales: no viajan al modelo', async () => {
  const d = deps(); const r = await C.procesarConv('u1', cafe(3, 'call me at 3001234567 please'), d)
  assert.strictEqual(r.reason, 'pii'); assert.ok(!d.llamadas.includes('modelo'))
})
test('topes: límite del alumno, global y presupuesto propio responden sin llamar a la IA', async () => {
  for (const [st, motivo] of [['user_limit', 'daily_limit'], ['global_limit', 'busy'], ['conv_budget', 'busy'], ['shared_ceiling', 'busy'], ['disabled', 'disabled'], ['not_allowed', 'not_allowed']]) {
    const d = deps({ rpc: { riso_conv_reserve: () => ({ data: { status: st } }) } })
    const r = await C.procesarConv('u1', cafe(1, 'Regular size, please'), d)
    assert.strictEqual(r.ok, false); assert.strictEqual(r.reason, motivo); assert.strictEqual(r.final, true); assert.ok(!d.llamadas.includes('modelo'))
  }
})
test('cuota del proveedor agotada o salida inválida: ok:false (el navegador NO marca error) y se registra', async () => {
  for (const modelo of [() => ({ ok: false, reason: 'quota' }), () => ({ ok: true, raw: '{"estado":"tal vez"}', usage: { input: 1, output: 1 } }), () => ({ ok: false, reason: 'timeout' })]) {
    const d = deps({ modelo }); const r = await C.procesarConv('u1', cafe(1, 'Regular size, please'), d)
    assert.strictEqual(r.ok, false); assert.ok(d.llamadas.includes('riso_conv_finish'))
  }
})
test('validarSalidaConv: estados, rayas, corrección en inglés y obligatoria si hay error', () => {
  assert.strictEqual(C.validarSalidaConv('{"estado":"casi","explicacion":"Falta el artículo — se dice a coffee.","correccion":"I want a coffee"}').explicacion.includes('—'), false)
  assert.strictEqual(C.validarSalidaConv('{"estado":"casi","explicacion":"Falta el artículo.","correccion":""}'), null)
  assert.strictEqual(C.validarSalidaConv('{"estado":"casi","explicacion":"Falta el artículo.","correccion":"Quiero un café"}'), null)
  assert.strictEqual(C.validarSalidaConv('{"estado":"correcta","explicacion":"Muy natural.","correccion":""}').estado, 'correcta')
  assert.strictEqual(C.validarSalidaConv('no json'), null)
})
test('costo: estimación de neuronas por llamada dentro del tope del servidor (≤ 40)', () => {
  const g = G.guion('entrevista'), m = C.construirMensajesConv(g, g.turnos[1], 'x'.repeat(200))
  const est = C.estimarNeuronasConv(m); assert.ok(est > 0 && est <= 40, 'estimación ' + est)
})

// ---------- Navegador: riso-guia.js con el respaldo ----------
function ui() {
  const dichos = []; let escribir = null, opciones = []
  return { dichos, get escribirFn() { return escribir }, get opciones() { return opciones },
    decir: (x) => dichos.push(x.texto || ''), alumno: () => {}, opciones: (o) => { opciones = o }, escribir: (f) => { escribir = f }, fin: () => {} }
}
const espera = () => new Promise((r) => setTimeout(r, 5))
const MIEMBRO = { member: true }
test('miembro: respuesta no prevista correcta según la IA cuenta como bien', async () => {
  const u = ui(); const c = G.correr(u, G.guion('cafeteria'), { plan: 'miembro', perfil: MIEMBRO, validarIA: async () => ({ ok: true, answer: { estado: 'correcta', explicacion: 'Es una forma natural de pedir el tamaño.', correccion: '' } }) })
  c.responder('Can I have a coffee with milk, please?')
  c.responder('Regular size, please')
  await espera()
  assert.ok(u.dichos.some((t) => /Déjame revisarla/.test(t)))
  assert.ok(u.dichos.some((t) => /^¡Bien! Es una forma natural/.test(t)))
  assert.deepStrictEqual(c.resultados.map((r) => r.ok), [true, true])
})
test('miembro sin cupo o con fallo: NO se marca incorrecta y no cuenta en el total', async () => {
  const u = ui(); const g = G.guion('cafeteria')
  const c = G.correr(u, g, { plan: 'miembro', perfil: MIEMBRO, validarIA: async () => ({ ok: false, reason: 'daily_limit' }) })
  c.responder('Can I have a coffee with milk, please?'); c.responder('Not too big, not too small'); await espera()
  assert.ok(u.dichos.some((t) => /no la cuento como error/.test(t)))
  assert.strictEqual(c.resultados[1].ok, null)
  const rs = G.resumen(g, [{ ok: true }, { ok: null }, { ok: true }, { ok: true }, { ok: true }], MIEMBRO, 'miembro', {})
  assert.ok(/las 4 a la primera/.test(rs.texto), rs.texto)
})
test('mientras espera a la IA no se puede adelantar el turno', async () => {
  let soltar; const u = ui(); const c = G.correr(u, G.guion('cafeteria'), { plan: 'miembro', perfil: MIEMBRO, validarIA: () => new Promise((r) => { soltar = r }) })
  c.responder('Can I have a coffee with milk, please?'); c.responder('Normal size for me')
  c.responder('To go, please.')   // ignorado: está esperando
  soltar({ ok: true, answer: { estado: 'casi', explicacion: 'Se entiende, pero sobra «sized».', correccion: 'The medium cup, please' } }); await espera()
  assert.strictEqual(c.resultados.length, 2); assert.strictEqual(c.resultados[1].ok, false)
  assert.ok(u.dichos.some((t) => /^Casi\. Se entiende/.test(t) && /Así queda bien: «The medium cup, please»/.test(t)))
})
test('cuenta gratis: nunca llama a la IA (sigue la corrección de siempre)', async () => {
  let llamada = false; const u = ui()
  const c = G.correr(u, G.guion('cafeteria'), { plan: 'gratis', perfil: { member: false }, validarIA: async () => { llamada = true; return null } })
  c.responder('Can I have a coffee with milk, please?'); c.responder('Not too big, not too small'); await espera()
  assert.strictEqual(llamada, false); assert.strictEqual(c.resultados[1].ok, false)
})
test('el servidor dice «programado»: se usa la corrección por patrones', async () => {
  const u = ui(); const c = G.correr(u, G.guion('cafeteria'), { plan: 'miembro', perfil: MIEMBRO, validarIA: async () => ({ ok: true, answer: { programado: true } }) })
  c.responder('Can I have a coffee with milk, please?'); c.responder('Not too big, not too small'); await espera()
  assert.strictEqual(c.resultados[1].ok, null)   // los patrones del navegador no la reconocen: tampoco se marca error
})

for (const [n, fn] of tests) {
  try { await fn(); ok++; console.log('  ok ', n) } catch (e) { fail++; console.log('  FALLA', n, '\n     ', e && e.message) }
}
console.log(`\n${ok} pruebas ok${fail ? ', ' + fail + ' con fallas' : ''}`)
process.exit(fail ? 1 : 0)
