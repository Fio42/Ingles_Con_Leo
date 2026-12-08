#!/usr/bin/env node
/* Revisión DESPUÉS de una evaluación de la Academia (7 dic 2026). Navegador real, Academia en modo piloto local (sin servidor,
   sin cuenta): se hace la práctica de examen de TO BE respondiendo MAL a propósito y se comprueba que
   1) durante el examen no aparece ninguna corrección ni respuesta (ni Riso);
   2) al entregar, cada pregunta fallada muestra la respuesta del alumno, la correcta y un enlace a la lección de su tema;
   3) sin membresía confirmada por el servidor no aparece «Explícame más» (no gasta IA).
   Corre con:  NODE_PATH=$(npm root -g) node tools/tests/academia-revision-examen.e2e.js */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
let chromium; try{ chromium = require('playwright').chromium; }catch(e){ require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { if(q.url.split('?')[0] === '/academia-boot.js'){ r.writeHead(200, { 'Content-Type': 'application/javascript' }); return r.end(fs.readFileSync(path.join(root, 'academia-boot.js'), 'utf8').replace('var CLOUD_ON = true;', 'var CLOUD_ON = false;')); } let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if(p.endsWith('/')) p += 'index.html'; if(!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/plain' }); fs.createReadStream(p).pipe(r); });
let passed = 0, failed = 0;
async function test(n, f){ try{ await f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.log('  FAIL ' + n + '\n       ' + String(e.message).split('\n').slice(0, 3).join('\n       ')); } }
(async()=>{
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
  await ctx.route(/googletagmanager|facebook|fonts\.(googleapis|gstatic)|supabase|stripe|paypal|mercadopago|jsdelivr|unpkg/, r => r.abort());
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.addInitScript(() => { window.__pedidosIA = 0; window.LeoBackend = { isConfigured: () => false, askLeoAI: () => { window.__pedidosIA++; return Promise.resolve({ ok: false }); } }; });
  console.log('Academia: revisión después de la evaluación');
  await page.goto(base + '/academia.html#/curso/to-be/evaluacion'); await page.waitForTimeout(1500);
  const empezar = await page.$('text=Empezar la práctica');
  await test('la práctica de examen se puede empezar en modo local', async()=>{ assert(empezar, 'botón Empezar la práctica'); });
  if(!empezar){ await browser.close(); srv.close(); return fin(); }
  await empezar.click(); await page.waitForTimeout(400);
  let vistasCorreccion = 0, pasos = 0;
  for(; pasos < 40; pasos++){
    if(await page.$('.ac-card-end, .ac-score')) break;
    // Respuesta deliberadamente mala o vacía según el tipo de actividad.
    const opts = await page.$$('.ac-opt');
    if(opts.length){ await opts[opts.length - 1].click(); }
    else if(await page.$('.ac-input')) await page.fill('.ac-input', 'xyz');
    else if(await page.$('.ac-tok')) { for(let k = 0; k < 20; k++){ const t = await page.$$('.ac-tok:not(.is-placed)'); if(!t.length) break; await t[t.length - 1].click(); } }   // orden invertido: mal a propósito
    else if(await page.$('.ac-mbtn')) { for(let k = 0; k < 20; k++){ const m = await page.$$('.ac-mbtn:not([disabled]):not(.is-done)'); if(!m.length) break; await m[0].click().catch(()=>{}); } }
    if(await page.$('.ac-fb, .leo-ai, .ac-riso-explica')) vistasCorreccion++;
    const btn = await page.$('.ac-actions .ac-btn-primary:not([disabled])');
    if(!btn){ break; }
    await btn.click(); await page.waitForTimeout(120);
    if(await page.$('.ac-fb, .leo-ai, .ac-riso-explica')) vistasCorreccion++;
  }
  await test('durante el examen no se muestra ninguna corrección, respuesta ni botón de Riso', async()=>{ assert.strictEqual(vistasCorreccion, 0); });
  await test('al entregar aparece el resultado con la lista de preguntas falladas', async()=>{
    await page.waitForSelector('.ac-score', { timeout: 5000 });
    assert(await page.$('details.ac-details'), 'lista de falladas');
  });
  await test('cada fallada: tu respuesta, la correcta y un enlace a la lección de su tema', async()=>{
    await page.click('details.ac-details summary');
    const n = await page.$$eval('.ac-wrongq', e => e.length);
    assert(n > 0);
    const conLeccion = await page.$$eval('.ac-wrongq', e => e.filter(x => x.querySelector('a[href*="/leccion/"]')).length);
    assert.strictEqual(conLeccion, n, 'todas con enlace a su lección');
    if(process.env.CAPTURA){ await page.evaluate(() => document.querySelector('.ac-wrongq').scrollIntoView({ block: 'start' })); await page.screenshot({ path: process.env.CAPTURA }); }
    const t = await page.textContent('.ac-wrongq');
    assert(/Tu respuesta/.test(t) && /Correcta|Debía ser/.test(t));
  });
  await test('sin membresía confirmada por el servidor: sin «Explícame más» ni llamadas a la IA', async()=>{
    assert.strictEqual(await page.$$eval('.ac-riso-explica', e => e.length), 0);
    assert.strictEqual(await page.evaluate(() => window.__pedidosIA), 0);
  });
  await test('sin errores de JavaScript', async()=>{ assert.deepStrictEqual(errs, []); });
  await browser.close(); srv.close(); fin();
  function fin(){ console.log('\n' + passed + ' ok, ' + failed + ' fallos'); process.exit(failed ? 1 : 0); }
})().catch(e => { console.error(e); process.exit(1); });
