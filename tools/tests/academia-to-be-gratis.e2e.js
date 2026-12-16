#!/usr/bin/env node
/* TO BE completo para cuentas registradas, en el NAVEGADOR, contra la base REAL de las migraciones + la nueva
   20261129120000_academia_to_be_gratis.sql (PGlite). No toca Supabase. Visitante, cuenta GRATIS y MIEMBRO.
   Corre con:  NODE_PATH=$(npm root -g) node tools/tests/academia-to-be-gratis.e2e.js   (necesita @electric-sql/pglite)
   Capturas opcionales: CAP=carpeta */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const H = require('./academia-pg-helpers.js');
const root = H.root;
let chromium; try{ chromium = require('playwright').chromium; }catch(e){ require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
function serve(){ return new Promise(res => { const srv = http.createServer((req, rsp) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if(!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ rsp.writeHead(404); return rsp.end(); }
  rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(rsp); }).listen(0, '127.0.0.1', () => res(srv)); }); }
const FAKE_BACKEND = `
var LeoBackend = (function(){
  var CLIENT = {
    rpc: function(fn, args){ return window.__rpc(fn, args); },
    from: function(table){ var st = { cols:'*', eq:{} }, b = {
      select: function(c){ st.cols = c || '*'; return b; }, eq: function(k, v){ st.eq[k] = v; return b; },
      maybeSingle: function(){ return window.__select(table, st.cols, st.eq); } }; return b; }
  };
  return {
    isConfigured: function(){ return true; }, getClient: function(){ return CLIENT; },
    getSession: function(){ return Promise.resolve(window.__UID ? { user:{ id: window.__UID } } : null); },
    applyMistakeResults: function(items){ return CLIENT.rpc('apply_mistake_results', { p_items: items }).then(function(r){ return { ok: !r.error }; }); },
    pushFreeSession: function(s){ return window.__pushSession(s).then(function(){ return 'ok'; }); }
  };
})();`;
let passed = 0, failed = 0;
async function test(n, f){ try{ await f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.log('  FAIL ' + n + '\n       ' + String(e.stack || e.message).split('\n').slice(0, 9).join('\n       ')); } }
const CAP = process.env.CAP;
(async()=>{
  const PGlite = await H.loadPglite(); if(!PGlite){ require('./omitir.js')('omitida: falta @electric-sql/pglite'); return; }
  console.log('TO BE completo para cuentas registradas (navegador + PGlite)');
  const exam = []; ['forma', 'afirm', 'neg', 'preg', 'vida'].forEach(t => { for(let i = 1; i <= 6; i++) exam.push({ id: 'e-' + t + i, topic: t, type: 'choice', public: { q: 'Pregunta ' + t + i + ': She ___ here.', options: ['is', 'are'] }, answer: { correct: 'is', why: 'She va con is.' } }); });
  const db = await H.freshDb(PGlite, exam);
  for(const m of fs.readdirSync(path.join(root, 'supabase/migrations')).filter(f => /academia/.test(f) && !/learning_profile/.test(f) && !/^20261026120000|^20261027180000/.test(f)).sort()) await db.exec(H.read('supabase/migrations/' + m));
  await db.exec(`update public.academia_courses set enabled = true`);
  const q = async (s, p) => (await db.query(s, p)).rows;
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port, browser = await chromium.launch();
  const errors = [];
  async function device(uid, label, w){
    const ctx = await browser.newContext({ viewport: { width: w || 390, height: 844 } });
    await ctx.addInitScript(() => { try{ localStorage.setItem('icl.theme', 'dark'); }catch(e){} });
    await ctx.route('**/supabase.js', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await ctx.route('**/backend.js*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: FAKE_BACKEND }));
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    const client = H.fakeClient(db, uid);
    const page = await ctx.newPage();
    await page.exposeFunction('__rpc', (fn, args) => client.rpc(fn, args));
    await page.exposeFunction('__select', (t, c, eq) => { let b = client.from(t).select(c); Object.keys(eq).forEach(k => { b = b.eq(k, eq[k]); }); return b.maybeSingle(); });
    await page.exposeFunction('__pushSession', () => Promise.resolve());
    await page.addInitScript(u => { window.__UID = u; if(u){ try{ localStorage.setItem('sb-test-auth-token', JSON.stringify({ user: { id: u } })); }catch(e){} } }, uid || null);
    page.on('pageerror', e => errors.push(label + ' PAGEERR ' + e.message));
    page.on('console', m => { if(m.type() === 'error' && !/ERR_FAILED|ERR_BLOCKED|Failed to load resource/.test(m.text())) errors.push(label + ' ' + m.text()); });
    return page;
  }
  const txt = p => p.evaluate(() => (document.querySelector('#acRoot') || document.body).innerText);
  const cap = async (p, n) => { if(CAP){ fs.mkdirSync(CAP, { recursive: true }); await p.screenshot({ path: path.join(CAP, n + '.png'), fullPage: true }); } };
  async function answer(p){
    const id = await p.$eval('.ac-card-act', e => e.dataset.id);
    const item = await p.evaluate(id => { const C = ACADEMIA.courses['to-be']; for(const l of C.lessons) for(const a of l.activities) if(a.id === id) return a; return null; }, id);
    const t = item.type;
    if(t === 'choice') await p.click(`.ac-opt >> text="${item.options[item.answer]}"`);
    else if(t === 'error') await p.click(`.ac-opt >> text="${item.options[item.wrong]}"`);
    else if(t === 'type') await p.fill('.ac-input', item.accepted[0]);
    else if(t === 'order'){ for(const w of item.tokens) await p.click(`.ac-bank .ac-tok:text-is("${w}")`); }
    else if(t === 'match'){ for(const [a, b] of item.pairs){ await p.click(`.ac-col:nth-child(1) .ac-mbtn:text-is("${a}")`); await p.click(`.ac-col:nth-child(2) .ac-mbtn:text-is("${b}")`); } }
    else if(t === 'write') await p.fill('.ac-input', item.example);
  }
  async function lesson(p, L){
    await p.goto(base + '/academia.html?nube=1#/curso/to-be/leccion/' + L); await p.reload();
    await p.waitForSelector('.ac-card', { timeout: 9000 });
    for(let g = 0; g < 8; g++){ if(await p.$('.ac-card-act') || await p.$('.ac-card-end')) break; const b = await p.$('#acRoot >> text=Practicar') || await p.$('#acRoot >> text=Siguiente →'); if(!b) break; await b.click(); }
    await p.waitForSelector('.ac-card-act', { timeout: 9000 });
    for(let g = 0; g < 30; g++){ if(await p.$('.ac-card-end')) break; await answer(p); await p.click('.ac-actions button'); if(await p.$('.ac-card-end')) break; await p.click('.ac-actions button'); }
    await p.waitForSelector('.ac-card-end', { timeout: 9000 });
  }

  const V = await device(null, 'visitante'), F = await device(H.U.free, 'gratis'), M = await device(H.U.a, 'miembro');

  await test('VISITANTE: ve la presentación y la invitación a crear cuenta; ninguna lección', async()=>{
    await V.goto(base + '/academia.html?nube=1#/curso/to-be'); await V.waitForTimeout(1500);
    const t = await txt(V); await cap(V, 'visitante-to-be');
    assert.ok(/Empezar curso gratis/.test(t), t.slice(0, 300));   // portada del curso: una sola acción principal
    assert.strictEqual(await V.$$eval('#acRoot .ac-btn-primary', as => as.length), 1, 'una sola acción principal');
    assert.strictEqual(await V.$('a[href*="/leccion/"]'), null);
    await V.goto(base + '/academia.html?nube=1#/curso/to-be/leccion/2'); await V.reload(); await V.waitForTimeout(1200);
    assert.strictEqual(await V.$('.ac-card-act'), null, 'entrar a mano no abre la lección');
  });

  await test('ARTÍCULO: el botón lleva al curso TO BE y, sin cuenta, el registro vuelve al curso', async()=>{
    await V.goto(base + '/articulo-verbo-to-be.html'); await V.waitForTimeout(800);
    const href = await V.$eval('.ap-course a', a => a.getAttribute('href'));
    assert.strictEqual(href, 'academia.html?curso=to-be&desde=articulo-verbo-to-be');
    await V.goto(base + '/academia.html?nube=1&curso=to-be&desde=articulo-verbo-to-be'); await V.waitForTimeout(1500);
    assert.ok(/#\/curso\/to-be$/.test(V.url()), V.url());
    const reg = await V.$eval('#acRoot a[href^="miembros.html?modo=registro"]', a => a.getAttribute('href'));
    // 30-nov: el registro vuelve a la LECCIÓN del curso elegido (empezar=1: la primera o la que va), no solo a la portada
    assert.strictEqual(reg, 'miembros.html?modo=registro&volver=' + encodeURIComponent('academia.html?curso=to-be&empezar=1'));
    assert.strictEqual(await V.evaluate(() => sessionStorage.getItem('leo_ac_desde')), 'articulo-verbo-to-be');
  });

  await test('INTENCIÓN: una cuenta gratis que vuelve del registro con empezar=1 cae directo en su lección de TO BE', async()=>{
    await F.goto(base + '/academia.html?nube=1&curso=to-be&empezar=1&cuenta=nueva'); await F.waitForTimeout(2200);
    assert.ok(/#\/curso\/to-be\/leccion\/[1-5]$/.test(F.url()), F.url());
    assert.ok(!/empezar=1/.test(F.url()), 'el parámetro se limpia para no repetir el salto');
  });
  await test('ARTÍCULO: una cuenta gratis que vuelve del registro (?curso=to-be&cuenta=nueva) cae en TO BE con sus 5 lecciones', async()=>{
    await F.goto(base + '/academia.html?nube=1&curso=to-be&cuenta=nueva'); await F.waitForTimeout(1800);
    assert.ok(/#\/curso\/to-be$/.test(F.url()), F.url());
    const links = await F.$$eval('a[href*="/curso/to-be/leccion/"]', as => as.length);
    assert.ok(links >= 5, 'lecciones: ' + links);
  });

  await test('GRATIS: TO BE completo (5 lecciones con enlace y evaluación), sin pedir pago en el curso', async()=>{
    await F.goto(base + '/academia.html?nube=1#/curso/to-be'); await F.reload(); await F.waitForTimeout(1500);
    const t = await txt(F); await cap(F, 'gratis-to-be-curso');
    const links = await F.$$eval('a[href*="/curso/to-be/leccion/"]', as => as.length);
    assert.ok(links >= 5, 'enlaces a lecciones: ' + links + '\n' + t.slice(0, 400));
    assert.ok(!/Prueba TO BE gratis|Ya hiciste tu prueba/.test(t), 'ya no es una demo');
  });

  await test('GRATIS: hace la lección 1 y la 5 entera; el avance y las sesiones quedan en SU cuenta del servidor', async()=>{
    await lesson(F, 1); await cap(F, 'gratis-leccion-1-fin');
    await lesson(F, 5);
    await F.waitForTimeout(2500);
    const pr = await q(`select state from public.academia_progress where user_id = $1 and course_id = 'to-be'`, [H.U.free]);
    assert.ok(pr.length && pr[0].state && Object.keys(pr[0].state.lessons || {}).length >= 2, 'progreso en la nube: ' + JSON.stringify(pr));
    const ss = await q(`select count(*)::int n from public.progress_sessions where user_id = $1`, [H.U.free]);
    assert.ok(ss[0].n >= 2, 'sesiones: ' + ss[0].n);
    const p = await q(`select is_member, free_daily_count from public.profiles where id = $1`, [H.U.free]);
    assert.deepStrictEqual([p[0].is_member, p[0].free_daily_count], [false, 0]);
  });

  await test('GRATIS: evaluación oficial real, aprueba, insignia del servidor y UNA invitación a la membresía', async()=>{
    await F.goto(base + '/academia.html?nube=1#/curso/to-be/evaluacion'); await F.reload(); await F.waitForTimeout(1500);
    await cap(F, 'gratis-evaluacion-inicio');
    const start = await F.$('#acRoot >> text=/Empezar|Comenzar/');
    assert.ok(start, 'botón para empezar: ' + (await txt(F)).slice(0, 400));
    await start.click(); await F.waitForSelector('.ac-card-act', { timeout: 9000 });
    for(let g = 0; g < 40; g++){
      if(!(await F.$('.ac-card-act'))) break;
      await F.click('.ac-opt >> text="is"');
      const btn = await F.$('.ac-actions button:not([disabled])'); if(btn) await btn.click();
      await F.waitForTimeout(120);
      const send = await F.$('#acRoot >> text=/Entregar|Enviar mis respuestas/'); if(send && !(await F.$('.ac-card-act .ac-opt'))) { await send.click(); break; }
    }
    await F.waitForSelector('text=/Superaste el curso|Todavía no/', { timeout: 9000 });
    const t = await txt(F); await cap(F, 'gratis-evaluacion-resultado');
    assert.ok(/Superaste el curso/.test(t), t.slice(0, 400));
    assert.ok(/Seguir mi ruta con la membresía/.test(t));
    assert.strictEqual((await F.$$('#acRoot .ac-btn-primary')).length, 1, 'un solo botón principal');
    const b = await q(`select count(*)::int n from public.academia_badges where user_id = $1 and course_id = 'to-be'`, [H.U.free]);
    assert.strictEqual(b[0].n, 1);
  });

  await test('GRATIS: otro curso sigue cerrado (presentación con Desbloquear) y por API también', async()=>{
    const r = await F.evaluate(() => window.__rpc('academia_exam_start', { p_course: 'can' }));
    assert.strictEqual(r.data.error, 'members', JSON.stringify(r) + ' ' + JSON.stringify(await q(`select course_id, enabled from public.academia_courses where course_id = 'can'`)));
    const r2 = await F.evaluate(() => window.__rpc('academia_save_progress', { p_course: 'pronombres', p_state: { v: 1 }, p_base_version: 0 }));
    assert.strictEqual(r2.data.error, 'members');
  });

  await test('MIEMBRO: TO BE igual que siempre (lecciones y evaluación), sin invitación a pagar', async()=>{
    await M.goto(base + '/academia.html?nube=1#/curso/to-be'); await M.reload(); await M.waitForTimeout(1500);
    const links = await M.$$eval('a[href*="/curso/to-be/leccion/"]', as => as.length);
    assert.ok(links >= 5);
    assert.ok(!/Seguir mi ruta con la membresía|Desbloquear/.test(await txt(M)));
  });

  await test('MIEMBRO: aprueba la evaluación y ve el siguiente curso de su ruta, sin invitación a pagar', async()=>{
    await M.goto(base + '/academia.html?nube=1#/curso/to-be/evaluacion'); await M.reload(); await M.waitForTimeout(1500);
    const start = await M.$('#acRoot >> text=/Empezar|Comenzar/'); assert.ok(start, (await txt(M)).slice(0, 300));
    await start.click(); await M.waitForSelector('.ac-card-act', { timeout: 9000 });
    for(let g = 0; g < 40; g++){
      if(!(await M.$('.ac-card-act'))) break;
      await M.click('.ac-opt >> text="is"');
      const btn = await M.$('.ac-actions button:not([disabled])'); if(btn) await btn.click();
      await M.waitForTimeout(120);
      const send = await M.$('#acRoot >> text=/Entregar|Enviar mis respuestas/'); if(send && !(await M.$('.ac-card-act .ac-opt'))) { await send.click(); break; }
    }
    await M.waitForSelector('text=/Superaste el curso|Todavía no/', { timeout: 9000 });
    const t = await txt(M); await cap(M, 'miembro-evaluacion-resultado');
    assert.ok(/Superaste el curso/.test(t), t.slice(0, 300));
    assert.ok(/Sigue con Pronombres personales/.test(t) && /Empezar el siguiente curso/.test(t), t.slice(0, 600));
    assert.ok(!/membresía/.test(t), 'el miembro no ve invitación a pagar');
    assert.strictEqual(await M.$eval('#acRoot .ac-next-step a.ac-btn-primary', a => a.getAttribute('href')), '#/curso/pronombres');
    assert.strictEqual((await M.$$('#acRoot .ac-btn-primary')).length, 1, 'un solo botón principal');
  });

  await test('sin errores de JavaScript', async()=>{ assert.deepStrictEqual(errors, []); });
  await browser.close(); srv.close();
  console.log(`\n${passed} pruebas ok${failed ? ', ' + failed + ' FALLAN' : ''}`); if(failed) process.exitCode = 1;
})();
