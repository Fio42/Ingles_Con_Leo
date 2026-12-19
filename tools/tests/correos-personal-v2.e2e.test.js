#!/usr/bin/env node
/* Correos personalizados v2 (grupos A, B, E y F con grupo de control), de punta a punta, con el CÓDIGO REAL
   de upgrade-nudge-emails y EMAILS_PERSONAL_V2='on'. Basado en el arnés de member-reactivation-e2e.test.js.
   Reactivación de miembros de pago, de punta a punta: ejecuta el CÓDIGO REAL de
   la Edge Function upgrade-nudge-emails (transpilado desde .ts) contra una base
   de datos, un Resend y unos proveedores de pago FALSOS, con reloj controlado.
   Cubre: activos, inactivos, nunca empezaron, pagos pendientes/fallidos,
   cancelación programada, renovación cerca / vencida sin confirmar / confirmada,
   proveedor caído, sin suscripción, duplicados, ejecuciones simultáneas, tope
   por pasada, ventana horaria, simulación sin enviar y sincronización de fechas. */
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const ts = require(path.join(root, 'node_modules', 'typescript'));
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

let passed = 0, failed = 0; const queue = [];
function test(name, fn){ queue.push({ name, fn }); }

/* ---------------- reloj y base de datos falsos ---------------- */
const H = 3600000, D = 24 * H;
const T0 = Date.parse('2026-10-13T15:00:00.000Z'); // 10:00 en Cancún
const state = { now: T0, db: {}, mails: [], providers: {}, resendFail: false };
class FakeDate extends Date {
  constructor(...a){ if(a.length === 0) super(state.now); else super(...a); }
  static now(){ return state.now; }
}
const iso = ms => new Date(ms).toISOString();
const ago = days => iso(state.now - days * D);
const inDays = days => state.now + days * D;

function getCol(row, col){
  if(col.includes('->>')){ const [c, k] = col.split('->>'); const o = row[c]; return o && o[k] !== undefined ? o[k] : null; }
  return row[col] === undefined ? null : row[col];
}
function cmp(a, b){
  const isoLike = v => typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v);
  if(isoLike(a) && isoLike(b)) return Date.parse(a) - Date.parse(b);
  return a < b ? -1 : a > b ? 1 : 0;
}
function evalOp(row, col, op, val){
  const v = getCol(row, col);
  switch(op){
    case 'is': return val === 'null' ? v === null : String(v) === val;
    case 'eq': return v !== null && String(v) === val;
    case 'lt': return v !== null && cmp(v, val) < 0;
    case 'lte': return v !== null && cmp(v, val) <= 0;
    case 'gt': return v !== null && cmp(v, val) > 0;
    case 'gte': return v !== null && cmp(v, val) >= 0;
  }
  throw new Error('op no soportado ' + op);
}
function splitTop(s){ const out = []; let d = 0, cur = ''; for(const ch of s){ if(ch === '(') d++; if(ch === ')') d--; if(ch === ',' && d === 0){ out.push(cur); cur = ''; } else cur += ch; } if(cur) out.push(cur); return out; }
function evalTerm(row, t){
  const i = t.indexOf('.'), j = t.indexOf('.', i + 1);
  return evalOp(row, t.slice(0, i), t.slice(i + 1, j), t.slice(j + 1));
}
function makeSupabase(){
  return {
    rpc: async (name, args) => name === 'internal_secret_ok' ? { data: args.p_secret === 'ok', error: null } : name === 'learning_profile' ? { data: (state.lp || {})[args.p_uid] || null, error: null } : { data: null, error: null },
    from(table){
      const rows = state.db[table] || (state.db[table] = []);
      const filters = []; let upd = null, order = null, lim = null, rng = null, wantRows = false, head = false, ups = null;
      const b = {
        select(c, opts){ wantRows = true; if(opts && opts.head) head = true; return b; },
        update(p){ upd = p; return b; },
        upsert(row, opts){ ups = { row, opts: opts || {} }; return b; },
        eq(c, v){ filters.push(r => getCol(r, c) !== null && String(getCol(r, c)) === String(v)); return b; },
        is(c, v){ filters.push(r => v === null ? getCol(r, c) === null : getCol(r, c) === v); return b; },
        not(c, op, v){ filters.push(r => !(op === 'is' && v === null ? getCol(r, c) === null : false)); return b; },
        gte(c, v){ filters.push(r => evalOp(r, c, 'gte', v)); return b; },
        lte(c, v){ filters.push(r => evalOp(r, c, 'lte', v)); return b; },
        lt(c, v){ filters.push(r => evalOp(r, c, 'lt', v)); return b; },
        gt(c, v){ filters.push(r => evalOp(r, c, 'gt', v)); return b; },
        or(s){ filters.push(r => splitTop(s).some(t => evalTerm(r, t))); return b; },
        order(c, o){ order = { c, asc: !o || o.ascending !== false }; return b; },
        limit(n){ lim = n; return b; },
        range(a, z){ rng = [a, z]; return b; },
        async maybeSingle(){ const r = await run(); return { data: (r.data || [])[0] || null, error: null }; },
        then(res, rej){ return run().then(res, rej); },
      };
      async function run(){
        if(ups){
          const key = ups.opts.onConflict || '';
          const cols = key.split(',').filter(Boolean);
          const dup = cols.length && rows.some(r => cols.every(c => String(r[c]) === String(ups.row[c])));
          if(dup){ if(!ups.opts.ignoreDuplicates) Object.assign(rows.find(r => cols.every(c => String(r[c]) === String(ups.row[c]))), ups.row); return { data: null, error: null }; }
          rows.push(Object.assign({ id: rows.length + 1, created_at: iso(state.now) }, JSON.parse(JSON.stringify(ups.row))));
          return { data: null, error: null };
        }
        let hit = rows.filter(r => filters.every(f => f(r)));
        if(upd){ for(const r of hit) Object.assign(r, JSON.parse(JSON.stringify(upd))); return { data: wantRows ? hit.map(r => ({ id: r.id })) : null, error: null }; }
        if(head) return { count: hit.length, data: null, error: null };
        if(order) hit = hit.slice().sort((x, y) => (cmp(getCol(x, order.c), getCol(y, order.c))) * (order.asc ? 1 : -1));
        if(rng) hit = hit.slice(rng[0], rng[1] + 1);
        if(lim !== null) hit = hit.slice(0, lim);
        return { data: JSON.parse(JSON.stringify(hit)), error: null };
      }
      return b;
    },
  };
}

