#!/usr/bin/env node
/* Stripe (16 dic 2026): las dos copias de stripe-checkout deben ser IDÉNTICAS. supabase_functions/stripe-checkout.ts es la que
   se probó y está desplegada (v43, con la protección contra cobro doble checkStripeAccount). supabase/functions/stripe-checkout/
   index.ts es la carpeta que usaría «supabase functions deploy stripe-checkout»: si quedara vieja, un despliegue la publicaría y se
   perdería la protección. Esta prueba falla en cuanto difieran. */
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const sinCR = t => t.replace(/\r\n/g, '\n');
const par = n => [sinCR(fs.readFileSync(path.join(root, 'supabase_functions', n + '.ts'), 'utf8')), sinCR(fs.readFileSync(path.join(root, 'supabase', 'functions', n, 'index.ts'), 'utf8'))];
const [a, b] = par('stripe-checkout');
assert.strictEqual(b, a, 'supabase/functions/stripe-checkout/index.ts difiere de supabase_functions/stripe-checkout.ts');
// libro-download (pago único del libro): la desplegada (v13) es la de supabase_functions, con el registro en public.compras.
const [la, lb] = par('libro-download');
assert.strictEqual(lb, la, 'supabase/functions/libro-download/index.ts difiere de supabase_functions/libro-download.ts');
assert(/registrarCompra/.test(la) && /payment_status !== 'paid'/.test(la), 'libro-download sin la comprobación de pago o el registro de compra');
assert(/checkStripeAccount/.test(a) && /stripe_unavailable/.test(a) && /pending_payment_url/.test(a), 'falta la protección contra cobro doble');
console.log('stripe-copias-sync: 4 ok (stripe-checkout y libro-download idénticas a lo desplegado; protecciones presentes)');
