#!/usr/bin/env node
/* «Te puede servir» en el Inicio 2.0 (descubre.js, 7 dic 2026), en navegador real. Cuenta de miembro SIMULADA: se llama a unlock() de la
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
  async function inicio(w, server, h, seed){
    const ctx = await browser.newContext({ viewport: { width: w, height: h || 800 }, isMobile: w < 700, hasTouch: w < 700 });
    await ctx.route(/googletagmanager|facebook|fonts\.(googleapis|gstatic)|supabase|stripe|paypal|mercadopago/, r => r.abort());
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.addInitScript(() => { try{ const p = JSON.stringify({ name: 'Leo', level: 'facil', onboarded: true, src: 'onboarding', createdAt: 1793000000000 }); localStorage.setItem('leo_profile', p); localStorage.setItem('leo_profile@@g', p); /* sin sesión guardada la página usa el espacio «g» */ }catch(e){} });
    if(seed) await page.addInitScript(s => { try{ Object.keys(s).forEach(k => localStorage.setItem(k, s[k])); }catch(e){} }, seed);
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

  const sesiones = (n, skill) => JSON.stringify({ sessions: Array.from({ length: n }, (_, i) => ({ id: 's' + i, skill: skill || 'grammar', level: 'facil', date: AYER, startedAt: Date.now() - 86400000 - i * 1000, durationMs: 60000, results: [] })) });
  console.log('«Te puede servir» en el Inicio de miembros');
  await test('Objetivo trabajo: UNA tarjeta «Tu ruta de inglés para trabajar» en «Hoy también»; al tocarla queda usada', async()=>{
    const { page, ctx, errs } = await inicio(390, { prog: { 'to-be': st(2, [AYER]) } }, 800, { 'leo_progress_v2@@g': sesiones(4), 'icl_objetivo@@g': 'trabajo' });
    const ds = await page.$$('[data-descubre]');
    assert.strictEqual(ds.length, 1, 'una sola sugerencia');
    assert.strictEqual(await ds[0].getAttribute('data-descubre'), 'trabajo');
    assert.strictEqual(await ds[0].getAttribute('href'), 'ingles-para-trabajar.html#ruta');
    assert(/Tu ruta de inglés para trabajar/.test(await ds[0].innerText()));
    assert.strictEqual(await page.$$eval('[data-v2-principal]', e => e.length), 1, 'la acción principal no cambia');
    await page.evaluate(() => { document.querySelector('[data-descubre]').addEventListener('click', e => e.preventDefault()); });
    await ds[0].click();
    const st0 = await page.evaluate(() => JSON.parse(localStorage.getItem('icl_descubre_v1@@g') || '{}'));
    assert(st0.usadas && st0.usadas.trabajo, 'marcada como usada en el espacio de la cuenta');
    assert.deepStrictEqual(errs, []);
    await ctx.close();
  });
  await test('Sin objetivo y con 3 sesiones: «Practica una conversación real» abre Riso AI (no navega)', async()=>{
    const { page, ctx, errs } = await inicio(1280, { prog: { 'to-be': st(2, [AYER]) } }, 900, { 'leo_progress_v2@@g': sesiones(3) });
    const d0 = await page.$('[data-descubre="conversacion"]'); assert(d0, 'aparece la conversación');
    await page.evaluate(() => { window.__q = null; window.LeoBotAPI = window.LeoBotAPI || {}; window.LeoBotAPI.preguntar = q => { window.__q = q; }; });
    const url0 = page.url(); await d0.click(); await page.waitForTimeout(200);
    assert.strictEqual(page.url(), url0, 'no navega');
    assert.strictEqual(await page.evaluate(() => window.__q), 'practicar una conversación');
    assert.deepStrictEqual(errs, []);
    await ctx.close();
  });
  await test('Alumno nuevo (sin avance): no aparece ninguna sugerencia', async()=>{
    const { page, ctx, errs } = await inicio(390, {}, 800, { 'icl_objetivo@@g': 'trabajo' });
    assert.strictEqual(await page.$$eval('[data-descubre]', e => e.length), 0);
    assert.deepStrictEqual(errs, []);
    await ctx.close();
  });
  await test('Ya usada: no se repite (pasa a la siguiente que aplica o a ninguna)', async()=>{
    const { page, ctx, errs } = await inicio(390, { prog: { 'to-be': st(2, [AYER]) } }, 800, { 'leo_progress_v2@@g': sesiones(2), 'icl_objetivo@@g': 'trabajo', 'icl_descubre_v1@@g': JSON.stringify({ usadas: { trabajo: '2026-12-01' } }) });
    assert.strictEqual(await page.$$eval('[data-descubre]', e => e.length), 0);
    assert.deepStrictEqual(errs, []);
    await ctx.close();
  });
  await browser.close(); srv.close();
  console.log(`\n${passed} ok, ${failed} fallan`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
