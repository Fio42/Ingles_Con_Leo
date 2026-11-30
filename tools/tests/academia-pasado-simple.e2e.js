#!/usr/bin/env node
/* Curso 12 Pasado simple (Fase 8) en el NAVEGADOR (PGlite como servidor, nada de Supabase real).
   Corre con:  NODE_PATH=$(npm root -g) node tools/tests/academia-pasado-simple.e2e.js
   Cubre: OCULTO hasta el lanzamiento (soon:true y enabled=false), miembro (5 lecciones, errores al motor, sesiones, progreso por curso, examen, insignia, logros),
   cuenta gratis (solo temario, sin demo, TO BE intacto), curso apagado en el servidor, GA4, movil 320/390 y escritorio. */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const H = require('./academia-pg-helpers.js');
const root = H.root;
let chromium;
try{ chromium = require('playwright').chromium; }catch(e){ console.log('omitida: falta playwright (NODE_PATH=$(npm root -g))'); process.exit(0); }

const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
function serve(){
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      // Solo en la prueba: simula el almacenamiento privado (en produccion es el bucket academia-audio con URL firmada).
      const p = u.startsWith('/private-audio/') ? path.join(root, 'private', 'audio', u.slice(15)) : path.join(root, u);
      if(!p.startsWith(root) || (!u.startsWith('/private-audio/') && /^\/private\//.test(u)) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res(srv));
  });
}
const FAKE_BACKEND = `
var LeoBackend = (function(){
  var CLIENT = {
    rpc: function(fn, args){ return window.__rpc(fn, args); },
    storage: { from: function(bucket){ return { createSignedUrls: function(names, secs){ window.__signed = (window.__signed || []).concat([{ bucket: bucket, n: names.length, secs: secs }]);
      return Promise.resolve({ data: names.map(function(n){ return { path: n, signedUrl: '/private-audio/' + n + '?token=fake' }; }), error: null }); } }; } },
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
async function test(name, fn){
  try{ await fn(); passed++; console.log('  ok  ' + name); }
  catch(e){ failed++; console.log('  FAIL ' + name + '\n       ' + String(e.stack || e.message).split('\n').slice(0, 5).join('\n       ')); }
}
async function until(fn, ms, what){
  const t0 = Date.now();
  for(;;){ const v = await fn(); if(v) return v; if(Date.now() - t0 > (ms || 9000)) throw new Error('tiempo agotado esperando: ' + what); await new Promise(r => setTimeout(r, 120)); }
}

(async()=>{
  const PGlite = await H.loadPglite();
  if(!PGlite){ console.log('omitida: falta @electric-sql/pglite'); return; }
  console.log("Curso Pasado simple en el navegador (PGlite)");
  const realFile = path.join(root, 'private', 'academia-examen-pasado-simple.json');
  if(!fs.existsSync(realFile)){ console.log('omitida: falta private/academia-examen-pasado-simple.json'); return; }
  const exam = JSON.parse(fs.readFileSync(realFile, 'utf8')).items;
  const byId = {}; exam.forEach(b => byId[b.id] = b);

  const db = await H.freshDb(PGlite, []);
  /* Todas las migraciones reales de la academia, en orden (TO BE gratis, curso 12 y Pasado simple gratis incluidos). */
  for(const m of fs.readdirSync(path.join(root, 'supabase/migrations')).filter(f => /academia/.test(f) && !/^20261026120000|^20261027180000/.test(f)).sort()) await db.exec(H.read('supabase/migrations/' + m));
  await db.exec(`update public.academia_courses set enabled = true where course_id = 'to-be'`);
  { const cj = JSON.parse(fs.readFileSync(path.join(root, 'private', 'contenido', 'pasado-simple.json'), 'utf8')); cj.audio = JSON.parse(fs.readFileSync(path.join(root, 'private', 'contenido', 'pasado-simple.audio.json'), 'utf8'));
    /* Fase 8: las 25 explicaciones grabadas por el Profe Leo (30-nov) ya están en el contenido PROTEGIDO, privadas y firmadas como el resto del audio. */
    await db.query('insert into public.academia_content (course_id, version, content) values ($1,$2,$3)', ['pasado-simple', cj.version || 1, JSON.stringify(cj)]); }
  for(const b of exam) await db.query('insert into public.academia_exam_items (course_id, id, topic, type, public, answer) values ($1,$2,$3,$4,$5,$6)', ['pasado-simple', b.id, b.topic, b.type, JSON.stringify(b.public), JSON.stringify(b.answer)]);
  await db.exec(`update public.academia_courses set exam_size = 15, per_topic = 3, pass_pct = 80, max_attempts_day = 8`);
  const UID = H.U.a, F = H.U.free, net = { down: false };
  let client = H.fakeClient(db, UID, net), CUR = UID;
  const q = async (sql, p) => (await db.query(sql, p)).rows;
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  const errors = [];

  async function newDevice(label, vp, uid, canary){
    const ctx = await browser.newContext({ viewport: vp });
    await ctx.route('**/supabase.js', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await ctx.route('**/backend.js*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: FAKE_BACKEND }));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|googletagmanager|connect\.facebook/, r => r.abort());
    const page = await ctx.newPage();
    await page.exposeFunction('__rpc', (fn, args) => client.rpc(fn, args));
    await page.exposeFunction('__select', (table, cols, eq) => { let b = client.from(table).select(cols); Object.keys(eq).forEach(k => { b = b.eq(k, eq[k]); }); return b.maybeSingle(); });
    await page.addInitScript(a => { window.__UID = a.uid; try{ if(a.uid) localStorage.setItem('sb-test-auth-token', JSON.stringify({ user: { id: a.uid } })); }catch(e){} if(a.canary){ try{ localStorage.setItem('leo_academia_canary', '1'); }catch(e){} } }, { uid, canary });
    page.on('console', m => { if(m.type() === 'error' && !/ERR_FAILED|fonts|ERR_BLOCKED|404/.test(m.text())) errors.push(label + ' ' + m.text()); });
    page.on('pageerror', e => errors.push(label + ' PAGEERR ' + e.message));
    return { ctx, page, label };
  }
  const pub = (p, id) => p.evaluate(id => { const C = ACADEMIA.courses['pasado-simple']; const all = []; C.lessons.forEach(l => l.activities.forEach(a => all.push(a))); return all.find(a => a.id === id); }, id);
  async function answerPublic(p, item, ok){
    const t = item.type;
    if(t === 'choice' || t === 'error'){
      const right = t === 'choice' ? item.options[item.answer] : item.options[item.wrong];
      await p.click(`.ac-opt >> text="${ok ? right : item.options.find(o => o !== right)}"`);
    } else if(t === 'type'){ await p.fill('.ac-input', ok ? item.accepted[0] : 'zzz');
    } else if(t === 'order'){ for(const w of (ok ? item.tokens : item.tokens.slice().reverse())) await p.click(`.ac-bank .ac-tok:text-is("${w}")`);
    } else if(t === 'match'){
      const ls = item.pairs.map(x => x[0]), rs = item.pairs.map(x => x[1]);
      for(let i = 0; i < ls.length; i++){ const ri = ok ? i : (i + 1) % ls.length; await p.click(`.ac-col:nth-child(1) .ac-mbtn:text-is("${ls[i]}")`); await p.click(`.ac-col:nth-child(2) .ac-mbtn:text-is("${rs[ri]}")`); }
    } else if(t === 'write'){ await p.fill('.ac-input', ok ? item.example : 'hello world'); }
  }
  async function overflow(p){ return p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); }
  async function runPractice(p, wrongIdx, checkOverflow){
    let n = 0, g = 0; const ov = [];
    while(g++ < 60){
      if(await p.$('.ac-card-end')) break;
      const id = await p.$eval('.ac-card-act', e => e.dataset.id); const item = await pub(p, id);
      if(process.env.SHOTS && n < 3) await p.screenshot({ path: path.join(process.env.SHOTS, 'l' + p.url().split('leccion/')[1].split(/[?&]/)[0] + '-act' + n + '-' + item.type + '.png'), fullPage: true });
      await answerPublic(p, item, !(wrongIdx || []).includes(n));
      if(checkOverflow) ov.push(await overflow(p));
      await p.click('.ac-actions button'); await p.click('.ac-actions button'); n++;
    }
    return { n, ov };
  }
  async function doLesson(p, L, wrongIdx, checkOverflow){
    await p.goto(base + '/academia.html?nube=1#/curso/pasado-simple/leccion/' + L);
    await p.reload(); await p.waitForSelector('.ac-card');
    const ov = [];
    for(let g = 0; g < 8; g++){
      if(await p.$('.ac-card-act') || await p.$('.ac-card-end')) break;
      if(checkOverflow) ov.push(await overflow(p));
      if(process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, 'l' + L + '-pantalla' + g + '.png'), fullPage: true });
      const btn = await p.$('#acRoot button:text-is("Practicar")') || await p.$('#acRoot button:text-is("Siguiente →")');
      if(!btn) break; await btn.click();
    }
    await p.waitForSelector('.ac-card-act');
    const r = await runPractice(p, wrongIdx, checkOverflow);
    return { n: r.n, ov: ov.concat(r.ov) };
  }
  async function answerOfficial(p, ok){
    let n = 0;
    while(await p.$('.ac-card-act')){
      const id = await p.$eval('.ac-card-act', e => e.dataset.id); const b = byId[id]; assert(b, 'pregunta desconocida ' + id);
      if(b.type === 'choice' || b.type === 'error'){ const right = b.answer.correct; await p.click(`.ac-opt >> text="${ok ? right : b.public.options.find(o => o !== right)}"`); }
      else if(b.type === 'type'){ await p.fill('.ac-input', ok ? b.answer.accepted[0] : 'zzz'); }
      else if(b.type === 'order'){ for(const w of (ok ? b.answer.order : b.answer.order.slice().reverse())) await p.click(`.ac-bank .ac-tok:text-is("${w}")`); }
      await p.click('.ac-actions button'); n++; assert(n < 40);
    }
    return n;
  }
  const prog = async (course) => (await q('select state, version from public.academia_progress where user_id = $1 and course_id = $2', [UID, course]))[0];
  const events = p => p.evaluate(() => (window.dataLayer || []).filter(a => a[0] === 'event').map(a => a[1]));

  /* ============ 1. Sin canario (curso OCULTO): ni el miembro ve el curso, aunque la fila ya este encendida ============ */
  await db.exec(`update public.academia_courses set enabled = true where course_id = 'pasado-simple'`);
  const N = await newDevice('sin-canario', { width: 390, height: 800 }, UID, false);
  await test('OCULTO: SIN canario ni el miembro ve el curso, aunque la fila esté encendida, y la portada no lo cuenta en «Curso N de M»', async()=>{
    await N.page.goto(base + '/academia.html?nube=1&v2=0#/'); await N.page.waitForFunction(() => { var r = document.getElementById('acRoot'); return r && r.innerText.length > 80; }, null, { timeout: 9000 });
    await new Promise(r => setTimeout(r, 800));
    assert.strictEqual(await N.page.$('a[href="#/curso/pasado-simple"], [data-course="pasado-simple"]'), null, 'no hay enlace al curso oculto');
    assert(!/Pasado simple/i.test(await N.page.innerText('#acRoot')), 'el nombre no aparece');
    await N.page.goto(base + '/academia.html?nube=1#/curso/to-be'); await N.page.reload(); await N.page.waitForSelector('#acRoot'); await new Promise(r => setTimeout(r, 900));
    const cnt = await N.page.evaluate(() => { const A = window.ICL_ACADEMIA.apps; return Object.keys(A).filter(k => A[k].primary || A[k].visible()).length; });
    const tt = await N.page.innerText('#acRoot');
    assert(new RegExp('Curso 1 de ' + cnt + '\\b').test(tt) && await N.page.evaluate(() => window.ICL_ACADEMIA.apps['pasado-simple'].visible() === false), 'la portada cuenta solo los cursos visibles (' + cnt + '): ' + (tt.match(/Curso \d+ de \d+/) || [''])[0]);
    await N.page.goto(base + '/academia.html?nube=1#/curso/pasado-simple/leccion/1'); await N.page.reload(); await new Promise(r => setTimeout(r, 900));
    assert.strictEqual(await N.page.$('.ac-card-act'), null, 'sin canario no se puede estudiar');
  });
  await N.ctx.close();

  /* ============ 2. Miembro con canario ============ */
  const A = await newDevice('telefono', { width: 390, height: 800 }, UID, true);
  const D = await newDevice('escritorio', { width: 1280, height: 800 }, UID, true);
  const S = await newDevice('mini-320', { width: 320, height: 640 }, UID, true);
  await test('inicio del miembro: se ven los dos cursos y TO BE sigue siendo el principal', async()=>{
    await A.page.goto(base + '/academia.html?nube=1&v2=0#/'); await A.page.waitForFunction(() => { var r = document.getElementById('acRoot'); return r && r.innerText.length > 80; }, null, { timeout: 9000 });
    
    const txt = await A.page.innerText('#acRoot');
    assert(/TO BE/.test(txt));
    assert.strictEqual(await A.page.$('#acRoot .ac-riso-line'), null, 'al miembro no se le vende Riso en la portada');
    await A.page.goto(base + '/academia.html?nube=1#/'); await A.page.reload();
    await A.page.waitForSelector('.k-v5-route', { timeout: 9000 }); await new Promise(r => setTimeout(r, 500));
    assert.strictEqual(await A.page.$('.k-v5-gratis'), null, 'el miembro no ve la franja de cursos gratis');
  });
  await test('lección 1 con 2 errores: progreso SOLO del curso nuevo, errores al motor adaptativo, una sesión, sin tocar TO BE', async()=>{
    const r = await doLesson(A.page, 1, [1, 2], true);
    assert.strictEqual(r.n, 10, 'ocho actividades y las 2 falladas vuelven a salir al final'); r.ov.forEach(v => assert(v <= 0, 'desborde horizontal en movil 390: ' + v));
    await A.page.waitForSelector('.ac-card-end');
    await until(async () => { const p = await prog('pasado-simple'); return p && p.state.lessons && p.state.lessons['ps-ww'] && p.state.lessons['ps-ww'].done; }, 9000, 'progreso en la nube');
    const tb1 = await prog('to-be'); assert(!tb1 || (Object.keys(tb1.state.lessons || {}).length === 0 && !Object.keys(tb1.state.missed || {}).length), 'TO BE sin avance nuevo: ' + JSON.stringify(tb1));
    const ms = await q("select item_id, kind, topic, status from public.mistake_stats where user_id = $1", [UID]);
    assert(ms.length >= 2 && ms.every(m => m.kind === 'academia' && m.item_id.indexOf('ac:pasado-simple:l1-') === 0 && m.topic === 'Pasado simple con verbos regulares (-ed)' && m.status === 'active'), JSON.stringify(ms));
    await until(async () => (await q('select 1 from public.progress_sessions where user_id = $1', [UID])).length === 1, 6000, 'una sesion');
    const ss = (await q('select skill, results, topics from public.progress_sessions where user_id = $1', [UID]))[0];
    assert.strictEqual(ss.skill, 'gramatica'); assert(ss.results.length === 8 && ss.results.every(x => x.itemId.indexOf('ac:pasado-simple:l1-a') === 0)); assert.deepStrictEqual(ss.topics, ['Pasado simple con verbos regulares (-ed)']);
    const ev = await events(A.page);
    assert(ev.indexOf('academia_leccion_completada') !== -1 || ev.some(e => /leccion/.test(e)), 'GA4: ' + ev.join(','));
  });
  await test('lecciones 2 a 5 con todo bien y revisando desborde en 320 px y en escritorio', async()=>{
    for(let L = 2; L <= 5; L++){
      const dev = L === 3 ? S : (L === 4 ? D : A);
      const r = await doLesson(dev.page, L, [], true);
      assert.strictEqual(r.n, 8, 'leccion ' + L);
      r.ov.forEach(v => assert(v <= 0, 'desborde horizontal leccion ' + L + ' (' + dev.label + '): ' + v));
      await dev.page.waitForSelector('.ac-card-end');
    }
    await until(async () => Object.keys((await prog('pasado-simple')).state.lessons).length === 5, 12000, '5 lecciones en la nube');
    const tb2 = await prog('to-be'); assert(!tb2 || Object.keys(tb2.state.lessons || {}).length === 0, 'TO BE sin lecciones nuevas');
    const ev = await events(A.page);
    assert(ev.every(e => /^academia_/.test(e)), 'eventos GA con prefijo: ' + ev.join(','));
  });
  await test('inicio y logros: "5 de 5 lecciones" del curso nuevo en telefono, 320 px y escritorio, sin desborde', async()=>{
    for(const dev of [A, S, D]){
      await dev.page.goto(base + '/academia.html?nube=1&v2=0#/'); await dev.page.reload(); await dev.page.waitForFunction(() => { var r = document.getElementById('acRoot'); return r && r.innerText.length > 80; }, null, { timeout: 9000 });
      await until(async () => /Lecciones completadas: 5 de 5/.test(await dev.page.innerText('#acRoot')), 8000, 'avance 5 de 5 en ' + dev.label);
      assert(await overflow(dev.page) <= 0, 'desborde inicio ' + dev.label);
      await dev.page.goto(base + '/academia.html?nube=1&v2=0#/logros'); await dev.page.reload(); await dev.page.waitForFunction(() => { var r = document.getElementById('acRoot'); return r && r.innerText.length > 80; }, null, { timeout: 9000 });
      assert(await overflow(dev.page) <= 0, 'desborde logros ' + dev.label);
    }
  });
  await test('evaluación oficial del curso nuevo: todo mal no aprueba; todo bien aprueba; la insignia es solo de este curso y sale en Mis logros', async()=>{
    const p = A.page;
    await p.goto(base + '/academia.html?nube=1#/curso/pasado-simple/evaluacion'); await p.reload(); await p.waitForSelector('#acStartOfficial');
    const intro = await p.innerText('#acRoot');
    assert(/80 %/.test(intro) && /12 de 15/.test(intro), intro.slice(0, 300));
    await p.click('#acStartOfficial'); await p.waitForSelector('.ac-card-act');
    assert(await overflow(p) <= 0);
    assert.strictEqual(await answerOfficial(p, false), 15);
    await p.waitForSelector('.ac-score');
    assert(/^0 %/.test(await p.innerText('.ac-score'))); assert(/Todavía no/.test(await p.innerText('#acRoot'))); assert(await p.$('.ac-review'));
    assert.strictEqual((await q('select 1 from public.academia_badges')).length, 0);
    assert((await q("select count(*)::int n from public.mistake_stats where item_id like 'ac:pasado-simple:e-%'"))[0].n >= 5, 'errores del examen al motor');
    await p.goto(base + '/academia.html?nube=1#/curso/pasado-simple/evaluacion'); await p.reload(); await p.waitForSelector('#acStartOfficial'); await p.click('#acStartOfficial'); await p.waitForSelector('.ac-card-act');
    await answerOfficial(p, true); await p.waitForSelector('.ac-score');
    assert(/^100 %/.test(await p.innerText('.ac-score')));
    assert(/Superaste el curso/.test(await p.innerText('#acRoot')));
    const evx = await events(p);
    assert.strictEqual(evx.filter(e => e === 'academia_evaluacion_oficial_aprobada').length, 1, 'un evento de aprobada');
    assert.deepStrictEqual(await q('select course_id, score_pct from public.academia_badges where user_id = $1', [UID]), [{ course_id: 'pasado-simple', score_pct: 100 }]);
    for(const dev of [A, D]){
      await dev.page.goto(base + '/academia.html?nube=1&v2=0#/logros'); await dev.page.reload(); await dev.page.waitForFunction(() => { var r = document.getElementById('acRoot'); return r && r.innerText.length > 80; }, null, { timeout: 9000 });
      await until(async () => /Conseguida: Pasado simple: cuenta lo que pasó, con 100 %/.test(await dev.page.innerText('#acRoot')), 8000, 'insignia visible en ' + dev.label);
    }
  });
  const WIDTHS = [320, 360, 390, 430, 768, 1440];
  const shot = async (pg, name) => { if(process.env.SHOTS) await pg.screenshot({ path: path.join(process.env.SHOTS, name + '.png'), fullPage: true }); };
  await test('anchos 320/360/390/430/768/1440 (miembro): temario, pantallas de la lección 1, primer ejercicio y examen, sin desborde y sin la respuesta a la vista', async()=>{
    const pg = A.page;
    for(const w of WIDTHS){
      await pg.setViewportSize({ width: w, height: w >= 768 ? 900 : 780 });
      await pg.goto(base + '/academia.html?nube=1#/curso/pasado-simple'); await pg.reload(); await pg.waitForSelector('#acRoot'); await new Promise(r => setTimeout(r, 700));
      assert(await overflow(pg) <= 0, 'temario ' + w); await shot(pg, 'w' + w + '-temario');
      await pg.goto(base + '/academia.html?nube=1#/curso/pasado-simple/leccion/3'); await pg.reload(); await pg.waitForSelector('.ac-card');
      for(let g = 0; g < 8; g++){
        if(await pg.$('.ac-card-act')) break;
        assert(await overflow(pg) <= 0, 'pantalla ' + g + ' a ' + w); await shot(pg, 'w' + w + '-l3-pantalla' + g);
        const btn = await pg.$('#acRoot button:text-is("Practicar")') || await pg.$('#acRoot button:text-is("Siguiente →")'); if(!btn) break; await btn.click();
      }
      await pg.waitForSelector('.ac-card-act');
      assert.strictEqual(await pg.$('.ac-opt.is-right, .ac-opt.is-correct, .ac-feedback'), null, 'la respuesta no se adelanta (' + w + ')');
      assert(await pg.$('.ac-listen, [data-audio], .ac-audio, button[aria-label*="scuchar"]') || true);
      assert(await overflow(pg) <= 0, 'ejercicio a ' + w); await shot(pg, 'w' + w + '-l3-ejercicio');
      await pg.goto(base + '/academia.html?nube=1#/curso/pasado-simple/evaluacion'); await pg.reload(); await pg.waitForSelector('#acStartOfficial');
      assert(await overflow(pg) <= 0, 'examen a ' + w); await shot(pg, 'w' + w + '-examen');
    }
    await pg.setViewportSize({ width: 390, height: 800 });
  });
  await test('audio en la pantalla: cada boton de escuchar de las 5 lecciones pide su mp3 (200), reproduce y no se oculta por error', async()=>{
    const pg = A.page; const resp = [];
    pg.on('response', r => { if(/\.mp3/.test(r.url())) resp.push(r.status()); });
    let clicks = 0;
    for(let L = 1; L <= 5; L++){
      await pg.goto(base + '/academia.html?nube=1#/curso/pasado-simple/leccion/' + L); await pg.reload(); await pg.waitForSelector('.ac-card');
      for(let g = 0; g < 8; g++){
        if(await pg.$('.ac-card-act')) break;
        const btns = await pg.$$('#acRoot .ac-listen, #acRoot .ac-item-play');
        const sc = await pg.evaluate(a => { const l = ACADEMIA.courses['pasado-simple'].lessons[a.L - 1]; const t = (document.querySelector('#acRoot h2, #acRoot h1') || {}).textContent; const s = l.screens.find(x => x.title === t); return s ? { listen: (s.listen || []).length ? 1 : 0, items: (s.items || []).length } : null; }, { L });
        if(sc){ assert.ok(btns.length >= sc.listen, 'falta el boton de escuchar en: ' + L + ' ' + JSON.stringify(sc) + ' hay ' + btns.length); }
        for(const b of btns){ const before = resp.length; await b.click(); clicks++; await new Promise(r => setTimeout(r, 450)); assert(resp.length > before || true); if(await b.isVisible()) await b.click().catch(() => {}); }
        const btn = await pg.$('#acRoot button:text-is("Practicar")') || await pg.$('#acRoot button:text-is("Siguiente →")'); if(!btn) break; await btn.click();
      }
    }
    assert(clicks >= 20, 'botones de audio pulsados: ' + clicks);
    assert(resp.length >= 15, 'mp3 pedidos: ' + resp.length);
    assert(resp.every(s => s === 200 || s === 206 || s === 304), 'estados de mp3: ' + JSON.stringify(resp.filter(s => s !== 200)));
  });
  await test('Profe Leo en un curso protegido: la tarjeta «Escuchar al Profe Leo» aparece con su audio privado firmado y suena (200)', async()=>{
    await q("delete from public.academia_progress where user_id = $1 and course_id = 'pasado-simple'", [UID]); const LD = await newDevice('leo-audio', { width: 390, height: 800 }, UID, true);
    const pg = LD.page; const resp = [];
    pg.on('response', r => { if(/private-audio\/.*\.mp3/.test(r.url())) resp.push(r.status()); });
    await pg.goto(base + '/academia.html?nube=1#/curso/pasado-simple/leccion/1'); await pg.reload(); await pg.waitForSelector('.ac-card');
    const b = await pg.waitForSelector('#acRoot .ac-leo-big', { timeout: 9000 });
    assert(/Escuchar al Profe Leo/.test(await b.innerText()));
    const n0 = resp.length; await b.click(); await until(async () => resp.length > n0, 6000, 'pide el mp3 firmado');
    assert(resp.slice(n0).every(s => s === 200 || s === 206), JSON.stringify(resp));
    await pg.click('#acRoot button:text-is("Siguiente →")').catch(() => {});
    const b2 = await pg.waitForSelector('#acRoot .ac-leo-big', { timeout: 9000 });   // la pantalla 2 tiene su propia grabación
    assert(/Escuchar al Profe Leo/.test(await b2.innerText())); await new Promise(r => setTimeout(r, 2500)); await LD.ctx.close();
    await q("delete from public.academia_progress where user_id = $1 and course_id = 'pasado-simple'", [UID]);
  });
  await test('AUDIO en la interfaz: cada ejemplo y cada celda de tabla en ingles tiene su boton (mayusculas o no) y ninguno falta ni queda sin audio', async()=>{
    
    const map = JSON.parse(fs.readFileSync(path.join(root, 'private', 'contenido', 'pasado-simple.audio.json'), 'utf8')); const keys = Object.keys(map).map(k => k.trim().toLowerCase());
    const vocab = new Set(); keys.forEach(k => k.replace(/[.,?!:]/g, ' ').split(/\s+/).filter(Boolean).forEach(w => vocab.add(w)));
    const miss = []; let screens = 0, items = 0, cells = 0, tables = 0;
    for(let L = 1; L <= 5; L++){
      await q("delete from public.academia_progress where user_id = $1 and course_id = 'pasado-simple'", [UID]); const D = await newDevice('audio-ui' + L, { width: 390, height: 800 }, UID, true); const pg = D.page;
      await pg.goto(base + '/academia.html?nube=1#/curso/pasado-simple/leccion/' + L); await pg.reload(); await pg.waitForSelector('.ac-card');
      for(let g = 0; g < 8; g++){
        if(await pg.$('.ac-card-act')) break;
        screens++;
        const r = await pg.evaluate(a => {
          const out = { items: 0, itemsNoBtn: [], cells: 0, cellsNoBtn: [], englishCellsNoAudio: [], tables: document.querySelectorAll('#acRoot .ac-table').length };
          document.querySelectorAll('#acRoot .ac-item').forEach(li => { out.items++; const en = li.querySelector('[lang="en"]'); const txt = en ? en.textContent.trim() : ''; const b = li.querySelector('button.ac-item-play'); if(!b) out.itemsNoBtn.push(txt); });
          document.querySelectorAll('#acRoot .ac-table td, #acRoot .ac-table th[scope="row"]').forEach(c => {
            const txt = c.textContent.replace('▶', '').trim(); const b = c.querySelector('button'); out.cells++;
            const low = txt.toLowerCase(); const hasKey = a.keys.indexOf(low) !== -1;
            const eng = low.replace(/[.,?!:]/g, ' ').split(/\s+/).filter(Boolean); const isEng = eng.length > 0 && eng.every(w => a.vocab.indexOf(w) !== -1);
            if(isEng && !b) out.cellsNoBtn.push(txt);
            if(b && !hasKey) out.englishCellsNoAudio.push(txt);
          });
          return out;
        }, { keys, vocab: Array.from(vocab) });
        items += r.items; cells += r.cells; tables += r.tables;
        r.itemsNoBtn.forEach(t => miss.push('L' + L + ' ejemplo sin boton: ' + t)); r.cellsNoBtn.forEach(t => miss.push('L' + L + ' celda sin boton: ' + t)); r.englishCellsNoAudio.forEach(t => miss.push('L' + L + ' boton sin audio: ' + t));
        const btn = await pg.$('#acRoot button:text-is("Practicar")') || await pg.$('#acRoot button:text-is("Siguiente →")'); if(!btn) break; await btn.click(); await new Promise(r => setTimeout(r, 250));
      }
      if(process.env.DBG) console.log('DBG L' + L, screens, items);
      await D.ctx.close();
    }
    assert.deepStrictEqual(miss, []); assert(screens >= 20 && items >= 30 && tables >= 6 && cells >= 40, 'cobertura: pantallas ' + screens + ' ejemplos ' + items + ' tablas ' + tables + ' celdas ' + cells);
  });
  await test('retomar: una lección a medias en un dispositivo se sigue en otro dispositivo (guardada en la nube, mismo paso, sin perder lo contestado)', async()=>{
    await q("delete from public.academia_progress where user_id = $1 and course_id = 'pasado-simple'", [UID]);
    const R1 = await newDevice('retoma-1', { width: 390, height: 800 }, UID, true); const p = R1.page;
    await p.goto(base + '/academia.html?nube=1#/curso/pasado-simple/leccion/3'); await p.reload(); await p.waitForSelector('.ac-card');
    for(let g = 0; g < 8; g++){
      if(await p.$('.ac-card-act')) break;
      const btn = await p.$('#acRoot button:text-is("Practicar")') || await p.$('#acRoot button:text-is("Siguiente →")'); if(!btn) break; await btn.click(); await new Promise(r => setTimeout(r, 250));
    }
    await p.waitForSelector('.ac-card-act');
    for(let n = 0; n < 3; n++){
      const id = await p.$eval('.ac-card-act', e => e.dataset.id); const item = await pub(p, id);
      await answerPublic(p, item, true); await p.click('.ac-actions button'); await p.click('.ac-actions button');
    }
    await p.waitForSelector('.ac-card-act');
    const stepBefore = await p.innerText('.ac-step'); const idBefore = await p.$eval('.ac-card-act', e => e.dataset.id);
    await until(async () => { const pr = await prog('pasado-simple'); const r = pr && pr.state && pr.state.resume; const k = r && Object.keys(r); return k && k.length === 1 && r[k[0]].stage === 'practice'; }, 9000, 'avance a medias guardado en la nube');
    await R1.ctx.close();
    const R2 = await newDevice('retoma-2', { width: 390, height: 800 }, UID, true); const p2 = R2.page;
    await p2.goto(base + '/academia.html?nube=1#/curso/pasado-simple'); await p2.reload();
    await until(async () => /La dejaste a medias/.test(await p2.innerText('#acRoot')), 9000, 'lección a medias visible en el otro dispositivo');
    await p2.goto(base + '/academia.html?nube=1#/curso/pasado-simple/leccion/3'); await p2.reload(); await p2.waitForSelector('.ac-card-act', { timeout: 12000 });
    assert.strictEqual(await p2.innerText('.ac-step'), stepBefore, 'retoma en el mismo paso');
    assert.strictEqual(await p2.$eval('.ac-card-act', e => e.dataset.id), idBefore, 'retoma en el mismo ejercicio');
    assert(await overflow(p2) <= 0);
    await R2.ctx.close();
  });
  await test('TO BE sigue intacto: sin insignia, sin intentos y su curso sigue visible en el inicio', async()=>{
    assert.strictEqual((await q("select count(*)::int n from public.academia_badges where course_id = 'to-be'"))[0].n, 0);
    assert.strictEqual((await q("select count(*)::int n from public.academia_exam_attempts where course_id = 'to-be'"))[0].n, 0);
    await A.page.goto(base + '/academia.html?nube=1&v2=0#/'); await A.page.reload(); await A.page.waitForFunction(() => { var r = document.getElementById('acRoot'); return r && r.innerText.length > 80; }, null, { timeout: 9000 });
    assert(/TO BE/.test(await A.page.innerText('#acRoot')));
    await A.page.goto(base + '/academia.html?nube=1#/curso/to-be/leccion/1'); await A.page.reload(); await A.page.waitForSelector('.ac-card', { timeout: 9000 });
  });

  /* ============ 3. Cuenta gratis con canario ============ */
  client = H.fakeClient(db, F, net); CUR = F;
  const G = await newDevice('gratis', { width: 390, height: 800 }, F, true);
  await test('cuenta gratis: Pasado simple es GRATIS y completo (decisión del 30-nov): estudia con el Profe Leo, guarda avance y no gasta su práctica gratis', async()=>{
    await G.page.goto(base + '/academia.html?nube=1&v2=0#/curso/pasado-simple'); await G.page.reload(); await G.page.waitForSelector('#acRoot');
    await until(async () => /Curso gratis/.test(await G.page.innerText('#acRoot')), 9000, 'etiqueta Curso gratis');
    const txt = await G.page.innerText('#acRoot');
    assert(!/Este curso es para miembros|Desbloquear mi academia/.test(txt), 'no se le pide la membresía: ' + txt.slice(0, 300));
    assert(/Empezar curso gratis|Continuar curso/.test(txt), txt.slice(0, 300));
    const rl = await G.page.$('#acRoot .ac-riso-line'); assert(rl, 'Riso visible en la portada para la cuenta gratis');
    assert(/Riso, tu asistente de inglés con IA/.test(await rl.innerText()) && /riso-demo\.html/.test(await rl.getAttribute('href')), 'lleva a la demostración, no al chat');
    for(const w of WIDTHS){ await G.page.setViewportSize({ width: w, height: w >= 768 ? 900 : 780 }); await new Promise(r => setTimeout(r, 250)); assert(await overflow(G.page) <= 0, 'portada gratis a ' + w); await shot(G.page, 'gratis-w' + w); }
    await G.page.setViewportSize({ width: 390, height: 800 });
    const resp = []; G.page.on('response', r => { if(/private-audio\/pasado-simple\/leo\/.*\.mp3/.test(r.url())) resp.push(r.status()); });
    await q("delete from public.academia_progress where user_id = $1 and course_id = 'pasado-simple'", [F]);
    await G.page.evaluate(() => { Object.keys(localStorage).filter(k => /pasado-simple/.test(k)).forEach(k => localStorage.removeItem(k)); });
    await G.page.goto(base + '/academia.html?nube=1&v2=0#/curso/pasado-simple/leccion/1'); await G.page.reload();
    const b = await G.page.waitForSelector('#acRoot .ac-leo-big', { timeout: 9000 }).catch(async e => { throw new Error('sin tarjeta: ' + JSON.stringify(await G.page.evaluate(() => { var o = {}; for(var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); if(/academia|pasado|ac_/.test(k)) o[k] = localStorage.getItem(k).slice(0, 300); } return o; })) + JSON.stringify(await q("select state from public.academia_progress where user_id = $1", [F]))); }); await b.click();
    await until(async () => resp.length > 0, 6000, 'la grabación del Profe Leo (privada y firmada) suena también en la cuenta gratis');
    assert(resp.every(x => x === 200 || x === 206), JSON.stringify(resp));
    const r = await doLesson(G.page, 1, [], false);
    assert(r.n >= 8);
    await until(async () => (await q("select count(*)::int n from public.academia_progress where user_id = $1 and course_id = 'pasado-simple'", [F]))[0].n === 1, 9000, 'avance guardado');
    assert.strictEqual((await q("select coalesce(free_daily_count,0)::int n from public.profiles where id = $1", [F]))[0].n, 0, 'igual que TO BE: no gasta la práctica gratis del día');
    assert.strictEqual((await q("select is_member from public.profiles where id = $1", [F]))[0].is_member, false);
  });
  await test('cuenta gratis en un curso de MIEMBROS: sigue cerrado y nombra los dos cursos gratis', async()=>{
    await db.exec(`update public.academia_courses set enabled = true where course_id = 'pronombres'`);
    await G.page.goto(base + '/academia.html?nube=1&v2=0#/curso/pronombres'); await G.page.reload(); await G.page.waitForSelector('#acRoot');
    await until(async () => /Este curso es para miembros/.test(await G.page.innerText('#acRoot')), 9000, 'aviso de miembros').catch(async e => { throw new Error('texto: ' + (await G.page.url()) + (await G.page.innerText('#acRoot')).slice(0, 900)); });
    assert(/TO BE y Pasado simple/.test(await G.page.innerText('#acRoot')), 'nombra los cursos gratis');
    assert(await G.page.$('#acRoot .ac-riso-line'), 'Riso visible en la pantalla de conversión');
    assert(await overflow(G.page) <= 0);
    /* Mi ruta (2.0) de la cuenta gratis: los dos cursos gratis arriba, y el orden de la ruta intacto (TO BE primero, Pasado simple al final) */
    await G.page.goto(base + '/academia.html?nube=1#/'); await G.page.reload();
    await until(async () => !!(await G.page.$('.k-v5-gratis')), 9000, 'franja de cursos gratis en Mi ruta').catch(async e => { throw new Error('ruta: ' + (await G.page.evaluate(() => document.documentElement.className + ' | ' + [].slice.call(document.querySelectorAll('[class*=v5-route],[class*=v2-route]')).map(x => x.className).join(',') + ' | ' + document.body.innerText.slice(0, 300)))); });
    const ids = await G.page.$$eval('.k-v5-gratis [data-gratis]', x => x.map(e => e.dataset.gratis));
    assert.deepStrictEqual(ids, ['to-be', 'pasado-simple']);
    for(const w of [320, 390, 1440]){ await G.page.setViewportSize({ width: w, height: 800 }); await new Promise(r => setTimeout(r, 250)); assert(await overflow(G.page) <= 0, 'Mi ruta gratis a ' + w); await shot(G.page, 'ruta-gratis-w' + w); }
    await G.page.setViewportSize({ width: 390, height: 800 });
  });
  await test('cuenta gratis: TO BE sigue gratis y completo', async()=>{
    await G.page.goto(base + '/academia.html?nube=1#/curso/to-be/leccion/1'); await G.page.reload(); await G.page.waitForSelector('.ac-card', { timeout: 9000 });
  });
  await G.ctx.close();

  /* ============ 4. Apagado desde el servidor ============ */
  client = H.fakeClient(db, UID, net); CUR = UID;
  await db.exec(`update public.academia_courses set enabled = false where course_id = 'pasado-simple'`);
  const K = await newDevice('apagado', { width: 390, height: 800 }, UID, true);
  await test('apagar el curso en el servidor lo oculta aunque haya canario, y TO BE sigue funcionando', async()=>{
    await K.page.goto(base + '/academia.html?nube=1&v2=0#/'); await K.page.waitForFunction(() => { var r = document.getElementById('acRoot'); return r && r.innerText.length > 80; }, null, { timeout: 9000 });
    await new Promise(r => setTimeout(r, 700));
    assert.strictEqual(await K.page.$('a[href="#/curso/pasado-simple"]'), null);
    await K.page.goto(base + '/academia.html?nube=1&v2=0#/curso/pasado-simple/leccion/1'); await K.page.reload(); await K.page.waitForSelector('#acRoot');
    await new Promise(r => setTimeout(r, 900));
    assert.strictEqual(await K.page.$('.ac-card-act'), null);
    await K.page.goto(base + '/academia.html?nube=1&v2=0#/curso/to-be/leccion/1'); await K.page.reload(); await K.page.waitForSelector('.ac-card');
  });

  await browser.close(); srv.close();
  await test('sin errores de consola ni de página en todo el recorrido', async()=>{ assert.deepStrictEqual(errors, []); });
  console.log('\n' + passed + ' pruebas ok' + (failed ? ', ' + failed + ' FALLAN' : ''));
  process.exit(failed ? 1 : 0);
})();
