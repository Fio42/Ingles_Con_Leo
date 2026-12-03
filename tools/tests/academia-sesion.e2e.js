#!/usr/bin/env node
/* Academia con la nube encendida cuando la SESION deja de ser valida (y otros fallos del servidor), en el navegador real
   y con la base real de la migracion (PGlite). No toca Supabase. Usa el reloj simulado de Playwright para adelantar
   el tiempo (5 minutos en segundos).
   Corre con:  node tools/tests/academia-sesion.e2e.js      (MODO=reproducir: solo mide, sin afirmar el arreglo)
   Necesita: playwright y @electric-sql/pglite.

   El servidor de Supabase responde como en produccion:
   - sesion revocada (cerrar sesion en otro dispositivo): getSession() sin usuario y cada RPC 401 + 42501 (permiso
     denegado al rol anon); el refresco del token falla;
   - token vencido: 401 + PGRST303; permiso con sesion valida: 403 + 42501; limite: 429; servidor: 500/503;
   - sin red: la peticion falla (estado 0). */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const H = require('./academia-pg-helpers.js');
const root = H.root;
let chromium;
try{ chromium = require('playwright').chromium; }catch(e){ require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const MODO = process.env.MODO || 'verificar';

const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml' };
function serve(){
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
      if(!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res(srv));
  });
}
// Backend falso: la sesion la decide window.__UID (null = sin sesion) y cada respuesta la arma Node segun el escenario.
const FAKE_BACKEND = `
var LeoBackend = (function(){
  var CLIENT = {
    rpc: function(fn, args){ return window.__rpc(fn, args); },
    from: function(table){ var st = { cols:'*', eq:{} }, b = {
      select: function(c){ st.cols = c || '*'; return b; }, eq: function(k, v){ st.eq[k] = v; return b; },
      maybeSingle: function(){ return window.__select(table, st.cols, st.eq); } }; return b; },
    storage: { from: function(){ return { createSignedUrls: function(){ return Promise.resolve({ data: [], error: null }); } }; } }
  };
  return {
    isConfigured: function(){ return true; }, getClient: function(){ return CLIENT; },
    getSession: function(){ return window.__sesion().then(function(u){ return u ? { user:{ id: u }, access_token: 'tok-' + u } : null; }); },
    applyMistakeResults: function(items){ return CLIENT.rpc('apply_mistake_results', { p_items: items }).then(function(r){ return { ok: !r.error }; }); },
    pushFreeSession: function(s){ return Promise.resolve('ok'); }
  };
})();`;

let passed = 0, failed = 0;
async function test(name, fn){
  try{ await fn(); passed++; console.log('  ok  ' + name); }
  catch(e){ failed++; console.log('  FAIL ' + name + '\n       ' + String(e.stack || e.message).split('\n').slice(0, 4).join('\n       ')); }
}

