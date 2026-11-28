#!/usr/bin/env node
// Genera supabase/functions/leo-ai/riso-ejercicios.json: índice SERVIDOR de los ejercicios de práctica para el modo
// "sobre el ejercicio" de Riso. El navegador solo manda el id del ejercicio y la respuesta del alumno; todo lo demás
// (enunciado, opciones, respuesta correcta, explicación de Profe Leo, ejemplos ya mostrados, tema, nivel, lectura o
// transcripción) sale de aquí, no del navegador.
//
// No hay otra lógica que mantener: cada entrada sale de buildLeoAiPayload (app.js), la MISMA función que arma lo que
// recibe la explicación de Leo AI, ejecutada sobre app.js, data.js y temas.js reales (como en las pruebas). Así Riso y
// Leo AI ven exactamente lo mismo que el alumno acaba de ver en la corrección de Profe Leo.
// Bancos: gramática, vocabulario, listening, lectura y Writing (los mismos de la práctica de miembros, el Plan, Mixto,
// Mis errores y el Reto diario). Las evaluaciones de la Academia NO están en el índice.
// También copia el motor del tutor junto a la función (riso-motor.js) para repetir el filtro en el servidor.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..', '..');

// ---------- app.js real en un navegador simulado (mismo arnés que tools/tests/personalization.test.js) ----------
const store = {}, noop = () => {};
const el = () => { let html = ''; return { style: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, appendChild: noop, addEventListener: noop,
  set innerHTML(v) { html = String(v); }, get innerHTML() { return html; }, get textContent() { return html.replace(/<[^>]*>/g, ''); } }; };
const ctx = {
  console, Math, Date, JSON, Map, Set, Array, Object, String, Number, Promise, setTimeout, clearTimeout, URLSearchParams,
  localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
  document: { addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, readyState: 'complete', body: el(), documentElement: el(), createElement: el },
  location: { hash: '', search: '', pathname: '/' }, navigator: { userAgent: 'node' }, addEventListener: noop,
  MutationObserver: function () { return { observe: noop }; }, IntersectionObserver: function () { return { observe: noop }; },
  matchMedia: () => ({ matches: false, addEventListener: noop })
};
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['data.js', 'temas.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'app.js'), 'utf8') +
  ';this.__x = { buildLeoAiPayload, GRAMMAR_BANK, VOCAB_BANK, LISTENING_BANK, READING_BANK, WRITING_BANK };', ctx);
const X = ctx.__x;
// Cada payload que arma el generador deja su huella para el ejercicio (la registra agregar()).
const _build = X.buildLeoAiPayload;
X.buildLeoAiPayload = (c) => { const p = _build(c); if (p && c && c.item && c.item.id) huellas[c.item.id] = huella(p); return p; };

const out = {}, malos = [], textos = {};
const recorta = (s, n) => String(s || '').slice(0, n);
// Lecturas y transcripciones largas se guardan una vez (varias preguntas comparten el mismo texto).
function texto(t) {
  const s = recorta(t, 1500); if (!s) return undefined;
  let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  const k = 'tx' + (h >>> 0).toString(36);
  textos[k] = s; return k;
}
// Datos de buildLeoAiPayload que el servidor necesita. La respuesta del alumno y si acertó NO se guardan: los calcula el
// servidor con la respuesta que llega (y que el alumno registró al responder).
function comun(p, nivel) {
  const e = { n: nivel, t: p.topic || '', ty: p.exerciseType || '', e: p.question, x: p.baseExplanation || '' };
  if (Array.isArray(p.shownExamples) && p.shownExamples.length) e.ej = p.shownExamples.slice(0, 3);
  if (p.context) e.tx = texto(p.context);
  return e;
}
// Huella de lo que Leo AI recibe sobre el ejercicio (sin la respuesta del alumno). Misma función que huellaEjercicio en
// supabase/functions/leo-ai/riso-chat.mjs (la prueba riso-explicar-verificado.test.mjs comprueba que coinciden).
const FUERA_DE_HUELLA = new Set(['mode', 'level', 'isCorrect', 'studentAnswer', 'request_id', 'history', 'pageOk', 'riso', 'provider']);
function huella(b) {
  const o = {};
  for (const k of Object.keys(b || {}).sort()) {
    if (FUERA_DE_HUELLA.has(k)) continue;
    let v = b[k]; if (k === 'options' && Array.isArray(v)) v = v.map(String).slice().sort();
    o[k] = v;
  }
  const s = JSON.stringify(o); let h = 2166136261, h2 = 5381;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h ^= c; h = Math.imul(h, 16777619) >>> 0; h2 = (Math.imul(h2, 33) + c) >>> 0; }
  return h.toString(36) + h2.toString(36);
}
const huellas = {};
function agregar(id, entrada) {
  if (out[id]) { malos.push('id repetido: ' + id); return; }
  if (huellas[id]) entrada.h = huellas[id];
  out[id] = entrada;
}