/* ---------------- carga del código real ---------------- */
const env = { EMAILS_PERSONAL_V2: 'on', EMAILS_DAY_AFTER: 'on' };
function loadTs(file){
  let src = read('supabase_functions/' + file).replace(/^import .*createClient.*$/m, '');
  const core = read('supabase_functions/member-reactivation-core.mjs');
  const names = [...core.matchAll(/^export (?:function|const) (\w+)/gm)].map(m => m[1]);
  src = src.replace(/^import \* as RC .*$/m, '');
  src = 'const RC = (() => {\n' + core.replace(/^export /gm, '') + '\nreturn { ' + names.join(', ') + ' };\n})();\n' + src;
  // Seguimiento educativo (3 dic 2026): learning-email-core.mjs se inyecta igual, como objeto LC.
  if(/^import \* as LC /m.test(src)){
    const lc = read('supabase_functions/learning-email-core.mjs');
    const lcNames = [...lc.matchAll(/^export (?:function|const) (\w+)/gm)].map(m => m[1]);
    src = src.replace(/^import \* as LC .*$/m, '');
    src = 'const LC = (() => {\n' + lc.replace(/^export /gm, '') + '\nreturn { ' + lcNames.join(', ') + ' };\n})();\n' + src;
  }
  // Correos personalizados v2 (3 dic 2026): personal-v2-core.mjs se inyecta igual, como objeto PV.
  if(/^import \* as PV /m.test(src)){
    const pv = read('supabase_functions/personal-v2-core.mjs');
    const pvNames = [...pv.matchAll(/^export (?:function|const) (\w+)/gm)].map(m => m[1]);
    src = src.replace(/^import \* as PV .*$/m, '');
    src = 'const PV = (() => {\n' + pv.replace(/^export /gm, '') + '\nreturn { ' + pvNames.join(', ') + ' };\n})();\n' + src;
  }
  // Experiencia en los correos (fase 3, 19 dic 2026): experiencia-email-core.mjs se inyecta igual, como objeto XP.
  if(/^import \* as XP /m.test(src)){
    const xp = read('supabase_functions/experiencia-email-core.mjs');
    const xpNames = [...xp.matchAll(/^export (?:function|const) (\w+)/gm)].map(m => m[1]);
    src = src.replace(/^import \* as XP .*$/m, '');
    src = 'const XP = (() => {\n' + xp.replace(/^export /gm, '') + '\nreturn { ' + xpNames.join(', ') + ' };\n})();\n' + src;
  }
  const js = ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } }).outputText;
  const served = [];
  const sb = makeSupabase();
  const ctx = {
    exports: {}, console: { log(){}, error(){}, warn(){} }, crypto: globalThis.crypto, TextEncoder, Request, Response, URL, JSON, Promise, Set, Map, Math, Number, String, Array, Object, parseInt, Date: FakeDate,
    setTimeout, clearTimeout, createClient: () => sb, AbortSignal, btoa, encodeURIComponent,
    Deno: { env: { get: k => (k in env ? env[k] : 'x') }, serve: fn => { served.push(fn); } },
    fetch: async (url, init) => {
      url = String(url);
      const json = body => ({ ok: true, status: 200, text: async () => JSON.stringify(body), json: async () => body });
      const fail = status => ({ ok: false, status, text: async () => 'error', json: async () => ({}) });
      if(url.includes('resend.com')){
        if(state.resendFail) return fail(500);
        const body = JSON.parse(init.body);
        const id = 're_' + (state.mails.length + 1);
        state.mails.push({ to: body.to[0], subject: body.subject, html: body.html, headers: body.headers, tags: body.tags, id });
        return json({ id });
      }
      const P = state.providers;
      if(url.includes('api.stripe.com/v1/subscriptions')){
        const cus = decodeURIComponent((url.match(/customer=([^&]+)/) || [])[1] || '');
        if(P.stripeDown || !(cus in (P.stripe || {}))) return fail(500);
        return json({ data: P.stripe[cus] });
      }
      if(url.includes('/v1/oauth2/token')) return P.paypalDown ? fail(500) : json({ access_token: 'tok' });
      if(url.includes('/v1/billing/subscriptions/')){
        const id = decodeURIComponent(url.split('/v1/billing/subscriptions/')[1]);
        return (P.paypal || {})[id] ? json(P.paypal[id]) : fail(404);
      }
      if(url.includes('api.mercadopago.com/preapproval/')){
        const id = decodeURIComponent(url.split('/preapproval/')[1]);
        return (P.mp || {})[id] ? json(P.mp[id]) : fail(404);
      }
      return fail(404);
    },
  };
  vm.createContext(ctx); vm.runInContext(js, ctx, { filename: file });
  return served[0];
}
const handler = loadTs('upgrade-nudge-emails.ts');
const call = body => handler(new Request('https://x/f', { method: 'POST', headers: { 'x-internal-secret': 'ok' }, body: JSON.stringify(body || {}) }));
const run = async body => (await call(body)).json();

