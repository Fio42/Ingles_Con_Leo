#!/usr/bin/env node
/* Enlaces de videos (/v/<slug>/): el CSV es válido, cada página redirige al destino correcto con utm, guarda el primer
   origen (30 días) sin pisarlo, y los eventos del embudo llevan video_origen y video_red. Corre: node tools/tests/videos-enlaces.test.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), cp = require('child_process');
const root = path.join(__dirname, '..', '..');
let ok = 0; const test = (n, f) => { try{ f(); ok++; console.log('  ok  ' + n); }catch(e){ console.error('FALLA ' + n + '\n  ' + e.message); process.exitCode = 1; } };

test('el CSV pasa la comprobación (temas con 3+ ejercicios gratis, páginas existentes)', () => {
  cp.execFileSync('node', [path.join(root, 'tools/videos/generar_enlaces.js'), '--comprobar'], { stdio: 'pipe' });
});
const slugs = fs.readdirSync(path.join(root, 'v')).filter(d => fs.statSync(path.join(root, 'v', d)).isDirectory());
function correr(slug, search, stored, nav){
  const html = fs.readFileSync(path.join(root, 'v', slug, 'index.html'), 'utf8');
  const js = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const store = Object.assign({}, stored || {}); let fue = null;
  const ctx = { URLSearchParams, JSON, Date, navigator: Object.assign({}, nav || {}), window: {}, location: { search, replace: u => { fue = u; } },
    localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = v; } } };
  vm.runInNewContext(js, ctx); return { fue, store, html };
}
test('cada enlace redirige a su destino con utm y es noindex', () => {
  assert(slugs.length >= 1);
  slugs.forEach(s => { const r = correr(s, '?r=tt');
    assert(/noindex/.test(r.html), s);
    assert(/^\/(practica|academia)\.html\?/.test(r.fue), s + ' ' + r.fue);
    assert(r.fue.endsWith('utm_source=tiktok&utm_medium=social&utm_campaign=' + s), r.fue); });
});
test('sin ?r la red es «video»; el origen se guarda la primera vez y no se pisa', () => {
  const a = correr('do-does', '');
  assert(/utm_source=video/.test(a.fue));
  const o = JSON.parse(a.store.icl_origen_video); assert.strictEqual(o.s, 'do-does'); assert.strictEqual(o.r, 'video');
  const b = correr('in-on-at', '?r=fb', a.store);
  assert.strictEqual(JSON.parse(b.store.icl_origen_video).s, 'do-does', 'primer toque se conserva');
  const viejo = { icl_origen_video: JSON.stringify({ s: 'a-an', r: 'tiktok', t: Date.now() - 31 * 864e5 }) };
  assert.strictEqual(JSON.parse(correr('in-on-at', '?r=fb', viejo).store.icl_origen_video).s, 'in-on-at', 'a los 30 días se renueva');
});
test('con «No rastrear» o Global Privacy Control no se guarda el origen, pero el enlace funciona igual', () => {
  const a = correr('do-does', '?r=tt', {}, { globalPrivacyControl: true }); assert(!a.store.icl_origen_video); assert(/utm_campaign=do-does$/.test(a.fue));
  const b = correr('do-does', '?r=tt', {}, { doNotTrack: '1' }); assert(!b.store.icl_origen_video);
});
test('la página de biografía enlaza todos los videos', () => {
  const h = fs.readFileSync(path.join(root, 'v', 'index.html'), 'utf8');
  // Las direcciones cortas extra (alias, columna biografia=no en tools/videos/enlaces.csv) no se repiten en la lista; deben ser pocas y
  // llevar al mismo destino que otro video que sí está en la lista.
  const csv = fs.readFileSync(path.join(root, 'tools', 'videos', 'enlaces.csv'), 'utf8').trim().split('\n').slice(1);
  const alias = new Set(csv.map(l => l.split(',')).filter(c => (c[c.length - 1] || '').trim() === 'no').map(c => c[0]));
  assert(alias.size <= 3, 'alias: ' + [...alias].join(','));
  slugs.filter(s => !alias.has(s)).forEach(s => assert(h.includes('href="/v/' + s + '/"'), s));
  alias.forEach(s => assert(!h.includes('href="/v/' + s + '/"'), 'el alias no se repite: ' + s));
  assert(/noindex/.test(h));
  assert(h.indexOf('class="cta" href="/practica.html?empezar=1"') !== -1 && h.indexOf('class="cta"') < h.indexOf('class="v"'), 'practicar ya, antes de los videos');
});
test('los eventos del embudo llevan el origen del video; los demás no', () => {
  const src = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  const a = src.indexOf('var LEO_EV_CON_ORIGEN_VIDEO'), b = src.indexOf('\n}\n', src.indexOf('function trackLeoEvent', a)) + 2;
  const sent = [], store = { icl_origen_video: JSON.stringify({ s: 'do-does', r: 'tiktok', t: Date.now() }) };
  const ctx = { JSON, Date, Object, String, navigator: {}, localStorage: { getItem: k => store[k] || null }, gtag: (t, n, p) => sent.push([n, p]) };
  vm.runInNewContext(src.slice(a, b), ctx);
  ctx.trackLeoEvent('free_signup_completed', { curso: 'to-be' }); ctx.trackLeoEvent('membresia_vista', {});
  assert.strictEqual(JSON.stringify(sent[0][1]), JSON.stringify({ curso: 'to-be', video_origen: 'do-does', video_red: 'tiktok' }));
  assert.strictEqual(JSON.stringify(sent[1][1]), '{}');
  ctx.navigator.globalPrivacyControl = true; ctx.trackLeoEvent('free_signup_completed', {}); assert.strictEqual(JSON.stringify(sent[2][1]), '{}', 'GPC: sin origen');
});
console.log(ok + ' pruebas ok');
