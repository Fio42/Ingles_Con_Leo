// Ronda de pruebas contra PayPal SANDBOX + Supabase de PRUEBAS (nunca produccion). Uso, desde la carpeta inglesconLeo:
//   node tools/sandbox/ronda.mjs anual      -> compra anual de 20 USD: imprime el enlace de PayPal, espera el pago y verifica el acceso
//   node tools/sandbox/ronda.mjs cancelar   -> cancela el anual en PayPal y verifica que CONSERVA el acceso hasta la fecha pagada
//   node tools/sandbox/ronda.mjs mensual    -> alta mensual con otra cuenta: verifica que abre el plan MENSUAL (no el anual)
//   node tools/sandbox/ronda.mjs vencer     -> adelanta el vencimiento y espera a que la tarea (pg_cron real) quite el acceso (hasta 18 min)
// Los pagos los aprueba una persona con la cuenta COMPRADORA sandbox de PayPal. Aqui nunca se escribe ninguna contrasena de PayPal.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import { here, loadEnv, need } from './lib.mjs';
const stage = process.argv[2]; const env = loadEnv();
need(env, ['SANDBOX_PROJECT_REF', 'SANDBOX_ANON_KEY', 'SANDBOX_SERVICE_ROLE_KEY', 'PAYPAL_CLIENT_ID', 'PAYPAL_CLIENT_SECRET', 'PAYPAL_PLAN_ID', 'PAYPAL_PLAN_ID_ANNUAL']);
const SB = `https://${env.SANDBOX_PROJECT_REF}.supabase.co`; const PP = 'https://api-m.sandbox.paypal.com';
const stateFile = path.join(here, '.env.estado.json');
const state = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
const save = () => fs.writeFileSync(stateFile, JSON.stringify(state, null, 1));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const check = (ok, msg, extra) => { console.log((ok ? '  PASS ' : '  FALLA ') + msg + (extra ? '  [' + extra + ']' : '')); if(!ok) fails++; return ok; };
const sbH = { apikey: env.SANDBOX_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SANDBOX_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' };
async function profile(uid){ const r = await fetch(`${SB}/rest/v1/profiles?id=eq.${uid}&select=is_member,paypal_subscription_id,next_renewal_at,paypal_access_until,paypal_access_sub,member_since`, { headers: sbH }); const j = await r.json(); if(!Array.isArray(j)) throw new Error('profiles: ' + JSON.stringify(j)); return j[0] || null; }
async function ppToken(){ const r = await fetch(PP + '/v1/oauth2/token', { method: 'POST', headers: { Authorization: 'Basic ' + Buffer.from(env.PAYPAL_CLIENT_ID + ':' + env.PAYPAL_CLIENT_SECRET).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials' }); const j = await r.json(); if(!j.access_token) throw new Error('PayPal sandbox no dio token: revisa PAYPAL_CLIENT_ID/SECRET (' + JSON.stringify(j).slice(0, 120) + ')'); return j.access_token; }
async function ppSub(id){ const r = await fetch(`${PP}/v1/billing/subscriptions/${id}`, { headers: { Authorization: 'Bearer ' + await ppToken() } }); return r.json(); }
async function newUser(tag){
  const email = `ronda-${tag}-${Date.now()}@ejemplo.test`, password = crypto.randomBytes(12).toString('hex') + 'Aa1!';
  const r = await fetch(`${SB}/auth/v1/admin/users`, { method: 'POST', headers: sbH, body: JSON.stringify({ email, password, email_confirm: true }) }); const u = await r.json();
  if(!u.id) throw new Error('No se pudo crear el usuario de prueba: ' + JSON.stringify(u).slice(0, 200));
  return { id: u.id, email, password };
}
async function jwt(u){ const r = await fetch(`${SB}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: env.SANDBOX_ANON_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: u.email, password: u.password }) }); const j = await r.json(); if(!j.access_token) throw new Error('No se pudo iniciar sesion de prueba: ' + JSON.stringify(j).slice(0, 160)); return j.access_token; }
async function checkout(u, body){ const r = await fetch(`${SB}/functions/v1/paypal-checkout`, { method: 'POST', headers: { apikey: env.SANDBOX_ANON_KEY, Authorization: 'Bearer ' + await jwt(u), 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); let j = {}; try { j = await r.json(); } catch {} return { status: r.status, body: j }; }
async function waitFor(fn, seconds, every = 5){ const t0 = Date.now(); while((Date.now() - t0) / 1000 < seconds){ const v = await fn(); if(v) return v; await sleep(every * 1000); } return null; }
const days = iso => (Date.parse(iso) - Date.now()) / 86400e3;

async function anual(){
  console.log('COMPRA ANUAL ($20 USD) en PayPal Sandbox');
  const u = await newUser('anual'); state.anual = u; save();
  const c = await checkout(u, { plan: 'annual' });
  if(!check(c.status === 200 && /^https:\/\/www\.sandbox\.paypal\.com\//.test(c.body.init_point || ''), 'paypal-checkout (plan anual) devuelve un enlace de PayPal SANDBOX', 'estado ' + c.status + ' ' + (c.body.error || '')) ) return;
  console.log('\n>>> ABRE ESTE ENLACE en el navegador, entra con la cuenta COMPRADORA sandbox y aprueba el pago. Debe mostrar 20.00 USD cada 12 meses:\n' + c.body.init_point + '\n\nEsperando el pago (hasta 6 minutos)...');
  const p = await waitFor(async () => { const x = await profile(u.id); return x && x.is_member ? x : null; }, 360);
  if(!check(!!p, 'el webhook activo el acceso (is_member = true)')){ console.log('  Si no llego: revisa Supabase > Edge Functions > paypal-webhook > Logs y PayPal > Webhooks > eventos.'); return; }
  state.anualSub = p.paypal_subscription_id; save();
  const s = await ppSub(p.paypal_subscription_id); const pay = s.billing_info && s.billing_info.last_payment && s.billing_info.last_payment.amount;
  check(s.plan_id === env.PAYPAL_PLAN_ID_ANNUAL, 'PayPal: la suscripcion es del plan ANUAL', s.plan_id);
  check(s.status === 'ACTIVE', 'PayPal: estado ACTIVE', s.status);
  check(pay && Number(pay.value) === 20 && pay.currency_code === 'USD', 'PayPal: cobro de 20.00 USD', pay ? pay.value + ' ' + pay.currency_code : 'sin cobro');
  check(s.custom_id === u.id, 'PayPal: la suscripcion lleva el id del usuario');
  check(!!p.next_renewal_at && Date.parse(p.next_renewal_at) === Date.parse(s.billing_info.next_billing_time), 'next_renewal_at guardado = fecha que informa PayPal', p.next_renewal_at);
  check(!!p.next_renewal_at && days(p.next_renewal_at) > 355 && days(p.next_renewal_at) < 370, 'la fecha esta a ~12 meses', days(p.next_renewal_at).toFixed(0) + ' dias');
  const again = await checkout(u, { plan: 'annual' }); check(again.status === 409 && again.body.error === 'already_member', 'un segundo intento anual con acceso activo se rechaza (409), sin segundo cobro', again.status + ' ' + (again.body.error || ''));
}
async function cancelar(){
  console.log('CANCELAR EL ANUAL: debe conservar el acceso hasta la fecha pagada');
  const u = state.anual, sub = state.anualSub; if(!u || !sub){ console.error('Primero corre: node tools/sandbox/ronda.mjs anual'); process.exit(2); }
  const before = await profile(u.id); check(before && before.is_member, 'antes de cancelar: tiene acceso');
  const r = await fetch(`${PP}/v1/billing/subscriptions/${sub}/cancel`, { method: 'POST', headers: { Authorization: 'Bearer ' + await ppToken(), 'Content-Type': 'application/json' }, body: JSON.stringify({ reason: 'Prueba sandbox de cancelacion' }) });
  check(r.status === 204, 'PayPal acepto la cancelacion (204)', String(r.status)); console.log('  Esperando el aviso del webhook (hasta 3 minutos)...');
  const p = await waitFor(async () => { const x = await profile(u.id); return x && x.paypal_access_until ? x : null; }, 180);
  if(!check(!!p, 'el webhook anoto el fin de acceso (paypal_access_until)')){ console.log('  Revisa los Logs de paypal-webhook y que el evento BILLING.SUBSCRIPTION.CANCELLED este marcado en el webhook de PayPal.'); return; }
  check(p.is_member === true, 'sigue con acceso despues de cancelar (is_member = true)');
  check(Date.parse(p.paypal_access_until) === Date.parse(before.next_renewal_at), 'el acceso dura hasta la fecha pagada guardada', p.paypal_access_until);
  check(p.paypal_access_sub === sub, 'la fecha esta ligada a esa suscripcion');
  const s = await ppSub(sub); check(s.status === 'CANCELLED', 'PayPal: suscripcion CANCELLED (ya no renueva)', s.status);
}
async function mensual(){
  console.log('MENSUAL: debe abrir el plan MENSUAL (cuenta distinta)');
  const u = await newUser('mensual'); state.mensual = u; save();
  for(const body of [{}, { plan: 'monthly', track: false }]){ const c = await checkout(u, body); check(c.status === 200 && !!c.body.init_point, 'checkout con cuerpo ' + JSON.stringify(body) + ' abre PayPal', 'estado ' + c.status + ' ' + (c.body.error || '')); }
  const c = await checkout(u, {}); if(c.status !== 200) return;
  console.log('\n>>> ABRE ESTE ENLACE, entra con la cuenta COMPRADORA sandbox y aprueba. Debe mostrar el precio MENSUAL (no 20.00 USD):\n' + c.body.init_point + '\n\nEsperando el pago (hasta 6 minutos)...');
  const p = await waitFor(async () => { const x = await profile(u.id); return x && x.is_member ? x : null; }, 360);
  if(!check(!!p, 'el webhook activo el acceso mensual')) return;
  const s = await ppSub(p.paypal_subscription_id);
  check(s.plan_id === env.PAYPAL_PLAN_ID && s.plan_id !== env.PAYPAL_PLAN_ID_ANNUAL, 'PayPal: la suscripcion es del plan MENSUAL', s.plan_id);
  check(!p.paypal_access_until, 'el mensual no lleva fecha de vencimiento de anual');
  console.log('  (Puedes cancelar esta suscripcion mensual sandbox desde la cuenta compradora de PayPal sandbox.)');
}
async function vencer(){
  console.log('VENCIMIENTO: la tarea programada (pg_cron real) debe quitar el acceso al llegar la fecha');
  const u = state.anual; if(!u){ console.error('Primero corre anual y cancelar.'); process.exit(2); }
  const x = await profile(u.id); if(!x || !x.paypal_access_until){ console.error('Primero corre: node tools/sandbox/ronda.mjs cancelar'); process.exit(2); }
  const past = new Date(Date.now() - 60e3).toISOString();
  const r = await fetch(`${SB}/rest/v1/profiles?id=eq.${u.id}`, { method: 'PATCH', headers: { ...sbH, Prefer: 'return=minimal' }, body: JSON.stringify({ paypal_access_until: past }) }); check(r.ok, 'fecha de fin adelantada a hace 1 minuto (solo en esta cuenta de prueba)');
  console.log('  Esperando a la tarea (corre cada 15 min; hasta 18 min)...'); const t0 = Date.now();
  const gone = await waitFor(async () => { const y = await profile(u.id); return y && y.is_member === false ? y : null; }, 18 * 60, 20);
  check(!!gone, 'la tarea quito el acceso al vencer', gone ? ((Date.now() - t0) / 60000).toFixed(1) + ' min' : 'no ocurrio en 18 min');
  if(!gone) console.log('  Confirma en el SQL Editor: select jobname, schedule, active from cron.job where jobname = \'inglesconleo-paypal-annual-expiry\';  y revisa cron.job_run_details.');
}
const stages = { anual, cancelar, mensual, vencer };
if(!stages[stage]){ console.log('Uso: node tools/sandbox/ronda.mjs anual | cancelar | mensual | vencer'); process.exit(1); }
try { await stages[stage](); } catch(e){ console.error('ERROR:', e.message); fails++; }
console.log(fails ? `\nRESULTADO: ${fails} verificacion(es) FALLARON` : '\nRESULTADO: todo PASO'); process.exit(fails ? 1 : 0);
