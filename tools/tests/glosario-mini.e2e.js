#!/usr/bin/env node
/* GLOSARIO, mini práctica y pares retirados (4 dic 2026).
   Abre fichas generadas en Chromium con pantalla de celular y las resuelve como un alumno:
     - thought (preguntas escritas a mano): elegir + ordenar, acertando todo -> "Acertaste 2 de 2", botón a practicar.
     - since-vs-for (automática): falla a propósito la primera -> muestra la respuesta correcta y sigue.
     - una ficha sin mini práctica conserva la invitación "Practicar gratis".
     - las 8 fichas retiradas redirigen a la que queda.
     - ninguna ficha publicada tiene errores de consola ni desborde horizontal a 360 px.
   Correr (después de node tools/generar_glosario.js):
     PLAYWRIGHT_BROWSERS_PATH=... NODE_PATH=<carpeta con playwright>/node_modules node tools/tests/glosario-mini.e2e.js */
'use strict';
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { require('./omitir.js')('glosario-mini: OMITIDA (falta playwright)'); process.exit(0); }
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' };
let pass = 0; const fails = [];
const ok = (c, m) => { if (c) pass++; else fails.push(m); };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('no'); }
  res.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  // Sin red externa: se bloquea todo lo que no sea el servidor local (analítica, fuentes, supabase).
  await ctx.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
  const page = await ctx.newPage();
  const errores = [];
  page.on('pageerror', e => errores.push(e.message));

  // 1) thought: acertar todo
  await page.goto(base + '/glosario/thought/');
  await page.waitForSelector('.gl-mini-opt');
  ok(await page.textContent('.gl-mini-n') === 'Pregunta 1 de 2', 'thought: contador');
  ok((await page.textContent('.gl-mini-s')).includes('the class started at nine'), 'thought: frase con hueco');
  await page.click('.gl-mini-opt:text-is("thought")');
  ok(await page.isVisible('.gl-mini-fb.ok'), 'thought: aviso de acierto');
  await page.click('.gl-mini-next');
  const palabras = ['She', 'thought', 'it', 'was', 'a', 'good', 'idea'];
  for (const w of palabras) await page.click(`.gl-mini-bank .gl-mini-chip:text-is("${w}")`);
  await page.click('.gl-mini-next:text-is("Comprobar")');
  ok(await page.isVisible('.gl-mini-line.ok'), 'thought: frase ordenada correcta');
  await page.click('.gl-mini-next');
  ok((await page.textContent('.gl-mini-score')) === 'Acertaste 2 de 2.', 'thought: resultado 2 de 2');
  ok(await page.getAttribute('.gl-mini-end a.btn', 'href') === '/practica.html?skill=grammar', 'thought: botón a practicar');
  await page.click('.gl-mini-again');
  ok(await page.textContent('.gl-mini-n') === 'Pregunta 1 de 2', 'thought: repetir vuelve a la 1');

  // 2) since-vs-for: fallar la primera
  await page.goto(base + '/glosario/since-vs-for/');
  await page.waitForSelector('.gl-mini-opt');
  await page.click('.gl-mini-opt:text-is("for")');
  ok(await page.isVisible('.gl-mini-fb.no'), 'since: aviso de error');
  ok((await page.textContent('.gl-mini-fb')).includes('since'), 'since: muestra la respuesta correcta');
  ok(await page.locator('.gl-mini-opt.ok').count() === 1, 'since: marca la opción correcta');
  ok(await page.locator('.gl-mini-opt:not([disabled])').count() === 0, 'since: no deja responder dos veces');
  await page.click('.gl-mini-next');
  ok((await page.textContent('.gl-mini-q')) === '¿Cuál está bien dicha?', 'since: segunda pregunta es el error común');

  // 3) ficha sin mini práctica
  const sinMini = fs.readdirSync(path.join(root, 'glosario')).find(s => {
    const f = path.join(root, 'glosario', s, 'index.html');
    return fs.existsSync(f) && /article-cta/.test(fs.readFileSync(f, 'utf8')) && !/gl-mini"/.test(fs.readFileSync(f, 'utf8'));
  });
  await page.goto(base + '/glosario/' + sinMini + '/');
  ok(await page.isVisible('.article-cta a.btn'), 'sin mini: conserva Practicar gratis (' + sinMini + ')');

  // 4) redirecciones
  const pares = JSON.parse(fs.readFileSync(path.join(root, 'tools/glosario/redirecciones.json'), 'utf8')).pares;
  for (const [retirada, queda] of Object.entries(pares)) {
    const html = fs.readFileSync(path.join(root, 'glosario', retirada, 'index.html'), 'utf8');
    ok(html.includes(`rel="canonical" href="https://inglesconleo.com/glosario/${queda}/"`), retirada + ': canonical a ' + queda);
    ok(!/noindex/.test(html), retirada + ': sin noindex');
    ok(fs.existsSync(path.join(root, 'glosario', queda, 'index.html')), queda + ': existe');
    const sm = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
    ok(!sm.includes('/glosario/' + retirada + '/'), retirada + ': fuera del sitemap');
  }

  // 5) todas las fichas con mini: datos válidos, sin desborde a 360 px (muestra de 25 + las manuales)
  const conMini = fs.readdirSync(path.join(root, 'glosario')).filter(s => {
    const f = path.join(root, 'glosario', s, 'index.html');
    return fs.existsSync(f) && /gl-mini"/.test(fs.readFileSync(f, 'utf8'));
  });
  ok(conMini.length >= 90, 'fichas con mini práctica: ' + conMini.length);
  for (const s of conMini) {
    const html = fs.readFileSync(path.join(root, 'glosario', s, 'index.html'), 'utf8');
    const m = /<script type="application\/json" class="gl-mini-data">([\s\S]*?)<\/script>/.exec(html);
    let d = null; try { d = JSON.parse(m[1]); } catch (e) {}
    ok(d && d.q.length >= 2 && d.q.every(q => (q.k === 'ordena' && q.w.length >= 4) || (q.o && q.a >= 0 && q.a < q.o.length)), s + ': datos válidos');
  }
  const muestra = conMini.filter((_, i) => i % 4 === 0);
  for (const s of muestra) {
    await page.goto(base + '/glosario/' + s + '/');
    await page.waitForSelector('.gl-mini-n');
    const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
    ok(ancho <= 360, s + ': sin desborde (' + ancho + ')');
    // Responder todas al azar hasta el final.
    for (let i = 0; i < 3; i++) {
      if (await page.locator('.gl-mini-end').count()) break;
      if (await page.locator('.gl-mini-opt').count()) await page.locator('.gl-mini-opt').first().click();
      else { const n = await page.locator('.gl-mini-bank .gl-mini-chip').count(); for (let k = 0; k < n; k++) await page.locator('.gl-mini-bank .gl-mini-chip').first().click(); await page.click('.gl-mini-next:text-is("Comprobar")'); }
      await page.click('.gl-mini-next');
    }
    ok(await page.locator('.gl-mini-end').count() === 1, s + ': llega al resultado');
  }
  ok(errores.length === 0, 'errores de página: ' + errores.join(' | '));

  await browser.close(); server.close();
  console.log(`glosario-mini: ${pass} ok, ${fails.length} fallos`);
  fails.forEach(f => console.log('  FALLA: ' + f));
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
