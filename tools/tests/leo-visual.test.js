/* Piloto de aprendizaje visual (leo-visual.js) e iconos protagonistas (v2/v6-iconos.js):
   - apagado por defecto: sin ?visual=1 no dibuja nada (el público no ve cambios);
   - regla anti-pistas: nunca en «pregunta» ni en «evaluacion»;
   - un mismo dibujo sirve para varias frases y cursos (conceptos);
   - iconos: mientras no hay imagen definitiva, iconoLeo devuelve exactamente el icono de siempre. */
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..', '..');
let passed = 0, failed = 0;
function test(n, f){ try{ f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.log('  FAIL ' + n + '\n       ' + e.message); } }
function load(search){
  const store = {};
  const ctx = { location: { search: search || '' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    document: { getElementById: () => null, createElement: () => ({ set textContent(v){}, set innerHTML(v){ this.firstChild = { html: v }; } }), head: { appendChild(){} } } };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'leo-visual.js'), 'utf8'), ctx);
  return ctx.LeoVisual;
}
console.log('Aprendizaje visual e iconos protagonistas');
test('apagado por defecto: no dibuja nada', () => {
  const V = load('');
  assert.strictEqual(V.activo(), false);
  assert.strictEqual(V.html('tired', 'explicacion'), '');
});
test('con ?visual=1 se ve el hueco del dibujo pendiente, solo donde se permite', () => {
  const V = load('?visual=1');
  assert.ok(V.html('tired', 'explicacion').indexOf('lv-fig--pend') !== -1);
  assert.ok(V.html('tired', 'despues').length > 0);
  assert.strictEqual(V.html('tired', 'pregunta'), '', 'nunca junto a una pregunta sin responder');
  assert.strictEqual(V.html('tired', 'evaluacion'), '', 'nunca en evaluaciones');
});
test('asociaciones explícitas: un dibujo por concepto, sin adivinar por coincidencia de palabras', () => {
  const V = load('');
  assert.strictEqual(V.frase('She is tired today.'), 'tired');
  assert.strictEqual(V.palabra('Tired'), 'tired', 'el mismo dibujo sirve en TO BE y en vocabulario');
  assert.strictEqual(V.frase("My brother isn't at home."), null, 'negación: sin dibujo');
  assert.strictEqual(V.frase('She is not tired today.'), null, 'negación: sin dibujo');
  assert.strictEqual(V.frase('They are doctors.'), null, 'plural de profesión: sin dibujo de una sola persona');
  assert.strictEqual(V.frase('Is there a bank next to the hotel?'), null, 'preposición fuera de la escena de la pelota: sin dibujo');
  assert.strictEqual(V.frase('The keys are on the table.'), null, 'solo frases revisadas o img fijada');
  assert.strictEqual(V.palabra('Shoe'), null, 'singular: no usa el par de zapatos');
  assert.strictEqual(V.palabra('Phone number'), null);
  Object.keys(V.assets).forEach(id => assert.ok(/^img\/aprende\/[a-z]+\/[a-z-]+\.webp$/.test(V.archivo(id)), id));
});
test('apagado para el público: PUBLICO = false en el archivo', () => {
  assert.ok(/var PUBLICO = false;/.test(fs.readFileSync(path.join(root, 'leo-visual.js'), 'utf8')));
});
test('iconos: 18 en el registro y, sin imágenes listas, el mismo icono de siempre', () => {
  const ctx = { document: { addEventListener(){} } }; ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'v2/v3-art.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'v2/v4-icons.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'v2/v6-iconos.js'), 'utf8'), ctx);
  const A = ctx.K_ART;
  assert.strictEqual(A.ICONOS_LEO.length, 18);
  assert.strictEqual(new Set(A.ICONOS_LEO.map(r => r.k)).size, 18, 'claves únicas');
  A.ICONOS_LEO.forEach(r => { assert.strictEqual(r.listo, false, r.k + ' aún sin imagen'); assert.ok(A.iconoLeo(r.k, 'lg').indexOf('<svg') === 0, r.k + ': respaldo SVG'); });
  assert.strictEqual(A.iconoLeo('gramatica'), A.HERO.gramatica);
});
console.log(passed + ' ok, ' + failed + ' fallan'); if(failed) process.exit(1);