(async()=>{
  const PGlite = await H.loadPglite();
  if(!PGlite){ require('./omitir.js')('omitida: falta @electric-sql/pglite'); return; }
  console.log('Academia: sesion invalida, fallos del servidor y recuperacion (' + MODO + ')');
  const exam = []; ['forma', 'afirm', 'neg', 'preg', 'vida'].forEach(t => { for(let i = 1; i <= 4; i++) exam.push({ id: 'e-' + t[0] + i, topic: t, type: 'choice', public: { q: 'Pregunta ' + t + i, options: ['uno', 'dos', 'tres'] }, answer: { correct: 'dos', why: 'porque dos' } }); });
  const db = await H.freshDb(PGlite, exam);
  const q = async (sql, p) => (await db.query(sql, p)).rows;
  // como en produccion: los 11 cursos encendidos (cada uno con su propia sincronizacion en la pagina)
  for(const c of ['pronombres', 'articulos', 'posesivos', 'there-is-are', 'can', 'presente-simple', 'do-does', 'in-on-at', 'wh', 'presente-continuo'])
    await db.query(`insert into public.academia_courses (course_id, title, enabled, members_only, pass_pct, exam_size, per_topic, max_attempts_day, engine_topic, demo_items, session_level)
      select $1, $1, true, members_only, pass_pct, exam_size, per_topic, max_attempts_day, engine_topic, demo_items, session_level from public.academia_courses where course_id = 'to-be' on conflict do nothing`, [c]);

  // Estado del "servidor": quien tiene sesion valida y como responde
  const S = { uid: H.U.a, escenario: 'ok', llamadas: [] };
  function respuesta(fn){
    S.llamadas.push({ fn, esc: S.escenario, t: Date.now() });
    const e = S.escenario;
    if(e === 'sinred') return { throw: true };
    if(e === 'revocada' || e === 'revocada401' || !S.uid) return { data: null, error: { message: 'permission denied for function ' + fn, code: '42501', details: null, hint: null }, status: 401, statusText: 'Unauthorized' };
    if(e === 'vencido') return { data: null, error: { message: 'JWT expired', code: 'PGRST303', details: null, hint: null }, status: 401, statusText: 'Unauthorized' };
    if(e === '403') return { data: null, error: { message: 'permission denied for function ' + fn, code: '42501', details: null, hint: null }, status: 403, statusText: 'Forbidden' };
    if(e === '429') return { data: null, error: { message: 'Too Many Requests', code: '', details: null, hint: null }, status: 429, statusText: 'Too Many Requests' };
    if(e === '500' || e === '503') return { data: null, error: { message: 'upstream error', code: '', details: null, hint: null }, status: +e, statusText: 'Error' };
    return null;
  }
  async function rpc(fn, args){
    const r = respuesta(fn); if(r && r.throw) return { data: null, error: { message: 'TypeError: Failed to fetch', code: '', details: '', hint: '' }, status: 0, statusText: '' };
    if(r) return r;
    const out = await H.fakeClient(db, S.uid).rpc(fn, args); return Object.assign({ status: out.error ? 400 : 200 }, out);
  }
  async function select(table, cols, eq){
    const r = respuesta('select:' + table); if(r && r.throw) return { data: null, error: { message: 'TypeError: Failed to fetch', code: '' }, status: 0 };
    if(r) return r;
    let b = H.fakeClient(db, S.uid).from(table).select(cols); Object.keys(eq).forEach(k => { b = b.eq(k, eq[k]); }); const out = await b.maybeSingle(); return Object.assign({ status: 200 }, out);
  }

  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox'] });
  const errors = [];
  async function nuevaPestana(ctx, label){
    const page = await ctx.newPage();
    await page.clock.install();
    // la sesion de Supabase vive en localStorage (sb-<ref>-auth-token); la academia fija su espacio local con ese id
    await page.addInitScript(uid => { try{ if(!localStorage.getItem('sb-127-auth-token')) localStorage.setItem('sb-127-auth-token', JSON.stringify({ user: { id: uid } })); }catch(e){} }, S.uid);
    page.on('pageerror', e => errors.push(label + ' PAGEERR ' + e.message));
    return page;
  }
  async function contexto(){
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
    await ctx.route('**/supabase.js', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await ctx.route('**/backend.js*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: FAKE_BACKEND }));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|googletagmanager|connect\.facebook|supabase\.co/, r => r.abort());
    await ctx.exposeFunction('__rpc', rpc);
    await ctx.exposeFunction('__select', select);
    await ctx.exposeFunction('__sesion', async () => (S.escenario === 'revocada' ? null : S.uid));
    return ctx;
  }
  // Avanza el reloj de la pagina en pasos, dejando que las respuestas (reales, asincronas) lleguen entre paso y paso
  async function avanzar(page, ms, paso){
    paso = paso || 1000;
    for(let t = 0; t < ms; t += paso){ await page.clock.runFor(paso); await new Promise(r => setTimeout(r, 15)); }
  }
  const contar = (desde, filtro) => S.llamadas.filter(c => c.t >= desde && (!filtro || filtro(c))).length;
  const guardar = c => c.fn === 'academia_save_progress';
  async function cargar(page, hash){
    await page.goto(base + '/academia.html?nube=1' + (hash || '#/logros'));
    await avanzar(page, 4000, 500);
    await page.waitForSelector('#acSync', { timeout: 8000 }).catch(() => {});
  }
  const aviso = page => page.evaluate(() => { const e = document.getElementById('acSesionAviso'); return e && !e.hidden ? e.innerText.replace(/\s+/g, ' ') : ''; });
  const ocultar = page => page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); });
  // Un cambio real del alumno (la meta semanal de la pantalla principal): se guarda en el dispositivo y pide subirlo.
  async function cambio(page){
    await page.evaluate(() => { location.hash = '#/'; }); await avanzar(page, 1500, 500);
    const ok = await page.evaluate(() => { const b = document.querySelector('.ac-goal-opt'); if(b){ b.click(); return true; } return false; });
    assert(ok, 'hay un boton de meta semanal'); await avanzar(page, 500, 500);
    // "Cambiar" quita la meta: se vuelve a elegir una para que siempre quede un avance real que subir
    await page.evaluate(() => { const k = Object.keys(localStorage).find(x => /^leo_academia_piloto_v1/.test(x)); if(!JSON.parse(localStorage.getItem(k)).goal){ const b = document.querySelector('.ac-goal-opt'); if(b) b.click(); } });
    await avanzar(page, 500, 500);
    return page.evaluate(() => { const k = Object.keys(localStorage).find(x => /^leo_academia_piloto_v1/.test(x)); return JSON.parse(localStorage.getItem(k)).goalAt; });
  }
  const recuperar = async page => { S.escenario = 'ok'; await page.evaluate(() => window.dispatchEvent(new StorageEvent('storage', { key: 'sb-127-auth-token' }))); await avanzar(page, 20000, 1000); };
  const online = page => page.evaluate(() => window.dispatchEvent(new Event('online')));

  const ctx = await contexto();
  const A = await nuevaPestana(ctx, 'A');

  // ---------- 0. Reproduccion del problema de produccion ----------
  S.escenario = 'ok'; await cargar(A);
  const cursos = S.llamadas.length; console.log('  arranque:', JSON.stringify(S.llamadas.reduce((o, c) => (o[c.fn] = (o[c.fn] || 0) + 1, o), {})), await A.evaluate(() => (document.getElementById('acSync') || {}).innerText || document.title));
  S.escenario = 'revocada';
  let t0 = Date.now();
  await ocultar(A); await online(A);          // la pestana pasa a segundo plano y el equipo despierta (como en produccion)
  await avanzar(A, 5 * 60 * 1000, 2000);
  const n5 = contar(t0, guardar), nTotal = contar(t0);
  console.log('  medicion: sesion revocada, 5 minutos: ' + n5 + ' guardados (' + nTotal + ' llamadas en total), cursos en la pagina: ' + cursos);
  if(MODO === 'reproducir'){ await browser.close(); srv.close(); return; }

  await test('1. sesion revocada: como maximo 1 intento por pagina antes de detenerse (antes: ~209 cada 5 minutos)', async()=>{
    assert(n5 <= 2, 'guardados en 5 minutos: ' + n5);
  });
  await test('1b. se informa una sola vez, sin bloquear, que hay que volver a iniciar sesion', async()=>{
    const t = await aviso(A); assert(/Inicia sesión/i.test(t) && /este dispositivo/i.test(t), 'aviso: ' + t);
    assert.strictEqual(await A.evaluate(() => document.querySelectorAll('#acSesionAviso').length), 1);
  });
  await test('2. uso prolongado con la sesion invalida (1 hora): ninguna llamada nueva y el aviso sigue siendo uno', async()=>{
    const t1 = Date.now(); await cambio(A); await ocultar(A); await online(A); await avanzar(A, 60 * 60 * 1000, 30000);
    assert.strictEqual(contar(t1), 0, 'llamadas: ' + contar(t1));
    assert.strictEqual(await A.evaluate(() => document.querySelectorAll('#acSesionAviso').length), 1);
  });
  await test('3. el progreso hecho sin sesion se conserva en el dispositivo y se sincroniza al volver la sesion (sin duplicar)', async()=>{
    const goalAt = await cambio(A);                       // practica sin sesion: queda en el dispositivo
    assert(goalAt > 0);
    const antes = await q('select version from public.academia_progress where user_id = $1 and course_id = $2', [H.U.a, 'to-be']);
    S.escenario = 'ok';                                  // la persona vuelve a iniciar sesion (misma cuenta)
    const t2 = Date.now();
    await A.evaluate(() => window.dispatchEvent(new StorageEvent('storage', { key: 'sb-127-auth-token' })));
    await avanzar(A, 20000, 1000);
    assert.strictEqual(await aviso(A), '', 'el aviso se retira');
    assert(contar(t2, guardar) >= 1, 'reanuda la sincronizacion');
    const despues = await q('select version, state from public.academia_progress where user_id = $1 and course_id = $2', [H.U.a, 'to-be']);
    assert(despues.length === 1, 'una sola fila por curso');
    assert(!antes.length || despues[0].version >= antes[0].version);
    assert.strictEqual(Number(despues[0].state.goalAt), goalAt, 'lo hecho sin sesion llega a la cuenta');
    const n = contar(t2, guardar); await avanzar(A, 60000, 5000);
    assert.strictEqual(contar(t2, guardar), n, 'sin guardados repetidos despues de sincronizar');
  });
  await test('4. token vencido (401 PGRST303): se detiene igual que una sesion revocada', async()=>{
    S.escenario = 'vencido'; const t = Date.now(); await cambio(A); await online(A); await avanzar(A, 5 * 60 * 1000, 5000);
    assert(contar(t) >= 1 && contar(t) <= 2, 'una sola peticion detecta el token vencido: ' + contar(t));
    assert(contar(t, guardar) <= 2, 'guardados: ' + contar(t, guardar)); assert(/Inicia sesión/i.test(await aviso(A)));
  });
  await test('5. permiso denegado con sesion valida (403): no es "vuelve a iniciar sesion" y no reintenta sin fin', async()=>{
    await recuperar(A); assert.strictEqual(await aviso(A), '', 'se retira el aviso');
    S.escenario = '403'; const t = Date.now(); await cambio(A); await online(A); await avanzar(A, 30 * 60 * 1000, 10000);
    const n = contar(t, guardar); assert(n >= 1 && n <= 12, 'guardados en 30 min con 403: ' + n);
    assert.strictEqual(await aviso(A), '', 'un 403 con sesion valida no pide iniciar sesion');
  });
  for(const cod of ['429', '500', '503', 'sinred']){
    await test('6. ' + cod + ': espera creciente compartida por todos los cursos (no 11 reintentos cada 15 s)', async()=>{
      await recuperar(A); await online(A); await avanzar(A, 20000, 1000);
      S.escenario = cod; const t = Date.now(); const goalAt = await cambio(A); await avanzar(A, 10 * 60 * 1000, 5000);
      const n = contar(t, guardar); assert(n >= 2 && n <= 12, cod + ': guardados en 10 min: ' + n);
      assert.strictEqual(await aviso(A), '', 'un fallo temporal no pide iniciar sesion');
      S.escenario = 'ok'; const t3 = Date.now(); await online(A); await avanzar(A, 20000, 1000);
      assert(contar(t3, guardar) >= 1, 'se recupera al volver el servicio');
      const fila = await q('select state from public.academia_progress where user_id = $1 and course_id = $2', [H.U.a, 'to-be']);
      assert.strictEqual(Number(fila[0].state.goalAt), goalAt, 'el cambio hecho durante el fallo llega a la cuenta');
    });
  }
  await test('7. dos pestanas abiertas: al cerrar sesion, ninguna entra en bucle', async()=>{
    const B = await nuevaPestana(ctx, 'B'); S.escenario = 'ok'; await cargar(B);
    S.escenario = 'revocada'; const t = Date.now();
    await ocultar(A); await ocultar(B); await online(A); await online(B);
    await Promise.all([avanzar(A, 5 * 60 * 1000, 5000), avanzar(B, 5 * 60 * 1000, 5000)]);
    assert(contar(t, guardar) <= 4, 'guardados entre las dos: ' + contar(t, guardar));
    await B.close();
  });
  await test('8. cambio de cuenta: el progreso pendiente NUNCA se guarda en la otra cuenta (la pagina se recarga en su espacio)', async()=>{
    await recuperar(A);
    S.escenario = 'revocada'; await online(A); await avanzar(A, 2000, 1000);
    const goalA = await cambio(A);                        // avance de la cuenta A, pendiente (sin sesion)
    S.uid = H.U.b; S.escenario = 'ok';                    // otra persona inicia sesion en este navegador (otra pestana)
    const nav = A.waitForEvent('framenavigated', { timeout: 15000 }).catch(() => null);
    await A.evaluate(uid => { localStorage.setItem('sb-127-auth-token', JSON.stringify({ user: { id: uid } })); window.dispatchEvent(new StorageEvent('storage', { key: 'sb-127-auth-token' })); }, H.U.b);
    await avanzar(A, 3000, 500);
    assert(await nav, 'la pagina se recarga en el espacio de la nueva cuenta');
    await avanzar(A, 15000, 1000);
    const deB = await q('select state from public.academia_progress where user_id = $1', [H.U.b]);
    assert(!deB.some(r => Number(r.state.goalAt) === goalA), 'nada de la cuenta A se guardo en la cuenta B');
    const local = await A.evaluate(uidA => { const v = localStorage.getItem('leo_academia_piloto_v1@@u:' + uidA); return v ? JSON.parse(v).goalAt : null; }, H.U.a);
    assert.strictEqual(local, goalA, 'el avance pendiente de A sigue guardado en su espacio del dispositivo');
    assert.strictEqual(await aviso(A), '', 'la cuenta B no ve el aviso de A');
  });
  await test('9. sesion revocada que el navegador aun cree valida: el primer 401 la detiene (1 peticion, no 11 cada 15 s)', async()=>{
    await recuperar(A); await online(A); await avanzar(A, 20000, 1000);
    S.escenario = 'revocada401'; const t = Date.now(); await cambio(A); await ocultar(A); await online(A); await avanzar(A, 5 * 60 * 1000, 5000);
    assert(contar(t) >= 1 && contar(t) <= 2, 'peticiones en 5 min: ' + JSON.stringify(S.llamadas.filter(c => c.t >= t).map(c => c.fn)));
    assert(/Inicia sesión/i.test(await aviso(A)), 'avisa');
  });
  await test('10. recargar la pagina con la sesion ya cerrada: modo de la cuenta, aviso y ninguna peticion autenticada', async()=>{
    S.escenario = 'revocada'; const t = Date.now();
    await A.reload(); await avanzar(A, 5 * 60 * 1000, 5000);
    assert.strictEqual(contar(t, c => c.fn !== 'select:academia_courses'), 0, 'peticiones: ' + JSON.stringify(S.llamadas.filter(c => c.t >= t).map(c => c.fn)));
    assert(/Inicia sesión/i.test(await aviso(A)), 'avisa tras recargar');
    const goalAt = await cambio(A);
    await recuperar(A); await avanzar(A, 10000, 1000);
    const fila = await q('select state from public.academia_progress where user_id = $1 and course_id = $2', [S.uid, 'to-be']);
    assert.strictEqual(Number(fila[0].state.goalAt), goalAt, 'al volver la sesion se sube lo hecho sin ella');
    assert.strictEqual(await aviso(A), '');
  });
  await test('sin errores de JavaScript', async()=>{ assert.deepStrictEqual(errors, []); });
  await browser.close(); srv.close();
  console.log('\n' + passed + ' ok, ' + failed + ' fallos'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
