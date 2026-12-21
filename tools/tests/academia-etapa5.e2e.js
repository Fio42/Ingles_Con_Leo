#!/usr/bin/env node
/* Etapa 5 en el NAVEGADOR: cursos FUTURO y SHOULD, MUST y HAVE TO (copia de academia-etapa4.e2e.js, 16 dic 2026) (PGlite como servidor, nada de Supabase real).
   Corre con:  NODE_PATH=<node_modules con playwright y pglite> node tools/tests/academia-etapa5.e2e.js
   Los cursos se ENCIENDEN SOLO DENTRO DE LA PRUEBA (fila enabled=true en el Postgres de la prueba + canario en el navegador).
   Cubre, por curso: oculto sin canario aunque la fila este encendida; miembro a 360 px: una leccion completa (pantallas y
   ejercicios, con un error) y la evaluacion final (15 preguntas, todo mal no aprueba, todo bien aprueba con insignia), sin
   desborde horizontal en ningun paso; cuenta gratis: solo temario con aviso de miembros, no practica; apagado en el servidor:
   desaparece aunque haya canario. Al final: ningun error de JavaScript ni de consola.
   Audio: si Leo todavia no genero los mp3 (private/audio/<curso>/), la prueba sirve un mp3 de silencio en su lugar y lo avisa. */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert'), os = require('os'), cp = require('child_process');
const H = require('./academia-pg-helpers.js');
const root = H.root;
let chromium;
try{ chromium = require('playwright').chromium; }catch(e){ require('./omitir.js')('omitida: falta playwright (NODE_PATH=$(npm root -g))'); process.exit(0); }
const CURSOS = process.env.LEO_CURSOS ? process.env.LEO_CURSOS.split(',') : ['futuro', 'should-must', 'pasado-continuo', 'presente-perfecto'];   // Etapas 5 y 6 (Etapa 7: LEO_CURSOS=condicionales,used-to)
const RX_CURSOS = CURSOS.map(c => c.replace(/-/g, '\\-')).join('|');
const W = 360;

