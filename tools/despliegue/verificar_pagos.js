#!/usr/bin/env node
/* Comprobación ANTES de desplegar cualquier función de Supabase (16 dic 2026, pedido de Leo).
   Las funciones de pago (stripe-checkout y libro-download) se despliegan desde supabase/functions/<nombre>/index.ts. Esa copia
   debe ser IDÉNTICA a la versión probada y desplegada (supabase_functions/<nombre>.ts) y conservar sus protecciones:
   - stripe-checkout: protección contra cobro doble (checkStripeAccount, stripe_unavailable, pending_payment_url).
   - libro-download: solo entrega con pago confirmado (payment_status 'paid') y registra la compra (registrarCompra).
   Sale con código 1 (el .bat se detiene sin desplegar) si algo no cuadra; 0 si todo está bien. No toca nada.
   Uso: node tools/despliegue/verificar_pagos.js [raíz del proyecto] */
const fs = require('fs'), path = require('path');
const root = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '..', '..');
const REGLAS = {
  'stripe-checkout': [/checkStripeAccount/, /stripe_unavailable/, /pending_payment_url/],
  'libro-download': [/registrarCompra/, /payment_status !== 'paid'/]
};
let mal = [];
for (const [n, reglas] of Object.entries(REGLAS)) {
  const a = path.join(root, 'supabase_functions', n + '.ts'), b = path.join(root, 'supabase', 'functions', n, 'index.ts');
  if (!fs.existsSync(a) || !fs.existsSync(b)) { mal.push(n + ': falta una de las dos copias'); continue; }
  const sinCR = t => t.replace(/\r\n/g, '\n');   // Windows (autocrlf) guarda saltos distintos: solo cuenta el contenido
  const ta = sinCR(fs.readFileSync(a, 'utf8')), tb = sinCR(fs.readFileSync(b, 'utf8'));
  if (ta !== tb) mal.push(n + ': la copia que se desplegaría (supabase/functions/' + n + '/index.ts) NO es igual a la probada (supabase_functions/' + n + '.ts)');
  reglas.forEach(r => { if (!r.test(tb)) mal.push(n + ': falta la protección ' + r); });
}
if (mal.length) { console.log('ALTO: NO se debe desplegar.\n- ' + mal.join('\n- ')); process.exit(1); }
console.log('OK: stripe-checkout y libro-download son iguales a las versiones probadas y conservan sus protecciones.');
