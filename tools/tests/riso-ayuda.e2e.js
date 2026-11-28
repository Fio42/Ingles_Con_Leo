#!/usr/bin/env node
/* Riso como único asistente: la ayuda de siempre (chatbot.js: árbol oficial, contacto y reportes, sin IA) se presenta como
   Riso cuando Riso está activo; las consultas de cuenta, precios o problemas se responden con esa ayuda oficial (0 llamadas
   a Gemma); desde la ayuda se abre el chat de inglés. Sin Riso, la ayuda queda exactamente igual (LeoBot).
   Navegador real (Playwright) con los archivos reales; el servidor se simula. */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
let chromium; try { chromium = require('playwright').chromium; } catch (e) { console.log('omitida: falta playwright'); process.exit(0); }
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
const pagina = (conChatbot) => `<!doctype html><html><head><meta charset="utf-8"></head><body>
<header><button type="button" id="v2Help" aria-label="Ayuda: abrir LeoBot">?</button></header><main id="m"></main>
<script>
window.SUPABASE_URL = 'https://x.supabase.co'; window.__pedidos = [];
window.LeoBackend = { isConfigured: () => true, getSession: () => Promise.resolve({ access_token: 't', user: { id: 'u-a' } }),
  getClient: () => ({ rpc: () => Promise.resolve({ data: true, error: null }) }), isMember: () => Promise.resolve(true),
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
  const errores = [];
  async function abrirPagina(html, riso) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.route('https://x.supabase.co/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, riso: riso ? { enabled: true, pilot: true, member: true, usadas: 0, cupo: 60 } : { enabled: false } }) }));
    const page = await ctx.newPage(); page.on('pageerror', e => errores.push(e.message));
    await page.goto(base + html);
    await page.evaluate(() => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = '/riso/riso-academia.js'; s.onload = ok; s.onerror = mal; document.body.appendChild(s); }));
    if (riso) await page.waitForFunction(() => window.__risoActivo === true, null, { timeout: 5000 }); else await page.waitForTimeout(800);
    await page.waitForTimeout(300);
    return { page, ctx };
  }
  const pregunta = async (page, t) => { await page.evaluate(t => { const q = document.querySelector('.rsa textarea'); q.value = t; q.dispatchEvent(new Event('input')); document.querySelector('.rsa form').requestSubmit(); }, t); await page.waitForTimeout(700); };

  await test('una sola identidad: el botón de ayuda y la ayuda oficial se presentan como Riso (sin un segundo botón)', async () => {
    const { page, ctx } = await abrirPagina('/con.html', true);
    assert.strictEqual(await page.getAttribute('#v2Help', 'aria-label'), 'Ayuda: abrir a Riso');
    assert.strictEqual(await page.$('#risoTop'), null);
    await page.click('#v2Help'); await page.waitForTimeout(500);
    assert.strictEqual(await page.textContent('.leobot-header-name'), 'Riso');
    assert.strictEqual(await page.textContent('.leobot-header-sub'), 'El asistente de Inglés con Leo');
    assert.ok(/riso-neutro/.test(await page.innerHTML('#leobotHeaderAvatar')));
    await ctx.close();
  });
  await test('«¿Cuánto cuesta la membresía?»: respuesta oficial de precios (árbol de siempre), 0 llamadas a la IA', async () => {
    const { page, ctx } = await abrirPagina('/con.html', true);
    await page.evaluate(() => RisoAcademia.abrir()); await page.waitForTimeout(400);
    await pregunta(page, '¿Cuánto cuesta la membresía?');
    const btn = await page.$('.rsa-ref--btn'); assert.ok(btn, 'botón a la ayuda oficial');
    assert.strictEqual(await btn.textContent(), 'Ver precios y formas de pago');
    await btn.click(); await page.waitForTimeout(900);
    const cuerpo = await page.textContent('#leobotBody');
    assert.ok(/\$2 USD al mes/.test(cuerpo) && /\$20 USD al año/.test(cuerpo), 'el precio sale del árbol oficial: ' + cuerpo.slice(-160));
    assert.strictEqual(await page.evaluate(() => window.__pedidos.length), 0);
    await ctx.close();
  });
  await test('cancelar, cuenta, cobro: al formulario de contacto (personas), sin pedir contraseñas ni datos de tarjeta', async () => {
    const { page, ctx } = await abrirPagina('/con.html', true);
    await page.evaluate(() => RisoAcademia.abrir()); await page.waitForTimeout(400);
    for (const q of ['¿Cómo cancelo mi membresía?', 'No puedo entrar a mi cuenta', 'Me cobraron dos veces']) {
      await pregunta(page, q); await page.waitForTimeout(1600);
    }
    const t = await page.textContent('.rsa__msgs');
    assert.strictEqual((t.match(/Escribir a Soporte/g) || []).length, 3, t.slice(-300));
    assert.ok(/No compartas contraseñas ni datos de tarjeta/.test(t));
    assert.strictEqual(await page.evaluate(() => window.__pedidos.length), 0);
    await ctx.close();
  });
  await test('«Encontré un error»: el formulario de reportes de siempre', async () => {
    const { page, ctx } = await abrirPagina('/con.html', true);
    await page.evaluate(() => RisoAcademia.abrir()); await page.waitForTimeout(400);
    await pregunta(page, 'Encontré un error en la página');
    await page.click('.rsa-ref--btn'); await page.waitForTimeout(900);
    assert.ok(await page.$('#leobotOptions textarea, #leobotOptions .leobot-textarea, #leobotPanel textarea'), 'formulario de reporte');
    await ctx.close();
  });
  await test('desde la ayuda: «Tengo una duda de inglés» abre el chat de Riso', async () => {
    const { page, ctx } = await abrirPagina('/con.html', true);
    await page.click('#v2Help'); await page.waitForTimeout(600);
    const opt = await page.$('text=Tengo una duda de inglés'); assert.ok(opt);
    await opt.click(); await page.waitForTimeout(600);
    assert.strictEqual(await page.evaluate(() => document.querySelector('.rsa').hidden), false);
    await ctx.close();
  });
  await test('academia (sin chatbot.js en la página): el botón de ayuda carga la ayuda oficial al tocarlo', async () => {
    const { page, ctx } = await abrirPagina('/sin.html', true);
    assert.strictEqual(await page.evaluate(() => !!window.LeoBotAPI), false);
    await page.click('#v2Help'); await page.waitForFunction(() => document.querySelector('#leobotPanel.open'), null, { timeout: 5000 });
    assert.strictEqual(await page.textContent('.leobot-header-name'), 'Riso');
    await ctx.close();
  });
  await test('cuentas sin el chat de Riso: la misma ayuda de siempre, con la identidad Riso y sin la opción de chat', async () => {
    const { page, ctx } = await abrirPagina('/con.html', false);
    await page.click('#v2Help'); await page.waitForTimeout(600);
    assert.strictEqual(await page.textContent('.leobot-header-name'), 'Riso');
    assert.ok(/Explícame esta página/.test(await page.textContent('#leobotOptions')), 'el árbol de siempre');
    assert.strictEqual(await page.$('text=Tengo una duda de inglés'), null);
    await ctx.close();
  });
  await test('sin errores de JavaScript', async () => { assert.deepStrictEqual(errores, []); });
  await browser.close(); srv.close(); console.log('\n' + ok + ' ok, ' + fail + ' fallos'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
