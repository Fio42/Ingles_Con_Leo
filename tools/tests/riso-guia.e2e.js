#!/usr/bin/env node
/* Riso AI guía al alumno (riso/riso-guia.js) en un navegador real (Playwright), con los archivos reales del sitio y
   Supabase simulado. A 360 px de ancho (teléfono). Comprueba:
   - «¿Qué practico hoy?» con perfiles simulados: cuenta gratis, miembro (ayuda de siempre y panel de Riso AI) y visitante:
     UNA recomendación con el botón exacto según la cuenta;
   - «¿cómo voy?» con datos reales y «¿en qué estoy fallando?»;
   - acompañamiento: al abrir a Riso en una práctica o justo después de terminar una sesión, UNA sugerencia por sesión;
   - una conversación guiada completa (cafetería, cuenta gratis) y otra en el panel de Riso AI (entrevista, miembro);
   - el menú de las 10 conversaciones (gratis: 1 libre y 9 con candado) y dos conversaciones nuevas completas (hotel y
     farmacia en la ayuda; llamada en el panel de Riso AI), también a 320 px;
   - «Escuchar a Riso AI» / «Escuchar la respuesta»: nada se descarga hasta tocarlo; con el mp3 faltante usa la voz del
     navegador, sin errores de JavaScript;
   - sin desborde horizontal a 360 px en cada paso y sin errores de JavaScript.
   Uso: node tools/tests/riso-guia.e2e.js */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