for (const lv in X.GRAMMAR_BANK) for (const v of X.GRAMMAR_BANK[lv]) for (const t of v) for (const it of t.items) {
  if (it.type === 'error') {
    // Mismo ejercicio y misma regla que la práctica real (app.js, renderGrammarItemInto, tipo 'error'): el alumno TOCA la
    // palabra incorrecta de la frase; acierta si el índice tocado cae dentro de wrongWord, comparando palabras sin
    // signos de puntuación. La respuesta del alumno viaja como el índice de la palabra tocada ("0", "1", ...).
    const tok = it.wrong.split(' '), limpio = tok.map(w => w.replace(/[.,?!]/g, ''));
    const ww = it.wrongWord ? it.wrongWord.split(' ') : [];
    let ini = -1;
    for (let i = 0; ww.length && i <= limpio.length - ww.length; i++) if (limpio.slice(i, i + ww.length).join(' ') === it.wrongWord) { ini = i; break; }
    if (ini < 0) { malos.push('error sin palabra marcable: ' + it.id); continue; }
    const p = X.buildLeoAiPayload({ kind: 'grammar', item: it, isCorrect: false, userAnswer: tok[ini] });
    if (!p) { malos.push('sin payload: ' + it.id); continue; }
    agregar(it.id, Object.assign(comun(p, lv), { t: t.topic, k: 'error', e: it.wrong, p: tok, s: [ini, ini + ww.length - 1], c: it.wrongWord, f: it.right }));
    continue;
  }
  if (it.type !== 'choice' && it.type !== 'fill') continue;
  const p = X.buildLeoAiPayload({ kind: 'grammar', item: it, isCorrect: false, userAnswer: it.type === 'choice' ? it.options[0] : (it.bank || [])[0] });
  if (!p) { malos.push('sin payload: ' + it.id); continue; }
  agregar(it.id, Object.assign(comun(p, lv), { t: t.topic, o: p.options, c: p.correctAnswer }));
}
for (const lv in X.VOCAB_BANK) for (const v of X.VOCAB_BANK[lv]) for (const it of v) {
  const q = it.quiz || {}; if (!Array.isArray(q.options)) continue;
  const p = X.buildLeoAiPayload({ kind: 'vocab', item: it, isCorrect: false, userAnswer: q.options[0] });
  if (!p) { malos.push('sin payload: ' + it.id); continue; }
  agregar(it.id, Object.assign(comun(p, lv), { k: 'v', o: p.options, c: p.correctAnswer, w: it.word }));
}
for (const [banco, kind, k] of [[X.LISTENING_BANK, 'listening', 'l'], [X.READING_BANK, 'reading', 'r']]) {
  for (const lv in banco) for (const v of banco[lv]) for (const it of v) {
    if (!Array.isArray(it.options)) continue;
    const p = X.buildLeoAiPayload({ kind, item: it, isCorrect: false, userAnswer: it.options[0] });
    if (!p) { malos.push('sin payload: ' + it.id); continue; }
    agregar(it.id, Object.assign(comun(p, lv), { k, o: p.options, c: p.correctAnswer }));
  }
}
for (const lv in X.WRITING_BANK) for (const v of X.WRITING_BANK[lv]) for (const it of v) {
  // Writing: la frase es libre (no hay opciones). La corrección de Profe Leo muestra la pista, el ejemplo y la lista de
  // comprobación; Riso recibe lo mismo, y la frase del alumno llega del navegador (es suya; el servidor solo comprueba que
  // la registró al revisarla).
  const p = X.buildLeoAiPayload({ kind: 'writing', item: it, userAnswer: 'frase del alumno', isOk: false });
  if (!p) { malos.push('sin payload: ' + it.id); continue; }
  const ej = it.example ? [String(it.example.en || '') + (it.example.es ? ' | ' + it.example.es : '')] : undefined;
  agregar(it.id, { n: lv, k: 'w', t: p.topic || '', ty: 'Escribir una frase', e: p.question, g: p.target || '', x: recorta(it.hint, 300), ej,
    ck: Array.isArray(it.checklist) ? it.checklist.slice(0, 4).map(c => recorta(c, 120)) : undefined });
}