/* ---------------- escenarios ---------------- */
function reset(){
  state.now = T0; state.mails = []; state.resendFail = false; state.providers = { stripe: {}, paypal: {}, mp: {} };
  state.db = { profiles: [], progress_sessions: [], member_reactivation_log: [], mistake_stats: [], leo_ai_config: [{ enabled: true, public: true }] };
  env.MEMBER_REACTIVATION_V2 = 'on';
  delete env.ACADEMIA_ANNOUNCE;
}
const stripeSub = (o) => Object.assign({
  status: 'active', cancel_at_period_end: false, cancel_at: null, pause_collection: null,
  latest_invoice: { status: 'paid' }, items: { data: [{ current_period_end: Math.floor(inDays(20) / 1000) }] },
}, o || {});
const endsIn = days => ({ items: { data: [{ current_period_end: Math.floor(inDays(days) / 1000) }] } });
function mem(id, o){
  const p = Object.assign({
    id, email: id + '@x.com', is_member: true, display_name: 'Ana',
    member_since: iso(T0 - 400 * D), last_practice_at: iso(T0 - 20 * D), last_seen_at: iso(T0 - 1 * D),
    lifecycle_emails: { welcome: iso(T0 - 400 * D) }, last_marketing_email_at: null,
    streak_reminder_last_sent: null, survey_15d_sent_at: null, upgrade_email_1_sent_at: null, upgrade_email_2_sent_at: null, upgrade_email_3_sent_at: null,
    email_opt_out_at: null, email_invalid: false, next_renewal_at: null,
    stripe_customer_id: 'cus_' + id, paypal_subscription_id: null, mp_preapproval_id: null,
    member_welcome_sent_at: iso(T0 - 400 * D),
  }, o || {});
  return p;
}
function add(id, o, stripe){
  const p = mem(id, o);
  state.db.profiles.push(p);
  if(p.stripe_customer_id) state.providers.stripe[p.stripe_customer_id] = stripe === undefined ? [stripeSub()] : stripe;
  return p;
}
const row = id => state.db.profiles.find(p => p.id === id);
const logs = (event, id) => state.db.member_reactivation_log.filter(l => l.event === event && (!id || l.user_id === id));
const mailsTo = id => state.mails.filter(m => m.to === id + '@x.com');

