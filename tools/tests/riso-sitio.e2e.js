#!/usr/bin/env node
/* Las 3 mejoras de Riso AI (dic 2026) en un navegador real (Playwright), con los archivos reales del sitio y Supabase
   simulado, a 360 px (teléfono):
   1. «Sabe todo el sitio»: preguntas que antes iban a la IA o al «no sé» se responden con la clase o el glosario del Profe
      Leo («Lee más: <título>»), sin llamar a la IA; en el panel de Riso AI tampoco se llama a la IA para esas.
   2. «Repasa mis errores»: miembro con 5 errores guardados reales (ejercicios de data.js), la charla completa, el resumen
      y el progreso enviado con applyMistakeResults; cuenta gratis: explicación sin presión.
   3. «Recuerda entre días»: con memoria de ayer y un perfil que muestra la práctica, UN saludo de seguimiento; al volver
      el mismo día, ninguno; «Borrar lo que recuerdas» la borra. Otra cuenta en el mismo navegador no la ve.
   En cada paso: sin desborde horizontal y sin errores de JavaScript. Además: etiqueta accesible «Tu pregunta para Riso AI».
   Uso: node tools/tests/riso-sitio.e2e.js */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert'), vm = require('vm');
const root = path.join(__dirname, '..', '..');
let chromium; try { chromium = require('playwright').chromium; } catch (e) { require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' };
// Errores guardados simulados con ejercicios REALES de data.js
const cd = {}; vm.createContext(cd);
vm.runInContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8') + ';this.__g = GRAMMAR_BANK; this.__v = VOCAB_BANK;', cd);
const gram = [].concat(...[].concat(...cd.__g.facil).map(gr => gr.items)), vocab = [].concat(...cd.__v.facil);
const ids = [gram.find(i => i.type === 'choice').id, gram.find(i => i.type === 'fill').id, gram.find(i => i.type === 'error').id, vocab[0].id, gram.filter(i => i.type === 'choice')[1].id];
const FILAS = ids.map((id, k) => ({ item_id: id, kind: /^v-/.test(id) ? 'vocab' : 'grammar', topic: null, fail_count: 5 - k, correct_streak: 0, status: 'active', last_seen_at: new Date(Date.now() - k * 864e5).toISOString() }));
const AHORA = Date.now(), AYER = AHORA - 26 * 3600e3;
const PERFIL = { version: 1, member: true, level: 'facil', last_practice_at: new Date(AHORA - 3 * 3600e3).toISOString(), days_since_practice: 0, practiced_today: true, active_days_30: 6, answers_30: 40, badges: 1,
  difficulties: [], strengths: [], recent: [{ tema: 'pasado-simple', label: 'Pasado simple', answers: 11 }], courses: [{ course: 'to-be', title: 'Domina el verbo TO BE', free: true, lessons_done: 2, updated_at: '2026-12-01T10:00:00Z' }], mastered_7d: [] };
const MEMORIA = { v: 1, t: AYER, rec: { kind: 'reinforce', corto: 'reforzar «Pasado simple»', tema: 'pasado-simple', base: 6, boton: { label: 'Practicar Pasado simple', href: 'plan-estudio.html?foco=pasado&tema=pasado-simple&empezar=1' }, t: AYER, ultima: null } };
function pagina(cuenta) {
  const sesion = cuenta !== 'visitante', miembro = cuenta === 'miembro' || cuenta === 'ia' || cuenta === 'otro';
  const uid = 'u-' + cuenta;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/chatbot.css"></head><body>
<header><button type="button" id="v2Help">?</button></header><main style="padding:20px"><h1>Prueba</h1></main>
<script>
${sesion ? "try{ localStorage.setItem('sb-x-auth-token', JSON.stringify({ user: { id: '" + uid + "' } })); }catch(e){}" : ''}
const SUPABASE_URL = 'https://x.supabase.co'; const SUPABASE_ANON_KEY = 'sb_publishable_prueba';
var GUEST_EXERCISE_LIMIT = 3, FREE_USER_DAILY_LIMIT = 6;
window.__ga = []; window.gtag = function(){ window.__ga.push(Array.prototype.slice.call(arguments)); }; window.trackLeoEvent = function(n, p){ window.__ga.push(['event', n, p || {}]); };
window.__aplicados = []; window.__filas = ${JSON.stringify(FILAS)}; window.__perfil = ${JSON.stringify(PERFIL)};
const LeoBackend = { isConfigured: () => true,
  getSession: () => Promise.resolve(${sesion ? "{ access_token: 't', user: { id: '" + uid + "' } }" : 'null'}),
  getMemberProfile: () => Promise.resolve(${sesion ? '{ is_member: ' + miembro + ' }' : 'null'}),
  getClient: () => ({ rpc: (f) => { if (f === 'my_learning_profile') return Promise.resolve({ data: window.__perfil, error: null }); return Promise.resolve({ data: 0, error: null }); } }),
  getMistakeStats: () => Promise.resolve(window.__filas),
  applyMistakeResults: (items) => { window.__aplicados.push(items); return Promise.resolve({ ok: true }); },
  submitLeobotReport: () => Promise.resolve({ ok: true }),
  askLeoAI: (b) => fetch(SUPABASE_URL + '/functions/v1/leo-ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json()) };
window.LeoBackend = LeoBackend;
</script><script src="/chatbot.js"></script>
${cuenta === 'ia' ? '<script src="/riso/riso-academia.js"></script>' : ''}
</body></html>`;
}
function serve() { return new Promise(res => { const srv = http.createServer((req, rsp) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const m = /^\/__p\/([a-z]+)\/([a-z-]+\.html)$/.exec(u);
  if (m) { rsp.writeHead(200, { 'content-type': 'text/html' }); return rsp.end(pagina(m[1])); }
  const p = path.join(root, u); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
  rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(rsp); }).listen(0, '127.0.0.1', () => res(srv)); }); }
let ok = 0, fail = 0;
async function test(n, fn) { try { await fn(); ok++; console.log('  ok   ' + n); } catch (e) { fail++; console.log('  FAIL ' + n + '\n       ' + String(e.message).split('\n').slice(0, 6).join('\n       ')); } }
(async () => {
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox'] });
  async function contexto() {
    const st = { ia: 0, indice: 0 }, ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
    await ctx.route('https://x.supabase.co/**', r => {
      const req = r.request(), u = new URL(req.url()); let b = {}; try { b = JSON.parse(req.postData() || '{}'); } catch (e) {}
      if (u.pathname.endsWith('/leo-ai')) {
        if (b.mode === 'chat_status') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, riso: st.panel ? { enabled: true, pilot: false, member: true, usadas: 0, cupo: 60 } : { enabled: false } }) });
        if (b.mode === 'chat') { st.ia++; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, answer: { texto: 'Respuesta de IA.' } }) }); }
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, reason: 'members_only' }) });
      }
      return r.fulfill({ status: 200, contentType: 'application/json', body: 'true' });
    });
    await ctx.route(/googletagmanager|connect\.facebook|jsdelivr|unpkg/, r => r.abort());
    return { ctx, st };
  }
  async function abrir(ctx, st, cuenta, opts) {
    opts = opts || {};
    const errores = [], page = await ctx.newPage(); page.on('pageerror', e => errores.push(e.message));
    page.on('request', q => { if (/riso-sitio-indice\.js/.test(q.url())) st.indice++; });
    await page.goto(base + '/__p/' + cuenta + '/index.html');
    await page.waitForSelector('#leobotFab', { timeout: 5000 });
    if (cuenta === 'ia') await page.waitForFunction(() => window.__risoActivo === true, null, { timeout: 6000 });
    else if (!opts.sinAbrir) { await page.click('#leobotFab'); await page.waitForSelector('#leobotPanel.open'); }
    return { page, errores };
  }
  async function sinDesborde(page, paso) {
    const r = await page.evaluate(() => {
      const W = window.innerWidth, out = [];
      const enScroll = (e) => { for (let p = e.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') return true; } return false; };
      document.querySelectorAll('#leobotPanel *, .rsa *').forEach(e => { const b = e.getBoundingClientRect(); if (b.width && b.right > W + 1 && !enScroll(e)) out.push((e.className || e.tagName) + ' ' + Math.round(b.right)); });
      return { sw: document.documentElement.scrollWidth, W, out: out.slice(0, 5) };
    });
    assert.ok(r.sw <= r.W && !r.out.length, 'desborde a ' + r.W + ' px (' + paso + '): ' + JSON.stringify(r));
  }
  async function preguntar(page, q) {
    const nBot = await page.locator('.leobot-msg.bot').count();
    await page.fill('#leobotInput', q); await page.press('#leobotInput', 'Enter');
    await page.waitForFunction((n) => document.querySelectorAll('.leobot-msg.bot').length > n && !document.getElementById('leobotTyping') && document.querySelectorAll('#leobotOptions .leobot-opt-btn').length, nBot, { timeout: 9000 });
    await page.waitForTimeout(80);
    return page.evaluate((n) => ({ texto: Array.from(document.querySelectorAll('.leobot-msg.bot')).slice(n).map(x => x.textContent).join(' || '),
      botones: Array.from(document.querySelectorAll('#leobotOptions .leobot-opt-btn')).map(x => ({ t: x.textContent.replace(/\s*→\s*$/, '').trim(), href: x.getAttribute('data-href') })) }), nBot);
  }
  const sinRaya = t => assert.ok(!/—/.test(t), 'raya larga: ' + t);

  await test('1. sabe todo el sitio (visitante, 360 px): responde con el glosario y la clase, «Lee más», sin IA', async () => {
    const { ctx, st } = await contexto(), { page, errores } = await abrir(ctx, st, 'visitante');
    assert.strictEqual(st.indice, 0, 'el índice no se descarga al abrir');
    const r = await preguntar(page, 'would rather que es');
    assert.ok(/Preferiría/.test(r.texto) && /I'd rather stay home tonight\./.test(r.texto), r.texto);
    assert.ok(r.botones.some(b => b.t === 'Lee más: Would rather' && /glosario\/would-rather\//.test(b.href)), JSON.stringify(r.botones));
    assert.strictEqual(st.indice, 1, 'el índice se descarga una vez, cuando hace falta');
    sinRaya(r.texto); await sinDesborde(page, 'respuesta del glosario');
    const r2 = await preguntar(page, 'como dejo propina en ingles');
    assert.ok(/En la clase del Profe Leo/.test(r2.texto) && r2.botones.some(b => /^Lee más: Inglés en un restaurante/.test(b.t) && /articulo-ingles-restaurante/.test(b.href)), JSON.stringify(r2));
    await sinDesborde(page, 'respuesta de una clase');
    const r3 = await preguntar(page, 'como se dice ornitorrinco');
    assert.ok(!/Lee más/.test(r3.botones.map(b => b.t).join()), 'lo que no está en el sitio no se responde con el índice');
    assert.strictEqual(st.indice, 1); assert.strictEqual(st.ia, 0, 'sin IA');
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('1b. panel de Riso AI: lo que antes iba a la IA lo responde el sitio (0 llamadas); lo demás sigue igual; etiqueta accesible', async () => {
    const { ctx, st } = await contexto(); st.panel = true;
    const { page, errores } = await abrir(ctx, st, 'ia');
    await page.click('#leobotFab'); await page.waitForSelector('.rsa:not([hidden]) textarea');
    assert.strictEqual(await page.getAttribute('.rsa textarea', 'aria-label'), 'Tu pregunta para Riso AI');
    const n0 = await page.locator('.rsa-m--ri').count();
    await page.fill('.rsa textarea', 'q significa throughout'); await page.press('.rsa textarea', 'Enter');
    await page.waitForFunction((n) => document.querySelectorAll('.rsa-m--ri').length > n, n0, { timeout: 9000 }); await page.waitForTimeout(150);
    const txt = await page.evaluate(() => { const m = document.querySelectorAll('.rsa-m--ri'); return m[m.length - 1].textContent; });
    assert.ok(/Lee más: Throughout/.test(txt), txt);
    assert.strictEqual(st.ia, 0, 'sin IA para lo que el sitio explica');
    await sinDesborde(page, 'panel con respuesta del sitio');
    const n1 = await page.locator('.rsa-m--ri').count();
    await page.fill('.rsa textarea', 'que es el slang de nueva york'); await page.press('.rsa textarea', 'Enter');
    await page.waitForFunction((n) => document.querySelectorAll('.rsa-m--ri').length > n, n1, { timeout: 9000 }); await page.waitForTimeout(150);
    assert.strictEqual(st.ia, 1, 'lo que el sitio no tiene sigue yendo a la IA como hoy');
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('2. repasa mis errores (miembro, 360 px): 5 errores reales, corrección con el porqué, resumen y progreso guardado', async () => {
    const { ctx, st } = await contexto(), { page, errores } = await abrir(ctx, st, 'miembro');
    let r = await preguntar(page, 'repasar mis errores');
    assert.ok(/Repasemos 5 de tus errores guardados/.test(r.texto) && /Error 1 de 5/.test(r.texto), r.texto);
    await sinDesborde(page, 'primer ejercicio');
    for (let i = 0; i < 5; i++) {
      const n = await page.locator('.leobot-msg.bot').count();
      if (i === 1) { await page.fill('#leobotInput', 'no se'); await page.press('#leobotInput', 'Enter'); }   // respuesta escrita (incorrecta)
      else await page.locator('#leobotOptions .leobot-opt-btn').first().click();
      await page.waitForFunction((k) => document.querySelectorAll('.leobot-msg.bot').length > k, n, { timeout: 9000 });
      await page.waitForTimeout(120);
      await sinDesborde(page, 'ejercicio ' + (i + 1));
    }
    await page.waitForFunction(() => window.__aplicados.length === 1, null, { timeout: 5000 });
    const final = await page.evaluate(() => Array.from(document.querySelectorAll('.leobot-msg.bot')).map(x => x.textContent).join(' || '));
    assert.ok(/Repasaste 5 errores y acertaste \d/.test(final) && /Ya guardé tus respuestas/.test(final), final.slice(-400));
    assert.ok(/Casi\. La respuesta correcta es/.test(final), 'corrección amable');
    const ap = await page.evaluate(() => window.__aplicados[0]);
    assert.deepStrictEqual(ap.map(x => x.item_id), FILAS.map(f => f.item_id));
    assert.strictEqual(ap[1].is_correct, false);
    const bs = await page.evaluate(() => Array.from(document.querySelectorAll('#leobotOptions .leobot-opt-btn')).map(x => x.getAttribute('data-href')));
    assert.ok(bs.includes('errores.html?modo=rapido'), JSON.stringify(bs));
    sinRaya(final); assert.deepStrictEqual(errores, []); assert.strictEqual(st.ia, 0); await ctx.close();
  });
  await test('2b. repasa mis errores con cuenta gratis: es de miembros, sin presión, sin consultar errores', async () => {
    const { ctx, st } = await contexto(), { page, errores } = await abrir(ctx, st, 'gratis');
    const r = await preguntar(page, 'quiero repasar mis errores');
    assert.ok(/parte de la membresía/.test(r.texto), r.texto);
    assert.strictEqual(await page.evaluate(() => window.__aplicados.length), 0);
    await sinDesborde(page, 'repaso gratis'); assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('3. recuerda entre días: UN seguimiento real, ninguno al volver el mismo día, borrar, y otra cuenta no la ve', async () => {
    const { ctx, st } = await contexto();
    await ctx.addInitScript((m) => { if (!sessionStorage.getItem('__sembrado')) { sessionStorage.setItem('__sembrado', '1'); localStorage.setItem('riso_memoria_v1@@u:u-miembro', JSON.stringify(m)); } }, MEMORIA);
    const { page, errores } = await abrir(ctx, st, 'miembro');
    await page.waitForFunction(() => /La última vez te recomendé/.test(document.getElementById('leobotBody') ? document.getElementById('leobotBody').textContent : document.body.textContent), null, { timeout: 9000 });
    const saludo = await page.evaluate(() => Array.from(document.querySelectorAll('.leobot-msg.bot')).map(x => x.textContent).join(' || '));
    assert.ok(/La última vez te recomendé reforzar «Pasado simple»\. Vi que lo hiciste/.test(saludo), saludo);
    assert.ok(/puedes borrarlo cuando quieras/.test(saludo));
    await sinDesborde(page, 'saludo de seguimiento');
    // el mismo día, otra visita: ningún saludo de seguimiento
    await page.reload(); await page.waitForSelector('#leobotFab'); await page.click('#leobotFab'); await page.waitForSelector('#leobotPanel.open'); await page.waitForTimeout(1500);
    assert.ok(!/La última vez/.test(await page.evaluate(() => document.body.textContent)), 'una sola vez al día');
    // borrar desde el chat
    const r = await preguntar(page, 'olvida lo que hablamos');
    assert.ok(/borré lo que recordaba/.test(r.texto), r.texto);
    assert.strictEqual(await page.evaluate(() => localStorage.getItem('riso_memoria_v1@@u:u-miembro')), null);
    assert.deepStrictEqual(errores, []);
    // otra cuenta en el mismo navegador: no ve la memoria de la primera
    await page.evaluate((m) => localStorage.setItem('riso_memoria_v1@@u:u-miembro', JSON.stringify(m)), MEMORIA);
    const p2 = await ctx.newPage(); const e2 = []; p2.on('pageerror', e => e2.push(e.message));
    await p2.goto(base + '/__p/otro/index.html'); await p2.waitForSelector('#leobotFab'); await p2.click('#leobotFab'); await p2.waitForSelector('#leobotPanel.open'); await p2.waitForTimeout(1500);
    assert.ok(!/La última vez/.test(await p2.evaluate(() => document.body.textContent)), 'la otra cuenta no recibe el saludo');
    assert.ok(await p2.evaluate(() => !!localStorage.getItem('riso_memoria_v1@@u:u-miembro')), 'la memoria de la primera cuenta no se toca');
    assert.deepStrictEqual(e2, []); await ctx.close();
  });
  await test('3b. aprende el tema y la recomendación de hoy (para el seguimiento de mañana), sin guardar el texto', async () => {
    const { ctx, st } = await contexto(), { page, errores } = await abrir(ctx, st, 'miembro');
    await preguntar(page, '¿Qué practico hoy?');
    await preguntar(page, 'would rather que es');
    const m = await page.evaluate(() => JSON.parse(localStorage.getItem('riso_memoria_v1@@u:u-miembro') || 'null'));
    assert.ok(m && m.rec && m.tema && m.tema.label === 'Would rather', JSON.stringify(m));
    assert.ok(!/practico hoy|would rather que es/.test(JSON.stringify(m)), 'no guarda lo que escribió la persona');
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await browser.close(); srv.close();
  console.log('\n' + ok + ' ok, ' + fail + ' fallos');
  process.exit(fail ? 1 : 0);
})();
