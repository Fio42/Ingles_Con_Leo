#!/usr/bin/env node
/* Oferta personal en la meta diaria (4 dic 2026), navegador real, cuentas simuladas sin red.
   Cuentas SIMULADAS (sin red, sin Supabase, sin pagos): miembro con unlock() y cuenta gratis con showMemberPreview(), con un
   cliente de datos falso (academia_progress, academia_badges y my_learning_profile).
   Casos: alumno nuevo, lección a medias, curso casi terminado, dificultades, inactivo, va bien; gratis vs miembro; perfil del
   servidor caído; bienvenida (nivel) que lleva directo a la primera práctica; sin desborde en el celular.
   Corre con:  NODE_PATH=... node tools/tests/continuar-aprendizaje.e2e.js */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
let chromium; try{ chromium = require('playwright').chromium; }catch(e){ require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((req, rsp) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); if(!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ rsp.writeHead(404); return rsp.end(); } rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(rsp); });
let passed = 0, failed = 0;
async function test(name, fn){ try{ await fn(); passed++; console.log('  ok  ' + name); }catch(e){ failed++; console.log('  FAIL ' + name + '\n       ' + String(e.message).split('\n').slice(0, 5).join('\n       ')); } }
const pad = n => ('0' + n).slice(-2);
const day = (ago) => { const d = new Date(Date.now() - ago * 86400000); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const st = (done, ago, resume) => { const l = {}; for(let i = 1; i <= done; i++) l['l' + i] = { done: true }; return { v: 1, lessons: l, resume: resume || {}, days: ago == null ? [] : [day(ago)] }; };
const UID = '11111111-2222-3333-4444-555555555555';
const ses = (ago) => ({ skill: 'gramatica', level: 'facil', date: day(ago), startedAt: Date.now() - ago * 86400000, durationMs: 300000, results: [{ itemId: 'x1', isCorrect: true }] });
(async()=>{
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const OF = (x) => Object.assign({ variante: 'personal', modo: 'completa', dias: 6, objetivo: 'trabajo', avance: { label: 'Verbo to be (am, is, are)', estado: 'dominado' },
    necesidad: 'Much y many', curso: 'Much / Many', cursos: 14, cursos_gratis: 2 }, x || {});
  const PROF = { member: false, temas: [], mejoras: [], repaso_preparado: { tema: 'much-many', label: 'Much y many', estado: 'repasar', cuando: 'manana', de_hoy: true } };
  async function open(oferta, o){
    o = o || {};
    const ctx = await browser.newContext({ viewport: { width: o.w || 375, height: 820 }, isMobile: (o.w || 375) < 700, colorScheme: o.theme === 'light' ? 'light' : 'dark' });
    await ctx.route(/googletagmanager|facebook|fonts\.(googleapis|gstatic)|supabase|stripe|paypal|mercadopago/, r => r.abort());
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto(base + '/practica.html'); await page.waitForTimeout(500);
    if(o.theme === 'light') await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.evaluate(({ oferta, prof }) => {
      window.__rpc = [];
      const fake = { rpc: async (fn, args) => { window.__rpc.push([fn, args || null]);
        if(fn === 'oferta_personal') return { error: null, data: oferta };
        if(fn === 'my_learning_profile') return { error: null, data: prof };
        return { error: null, data: null }; } };
      LeoBackend.getClient = () => fake;
      const host = document.createElement('div'); host.id = 'host'; host.style.cssText = 'max-width:560px;margin:0 auto;padding:12px';
      host.innerHTML = dailyGoalDoneHtml({ results: [{ isCorrect: true }, { isCorrect: false }] });
      (document.querySelector('#practicaMain') || document.body).prepend(host);
      window.ICLProgresoHoy();
    }, { oferta, prof: PROF });
    await page.waitForTimeout(1600);
    return { page, ctx, errs };
  }
  const texto = (page) => page.evaluate(() => { const c = document.querySelector('[data-daily-goal] .dg-offer'); return c ? { t: c.innerText.replace(/\s+/g, ' '), cls: c.className, v: c.dataset.variante || '' } : null; });
  const llamadas = (page, fn) => page.evaluate((fn) => window.__rpc.filter(x => x[0] === fn).map(x => x[1]), fn);
  const malTexto = t => assert(!/undefined|NaN|null|\[object|—|cancel|\d+ cursos|mañana tienes de nuevo/i.test(t), 'texto roto, guion largo, cancelación, cantidad fija de cursos o frase retirada: ' + t);

  console.log('Oferta personal en la meta diaria');
  for (const theme of ['dark', 'light']) for (const w of [360, 1280]) await test(`Completa ${w}px ${theme}: datos reales, 4 beneficios, US$2, sin presión`, async () => {
    const { page, ctx, errs } = await open(OF(), { theme, w });
    const r = await texto(page);
    assert(r && r.v === 'personal' && /dg-offer--completa/.test(r.cls), JSON.stringify(r));
    for (const re of [/Llevas 6 días practicando/, /Ya dominas verbo to be/, /Práctica sin límite.*repaso de Much y many/, /Acceso a todos los cursos de la Academia, con evaluaciones e insignias/, /Riso AI/, /Aprendizaje personalizado.*ejemplos de trabajo/, /US\$2 al mes/])
      assert(re.test(r.t), re + ' en: ' + r.t);
    malTexto(r.t);
    assert.strictEqual(await page.$$eval('[data-daily-goal] .dg-offer', x => x.length), 1, 'una sola tarjeta de oferta (reemplaza, no suma)');
    const sw = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); assert(sw <= 1, 'desborde ' + sw);
    assert.deepStrictEqual((await llamadas(page, 'registrar_oferta')).map(a => a.p_evento + ':' + a.p_variante + ':' + a.p_modo), ['vista:personal:completa']);
    await page.evaluate(() => document.querySelector('[data-daily-goal] .dg-offer').scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: `/tmp/oferta-${w}-${theme}.png` }); assert.deepStrictEqual(errs, []); await ctx.close();
  });
  await test('Clic: registra clic, marca origen para Membresía y va a la membresía', async () => {
    const { page, ctx } = await open(OF());
    await page.route('**/miembros.html*', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>m</p>' }));
    const href = await page.$eval('[data-oferta-clic]', a => a.getAttribute('href'));
    assert.strictEqual(href, 'miembros.html?pagar=1&desde=oferta_personal');
    await page.evaluate(() => { const a = document.querySelector('[data-oferta-clic]'); a.addEventListener('click', e => e.preventDefault()); a.click(); });
    await page.waitForTimeout(200);
    assert.deepStrictEqual((await llamadas(page, 'registrar_oferta')).map(a => a.p_evento), ['vista', 'clic']);
    assert.deepStrictEqual(await page.evaluate(() => [sessionStorage.getItem('icl_oferta_var'), sessionStorage.getItem('leoOfferFrom')]), ['personal', 'oferta_personal']);
    await ctx.close();
  });
  await test('Breve (vista completa hace menos de 3 días): una línea, misma tarjeta', async () => {
    const { page, ctx } = await open(OF({ modo: 'breve', dias: 9 }));
    const r = await texto(page);
    assert(/Llevas 9 días practicando/.test(r.t) && /todos los cursos de la Academia, Riso AI/.test(r.t) && /US\$2 al mes/.test(r.t) && !/dg-offer--completa/.test(r.cls), r.t);
    malTexto(r.t); assert.strictEqual((await llamadas(page, 'registrar_oferta'))[0].p_modo, 'breve'); await ctx.close();
  });
  await test('Control (10 %): la tarjeta de siempre, pero se cuenta su vista para comparar', async () => {
    const { page, ctx } = await open(OF({ variante: 'control' }));
    const r = await texto(page);
    assert(/¿Quieres seguir hoy\?/.test(r.t) && !/Llevas/.test(r.t) && r.v === 'control', r.t);
    assert.deepStrictEqual((await llamadas(page, 'registrar_oferta')).map(a => a.p_evento + ':' + a.p_variante), ['vista:control']); await ctx.close();
  });
  await test('Sin datos mínimos (1 día, miembro o servidor caído): la tarjeta de siempre y nada registrado', async () => {
    const { page, ctx, errs } = await open(null);
    const r = await texto(page); assert(/¿Quieres seguir hoy\?/.test(r.t) && !r.v, r.t);
    assert.strictEqual((await llamadas(page, 'registrar_oferta')).length, 0); assert.deepStrictEqual(errs, []); await ctx.close();
  });
  await test('Sin objetivo, avance ni repaso: textos generales correctos', async () => {
    const { page, ctx } = await open(OF({ objetivo: null, avance: null, necesidad: null, curso: null }));
    const r = await texto(page);
    assert(/Cada día que practicas/.test(r.t) && /sigues hoy mismo\./.test(r.t) && /lo que te cuesta\./.test(r.t), r.t); malTexto(r.t); await ctx.close();
  });
  await test('Meta diaria: «Mañana te espera» trae el repaso preparado, sin una segunda tarjeta de mañana', async () => {
    const { page, ctx } = await open(OF());
    const r = await page.evaluate(() => ({ manana: document.querySelectorAll('.progreso-manana').length, li: (document.querySelector('.dg-list li') || {}).innerText || '', err: document.querySelectorAll('.dg-list .dg-n--err').length }));
    assert.strictEqual(r.manana, 0); assert.strictEqual(r.err, 1); assert(/repaso corto de Much y many/.test(r.li) && /Hoy te costó un poco/.test(r.li), r.li); await ctx.close();
  });
  await test('Membresía: la visita que viene de la tarjeta se registra una vez', async () => {
    const ctx = await browser.newContext(); await ctx.route(/googletagmanager|facebook|fonts\.(googleapis|gstatic)|supabase|stripe|paypal|mercadopago/, r => r.abort());
    const page = await ctx.newPage();
    await page.addInitScript(() => { try{ if(!sessionStorage.getItem('__set')){ sessionStorage.setItem('__set', '1'); sessionStorage.setItem('icl_oferta_var', 'personal'); } }catch(e){}
      window.__rpc = []; const fake = { rpc: async (fn, a) => { window.__rpc.push([fn, a]); return { error: null, data: null }; }, auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }) }, from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }) }) };
      Object.defineProperty(window, '__fakeSb', { value: fake });
      const iv = setInterval(() => { try{ if(typeof LeoBackend !== 'undefined'){ LeoBackend.getClient = () => fake; LeoBackend.getSession = async () => ({ user: { id: 'u' }, access_token: 'x' }); clearInterval(iv); } }catch(e){} }, 5); });
    await page.goto(base + '/miembros.html'); await page.waitForTimeout(1500);
    const v = await page.evaluate(() => window.__rpc.filter(x => x[0] === 'registrar_oferta').map(x => x[1].p_evento + ':' + x[1].p_variante));
    assert.deepStrictEqual(v, ['visita:personal']);
    await page.reload(); await page.waitForTimeout(1200);
    assert.strictEqual(await page.evaluate(() => window.__rpc.filter(x => x[0] === 'registrar_oferta').length), 0, 'recargar no cuenta otra visita');
    await ctx.close();
  });
  await browser.close(); srv.close();
  console.log(`\n${passed} ok, ${failed} fallan`); process.exit(failed ? 1 : 0);
})();
