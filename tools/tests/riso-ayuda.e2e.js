#!/usr/bin/env node
/* Riso como único asistente: la ayuda de siempre (chatbot.js: árbol oficial, contacto y reportes, sin IA) se presenta como
   Riso cuando Riso está activo; las consultas de cuenta, precios o problemas se responden con esa ayuda oficial (0 llamadas
   a Gemma); desde la ayuda se abre el chat de inglés. Sin Riso, la ayuda queda exactamente igual (LeoBot).
   Navegador real (Playwright) con los archivos reales; el servidor se simula. */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
let chromium; try { chromium = require('playwright').chromium; } catch (e) { require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
const pagina = (conChatbot) => `<!doctype html><html><head><meta charset="utf-8"></head><body>
<header><button type="button" id="v2Help" aria-label="Ayuda: abrir LeoBot">?</button></header><main id="m"></main>
<script>
window.SUPABASE_URL = 'https://x.supabase.co'; window.__pedidos = [];
window.LeoBackend = { isConfigured: () => true, getSession: () => Promise.resolve({ access_token: 't', user: { id: 'u-a' } }),
  getClient: () => ({ rpc: () => Promise.resolve({ data: true, error: null }) }), isMember: () => Promise.resolve(true),
  getMemberProfile: () => Promise.resolve({ is_member: true }), submitLeobotReport: (r) => { (window.__reportes = window.__reportes || []).push(r); return Promise.resolve({ ok: true }); },
  askLeoAI: (b) => { window.__pedidos.push(b); return Promise.resolve({ ok: true, answer: { texto: 'ia', ejemplo_en: '', ejemplo_es: '' } }); } };
document.getElementById('v2Help').addEventListener('click', () => { const f = document.getElementById('leobotFab'); if (f) f.click(); });
</script>${conChatbot ? '<script src="/chatbot.js"></script>' : ''}</body></html>`;
function serve() { return new Promise(res => { const srv = http.createServer((req, rsp) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/con.html' || u === '/sin.html') { rsp.writeHead(200, { 'content-type': 'text/html' }); return rsp.end(pagina(u === '/con.html')); }
  const p = path.join(root, u); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
  rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(rsp); }).listen(0, '127.0.0.1', () => res(srv)); }); }
