#!/usr/bin/env node
/* Ayuda contextual de Riso (16 dic 2026): formulario de contacto, problemas al registrarse y «no sé por dónde empezar».
   Navegador real, sin red. Comprueba que nunca se abre sola, que sale una sola vez por sesión, que en el celular no tapa
   nada (solo el punto) y que no llama a la IA.  Corre con:  NODE_PATH=$(npm root -g) node tools/tests/riso-ayuda-contextual.e2e.js */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
let chromium; try{ chromium = require('playwright').chromium; }catch(e){ require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((req, rsp) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); if(!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ rsp.writeHead(404); return rsp.end(); } rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(rsp); });
let passed = 0, failed = 0;
async function test(name, fn){ try{ await fn(); passed++; console.log('  ok  ' + name); }catch(e){ failed++; console.log('  FAIL ' + name + '\n       ' + String(e.message).split('\n').slice(0, 4).join('\n       ')); } }
(async()=>{
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  async function abrir(pagina, w){
    const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, isMobile: w < 700, hasTouch: w < 700 });
    const ia = [];
    await ctx.route(/googletagmanager|facebook|fonts\.(googleapis|gstatic)|stripe|paypal|mercadopago|accounts\.google|youtube|jsdelivr/, r => r.abort());
    await ctx.route(/supabase\.co/, r => { if(/leo-ai/.test(r.request().url())) ia.push(1); r.abort(); });
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto(base + '/' + pagina); await page.waitForFunction(() => !!document.getElementById('leobotFab'), null, { timeout: 15000 });
    await page.evaluate(() => { try{ sessionStorage.setItem('leobot_greeted_session_v1', '1'); sessionStorage.setItem('leobot_portada_cerrado_v1', '1'); }catch(e){} document.querySelectorAll('.leobot-greet').forEach(g => g.classList.remove('show')); });
    return { ctx, page, errs, ia };
  }
  const ev = page => page.evaluate(() => Array.from(window.dataLayer || []).filter(x => x && x[0] === 'event' && x[1] === 'riso_ayuda_contextual').map(x => x[2].contexto + ':' + x[2].accion));
  console.log('Ayuda contextual de Riso');

  await test('Computadora: al escribir en el formulario de contacto sale la burbuja (sin abrir el panel) y lleva a los temas frecuentes', async()=>{
    const { ctx, page, errs, ia } = await abrir('index.html', 1280);
    await page.focus('#contactForm textarea');
    await page.waitForTimeout(300);
    assert(await page.$eval('.leobot-greet', g => g.classList.contains('show')), 'la burbuja no salió');
    assert(/pagos, tu cuenta/.test(await page.innerText('.leobot-greet')), 'texto de la burbuja');
    assert(!(await page.$eval('#leobotPanel', p => p.classList.contains('open'))), 'el panel se abrió solo');
    await page.click('.leobot-greet');
    await page.waitForSelector('#leobotPanel.open');
    const t = await page.innerText('#leobotPanel');
    assert(/Antes de escribir/.test(t) && /Precios y formas de pago/.test(t) && /No puedo entrar/.test(t), 'no llevó a ayudaContacto: ' + t.slice(0, 200));
    assert.deepStrictEqual(await ev(page), ['contacto:mostrada']);
    assert.strictEqual(ia.length, 0, 'llamó a la IA'); assert.deepStrictEqual(errs, []);
    await ctx.close();
  });

  await test('Una sola vez por sesión: volver a escribir en el formulario no la repite', async()=>{
    const { ctx, page } = await abrir('index.html', 1280);
    await page.focus('#contactForm textarea');
    await page.waitForTimeout(200);
    await page.evaluate(() => document.querySelector('.leobot-greet').classList.remove('show'));
    await page.focus('#contactForm input[type=email], #contactForm input[type=text]'); await page.focus('#contactForm textarea');
    await page.waitForTimeout(200);
    assert(!(await page.$eval('.leobot-greet', g => g.classList.contains('show'))), 'se repitió');
    assert.deepStrictEqual(await ev(page), ['contacto:mostrada']);
    await ctx.close();
  });

  await test('Celular: no tapa el formulario (solo el punto en Riso) y el siguiente toque en Riso abre los temas frecuentes', async()=>{
    const { ctx, page, errs } = await abrir('index.html', 390);
    await page.focus('#contactForm textarea');
    await page.waitForTimeout(300);
    const tapa = await page.evaluate(() => { const g = document.querySelector('.leobot-greet'); if(!g.classList.contains('show')) return false; const r = g.getBoundingClientRect();
      return Array.from(document.querySelectorAll('input, textarea, button, a')).filter(e => !e.closest('.leobot-greet, .leobot-fab, #leobotRoot')).some(e => { const q = e.getBoundingClientRect(); return q.width && q.right > r.left && q.left < r.right && q.bottom > r.top && q.top < r.bottom; }); });
    assert(!tapa, 'en el celular la burbuja tapa un campo o botón');
    assert(/pagos/.test(await page.$eval('#leobotFab', f => f.getAttribute('aria-label') || '')), 'el botón de Riso explica qué ofrece');
    await page.evaluate(() => document.getElementById('leobotFab').click());
    await page.waitForSelector('#leobotPanel.open');
    assert(/Antes de escribir/.test(await page.innerText('#leobotPanel')), 'el toque no llevó a ayudaContacto');
    assert.deepStrictEqual(await ev(page), ['contacto:mostrada', 'contacto:abierta']);
    assert.deepStrictEqual(errs, []);
    await ctx.close();
  });

  await test('Riso oculto por la persona: no aparece nada', async()=>{
    const { ctx, page } = await abrir('index.html', 1280);
    await page.evaluate(() => localStorage.setItem('leobot_hidden_v1', '1'));
    await page.focus('#contactForm textarea');
    await page.waitForTimeout(200);
    assert.deepStrictEqual(await ev(page), []);
    await ctx.close();
  });

  await test('Registro: tras 2 errores distintos al crear la cuenta o entrar, ofrece ayuda (y no con el primero)', async()=>{
    const { ctx, page, ia } = await abrir('miembros.html', 1280);
    /* Dos intentos fallidos con el MISMO mensaje (el caso que antes no contaba). El clic real del botón se neutraliza: solo se
       simula el error visible que dejaría el intento. */
    /* Sin correo: la propia página muestra dos veces el MISMO error («Escribe un correo válido.»), el caso que antes no contaba. */
    await page.evaluate(() => { const x = document.getElementById('loginError'); for(let a = x.parentElement; a && a !== document.body; a = a.parentElement){ if(getComputedStyle(a).display === 'none') a.style.display = 'block'; } });
    await page.evaluate(() => document.getElementById('gate') && (document.getElementById('gate').style.display = 'block'));
    await page.evaluate(() => document.getElementById('authBtn').click()); await page.waitForTimeout(1700);
    assert.deepStrictEqual(await ev(page), [], 'salió con el primer error');
    await page.evaluate(() => document.getElementById('authBtn').click()); await page.waitForTimeout(1700);
    assert.deepStrictEqual(await ev(page), ['registro:mostrada']);
    await page.click('.leobot-greet'); await page.waitForSelector('#leobotPanel.open');
    assert(/6 caracteres/.test(await page.innerText('#leobotPanel')), 'no llevó a ayudaRegistro');
    assert.strictEqual(ia.length, 0);
    await ctx.close();
  });

  await test('«No sé por dónde empezar»: el disparador existe y lleva a Primeros pasos', async()=>{
    const { ctx, page } = await abrir('miembros.html', 1280);
    await page.evaluate(() => window.RisoAyudaContextual('empezar', '¿No sabes por dónde empezar? Te digo tu primer paso 👋', 'primerosPasos'));
    await page.click('.leobot-greet'); await page.waitForSelector('#leobotPanel.open');
    assert(/curso empiezo|primera práctica/i.test(await page.innerText('#leobotPanel')));
    await ctx.close();
  });

  await browser.close(); srv.close();
  console.log('\n' + passed + ' ok, ' + failed + ' fallan');
  process.exit(failed ? 1 : 0);
})();