/* ---------------- correos personalizados v2 ---------------- */
function fnv(s){ let h = 0x811c9dc5; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
const inControl = (id, key) => fnv(id + ':' + key) % 100 < 10;
const pick = (prefix, key, control) => { for(let i = 0; i < 5000; i++){ const id = prefix + i; if(inControl(id, key) === control) return id; } throw new Error('sin id'); };
const handlerOff = (() => { env.EMAILS_PERSONAL_V2 = 'off'; env.EMAILS_DAY_AFTER = 'off'; const h = loadTs('upgrade-nudge-emails.ts'); env.EMAILS_PERSONAL_V2 = 'on'; env.EMAILS_DAY_AFTER = 'on'; return h; })();
const runOff = async body => (await handlerOff(new Request('https://x/f', { method: 'POST', headers: { 'x-internal-secret': 'ok' }, body: JSON.stringify(body || {}) }))).json();
function free(id, o){
  const p = Object.assign({
    id, email: id + '@x.com', is_member: false, display_name: 'Luis', created_at: ago(40), last_seen_at: ago(1),
    lifecycle_emails: { welcome: ago(40) }, last_marketing_email_at: null, email_opt_out_at: null, email_invalid: false, email_paused_until: null,
    free_first_exercise_at: null, free_last_practice_at: null, free_daily_date: null, free_daily_limit_reached_at: null,
    checkout_started_at: null, member_since: null, last_practice_at: null, stripe_customer_id: null, paypal_subscription_id: null, mp_preapproval_id: null,
    streak_reminder_last_sent: null, survey_15d_sent_at: null, upgrade_email_1_sent_at: null, upgrade_email_2_sent_at: null, upgrade_email_3_sent_at: null,
  }, o || {});
  state.db.profiles.push(p);
  return p;
}
const DONE = () => ({ welcome: ago(40), day1: ago(39), day3: ago(37), day5: ago(35), membership_intro: ago(33), reactivation_day14: 'skipped', final_onboarding: ago(10), long_term_count: '99' });
const lp = (id, o) => { state.lp = state.lp || {}; state.lp[id] = Object.assign({ member: false, active_days_30: 1, recent: [], strengths: [], courses: [], difficulties: [] }, o || {}); };
function commonClosing(html){
  assert.match(html, /Un abrazo,/);
  assert.match(html, /Inglés con Leo\. Inglés sin miedo\./);
  assert.doesNotMatch(html, /Fundador de Inglés con Leo/);
  assert.doesNotMatch(html, /—/);
}

test('F: miembro con 8 días sin practicar recibe su lección pendiente exacta, con el cierre del Profe Leo', async () => {
  reset(); state.lp = {}; const id = pick('f', 'member_react_1', false);
  add(id, { last_practice_at: ago(8) });
  lp(id, { member: true, courses: [{ course: 'pronombres', title: 'Pronombres', free: false, lessons_done: 2 }] });
  await run();
  assert.strictEqual(mailsTo(id).length, 1);
  const m = mailsTo(id)[0];
  assert.strictEqual(m.subject, 'Tu academia te espera');
  assert.match(m.html, /academia\.html\?curso=pronombres&empezar=1/);
  assert.match(m.html, /lección 3 de <strong>Pronombres<\/strong>/);
  assert.match(m.html, /Continuar mi lección/);
  assert.match(m.html, /Riso AI/);
  commonClosing(m.html);
  assert.ok(row(id).lifecycle_emails.member_react_1_v2);
});

test('F: el primer aviso solo pide 7 días sin otro correo (recibió uno hace 9 días); apagado espera 14', async () => {
  reset(); state.lp = {}; const id = pick('fg', 'member_react_1', false);
  add(id, { last_practice_at: ago(8), last_marketing_email_at: ago(9) }); lp(id, { member: true });
  await run();
  assert.strictEqual(mailsTo(id).length, 1);
  reset(); state.lp = {}; add('fgoff', { last_practice_at: ago(15), last_marketing_email_at: ago(9) });
  await runOff();
  assert.strictEqual(mailsTo('fgoff').length, 0);
  reset(); state.lp = {}; const id2 = pick('fg2', 'member_react_1', false);
  add(id2, { last_practice_at: ago(8), last_marketing_email_at: ago(5) }); lp(id2, { member: true });
  await run();
  assert.strictEqual(mailsTo(id2).length, 0, 'con un correo hace 5 días, todavía no');
});

test('F apagado: con 8 días sin practicar no sale nada (sigue la regla de 14 días)', async () => {
  reset(); state.lp = {}; add('off1', { last_practice_at: ago(8) });
  await runOff();
  assert.strictEqual(state.mails.length, 0);
});

test('F sin curso pendiente: botón a la academia, sin inventar lecciones', async () => {
  reset(); state.lp = {}; const id = pick('g', 'member_react_1', false);
  add(id, { last_practice_at: ago(9) }); lp(id, { member: true });
  await run();
  const m = mailsTo(id)[0];
  assert.match(m.html, /inglesconleo\.com\/miembros\.html/);
  assert.match(m.html, /Volver a mi academia/);
  assert.doesNotMatch(m.html, /lección \d/);
});

test('F nunca empezó: no dice que su avance está guardado y lleva a la primera práctica corta', async () => {
  reset(); state.lp = {}; const id = pick('n', 'member_react_1', false);
  add(id, { member_since: ago(8), last_practice_at: null }); lp(id, { member: true, active_days_30: 0 });
  await run();
  const m = mailsTo(id)[0];
  assert.ok(m, 'debió salir');
  assert.doesNotMatch(m.html, /avance está guardado/);
  assert.match(m.html, /plan-estudio\.html\?empezar=1&duracion=rapida/);
  commonClosing(m.html);
});

test('F grupo de control: no recibe nada, queda marcado y registrado; el paso 2 llega a su tiempo', async () => {
  reset(); state.lp = {}; const id = pick('c', 'member_react_1', true);
  add(id, { last_practice_at: ago(8) }); lp(id, { member: true });
  await run();
  assert.strictEqual(mailsTo(id).length, 0);
  assert.ok(row(id).lifecycle_emails.member_react_1_control);
  assert.ok(row(id).lifecycle_emails.member_react_1);
  assert.strictEqual(logs('skipped', id).filter(l => l.reason === 'control_group').length, 1);
  state.now += 2 * D; await run();
  assert.strictEqual(mailsTo(id).length, 0);
  state.now += 21 * D; state.providers.stripe['cus_' + id] = [stripeSub({ items: { data: [{ current_period_end: Math.floor((state.now + 20 * D) / 1000) }] } })];
  await run();
  assert.strictEqual(mailsTo(id).length, 1);
  assert.strictEqual(mailsTo(id)[0].subject, 'Aprovecha todo lo que tienes en Inglés con Leo');
});

test('A: se registró hace 30 h y no practicó: texto A con botón directo a la primera práctica', async () => {
  reset(); state.lp = {}; const id = pick('a', 'abandoned_signup', false);
  free(id, { created_at: ago(30 / 24), lifecycle_emails: { welcome: ago(30 / 24) } });
  await run();
  assert.strictEqual(mailsTo(id).length, 1);
  const m = mailsTo(id)[0];
  assert.strictEqual(m.subject, 'Tu primera práctica dura 3 minutos');
  assert.match(m.html, /href="https:\/\/inglesconleo\.com\/practica\.html\?empezar=1"/);
  assert.match(m.html, /Hola, Luis|Luis, empezar/);
  commonClosing(m.html);
  assert.ok(row(id).lifecycle_emails.abandoned_signup_v2);
});

test('A apagado: sale el abandoned_signup de siempre', async () => {
  reset(); state.lp = {}; free('aoff', { created_at: ago(30 / 24), lifecycle_emails: { welcome: ago(30 / 24) } });
  await runOff();
  assert.strictEqual(mailsTo('aoff').length, 1);
  assert.notStrictEqual(mailsTo('aoff')[0].subject, 'Tu primera práctica dura 3 minutos');
});

test('A grupo de control: no recibe nada, queda marcado y no se reintenta', async () => {
  reset(); state.lp = {}; const id = pick('ac', 'abandoned_signup', true);
  free(id, { created_at: ago(30 / 24), lifecycle_emails: { welcome: ago(30 / 24) } });
  await run();
  assert.strictEqual(mailsTo(id).length, 0);
  assert.ok(row(id).lifecycle_emails.abandoned_signup_control);
  state.now += H; await run();
  assert.ok(!mailsTo(id).some(m => /3 minutos/.test(m.subject)));
});

test('B: practicó un solo día: menciona el día y el tema reales y lleva a continuar', async () => {
  reset(); state.lp = {}; const id = pick('b', 'reactivation_3d', false);
  free(id, { created_at: ago(5), lifecycle_emails: { welcome: ago(5), day1: ago(4), day3: ago(2) }, free_first_exercise_at: ago(4), free_last_practice_at: ago(4) });
  lp(id, { active_days_30: 1, last_practice_at: ago(4), recent: [{ tema: 'to-be-presente', label: 'Verbo to be' }] });
  await run();
  const m = mailsTo(id)[0];
  assert.ok(m, 'debió salir');
  assert.strictEqual(m.subject, 'Ya diste el primer paso');
  assert.match(m.html, /practicaste <strong>Verbo to be<\/strong>/);
  assert.match(m.html, /El (lunes|martes|miércoles|jueves|viernes|sábado|domingo) practicaste/);
  assert.match(m.html, /practica\.html\?empezar=1/);
  commonClosing(m.html);
});

test('B con curso gratis empezado: el botón retoma la lección pendiente', async () => {
  reset(); state.lp = {}; const id = pick('bc', 'reactivation_3d', false);
  free(id, { created_at: ago(5), lifecycle_emails: { welcome: ago(5), day1: ago(4), day3: ago(2) }, free_first_exercise_at: ago(4), free_last_practice_at: ago(4) });
  lp(id, { active_days_30: 1, last_practice_at: ago(4), courses: [{ course: 'to-be', title: 'TO BE', free: true, lessons_done: 1 }] });
  await run();
  const m = mailsTo(id)[0];
  assert.match(m.html, /academia\.html\?curso=to-be&empezar=1/);
  assert.match(m.html, /lección 2 de 5/);
  assert.doesNotMatch(m.html, /insignia/);
});

test('B no aplica si practicó varios días: sale el correo de siempre, sin marca v2', async () => {
  reset(); state.lp = {}; const id = pick('bm', 'reactivation_3d', false);
  free(id, { created_at: ago(9), lifecycle_emails: { welcome: ago(9), day1: ago(8), day3: ago(6), day5: ago(4) }, free_first_exercise_at: ago(8), free_last_practice_at: ago(4) });
  lp(id, { active_days_30: 3, last_practice_at: ago(4) });
  await run();
  const m = mailsTo(id)[0];
  assert.ok(m, 'debió salir');
  assert.notStrictEqual(m.subject, 'Ya diste el primer paso');
  assert.ok(!row(id).lifecycle_emails.reactivation_3d_v2);
});

test('E: practicó 3 días distintos esta semana: «Se nota tu avance» con su dato real', async () => {
  reset(); state.lp = {}; const id = pick('e', 'progress_week', false);
  free(id, { lifecycle_emails: DONE(), free_first_exercise_at: ago(30), free_last_practice_at: ago(0.3), last_marketing_email_at: ago(10) });
  for(const d of [0.3, 2, 4]) state.db.progress_sessions.push({ user_id: id, created_at: ago(d), skill: 'grammar' });
  lp(id, { active_days_30: 6, strengths: [{ tema: 'to-be-presente', label: 'Verbo to be', pct: 92 }] });
  await run();
  const m = mailsTo(id)[0];
  assert.ok(m, 'debió salir');
  assert.match(m.subject, /Se nota tu avance/);
  assert.match(m.html, /Esta semana practicaste 3 días/);
  assert.match(m.html, /Verbo to be<\/strong> llevas 92 %/);
  commonClosing(m.html);
  state.now += 10 * D; free; await run();
  assert.strictEqual(mailsTo(id).filter(x => /avance/.test(x.subject)).length, 1, 'no se repite antes de 21 días');
});

test('E: con solo 2 días no sale ni se marca', async () => {
  reset(); state.lp = {}; const id = pick('e2', 'progress_week', false);
  free(id, { lifecycle_emails: DONE(), free_first_exercise_at: ago(30), free_last_practice_at: ago(0.3), last_marketing_email_at: ago(10) });
  for(const d of [0.3, 2]) state.db.progress_sessions.push({ user_id: id, created_at: ago(d), skill: 'grammar' });
  lp(id, { active_days_30: 5 });
  await run();
  assert.strictEqual(mailsTo(id).length, 0);
  assert.ok(!row(id).lifecycle_emails.progress_week);
});

test('E: si recibió otro correo hace menos de 7 días, no sale', async () => {
  reset(); state.lp = {}; const id = pick('e3', 'progress_week', false);
  free(id, { lifecycle_emails: DONE(), free_first_exercise_at: ago(30), free_last_practice_at: ago(0.3), last_marketing_email_at: ago(3) });
  for(const d of [0.3, 2, 4]) state.db.progress_sessions.push({ user_id: id, created_at: ago(d), skill: 'grammar' });
  lp(id, { active_days_30: 6 });
  await run();
  assert.strictEqual(mailsTo(id).length, 0);
});

test('E apagado: nunca sale', async () => {
  reset(); state.lp = {}; free('eoff', { lifecycle_emails: DONE(), free_first_exercise_at: ago(30), free_last_practice_at: ago(0.3), last_marketing_email_at: ago(10) });
  for(const d of [0.3, 2, 4]) state.db.progress_sessions.push({ user_id: 'eoff', created_at: ago(d), skill: 'grammar' });
  await runOff();
  assert.strictEqual(mailsTo('eoff').length, 0);
});


test('E miembros: un miembro que practicó 3 días esta semana recibe su felicitación con botón a su sesión de hoy', async () => {
  reset(); state.lp = {}; const id = pick('em', 'progress_week', false);
  add(id, { last_practice_at: ago(0.3), last_marketing_email_at: ago(10) });
  for(const d of [0.3, 1.5, 3]) state.db.progress_sessions.push({ user_id: id, created_at: ago(d), skill: 'grammar' });
  lp(id, { member: true, active_days_30: 9, strengths: [{ tema: 'pasado-regulares', label: 'Pasado simple regular', pct: 88 }] });
  await run();
  const m = mailsTo(id)[0];
  assert.ok(m, 'debió salir');
  assert.match(m.subject, /Se nota tu avance/);
  assert.match(m.html, /Pasado simple regular<\/strong> llevas 88 %/);
  assert.match(m.html, /plan-estudio\.html\?empezar=1"/);
  commonClosing(m.html);
  assert.ok(row(id).lifecycle_emails.progress_week_v2);
  assert.strictEqual(logs('sent', id).length, 0, 'no es una reactivación');
});

test('E miembros grupo de control: no recibe nada y queda marcado', async () => {
  reset(); state.lp = {}; const id = pick('emc', 'progress_week', true);
  add(id, { last_practice_at: ago(0.3), last_marketing_email_at: ago(10) });
  for(const d of [0.3, 1.5, 3]) state.db.progress_sessions.push({ user_id: id, created_at: ago(d), skill: 'grammar' });
  lp(id, { member: true, active_days_30: 9 });
  await run();
  assert.strictEqual(mailsTo(id).length, 0);
  assert.ok(row(id).lifecycle_emails.progress_week_control);
});

test('BAJAS: quien se dio de baja, tiene el correo inválido o en pausa no recibe ningún correo v2', async () => {
  reset(); state.lp = {};
  const a = pick('ba', 'abandoned_signup', false), f2 = pick('bf', 'member_react_1', false), e = pick('be', 'progress_week', false);
  free(a, { created_at: ago(30 / 24), lifecycle_emails: { welcome: ago(30 / 24) }, email_opt_out_at: ago(0.5) });
  add(f2, { last_practice_at: ago(8), email_invalid: true }); lp(f2, { member: true });
  add(e, { last_practice_at: ago(0.3), last_marketing_email_at: ago(10), email_paused_until: iso(state.now + 5 * D) });
  for(const d of [0.3, 1.5, 3]) state.db.progress_sessions.push({ user_id: e, created_at: ago(d), skill: 'grammar' });
  lp(e, { member: true, active_days_30: 9 });
  await run();
  assert.strictEqual(state.mails.length, 0, JSON.stringify(state.mails.map(m => m.to)));
});

test('SIN DUPLICADOS: tras el correo A no sale ningún otro en 24 h, y A nunca se repite', async () => {
  reset(); state.lp = {}; const id = pick('d', 'abandoned_signup', false);
  free(id, { created_at: ago(30 / 24), lifecycle_emails: { welcome: ago(30 / 24) } });
  await run();
  assert.strictEqual(mailsTo(id).length, 1);
  for(let i = 0; i < 40; i++){ state.now += 0.5 * H; await run(); }
  assert.strictEqual(mailsTo(id).length, 1, mailsTo(id).map(m => m.subject).join(' | '));
  state.now += 3 * D; await run(); await run();
  assert.strictEqual(mailsTo(id).filter(m => /3 minutos/.test(m.subject)).length, 1);
});

test('SIN DUPLICADOS en simultáneo: tres ejecuciones a la vez mandan un solo correo A', async () => {
  reset(); state.lp = {}; const id = pick('s', 'abandoned_signup', false);
  free(id, { created_at: ago(30 / 24), lifecycle_emails: { welcome: ago(30 / 24) } });
  await Promise.all([call(), call(), call()]);
  assert.strictEqual(mailsTo(id).length, 1);
});

test('VISTA PREVIA: solo a cuentas propias, con [Prueba], sin escribir nada ni contar en el freno', async () => {
  reset(); state.lp = {};
  free('ajeno', { created_at: ago(1) });
  let r = await run({ v2_preview: true, email: 'ajeno@x.com', group: 'A' });
  assert.strictEqual(r.ok, false); assert.strictEqual(state.mails.length, 0);
  const own = free('leo', { email: 'prueba@inglesconleo.com', created_at: ago(1) });
  const before = JSON.stringify(own);
  r = await run({ v2_preview: true, email: 'prueba@inglesconleo.com', group: 'A' });
  assert.strictEqual(r.sent, true);
  assert.match(state.mails[0].subject, /^\[Prueba\] /);
  assert.strictEqual(JSON.stringify(row('leo')), before, 'no escribe en el perfil');
  r = await run({ v2_preview: true, email: 'prueba@inglesconleo.com', group: 'B' });
  assert.strictEqual(r.sent, false); assert.match(r.note, /B no aplica/);
  r = await run({ v2_preview: true, email: 'prueba@inglesconleo.com', group: 'F' });
  assert.strictEqual(r.ok, false);
  row('leo').email_opt_out_at = ago(0.1);
  r = await run({ v2_preview: true, email: 'prueba@inglesconleo.com', group: 'A' });
  assert.strictEqual(r.ok, false); assert.strictEqual(state.mails.length, 1);
});

test('PERMISOS: una cuenta gratis nunca recibe enlaces de miembros (plan de estudio, cursos de pago)', async () => {
  reset(); state.lp = {}; const id = pick('pf', 'reactivation_3d', false);
  free(id, { created_at: ago(5), lifecycle_emails: { welcome: ago(5), day1: ago(4), day3: ago(2) }, free_first_exercise_at: ago(4), free_last_practice_at: ago(4) });
  lp(id, { active_days_30: 1, last_practice_at: ago(4), courses: [{ course: 'pronombres', title: 'Pronombres', free: false, lessons_done: 2 }] });
  await run();
  const m = mailsTo(id)[0];
  assert.ok(m);
  assert.doesNotMatch(m.html, /plan-estudio\.html|curso=pronombres|miembros\.html/);
  assert.match(m.html, /practica\.html\?empezar=1/);
});


/* ---------------- G: recordatorio del día siguiente ---------------- */
const EVE = Date.parse('2026-10-13T23:30:00.000Z'); // 18:30 en Cancún/Bogotá
const yest = () => iso(state.now - D + 2 * H);
function freeG(id, o){ return free(id, Object.assign({ created_at: ago(20), lifecycle_emails: Object.assign(DONE(), { long_term_count: '99' }), free_first_exercise_at: ago(20), free_last_practice_at: yest(), last_marketing_email_at: ago(3) }, o || {})); }

test('G gratis: practicó ayer y no hoy: a las 18:30 recibe «Tu práctica de hoy» con su tema y su repaso', async () => {
  reset(); state.lp = {}; state.now = EVE; const id = pick('g', 'day_after', false);
  freeG(id);
  lp(id, { active_days_30: 4, recent: [{ tema: 'to-be-presente', label: 'Verbo to be' }], difficulties: [{ tema: 'to-be-presente', label: 'Verbo to be', free_practice: true }] });
  await run();
  const m = mailsTo(id)[0];
  assert.ok(m, 'debió salir');
  assert.strictEqual(m.subject, 'Tu práctica de hoy te espera');
  assert.match(m.html, /Ayer practicaste <strong>Verbo to be<\/strong>/);
  assert.match(m.html, /practica\.html\?tema=to-be-presente"/);
  commonClosing(m.html);
  assert.ok(row(id).lifecycle_emails.day_after_v2);
});

test('G: antes de las 18:00 no sale; si ya practicó hoy tampoco', async () => {
  reset(); state.lp = {}; state.now = EVE - 3 * H; const id = pick('gh', 'day_after', false);
  freeG(id); lp(id, { active_days_30: 4 });
  await run();
  assert.strictEqual(mailsTo(id).length, 0);
  state.now = EVE; state.lp[id].practiced_today = true;
  await run();
  assert.strictEqual(mailsTo(id).length, 0);
});

test('G: nunca dos días seguidos y máximo 2 en 7 días', async () => {
  reset(); state.lp = {}; state.now = EVE; const id = pick('gf', 'day_after', false);
  freeG(id); lp(id, { active_days_30: 9 });
  const days = [];
  for(let d = 0; d < 7; d++){
    row(id).free_last_practice_at = yest();
    const before = mailsTo(id).length; await run(); if(mailsTo(id).length > before) days.push(d);
    state.now += D;
  }
  assert.ok(days.length <= 2, JSON.stringify(days));
  assert.ok(days.length === 2 && days[1] - days[0] >= 2, JSON.stringify(days));
});

test('G miembros: alterna con la racha (si la racha salió hoy, este no) y el botón es su sesión corta', async () => {
  reset(); state.lp = {}; state.now = EVE;
  const a = pick('gm', 'day_after', false), b = pick('gs', 'day_after', false);
  add(a, { last_practice_at: yest(), last_marketing_email_at: ago(3) }); lp(a, { member: true, active_days_30: 5 });
  add(b, { last_practice_at: yest(), last_marketing_email_at: ago(3), streak_reminder_last_sent: new Date(state.now - 5 * H).toISOString().slice(0, 10) }); lp(b, { member: true, active_days_30: 5 });
  await run();
  const m = mailsTo(a)[0];
  assert.ok(m, 'debió salir');
  assert.match(m.html, /plan-estudio\.html\?empezar=1&duracion=rapida/);
  assert.strictEqual(mailsTo(b).filter(x => /práctica de hoy/.test(x.subject)).length, 0);
});

test('G grupo de control: no recibe nada y queda marcado', async () => {
  reset(); state.lp = {}; state.now = EVE; const id = pick('gc', 'day_after', true);
  freeG(id); lp(id, { active_days_30: 4 });
  await run();
  assert.strictEqual(mailsTo(id).length, 0);
  assert.ok(row(id).lifecycle_emails.day_after_control);
});

test('G apagado: nunca sale', async () => {
  reset(); state.lp = {}; state.now = EVE; freeG('goff'); lp('goff', { active_days_30: 4 });
  await runOff();
  assert.strictEqual(mailsTo('goff').filter(x => /práctica de hoy/.test(x.subject)).length, 0);
});

(async () => {
  for(const t of queue){
    try { await t.fn(); passed++; console.log('  ok   ' + t.name); }
    catch(e){ failed++; console.log('  FAIL ' + t.name + '\n       ' + (e && e.stack || e).toString().split('\n').slice(0, 6).join('\n       ')); }
  }
  console.log('\n' + passed + ' ok, ' + failed + ' fallaron');
  if(failed) process.exitCode = 1;
})();
