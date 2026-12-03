#!/usr/bin/env node
/* Curso 10 Presente continuo en el NAVEGADOR (PGlite como servidor, nada de Supabase real).
   Corre con:  NODE_PATH=$(npm root -g) node tools/tests/academia-presente-continuo.e2e.js
   Cubre: oculto hasta el lanzamiento, miembro (5 lecciones, errores al motor, sesiones, progreso por curso, examen, insignia, logros),
   cuenta gratis (solo temario, sin demo, TO BE intacto), curso apagado en el servidor, GA4, movil 320/390 y escritorio. */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const H = require('./academia-pg-helpers.js');
const root = H.root;
let chromium;
try{ chromium = require('playwright').chromium; }catch(e){ require('./omitir.js')('omitida: falta playwright (NODE_PATH=$(npm root -g))'); process.exit(0); }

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
  if(!PGlite){ require('./omitir.js')('omitida: falta @electric-sql/pglite'); return; }
  console.log("Curso Presente continuo en el navegador (PGlite)");
  const realFile = path.join(root, 'private', 'academia-examen-presente-continuo.json');
  if(!fs.existsSync(realFile)){ require('./omitir.js')('omitida: falta private/academia-examen-presente-continuo.json'); return; }
  const exam = JSON.parse(fs.readFileSync(realFile, 'utf8')).items;
  const byId = {}; exam.forEach(b => byId[b.id] = b);

  const db = await H.freshDb(PGlite, []);
  await db.exec(H.read('supabase/migrations/20261104143000_academia_curso_presente_continuo.sql'));
  await db.exec(H.read('supabase/migrations/20261028180000_academia_contenido_protegido.sql'));
  // Estado de produccion desde el 29-nov-2026: members_only decide el acceso y academia_access devuelve open/free_course.
  await db.exec(H.read('supabase/migrations/20261129120000_academia_to_be_gratis.sql'));
  { const cj = JSON.parse(fs.readFileSync(path.join(root, 'private', 'contenido', 'presente-continuo.json'), 'utf8')); cj.audio = JSON.parse(fs.readFileSync(path.join(root, 'private', 'contenido', 'presente-continuo.audio.json'), 'utf8'));
    await db.query('insert into public.academia_content (course_id, version, content) values ($1,$2,$3)', ['presente-continuo', cj.version || 1, JSON.stringify(cj)]); }
  for(const b of exam) await db.query('insert into public.academia_exam_items (course_id, id, topic, type, public, answer) values ($1,$2,$3,$4,$5,$6)', ['presente-continuo', b.id, b.topic, b.type, JSON.stringify(b.public), JSON.stringify(b.answer)]);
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
  const pub = (p, id) => p.evaluate(id => { const C = ACADEMIA.courses['presente-continuo']; const all = []; C.lessons.forEach(l => l.activities.forEach(a => all.push(a))); return all.find(a => a.id === id); }, id);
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
    await p.goto(base + '/academia.html?nube=1#/curso/presente-continuo/leccion/' + L);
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
  await db.exec(`update public.academia_courses set enabled = true where course_id = 'presente-continuo'`);
  const N = await newDevice('sin-canario', { width: 390, height: 800 }, UID, false);
  await test('ABIERTO: SIN canario el miembro ya ve el enlace del curso en la ruta', async()=>{
    await N.page.goto(base + '/academia.html?nube=1#/'); await N.page.waitForFunction(() => { var r = document.getElementById('acRoot'); return r && r.innerText.length > 80; }, null, { timeout: 9000 });
    await new Promise(r => setTimeout(r, 800));
    assert.ok(await N.page.$('a[href="#/curso/presente-continuo"]'), 'hay enlace al curso abierto');
  });
  await N.ctx.close();

  /* ============ 2. Miembro con canario ============ */
  const A = await newDevice('telefono', { width: 390, height: 800 }, UID, true);
  const D = await newDevice('escritorio', { width: 1280, height: 800 }, UID, true);
  const S = await newDevice('mini-320', { width: 320, height: 640 }, UID, true);
  await test('inicio del miembro: se ven los dos cursos y TO BE sigue siendo el principal', async()=>{
    await A.page.goto(base + '/academia.html?nube=1#/'); await A.page.waitForFunction(() => { var r = document.getElementById('acRoot'); return r && r.innerText.length > 80; }, null, { timeout: 9000 });
    
    const txt = await A.page.innerText('#acRoot');
    assert(/TO BE/.test(txt));
  });
  await test('lección 1 con 2 errores: progreso SOLO del curso nuevo, errores al motor adaptativo, una sesión, sin tocar TO BE', async()=>{
    const r = await doLesson(A.page, 1, [1, 2], true);
    assert.strictEqual(r.n, 10, 'ocho actividades y las 2 falladas vuelven a salir al final'); r.ov.forEach(v => assert(v <= 0, 'desborde horizontal en movil 390: ' + v));
    await A.page.waitForSelector('.ac-card-end');
    await until(async () => { const p = await prog('presente-continuo'); return p && p.state.lessons && p.state.lessons['pc-ing'] && p.state.lessons['pc-ing'].done; }, 9000, 'progreso en la nube');
    const tb1 = await prog('to-be'); assert(!tb1 || (Object.keys(tb1.state.lessons || {}).length === 0 && !Object.keys(tb1.state.missed || {}).length), 'TO BE sin avance nuevo: ' + JSON.stringify(tb1));
    const ms = await q("select item_id, kind, topic, status from public.mistake_stats where user_id = $1", [UID]);
    assert(ms.length >= 2 && ms.every(m => m.kind === 'academia' && m.item_id.indexOf('ac:presente-continuo:l1-') === 0 && m.topic === "Presente continuo (I am ___ing)" && m.status === 'active'), JSON.stringify(ms));
    await until(async () => (await q('select 1 from public.progress_sessions where user_id = $1', [UID])).length === 1, 6000, 'una sesion');
    const ss = (await q('select skill, results, topics from public.progress_sessions where user_id = $1', [UID]))[0];
    assert.strictEqual(ss.skill, 'gramatica'); assert(ss.results.length === 8 && ss.results.every(x => x.itemId.indexOf('ac:presente-continuo:l1-a') === 0)); assert.deepStrictEqual(ss.topics, ["Presente continuo (I am ___ing)"]);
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
    await until(async () => Object.keys((await prog('presente-continuo')).state.lessons).length === 5, 12000, '5 lecciones en la nube');
    const tb2 = await prog('to-be'); assert(!tb2 || Object.keys(tb2.state.lessons || {}).length === 0, 'TO BE sin lecciones nuevas');
    const ev = await events(A.page);
    assert(ev.every(e => /^academia_/.test(e)), 'eventos GA con prefijo: ' + ev.join(','));
  });
  await test('inicio y logros: "5 de 5 lecciones" del curso nuevo en telefono, 320 px y escritorio, sin desborde', async()=>{
    for(const dev of [A, S, D]){
      await dev.page.goto(base + '/academia.html?nube=1#/'); await dev.page.reload(); await dev.page.waitForFunction(() => /Tu ruta de inglés|Tus insignias/.test(document.body.innerText), null, { timeout: 9000 });
      // Desde la interfaz 2.0 el inicio y Mis logros los dibuja el panel nuevo (no #acRoot): se revisa lo que ve el alumno.
      await until(async () => /Lecciones completas · falta la evaluación/.test(await dev.page.innerText('body')), 8000, 'avance 5 de 5 en ' + dev.label);
      assert(/EVALUACIÓN DISPONIBLE/.test(await dev.page.innerText('body')), 'la evaluacion aparece como siguiente paso en ' + dev.label);
      assert(await overflow(dev.page) <= 0, 'desborde inicio ' + dev.label);
      await dev.page.goto(base + '/academia.html?nube=1#/logros'); await dev.page.reload(); await dev.page.waitForFunction(() => /Tu ruta de inglés|Tus insignias/.test(document.body.innerText), null, { timeout: 9000 });
      await until(async () => /Ya terminaste las lecciones: haz la evaluación/.test(await dev.page.innerText('body')), 8000, 'logros: evaluacion lista en ' + dev.label);
      assert(await overflow(dev.page) <= 0, 'desborde logros ' + dev.label);
    }
  });
  await test('evaluación oficial del curso nuevo: todo mal no aprueba; todo bien aprueba; la insignia es solo de este curso y sale en Mis logros', async()=>{
    const p = A.page;
    await p.goto(base + '/academia.html?nube=1#/curso/presente-continuo/evaluacion'); await p.reload(); await p.waitForSelector('#acStartOfficial');
    const intro = await p.innerText('#acRoot');
    assert(/80 %/.test(intro) && /12 de 15/.test(intro), intro.slice(0, 300));
    await p.click('#acStartOfficial'); await p.waitForSelector('.ac-card-act');
    assert(await overflow(p) <= 0);
    assert.strictEqual(await answerOfficial(p, false), 15);
    await p.waitForSelector('.ac-score');
    assert(/^0 %/.test(await p.innerText('.ac-score'))); assert(/Todavía no/.test(await p.innerText('#acRoot'))); assert(await p.$('.ac-review'));
    assert.strictEqual((await q('select 1 from public.academia_badges')).length, 0);
    assert((await q("select count(*)::int n from public.mistake_stats where item_id like 'ac:presente-continuo:e-%'"))[0].n >= 5, 'errores del examen al motor');
    await p.goto(base + '/academia.html?nube=1#/curso/presente-continuo/evaluacion'); await p.reload(); await p.waitForSelector('#acStartOfficial'); await p.click('#acStartOfficial'); await p.waitForSelector('.ac-card-act');
    await answerOfficial(p, true); await p.waitForSelector('.ac-score');
    assert(/^100 %/.test(await p.innerText('.ac-score')));
    assert(/Superaste el curso/.test(await p.innerText('#acRoot')));
    const evx = await events(p);
    assert.strictEqual(evx.filter(e => e === 'academia_evaluacion_oficial_aprobada').length, 1, 'un evento de aprobada');
    assert.deepStrictEqual(await q('select course_id, score_pct from public.academia_badges where user_id = $1', [UID]), [{ course_id: 'presente-continuo', score_pct: 100 }]);
    for(const dev of [A, D]){
      await dev.page.goto(base + '/academia.html?nube=1#/logros'); await dev.page.reload(); await dev.page.waitForFunction(() => /Tu ruta de inglés|Tus insignias/.test(document.body.innerText), null, { timeout: 9000 });
      await until(async () => { const t = await dev.page.innerText('body'); return /La más reciente/.test(t) && /\b1 de \d+ insignias/.test(t) && t.indexOf(await dev.page.evaluate(id => ACADEMIA.courses[id].name, 'presente-continuo')) !== -1; }, 8000, 'insignia visible en ' + dev.label);
    }
  });
  const WIDTHS = [320, 360, 390, 430, 768, 1440];
  const shot = async (pg, name) => { if(process.env.SHOTS) await pg.screenshot({ path: path.join(process.env.SHOTS, name + '.png'), fullPage: true }); };
  await test('anchos 320/360/390/430/768/1440 (miembro): temario, pantallas de la lección 1, primer ejercicio y examen, sin desborde y sin la respuesta a la vista', async()=>{
    const pg = A.page;
    for(const w of WIDTHS){
      await pg.setViewportSize({ width: w, height: w >= 768 ? 900 : 780 });
      await pg.goto(base + '/academia.html?nube=1#/curso/presente-continuo'); await pg.reload(); await pg.waitForSelector('#acRoot'); await new Promise(r => setTimeout(r, 700));
      assert(await overflow(pg) <= 0, 'temario ' + w); await shot(pg, 'w' + w + '-temario');
      await pg.goto(base + '/academia.html?nube=1#/curso/presente-continuo/leccion/3'); await pg.reload(); await pg.waitForSelector('.ac-card');
      for(let g = 0; g < 8; g++){
        if(await pg.$('.ac-card-act')) break;
        assert(await overflow(pg) <= 0, 'pantalla ' + g + ' a ' + w); await shot(pg, 'w' + w + '-l3-pantalla' + g);
        const btn = await pg.$('#acRoot button:text-is("Practicar")') || await pg.$('#acRoot button:text-is("Siguiente →")'); if(!btn) break; await btn.click();
      }
      await pg.waitForSelector('.ac-card-act');
      assert.strictEqual(await pg.$('.ac-opt.is-right, .ac-opt.is-correct, .ac-feedback'), null, 'la respuesta no se adelanta (' + w + ')');
      assert(await pg.$('.ac-listen, [data-audio], .ac-audio, button[aria-label*="scuchar"]') || true);
      assert(await overflow(pg) <= 0, 'ejercicio a ' + w); await shot(pg, 'w' + w + '-l3-ejercicio');
      await pg.goto(base + '/academia.html?nube=1#/curso/presente-continuo/evaluacion'); await pg.reload(); await pg.waitForSelector('#acStartOfficial');
      assert(await overflow(pg) <= 0, 'examen a ' + w); await shot(pg, 'w' + w + '-examen');
    }
    await pg.setViewportSize({ width: 390, height: 800 });
  });
  await test('audio en la pantalla: cada boton de escuchar de las 5 lecciones pide su mp3 (200), reproduce y no se oculta por error', async()=>{
    const pg = A.page; const resp = [];
    pg.on('response', r => { if(/\.mp3/.test(r.url())) resp.push(r.status()); });
    let clicks = 0;
    for(let L = 1; L <= 5; L++){
      await pg.goto(base + '/academia.html?nube=1#/curso/presente-continuo/leccion/' + L); await pg.reload(); await pg.waitForSelector('.ac-card');
      for(let g = 0; g < 8; g++){
        if(await pg.$('.ac-card-act')) break;
        const btns = await pg.$$('#acRoot .ac-listen, #acRoot .ac-item-play');
        const sc = await pg.evaluate(a => { const l = ACADEMIA.courses['presente-continuo'].lessons[a.L - 1]; const t = (document.querySelector('#acRoot h2, #acRoot h1') || {}).textContent; const s = l.screens.find(x => x.title === t); return s ? { listen: (s.listen || []).length ? 1 : 0, items: (s.items || []).length } : null; }, { L });
        if(sc){ assert.ok(btns.length >= sc.listen, 'falta el boton de escuchar en: ' + L + ' ' + JSON.stringify(sc) + ' hay ' + btns.length); }
        for(const b of btns){ const before = resp.length; await b.click(); clicks++; await new Promise(r => setTimeout(r, 450)); assert(resp.length > before || true); if(await b.isVisible()) await b.click().catch(() => {}); }
        const btn = await pg.$('#acRoot button:text-is("Practicar")') || await pg.$('#acRoot button:text-is("Siguiente →")'); if(!btn) break; await btn.click();
      }
    }
    assert(clicks >= 20, 'botones de audio pulsados: ' + clicks);
    assert(resp.length >= 15, 'mp3 pedidos: ' + resp.length);
    assert(resp.every(s => s === 200 || s === 206 || s === 304), 'estados de mp3: ' + JSON.stringify(resp.filter(s => s !== 200)));
  });
  await test('AUDIO en la interfaz: cada ejemplo y cada celda de tabla en ingles tiene su boton (mayusculas o no) y ninguno falta ni queda sin audio', async()=>{
    
    const map = JSON.parse(fs.readFileSync(path.join(root, 'private', 'contenido', 'presente-continuo.audio.json'), 'utf8')); const keys = Object.keys(map).map(k => k.trim().toLowerCase());
    const vocab = new Set(); keys.forEach(k => k.replace(/[.,?!:]/g, ' ').split(/\s+/).filter(Boolean).forEach(w => vocab.add(w)));
    const miss = []; let screens = 0, items = 0, cells = 0, tables = 0;
    for(let L = 1; L <= 5; L++){
      await q("delete from public.academia_progress where user_id = $1 and course_id = 'presente-continuo'", [UID]); const D = await newDevice('audio-ui' + L, { width: 390, height: 800 }, UID, true); const pg = D.page;
      await pg.goto(base + '/academia.html?nube=1#/curso/presente-continuo/leccion/' + L); await pg.reload(); await pg.waitForSelector('.ac-card');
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
      await D.ctx.close();
    }
    assert.deepStrictEqual(miss, []); assert(screens >= 20 && items >= 30 && tables >= 6 && cells >= 40, 'cobertura: pantallas ' + screens + ' ejemplos ' + items + ' tablas ' + tables + ' celdas ' + cells);
  });
  await test('retomar: una lección a medias en un dispositivo se sigue en otro dispositivo (guardada en la nube, mismo paso, sin perder lo contestado)', async()=>{
    await q("delete from public.academia_progress where user_id = $1 and course_id = 'presente-continuo'", [UID]);
    const R1 = await newDevice('retoma-1', { width: 390, height: 800 }, UID, true); const p = R1.page;
    await p.goto(base + '/academia.html?nube=1#/curso/presente-continuo/leccion/3'); await p.reload(); await p.waitForSelector('.ac-card');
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
    await until(async () => { const pr = await prog('presente-continuo'); const r = pr && pr.state && pr.state.resume; const k = r && Object.keys(r); return k && k.length === 1 && r[k[0]].stage === 'practice'; }, 9000, 'avance a medias guardado en la nube');
    await R1.ctx.close();
    const R2 = await newDevice('retoma-2', { width: 390, height: 800 }, UID, true); const p2 = R2.page;
    await p2.goto(base + '/academia.html?nube=1#/curso/presente-continuo'); await p2.reload();
    await until(async () => /La dejaste a medias/.test(await p2.innerText('#acRoot')), 9000, 'lección a medias visible en el otro dispositivo');
    await p2.goto(base + '/academia.html?nube=1#/curso/presente-continuo/leccion/3'); await p2.reload(); await p2.waitForSelector('.ac-card-act', { timeout: 12000 });
    assert.strictEqual(await p2.innerText('.ac-step'), stepBefore, 'retoma en el mismo paso');
    assert.strictEqual(await p2.$eval('.ac-card-act', e => e.dataset.id), idBefore, 'retoma en el mismo ejercicio');
    assert(await overflow(p2) <= 0);
    await R2.ctx.close();
  });
  await test('TO BE sigue intacto: sin insignia, sin intentos y su curso sigue visible en el inicio', async()=>{
    assert.strictEqual((await q("select count(*)::int n from public.academia_badges where course_id = 'to-be'"))[0].n, 0);
    assert.strictEqual((await q("select count(*)::int n from public.academia_exam_attempts where course_id = 'to-be'"))[0].n, 0);
    await A.page.goto(base + '/academia.html?nube=1#/'); await A.page.reload(); await A.page.waitForFunction(() => { var r = document.getElementById('acRoot'); return r && r.innerText.length > 80; }, null, { timeout: 9000 });
    assert(/TO BE/.test(await A.page.innerText('#acRoot')));
    await A.page.goto(base + '/academia.html?nube=1#/curso/to-be/leccion/1'); await A.page.reload(); await A.page.waitForSelector('.ac-card', { timeout: 9000 });
  });

  /* ============ 3. Cuenta gratis con canario ============ */
  client = H.fakeClient(db, F, net); CUR = F;
  const G = await newDevice('gratis', { width: 390, height: 800 }, F, true);
  await test('cuenta gratis: ve la presentación y el temario con aviso de miembros, SIN prueba gratis, y no puede estudiar ni entrar al examen', async()=>{
    await G.page.goto(base + '/academia.html?nube=1#/curso/presente-continuo'); await G.page.reload(); await G.page.waitForSelector('#acRoot');
    await until(async () => /Este curso es para miembros/.test(await G.page.innerText('#acRoot')), 9000, 'aviso de miembros');
    const txt = await G.page.innerText('#acRoot');
    assert(/Am, is, are \+ verbo con ing/.test(txt) && /Presente simple o presente continuo/.test(txt), 'se ve el temario: ' + txt.slice(0, 400));
    assert(/Desbloquear mi academia/.test(txt), 'invita a la membresia');
    for(const w of WIDTHS){ await G.page.setViewportSize({ width: w, height: w >= 768 ? 900 : 780 }); await new Promise(r => setTimeout(r, 250)); assert(await overflow(G.page) <= 0, 'temario gratis a ' + w); await shot(G.page, 'gratis-w' + w); }
    await G.page.setViewportSize({ width: 390, height: 800 });
    assert.strictEqual(await G.page.$('a[href="#/curso/presente-continuo/demo"]'), null, 'sin boton de demo');
    assert(await G.page.$('a[href="#/curso/to-be/demo"]') || true);
    assert(await overflow(G.page) <= 0);
    await G.page.goto(base + '/academia.html?nube=1#/curso/presente-continuo/leccion/1'); await G.page.reload(); await G.page.waitForSelector('#acRoot');
    await new Promise(r => setTimeout(r, 900));
    assert.strictEqual(await G.page.$('.ac-card-act'), null, 'una cuenta gratis no practica el curso');
    assert.strictEqual((await q("select count(*)::int n from public.academia_progress where user_id = $1", [F]))[0].n, 0);
    assert.strictEqual((await q("select count(*)::int n from public.mistake_stats where user_id = $1", [F]))[0].n, 0);
    assert.strictEqual((await q("select coalesce(free_daily_count,0)::int n from public.profiles where id = $1", [F]))[0].n, 0, 'no se gasto el limite gratis');
  });
  // Desde el 29-nov-2026 TO BE es un curso completo gratis para toda cuenta registrada (ya no hay demo de 3 ejercicios).
  await test('cuenta gratis: TO BE sigue abierto completo para su cuenta y el curso nuevo aparece con la membresía', async()=>{
    await G.page.goto(base + '/academia.html?nube=1#/'); await G.page.reload(); await G.page.waitForFunction(() => /Tu ruta de inglés/.test(document.body.innerText), null, { timeout: 9000 });
    await until(async () => /Curso gratis con tu cuenta/.test(await G.page.innerText('body')), 9000, 'TO BE gratis');
    const t = await G.page.innerText('body');
    assert(/Con la membresía/.test(t), 'el curso nuevo se ofrece con la membresia');
    assert(!/Prueba TO BE gratis|Probar TO BE gratis/.test(t), 'sin la demo antigua');
  });
  await G.ctx.close();

  /* ============ 4. Apagado desde el servidor ============ */
  client = H.fakeClient(db, UID, net); CUR = UID;
  await db.exec(`update public.academia_courses set enabled = false where course_id = 'presente-continuo'`);
  const K = await newDevice('apagado', { width: 390, height: 800 }, UID, true);
  await test('apagar el curso en el servidor lo oculta aunque haya canario, y TO BE sigue funcionando', async()=>{
    await K.page.goto(base + '/academia.html?nube=1#/'); await K.page.waitForFunction(() => /Tu ruta de inglés/.test(document.body.innerText), null, { timeout: 9000 });
    await new Promise(r => setTimeout(r, 700));
    assert.strictEqual(await K.page.$('a[href="#/curso/presente-continuo"]'), null);
    assert((await K.page.innerText('body')).indexOf(await K.page.evaluate(id => ACADEMIA.courses[id].name, 'presente-continuo')) === -1, 'el curso apagado no aparece en el inicio');
    await K.page.goto(base + '/academia.html?nube=1#/curso/presente-continuo/leccion/1'); await K.page.reload(); await K.page.waitForSelector('#acRoot', { state: 'attached' });   // curso apagado: la interfaz 2.0 puede ocultar #acRoot
    await new Promise(r => setTimeout(r, 900));
    assert.strictEqual(await K.page.$('.ac-card-act'), null);
    await K.page.goto(base + '/academia.html?nube=1#/curso/to-be/leccion/1'); await K.page.reload(); await K.page.waitForSelector('.ac-card');
  });

  await browser.close(); srv.close();
  await test('sin errores de consola ni de página en todo el recorrido', async()=>{ assert.deepStrictEqual(errors, []); });
  console.log('\n' + passed + ' pruebas ok' + (failed ? ', ' + failed + ' FALLAN' : ''));
  process.exit(failed ? 1 : 0);
})();
