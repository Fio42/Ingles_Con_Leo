#!/usr/bin/env node
/* Riso AI conoce al alumno (3 dic 2026). Navegador real (Playwright) con los archivos reales del asistente; Supabase se
   simula. Comprueba:
   - con sesión, el perfil (my_learning_profile) se pide UNA sola vez y se guarda en la sesión;
   - si el tema por el que pregunta le cuesta (con evidencia), Riso lo dice y ofrece UNA práctica de ese tema;
   - sin evidencia (o sin cuenta) responde normal, sin inventar dificultades; si el perfil falla, responde igual;
   - la práctica respeta la cuenta (gratis / miembro / visitante) y el límite gratis de hoy;
   - seguimientos: «¿y en negativo?», «dame otro ejemplo», «pasado de go» -> «¿y en negativo?»;
   - «¿en qué estoy fallando?» y «me cuesta el do y el does» (no es una pregunta de precios);
   - en Riso AI (miembro con IA) la práctica del tema aparece debajo de la explicación.
   Uso: node tools/tests/riso-perfil.e2e.js */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
let chromium; try { chromium = require('playwright').chromium; } catch (e) { require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
const PERFIL = { version: 1, member: false, level: 'facil', days_since_practice: 1, answers_30: 30,
  difficulties: [{ tema: 'do-does', label: 'Do y does', fails: 5, answers: 8, free_practice: true }, { tema: 'since-for', label: 'Since y for', fails: 1, answers: 6, free_practice: true }],
  strengths: [], recent: [], courses: [] };
function pagina(cuenta) {
  const sesion = cuenta !== 'visitante', miembro = cuenta === 'miembro' || cuenta === 'ia';
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/chatbot.css"></head><body>
<header><button type="button" id="v2Help">?</button></header><main style="padding:20px"><h1>Prueba</h1></main>
<script>
const SUPABASE_URL = 'https://x.supabase.co'; const SUPABASE_ANON_KEY = 'sb_publishable_prueba';
var GUEST_EXERCISE_LIMIT = 3, FREE_USER_DAILY_LIMIT = 6;
window.__ga = []; window.gtag = function(){ window.__ga.push(Array.prototype.slice.call(arguments)); };
window.__rpc = []; window.__perfil = ${cuenta === 'sinevidencia' ? JSON.stringify(Object.assign({}, PERFIL, { difficulties: [{ tema: 'do-does', label: 'Do y does', fails: 1, answers: 9 }] })) : JSON.stringify(Object.assign({}, PERFIL, { member: miembro }))};
const LeoBackend = { isConfigured: () => true,
  getSession: () => Promise.resolve(${sesion ? "{ access_token: 't', user: { id: 'u-" + cuenta + "' } }" : 'null'}),
  getMemberProfile: () => Promise.resolve(${sesion ? '{ is_member: ' + miembro + ' }' : 'null'}),
  getClient: () => ({ rpc: (f) => { window.__rpc.push(f); if (f === 'my_learning_profile') return ${cuenta === 'falla' ? "Promise.resolve({ data: null, error: { message: 'fallo' } })" : 'Promise.resolve({ data: window.__perfil, error: null })'}; return Promise.resolve({ data: 0, error: null }); } }),
  submitLeobotReport: () => Promise.resolve({ ok: true }),
  askLeoAI: (b) => fetch(SUPABASE_URL + '/functions/v1/leo-ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json()) };
window.LeoBackend = LeoBackend;
</script><script src="/chatbot.js"></script>
${cuenta === 'ia' ? '<script src="/riso/riso-academia.js"></script>' : ''}
</body></html>`;
}
function serve() { return new Promise(res => { const srv = http.createServer((req, rsp) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.startsWith('/__p/')) { rsp.writeHead(200, { 'content-type': 'text/html' }); return rsp.end(pagina(u.slice(5))); }
  const p = path.join(root, u); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
  rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(rsp); }).listen(0, '127.0.0.1', () => res(srv)); }); }
let ok = 0, fail = 0;
async function test(n, fn) { try { await fn(); ok++; console.log('  ok   ' + n); } catch (e) { fail++; console.log('  FAIL ' + n + '\n       ' + String(e.message).split('\n').slice(0, 6).join('\n       ')); } }
(async () => {
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox'] });
  async function abrir(cuenta, opts) {
    opts = opts || {};
    const errores = [], ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await ctx.route('https://x.supabase.co/**', r => {
      const req = r.request(), u = new URL(req.url()); let b = {}; try { b = JSON.parse(req.postData() || '{}'); } catch (e) {}
      if (u.pathname.endsWith('/leo-ai')) {
        if (b.mode === 'chat_status') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, riso: cuenta === 'ia' ? { enabled: true, pilot: true, member: true, usadas: 0, cupo: 60 } : { enabled: false } }) });
        if (b.mode === 'chat') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, answer: { texto: 'Do va con I, you, we y they; does va con he, she e it.', ejemplo_en: 'Does she work?', ejemplo_es: '¿Ella trabaja?' } }) });
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, reason: 'members_only' }) });
      }
      return r.fulfill({ status: 200, contentType: 'application/json', body: 'true' });
    });
    await ctx.route(/googletagmanager|connect\.facebook|jsdelivr|unpkg/, r => r.abort());
    const page = await ctx.newPage(); page.on('pageerror', e => errores.push(e.message));
    if (opts.limite) await page.addInitScript(() => { const d = new Date(), k = 'leoLocalDailyCount:' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); localStorage.setItem(k, '3'); });
    if (opts.pron) await page.addInitScript((dicho) => {
      localStorage.setItem('riso.pronunciar', '1');   // interruptor privado de prueba (en el sitio está apagado)
      window.SpeechRecognition = window.webkitSpeechRecognition = function () { const r = this; r.start = () => setTimeout(() => { r.onresult && r.onresult({ results: [[{ transcript: dicho }]] }); r.onend && r.onend(); }, 50); r.stop = () => {}; };
    }, opts.pron);
    await page.goto(base + '/__p/' + cuenta);
    await page.waitForSelector('#leobotFab', { timeout: 5000 });
    if (cuenta === 'ia') await page.waitForFunction(() => window.__risoActivo === true, null, { timeout: 6000 });
    else { await page.click('#leobotFab'); await page.waitForSelector('#leobotPanel.open'); }
    return { ctx, page, errores };
  }
  async function preguntar(page, q) {
    const antes = await page.evaluate(() => (window.__ga || []).length), nBot = await page.locator('.leobot-msg.bot').count();
    await page.fill('#leobotInput', q); await page.press('#leobotInput', 'Enter');
    await page.waitForFunction(([a, n]) => (window.__ga || []).length > a && document.querySelectorAll('.leobot-msg.bot').length > n && !document.getElementById('leobotTyping'), [antes, nBot], { timeout: 9000 });
    return page.evaluate(([a, n]) => {
      const ev = window.__ga.slice(a).filter(x => x[1] === 'riso_chat_local').pop()[2], b = Array.from(document.querySelectorAll('.leobot-msg.bot')).slice(n);
      return { destino: ev.resultado === 'nodo' ? ev.nodo : ev.resultado, ev, texto: b.map(x => x.textContent).join(' || '),   // todas las burbujas nuevas (la invitación puede ir al final)
        opciones: Array.from(document.querySelectorAll('#leobotOptions .leobot-opt-btn')).map(x => x.textContent.replace(/\s*→\s*$/, '').trim()), rpc: window.__rpc.filter(f => f === 'my_learning_profile').length };
    }, [antes, nBot]);
  }
  const sinGuion = r => assert.ok(!/—/.test(r.texto + r.opciones.join('')), 'guion largo: ' + r.texto);

  await test('cuenta gratis con dificultad en DO/DOES: lo dice con evidencia y ofrece UNA práctica de ese tema', async () => {
    const { ctx, page, errores } = await abrir('gratis');
    const r = await preguntar(page, 'cuando uso do o does');
    assert.ok(/te está costando/.test(r.texto) && /5 de tus 8 respuestas/.test(r.texto), r.texto);
    assert.strictEqual(r.opciones[0], 'Practicar Do y does gratis', r.opciones.join(' / '));
    assert.strictEqual(r.opciones.filter(o => /^Practicar/.test(o)).length, 1, 'una sola práctica: ' + r.opciones.join(' / '));
    assert.strictEqual(await page.evaluate(() => document.querySelector('#leobotOptions .leobot-opt-btn').getAttribute('href') || ''), '', 'es botón');
    sinGuion(r);
    // otra pregunta del mismo tema: ya no repite lo personal ni la frase final
    const r2 = await preguntar(page, 'diferencia entre do y does');
    assert.ok(!/te está costando/.test(r2.texto), 'no se repite: ' + r2.texto);
    // un tema sin evidencia (1 fallo): respuesta normal con su práctica, sin decir que le cuesta
    const r3 = await preguntar(page, 'cuando uso since y for');
    assert.ok(!/costando/.test(r3.texto), r3.texto);
    assert.ok(r3.opciones.some(o => /^Practicar Since y for gratis/.test(o)), r3.opciones.join(' / '));
    assert.strictEqual(r3.rpc, 1, 'el perfil se pidió una sola vez');
    const ses = await page.evaluate(() => JSON.parse(sessionStorage.getItem('riso.perfil.v1') || 'null'));
    assert.ok(ses && ses.uid === 'u-gratis' && ses.p.difficulties.length === 2, 'guardado en la sesión');
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('seguimientos del tema: «¿y en negativo?», «dame otro ejemplo» y «pasado de go» -> «¿y en negativo?»', async () => {
    const { ctx, page, errores } = await abrir('gratis');
    await preguntar(page, 'explicame do y does');
    let r = await preguntar(page, '¿y en negativo?'); assert.ok(/don't/.test(r.texto) && /doesn't/.test(r.texto), r.texto);
    r = await preguntar(page, '¿y para preguntar?'); assert.ok(/do o does (?:al inicio|\+ sujeto)/i.test(r.texto), r.texto);
    r = await preguntar(page, 'dame otro ejemplo'); assert.ok(/otro ejemplo/i.test(r.texto) && /(Do|Does) /.test(r.texto), r.texto);
    r = await preguntar(page, 'el verbo to be'); r = await preguntar(page, 'y en pasado?'); assert.ok(/\bwas\b/.test(r.texto) && /\bwere\b/.test(r.texto), r.texto);
    r = await preguntar(page, 'pasado de go'); assert.ok(/went/.test(r.texto), r.texto);
    r = await preguntar(page, 'y en negativo?'); assert.ok(/I didn't go/.test(r.texto), r.texto);
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('«¿en qué estoy fallando?» y «me cuesta el do y el does» (no es un precio)', async () => {
    const { ctx, page, errores } = await abrir('gratis');
    let r = await preguntar(page, 'en que estoy fallando?'); assert.ok(/«Do y does»/.test(r.texto) && /5 de tus 8/.test(r.texto) && !/Since/.test(r.texto), r.texto);
    assert.strictEqual(r.opciones[0], 'Practicar Do y does gratis');
    r = await preguntar(page, 'me cuesta el do y el does'); assert.notStrictEqual(r.destino, 'pricing'); assert.ok(/does/i.test(r.texto), r.texto);
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('sin evidencia suficiente: respuesta normal (no inventa dificultades)', async () => {
    const { ctx, page } = await abrir('sinevidencia');
    const r = await preguntar(page, 'cuando uso do o does'); assert.ok(!/costando/.test(r.texto) && /práctica corta/.test(r.texto), r.texto);
    const r2 = await preguntar(page, 'en que estoy fallando'); assert.ok(/no veo un tema/.test(r2.texto), r2.texto);
    await ctx.close();
  });
  await test('visitante: sin perfil (0 llamadas), práctica gratis; con el límite de hoy usado, la clase', async () => {
    let { ctx, page } = await abrir('visitante');
    let r = await preguntar(page, 'cuando uso do o does');
    assert.ok(!/costando/.test(r.texto) && r.opciones[0] === 'Practicar Do y does gratis' && r.rpc === 0, r.texto + ' | ' + r.opciones + ' | rpc ' + r.rpc);
    r = await preguntar(page, 'en que estoy fallando'); assert.ok(/cuenta gratis/.test(r.texto) && r.opciones[0] === 'Crear mi cuenta gratis', r.texto);
    await ctx.close();
    ({ ctx, page } = await abrir('visitante', { limite: true }));
    r = await preguntar(page, 'cuando uso do o does');
    assert.ok(/ya usaste tus ejercicios gratis/.test(r.texto) && /^Repasar la clase/.test(r.opciones[0]), r.texto + ' | ' + r.opciones);
    await ctx.close();
  });
  await test('miembro: la práctica de su Plan (sin «gratis») y lo personal; si el perfil falla, responde igual', async () => {
    let { ctx, page, errores } = await abrir('miembro');
    let r = await preguntar(page, 'cuando uso do o does'); assert.ok(/te está costando/.test(r.texto) && r.opciones[0] === 'Practicar Do y does', r.texto + ' | ' + r.opciones);
    await ctx.close();
    ({ ctx, page, errores } = await abrir('falla'));
    r = await preguntar(page, 'cuando uso do o does'); assert.ok(!/costando/.test(r.texto) && /does/.test(r.texto) && /Practicar Do y does/.test(r.opciones[0]), r.texto);
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('Riso AI (miembro con IA): debajo de la explicación, lo personal y UNA práctica del tema', async () => {
    const { ctx, page, errores } = await abrir('ia');
    await page.evaluate(() => window.RisoAcademia.abrir()); await page.waitForSelector('.rsa textarea');
    const n = await page.locator('.rsa-m--ri').count();
    await page.fill('.rsa textarea', 'explicame do y does'); await page.press('.rsa textarea', 'Enter');
    await page.waitForFunction((n) => document.querySelectorAll('.rsa-m--ri').length > n && !document.querySelector('.rsa-pensando'), n, { timeout: 9000 });
    await page.waitForSelector('.rsa-m--ri [data-ai-next="practica-tema"]', { timeout: 5000 });
    const m = await page.evaluate(() => { const ms = document.querySelectorAll('.rsa-m--ri'), u = ms[ms.length - 1]; return { t: u.textContent, links: [...u.querySelectorAll('[data-ai-next="practica-tema"]')].map(a => [a.textContent, a.getAttribute('href')]) }; });
    assert.ok(/te está costando/.test(m.t) && /5 de tus 8/.test(m.t), m.t);
    assert.deepStrictEqual(m.links, [['Practicar Do y does', 'practica.html?skill=grammar&tema=do-does']]);
    assert.ok(!/—/.test(m.t));
    assert.strictEqual(await page.evaluate(() => window.__rpc.filter(f => f === 'my_learning_profile').length), 1);
    // «¿en qué estoy fallando?» en Riso AI: sin IA
    const n2 = await page.locator('.rsa-m--ri').count();
    await page.fill('.rsa textarea', 'que tema debo repasar'); await page.press('.rsa textarea', 'Enter');
    await page.waitForFunction((n) => document.querySelectorAll('.rsa-m--ri').length > n, n2, { timeout: 9000 });
    const t2 = await page.evaluate(() => { const ms = document.querySelectorAll('.rsa-m--ri'); return ms[ms.length - 1].textContent; });
    assert.ok(/«Do y does»/.test(t2), t2);
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('«Dilo tú» (pronunciación): apagado por defecto; encendido en privado escucha, compara y da un consejo fiable', async () => {
    let { ctx, page } = await abrir('visitante');
    let r = await preguntar(page, 'como se dice gracias');
    assert.ok(!r.opciones.some(o => /Dilo tú/.test(o)), 'apagado: ' + r.opciones);
    await ctx.close();
    ({ ctx, page } = await abrir('visitante', { pron: 'sank you' }));
    r = await preguntar(page, 'como se dice gracias');
    assert.ok(r.opciones.some(o => /Dilo tú/.test(o)), r.opciones.join(' / '));
    const n = await page.locator('.leobot-msg.bot').count();
    await page.locator('#leobotOptions .leobot-opt-btn', { hasText: 'Dilo tú' }).click();
    await page.waitForFunction((n) => /Te entendí/.test(Array.from(document.querySelectorAll('.leobot-msg.bot')).slice(n).map(x => x.textContent).join(' ')), n, { timeout: 8000 });
    const t = await page.evaluate((n) => Array.from(document.querySelectorAll('.leobot-msg.bot')).slice(n).map(x => x.textContent).join(' || '), n);
    assert.ok(/Riso AI no guarda tu voz/.test(t) && /«thank»/.test(t) && /entre los dientes/.test(t) && !/perfect/i.test(t) && !/—/.test(t), t);
    await ctx.close();
  });
  await test('meta (8 dic): apagado por defecto (experimento 4): no guarda el objetivo', async () => {
    const { ctx, page, errores } = await abrir('gratis');
    await preguntar(page, 'quiero ingles para el trabajo');
    await page.waitForTimeout(800);
    assert.ok(!(await page.evaluate(() => window.__rpc.includes('set_mi_objetivo'))), 'apagado: no debe guardar');
    assert.deepStrictEqual(errores, []);
    await ctx.close();
  });
  await test('meta (8 dic): encendido en privado, con sesión guarda el objetivo con set_mi_objetivo y lo usa en «¿qué practico hoy?»', async () => {
    const { ctx, page, errores } = await abrir('gratis');
    await page.evaluate(() => localStorage.setItem('riso.meta', '1'));
    await preguntar(page, 'quiero ingles para el trabajo');
    await page.waitForFunction(() => window.__rpc.includes('set_mi_objetivo'), null, { timeout: 5000 });
    await page.waitForFunction(() => /Anoté en tu perfil que quieres el inglés para el trabajo/.test(document.getElementById('leobotBody').textContent), null, { timeout: 5000 });
    const r2 = await preguntar(page, '¿Qué practico hoy?');
    assert.ok(r2.opciones.some(o => /^Para tu meta \(trabajo\): entrevista en inglés$/.test(o)), r2.opciones.join(' / '));
    assert.deepStrictEqual(errores, []);
    await ctx.close();
  });
  await test('meta (8 dic): sin sesión no se guarda nada', async () => {
    const { ctx, page, errores } = await abrir('visitante');
    await preguntar(page, 'quiero ingles para el trabajo');
    await page.waitForTimeout(800);
    assert.ok(!(await page.evaluate(() => window.__rpc.includes('set_mi_objetivo'))), 'no debe llamar a set_mi_objetivo');
    assert.ok(!(await page.evaluate(() => /Anoté en tu perfil/.test(document.getElementById('leobotBody').textContent))));
    assert.deepStrictEqual(errores, []);
    await ctx.close();
  });
  // ---- La conversación (riso/riso-charla.js, 22 dic 2026) ----
  await test('charla: mini práctica con botones, comprobación y otro ejercicio', async () => {
    const { ctx, page, errores } = await abrir('visitante');
    let r = await preguntar(page, 'ponme un ejercicio de was y were'); assert.deepStrictEqual(r.opciones.slice(0, 2), ['was', 'were'], r.opciones.join(' / ')); assert.ok(/___/.test(r.texto), r.texto); sinGuion(r);
    await page.click('#leobotOptions .leobot-opt-btn >> nth=0'); await page.waitForFunction(() => /¡(Bien|Eso es|Correcto)!|Casi\. Va/.test(document.getElementById('leobotBody').textContent), null, { timeout: 5000 });
    await page.waitForFunction(() => /Otro ejercicio/.test(document.getElementById('leobotOptions').textContent)); await page.click('#leobotOptions .leobot-opt-btn >> text=Otro ejercicio');
    await page.waitForFunction(() => (document.getElementById('leobotBody').textContent.match(/___/g) || []).length >= 2, null, { timeout: 5000 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('charla: sin membresía, 3 ejercicios del chat al día; las preguntas siguen sin límite', async () => {
    const { ctx, page, errores } = await abrir('visitante'); let r;
    for (let i = 0; i < 3; i++) { r = await preguntar(page, 'ponme un ejercicio de presente simple'); assert.ok(/___/.test(r.texto), i + ' ' + r.texto); }
    r = await preguntar(page, 'ponme otro ejercicio de presente simple'); assert.ok(/ya hicimos los 3/.test(r.texto) && r.opciones.some(o => /Practicar gratis/.test(o)), r.texto); r = await preguntar(page, 'cuando uso do y does'); assert.ok(/does/i.test(r.texto));
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('charla: ejercicio según los errores reales; sin datos no los inventa', async () => {
    let { ctx, page, errores } = await abrir('gratis');
    let r = await preguntar(page, 'hazme un ejercicio de mis errores'); assert.ok(/«Do y does» fallaste 5 de 8/.test(r.texto) && /___/.test(r.texto), r.texto); assert.ok(r.opciones.indexOf('does') >= 0, r.opciones.join(' / ')); assert.deepStrictEqual(errores, []); await ctx.close();
    ({ ctx, page, errores } = await abrir('sinevidencia')); r = await preguntar(page, 'hazme un ejercicio de mis errores'); assert.ok(!/fallaste/.test(r.texto) && /no veo un tema/.test(r.texto), r.texto); await ctx.close();
  });
  await test('charla: breve primero y «dime más»; volver al tema anterior; la memoria se borra al olvidar', async () => {
    const { ctx, page, errores } = await abrir('visitante');
    let r = await preguntar(page, 'cuando le pongo ese al verbo'); assert.ok(r.opciones.indexOf('Dime más') >= 0 && r.texto.length < 620, r.texto + r.opciones);
    r = await preguntar(page, 'dime mas'); assert.ok(/does o doesn't/.test(r.texto), r.texto);
    await preguntar(page, 'diferencia entre much y many'); r = await preguntar(page, 'volvamos al tema anterior'); assert.ok(/^Volvemos a eso/.test(r.texto) && /tercera persona/.test(r.texto), r.texto);
    await page.evaluate(() => LeoBotAPI.olvidar()); r = await preguntar(page, 'volvamos al tema anterior'); assert.ok(!/tercera persona/.test(r.texto), r.texto);
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await test('charla: diálogo publicado y su práctica guiada', async () => {
    const { ctx, page, errores } = await abrir('visitante');
    const r = await preguntar(page, 'dame un dialogo corto en un hotel'); assert.ok(/A: Good evening/.test(r.texto) && /B: /.test(r.texto), r.texto); assert.strictEqual(r.opciones[0], 'Practicar esta conversación');
    await page.click('#leobotOptions .leobot-opt-btn >> nth=0'); await page.waitForTimeout(2500); const t = await page.evaluate(() => document.getElementById('leobotBody').textContent); assert.ok(!/no te puedo ayudar|no tengo una respuesta/.test(t), t.slice(-400));
    assert.deepStrictEqual(errores, []); await ctx.close();
  });
  await browser.close(); srv.close();
  console.log(ok + ' ok, ' + fail + ' fallos'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