/* mp3 de silencio para los audios que Leo aun no genero (solo dentro de la prueba) */
let SILENCIO = null, silencios = 0;
try{ const f = path.join(os.tmpdir(), 'etapa5-silencio.mp3'); if(!fs.existsSync(f)) cp.execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono', '-t', '0.6', '-b:a', '48k', '-y', f]); SILENCIO = fs.readFileSync(f); }catch(e){ SILENCIO = null; }
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml' };
function serve(){
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      const isPriv = u.startsWith('/private-audio/');
      const p = isPriv ? path.join(root, 'private', 'audio', u.slice(15)) : path.join(root, u);
      if(isPriv && !fs.existsSync(p) && SILENCIO && new RegExp('^/private-audio/(' + RX_CURSOS + ')/').test(u)){ silencios++; rsp.writeHead(200, { 'content-type': 'audio/mpeg' }); return rsp.end(SILENCIO); }
      if(!p.startsWith(root) || (!isPriv && /^\/private\//.test(u)) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res(srv));
  });
}
const FAKE_BACKEND = `
var LeoBackend = (function(){
  var CLIENT = {
    rpc: function(fn, args){ return window.__rpc(fn, args); },
    storage: { from: function(bucket){ return { createSignedUrls: function(names, secs){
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
  catch(e){ failed++; console.log('  FALLA ' + name + '\n       ' + String(e.stack || e.message).split('\n').slice(0, 5).join('\n       ')); }
}
async function until(fn, ms, what){
  const t0 = Date.now();
  for(;;){ const v = await fn(); if(v) return v; if(Date.now() - t0 > (ms || 9000)) throw new Error('tiempo agotado esperando: ' + what); await new Promise(r => setTimeout(r, 120)); }
}

(async () => {
  const PGlite = await H.loadPglite();
  if(!PGlite){ require('./omitir.js')('omitida: falta @electric-sql/pglite'); return; }
  console.log('Etapa 5 en el navegador a ' + W + ' px (PGlite): ' + CURSOS.join(', '));
  for(const id of CURSOS) if(!fs.existsSync(path.join(root, 'private', 'contenido', id + '.json'))){ require('./omitir.js')('omitida: falta private/contenido/' + id + '.json'); return; }

  const db = await H.freshDb(PGlite, []);
  for(const m of ['20261028180000_academia_contenido_protegido.sql', '20261129120000_academia_to_be_gratis.sql']) await db.exec(H.read('supabase/migrations/' + m));
  await db.exec(fs.readFileSync(path.join(root, 'private', 'despliegue', 'etapa5', '01_cursos_etapa5_apagados.sql'), 'utf8'));
  await db.exec(fs.readFileSync(path.join(root, 'private', 'despliegue', 'etapa6', '01_cursos_etapa6_apagados.sql'), 'utf8'));
  { const f7 = path.join(root, 'private', 'despliegue', 'etapa7', '01_cursos_etapa7_apagados.sql'); if(fs.existsSync(f7)) await db.exec(fs.readFileSync(f7, 'utf8')); }   // Etapa 7 (21 dic 2026): condicionales y used-to
  const EXAM = {}, BYID = {};
  for(const id of CURSOS){
    await db.exec(fs.readFileSync(path.join(root, 'private', 'seed-academia-contenido-' + id + '.sql'), 'utf8'));
    await db.exec(fs.readFileSync(path.join(root, 'private', 'seed-academia-examen-' + id + '.sql'), 'utf8'));
    EXAM[id] = JSON.parse(fs.readFileSync(path.join(root, 'private', 'academia-examen-' + id + '.json'), 'utf8')).items; BYID[id] = {}; EXAM[id].forEach(b => { BYID[id][b.id] = b; });
  }
  await db.exec('update public.academia_courses set max_attempts_day = 8 where course_id in (' + CURSOS.map(c => "'" + c + "'").join(', ') + ')');
  const UID = H.U.a, F = H.U.free;
  let client = H.fakeClient(db, UID, {});
  const q = async (sql, p) => (await db.query(sql, p)).rows;
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  const errors = [];
  async function newDevice(label, uid, canary, o){
    o = o || {}; const w = o.w || W, movil = w < 700;
    const ctx = await browser.newContext({ viewport: { width: w, height: movil ? 740 : 900 }, isMobile: movil, hasTouch: movil, deviceScaleFactor: movil ? 2 : 1, colorScheme: o.dark ? 'dark' : 'light' });
    await ctx.route('**/supabase.js', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await ctx.route('**/backend.js*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: FAKE_BACKEND }));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|googletagmanager|connect\.facebook|jsdelivr|unpkg/, r => r.abort());
    const page = await ctx.newPage();
    await page.exposeFunction('__rpc', (fn, args) => client.rpc(fn, args));
    await page.exposeFunction('__select', (table, cols, eq) => { let b = client.from(table).select(cols); Object.keys(eq).forEach(k => { b = b.eq(k, eq[k]); }); return b.maybeSingle(); });
    await page.exposeFunction('__pushSession', () => Promise.resolve());
    if(o.dark) await page.addInitScript(() => { try{ localStorage.setItem('icl.theme_claro_20261209', '1'); localStorage.setItem('icl.theme', 'dark'); }catch(e){} });   // la eleccion de la persona (tema.js)
    await page.addInitScript(a => { window.__UID = a.uid; try{ if(a.uid) localStorage.setItem('sb-test-auth-token', JSON.stringify({ user: { id: a.uid } })); }catch(e){} if(a.canary){ try{ localStorage.setItem('leo_academia_canary', '1'); }catch(e){} } }, { uid, canary });
    page.on('console', m => { if(m.type() === 'error' && !/ERR_FAILED|fonts|ERR_BLOCKED|404|net::/.test(m.text())) errors.push(label + ' ' + m.text()); });
    page.on('pageerror', e => errors.push(label + ' PAGEERR ' + e.message));
    return { ctx, page, label };
  }
  async function overflow(p){
    return p.evaluate(() => {
      const vw = document.documentElement.clientWidth; let worst = document.documentElement.scrollWidth - vw;
      document.querySelectorAll('#acRoot *').forEach(el => { const r = el.getBoundingClientRect(); if(!r.width || !r.height) return;
        let s = el.parentElement, scroll = false; while(s && s !== document.body){ const cs = getComputedStyle(s); if(/(auto|scroll|hidden)/.test(cs.overflowX)){ scroll = true; break; } s = s.parentElement; }
        if(!scroll && r.right - vw > worst) worst = Math.round(r.right - vw); });
      return worst;
    });
  }
  const pub = (p, id, aid) => p.evaluate(a => { const C = ACADEMIA.courses[a.id]; const all = []; C.lessons.forEach(l => (l.activities || []).forEach(x => all.push(x))); return all.find(x => x.id === a.aid); }, { id, aid });
  async function answerPublic(p, item, ok){
    const t = item.type;
    if(t === 'choice' || t === 'error'){ const right = t === 'choice' ? item.options[item.answer] : item.options[item.wrong]; await p.click(`.ac-opt >> text="${ok ? right : item.options.find(o => o !== right)}"`); }
    else if(t === 'type'){ await p.fill('.ac-input', ok ? item.accepted[0] : 'zzz'); }
    else if(t === 'order'){ for(const w of (ok ? item.tokens : item.tokens.slice().reverse())) await p.click(`.ac-bank .ac-tok:text-is("${w}")`); }
    else if(t === 'match'){ const ls = item.pairs.map(x => x[0]), rs = item.pairs.map(x => x[1]);
      for(let i = 0; i < ls.length; i++){ const ri = ok ? i : (i + 1) % ls.length; await p.click(`.ac-col:nth-child(1) .ac-mbtn:text-is("${ls[i]}")`); await p.click(`.ac-col:nth-child(2) .ac-mbtn:text-is("${rs[ri]}")`); } }
    else if(t === 'write'){ await p.fill('.ac-input', ok ? item.example : 'hello world'); }
  }
  async function doLesson(p, id, L, wrongIdx){
    await p.goto(base + '/academia.html?nube=1#/curso/' + id + '/leccion/' + L); await p.reload(); await p.waitForSelector('.ac-card');
    const ov = [], audioBtns = [];
    for(let g = 0; g < 8; g++){
      if(await p.$('.ac-card-act') || await p.$('.ac-card-end')) break;
      ov.push(['pantalla ' + (g + 1), await overflow(p)]);
      const tw = await p.evaluate(() => Array.from(document.querySelectorAll('#acRoot .ac-table-wrap')).map(w => w.scrollWidth - w.clientWidth)); tw.forEach(d => ov.push(['tabla de la pantalla ' + (g + 1) + ' (se tendria que deslizar)', d]));
      if(process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, id + '-l' + L + '-p' + (g + 1) + '.png'), fullPage: true });
      audioBtns.push((await p.$$('#acRoot .ac-listen, #acRoot .ac-item-play, #acRoot .ac-cell-play')).length);
      // Con las grabaciones de Leo (private/audio/<curso>/leo/), la primera pantalla de cada lección lleva su tarjeta; sin ellas, ninguna.
      const conLeo = g === 0 && fs.existsSync(path.join(root, 'private', 'audio', id, 'leo', 'exp-0' + L + '.mp3'));
      if(conLeo) assert(await p.$('.ac-profe'), 'la tarjeta «Escuchar al Profe Leo» aparece en la primera pantalla de la lección ' + L);
      else assert.strictEqual(await p.$('.ac-profe'), null, 'sin grabacion del Profe Leo no aparece su tarjeta');
      const btn = await p.$('#acRoot button:text-is("Practicar")') || await p.$('#acRoot button:text-is("Siguiente →")'); if(!btn) break; await btn.click();
    }
    await p.waitForSelector('.ac-card-act');
    let n = 0, g = 0;
    while(g++ < 40){
      if(await p.$('.ac-card-end')) break;
      const aid = await p.$eval('.ac-card-act', e => e.dataset.id); const item = await pub(p, id, aid);
      await answerPublic(p, item, !(wrongIdx || []).includes(n));
      ov.push([aid, await overflow(p)]);
      await p.click('.ac-actions button'); ov.push([aid + ' corregido', await overflow(p)]); await p.click('.ac-actions button'); n++;
    }
    await p.waitForSelector('.ac-card-end'); ov.push(['final', await overflow(p)]);
    return { n, ov, audioBtns };
  }
  async function answerOfficial(p, id, ok){
    let n = 0; const ov = [];
    while(await p.$('.ac-card-act')){
      const eid = await p.$eval('.ac-card-act', e => e.dataset.id); const b = BYID[id][eid]; assert(b, 'pregunta desconocida ' + eid);
      if(b.type === 'choice' || b.type === 'error'){ const right = b.answer.correct; await p.click(`.ac-opt >> text="${ok ? right : b.public.options.find(o => o !== right)}"`); }
      else if(b.type === 'type'){ await p.fill('.ac-input', ok ? b.answer.accepted[0] : 'zzz'); }
      else if(b.type === 'order'){ for(const w of (ok ? b.answer.order : b.answer.order.slice().reverse())) await p.click(`.ac-bank .ac-tok:text-is("${w}")`); }
      ov.push([eid, await overflow(p)]);
      await p.click('.ac-actions button'); n++; assert(n < 40);
    }
    return { n, ov };
  }
  const bad = ov => ov.filter(x => x[1] > 0).map(x => x[0] + ': ' + x[1] + ' px');

  for(const id of CURSOS){
    const NAME = JSON.parse(fs.readFileSync(path.join(root, 'private', 'contenido', id + '.json'), 'utf8')).course;
    /* 1. Fila encendida pero SIN canario: el sitio no muestra el curso (sigue oculto hasta que Leo lo apruebe) */
    await db.exec(`update public.academia_courses set enabled = true where course_id = '${id}'`);
    client = H.fakeClient(db, UID, {});
    const N = await newDevice(id + ' sin-canario', UID, false);
    await test(id + ': oculto para el miembro sin canario (aunque la fila esté encendida): sin enlace en la ruta y la dirección directa vuelve al inicio', async () => {
      await N.page.goto(base + '/academia.html?nube=1#/'); await N.page.waitForFunction(() => { const r = document.getElementById('acRoot'); return r && r.innerText.length > 80; }, null, { timeout: 9000 });
      await new Promise(r => setTimeout(r, 700));
      assert.strictEqual(await N.page.$('a[href="#/curso/' + id + '"]'), null, 'sin enlace');
      await N.page.goto(base + '/academia.html?nube=1#/curso/' + id + '/leccion/1'); await new Promise(r => setTimeout(r, 900));
      assert.strictEqual(await N.page.$('.ac-card-act'), null, 'no se puede estudiar sin canario');
      assert(!new RegExp('curso/(' + RX_CURSOS + ')').test(await N.page.evaluate(() => location.hash)), 'vuelve al inicio: ' + await N.page.evaluate(() => location.hash));
    });
    await N.ctx.close();

    /* 2. Miembro con canario a 360 px: leccion 1 completa y evaluacion */
    const A = await newDevice(id + ' miembro-360', UID, true);
    /* 16 dic 2026: «¿Ya lo sabes? Haz la evaluación» en la portada de quien no ha empezado ni evaluado el curso. */
    await test(id + ': portada sin empezar: «¿Ya lo sabes? Haz la evaluación» lleva a la evaluación, sin desborde', async () => {
      await A.page.goto(base + '/academia.html?nube=1#/curso/' + id); await A.page.reload(); await A.page.waitForSelector('#acRoot');
      await until(async () => !!(await A.page.$('[data-ya-lo-se]')), 9000, 'botón ¿Ya lo sabes?');
      assert.strictEqual(await A.page.$eval('[data-ya-lo-se]', a => a.getAttribute('href') + '|' + a.textContent.trim()), '#/curso/' + id + '/evaluacion|¿Ya lo sabes? Haz la evaluación');
      assert.deepStrictEqual(bad([['portada', await overflow(A.page)]]), []);
    });
    await test(id + ': lección 1 completa a 360 px (5 pantallas y 8 ejercicios, 1 error que vuelve al final), sin desborde, progreso y errores guardados', async () => {
      const r = await doLesson(A.page, id, 1, [2]);
      assert.strictEqual(r.n, 9, 'ocho ejercicios y el fallado vuelve a salir: ' + r.n);
      assert.deepStrictEqual(bad(r.ov), [], 'desborde horizontal');
      assert(r.audioBtns.length === 5 && r.audioBtns.every(n => n >= 1), 'botones de escuchar en cada pantalla: ' + r.audioBtns.join(','));
      await until(async () => { const p = (await q('select state from public.academia_progress where user_id = $1 and course_id = $2', [UID, id]))[0]; return p && p.state.lessons && Object.values(p.state.lessons).some(x => x.done); }, 9000, 'progreso en la nube');
      const ms = await q("select item_id, topic from public.mistake_stats where user_id = $1 and item_id like $2", [UID, 'ac:' + id + ':%']);
      assert(ms.length >= 1, 'el error llega al motor adaptativo');
    });
    await test(id + ': lecciones 2 a 5 a 360 px: pantallas (tablas sin deslizar) y ejercicios sin desborde', async () => {
      for(let L = 2; L <= 5; L++){ const r = await doLesson(A.page, id, L, []); assert.strictEqual(r.n, 8, 'leccion ' + L); assert.deepStrictEqual(bad(r.ov), [], 'leccion ' + L); }
    });
    await test(id + ': un botón de escuchar pide su mp3 y responde 200 (audio privado firmado)', async () => {
      const resp = []; A.page.on('response', r => { if(/\/private-audio\//.test(r.url())) resp.push(r.status()); });
      await A.page.goto(base + '/academia.html?nube=1#/curso/' + id + '/leccion/2'); await A.page.reload(); await A.page.waitForSelector('.ac-card');
      const b = await A.page.$('#acRoot .ac-listen, #acRoot .ac-item-play, #acRoot .ac-cell-play'); assert(b, 'hay boton'); await b.click();
      await until(async () => resp.length > 0, 6000, 'mp3 pedido'); assert(resp.every(s => s === 200 || s === 206), JSON.stringify(resp));
    });
    await test(id + ': evaluación final a 360 px: 15 preguntas, todo mal no aprueba; todo bien aprueba con insignia; sin desborde', async () => {
      const p = A.page;
      await p.goto(base + '/academia.html?nube=1#/curso/' + id + '/evaluacion'); await p.reload(); await p.waitForSelector('#acStartOfficial');
      const intro = await p.innerText('#acRoot'); assert(/80 %/.test(intro) && /12 de 15/.test(intro), intro.slice(0, 200));
      assert.deepStrictEqual(bad([['intro', await overflow(p)]]), []);
      await p.click('#acStartOfficial'); await p.waitForSelector('.ac-card-act');
      const r1 = await answerOfficial(p, id, false); assert.strictEqual(r1.n, 15); await p.waitForSelector('.ac-score');
      assert(/^0 %/.test(await p.innerText('.ac-score'))); assert.strictEqual((await q('select 1 from public.academia_badges where course_id = $1', [id])).length, 0);
      await p.goto(base + '/academia.html?nube=1#/curso/' + id + '/evaluacion'); await p.reload(); await p.waitForSelector('#acStartOfficial'); await p.click('#acStartOfficial'); await p.waitForSelector('.ac-card-act');
      const r2 = await answerOfficial(p, id, true); await p.waitForSelector('.ac-score');
      assert(/^100 %/.test(await p.innerText('.ac-score'))); assert(/Superaste el curso/.test(await p.innerText('#acRoot')));
      assert.deepStrictEqual(await q('select course_id, score_pct from public.academia_badges where user_id = $1 and course_id = $2', [UID, id]), [{ course_id: id, score_pct: 100 }]);
      assert.deepStrictEqual(bad(r1.ov.concat(r2.ov, [['resultado', await overflow(p)]])), [], 'desborde en la evaluacion');
      if(process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, id + '-evaluacion-360.png'), fullPage: true });
    });
    await test(id + ': temario a 360 px sin desborde y con el nombre del curso', async () => {
      await A.page.goto(base + '/academia.html?nube=1#/curso/' + id); await A.page.reload(); await A.page.waitForSelector('#acRoot'); await new Promise(r => setTimeout(r, 600));
      assert.deepStrictEqual(bad([['temario', await overflow(A.page)]]), []);
      assert((await A.page.innerText('#acRoot')).indexOf(await A.page.evaluate(i => ACADEMIA.courses[i].lessons[0].title, id)) !== -1, 'se ve la leccion 1');
      assert.strictEqual(await A.page.$('[data-ya-lo-se]'), null, 'con el curso empezado ya no sale «¿Ya lo sabes?»');
      if(process.env.SHOTS) await A.page.screenshot({ path: path.join(process.env.SHOTS, id + '-temario-360.png'), fullPage: true });
    });
    await A.ctx.close();
    /* 2b. Escritorio (1280 px) y modo oscuro (360 y 1280 px): pantallas, un ejercicio y el temario sin desborde (capturas con SHOTS) */
    for(const v of [{ w: 1280, dark: false }, { w: 360, dark: true }, { w: 1280, dark: true }]){
      const D = await newDevice(id + ' ' + v.w + (v.dark ? '-oscuro' : ''), UID, true, v);
      await test(id + ': ' + v.w + ' px' + (v.dark ? ' en modo oscuro' : '') + ': lección 4 (pantallas y ejercicios) y temario sin desborde', async () => {
        const r = await doLesson(D.page, id, 4, []); assert.strictEqual(r.n, 8); assert.deepStrictEqual(bad(r.ov), []);
        await D.page.goto(base + '/academia.html?nube=1#/curso/' + id + '/leccion/4'); await D.page.reload(); await D.page.waitForSelector('.ac-card');
        if(v.dark) assert.strictEqual(await D.page.evaluate(() => document.documentElement.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : '')), 'dark', 'modo oscuro activo');
        if(process.env.SHOTS) await D.page.screenshot({ path: path.join(process.env.SHOTS, id + '-l4-' + v.w + (v.dark ? '-oscuro' : '') + '.png') });
        await D.page.goto(base + '/academia.html?nube=1#/curso/' + id); await D.page.reload(); await D.page.waitForSelector('#acRoot'); await new Promise(r => setTimeout(r, 500));
        assert.deepStrictEqual(bad([['temario', await overflow(D.page)]]), []);
        if(process.env.SHOTS) await D.page.screenshot({ path: path.join(process.env.SHOTS, id + '-temario-' + v.w + (v.dark ? '-oscuro' : '') + '.png') });
      });
      await D.ctx.close();
    }

    /* 3. Cuenta gratis con canario: curso de MIEMBROS */
    client = H.fakeClient(db, F, {});
    const G = await newDevice(id + ' gratis', F, true);
    await test(id + ': cuenta gratis: ve el temario con el aviso de miembros, sin prueba gratis, y no puede estudiar', async () => {
      await G.page.goto(base + '/academia.html?nube=1#/curso/' + id); await G.page.reload(); await G.page.waitForSelector('#acRoot');
      await until(async () => /Este curso es para miembros|para miembros/.test(await G.page.innerText('#acRoot')), 9000, 'aviso de miembros');
      assert.strictEqual(await G.page.$('a[href="#/curso/' + id + '/demo"]'), null, 'sin demo');
      assert.deepStrictEqual(bad([['temario gratis', await overflow(G.page)]]), []);
      await G.page.goto(base + '/academia.html?nube=1#/curso/' + id + '/leccion/1'); await G.page.reload(); await G.page.waitForSelector('#acRoot'); await new Promise(r => setTimeout(r, 900));
      assert.strictEqual(await G.page.$('.ac-card-act'), null, 'una cuenta gratis no practica el curso');
      assert.strictEqual((await q('select count(*)::int n from public.academia_progress where user_id = $1 and course_id = $2', [F, id]))[0].n, 0);
    });
    await G.ctx.close();

    /* 4. Apagado en el servidor (estado real de hoy): oculto aunque haya canario */
    client = H.fakeClient(db, UID, {});
    await db.exec(`update public.academia_courses set enabled = false where course_id = '${id}'`);
    const K = await newDevice(id + ' apagado', UID, true);
    await test(id + ': APAGADO en el servidor: no aparece ni se puede estudiar aunque haya canario, y TO BE sigue funcionando', async () => {
      await K.page.goto(base + '/academia.html?nube=1#/'); await K.page.waitForFunction(() => /Tu ruta de inglés/.test(document.body.innerText), null, { timeout: 9000 });
      await new Promise(r => setTimeout(r, 700));
      assert.strictEqual(await K.page.$('a[href="#/curso/' + id + '"]'), null);
      await K.page.goto(base + '/academia.html?nube=1#/curso/' + id + '/leccion/1'); await K.page.reload(); await K.page.waitForSelector('#acRoot', { state: 'attached' }); await new Promise(r => setTimeout(r, 900));
      assert.strictEqual(await K.page.$('.ac-card-act'), null);
      await K.page.goto(base + '/academia.html?nube=1#/curso/to-be/leccion/1'); await K.page.reload(); await K.page.waitForSelector('.ac-card');
    });
    await K.ctx.close();
  }

  await browser.close(); srv.close();
  await test('sin errores de JavaScript ni de consola en todo el recorrido', async () => { assert.deepStrictEqual(errors, []); });
  if(silencios) console.log('      aviso: ' + silencios + ' audios se sirvieron como silencio porque Leo todavía no generó los mp3 (GENERAR_AUDIOS_ETAPA5.bat)');
  console.log('\n' + passed + ' pruebas ok' + (failed ? ', ' + failed + ' FALLAN' : ''));
  process.exit(failed ? 1 : 0);
})();
