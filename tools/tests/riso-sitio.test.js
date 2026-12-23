#!/usr/bin/env node
/* Riso AI «sabe todo el sitio» (riso/riso-sitio.js + riso/riso-sitio-indice.js), sin IA.
   - El índice está al día con las clases y el glosario, y mide un peso razonable.
   - Cada respuesta del índice: 2 a 5 frases copiadas del sitio, 1 o 2 ejemplos del sitio, enlace «Lee más: <título>» a una
     página que existe, sin rayas largas.
   - Batería a ciegas (riso-sitio-bateria.js, preguntas que HOY irían a la IA): cuántas responde bien, cuántas deja pasar,
     y CERO equivocadas. Control de precisión (riso-sitio-control.js, 439 preguntas): cero equivocadas.
   Uso (desde la carpeta inglesconLeo): node tools/tests/riso-sitio.test.js */
const fs = require('fs'), path = require('path'), assert = require('assert'), { spawnSync } = require('child_process');
const root = path.join(__dirname, '..', '..');
global.window = global;
require(path.join(root, 'riso', 'riso-saber.js'));
require(path.join(root, 'riso', 'riso-sitio-indice.js'));
const RS = require(path.join(root, 'riso', 'riso-sitio.js'));
let ok = 0, fail = 0;
function t(nombre, fn) { try { fn(); ok++; console.log('  ok   ' + nombre); } catch (e) { fail++; console.log('  FAIL ' + nombre + '\n       ' + e.message); } }

