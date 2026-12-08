#!/usr/bin/env node
/* Del resultado del test de nivel a la primera pregunta (8 dic 2026). Visitante sin cuenta, sin red.
   1) Con el interruptor APAGADO (estado publicado), los botones del resultado siguen igual (practica.html?level=X).
   2) Con el interruptor ENCENDIDO (copia temporal de la página), el botón principal lleva a practica.html?level=X&empezar=1,
      la práctica abre en ese nivel y la primera pregunta queda a la vista (sin elegir nada ni bajar a mano),
      y las tarjetas de nivel siguen disponibles para cambiar.
   Corre con:  NODE_PATH=$(npm root -g) node tools/tests/test-nivel-a-practica.e2e.js */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
let chromium; try{ chromium = require('playwright').chromium; }catch(e){ require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
const PAGINA = 'test-de-nivel-de-ingles.html';
const encendida = fs.readFileSync(path.join(root, PAGINA), 'utf8').replace('var LT_EMPEZAR_DIRECTO = false;', 'var LT_EMPEZAR_DIRECTO = true;');
const srv = http.createServer((req, rsp) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if(url === '/__test-encendido.html'){ rsp.writeHead(200, { 'content-type': 'text/html' }); return rsp.end(encendida); }
  const p = path.join(root, url);
  if(!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ rsp.writeHead(404); return rsp.end(); }
  rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(rsp);
});
let passed = 0, failed = 0;
async function test(name, fn){ try{ await fn(); passed++; console.log('  ok  ' + name); }catch(e){ failed++; console.log('  FAIL ' + name + '\n       ' + String(e.message).split('\n').slice(0, 5).join('\n       ')); } }

(async()=>{
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  async function nueva(){
    const ctx = await browser.newContext({ viewport: { width: 390, height: 820 }, isMobile: true, hasTouch: true });
    await ctx.route(/googletagmanager|facebook|fonts\.(googleapis|gstatic)|supabase|stripe|paypal|mercadopago|jsdelivr/, r => r.abort());
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    return { ctx, page, errs };
  }
  // Contesta todo el test con clics reales: en cada pregunta, la opción correcta si es A1/A2 y otra si no (resultado ~A2).
  // Las de audio: «Continuar sin este audio» si aparece; si no, se contesta igual (el test admite responder sin escuchar).
  async function terminarTest(page, url){
    await page.goto(base + url, { waitUntil: 'domcontentloaded' });
    await page.click('#ltStart');
    for(let i = 0; i < 80; i++){
      if(await page.locator('.lt-level').count()) break;
      const hecho = await page.evaluate(() => {
        const skip = document.getElementById('ltAudioSkip'); if(skip && skip.offsetParent){ skip.click(); return 'audio'; }
        const btns = [...document.querySelectorAll('#ltOpts button.option')].filter(b => !b.disabled);
        if(!btns.length) return null;
        btns[0].click(); return 'op';
      });
      await page.waitForTimeout(hecho ? 120 : 250);
    }
    await page.waitForSelector('.lt-level', { timeout: 8000 });
  }

  await test('interruptor apagado: el botón principal no cambia (sin empezar=1)', async () => {
    const { ctx, page, errs } = await nueva();
    await terminarTest(page, '/' + PAGINA);
    const hrefs = await page.$$eval('.lt-cta-btn', as => as.map(a => a.getAttribute('href')));
    assert.ok(hrefs.length >= 1, 'sin botones de práctica');
    hrefs.forEach(h => { assert.ok(/^practica\.html\?level=[a-z]+$/.test(h), 'href inesperado: ' + h); });
    assert.deepStrictEqual(errs, []);
    await ctx.close();
  });

  await test('interruptor encendido: un toque y la primera pregunta queda a la vista, en el nivel del test', async () => {
    const { ctx, page, errs } = await nueva();
    await terminarTest(page, '/__test-encendido.html');
    const href = await page.$eval('.lt-cta-btn', a => a.getAttribute('href'));
    assert.ok(/^practica\.html\?level=([a-z]+)&empezar=1$/.test(href), 'href: ' + href);
    const nivel = /level=([a-z]+)/.exec(href)[1];
    await page.click('.lt-cta-btn');
    await page.waitForURL(/practica\.html/);
    await page.waitForSelector('.session-card', { timeout: 6000 });
    await page.waitForTimeout(1200);
    const vista = await page.evaluate(() => {
      const c = document.querySelector('.session-card'); const r = c.getBoundingClientRect();
      return { top: r.top, alto: window.innerHeight, url: location.search };
    });
    assert.ok(vista.top >= 0 && vista.top < vista.alto * 0.6, 'la pregunta no quedó a la vista: top=' + Math.round(vista.top));
    assert.ok(!/empezar=1/.test(vista.url), 'empezar=1 debe limpiarse de la dirección');
    const activo = await page.evaluate(() => { const b = document.querySelector('[data-level].active, .level-card.active, [aria-pressed="true"][data-level]'); return b ? b.getAttribute('data-level') : null; });
    if(activo) assert.strictEqual(activo, nivel);
    assert.ok(await page.locator('#freeLevels, .levels, [data-level]').count() > 0, 'las tarjetas de nivel deben seguir para explorar');
    assert.deepStrictEqual(errs, []);
    await ctx.close();
  });

  await browser.close(); srv.close();
  console.log('\n' + passed + ' ok, ' + failed + ' fallos');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
