#!/usr/bin/env node
/* «Tu primera semana» (primera-semana.js, 7 dic 2026; APAGADA en producción). La prueba sirve v2-home.js con el interruptor
   encendido e inyecta primera-semana.js, para comprobar que, cuando Leo la active, funciona. Basada en descubre-inicio.e2e.js: Cuenta de miembro SIMULADA: se llama a unlock() de la
   página con un cliente de datos falso; no hay red, ni Supabase, ni pagos. Reemplaza, para el Inicio 2.0, las comprobaciones
   de inicio-alumno.e2e.js que miraban el Inicio anterior (sigue en la página, oculto).
   Corre con:  NODE_PATH=$(npm root -g) node tools/tests/inicio-v2.e2e.js   (3 dic 2026) */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
let chromium; try{ chromium = require('playwright').chromium; }catch(e){ require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((req, rsp) => {
  // 15 dic 2026: el interruptor único vive en primera-semana.js; se enciende SOLO en lo que sirve esta prueba.
  if(req.url.split('?')[0] === '/primera-semana.js'){ rsp.writeHead(200, { 'Content-Type': 'application/javascript' }); return rsp.end(fs.readFileSync(path.join(root, 'primera-semana.js'), 'utf8').replace('var ACTIVA = false;', 'var ACTIVA = true;')); } const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); if(!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ rsp.writeHead(404); return rsp.end(); } rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(rsp); });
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
      const res = t => t === 'academia_progress' ? { error: null, data: Object.keys(sv.prog || {}).map(k => ({ course_id: k, state: sv.prog[k] })) } : { error: null, data: [] };
      const q = t => { const r = Promise.resolve(res(t)); r.eq = () => q(t); r.single = () => Promise.resolve(t === 'profiles' ? { error: null, data: { member_since: sv.ms || null } } : { error: null, data: null }); return r; };
      // Perfil compartido simulado (my_learning_profile): alta, objetivo y herramientas usadas en otros dispositivos.
      const perfil = sv.ms ? Object.assign({ member: true, member_since: sv.ms, objetivo: sv.objetivo || null, difficulties: [], courses: [], usos: sv.usos || {} }, sv.perfil || {}) : { member: true, difficulties: [], courses: [] };
      const fake = { from: t => ({ select: () => q(t) }), rpc: fn => Promise.resolve(fn === 'my_learning_profile' ? { error: null, data: perfil } : { error: null, data: null }) };
      LeoBackend.getClient = () => fake; LeoBackend.getSession = async () => ({ user: { id: 'u1' } });
      window.__leoMemberVerified = true; unlock();
    }, server || {});
    await page.waitForTimeout(1500);
    return { page, ctx, errs };
  }

  const sesiones = (n, skill) => JSON.stringify({ sessions: Array.from({ length: n }, (_, i) => ({ id: 's' + i, skill: skill || 'grammar', level: 'facil', date: AYER, startedAt: Date.now() - 86400000 - i * 1000, durationMs: 60000, results: [] })) });
  const HOY = (() => { const d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); })();
  console.log('«Tu primera semana» en el Inicio de miembros (interruptor encendido solo en esta prueba)');
  await test('Miembro de ayer con objetivo trabajo: bloque con pasos propios, sin «Te puede servir»', async()=>{
    const { page, ctx, errs } = await inicio(390, { ms: AYER + 'T15:00:00Z' }, 800, { 'leo_progress_v2@@g': sesiones(1), 'icl_objetivo@@g': 'trabajo' });
    const ids = await page.$$eval('[data-primera-semana]', e => e.map(x => x.getAttribute('data-primera-semana')));
    assert(ids.length >= 2 && ids.length <= 3, 'entre 2 y 3 pasos: ' + ids);
    assert(ids.includes('objetivo'), 'incluye el paso del objetivo: ' + ids);
    assert(/Tu primera semana/.test(await page.textContent('#v2PsT')), 'título');
    assert.strictEqual(await page.$$eval('[data-descubre]:not([data-primera-semana])', e => e.length), 0, 'no se suma «Te puede servir»');
    assert.strictEqual(await page.$$eval('[data-v2-principal]', e => e.length), 1, 'la acción principal no cambia');
    const txt = await page.innerText('[aria-labelledby="v2PsT"]'); assert(!/—/.test(txt));
    await page.evaluate(() => { window.__q = null; window.LeoBotAPI = window.LeoBotAPI || {}; window.LeoBotAPI.preguntar = q => { window.__q = q; }; });
    if(process.env.CAPTURA){ await page.evaluate(() => document.querySelector('[aria-labelledby="v2PsT"]').scrollIntoView({ block: 'center' })); await page.screenshot({ path: process.env.CAPTURA }); }
    await page.click('[data-primera-semana="objetivo"]'); await page.waitForTimeout(150);
    assert.strictEqual(await page.evaluate(() => window.__q), 'practicar entrevista');
    assert.deepStrictEqual(errs, []);
    await ctx.close();
  });
  await test('Miembro de hace 10 días: no aparece', async()=>{
    const d = new Date(Date.now() - 10 * 864e5).toISOString();
    const { page, ctx, errs } = await inicio(390, { ms: d }, 800, { 'leo_progress_v2@@g': sesiones(1) });
    assert.strictEqual(await page.$$eval('[data-primera-semana]', e => e.length), 0);
    assert.deepStrictEqual(errs, []);
    await ctx.close();
  });
  await test('Sin fecha de alta (membresía manual): no aparece', async()=>{
    const { page, ctx, errs } = await inicio(1280, {}, 900, { 'leo_progress_v2@@g': sesiones(1) });
    assert.strictEqual(await page.$$eval('[data-primera-semana]', e => e.length), 0);
    assert.deepStrictEqual(errs, []);
    await ctx.close();
  });
  await test('Perfil compartido: lo usado en otro dispositivo (servidor) cuenta como hecho', async()=>{
    const { page, ctx, errs } = await inicio(390, { ms: AYER + 'T15:00:00Z', usos: { listening: { primero: HOY, ultimo: HOY } } }, 800, { 'leo_progress_v2@@g': sesiones(1) });
    const pasos = await page.$$eval('[data-primera-semana]', e => e.map(x => x.getAttribute('data-primera-semana') + ':' + x.innerText.replace(/\s+/g, ' ')));
    const oido = pasos.find(x => x.startsWith('oido'));
    assert(oido && /Hecho/.test(oido), 'oído hecho desde el servidor: ' + pasos);
    assert.deepStrictEqual(errs, []);
    await ctx.close();
  });
  await test('Ancho 320 y modo oscuro: sin desbordes', async()=>{
    const { page, ctx, errs } = await inicio(320, { ms: AYER + 'T15:00:00Z', objetivo: 'viajes' }, 800, { 'leo_progress_v2@@g': sesiones(1), 'leo_theme': 'dark', 'icl_theme': 'dark' });
    await page.emulateMedia({ colorScheme: 'dark' });
    assert(await page.$$eval('[data-primera-semana]', e => e.length) >= 1, 'aparece');
    const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
    assert(ancho <= 320, 'desborde: ' + ancho);
    assert.deepStrictEqual(errs, []);
    await ctx.close();
  });
  await test('Apagado (archivo real): no aparece ni se descarga para un miembro antiguo', async()=>{
    const { page, ctx, errs } = await inicio(1280, { ms: new Date(Date.now() - 40 * 864e5).toISOString() }, 900, { 'leo_progress_v2@@g': sesiones(1) });
    assert.strictEqual(await page.evaluate(() => !!window.PrimeraSemana), false, 'no se descarga');
    assert.deepStrictEqual(errs, []);
    await ctx.close();
  });
  await browser.close(); srv.close();
  console.log(`\n${passed} ok, ${failed} fallan`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
