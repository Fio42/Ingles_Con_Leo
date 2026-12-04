#!/usr/bin/env node
/* Videos de Leo dentro de las clases y del glosario (video-tema.js, 4 dic 2026).
   En Chromium con pantalla de celular: la tarjeta «Mira el video de Leo» aparece en las clases y fichas del mapa VIDEOS,
   el reproductor NO carga hasta tocar (ninguna petición a youtube al abrir la página), al tocar carga youtube-nocookie,
   «Practicar gratis este tema» lleva a la práctica del tema, y las páginas sin video no muestran nada.
   Correr: PLAYWRIGHT_BROWSERS_PATH=... NODE_PATH=<carpeta con playwright>/node_modules node tools/tests/videos-en-clases.e2e.js */
'use strict';
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { require('./omitir.js')('videos-en-clases: OMITIDA (falta playwright)'); process.exit(0); }
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
let pass = 0; const fails = [];
const ok = (c, m) => { if (c) pass++; else fails.push(m); };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('no'); }
  res.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  const externas = [];
  await ctx.route('**/*', route => { const u = route.request().url(); if (u.startsWith(base)) return route.continue(); externas.push(u); return route.abort(); });
  const page = await ctx.newPage(); const errores = []; page.on('pageerror', e => errores.push(e.message));

  const casos = [['/glosario/then-vs-than/', 'VjH45nwgf38', true], ['/articulo-verbos-irregulares.html', 'IyPbbyuz1ho', false], ['/glosario/raise-vs-rise/', 'E2IFaTqUsT0', false]];
  for (const [url, id, conPractica] of casos) {
    externas.length = 0;
    await page.goto(base + url); await page.waitForTimeout(300);
    ok(await page.locator('.vt-card [data-vt="' + id + '"]').count() === 1, url + ': tarjeta del video');
    ok(!externas.some(u => /youtube(-nocookie)?\.com\/embed/.test(u)), url + ': el reproductor no carga solo');
    ok(await page.locator('.vt-card [data-vt-pr]').count() === (conPractica ? 1 : 0), url + ': enlace a practicar ' + (conPractica ? 'presente' : 'ausente (sin práctica gratis)'));
    if (conPractica) ok(/^\/practica\.html\?skill=grammar&tema=/.test(await page.getAttribute('.vt-card [data-vt-pr]', 'href')), url + ': destino de practicar');
    ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 360, url + ': sin desborde');
    await page.click('.vt-card .vt-thumb'); await page.waitForTimeout(200);
    ok(/^https:\/\/www\.youtube-nocookie\.com\/embed\//.test(await page.getAttribute('.vt-card iframe', 'src') || ''), url + ': al tocar carga youtube-nocookie');
  }
  // La clase de to be ya trae ese video incrustado: no se repite.
  await page.goto(base + '/articulo-verbo-to-be.html'); await page.waitForTimeout(200);
  ok(await page.locator('.vt-card').count() === 0, 'to be: el video ya estaba en la clase, sin tarjeta repetida');
  for (const url of ['/glosario/thought/', '/articulo-presente-simple.html']) {
    await page.goto(base + url); await page.waitForTimeout(200);
    ok(await page.locator('.vt-card').count() === 0, url + ': sin video, sin tarjeta');
  }
  await page.goto(base + '/practica.html?skill=grammar&tema=in-on-at'); await page.waitForTimeout(500);
  ok(await page.locator('.vt-card').count() === 1, 'practica.html con tema: sigue mostrando su tarjeta');
  ok(errores.length === 0, 'errores: ' + errores.join(' | '));
  await browser.close(); server.close();
  console.log(`videos-en-clases: ${pass} ok, ${fails.length} fallos`); fails.forEach(f => console.log('  FALLA: ' + f));
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
