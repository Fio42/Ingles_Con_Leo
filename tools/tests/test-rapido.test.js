#!/usr/bin/env node
/* Test rápido de 5 preguntas: recomienda el curso correcto para cada alumno simulado, nunca pasa de 5 preguntas,
   sus cursos y prácticas existen (temas con 3+ ejercicios gratis), las frases no se repiten y nada lo vuelve obligatorio.
   Corre: node tools/tests/test-rapido.test.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const T = require(path.join(root, 'test-rapido.js'));
let ok = 0; const test = (n, f) => { try{ f(); ok++; console.log('  ok  ' + n); }catch(e){ console.error('FALLA ' + n + '\n  ' + e.message); process.exitCode = 1; } };

// app.js, data.js y temas.js reales (sin red), para contar ejercicios gratis y leer los cursos publicados.
const noop = () => {}, el = () => ({ style:{}, classList:{ add:noop, remove:noop, toggle:noop, contains:() => false }, setAttribute:noop, appendChild:noop, addEventListener:noop, querySelector:() => null, querySelectorAll:() => [] });
const store = {}; const ctx = { console, Math, Date, JSON, Map, Set, Array, Object, String, Number, Promise, setTimeout, clearTimeout, URLSearchParams,
  localStorage:{ getItem:k => k in store ? store[k] : null, setItem:(k, v) => { store[k] = String(v); }, removeItem:k => { delete store[k]; } }, sessionStorage:{ getItem:() => null, setItem:noop, removeItem:noop },
  document:{ addEventListener:noop, querySelector:() => null, querySelectorAll:() => [], getElementById:() => null, readyState:'complete', body:el(), documentElement:el(), createElement:el, head:el() },
  location:{ hash:'', search:'', pathname:'/' }, navigator:{ userAgent:'node' }, addEventListener:noop,
  MutationObserver:function(){ return { observe:noop }; }, IntersectionObserver:function(){ return { observe:noop }; }, matchMedia:() => ({ matches:false, addEventListener:noop }) };
ctx.window = ctx; vm.createContext(ctx);
['data.js', 'temas.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx));
vm.runInContext(fs.readFileSync(path.join(root, 'app.js'), 'utf8') + ';this.__v = { freeGrammarItemsOfTema, LEVELS, academiaCourseForTema, ACADEMIA_COURSE_BY_TEMA };', ctx);
const V = ctx.__v;
const ruta = (fs.readFileSync(path.join(root, 'academia-data.js'), 'utf8').match(/\{ id: '([a-z-]+)', title:/g) || []).map(s => s.match(/'([a-z-]+)'/)[1]);

test('los 12 cursos siguen el orden de la ruta de la academia y coinciden con sus preguntas', () => {
  assert.strictEqual(T.CURSOS.length, 12); assert.strictEqual(T.PREGUNTAS.length, 12);
  assert.deepStrictEqual(T.CURSOS.map(c => c.id), ruta.slice(0, 12));
});
test('gratis solo donde la academia lo dice (TO BE y Pasado simple)', () => {
  const gratisAc = Object.values(V.ACADEMIA_COURSE_BY_TEMA).filter(c => c.gratis).map(c => c.course).sort();
  assert.deepStrictEqual(T.CURSOS.filter(c => c.gratis).map(c => c.id).sort(), gratisAc);
});
test('cada práctica recomendada existe, es del mismo curso y tiene 3+ ejercicios gratis', () => {
  T.CURSOS.filter(c => c.tema).forEach(c => {
    const max = Math.max(...V.LEVELS.map(l => V.freeGrammarItemsOfTema(l, c.tema).length));
    assert(max >= 3, c.tema + ': ' + max);
    assert.strictEqual(V.academiaCourseForTema(c.tema).course, c.id, c.tema);
  });
});
test('frases únicas, opciones únicas y que no copian frases del banco de ejercicios', () => {
  const qs = T.PREGUNTAS.map(p => p.q); assert.strictEqual(new Set(qs).size, qs.length);
  const banco = fs.readFileSync(path.join(root, 'data.js'), 'utf8');
  T.PREGUNTAS.forEach(p => { assert.strictEqual(new Set(p.op).size, p.op.length, p.q); const [a, b] = p.q.split('___'); const completa = (a + p.op[0] + b).trim(); assert(!banco.includes(completa), 'ya está en data.js: ' + completa); });
});
function simular(sabeHasta, nose){
  const st = T.nuevo(); let n = 0, i;
  while((i = T.siguiente(st)) !== null){ n++; T.responder(st, i, !nose && i < sabeHasta); assert(n <= 5, 'más de 5 preguntas'); }
  return { r: T.recomendar(st), n };
}
test('para cada alumno simulado recomienda el primer curso que no domina, en 5 preguntas o menos', () => {
  for(let k = 0; k <= 12; k++){
    const { r, n } = simular(k);
    assert(n >= 4 && n <= 5, 'k=' + k + ' n=' + n);
    if(k < 12) assert.strictEqual(r.indice, k, 'sabe hasta ' + k + ' → ' + r.indice);
    else { assert.strictEqual(r.indice, 11); assert(r.dominaRuta); }
  }
});
test('«No lo sé» en todo recomienda empezar por el primer curso', () => { assert.strictEqual(simular(0, true).r.curso.id, 'pronombres'); });
test('la página nunca obliga: practicar, elegir curso y test completo están antes de empezar y durante el test', () => {
  const h = fs.readFileSync(path.join(root, 'test-rapido.html'), 'utf8'), js = fs.readFileSync(path.join(root, 'test-rapido.js'), 'utf8');
  ['practica.html?empezar=1', 'academia.html', 'test-de-nivel-de-ingles.html'].forEach(u => assert(h.includes('href="' + u + '"'), u));
  assert(js.includes('Saltar el test y practicar ya')); assert(/noindex/.test(h));
  assert(js.includes('mezclar(p.op)'), 'opciones en orden aleatorio');
});
console.log(ok + ' pruebas ok');