let chromium; try { chromium = require('playwright').chromium; } catch (e) { require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
const PERFIL = { version: 1, member: false, level: 'facil', last_practice_at: '2026-12-02T15:00:00Z', days_since_practice: 1, practiced_today: false, active_days_30: 6, answers_30: 40, badges: 1,
  difficulties: [{ tema: 'do-does', label: 'Do y does', fails: 5, answers: 8, free_practice: true, article: 'articulo-do-vs-does.html', course: 'do-does', course_free: false }],
  strengths: [{ tema: 'to-be-presente', label: 'To be', answers: 12, pct: 92 }], recent: [], courses: [{ course: 'to-be', title: 'Domina el verbo TO BE', free: true, lessons_done: 2, updated_at: '2026-12-01T10:00:00Z' }], mastered_7d: ['A y an'] };
function pagina(cuenta, extra) {
  const sesion = cuenta !== 'visitante', miembro = cuenta === 'miembro' || cuenta === 'ia';
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/chatbot.css"></head><body>
<header><button type="button" id="v2Help">?</button></header><main style="padding:20px"><h1>Prueba</h1></main>
<script>
const SUPABASE_URL = 'https://x.supabase.co'; const SUPABASE_ANON_KEY = 'sb_publishable_prueba';
var GUEST_EXERCISE_LIMIT = 3, FREE_USER_DAILY_LIMIT = 6;
window.__ga = []; window.gtag = function(){ window.__ga.push(Array.prototype.slice.call(arguments)); }; window.trackLeoEvent = function(n, p){ window.__ga.push(['event', n, p || {}]); };
window.__rpc = []; window.__perfil = ${JSON.stringify(Object.assign({}, PERFIL, { member: miembro }))};
${extra === 'sesiones' ? "window.loadProgress = function(){ return { sessions: [1,2,3].map(function(i){ return { skill: 'grammar', date: '2026-12-0' + i }; }) }; };" : ''}
${extra === 'termino' ? "window.loadProgress = function(){ return { sessions: [{ skill: 'gramatica', startedAt: Date.now() - 5 * 60e3, durationMs: 4 * 60e3, results: [] }] }; };" : ''}
const LeoBackend = { isConfigured: () => true,
  getSession: () => Promise.resolve(${sesion ? "{ access_token: 't', user: { id: 'u-" + cuenta + "' } }" : 'null'}),
  getMemberProfile: () => Promise.resolve(${sesion ? '{ is_member: ' + miembro + ' }' : 'null'}),
  getClient: () => ({ rpc: (f) => { window.__rpc.push(f); if (f === 'my_learning_profile') return Promise.resolve({ data: window.__perfil, error: null }); return Promise.resolve({ data: 0, error: null }); } }),
  submitLeobotReport: () => Promise.resolve({ ok: true }),
  askLeoAI: (b) => fetch(SUPABASE_URL + '/functions/v1/leo-ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json()) };
window.LeoBackend = LeoBackend;
</script><script src="/chatbot.js"></script>
${cuenta === 'ia' ? '<script src="/riso/riso-academia.js"></script>' : ''}
</body></html>`;
}
function serve() { return new Promise(res => { const srv = http.createServer((req, rsp) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  // /__p/<cuenta>/<pagina>.html[?extra]: la página se llama como la del sitio (practica.html, index.html...)
  const m = /^\/__p\/([a-z]+)\/([a-z-]+\.html)$/.exec(u);
  if (m) { rsp.writeHead(200, { 'content-type': 'text/html' }); return rsp.end(pagina(m[1], (req.url.split('?')[1] || ''))); }
  const p = path.join(root, u); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
  rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(rsp); }).listen(0, '127.0.0.1', () => res(srv)); }); }
let ok = 0, fail = 0;
async function test(n, fn) { try { await fn(); ok++; console.log('  ok   ' + n); } catch (e) { fail++; console.log('  FAIL ' + n + '\n       ' + String(e.message).split('\n').slice(0, 6).join('\n       ')); } }
(async () => {
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox'] });
  async function abrir(cuenta, opts) {
    opts = opts || {};
    const errores = [], ctx = await browser.newContext({ viewport: { width: opts.ancho || 360, height: 740 }, isMobile: true, hasTouch: true });
    // Voz del navegador simulada: registra lo que diría (el respaldo cuando falta el mp3).
    await ctx.addInitScript(() => { window.__voz = []; window.__audios = [];
      try { Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => [], cancel: () => {}, speak: (u) => window.__voz.push(u.text) } }); } catch (e) {} });
    await ctx.route('https://x.supabase.co/**', r => {
      const req = r.request(), u = new URL(req.url()); let b = {}; try { b = JSON.parse(req.postData() || '{}'); } catch (e) {}
      if (u.pathname.endsWith('/leo-ai')) {
        if (b.mode === 'chat_status') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, riso: cuenta === 'ia' ? { enabled: true, pilot: false, member: true, usadas: 0, cupo: 60 } : { enabled: false } }) });
        if (b.mode === 'chat') { opts.llamadasIA = (opts.llamadasIA || 0) + 1; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, answer: { texto: 'Respuesta de IA.' } }) }); }
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, reason: 'members_only' }) });
      }
      return r.fulfill({ status: 200, contentType: 'application/json', body: 'true' });
    });
    await ctx.route(/googletagmanager|connect\.facebook|jsdelivr|unpkg/, r => r.abort());
    const page = await ctx.newPage(); page.on('pageerror', e => errores.push(e.message));
    page.on('request', q => { if (/\/audio\/riso\/conv\//.test(q.url())) page.__mp3 = (page.__mp3 || []).concat(q.url().replace(/^.*\/audio\//, 'audio/')); });
    // Los mp3 ya existen (8 dic): para probar el respaldo con la voz del navegador se simula que el audio no está (404).
    await page.route(/\/audio\/riso\/conv\//, r => r.fulfill({ status: 404, body: '' }));
    await page.goto(base + '/__p/' + cuenta + '/' + (opts.pagina || 'index.html') + (opts.extra ? '?' + opts.extra : ''));
    await page.waitForSelector('#leobotFab', { timeout: 5000 });
    if (cuenta === 'ia') { await page.waitForFunction(() => window.__risoActivo === true, null, { timeout: 6000 }); }
    else if (!opts.sinAbrir) { await page.click('#leobotFab'); await page.waitForSelector('#leobotPanel.open'); }
    return { ctx, page, errores, opts };
  }
  async function sinDesborde(page, paso) {
    const r = await page.evaluate(() => {
      const W = window.innerWidth, out = [];
      const enScroll = (e) => { for (let p = e.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') return true; } return false; };   // filas con desplazamiento propio (chips)
      document.querySelectorAll('#leobotPanel *, .rsa *').forEach(e => { const b = e.getBoundingClientRect(); if (b.width && b.right > W + 1 && !enScroll(e)) out.push((e.className || e.tagName) + ' ' + Math.round(b.right)); });
      return { sw: document.documentElement.scrollWidth, W, out: out.slice(0, 5) };
    });
    assert.ok(r.sw <= r.W && !r.out.length, 'desborde a ' + r.W + ' px (' + paso + '): ' + JSON.stringify(r));
  }
  async function preguntar(page, q) {
    const nBot = await page.locator('.leobot-msg.bot').count();
    await page.fill('#leobotInput', q); await page.press('#leobotInput', 'Enter');
    await page.waitForFunction((n) => document.querySelectorAll('.leobot-msg.bot').length > n && !document.getElementById('leobotTyping') && document.querySelectorAll('#leobotOptions .leobot-opt-btn').length, nBot, { timeout: 9000 });
    await page.waitForTimeout(50);
    return page.evaluate((n) => ({ texto: Array.from(document.querySelectorAll('.leobot-msg.bot')).slice(n).map(x => x.textContent).join(' || '),
      botones: Array.from(document.querySelectorAll('#leobotOptions .leobot-opt-btn')).map(x => ({ t: x.textContent.replace(/\s*→\s*$/, '').trim(), href: x.getAttribute('data-href') })) }), nBot);
  }
  async function ultimoBot(page) { return page.evaluate(() => { const b = document.querySelectorAll('.leobot-msg.bot'); return b[b.length - 1].textContent; }); }
  async function tocar(page, texto) { await page.locator('#leobotOptions .leobot-opt-btn', { hasText: texto }).first().click(); await page.waitForTimeout(60); }
  const sinRaya = t => assert.ok(!/—/.test(t), 'raya larga: ' + t);

  await test('cuenta gratis: «¿Qué practico hoy?» -> reforzar Do y does con su práctica GRATIS (botón exacto)', async () => {
    const { ctx, page, errores } = await abrir('gratis');
    const r = await preguntar(page, '¿Qué practico hoy?');
    assert.ok(/reforzar «Do y does»/.test(r.texto) && /5 de tus 8/.test(r.texto), r.texto);
    assert.deepStrictEqual(r.botones[0], { t: 'Practicar Do y does gratis', href: 'practica.html?tema=do-does' });
    assert.strictEqual(r.botones.filter(b => b.href && /practica|plan-estudio|academia/.test(b.href)).length, 1, 'un solo botón de actividad');
    assert.ok(!r.botones.some(b => b.href && /plan-estudio|practica-miembros/.test(b.href)), 'nada de miembros');
    sinRaya(r.texto); await sinDesborde(page, 'recomendación gratis');
    // con faltas de ortografía, la misma respuesta
    const r2 = await preguntar(page, 'q praktico oy'); assert.strictEqual(r2.botones[0].href, 'practica.html?tema=do-does');
    // al tocarlo, va a esa práctica
    const [req] = await Promise.all([page.waitForRequest(q => /practica\.html\?tema=do-does/.test(q.url()), { timeout: 5000 }), tocar(page, 'Practicar Do y does gratis')]);
    assert.ok(req);
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('miembro (ayuda de siempre): «qué me recomiendas» -> sesión de Do y does en su Plan', async () => {
    const { ctx, page, errores } = await abrir('miembro');
    const r = await preguntar(page, 'que me recomiendas');
    assert.deepStrictEqual(r.botones[0], { t: 'Practicar Do y does', href: 'plan-estudio.html?tema=do-does&empezar=1' });
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('visitante: la práctica gratis de hoy (sin perfil, 0 llamadas)', async () => {
    const { ctx, page } = await abrir('visitante');
    const r = await preguntar(page, 'que practico hoy?');
    assert.deepStrictEqual(r.botones[0], { t: 'Practicar gratis', href: 'practica.html?empezar=1' });
    assert.strictEqual(await page.evaluate(() => window.__rpc.length), 0);
    await ctx.close();
  });
  await test('«¿cómo voy?» y «¿en qué estoy fallando?» con datos reales (cuenta gratis)', async () => {
    const { ctx, page, errores } = await abrir('gratis');
    let r = await preguntar(page, 'komo boy?');
    ['6 días', '«To be»', '«A y an»', '1 insignia', 'lección 3 de 5'].forEach(x => assert.ok(r.texto.indexOf(x) >= 0, x + ' | ' + r.texto));
    assert.strictEqual(r.botones[0].href, 'practica.html?tema=do-does'); sinRaya(r.texto);
    r = await preguntar(page, 'en q estoi fallando');
    assert.ok(/«Do y does»: 5 de tus 8/.test(r.texto), r.texto); assert.strictEqual(r.botones[0].t, 'Practicar Do y does gratis');
    assert.strictEqual(await page.evaluate(() => window.__rpc.filter(f => f === 'my_learning_profile').length), 1, 'perfil pedido una vez');
    await sinDesborde(page, 'cómo voy');
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('miembro con Riso AI: «¿Qué practico hoy?» sin IA y con el enlace exacto', async () => {
    const st = { llamadasIA: 0 };
    const { ctx, page, errores, opts } = await abrir('ia', st);
    await page.evaluate(() => window.RisoAcademia.abrir()); await page.waitForSelector('.rsa textarea');
    const n = await page.locator('.rsa-m--ri').count();
    await page.fill('.rsa textarea', 'que practico hoy'); await page.press('.rsa textarea', 'Enter');
    await page.waitForSelector('.rsa-m--ri [data-ai-next="riso-guia"]', { timeout: 8000 });
    const m = await page.evaluate(() => { const a = [...document.querySelectorAll('.rsa-m--ri [data-ai-next="riso-guia"]')].pop(); return { t: a.closest('.rsa-m').textContent, l: [a.textContent, a.getAttribute('href')] }; });
    assert.ok(/reforzar «Do y does»/.test(m.t), m.t); assert.deepStrictEqual(m.l, ['Practicar Do y does', 'plan-estudio.html?tema=do-does&empezar=1']);
    assert.ok(await page.locator('.rsa-m--ri').count() > n); assert.strictEqual(opts.llamadasIA || 0, 0, 'sin IA');
    await sinDesborde(page, 'Riso AI recomendación');
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('miembro con Riso AI y 3 sesiones: además de su recomendación, UNA línea «También te puede servir» (conversación guiada, sin IA)', async () => {
    const st = { llamadasIA: 0, extra: 'sesiones' };
    const { ctx, page, errores, opts } = await abrir('ia', st);
    await page.evaluate(() => window.RisoAcademia.abrir()); await page.waitForSelector('.rsa textarea');
    await page.fill('.rsa textarea', 'que practico hoy'); await page.press('.rsa textarea', 'Enter');
    await page.waitForSelector('.rsa-m--ri [data-ai-next="riso-guia"]', { timeout: 8000 });
    await page.waitForTimeout(300);
    const m = await page.evaluate(() => { const a = [...document.querySelectorAll('.rsa-m--ri [data-ai-next="riso-guia"]')].pop(); const msg = a.closest('.rsa-m'); return { t: msg.textContent, ops: [...document.querySelectorAll('.rsa button')].map(b => b.textContent.trim()) }; });
    assert.ok(/reforzar «Do y does»/.test(m.t), 'la recomendación principal sigue: ' + m.t);
    assert.ok(/También te puede servir: practica una conversación real, porque/.test(m.t), m.t);
    assert.ok(m.ops.some(o => /Practica una conversación real/.test(o)), 'botón para empezar la conversación: ' + JSON.stringify(m.ops));
    assert.ok(await page.evaluate(() => window.__ga.some(e => e[1] === 'descubre_mostrada')), 'se mide');
    assert.strictEqual(opts.llamadasIA || 0, 0, 'sin IA'); sinRaya(m.t);
    await sinDesborde(page, 'Riso AI también te puede servir');
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('acompañamiento: en una práctica, UNA sugerencia al abrir (una vez por sesión); al terminar una sesión, «Buen trabajo»', async () => {
    let { ctx, page, errores } = await abrir('miembro', { pagina: 'plan-estudio.html' });
    await page.waitForFunction(() => /siguiente paso/.test(document.getElementById('leobotBody').textContent), null, { timeout: 8000 });
    let b = await page.evaluate(() => ({ t: document.getElementById('leobotBody').textContent, href: document.querySelector('#leobotOptions .leobot-opt-btn').getAttribute('data-href') }));
    assert.strictEqual(b.href, 'plan-estudio.html?tema=do-does&empezar=1'); sinRaya(b.t);
    await sinDesborde(page, 'acompañamiento');
    // cerrar y reabrir en la misma sesión: no se repite
    await page.click('#leobotCloseBtn'); await page.reload(); await page.waitForSelector('#leobotFab'); await page.click('#leobotFab'); await page.waitForSelector('#leobotPanel.open'); await page.waitForTimeout(1500);
    assert.ok(!/siguiente paso/.test(await page.evaluate(() => document.getElementById('leobotBody').textContent)), 'una vez por sesión');
    assert.deepStrictEqual(errores, []); await ctx.close();
    ({ ctx, page, errores } = await abrir('gratis', { pagina: 'index.html', extra: 'termino' }));
    await page.waitForFunction(() => /Buen trabajo/.test(document.getElementById('leobotBody').textContent), null, { timeout: 8000 });
    b = await page.evaluate(() => document.querySelector('#leobotOptions .leobot-opt-btn').getAttribute('data-href'));
    assert.strictEqual(b, 'practica.html?tema=do-does');
    assert.deepStrictEqual(errores, []); await ctx.close();
    // en una página normal (sin práctica ni sesión recién terminada) no ofrece nada
    ({ ctx, page } = await abrir('gratis', { pagina: 'index.html' }));
    await page.waitForTimeout(1500);
    assert.ok(!/siguiente paso|Buen trabajo/.test(await page.evaluate(() => document.getElementById('leobotBody').textContent)));
    await ctx.close();
  });
  await test('conversación guiada completa (cuenta gratis, cafetería) a 360 px: elegir, escribir, corrección, resumen y práctica', async () => {
    const { ctx, page, errores } = await abrir('gratis');
    let r = await preguntar(page, 'practicar conversacion');
    assert.ok(/Tienes gratis la de la cafetería; las otras 9 son parte de la membresía/.test(r.texto), r.texto);
    assert.deepStrictEqual(r.botones.map(b => b.t)[0], '¿Qué incluye la membresía?');
    const menu = await page.evaluate(() => [...document.querySelectorAll('.leobot-guion')].map(b => [b.getAttribute('data-guion'), b.textContent.trim(), b.classList.contains('bloqueado')]));
    assert.strictEqual(menu.length, 10, JSON.stringify(menu));
    assert.deepStrictEqual(menu[0], ['cafeteria', 'En la cafeteríaA1 · Gratis', false]);
    assert.strictEqual(menu.filter(x => x[2]).length, 9); assert.ok(menu.slice(1).every(x => /^🔒 /.test(x[1]) && /Membresía$/.test(x[1])), JSON.stringify(menu));
    await sinDesborde(page, 'menú de conversaciones (gratis)');
    await page.click('.leobot-guion[data-guion="cafeteria"]'); await page.waitForTimeout(80);
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('.leobot-guion')].every(b => b.disabled)), 'el menú usado queda desactivado');
    // turno 1: 3 opciones (orden aleatorio) + salir; elige una incorrecta
    let ops = await page.evaluate(() => [...document.querySelectorAll('#leobotOptions .leobot-opt-btn')].map(b => b.textContent.trim()));
    assert.ok(ops.indexOf('Can I have a coffee with milk, please?') >= 0 && ops.length >= 4, ops.join(' / '));
    await sinDesborde(page, 'turno 1');
    // «Escuchar a Riso AI»: nada se descargó antes de tocarlo; el mp3 todavía no existe -> la voz del navegador
    assert.deepStrictEqual(page.__mp3 || [], [], 'sin descargas de audio antes de tocar');
    await page.locator('.leobot-escuchar', { hasText: /Escuchar\s*$/ }).last().click();
    await page.waitForFunction(() => window.__voz.length === 1, null, { timeout: 4000 });
    assert.deepStrictEqual(await page.evaluate(() => window.__voz), ['Hi there! What can I get for you today?']);
    assert.deepStrictEqual(page.__mp3, ['audio/riso/conv/cafeteria-1-riso.mp3']);
    await tocar(page, 'Give me one coffee.');
    await page.locator('.leobot-escuchar', { hasText: 'Escuchar la respuesta' }).last().click();
    await page.waitForFunction(() => window.__voz.length === 2, null, { timeout: 4000 });
    assert.strictEqual(await page.evaluate(() => window.__voz[1]), 'Can I have a coffee with milk, please?');
    await sinDesborde(page, 'botón escuchar');
    assert.ok(/Tu turno: Pide uno mediano/.test(await ultimoBot(page)));
    assert.ok(/suena a orden/.test(await page.evaluate(() => document.getElementById('leobotBody').textContent)));
    // turno 2: escribe
    assert.strictEqual(await page.getAttribute('#leobotInput', 'placeholder'), 'Escribe tu respuesta en inglés');
    await page.fill('#leobotInput', 'A medium, please'); await page.press('#leobotInput', 'Enter'); await page.waitForTimeout(80);
    await tocar(page, 'To go, please.');
    await tocar(page, 'Ver una pista');
    assert.ok(/Pista: Gracias es «thank you»/.test(await ultimoBot(page)));
    await page.fill('#leobotInput', 'no thanks you'); await page.press('#leobotInput', 'Enter'); await page.waitForTimeout(80);
    assert.ok(/thanks you/.test(await page.evaluate(() => document.getElementById('leobotBody').textContent)));
    await tocar(page, 'By card, please.');
    const fin = await page.evaluate(() => [...document.querySelectorAll('.leobot-msg.bot')].slice(-3).map(x => x.textContent).join(' || '));
    assert.ok(/Have a great day/.test(fin) && /3 de 5/.test(fin) && /Frases para recordar/.test(fin), fin);
    const bt = await page.evaluate(() => [...document.querySelectorAll('#leobotOptions .leobot-opt-btn')].map(b => [b.textContent.replace(/\s*→\s*$/, '').trim(), b.getAttribute('data-href')]));
    assert.deepStrictEqual(bt[0], ['Empezar mi práctica gratis', 'practica.html?empezar=1']);
    assert.ok(!bt.some(b => b[1] && /plan-estudio/.test(b[1])));
    assert.strictEqual(await page.getAttribute('#leobotInput', 'placeholder'), 'Escribe tu pregunta');
    sinRaya(await page.evaluate(() => document.getElementById('leobotBody').textContent));
    await sinDesborde(page, 'resumen');
    // después de la conversación, Riso vuelve a responder normal
    r = await preguntar(page, 'cuanto cuesta la membresia'); assert.ok(!/Casi/.test(r.texto));
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('conversación guiada en el panel de Riso AI (miembro, entrevista) sin IA', async () => {
    const st = { llamadasIA: 0 };
    const { ctx, page, errores, opts } = await abrir('ia', st);
    await page.evaluate(() => window.RisoAcademia.abrir()); await page.waitForSelector('.rsa textarea');
    await page.fill('.rsa textarea', 'practicar entrevista'); await page.press('.rsa textarea', 'Enter');
    await page.waitForFunction(() => /1 de 5/.test(document.querySelector('.rsa__msgs').textContent), null, { timeout: 8000 });
    const clic = async (t) => { await page.locator('.rsa-m--ops button', { hasText: t }).first().click(); await page.waitForTimeout(60); };
    const escribir = async (t) => { await page.fill('.rsa textarea', t); await page.press('.rsa textarea', 'Enter'); await page.waitForTimeout(80); };
    await clic('three years of experience');
    await escribir('I want learn new things');
    await clic('I work well in a team and I learn fast.');
    await escribir('I worked at a clothing store');
    await sinDesborde(page, 'entrevista Riso AI');
    await clic('What are the working hours?');
    const txt = await page.evaluate(() => document.querySelector('.rsa__msgs').textContent);
    assert.ok(/Después de «want» va «to»/.test(txt) && /4 de 5/.test(txt) && /We will call you next week/.test(txt), txt.slice(-600));
    const l = await page.evaluate(() => [...document.querySelectorAll('.rsa-m--ops a')].map(a => a.getAttribute('href')));
    assert.deepStrictEqual(l, ['plan-estudio.html?tema=gerundios-infinitivos&empezar=1']);
    assert.strictEqual(opts.llamadasIA || 0, 0, 'sin IA'); sinRaya(txt);
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  // Dos conversaciones nuevas completas (miembro, ayuda de siempre): hotel a 360 px y farmacia a 320 px.
  async function guionCompleto(page, id) {
    const G = await page.evaluate((id) => { const g = window.RisoGuia.guion(id); return { titulo: g.titulo, turnos: g.turnos.map(t => ({ tipo: t.tipo, ok: window.RisoGuia.modeloDe(t) })), fin: g.fin[0] }; }, id);
    await page.click('.leobot-guion[data-guion="' + id + '"]'); await page.waitForTimeout(80);
    for (const t of G.turnos) {
      if (t.tipo === 'elegir') await tocar(page, t.ok);
      else { await page.fill('#leobotInput', t.ok); await page.press('#leobotInput', 'Enter'); await page.waitForTimeout(80); }
      await sinDesborde(page, id);
    }
    return G;
  }
  for (const [id, ancho] of [['hotel', 360], ['farmacia', 320]]) {
    await test('miembro: elige «' + id + '» en el menú y la completa a ' + ancho + ' px (5 de 5, escuchar con respaldo, sin desborde)', async () => {
      const { ctx, page, errores } = await abrir('miembro', { ancho });
      await preguntar(page, 'quiero practicar una conversacion');
      const menu = await page.evaluate(() => [...document.querySelectorAll('.leobot-guion')].map(b => [b.getAttribute('data-guion'), b.classList.contains('bloqueado')]));
      assert.strictEqual(menu.length, 10); assert.ok(menu.every(x => !x[1]), 'miembro: ninguna con candado');
      await sinDesborde(page, 'menú miembro ' + ancho);
      const G = await guionCompleto(page, id);
      const fin = await page.evaluate(() => [...document.querySelectorAll('.leobot-msg.bot')].slice(-3).map(x => x.textContent).join(' || '));
      assert.ok(fin.indexOf(G.fin) >= 0 && /5 a la primera/.test(fin) && /Frases para recordar/.test(fin), fin);
      // botones de escuchar: 6 de Riso y 5 de la respuesta en la conversación
      const n = await page.evaluate(() => ({ r: [...document.querySelectorAll('.leobot-escuchar')].filter(b => /Escuchar\s*$/.test(b.textContent)).length, m: [...document.querySelectorAll('.leobot-escuchar')].filter(b => /respuesta/.test(b.textContent)).length }));
      assert.deepStrictEqual(n, { r: 6, m: 5 });
      await page.locator('.leobot-escuchar', { hasText: /Escuchar\s*$/ }).last().click();
      await page.waitForFunction(() => window.__voz.length === 1, null, { timeout: 4000 });
      assert.strictEqual(await page.evaluate(() => window.__voz[0]), G.fin);
      const bt = await page.evaluate(() => [...document.querySelectorAll('#leobotOptions .leobot-opt-btn')].map(b => b.textContent.trim()));
      assert.ok(bt.indexOf('Otra conversación') >= 0, bt.join(' / '));
      await tocar(page, 'Otra conversación');
      assert.strictEqual(await page.evaluate((id) => [...document.querySelectorAll('.leobot-guion:not([disabled])')].filter(b => b.getAttribute('data-guion') === id).length, id), 0, 'la recién hecha no se repite en el menú');
      await sinDesborde(page, 'otra conversación');
      assert.deepStrictEqual(errores, []); await ctx.close();
    });
  }
  await test('cuenta gratis: tocar una conversación con candado explica la membresía y ofrece la cafetería', async () => {
    const { ctx, page, errores } = await abrir('gratis', { ancho: 320 });
    await preguntar(page, 'practicar conversacion');
    await page.click('.leobot-guion[data-guion="llamada"]'); await page.waitForTimeout(80);
    assert.ok(/«Agendar una reunión por teléfono» es parte de la membresía/.test(await ultimoBot(page)));
    const bt = await page.evaluate(() => [...document.querySelectorAll('#leobotOptions .leobot-opt-btn')].map(b => b.textContent.trim()));
    assert.ok(bt[0] === 'Empezar: En la cafetería' && bt.some(t => /membresía/.test(t)), bt.join(' / '));
    await sinDesborde(page, 'candado 320');
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('panel de Riso AI (miembro): menú con las 10, «llamada» completa, escuchar con respaldo y sin IA', async () => {
    const st = { llamadasIA: 0 };
    const { ctx, page, errores, opts } = await abrir('ia', st);
    await page.evaluate(() => window.RisoAcademia.abrir()); await page.waitForSelector('.rsa textarea');
    await page.fill('.rsa textarea', 'practicar conversacion'); await page.press('.rsa textarea', 'Enter');
    await page.waitForSelector('.rsa-guion', { timeout: 8000 });
    const items = await page.evaluate(() => [...document.querySelectorAll('.rsa-guion')].map(b => b.textContent));
    assert.strictEqual(items.length, 10); assert.ok(items.every(t => !/🔒/.test(t)), items.join(' / '));
    await sinDesborde(page, 'menú Riso AI');
    await page.click('.rsa-guion[data-guion="llamada"]');
    await page.waitForFunction(() => /1 de 5/.test(document.querySelector('.rsa__msgs').textContent), null, { timeout: 5000 });
    const T = await page.evaluate(() => window.RisoGuia.guion('llamada').turnos.map(t => ({ tipo: t.tipo, ok: window.RisoGuia.modeloDe(t) })));
    for (const t of T) {
      if (t.tipo === 'elegir') { await page.locator('.rsa-m--ops button', { hasText: t.ok }).first().click(); }
      else { await page.fill('.rsa textarea', t.ok); await page.press('.rsa textarea', 'Enter'); }
      await page.waitForTimeout(80);
    }
    const txt = await page.evaluate(() => document.querySelector('.rsa__msgs').textContent);
    assert.ok(/5 a la primera/.test(txt) && /Thank you for calling/.test(txt), txt.slice(-500));
    assert.deepStrictEqual(page.__mp3 || [], [], 'sin descargas de audio antes de tocar');
    await page.locator('.rsa-escuchar', { hasText: 'Escuchar la respuesta' }).last().click();
    await page.waitForFunction(() => window.__voz.length === 1, null, { timeout: 4000 });
    assert.strictEqual(await page.evaluate(() => window.__voz[0]), 'Nothing else, thanks. I look forward to the meeting.');
    assert.deepStrictEqual(page.__mp3, ['audio/riso/conv/llamada-5-modelo.mp3']);
    await sinDesborde(page, 'llamada Riso AI');
    assert.strictEqual(opts.llamadasIA || 0, 0, 'sin IA'); sinRaya(txt);
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('«Dilo tú» en conversaciones guiadas: apagado para alumnos; con el interruptor privado aparece tras «Escuchar la respuesta» y compara palabras', async () => {
    // 1) Interruptor apagado (lo que ven los alumnos): ningún botón «Dilo tú».
    let { ctx, page, errores } = await abrir('gratis');
    await preguntar(page, 'practicar conversacion'); await page.click('.leobot-guion[data-guion="cafeteria"]'); await page.waitForTimeout(80);
    await tocar(page, 'Give me one coffee.'); await page.waitForTimeout(150);
    assert.ok(await page.locator('.leobot-escuchar', { hasText: 'Escuchar la respuesta' }).count() >= 1, 'hay respuesta modelo');
    assert.strictEqual(await page.locator('.leobot-dilotu').count(), 0, 'apagado: sin Dilo tú');
    assert.deepStrictEqual(errores, []); await ctx.close();
    // 2) Interruptor privado (riso.pronunciar = 1) con reconocimiento simulado.
    ({ ctx, page, errores } = await abrir('gratis', { sinAbrir: true }));
    await page.evaluate(() => { localStorage.setItem('riso.pronunciar', '1');
      window.webkitSpeechRecognition = function () { var r = this; r.start = function () { setTimeout(function () { r.onresult({ results: [[{ transcript: 'can I have a coffee with milk please' }]] }); r.onend(); }, 30); }; r.stop = function () {}; }; });
    await page.click('#leobotFab'); await page.waitForSelector('#leobotPanel.open');
    await preguntar(page, 'practicar conversacion'); await page.click('.leobot-guion[data-guion="cafeteria"]'); await page.waitForTimeout(80);
    const antes = await page.evaluate(() => [...document.querySelectorAll('#leobotOptions .leobot-opt-btn')].map(b => b.textContent.trim()).join('|'));
    await tocar(page, 'Give me one coffee.'); await page.waitForTimeout(150);
    assert.ok(await page.locator('.leobot-dilotu').count() >= 1, 'con el interruptor: Dilo tú visible');
    const ops1 = await page.evaluate(() => [...document.querySelectorAll('#leobotOptions .leobot-opt-btn')].map(b => b.textContent.trim()).join('|'));
    await page.locator('.leobot-dilotu').last().click();
    await page.waitForFunction(() => [...document.querySelectorAll('.leobot-msg.bot')].some(m => /Te escucho/.test(m.textContent)), null, { timeout: 3000 });
    await page.waitForTimeout(250);
    const txt = await page.evaluate(() => [...document.querySelectorAll('.leobot-msg.bot')].map(m => m.textContent).join(' || '));
    assert.ok(!/perfect|perfecta/i.test(txt), 'nunca promete evaluación fonética');
    const ops2 = await page.evaluate(() => [...document.querySelectorAll('#leobotOptions .leobot-opt-btn')].map(b => b.textContent.trim()).join('|'));
    assert.strictEqual(ops2, ops1, 'Dilo tú no cambia los botones de la conversación');
    assert.ok(antes.length > 0);
    await sinDesborde(page, 'Dilo tú');
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('«Guardar en Mis palabras» cuando Riso explica una palabra: solo miembros y solo palabras del banco (origen riso)', async () => {
    let { ctx, page, errores } = await abrir('gratis');
    await preguntar(page, 'que significa borrow'); await page.waitForTimeout(400);
    assert.strictEqual(await page.locator('.leobot-guardar-palabra').count(), 0, 'cuenta gratis: sin botón');
    assert.deepStrictEqual(errores, []); await ctx.close();
    ({ ctx, page, errores } = await abrir('miembro'));
    await page.waitForTimeout(300);
    await preguntar(page, 'que significa borrow'); await page.waitForSelector('.leobot-guardar-palabra', { timeout: 4000 });
    await page.locator('.leobot-guardar-palabra').last().click(); await page.waitForTimeout(200);
    assert.ok((await page.evaluate(() => window.__rpc)).indexOf('palabra_guardar') >= 0, 'llama a palabra_guardar');
    await preguntar(page, 'que significa xylophonist'); await page.waitForTimeout(400);
    const nb = await page.evaluate(() => { const bs = [...document.querySelectorAll('.leobot-msg.bot .leobot-bubble')]; return bs[bs.length - 1].querySelectorAll('.leobot-guardar-palabra').length; });
    assert.strictEqual(nb, 0, 'palabra fuera del banco: sin botón');
    await sinDesborde(page, 'guardar palabra');
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await browser.close(); srv.close();
  console.log(ok + ' ok, ' + fail + ' fallos'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
