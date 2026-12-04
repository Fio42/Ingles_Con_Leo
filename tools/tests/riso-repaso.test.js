#!/usr/bin/env node
/* Riso AI «Repasa mis errores» (riso/riso-repaso.js), sin IA. Datos simulados del servidor, ejercicios REALES de data.js.
   - Cuenta gratis, visitante y página sin cuenta: se explica sin presión y no se consulta nada.
   - Miembro sin errores (o sin poder leerlos): lo dice con honestidad y ofrece la sesión de hoy.
   - Miembro con errores: 5 errores activos reales (los más fallados y recientes), el ejercicio tal cual, opciones en orden
     aleatorio, respuesta con botón o escrita, corrección con la explicación del propio ejercicio, resumen y repaso del Plan.
   - El progreso se marca con el MISMO mecanismo del sitio (applyMistakeResults, mismos campos que app.js).
   Uso (desde la carpeta inglesconLeo): node tools/tests/riso-repaso.test.js */
const fs = require('fs'), path = require('path'), assert = require('assert'), vm = require('vm');
const root = path.join(__dirname, '..', '..');
const R = require(path.join(root, 'riso', 'riso-repaso.js'));
const ctxData = {}; vm.createContext(ctxData);
vm.runInContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8') + ';this.__b = { grammar: GRAMMAR_BANK, vocab: VOCAB_BANK };', ctxData);
const BANCOS = ctxData.__b;
let ok = 0, fail = 0;
const pruebas = [];
function t(nombre, fn) { pruebas.push([nombre, fn]); }
function uiFalsa() {
  const u = { dichos: [], alumno: [], ops: [], escribir: null, fines: [] };
  u.decir = r => u.dichos.push(r); u.alumnoF = null;
  u.ui = { decir: r => u.dichos.push(r), alumno: x => u.alumno.push(x), opciones: o => { u.ops.push(o); }, escribir: fn => { u.escribir = fn; }, fin: rs => u.fines.push(rs) };
  return u;
}
function backend(filas, opts) {
  opts = opts || {};
  const b = { llamadasStats: 0, enviados: null, getMistakeStats: () => { b.llamadasStats++; return Promise.resolve(filas); }, applyMistakeResults: items => { b.enviados = items; return Promise.resolve({ ok: opts.guardar !== false }); } };
  return b;
}
const ix = R._int.indice(BANCOS);
const ids = Object.keys(ix);
const g = ids.filter(id => ix[id].kind === 'grammar');
const pick = tipo => g.filter(id => ix[id].item.type === tipo);
const voc = ids.filter(id => ix[id].kind === 'vocab' && R._int.enChat(ix[id]));
function fila(id, fc, dias, extra) { return Object.assign({ item_id: id, kind: ix[id] ? ix[id].kind : 'listening', topic: null, fail_count: fc, correct_streak: 0, status: 'active', last_seen_at: new Date(Date.now() - dias * 864e5).toISOString() }, extra || {}); }
let semilla = 7; const rnd = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };

