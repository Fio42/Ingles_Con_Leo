#!/usr/bin/env node
/* Invitación a la membresía tras la primera sesión gratis + conteo de first_session_completed.
   Corre con:  node tools/tests/oferta-primera-sesion.test.js   (desde la carpeta inglesconLeo). Usa data.js, temas.js y app.js REALES. */
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert'), cp = require('child_process');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
function fakeEl(tag){
  let h = '', t = null;
  const e = { tag, children:[], className:'', href:'', style:{}, hidden:false,
    classList:{ add(c){ e.className += ' ' + c; }, remove(){}, toggle(){}, contains(c){ return (' ' + e.className + ' ').includes(' ' + c + ' '); } },
    appendChild(c){ e.children.push(c); return c; }, setAttribute(){}, addEventListener(){}, remove(){},
    set innerHTML(v){ h = String(v); t = null; e.children = []; }, get innerHTML(){ return h; },
    set textContent(v){ t = String(v); }, get textContent(){ return t !== null ? t : h.replace(/<[^>]*>/g, ''); } };
  return e;
}

// Misma fecha LOCAL que usa app.js (todayStr). Con toISOString() (UTC) la prueba fallaba cada noche, cuando la fecha UTC ya es la de mañana.
function localDay(back){ const d = new Date(Date.now() - back * 86400000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function load(opts){
  opts = opts || {};
  const store = opts.store || {};
  for(const k of Object.keys(store)) if(/^sb-.*-auth-token$/.test(k)) delete store[k];
  if(opts.account) store['sb-test-auth-token'] = JSON.stringify({ user:{ id: opts.account } });
  const handlers = {}, calls = [], noop = ()=>{};
  const ctx = { console, Math, Date, JSON, Map, Set, Array, Object, String, Number, Promise, setTimeout, clearTimeout, URLSearchParams,
    localStorage:{ getItem:k=> k in store ? store[k] : null, setItem:(k,v)=>{ store[k] = String(v); }, removeItem:k=>{ delete store[k]; }, key:i=> Object.keys(store)[i], get length(){ return Object.keys(store).length; } },
    sessionStorage:{ getItem:()=>null, setItem:noop, removeItem:noop },
    document:{ addEventListener:(n,f)=>{ (handlers[n] = handlers[n] || []).push(f); }, querySelector:()=>null, querySelectorAll:()=>[], getElementById:()=>null, readyState:'complete', body:fakeEl('body'), documentElement:fakeEl('html'), createElement:fakeEl },
    location:{ hash:'', search:'', pathname:'/articulo-in-on-at.html' }, navigator:{ userAgent:'node' }, addEventListener:noop,
    MutationObserver:function(){ return { observe:noop }; }, IntersectionObserver:function(){ return { observe:noop }; },
    matchMedia:()=>({ matches:false, addEventListener:noop }),
    LeoBackend:{ isConfigured:()=>true, applyMistakeResults: async items => { calls.push(items); return {}; }, askLeoAI: async()=>({ ok:false }) } };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('temas.js'), ctx);
  vm.runInContext(read('app.js') + ';this.__t = { sessionReinforceHtml, getFreeAcctExerciseCount, bumpFreeAcctExerciseCount, freeDailyLimitReached, freeSessionCap, freeFirstOfferEligible, freeFirstOfferHtml, freeFirstSessionClosed, renderFreeSessionSummary, setProfile: p => { _leoAccessTier = "free"; _leoAccessProfile = p; }, setTier: t => { _leoAccessTier = t; }, getDiagItemIndex, getTrackedFound, getArticleFound, articleQuizRecord, articleQuizLoad, articleQuizAttempts, articleQuizFailedIds, articleQuizReinforceHtml, collectDiagAttempts, diagMistakeSummary, loadProgress, ARTICLE_QUIZ_CATALOG, TEMA_BY_ID, DIAG_KIND_TO_SKILL, getMistakesItemIndex, READING_BANK, sessionReinforceRows, diagTemaIdForFound, getFreeAcctExerciseCount, freeDailyLimitReached, updateMistakeStatsFromResults, freeMemoryWeakSpots, setFreeAcct: id => { _leoAccessTier = "free"; _leoAccessProfile = { id: id }; }, setStats: m => { _mistakeStatsCache = m; } }', ctx);
  ctx.__handlers = handlers; ctx.__calls = calls; ctx.__store = store;
  return ctx;
}
let passed = 0, failed = 0;
const pending = [];
function test(name, fn){
  const fail = e => { failed++; console.log('  FAIL ' + name + '\n       ' + String(e.stack || e.message).split('\n').slice(0, 3).join('\n       ')); };
  try{
    const r = fn();
    if(r && typeof r.then === 'function') pending.push(r.then(() => { passed++; console.log('  ok  ' + name); }, fail));
    else { passed++; console.log('  ok  ' + name); }
  }catch(e){ fail(e); }
}
console.log('Oferta tras la primera sesión gratis');
function free(uid, opts){
  opts = opts || {};
  const c = load({ account:uid, store:opts.store }), T = c.__t;
  c.ACADEMIA_LIVE = opts.live !== false; c.__leoMemberVerified = false;
  T.setProfile({ id:uid, free_first_exercise_at: opts.firstAt || new Date().toISOString(), free_daily_count: opts.count || 0, free_daily_date: localDay(0) });
  return c;
}
const ev = c => c.__events;
function withEvents(c){ c.__events = []; c.trackLeoEvent = (n, p) => c.__events.push([n, p]); return c; }
// trackLeoEvent es una función de app.js: se observa por gtag
function mk(uid, opts){ const c = free(uid, opts); c.__events = []; c.gtag = (a, n, p) => { if(a === 'event') c.__events.push([n, p]); }; return c; }

test('sin primera sesión terminada NO hay invitación (ni a invitados, miembros o cuentas que no son nuevas)', ()=>{
  const c = mk('u1'); assert.strictEqual(c.__t.freeFirstOfferEligible(), false);
  const g = load(); assert.strictEqual(g.__t.freeFirstOfferEligible(), false);
});
test('tras la primera sesión: aparece UNA vez, con el texto pedido, precio y dos decisiones', ()=>{
  const c = mk('u2'); c.localStorage.setItem('leo_first_session_evt@@u:u2', '1');
  const h = c.__t.freeFirstOfferHtml([{ isCorrect:true }, { isCorrect:false }, { isCorrect:true }, { isCorrect:true }]);
  assert(/<h3>¡Terminaste tu primera práctica!<\/h3>/.test(h));
  assert(h.includes('Ya sabes qué necesitas reforzar. Con la membresía puedes seguir avanzando sin el límite diario.'));
  assert(/<strong>Todos los cursos de la Academia<\/strong>/.test(h) && /Evaluaciones/.test(h) && /Insignias/.test(h) && /Práctica ilimitada/.test(h));
  assert(/<strong>\$2 USD al mes\.<\/strong>/.test(h) && !/MXN|37/.test(h));
  assert(/Conocer la membresía/.test(h) && /Seguir aprendiendo gratis/.test(h) && /href="miembros\.html"/.test(h));
  assert(!/acertaste|costó|\d de \d|4\/6|<script|popup|modal/i.test(h), 'sin puntaje ni temas fallados (ya están en el resumen)');
  assert.strictEqual(c.__t.freeFirstOfferHtml([]), '', 'una sola vez por cuenta');
  assert.strictEqual(c.__events.filter(e => e[0] === 'first_session_offer_viewed').length, 1);
});
test('con resultados o sin ellos la tarjeta es la misma (no repite puntaje ni temas)', ()=>{
  const c = mk('u3'); c.localStorage.setItem('leo_first_session_evt@@u:u3', '1');
  const h = c.__t.freeFirstOfferHtml(null);
  assert(h && !/acertaste/.test(h) && !/Lo que más te costó/.test(h));
});
test('con Academia apagada no promete cursos; al llegar al límite no se muestra (ya hay bloque propio)', ()=>{
  const c = mk('u4', { live:false }); c.localStorage.setItem('leo_first_session_evt@@u:u4', '1');
  assert(!/cursos/.test(c.__t.freeFirstOfferHtml(null)));
  const d = mk('u5', { count:6 }); d.localStorage.setItem('leo_first_session_evt@@u:u5', '1');
  assert.strictEqual(d.__t.freeFirstOfferHtml(null), '');
});
test('cuenta veterana (primer ejercicio hace semanas) con la bandera vieja puesta: NO ve «tu primera práctica» (5 dic 2026)', ()=>{
  const c = mk('v1', { firstAt: new Date(Date.now() - 30 * 864e5).toISOString() }); c.localStorage.setItem('leo_first_session_evt@@u:v1', '1');
  assert.strictEqual(c.__t.freeFirstOfferEligible(), false);
  assert.strictEqual(c.__t.freeFirstOfferHtml([{ isCorrect:true }], { atLimit:true }), '');
  const n = mk('v2', { firstAt: new Date(Date.now() - 2 * 864e5).toISOString() }); n.localStorage.setItem('leo_first_session_evt@@u:v2', '1');
  assert.strictEqual(n.__t.freeFirstOfferEligible(), true, 'una cuenta de 2 días sigue viéndola');
});
test('miembros no la ven', ()=>{
  const c = mk('u6'); c.localStorage.setItem('leo_first_session_evt@@u:u6', '1'); c.__leoMemberVerified = true;
  assert.strictEqual(c.__t.freeFirstOfferHtml(null), '');
  const m = mk('u7'); m.localStorage.setItem('leo_first_session_evt@@u:u7', '1'); m.__t.setTier('member');
  assert.strictEqual(m.__t.freeFirstOfferHtml(null), '');
});
test('el resumen gratis la incluye una vez y no cambia el resto (botones, límite)', ()=>{
  const c = mk('u8'); c.localStorage.setItem('leo_first_session_evt@@u:u8', '1');
  const h1 = c.__t.renderFreeSessionSummary({ title:'¡Listo!', score:'4 / 6 correctas', topics:['X'], results:[{ isCorrect:true }, { isCorrect:true }, { isCorrect:false }] });
  assert(/data-first-offer-card/.test(h1) && /freeAgainBtn/.test(h1) && /freeOtherSkillBtn/.test(h1));
  const h2 = c.__t.renderFreeSessionSummary({ title:'¡Listo!', score:'4 / 6 correctas', topics:['X'], results:[] });
  assert(!/data-first-offer-card/.test(h2), 'la segunda vez ya no');
});
test('el límite de 6 y los contadores no cambian por la oferta', ()=>{
  const src = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert(/var FREE_USER_DAILY_LIMIT = 6;/.test(src));
  const a = src.indexOf('function freeFirstOfferHtml'), b = src.indexOf('document.addEventListener(\'click\', e => {', a);
  assert(!/bumpFree|free_daily|FREE_USER_DAILY_LIMIT\s*=/.test(src.slice(a, b)));
});
test('first_session_completed: solo la primera sesión REAL de la cuenta (otro dispositivo con cuenta antigua no cuenta)', ()=>{
  const now = Date.now();
  const nueva = mk('u9', { firstAt:new Date(now - 1000).toISOString() });
  assert.strictEqual(nueva.__t.freeFirstSessionClosed([{ uid:'u9', open:false, startedAt:now - 600000, endedAt:now }]), true);
  const antigua = mk('u10', { firstAt:new Date(now - 5 * 86400000).toISOString() });
  assert.strictEqual(antigua.__t.freeFirstSessionClosed([{ uid:'u10', open:false, startedAt:now - 600000, endedAt:now }]), false, 'cuenta que ya practicaba hace días');
  assert.strictEqual(nueva.__t.freeFirstSessionClosed([{ uid:'u9', open:true, startedAt:now - 600000, endedAt:now }]), false, 'sesión aún abierta');
  assert.strictEqual(nueva.__t.freeFirstSessionClosed([{ uid:'otro', open:false, startedAt:now - 600000, endedAt:now }]), false, 'sesión de otra cuenta');
});
test('el evento se manda una sola vez por cuenta aunque se cierren varias sesiones', ()=>{
  const c = mk('u11'); const src = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert(/function trackFirstSessionOnce[\s\S]*leo_first_session_evt[\s\S]*trackLeoEvent\('first_session_completed'/.test(src));
});
const pool8 = () => [1, 2, 3, 4, 5, 6, 7, 8];
test('cupo: con 6, 3, 1 y 0 disponibles la sesión trae 6, 3, 1 y 0 ejercicios (máximo 6)', ()=>{
  [[0, 6], [3, 3], [5, 1], [6, 0], [4, 2]].forEach(([used, want]) => {
    const c = mk('cap' + used, { count:used });
    assert.strictEqual(c.__t.freeSessionCap(pool8()).length, want, used + ' usados');
  });
  const big = mk('capbig', { count:0 }); assert.strictEqual(big.__t.freeSessionCap(Array.from({ length:26 }, (_, i) => i)).length, 6, 'nunca más de 6');
  const short = mk('capshort', { count:1 }); assert.strictEqual(short.__t.freeSessionCap([1, 2, 3]).length, 3, 'una sesión corta que cabe no se toca');
  const p = pool8(); mk('capmut', { count:2 }).__t.freeSessionCap(p); assert.strictEqual(p.length, 8, 'no modifica el banco original');
});
test('cupo: invitados y miembros no cambian; cada cuenta usa SU contador', ()=>{
  const g = load(); assert.strictEqual(g.__t.freeSessionCap(pool8()).length, 8);
  const m = mk('capm', { count:5 }); m.__t.setTier('member'); assert.strictEqual(m.__t.freeSessionCap(pool8()).length, 8);
  const a = mk('capa', { count:0 }), b = mk('capb', { count:5 });
  assert.strictEqual(a.__t.freeSessionCap(pool8()).length, 6); assert.strictEqual(b.__t.freeSessionCap(pool8()).length, 1);
});
test('las 6 sesiones gratis (gramática, vocabulario, listening, writing, speaking, mixto) ajustan su tamaño', ()=>{
  const src = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  ['runFreeGrammarSession', 'runFreeVocabSession', 'runFreeListeningSession', 'runFreeWritingSession', 'runFreeSpeakingSession'].forEach(f => {
    const a = src.indexOf('function ' + f), b = src.indexOf('\nfunction ', a + 10); assert(a > 0 && /freeSessionCap\(/.test(src.slice(a, b)), f);
  });
  const a = src.indexOf('function runMixSessionCore'), b = src.indexOf('\nfunction ', a + 10); assert(/isFree \? freeSessionCap\(pickMixItems/.test(src.slice(a, b)));
  assert(/if\(freeDailyLimitReached\(\)\)\{\s*container\.innerHTML = renderFreeDailyLimitReachedBlock\((?:results)?\);/.test(src), 'el muro con 0 disponibles sigue ahí');
});
test('resumen al usar el último ejercicio, primera sesión: reconoce la práctica, UNA sola oferta, sin muro ni pitch duplicado', ()=>{
  const c = mk('s1', { count:6 }); c.localStorage.setItem('leo_first_session_evt@@u:s1', '1');
  const h = c.__t.renderFreeSessionSummary({ title:'¡Listo!', score:'3 / 6 correctas', topics:['X'], results:[{ isCorrect:true }, { isCorrect:false }, { isCorrect:true }] });
  // Meta diaria (2 dic 2026, aprobada por Leo): al usar el último ejercicio se celebra la meta cumplida, en positivo.
  assert(/¡Meta de hoy cumplida!/.test(h) && /6 de 6 ejercicios/.test(h));
  assert.strictEqual((h.match(/\$2 USD/g) || []).length, 1, 'un solo mensaje de precio');
  assert(/data-first-offer-card/.test(h) && !/summary-unlock/.test(h) && !/leo-ai-pitch|leoAiPitch/i.test(h));
  assert(h.indexOf('data-daily-goal') < h.indexOf('data-first-offer-card'), 'primero se reconoce la práctica');
  assert(/Mañana te espera/.test(h) && /se renuevan mañana/.test(h), 'una razón para volver mañana');
  assert(/curso=to-be/.test(h) && /curso=pasado-simple/.test(h), 'para seguir hoy gratis: los cursos que no gastan ejercicios (no "practicar otra vez", ya sin ejercicios)');
  const names = c.__events.map(e => e[0]);
  assert.strictEqual(names.filter(n => n === 'free_daily_limit_reached').length, 1, 'límite alcanzado se registra desde el resumen');
  assert.strictEqual(names.filter(n => n === 'first_session_offer_viewed').length, 1);
});
test('resumen al límite sin ser la primera sesión: aviso de práctica completa + el bloque comercial de siempre (uno solo)', ()=>{
  const c = mk('s2', { count:6 });
  const h = c.__t.renderFreeSessionSummary({ title:'¡Listo!', score:'5 / 6', topics:[], results:[{ isCorrect:true }] });
  assert(/¡Meta de hoy cumplida!/.test(h) && !/data-first-offer-card/.test(h));
  assert(/dg-offer/.test(h) && /miembros\.html\?pagar=1/.test(h), 'el bloque comercial de la meta diaria');
  assert.strictEqual((h.match(/\$2 USD/g) || []).length, 1, 'un solo mensaje de precio');
});
test('resumen sin llegar al límite: sin aviso de límite ni evento de límite; la oferta va después del resumen', ()=>{
  const c = mk('s3', { count:2 }); c.localStorage.setItem('leo_first_session_evt@@u:s3', '1');
  const h = c.__t.renderFreeSessionSummary({ title:'¡Listo!', score:'2 / 2', topics:[], results:[{ isCorrect:true }, { isCorrect:true }] });
  assert(!/free-limit-note/.test(h) && /data-first-offer-card/.test(h) && !/summary-unlock/.test(h));
  assert.strictEqual(c.__events.filter(e => e[0] === 'free_daily_limit_reached').length, 0);
});
test('invitado en su resumen: sin cambios (ni oferta ni aviso de cuenta)', ()=>{
  const g = load(); g.gtag = () => {}; g.__t.setTier('guest');
  const h = g.__t.renderFreeSessionSummary({ title:'¡Listo!', score:'1 / 1', topics:[], results:[{ isCorrect:true }] });
  assert(!/free-limit-note|data-first-offer-card/.test(h));
});

function bumpN(c, n){ for(let i = 0; i < n; i++) c.__t.bumpFreeAcctExerciseCount(); }
test('AISLAMIENTO: dos cuentas gratis en el MISMO navegador tienen cupo propio (A con 6 no bloquea a B)', ()=>{
  const store = {};
  const a = free('acctA', { store }); bumpN(a, 6);
  assert.strictEqual(a.__t.freeDailyLimitReached(), true);
  const b = free('acctB', { store });
  assert.strictEqual(b.__t.getFreeAcctExerciseCount(), 0);
  assert.strictEqual(b.__t.freeDailyLimitReached(), false);
  assert.strictEqual(b.__t.freeSessionCap(Array.from({ length:8 }, (_, i) => i)).length, 6);
  bumpN(b, 2);
  const a2 = free('acctA', { store, count:6 });
  assert.strictEqual(a2.__t.getFreeAcctExerciseCount(), 6, 'A conserva lo suyo');
  assert.strictEqual(a2.__t.freeDailyLimitReached(), true);
  assert(!Object.keys(store).some(k => /^leoLocalDailyCount:/.test(k)), 'la cuenta ya no escribe el contador global del navegador');
});
test('INVITADO aparte: lo del invitado se lleva a la cuenta (3 + 3 = 6) y el invitado no ve lo de las cuentas', ()=>{
  const store = {};
  const g = load({ store }); g.__t.setTier('guest'); bumpGuest(g, 3);
  const a = free('acctG', { store });
  assert.strictEqual(a.__t.getFreeAcctExerciseCount(), 3);
  bumpN(a, 3); assert.strictEqual(a.__t.freeDailyLimitReached(), true);
  const g2 = load({ store }); g2.__t.setTier('guest');
  assert.strictEqual(g2.__t.freeDailyLimitReached(), true, 'el invitado sigue en su tope de 3');
  const g3 = load({ store: {} }); g3.__t.setTier('guest'); assert.strictEqual(g3.__t.freeDailyLimitReached(), false);
});
function bumpGuest(c, n){ const k = 'leoLocalDailyCount:' + localDay(0); c.localStorage.setItem(k, String(n)); }
test('DOS DISPOSITIVOS: el servidor suma sobre su conteo y esta página adopta el valor real (límite global de la cuenta)', async ()=>{
  // dispositivo B con perfil viejo (0) mientras el servidor ya tiene 4 (de A)
  const b = free('acctD', { count:0 });
  const sum = (n) => n;
  let serverCount = 4;
  b.LeoBackend.bumpFreeDailyCount = async (count) => { const out = Math.max(count, serverCount + 1); serverCount = out; return out; };
  b.__t.bumpFreeAcctExerciseCount();
  await new Promise(r => setTimeout(r, 5));
  assert.strictEqual(b.__t.getFreeAcctExerciseCount(), 5, 'adopta el conteo del servidor, no 1');
  b.__t.bumpFreeAcctExerciseCount(); await new Promise(r => setTimeout(r, 5));
  assert.strictEqual(b.__t.freeDailyLimitReached(), true);
  assert.strictEqual(b.__t.freeSessionCap([1, 2, 3, 4]).length, 0, 'ya no quedan ejercicios hoy');
});
test('ENCABEZADO: freeSessionCap publica el número real de ejercicios (6, 3, 1, 0 y otros)', ()=>{
  [[0, 8, 6], [3, 8, 3], [5, 8, 1], [6, 8, 0], [0, 3, 3], [4, 3, 2]].forEach(([used, size, want]) => {
    const c = mk('hd' + used + size, { count:used }); const got = [];
    c.document.addEventListener('leo:free-session-total', e => got.push(e.detail));
    const n = c.__t.freeSessionCap(Array.from({ length:size }, (_, i) => i)).length;
    assert.strictEqual(n, want); assert.strictEqual(c.__leoFreeSessionTotal, want);
  });
  const src = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert(/SKILL_DESC_FN[\s\S]*n \+ ' preguntas cortas'/.test(src) && /1 pregunta corta/.test(src));
});

test('3 + 3: invitado con 3 que se registra le quedan 3; registro directo 6; el día siguiente 6; recargar no regala', ()=>{
  const day = d => localDay(d);
  const store = {}; const g = load({ store }); g.__t.setTier('guest'); bumpGuest(g, 3);
  const a = free('p1', { store });
  assert.strictEqual(6 - a.__t.getFreeAcctExerciseCount(), 3, 'quedan 3');
  assert.strictEqual(a.__t.freeSessionCap(Array.from({ length:8 }, (_, i) => i)).length, 3);
  bumpN(a, 3); assert.strictEqual(a.__t.freeDailyLimitReached(), true);
  const a2 = free('p1', { store, count:0 }); // recarga / nueva pestaña con perfil de nube viejo
  assert.strictEqual(a2.__t.freeDailyLimitReached(), true, 'recargar no regala ejercicios');
  const d = free('direct1', { store: {} }); assert.strictEqual(d.__t.getFreeAcctExerciseCount(), 0, 'registro directo: 6 disponibles');
  const y = {}; y['leoAcctDailyCount:' + day(1) + '@@u:nx'] = '6'; y['leoLocalDailyCount:' + day(1)] = '3';
  const n = free('nx', { store: y, count:6 }); n.__t.setProfile({ id:'nx', free_daily_count:6, free_daily_date:day(1), free_first_exercise_at:new Date().toISOString() });
  assert.strictEqual(n.__t.getFreeAcctExerciseCount(), 0, 'al día siguiente: 6 de nuevo');
});

test('el refuerzo del resumen no le vende la membresía a un miembro (sí a invitados y cuentas gratis)', ()=>{
  const rows = [{ label:'Pronombres', n:2, course:{ href:'academia.html', title:'Pronombres personales' }, practiceHref:'practica.html' }];
  const m = mk('mem1'); m.__leoMemberVerified = true; m.gtag = () => {};
  const hm = m.__t.sessionReinforceHtml(rows); assert(/Pronombres personales/.test(hm) && !/con membresía|demo gratis|gratis con tu cuenta/.test(hm));
  const f = mk('free1'); const hf = f.__t.sessionReinforceHtml(rows); assert(/con membresía/.test(hf));
});

Promise.all(pending).then(() => { console.log('\n' + passed + ' ok, ' + failed + ' fallos'); process.exit(failed ? 1 : 0); });
