#!/usr/bin/env node
/* «Recordármelo mañana» (9 dic 2026, APAGADO). Corre con: node tools/tests/recordar-manana.e2e.js
   - apagado: no aparece nada sin ?recordar=1;
   - con ?recordar=1: dos opciones (Google Calendar y .ics), evento de 10 minutos MAÑANA a la media hora siguiente;
   - el .ics es válido (VCALENDAR/VEVENT/VALARM) y lleva el enlace con utm de calendario;
   - pasada la medianoche o a las 23:45 no se rompe la fecha; sin errores de JavaScript; cabe en 320 px. */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
let ok = 0, bad = 0; const check = (c, m) => { if(c){ ok++; console.log('  ok  ' + m); } else { bad++; console.log('FALLA ' + m); } };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if(e){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.css') ? 'text/css' : f.endsWith('.js') ? 'application/javascript' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
(async () => {
  const port = srv.address().port, b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 320, height: 800 } })).newPage();
  await p.route(u => !String(u).startsWith('http://localhost'), r => r.abort());
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${port}/practica.html`); await p.waitForTimeout(600);
  check(await p.evaluate(() => recordarMananaHtml() === ''), 'apagado: no aparece');
  await p.goto(`http://localhost:${port}/practica.html?recordar=1`); await p.waitForTimeout(600);
  const r = await p.evaluate(() => { const ahora = new Date(2026, 11, 9, 23, 45).getTime(); return recordarMananaDatos(ahora); });
  check(r.inicio === '20261210T190000' && r.fin === '20261210T191000', 'a las 23:45 no se programa de madrugada: mañana a las 7 p. m. (' + r.inicio + ')');
  const r2 = await p.evaluate(() => recordarMananaDatos(new Date(2026, 11, 9, 12, 11).getTime()));
  check(r2.inicio === '20261210T123000', 'a las 12:11 queda mañana 12:30');
  check((await p.evaluate(() => recordarMananaDatos(new Date(2026, 11, 9, 5, 10).getTime()))).inicio === '20261210T190000', 'a las 5:10 de la mañana tampoco: 7 p. m.');
  check(/BEGIN:VCALENDAR[\s\S]*BEGIN:VEVENT[\s\S]*BEGIN:VALARM[\s\S]*END:VCALENDAR/.test(r2.ics) && /\r\n/.test(r2.ics), '.ics válido');
  check(/utm_source=calendario/.test(r2.ics) && /calendar\.google\.com/.test(r2.google), 'enlaces con medición');
  await p.evaluate(() => { const d = document.createElement('div'); d.id = 'zz'; d.innerHTML = recordarMananaHtml(); document.body.prepend(d); });
  check(await p.locator('[data-recordar-manana]').count() === 2, 'dos opciones');
  const w = await p.evaluate(() => document.getElementById('zz').scrollWidth);
  check(w <= 320, 'cabe en 320 px (' + w + ')');
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), p.click('[data-recordar-manana="ics"]')]);
  check(!!dl && /\.ics$/.test(dl.suggestedFilename()), 'descarga el .ics');
  check(await p.locator('.recordar-manana-ok').count() === 1, 'confirma al usuario');
  check(!errs.length, 'sin errores de JavaScript ' + errs.join(' | '));
  await b.close(); srv.close();
  console.log(ok + ' ok, ' + bad + ' fallan'); process.exitCode = bad ? 1 : 0;
})();