t('el índice está al día con las clases y el glosario', () => {
  const r = spawnSync(process.execPath, [path.join(root, 'tools', 'tutor', 'generar_indice_sitio.js'), '--comprobar'], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, (r.stderr || r.stdout).trim());
  console.log('       ' + r.stdout.trim());
});
t('peso del índice razonable (se descarga solo cuando hace falta)', () => {
  const kb = fs.statSync(path.join(root, 'riso', 'riso-sitio-indice.js')).size / 1024, kbm = fs.statSync(path.join(root, 'riso', 'riso-sitio.js')).size / 1024;
  console.log('       índice ' + kb.toFixed(0) + ' KB, buscador ' + kbm.toFixed(1) + ' KB');
  assert(kb < 700, 'el índice pesa ' + kb.toFixed(0) + ' KB');
});
const frases = s => String(s).split(/(?<=[.!?])\s+(?=[¿¡A-ZÁÉÍÓÚÑ«"(])/).filter(Boolean);
t('cada respuesta del índice: 2 a 5 frases, 1 o 2 ejemplos, enlace a una página que existe, sin rayas largas', () => {
  const malos = [];
  global.RISO_SITIO.d.forEach(r => {
    if (r[0] === 'sombra') { assert.strictEqual(r[4], '', 'una sección solo para buscar no tiene respuesta'); return; }
    const n = frases(r[4]).length, archivo = r[1].split('#')[0];
    const existe = fs.existsSync(path.join(root, archivo.endsWith('/') ? archivo + 'index.html' : archivo));
    if (n < 2 || n > 6 || !r[5].length || r[5].length > 2 || !existe || /—/.test(r[4] + JSON.stringify(r[5])) || r[4].length > 600) malos.push(r[1] + ' (' + n + ' frases, ' + r[5].length + ' ejemplos, existe: ' + existe + ')');
  });
  assert(!malos.length, malos.slice(0, 8).join('; '));
});
const B = require('./riso-sitio-bateria.js'), CTRL = require('./riso-sitio-control.js');
function medir(lista) {
  const m = { total: lista.length, bien: 0, pasaBien: 0, derivadas: 0, mal: [] };
  lista.forEach(([q, re]) => {
    const r = RS.buscar(q);
    if (!re) { if (r) m.mal.push(q + ' -> ' + r.ref + ' (no está en el sitio)'); else m.pasaBien++; return; }
    if (!r) { m.derivadas++; return; }
    if (re.test(r.ref)) m.bien++; else m.mal.push(q + ' -> ' + r.ref);
  });
  return m;
}
t('batería a ciegas (80+ preguntas que hoy irían a la IA): cero equivocadas', () => {
  assert(B.length >= 80, 'la batería tiene ' + B.length);
  const m = medir(B), con = B.filter(x => x[1]).length;
  console.log('       ' + m.total + ' preguntas: ' + m.bien + ' respondidas bien (de ' + con + ' que el sitio sí explica), ' + m.pasaBien + ' dejadas pasar correctamente (no están en el sitio), ' + m.derivadas + ' derivadas a la IA aunque el sitio las explica, ' + m.mal.length + ' equivocadas');
  assert.strictEqual(m.mal.length, 0, m.mal.join('; '));
  assert(m.bien >= 45, 'solo ' + m.bien + ' respondidas bien');
});
t('control de precisión (439 preguntas): cero equivocadas', () => {
  const m = medir(CTRL);
  console.log('       ' + m.total + ' preguntas: ' + m.bien + ' bien, ' + m.pasaBien + ' dejadas pasar bien, ' + m.derivadas + ' derivadas, ' + m.mal.length + ' equivocadas');
  assert.strictEqual(m.mal.length, 0, m.mal.join('; '));
});
t('forma de la respuesta: «Lee más: <título>», ejemplos del sitio y fuente', () => {
  const r = RS.buscar('would rather que es');
  assert(r && r.ref === 'glosario/would-rather/', JSON.stringify(r));
  assert(/^Lee más: /.test(r.refTexto) && r.ej.length >= 1 && r.tipo === 'sitio' && r.fuente === 'glo');
  const c = RS.buscar('como dejo propina en ingles');
  assert(c && /^articulo-ingles-restaurante\.html/.test(c.ref) && /^En la clase del Profe Leo: /.test(c.texto), JSON.stringify(c));
});
t('«la letra e» es una letra, no una palabra vacía: no se confunde con las letras mudas (23 dic 2026)', () => {
  ['como se pronuncia la letra e en ingles', 'como suena la letra i en ingles', 'como se dice la letra a'].forEach(q => assert.strictEqual(RS.buscar(q), null, q));
  const r = global.RisoSaber.recurso('como se pronuncia la letra e en ingles', 'visitante');
  assert(r && r.links[0].href === 'articulo-abecedario-ingles.html', JSON.stringify(r));
  assert.strictEqual(global.RisoSaber.recurso('por que la letra e no suena en name', 'visitante'), null);
});
t('todo enlace que Riso puede dar existe en el repositorio', () => {
  const C = require('./riso-conecta64.js'), e = C.comprobarEnlaces(); assert(!e.malos.length, e.malos.join('; '));
  global.RisoSaber.RECURSOS.forEach(r => r[3].concat(r[4] || []).forEach(l => assert(C.existe(l.href), l.href)));
  const M = /^(toefl|ielts|toeic|cambridge|lectura|mixto|palabras|errores|progreso)\.html/; global.RisoSaber.RECURSOS.forEach(r => r[3].forEach(l => assert(!M.test(l.href), 'página de miembros para todos: ' + l.href)));
});
t('no contesta: otros idiomas, el español, pedidos de crear algo, opiniones, traducciones que el sitio no tiene', () => {
  ['que es el gerundio en aleman', 'que es un gerundio en español', 'escribeme un cuento en ingles', 'el ingles britanico o americano cual es mejor',
   'como se dice hipoteca', 'como se dice ornitorrinco', 'receta de pan sin horno', '', 'x'.repeat(200), 'que opinas de los phrasal verbs'].forEach(q => assert.strictEqual(RS.buscar(q), null, q));
});
t('entiende faltas y español informal', () => {
  ['diferensia entre look see y watch', 'q significa run out of', 'q significa throuhgout', 'como se usa eventualy', 'pa q sirve instead of'].forEach(q => { const r = RS.buscar(q); assert(r, q); });
});
t('sin índice cargado: null, sin errores', () => {
  assert.strictEqual(RS.buscar('would rather que es', { d: [] }), null);
  assert.deepStrictEqual(RS.buscar('would rather que es', null), RS.buscar('would rather que es'));   // usa RISO_SITIO global
});
console.log('\n' + ok + ' ok, ' + fail + ' fallos');
process.exit(fail ? 1 : 0);
