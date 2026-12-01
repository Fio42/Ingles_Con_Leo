#!/usr/bin/env node
/* Experimento de títulos del glosario: las 20 fichas del JSON tienen su título y descripción publicados, la lista coincide con
   app.js, y quien llega desde una ficha queda atribuido (exp/control) en los eventos del embudo, sin datos personales.
   Corre: node tools/tests/glosario-ctr.test.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), cp = require('child_process');
const root = path.join(__dirname, '..', '..');
let ok = 0; const test = (n, f) => { try{ f(); ok++; console.log('  ok  ' + n); }catch(e){ console.error('FALLA ' + n + '\n  ' + e.message); process.exitCode = 1; } };
const SEO = JSON.parse(fs.readFileSync(path.join(root, 'tools/glosario/seo-ctr.json'), 'utf8'));
const slugs = Object.keys(SEO).filter(k => !k.startsWith('_'));
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
test('20 fichas y la misma lista en app.js', () => {
  assert.strictEqual(slugs.length, 20);
  const lista = JSON.parse(app.match(/var LEO_GLOSARIO_EXP = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
  assert.deepStrictEqual(lista.slice().sort(), slugs.slice().sort());
});
test('títulos y descripciones publicados (aplicar no cambia nada más)', () => {
  const out = cp.execFileSync('node', [path.join(root, 'tools/glosario/aplicar_seo_ctr.js'), '--comprobar']).toString();
  assert(/ok: 0 fichas/.test(out), out);
});
test('las fichas de control no cambiaron', () => {
  const ctrl = fs.readFileSync(path.join(root, 'glosario/though/index.html'), 'utf8');
  assert(/<title>Though: significado y cómo usarlo - Inglés con Leo<\/title>/.test(ctrl));
});
function correr(referrer, path_, store, nav){
  const a = app.indexOf('var LEO_EV_CON_ORIGEN_VIDEO'), b = app.indexOf('\n}\n', app.indexOf('function trackLeoEvent', a)) + 2;
  const sent = [], ctx = { JSON, Date, Object, String, navigator: nav || {}, document: { referrer }, location: { pathname: path_ },
    localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = v; } }, gtag: (t, n, p) => sent.push([n, JSON.stringify(p)]) };
  vm.runInNewContext(app.slice(a, b), ctx); return { ctx, sent, store };
}
test('desde una ficha del experimento: glosario_grupo exp; desde otra: control; primer toque se conserva', () => {
  const r = correr('https://inglesconleo.com/glosario/isnt/', '/practica.html', {});
  r.ctx.trackLeoEvent('first_practice_started', { tier: 'guest' }); r.ctx.trackLeoEvent('membresia_vista', {});
  assert.strictEqual(r.sent[0][1], JSON.stringify({ tier: 'guest', glosario_origen: 'isnt', glosario_grupo: 'exp' }));
  assert.strictEqual(r.sent[1][1], '{}');
  const c = correr('https://inglesconleo.com/glosario/though/', '/index.html', {}); c.ctx.trackLeoEvent('free_signup_completed', {});
  assert(/"glosario_grupo":"control"/.test(c.sent[0][1]));
  const d = correr('https://inglesconleo.com/glosario/thought/', '/practica.html', c.store); d.ctx.trackLeoEvent('free_signup_completed', {});
  assert(/"glosario_origen":"though"/.test(d.sent[0][1]), 'primer toque');
});
test('sin referrer del glosario, entre fichas, o con No rastrear: no se guarda nada', () => {
  assert(!correr('https://www.google.com/', '/practica.html', {}).store.icl_origen_glosario);
  assert(!correr('https://inglesconleo.com/glosario/isnt/', '/glosario/ive/', {}).store.icl_origen_glosario);
  assert(!correr('https://inglesconleo.com/glosario/isnt/', '/practica.html', {}, { globalPrivacyControl: true }).store.icl_origen_glosario);
});
console.log(ok + ' pruebas ok');