const dir = path.join(root, 'supabase/functions/leo-ai');
const json = Object.assign({}, out, { _textos: textos });
const nuevo = JSON.stringify(json), motor = fs.readFileSync(path.join(root, 'riso/tutor/riso-tutor.js'));
// --comprobar: no escribe nada. Falla (código 1) si el índice publicado o la copia del motor no coinciden con lo que
// generarían data.js, temas.js y app.js actuales. Lo corre tools/tests/riso-indice-actualizado.test.js con la suite.
if (process.argv.includes('--comprobar')) {
  const leer = f => { try { return fs.readFileSync(path.join(dir, f)); } catch (e) { return null; } };
  const actual = leer('riso-ejercicios.json'), motorActual = leer('riso-motor.js');
  const fallos = [];
  if (!actual || actual.toString('utf8') !== nuevo) {
    let detalle = '';
    try { const a = JSON.parse(actual.toString('utf8')); const ids = new Set([...Object.keys(a), ...Object.keys(json)]);
      const dif = [...ids].filter(k => JSON.stringify(a[k]) !== JSON.stringify(json[k])); detalle = ' (' + dif.length + ' entradas distintas, p. ej. ' + dif.slice(0, 5).join(', ') + ')'; } catch (e) {}
    fallos.push('riso-ejercicios.json está desactualizado' + detalle);
  }
  if (!motorActual || !motorActual.equals(motor)) fallos.push('riso-motor.js no es copia de riso/tutor/riso-tutor.js');
  if (malos.length) fallos.push(...malos);
  if (fallos.length) { console.error(fallos.join('\n') + '\nSolución: node tools/tutor/generar_indice_ejercicios.js (y publicar el índice junto con el cambio de contenido).'); process.exit(1); }
  console.log('índice al día:', Object.keys(out).length, 'ejercicios'); process.exit(0);
}
fs.writeFileSync(path.join(dir, 'riso-ejercicios.json'), nuevo);
fs.writeFileSync(path.join(dir, 'riso-motor.js'), motor);
if (malos.length) { console.error(malos.join('\n')); process.exitCode = 1; }
const porTipo = {}; Object.values(out).forEach(e => { const k = e.k === 'error' || !e.k ? 'gramatica' : e.k; porTipo[k] = (porTipo[k] || 0) + 1; });
console.log('ejercicios', Object.keys(out).length, JSON.stringify(porTipo), 'textos', Object.keys(textos).length, 'bytes', fs.statSync(path.join(dir, 'riso-ejercicios.json')).size);