t('intención: «repasar mis errores» y variantes, sin confundir «errores comunes»', () => {
  ['repasar mis errores', 'Repasa mis errores', 'quiero repasar mis errores', 'practicar mis errores', 'repaso de errores', 'repasar mis erores porfa'].forEach(q => assert(R.intencion(q), q));
  ['errores comunes en ingles', 'como corregir mis errores al hablar', 'que practico hoy', 'cuanto cuesta'].forEach(q => assert(!R.intencion(q), q));
});
t('la versión de data.js que carga el repaso es la que usan las páginas', () => {
  const html = fs.readdirSync(root).filter(f => /\.html$/.test(f)).map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
  const vs = {}; (html.match(/["/]data\.js\?v=([0-9a-z]+)/g) || []).forEach(m => { const v = m.split('=')[1]; vs[v] = (vs[v] || 0) + 1; });
  const comun = Object.keys(vs).sort((a, b) => vs[b] - vs[a])[0];
  assert.strictEqual(R.DATA_V, comun, 'las páginas usan data.js?v=' + comun);
});
t('visitante: explica que necesita cuenta y que es de la membresía, sin consultar nada', async () => {
  const u = uiFalsa(), b = backend([fila(pick('choice')[0], 3, 1)]);
  const r = await R.correr(u.ui, { plan: 'visitante', backend: b, bancos: BANCOS });
  assert.strictEqual(r.estado, 'visitante'); assert.strictEqual(b.llamadasStats, 0);
  assert(/membresía/.test(u.dichos[0].texto) && /cuenta gratis/.test(u.dichos[0].texto));
});
t('cuenta gratis: es de miembros, sin presión, y ofrece la práctica gratis', async () => {
  const u = uiFalsa(), b = backend([fila(pick('choice')[0], 3, 1)]);
  const r = await R.correr(u.ui, { plan: 'gratis', backend: b, bancos: BANCOS });
  assert.strictEqual(r.estado, 'gratis'); assert.strictEqual(b.llamadasStats, 0);
  assert(/parte de la membresía/.test(u.dichos[0].texto) && !/!$/.test(u.dichos[0].texto));
  assert(u.ops[0].some(o => o.href === 'practica.html') && u.ops[0].some(o => o.to === 'members'));
});
t('página que no puede ver la cuenta: no supone nada y manda al panel', async () => {
  const u = uiFalsa(), b = backend([]);
  const r = await R.correr(u.ui, { plan: 'cuenta', backend: b, bancos: BANCOS });
  assert.strictEqual(r.estado, 'cuenta'); assert.strictEqual(b.llamadasStats, 0);
});
t('miembro sin errores guardados: lo dice y ofrece la sesión de hoy', async () => {
  const u = uiFalsa(), b = backend([fila(pick('choice')[0], 2, 3, { status: 'recovered' })]);
  const r = await R.correr(u.ui, { plan: 'miembro', backend: b, bancos: BANCOS });
  assert.strictEqual(r.estado, 'sin-errores'); assert.strictEqual(b.enviados, null);
  assert(/no tienes errores guardados/.test(u.dichos[0].texto)); assert(u.ops[0][0].href === 'plan-estudio.html?empezar=1');
});
t('miembro y no se pudieron leer los errores (null): no inventa ejercicios', async () => {
  const u = uiFalsa(), b = backend(null);
  const r = await R.correr(u.ui, { plan: 'miembro', backend: b, bancos: BANCOS });
  assert.strictEqual(r.estado, 'sin-datos'); assert(/no te voy a inventar/.test(u.dichos[0].texto));
});
t('miembro con errores solo de Listening/Writing: lo manda a su repaso', async () => {
  const u = uiFalsa(), b = backend([fila('l-no-existe-1', 3, 1, { kind: 'listening' })]);
  const r = await R.correr(u.ui, { plan: 'miembro', backend: b, bancos: BANCOS });
  assert.strictEqual(r.estado, 'solo-otros'); assert(u.ops[0][0].href === 'errores.html?modo=rapido');
});
t('miembro con 7 errores: elige los 5 más fallados (y recientes), corrige con el porqué y guarda con el mecanismo del sitio', async () => {
  const filas = [fila(pick('choice')[0], 1, 9), fila(pick('fill')[0], 4, 2), fila(pick('error')[0], 4, 1), fila(voc[0], 2, 1), fila(pick('choice')[1], 3, 5),
    fila(pick('fill')[1], 1, 1), fila(pick('choice')[2], 5, 20, { status: 'recovered' }), fila('l-no-existe-2', 9, 1, { kind: 'listening' })];
  const esperados = [filas[2].item_id, filas[1].item_id, filas[4].item_id, filas[3].item_id, filas[5].item_id];   // 4 fallos (más reciente primero), 3, 2, 1 (reciente)
  const u = uiFalsa(), b = backend(filas);
  const fin = R.correr(u.ui, { plan: 'miembro', backend: b, bancos: BANCOS, rnd });
  await new Promise(r => setTimeout(r, 10));
  // responde: bien, mal, bien (escrito), mal, bien
  const plan = [true, false, true, false, true];
  for (let i = 0; i < 5; i++) {
    const ops = u.ops[u.ops.length - 1], p = R._int.pregunta({ id: esperados[i], f: ix[esperados[i]] }, () => 0);
    const correcta = ops.filter(o => o.fn && o.label !== 'Terminar el repaso').filter(o => { const q = p.ops.filter(x => x.label === o.label)[0]; return q && q.ok; })[0];
    const mala = ops.filter(o => o.fn && o.label !== 'Terminar el repaso' && o !== correcta)[0];
    if (i === 2) u.escribir(correcta.label);   // respuesta escrita
    else (plan[i] ? correcta : mala).fn();
    await new Promise(r => setTimeout(r, 1));
  }
  const rs = await fin;
  assert.deepStrictEqual({ total: rs.total, bien: rs.bien, guardado: rs.guardado }, { total: 5, bien: 3, guardado: true });
  assert.deepStrictEqual(b.enviados.map(x => x.item_id), esperados, 'errores elegidos');
  b.enviados.forEach((x, i) => { assert.deepStrictEqual(Object.keys(x).sort(), ['is_correct', 'item_id', 'kind', 'topic']); assert.strictEqual(x.is_correct, plan[i]); assert.strictEqual(x.kind, ix[x.item_id].kind); });
  const textos = u.dichos.map(d => d.texto).join('\n');
  assert(/Error 1 de 5/.test(textos) && /Error 5 de 5/.test(textos));
  esperados.forEach(id => { const it = ix[id].item, ex = ix[id].kind === 'vocab' ? it.quiz.explain : it.explain; if (ex) assert(textos.indexOf(ex) >= 0, 'explicación del ítem ' + id); });
  assert(/Casi\. La respuesta correcta es/.test(textos) && /¡Bien!/.test(textos));
  assert(/Repasaste 5 errores y acertaste 3/.test(textos) && /Ya guardé tus respuestas/.test(textos));
  assert(u.ops[u.ops.length - 1].some(o => o.href === 'errores.html?modo=rapido'), 'enlace al repaso del Plan');
  assert(!/—/.test(textos), 'sin rayas largas');
});
t('si no se puede guardar, lo dice con honestidad', async () => {
  const u = uiFalsa(), b = backend([fila(pick('choice')[3], 2, 1)], { guardar: false });
  const fin = R.correr(u.ui, { plan: 'miembro', backend: b, bancos: BANCOS, rnd });
  await new Promise(r => setTimeout(r, 5));
  u.ops[u.ops.length - 1][0].fn();
  const rs = await fin;
  assert.strictEqual(rs.guardado, false); assert(/no pude guardar/.test(u.dichos[u.dichos.length - 1].texto));
});
t('«Terminar el repaso» a mitad: guarda solo lo respondido', async () => {
  const u = uiFalsa(), b = backend([fila(pick('choice')[4], 3, 1), fila(pick('choice')[5], 2, 1)]);
  const fin = R.correr(u.ui, { plan: 'miembro', backend: b, bancos: BANCOS, rnd });
  await new Promise(r => setTimeout(r, 5));
  u.ops[u.ops.length - 1][0].fn(); await new Promise(r => setTimeout(r, 1));
  u.ops[u.ops.length - 1].filter(o => o.label === 'Terminar el repaso')[0].fn();
  const rs = await fin;
  assert.strictEqual(rs.total, 1); assert.strictEqual(b.enviados.length, 1);
});
t('opciones en orden aleatorio (la correcta no queda siempre en el mismo lugar)', () => {
  const lugares = {};
  pick('choice').slice(0, 40).forEach(id => { const p = R._int.pregunta({ id, f: ix[id] }, rnd); lugares[p.ops.findIndex(o => o.ok)] = 1; });
  assert(Object.keys(lugares).length >= 2, JSON.stringify(lugares));
});
t('todos los ejercicios de gramática y vocabulario del sitio se pueden mostrar (una sola opción correcta)', () => {
  const malos = ids.filter(id => R._int.enChat(ix[id])).filter(id => { const p = R._int.pregunta({ id, f: ix[id] }, rnd); return p.ops.filter(o => o.ok).length < 1 || (!p.error && p.ops.filter(o => o.ok).length !== 1); });
  assert(!malos.length, malos.slice(0, 5).join(', '));
});

(async () => {
  for (const [n, fn] of pruebas) { try { await fn(); ok++; console.log('  ok   ' + n); } catch (e) { fail++; console.log('  FAIL ' + n + '\n       ' + (e.stack || e.message).split('\n').slice(0, 3).join('\n       ')); } }
  console.log('\n' + ok + ' ok, ' + fail + ' fallos');
  process.exit(fail ? 1 : 0);
})();