let ok = 0, fail = 0; async function test(n, fn) { try { await fn(); ok++; console.log('  ok   ' + n); } catch (e) { fail++; console.log('  FAIL ' + n + '\n       ' + String(e.message).split('\n')[0]); } }
(async () => {
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox'] });
  const errores = [], cuerpos = [];
  const alModelo = () => cuerpos.filter(b => /"pregunta"|"question"|"messages"/.test(b)).length + 0;
  async function abrirPagina(html, riso) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.route('https://x.supabase.co/**', r => (cuerpos.push(r.request().postData() || ''), r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, riso: riso ? { enabled: true, pilot: true, member: true, usadas: 0, cupo: 60 } : { enabled: false } }) })));
    const page = await ctx.newPage(); page.on('pageerror', e => errores.push(e.message));
    await page.goto(base + html);
    await page.evaluate(() => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = '/riso/riso-academia.js'; s.onload = ok; s.onerror = mal; document.body.appendChild(s); }));
    if (riso) await page.waitForFunction(() => window.__risoActivo === true, null, { timeout: 5000 }); else await page.waitForTimeout(800);
    await page.waitForTimeout(300);
    return { page, ctx };
  }
  const pregunta = async (page, t) => { await page.evaluate(t => { const q = document.querySelector('.rsa textarea'); q.value = t; q.dispatchEvent(new Event('input')); document.querySelector('.rsa form').requestSubmit(); }, t); await page.waitForTimeout(700); };

  const ultimo = (page) => page.evaluate(() => { const ms = document.querySelectorAll('.rsa__msgs .rsa-m--ri'); return ms[ms.length - 1].textContent; });
  const abierto = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); return !!(e && !e.hidden && (e.classList.contains('open') || s === '.rsa')); }, sel);

  await test('un solo asistente: el botón de ayuda abre el panel de Riso, no un menú aparte', async () => {
    const { page, ctx } = await abrirPagina('/con.html', true);
    assert.strictEqual(await page.getAttribute('#v2Help', 'aria-label'), 'Ayuda: abrir a Riso AI');
    assert.strictEqual(await page.$('#risoTop'), null);
    await page.click('#v2Help'); await page.waitForTimeout(600);
    assert.strictEqual(await abierto(page, '.rsa'), true, 'panel de Riso');
    assert.strictEqual(await abierto(page, '#leobotPanel'), false, 'sin el menú de LeoBot');
    const chips = await page.textContent('.rsa__chips');
    for (const c of ['Explícame esta página', 'Precios y pagos', 'Reportar un problema', 'Hablar con Soporte', '¿Cuándo uso do y does?']) assert.ok(chips.includes(c), c);
    await ctx.close();
  });
  await test('«¿Cuánto cuesta la membresía?»: Riso responde con el precio oficial ahí mismo, 0 llamadas a la IA', async () => {
    const { page, ctx } = await abrirPagina('/con.html', true); const antes = cuerpos.length;
    await page.click('#v2Help'); await page.waitForTimeout(500);
    await pregunta(page, '¿Cuánto cuesta la membresía?'); await page.waitForTimeout(600);
    const t = await ultimo(page);
    assert.ok(/\$2 USD al mes/.test(t) && /\$20 USD al año/.test(t) && /PayPal/.test(t), t.slice(0, 200));
    assert.ok(await page.evaluate(() => document.querySelectorAll('.rsa__msgs .rsa-m--ri:last-child .rsa-oficial .rsa-ref').length >= 1), 'opciones oficiales (las de su tipo de cuenta)');
    assert.strictEqual(await abierto(page, '#leobotPanel'), false);
    assert.strictEqual(await page.evaluate(() => window.__pedidos.length), 0);
    assert.strictEqual(cuerpos.slice(antes).filter(b => /preguntar|riso_chat|"q"/.test(b)).length, 0, 'nada al modelo');
    await ctx.close();
  });
  await test('«Tengo un problema con mi pago»: el flujo de Soporte (formulario de contacto de siempre), sin inventar estados de pago', async () => {
    const { page, ctx } = await abrirPagina('/con.html', true);
    await page.click('#v2Help'); await page.waitForTimeout(500);
    await pregunta(page, 'Tengo un problema con mi pago'); await page.waitForTimeout(600);
    const t = await ultimo(page);
    assert.ok(/no puedo ver ni cambiar pagos/.test(t) && /No compartas contraseñas ni datos de tarjeta/.test(t), t);
    await page.click('.rsa__msgs .rsa-m--ri:last-child >> text=Escribir a Soporte'); await page.waitForTimeout(900);
    assert.ok(await page.$('.rsa .rsa-form .leobot-textarea'), 'formulario de contacto dentro del panel de Riso');
    assert.strictEqual(await abierto(page, '#leobotPanel'), false, 'sin la ventana de LeoBot');
    await page.fill('.rsa .rsa-form .leobot-textarea', 'No se acreditó mi pago de ayer.');
    await page.fill('.rsa .rsa-form .leobot-input', 'alumno@ejemplo.com');
    await page.click('.rsa .rsa-form .leobot-form-send'); await page.waitForTimeout(900);
    const rep = await page.evaluate(() => window.__reportes || []);
    assert.strictEqual(rep.length, 1, 'un envío por el mecanismo de siempre (submitLeobotReport)');
    assert.ok(/Mensaje enviado/.test(await ultimo(page)), 'confirmación oficial');
    assert.strictEqual(await page.$('.rsa .rsa-form'), null, 'el formulario se cierra');
    assert.strictEqual(await page.evaluate(() => window.__pedidos.length), 0);
    await ctx.close();
  });
  await test('cancelar: el procedimiento oficial (términos), con contacto humano; cuenta y cobro, a Soporte', async () => {
    const { page, ctx } = await abrirPagina('/con.html', true);
    await page.click('#v2Help'); await page.waitForTimeout(500);
    await pregunta(page, '¿Cómo cancelo mi membresía?'); await page.waitForTimeout(600);
    let t = await ultimo(page);
    assert.ok(/hola@inglesconleo\.com/.test(t) && /conservas el acceso/.test(t) && /política de cancelación/.test(t), t);
    for (const q of ['No puedo entrar a mi cuenta', 'Me cobraron dos veces']) { await pregunta(page, q); await page.waitForTimeout(1600); }
    t = await page.textContent('.rsa__msgs');
    // dic 2026: «No puedo entrar a mi cuenta» ya tiene su respuesta oficial propia (acceso), con su botón «Hablar con Soporte».
    assert.strictEqual((t.match(/Escribir a Soporte/g) || []).length, 2, t.slice(-300)); assert.ok(/Olvidaste tu contraseña/.test(t) && /Hablar con Soporte/.test(t), t.slice(-400));
    assert.strictEqual(await page.evaluate(() => window.__pedidos.length), 0);
    await ctx.close();
  });
  await test('«Encontré un error en un ejercicio»: el formulario de reportes de siempre', async () => {
    const { page, ctx } = await abrirPagina('/con.html', true);
    await page.click('#v2Help'); await page.waitForTimeout(500);
    await pregunta(page, 'Encontré un error en un ejercicio'); await page.waitForTimeout(600);
    await page.click('text=Abrir el formulario de reportes'); await page.waitForTimeout(900);
    assert.ok(await page.$('.rsa .rsa-form .leobot-form select'), 'formulario de reporte completo, dentro del panel');
    assert.strictEqual(await abierto(page, '#leobotPanel'), false);
    await page.selectOption('.rsa .rsa-form select', { index: 1 });
    await page.fill('.rsa .rsa-form .leobot-textarea', 'La opción correcta no se marca en el ejercicio 3.');
    await page.click('.rsa .rsa-form .leobot-form-send'); await page.waitForTimeout(900);
    const rep = await page.evaluate(() => window.__reportes || []);
    assert.strictEqual(rep.length, 1); assert.strictEqual(rep[0].type, 'bug');
    assert.ok(/recibí tu reporte/.test(await ultimo(page)));
    // y luego, en la misma conversación, una duda de inglés
    await pregunta(page, '¿Cuándo utilizo did?'); await page.waitForTimeout(1500);
    assert.strictEqual(await page.evaluate(() => !!document.querySelector('.rsa__msgs .rsa-m--ri:last-child .rsa-oficial')), false);
    await ctx.close();
  });
  await test('la misma conversación pasa de cuenta a inglés; «pago» como palabra de inglés no es Soporte', async () => {
    const { page, ctx } = await abrirPagina('/con.html', true);
    await page.click('#v2Help'); await page.waitForTimeout(500);
    await pregunta(page, '¿Cuánto cuesta la membresía?'); await page.waitForTimeout(600);
    for (const q of ['¿Cuándo utilizo did?', '¿Cómo se dice pago en inglés?', 'Encontré un error en mi frase, ¿por qué está mal?']) {
      await pregunta(page, q); await page.waitForTimeout(1700);
      const ofi = await page.evaluate(() => { const ms = document.querySelectorAll('.rsa__msgs .rsa-m--ri'); return !!ms[ms.length - 1].querySelector('.rsa-oficial'); });
      assert.strictEqual(ofi, false, q + ' no es Soporte');
    }
    const msgs = await page.$$eval('.rsa__msgs .rsa-m--al', a => a.map(x => x.textContent));
    assert.deepStrictEqual(msgs, ['¿Cuánto cuesta la membresía?', '¿Cuándo utilizo did?', '¿Cómo se dice pago en inglés?', 'Encontré un error en mi frase, ¿por qué está mal?']);
    await ctx.close();
  });
  await test('ambigua («pago»): pregunta breve con dos salidas, sin IA', async () => {
    const { page, ctx } = await abrirPagina('/con.html', true);
    await page.click('#v2Help'); await page.waitForTimeout(500);
    await pregunta(page, 'pago'); await page.waitForTimeout(400);
    assert.ok(/membresía o tus pagos, o quieres saber cómo se dice «pago» en inglés/.test(await ultimo(page)));
    await page.click('text=Mi membresía o mis pagos'); await page.waitForTimeout(700);
    assert.ok(/\$2 USD al mes/.test(await ultimo(page)));
    assert.strictEqual(await page.evaluate(() => window.__pedidos.length), 0);
    await ctx.close();
  });
  await test('accesos rápidos: «Precios y pagos» y «Explícame esta página» responden en el panel; «Reportar un problema» abre el formulario', async () => {
    const { page, ctx } = await abrirPagina('/con.html', true);
    await page.click('#v2Help'); await page.waitForTimeout(500);
    await page.click('.rsa__chips >> text=Precios y pagos'); await page.waitForTimeout(700);
    assert.ok(/\$2 USD al mes/.test(await ultimo(page)));
    await page.click('.rsa__chips >> text=Explícame esta página'); await page.waitForTimeout(700);
    assert.ok((await ultimo(page)).length > 30);
    await page.click('.rsa__chips >> text=Reportar un problema'); await page.waitForTimeout(900);
    assert.ok(await page.$('.rsa .rsa-form .leobot-form'));
    await page.click('.rsa >> text=Ahora no'); await page.waitForTimeout(300);
    assert.strictEqual(await page.$('.rsa .rsa-form'), null, '«Ahora no» lo cierra sin enviar');
    await ctx.close();
  });
  await test('academia (sin chatbot.js en la página): el botón de ayuda abre a Riso; la ayuda oficial se carga solo al necesitarla', async () => {
    const { page, ctx } = await abrirPagina('/sin.html', true);
    await page.click('#v2Help'); await page.waitForTimeout(600);
    assert.strictEqual(await abierto(page, '.rsa'), true);
    assert.strictEqual(await page.evaluate(() => !!window.LeoBotAPI), false, 'todavía no se carga');
    await pregunta(page, '¿Qué incluye la membresía?'); await page.waitForFunction(() => /Riso|Diagnóstico|diagnóstico/.test((document.querySelector('.rsa__msgs .rsa-m--ri:last-child') || {}).textContent || ''), null, { timeout: 5000 });
    assert.strictEqual(await page.evaluate(() => !!window.LeoBotAPI), true);
    assert.strictEqual(await abierto(page, '#leobotPanel'), false);
    await ctx.close();
  });
  await test('cuentas sin el chat de Riso: la misma ayuda de siempre, con la identidad Riso AI y sin la opción de chat', async () => {
    const { page, ctx } = await abrirPagina('/con.html', false);
    await page.click('#v2Help'); await page.waitForTimeout(600);
    assert.strictEqual(await page.textContent('.leobot-header-name'), 'Riso AI');   // 3 dic 2026: «para todo es Riso AI» (Leo)
    assert.ok(/Explícame esta página/.test(await page.textContent('#leobotOptions')), 'el árbol de siempre');
    assert.strictEqual(await page.$('text=Tengo una duda de inglés'), null);
    await ctx.close();
  });
  await test('una respuesta que no cabe se ve desde su comienzo, no desde el final', async () => {
    const { page, ctx } = await abrirPagina('/con.html', true); await page.setViewportSize({ width: 360, height: 430 });
    await page.click('#v2Help'); await page.waitForTimeout(500); await pregunta(page, '¿Cuánto cuesta la membresía?'); await page.waitForTimeout(700);
    const g = await page.evaluate(() => { const c = document.querySelector('.rsa__msgs'), m = [...c.querySelectorAll('.rsa-m--ri:not(.rsa-m--ops)')].pop(); return { arriba: m.getBoundingClientRect().top - c.getBoundingClientRect().top, cabe: m.offsetHeight < c.clientHeight, alto: c.clientHeight }; });
    assert.ok(!g.cabe && g.arriba >= -6 && g.arriba < g.alto, JSON.stringify(g)); await ctx.close();
  });
  await test('sin errores de JavaScript', async () => { assert.deepStrictEqual(errores, []); });
  await browser.close(); srv.close(); console.log('\n' + ok + ' ok, ' + fail + ' fallos'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
