#!/usr/bin/env node
/* ORIGEN DE LAS CUENTAS (4 dic 2026): origen.js guarda el primer contacto (canal, campaña, página de entrada) sin datos
   personales, y backend.js lo envía una sola vez al crear la cuenta (registrar_origen).
   Correr: node tools/tests/origen.test.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const codigo = fs.readFileSync(path.join(root, 'origen.js'), 'utf8');
let pass = 0; const fails = [];
const test = (n, f) => { try { f(); pass++; console.log('  ok  ' + n); } catch (e) { fails.push(n); console.log('  FAIL ' + n + '\n       ' + e.message); } };

function correr(url, referrer, store, extra) {
  const u = new URL(url);
  store = store || {};
  const ctx = { URL, URLSearchParams, JSON, Date, String, console,
    location: { search: u.search, pathname: u.pathname, href: url },
    document: { referrer: referrer || '' },
    navigator: Object.assign({}, (extra && extra.navigator) || {}),
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } };
  ctx.window = ctx;
  vm.runInNewContext(codigo, ctx);
  return { store, o: store.icl_origen ? JSON.parse(store.icl_origen) : null };
}

test('desde Google: canal google, página de entrada sin parámetros', () => {
  const { o } = correr('https://inglesconleo.com/glosario/thought/?gclid=abc&x=1', 'https://www.google.com.mx/');
  assert.strictEqual(o.s, 'google'); assert.strictEqual(o.p, '/glosario/thought/'); assert.strictEqual(o.m, ''); assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(o.d));
});
test('enlace de video /v/: utm_source, medium y campaign', () => {
  const { o } = correr('https://inglesconleo.com/practica.html?skill=grammar&tema=do-does&utm_source=tiktok&utm_medium=social&utm_campaign=do-does', 'https://inglesconleo.com/v/do-does/');
  assert.deepStrictEqual([o.s, o.m, o.c, o.p], ['tiktok', 'social', 'do-does', '/practica.html']);
});
test('sin referente: directo · app de Play: app · IA: nombre del asistente · otro sitio: ref.dominio', () => {
  assert.strictEqual(correr('https://inglesconleo.com/', '').o.s, 'directo');
  assert.strictEqual(correr('https://inglesconleo.com/', 'android-app://com.inglesconleo.app/').o.s, 'app');
  assert.strictEqual(correr('https://inglesconleo.com/', 'https://gemini.google.com/').o.s, 'gemini');
  assert.strictEqual(correr('https://inglesconleo.com/', 'https://chatgpt.com/').o.s, 'chatgpt');
  assert.strictEqual(correr('https://inglesconleo.com/', 'https://l.facebook.com/l.php?u=x').o.s, 'facebook');
  assert.strictEqual(correr('https://inglesconleo.com/', 'https://blog.ejemplo.com/una/ruta?q=secreto').o.s, 'ref.blog.ejemplo.com');
});
test('IA (12 dic 2026): un solo nombre por asistente, venga del referente, de utm_source o de su app de Android, con medio «ia»', () => {
  const casos = [
    ['https://inglesconleo.com/articulo-verbo-to-be.html?utm_source=chatgpt.com', '', 'chatgpt'],
    ['https://inglesconleo.com/', 'https://chatgpt.com/', 'chatgpt'],
    ['https://inglesconleo.com/', 'https://chat.openai.com/c/123', 'chatgpt'],
    ['https://inglesconleo.com/', 'android-app://com.openai.chatgpt/', 'chatgpt'],
    ['https://inglesconleo.com/', 'https://www.perplexity.ai/search?q=x', 'perplexity'],
    ['https://inglesconleo.com/?utm_source=perplexity', '', 'perplexity'],
    ['https://inglesconleo.com/', 'https://gemini.google.com/app', 'gemini'],
    ['https://inglesconleo.com/', 'https://copilot.microsoft.com/', 'copilot'],
    ['https://inglesconleo.com/?utm_source=copilot.com', '', 'ref.copilot.com'.length ? 'copilot.com' : ''],
    ['https://inglesconleo.com/', 'https://claude.ai/chat/1', 'claude'],
    ['https://inglesconleo.com/', 'https://chat.deepseek.com/', 'deepseek'],
  ];
  for (const [url, ref, s] of casos) {
    const o = correr(url, ref).o;
    assert.strictEqual(o.s, s, url + ' ' + ref);
    if (s !== 'copilot.com') assert.strictEqual(o.m, 'ia', 'medio ia: ' + url + ' ' + ref);
  }
  // Google y Bing siguen siendo buscadores, no IA; un utm_medium propio se respeta
  assert.strictEqual(correr('https://inglesconleo.com/', 'https://www.google.com/').o.m, '');
  assert.strictEqual(correr('https://inglesconleo.com/', 'https://www.bing.com/').o.s, 'bing');
  assert.strictEqual(correr('https://inglesconleo.com/?utm_source=chatgpt.com&utm_medium=referral', '').o.m, 'referral');
  // la app propia de Play sigue siendo «app»
  assert.strictEqual(correr('https://inglesconleo.com/', 'android-app://com.inglesconleo.app/').o.s, 'app');
});
test('nada personal: no guarda la URL del referente ni la búsqueda, y limpia caracteres raros', () => {
  const { store } = correr('https://inglesconleo.com/?utm_campaign=<script>x</script>', 'https://www.google.com/search?q=mi+nombre');
  assert.ok(!/search|nombre|<|>/.test(store.icl_origen), store.icl_origen);
});
test('primer contacto: una segunda visita no lo cambia', () => {
  const a = correr('https://inglesconleo.com/', 'https://www.tiktok.com/');
  const b = correr('https://inglesconleo.com/articulos.html', 'https://www.google.com/', a.store);
  assert.strictEqual(b.o.s, 'tiktok');
});
test('navegación interna sin dato guardado no inventa un origen', () => {
  assert.strictEqual(correr('https://inglesconleo.com/practica.html', 'https://inglesconleo.com/').o, null);
});
test('No rastrear / GPC: no guarda nada', () => {
  assert.strictEqual(correr('https://inglesconleo.com/', 'https://www.google.com/', {}, { navigator: { doNotTrack: '1' } }).o, null);
  assert.strictEqual(correr('https://inglesconleo.com/', 'https://www.google.com/', {}, { navigator: { globalPrivacyControl: true } }).o, null);
});

// backend.js: enviarOrigen (extraída tal cual del archivo real)
const back = fs.readFileSync(path.join(root, 'backend.js'), 'utf8');
const m = /function enviarOrigen\(sb, perfil\)\{[\s\S]*?\n  \}\r?\n/.exec(back);
function enviar(perfil, store, nav) {
  const llamadas = [];
  const ctx = { JSON, Date, console, navigator: nav || {}, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } };
  vm.runInNewContext(m[0] + '\nthis.f = enviarOrigen;', ctx);
  const sb = { rpc: (n, a) => { llamadas.push([n, a]); return { then: ok => ok({ error: null }) }; } };
  ctx.f(sb, perfil);
  return llamadas;
}
const reciente = { id: 'u1', created_at: new Date(Date.now() - 3600e3).toISOString(), origen: null };
test('backend: envía canal + video + ficha una sola vez', () => {
  assert.ok(m, 'enviarOrigen existe en backend.js');
  assert.ok(/enviarOrigen\(sb, data\)/.test(back), 'getMemberProfile la llama');
  const store = { icl_origen: JSON.stringify({ s: 'tiktok', m: 'social', c: 'do-does', p: '/practica.html', d: '2026-12-04', t: Date.now() }),
    icl_origen_video: JSON.stringify({ s: 'do-does', r: 'tiktok', t: Date.now() }), icl_origen_glosario: JSON.stringify({ s: 'thought', g: 'exp', t: Date.now() }) };
  const a = enviar(reciente, store);
  assert.strictEqual(a.length, 1); assert.strictEqual(a[0][0], 'registrar_origen');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(a[0][1].p)), { s: 'tiktok', m: 'social', c: 'do-does', p: '/practica.html', d: '2026-12-04', v: 'do-does', vr: 'tiktok', g: 'thought' });
  assert.strictEqual(enviar(reciente, store).length, 0, 'segunda vez: nada');
});
test('backend: no envía si la cuenta es vieja, ya tiene origen, no hay dato o hay No rastrear', () => {
  const store = { icl_origen: JSON.stringify({ s: 'google', t: Date.now() }) };
  assert.strictEqual(enviar(Object.assign({}, reciente, { created_at: '2026-01-01T00:00:00Z' }), Object.assign({}, store)).length, 0);
  assert.strictEqual(enviar(Object.assign({}, reciente, { origen: { s: 'x' } }), Object.assign({}, store)).length, 0);
  assert.strictEqual(enviar(reciente, {}).length, 0);
  assert.strictEqual(enviar(reciente, Object.assign({}, store), { doNotTrack: '1' }).length, 0);
});
test('todas las páginas públicas cargan origen.js y la misma versión de backend.js', () => {
  const pag = fs.readdirSync(root).filter(f => f.endsWith('.html') && !['offline.html', 'baja.html', 'eliminar-cuenta.html', 'encuesta.html', 'riso-demo.html'].includes(f));
  const sin = pag.filter(f => !fs.readFileSync(path.join(root, f), 'utf8').includes('/origen.js?v='));
  assert.deepStrictEqual(sin, []);
  const versiones = new Set();
  fs.readdirSync(root).filter(f => f.endsWith('.html')).forEach(f => { const v = /backend\.js\?v=([a-z0-9]+)/.exec(fs.readFileSync(path.join(root, f), 'utf8')); if (v) versiones.add(v[1]); });
  assert.strictEqual(versiones.size, 1, [...versiones].join(','));
});

console.log(`origen: ${pass} ok, ${fails.length} fallos`);
process.exit(fails.length ? 1 : 0);
