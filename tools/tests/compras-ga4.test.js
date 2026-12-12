#!/usr/bin/env node
/* Medición de compras (GA4/Pixel): la compra se registra SOLO con confirmación del webhook (is_member + member_since), una vez, sin duplicados
   y sin datos personales. Corre con:  node tools/tests/compras-ga4.test.js   (desde la carpeta inglesconLeo). Extrae la función REAL de miembros.html. */
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(root, 'miembros.html'), 'utf8');
const a = html.indexOf('function trackPurchaseOnce'), b = html.indexOf('async function pollForMembershipAfterCheckout');
assert(a > 0 && b > a, 'no se encontró trackPurchaseOnce');
const fnSrc = html.slice(a, b);
let passed = 0, failed = 0;
function test(n, f){ try{ f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.log('  FAIL ' + n + '\n       ' + String(e.message).split('\n')[0]); } }
function env(search, store){
  const events = [], gtags = [], ls = store || {};
  const ctx = { Date, Math, events, gtags, gtag:(...a)=> gtags.push(a), window:{ location:{ search } }, localStorage:{ getItem:k => k in ls ? ls[k] : null, setItem:(k, v)=>{ ls[k] = String(v); } },
    trackLeoEvent:(n, p)=> events.push([n, p]), getPurchaseParams:()=>({ value:2, currency:'USD', plan:'monthly' }), cameFromCheckoutReturn: /(^|[?&])(paypal|stripe|mp)=success(&|$)/.test(search) };
  ctx.fnRun = vm.runInContext; vm.createContext(ctx); vm.runInContext(fnSrc + ';this.t = trackPurchaseOnce;', ctx); return ctx;
}
const fresh = () => ({ is_member:true, member_since:new Date(Date.now() - 60000).toISOString() });
console.log('Compras en GA4');
test('compra reciente confirmada (webhook ya activo al volver): se registra con método e id opaco', ()=>{
  const c = env('?stripe=success'); c.t(fresh());
  assert.strictEqual(c.events.length, 1); const [n, p] = c.events[0];
  assert.strictEqual(n, 'membership_purchase_completed'); assert.strictEqual(p.method, 'stripe'); assert(/^m[0-9a-z]+$/.test(p.transaction_id)); assert.strictEqual(p.value, 2);
  assert(!/@|[0-9a-f]{8}-[0-9a-f]{4}/i.test(JSON.stringify(p)), 'sin correo ni uuid');
});
test('PayPal y Mercado Pago cuentan igual', ()=>{ ['paypal', 'mp'].forEach(m => { const c = env('?' + m + '=success'); c.t(fresh()); assert.strictEqual(c.events[0][1].method, m); }); });
test('recargar o reabrir la pantalla NO duplica (misma compra)', ()=>{
  const store = {}, pr = fresh(); const c1 = env('?stripe=success', store); c1.t(pr); c1.t(pr);
  const c2 = env('?stripe=success', store); c2.t(pr);
  assert.strictEqual(c1.events.length, 1); assert.strictEqual(c2.events.length, 0);
});
test('no cuenta: sin volver del pago, miembro manual (sin member_since), miembro antiguo o no miembro', ()=>{
  let c = env(''); c.t(fresh()); assert.strictEqual(c.events.length, 0, 'sin ?success');
  c = env('?stripe=success'); c.t({ is_member:true, member_since:null }); assert.strictEqual(c.events.length, 0, 'manual');
  c = env('?stripe=success'); c.t({ is_member:true, member_since:new Date(Date.now() - 3 * 86400000).toISOString() }); assert.strictEqual(c.events.length, 0, 'antiguo');
  c = env('?stripe=success'); c.t({ is_member:false, member_since:new Date().toISOString() }); assert.strictEqual(c.events.length, 0, 'aún no confirmado');
  c = env('?stripe=success'); c.t(null); assert.strictEqual(c.events.length, 0);
});
test('las tres rutas de retorno llaman a la misma función (poll, initGate y login posterior)', ()=>{
  assert.strictEqual((html.match(/^\s+trackPurchaseOnce\(profile\);/gm) || []).length, 3);
  assert(!/leoPurchaseTracked'/.test(html), 'ya no se usa la llave de sesión vieja');
});
test('cobros intactos: las funciones de pago no se tocaron (return_url, webhooks)', ()=>{
  const sc = fs.readFileSync(path.join(root, 'supabase_functions/stripe-checkout.ts'), 'utf8');
  assert(/return_url', BACK_URL \+ '\?stripe=success'/.test(sc));
  const pp = fs.readFileSync(path.join(root, 'supabase_functions/paypal-checkout.ts'), 'utf8');
  assert(/return_url: BACK_URL \+ '\?paypal=success'/.test(pp));
});
test('eventos esenciales instrumentados sin datos personales', ()=>{
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  ['first_practice_started', 'first_session_completed', 'free_daily_limit_reached'].forEach(e => assert(app.indexOf("'" + e + "'") !== -1, e));
  // 30-nov: checkout_started lleva también el plan con el que empieza (mensual o anual)
  assert(html.indexOf("trackLeoEvent('checkout_started', Object.assign({ plan: selectedPlan }, from ? { origen: from } : {}, leoCursoOrigen(), leoNavegadorInterno())") !== -1 && html.indexOf("trackLeoEvent('free_signup_completed', leoCursoOrigen())") !== -1);
  // 30-nov: embudo completo con los eventos nuevos (formulario de registro abierto, acceso a la membresía, plan elegido)
  ['signup_form_opened', 'membresia_vista', 'plan_seleccionado'].forEach(e => assert(html.indexOf("'" + e + "'") !== -1, e));
  // el curso gratis de origen solo lleva el id del curso (nada personal)
  const fo = html.slice(html.indexOf('function leoCursoOrigen'), html.indexOf('function getPurchaseParams'));
  assert(/return curso \? \{ curso_gratis: curso \} : \{\};/.test(fo) && !/email|uid|user/i.test(fo.replace(/volverDestino/g, '')));
  assert(!/trackLeoEvent\('(first_practice_started|first_session_completed|checkout_started|signup_form_opened|membresia_vista|plan_seleccionado)'[^)]*(email|uid|userId|\.id)/.test(app + html));
  assert(!/leoEvOnce\('[a-z_]+'[^)]*(email|uid|userId|\.id)/.test(html), 'eventos de una vez sin datos personales');
});
test('GA4 recibe también el evento estándar «purchase» (ingresos): mismo id opaco, importe y moneda, una sola vez', ()=>{
  const store = {}, pr = fresh(); const c = env('?stripe=success', store); c.t(pr); c.t(pr);
  assert.strictEqual(c.gtags.length, 1, 'una vez');
  const [kind, name, p] = c.gtags[0]; const own = c.events[0][1];
  assert.strictEqual(kind, 'event'); assert.strictEqual(name, 'purchase');
  assert.strictEqual(p.transaction_id, own.transaction_id); assert.strictEqual(p.value, 2); assert.strictEqual(p.currency, 'USD');
  assert.strictEqual(p.items.length, 1); assert.strictEqual(p.items[0].item_id, 'membresia_monthly'); assert.strictEqual(p.items[0].price, 2);
  assert(!/@|[0-9a-f]{8}-[0-9a-f]{4}/i.test(JSON.stringify(p)), 'sin correo ni uuid');
  const c2 = env('', {}); c2.t(fresh()); assert.strictEqual(c2.gtags.length, 0, 'sin volver del pago no se envía');
});
test('navegador interno de redes: solo el nombre de la app, sin datos personales', ()=>{
  const fo = html.slice(html.indexOf('function leoNavegadorInterno'), html.indexOf('function leoCursoOrigen'));
  const f = new Function('navigator', fo + '; return leoNavegadorInterno;');
  assert.deepStrictEqual(f({ userAgent: 'Mozilla/5.0 (iPhone) Instagram 300.0' })(), { navegador_interno: 'instagram' });
  assert.deepStrictEqual(f({ userAgent: 'Mozilla/5.0 [FBAN/FBIOS;FBAV/400]' })(), { navegador_interno: 'facebook' });
  assert.deepStrictEqual(f({ userAgent: 'Mozilla/5.0 musical_ly_2023 BytedanceWebview' })(), { navegador_interno: 'tiktok' });
  assert.deepStrictEqual(f({ userAgent: 'Mozilla/5.0 (Windows) Chrome/158' })(), {});
});
test('aviso de pago en navegador interno: solo en Facebook/Instagram/TikTok, sin descuentos ni urgencia, mide con eventos propios', ()=>{
  assert.ok(html.includes('id="inappAviso" style="display:none;'), 'el aviso empieza oculto');
  const i = html.indexOf("var ni = leoNavegadorInterno().navegador_interno; if(!ni) return;");
  assert.ok(i > 0, 'solo se muestra si hay navegador interno');
  const bloque = html.slice(html.indexOf('id="inappAviso"'), html.indexOf('id="inappCopiar"'));
  assert.ok(!/descuento|oferta|últim|hoy solo|%/i.test(bloque), 'sin descuentos ni urgencia');
  assert.ok(html.includes("trackLeoEvent('inapp_aviso_pago'") && html.includes("trackLeoEvent('inapp_copiar_enlace'"));
});
console.log('\n' + passed + ' ok, ' + failed + ' fallos'); process.exit(failed ? 1 : 0);
