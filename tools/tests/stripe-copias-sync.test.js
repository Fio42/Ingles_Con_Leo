#!/usr/bin/env node
/* Stripe (16 dic 2026): las dos copias de stripe-checkout deben ser IDÉNTICAS. supabase_functions/stripe-checkout.ts es la que
   se probó y está desplegada (v43, con la protección contra cobro doble checkStripeAccount). supabase/functions/stripe-checkout/
   index.ts es la carpeta que usaría «supabase functions deploy stripe-checkout»: si quedara vieja, un despliegue la publicaría y se
   perdería la protección. Esta prueba falla en cuanto difieran. */
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const a = fs.readFileSync(path.join(root, 'supabase_functions', 'stripe-checkout.ts'), 'utf8');
const b = fs.readFileSync(path.join(root, 'supabase', 'functions', 'stripe-checkout', 'index.ts'), 'utf8');
assert.strictEqual(b, a, 'supabase/functions/stripe-checkout/index.ts difiere de supabase_functions/stripe-checkout.ts');
assert(/checkStripeAccount/.test(a) && /stripe_unavailable/.test(a) && /pending_payment_url/.test(a), 'falta la protección contra cobro doble');
console.log('stripe-copias-sync: 2 ok (copias idénticas, protección contra cobro doble presente)');
