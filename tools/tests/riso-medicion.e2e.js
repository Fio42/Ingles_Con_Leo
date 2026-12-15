#!/usr/bin/env node
/* Riso: medición sin IA y «¿Te ayudó?» (15 dic 2026). Navegador real con los archivos del sitio y Supabase simulado.
   Comprueba: cada respuesta llama a riso_contar (sin texto); las respuestas de inglés y de temas muestran «¿Te ayudó?»
   y las de la ayuda oficial (precios) no; 👎 manda pregunta y respuesta a riso_valorar y 👍 no manda texto; una sola
   valoración por respuesta; sin desbordes en 320, 360, 390 y 1280 px; 0 llamadas a la IA.
   Uso: node tools/tests/riso-medicion.e2e.js [--capturas carpeta] */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
let chromium; try { chromium = require('playwright').chromium; } catch (e) { require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
const capt = (() => { const i = process.argv.indexOf('--capturas'); return i > 0 ? process.argv[i + 1] : null; })();
function pagina(oscuro) {
  return `<!doctype html><html lang="es"${oscuro ? '' : ' data-theme="light"'}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/chatbot.css"></head><body>
<header><button type="button" id="v2Help">?</button></header><main style="padding:20px"><h1>Prueba</h1></main>
<script>const SUPABASE_URL = 'https://x.supabase.co'; const SUPABASE_ANON_KEY = 'sb_publishable_prueba';
var GUEST_EXERCISE_LIMIT = 3, FREE_USER_DAILY_LIMIT = 6; window.__ga = []; window.gtag = function(){ window.__ga.push(Array.prototype.slice.call(arguments)); };</script>
<script src="/chatbot.js"></script></body></html>`;
}
function serve() { return new Promise(res => { const srv = http.createServer((req, rsp) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.startsWith('/__p/')) { rsp.writeHead(200, { 'content-type': 'text/html' }); return rsp.end(pagina(u.slice(5) === 'oscuro')); }
  const p = path.join(root, u); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
  rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(rsp); }).listen(0, '127.0.0.1', () => res(srv)); }); }
(async () => {
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox'] });
  let ok = 0;
  const t = (nombre, cond) => { assert.ok(cond, nombre); ok++; console.log('  ✓ ' + nombre); };
  for (const [w, h, tema] of [[320, 640, 'claro'], [360, 740, 'oscuro'], [390, 844, 'claro'], [1280, 800, 'oscuro']]) {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: w, height: h } }, w < 500 ? { isMobile: true, hasTouch: true } : {}));
    const red = [];
    await ctx.route('https://x.supabase.co/**', r => { const u = new URL(r.request().url()); red.push({ path: u.pathname, body: r.request().postData() || '' }); r.fulfill({ status: 200, contentType: 'application/json', body: u.pathname.endsWith('riso_valorar') ? '"ok"' : 'true' }); });
    await ctx.route(/googletagmanager|connect\.facebook|jsdelivr|unpkg|accounts\.google|gstatic|fonts\.googleapis/, r => r.abort());
    const page = await ctx.newPage(); const errores = []; page.on('pageerror', e => errores.push(e.message));
    page.on('request', rq => { if (process.env.DBG && /supabase/.test(rq.url())) console.log('REQ', rq.url(), (rq.postData() || '').slice(0, 200)); });
    page.on('console', m => { if (process.env.DBG) console.log('CONSOLE', m.text().slice(0, 200)); });
    await page.goto(base + '/__p/' + tema); await page.waitForSelector('#leobotFab'); await page.click('#leobotFab'); await page.waitForSelector('#leobotPanel.open');
    await page.evaluate(() => { try { sessionStorage.setItem('riso_invitacion_v1', '1'); } catch (e) {} });
    async function preguntar(q) { const n = await page.locator('.leobot-msg.bot').count(); await page.fill('#leobotInput', q); await page.press('#leobotInput', 'Enter');
      await page.waitForFunction(n => document.querySelectorAll('.leobot-msg.bot').length > n && !document.getElementById('leobotTyping'), n, { timeout: 15000 }); await page.waitForTimeout(300); }
    console.log(w + ' px (' + tema + ')');
    await preguntar('como se dice vaso');
    const esperar = async f => { for (let i = 0; i < 120 && !f(); i++) await page.waitForTimeout(50); };
    await esperar(() => red.some(x => x.path.endsWith('/rpc/riso_contar')));
    t('riso_contar llamado sin texto', red.some(x => x.path.endsWith('/rpc/riso_contar') && /"p_resultado":"tutor"/.test(x.body) && !/vaso/.test(x.body)));
    t('«¿Te ayudó?» visible bajo la respuesta de inglés', await page.locator('.riso-voto').last().isVisible());
    const caja = await page.locator('.riso-voto button').first().boundingBox();
    t('botones de al menos 34 px', caja && caja.width >= 34 && caja.height >= 34);
    const desborde = await page.evaluate(() => { const p = document.getElementById('leobotPanel'); const r = p.getBoundingClientRect(); return [...p.querySelectorAll('.riso-voto, .riso-voto *')].some(e => { const b = e.getBoundingClientRect(); return b.right > r.right + 1 || b.left < r.left - 1; }) || document.documentElement.scrollWidth > innerWidth; });
    t('sin desborde horizontal', !desborde);
    if (capt) { fs.mkdirSync(capt, { recursive: true }); await page.evaluate(() => { const m = document.querySelector('.leobot-msg.bot'); if (m && m.parentNode) m.parentNode.scrollTop = 1e6; }); await page.waitForTimeout(200); await page.screenshot({ path: path.join(capt, 'riso-voto-' + w + '-' + tema + '.png') }); }
    await page.locator('.riso-voto').last().locator('button[data-v="-1"]').click();
    await esperar(() => red.some(x => x.path.endsWith('/rpc/riso_valorar')));
    const v = red.filter(x => x.path.endsWith('/rpc/riso_valorar'));
    t('👎 manda pregunta y respuesta', v.length === 1 && /"p_voto":-1/.test(v[0].body) && /vaso/.test(v[0].body) && /glass/.test(v[0].body));
    t('gracias tras votar y sin botones', /revisará/.test(await page.locator('.riso-voto').last().textContent()) && (await page.locator('.riso-voto').last().locator('button').count()) === 0);
    await preguntar('cual es la diferencia entre say y tell');
    await page.locator('.riso-voto').last().locator('button[data-v="1"]').click(); await esperar(() => red.filter(x => x.path.endsWith('/rpc/riso_valorar')).length > 1);
    const v2 = red.filter(x => x.path.endsWith('/rpc/riso_valorar'));
    t('👍 no manda texto', v2.length === 2 && /"p_voto":1/.test(v2[1].body) && /"p_pregunta":""/.test(v2[1].body));
    const votosAntes = await page.locator('.riso-voto').count();
    await preguntar('cuanto cuesta la membresia');
    t('respuesta oficial (precios) sin «¿Te ayudó?»', (await page.locator('.riso-voto').count()) === votosAntes);
    t('0 llamadas a la IA', !red.some(x => x.path.endsWith('/leo-ai')));
    t('sin errores JS', errores.length === 0);
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log('riso-medicion: ' + ok + ' comprobaciones OK');
})().catch(e => { console.error('FALLA: ' + e.message); process.exit(1); });
