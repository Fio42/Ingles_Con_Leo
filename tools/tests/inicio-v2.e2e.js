#!/usr/bin/env node
/* Inicio 2.0 del alumno (lo que ve hoy un miembro), en navegador real. Cuenta de miembro SIMULADA: se llama a unlock() de la
   página con un cliente de datos falso; no hay red, ni Supabase, ni pagos. Reemplaza, para el Inicio 2.0, las comprobaciones
   de inicio-alumno.e2e.js que miraban el Inicio anterior (sigue en la página, oculto).
   Corre con:  NODE_PATH=$(npm root -g) node tools/tests/inicio-v2.e2e.js   (3 dic 2026) */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
let chromium; try{ chromium = require('playwright').chromium; }catch(e){ require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((req, rsp) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); if(!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ rsp.writeHead(404); return rsp.end(); } rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(rsp); });
let passed = 0, failed = 0;
async function test(name, fn){ try{ await fn(); passed++; console.log('  ok  ' + name); }catch(e){ failed++; console.log('  FAIL ' + name + '\n       ' + String(e.message).split('\n').slice(0, 4).join('\n       ')); } }
/* Día de actividad relativo a hoy: con una fecha fija, a los 3 días el Inicio (con razón) propone «retomar» en vez de la lección. */
const AYER = (() => { const d = new Date(Date.now() - 86400000); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); })();
const st = (done, days) => { const l = {}; for(let i = 1; i <= done; i++) l['l' + i] = { done: true }; return { v: 1, lessons: l, resume: {}, days: days || [] }; };
(async()=>{
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  async function inicio(w, server, h){
    const ctx = await browser.newContext({ viewport: { width: w, height: h || 800 }, isMobile: w < 700, hasTouch: w < 700 });
    await ctx.route(/googletagmanager|facebook|fonts\.(googleapis|gstatic)|supabase|stripe|paypal|mercadopago/, r => r.abort());
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.addInitScript(() => { try{ const p = JSON.stringify({ name: 'Leo', level: 'facil', onboarded: true, src: 'onboarding', createdAt: 1793000000000 }); localStorage.setItem('leo_profile', p); localStorage.setItem('leo_profile@@g', p); /* sin sesión guardada la página usa el espacio «g» */ }catch(e){} });
    await page.goto(base + '/miembros.html'); await page.waitForTimeout(400);
    await page.evaluate(sv => {
      const fake = { from: t => ({ select: async () => {
        if(t === 'academia_progress') return { error: null, data: Object.keys(sv.prog || {}).map(k => ({ course_id: k, state: sv.prog[k] })) };
        return { error: null, data: [] };
      } }) };
      LeoBackend.getClient = () => fake; LeoBackend.getSession = async () => ({ user: { id: 'u1' } });
      window.__leoMemberVerified = true; unlock();
    }, server || {});
    await page.waitForTimeout(1500);
    return { page, ctx, errs };
  }
  const visibles = (page, sel) => page.$$eval(sel, els => els.filter(e => e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden').map(e => (e.innerText || '').trim()));
  console.log('Inicio 2.0 del alumno (miembro simulado)');

  /* 3 dic 2026 («Continuar mi aprendizaje», siguiente-paso.js): un alumno nuevo empieza por su primera práctica corta de su nivel;
     la Academia queda a un toque («Ver todos los cursos»). Antes proponía la lección 1 de TO BE. */
  await test('Sin avance: el Inicio 2.0 propone la primera práctica corta con un solo botón principal (y la Academia a un toque), sin errores de JS', async()=>{
    const { page, ctx, errs } = await inicio(390);
    assert(await page.evaluate(() => document.documentElement.classList.contains('v2')), 'el Inicio 2.0 está activo');
    const t = await page.innerText('body');
    assert(/Tu primera práctica/.test(t) && /Empezar mi primera práctica/.test(t), 'propone la primera práctica');
    assert.strictEqual(await page.$$eval('[data-v2-principal]', e => e.length), 1, 'un solo botón principal');
    assert.strictEqual(await page.$eval('[data-v2-principal]', a => a.getAttribute('href')), 'plan-estudio.html?empezar=1&duracion=rapida');
    assert(/Ver todos los cursos/.test(t), 'la Academia sigue a un toque');
    assert(!/undefined|NaN|\[object Object\]/.test(t), 'sin textos rotos');
    assert.deepStrictEqual(errs, []);
    await ctx.close();
  });

  await test('Con TO BE a medias: retoma el curso en la lección siguiente', async()=>{
    const { page, ctx, errs } = await inicio(390, { prog: { 'to-be': st(2, [AYER]) } });
    const t = await page.innerText('body');
    assert(/TO BE/.test(t) && /Lección 3 de 5/.test(t), 'sigue en la lección 3: ' + t.slice(0, 300).replace(/\n+/g, ' | '));
    assert.deepStrictEqual(errs, []);
    await ctx.close();
  });

  for(const w of [320, 360, 375, 390, 430, 768, 1024, 1440]){
    await test('A ' + w + ' px: sin desplazamiento horizontal, sin errores y botones visibles de 32 px o más', async()=>{
      const { page, ctx, errs } = await inicio(w, { prog: { 'to-be': st(2, [AYER]) } });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), 'hay scroll horizontal');
      const chicos = await page.$$eval('main a, main button, nav a, .k-nav a, .k-nav button', els => els.filter(e => e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden').map(e => { const r = e.getBoundingClientRect(); return { t: (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30), h: Math.round(r.height) }; }).filter(x => x.h > 0 && x.h < 32));
      assert.deepStrictEqual(chicos, [], 'objetivos táctiles chicos');
      assert.deepStrictEqual(errs, []);
      await ctx.close();
    });
  }

  await test('Barra inferior en el celular: Inicio, Academia, Practicar, Progreso y Perfil, con Inicio marcado', async()=>{
    const { page, ctx } = await inicio(390);
    const items = await visibles(page, '.k-nav__item');
    assert.deepStrictEqual(items.map(x => x.split('\n').pop()), ['Inicio', 'Academia', 'Practicar', 'Progreso', 'Perfil']);
    const hrefs = await page.$$eval('a.k-nav__item', as => as.map(a => a.getAttribute('href')));
    for(const h of hrefs) assert(fs.existsSync(path.join(root, h.split(/[?#]/)[0])), 'destino inexistente: ' + h);
    await ctx.close();
  });

  await test('Recorridos: cada botón de la barra inferior abre su página de verdad (Academia, Practicar, Progreso, Perfil)', async()=>{
    for(const [i, re] of [[1, /academia\.html/], [2, /practica(-miembros)?\.html/], [3, /progreso\.html/], [4, /perfil|cuenta|miembros/]]){
      const { page, ctx } = await inicio(390);
      const items = await page.$$('a.k-nav__item, button.k-nav__item');
      assert(items[i], 'falta el botón ' + i);
      const href = await items[i].getAttribute('href');
      // Sin sesión real, las páginas de miembros devuelven al Inicio (su protección): lo que se comprueba es que cada botón pida SU página.
      if(href){ const pedido = page.waitForRequest(r => r.isNavigationRequest() && re.test(r.url()), { timeout: 8000 }); await items[i].click(); assert(re.test((await pedido).url())); }
      else { await items[i].click(); await page.waitForTimeout(500); assert(await page.evaluate(() => !!document.querySelector('[role=dialog], .k-sheet, .v2-sheet, .k-menu, [aria-expanded="true"]')), 'el botón Perfil abre su menú'); }
      await ctx.close();
    }
  });

  await test('Los destinos del Inicio existen (todos los enlaces internos visibles)', async()=>{
    const { page, ctx } = await inicio(390, { prog: { 'to-be': st(2, [AYER]) } });
    const hrefs = await page.$$eval('a[href]', as => as.filter(a => a.offsetParent !== null).map(a => a.getAttribute('href')).filter(h => h && !/^(https?:|mailto:|tel:|#|javascript:)/.test(h)));
    assert(hrefs.length >= 5, 'enlaces visibles: ' + hrefs.length);
    const malos = [...new Set(hrefs)].filter(h => !fs.existsSync(path.join(root, h.split(/[?#]/)[0] || 'index.html')));
    assert.deepStrictEqual(malos, []);
    await ctx.close();
  });

  await test('Riso AI acompaña en el Inicio: su botón flotante está visible y dice «Riso AI»', async()=>{
    const { page, ctx } = await inicio(390);
    await page.mouse.click(5, 300); await page.waitForTimeout(1800);   // el chat se carga con la primera interacción
    const fab = await page.$('.leobot-fab');
    assert(fab && await fab.isVisible(), 'botón de Riso AI visible');
    assert.strictEqual(await fab.getAttribute('aria-label'), 'Abrir a Riso AI');
    assert.strictEqual(await page.$('.onb-overlay'), null, 'sin la bienvenida encima (con ella abierta Riso AI se oculta a propósito)');
    await ctx.close();
  });

  await browser.close(); srv.close();
  console.log('\n' + passed + ' ok, ' + failed + ' fallan'); process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FALLA ' + e.message); process.exit(1); });
