#!/usr/bin/env node
/* Comprobación ANTES de desplegar cualquier función de Supabase (16 dic 2026, pedido de Leo).
   Las funciones de pago (stripe-checkout y libro-download) se despliegan desde supabase/functions/<nombre>/index.ts. Esa copia
   debe ser IDÉNTICA a la versión probada y desplegada (supabase_functions/<nombre>.ts) y conservar sus protecciones:
   - stripe-checkout: protección contra cobro doble (checkStripeAccount, stripe_unavailable, pending_payment_url).
   - libro-download: solo entrega con pago confirmado (payment_status 'paid') y registra la compra (registrarCompra).
   Sale con código 1 (el .bat se detiene sin desplegar) si algo no cuadra; 0 si todo está bien. No toca nada.
   Uso: node tools/despliegue/verificar_pagos.js [raíz del proyecto] [--simular-fallo]
   --simular-fallo: solo para probar los .bat. Altera EN MEMORIA la copia de stripe-checkout (no toca ningún archivo)
   para comprobar que el .bat se detiene con ALTO. */
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), SIMULAR = args.includes('--simular-fallo'), rutas = args.filter(x => !x.startsWith('--'));
const root = rutas[0] ? path.resolve(rutas[0]) : path.join(__dirname, '..', '..');
if (SIMULAR) console.log('MODO PRUEBA: se simula una copia de pago alterada (solo en memoria, ningún archivo cambia).');
const REGLAS = {
  'stripe-checkout': [/checkStripeAccount/, /stripe_unavailable/, /pending_payment_url/],
  'libro-download': [/registrarCompra/, /payment_status !== 'paid'/]
};
let mal = [];
for (const [n, reglas] of Object.entries(REGLAS)) {
  const a = path.join(root, 'supabase_functions', n + '.ts'), b = path.join(root, 'supabase', 'functions', n, 'index.ts');
  if (!fs.existsSync(a) || !fs.existsSync(b)) { mal.push(n + ': falta una de las dos copias'); continue; }
  const sinCR = t => t.replace(/\r\n/g, '\n');   // Windows (autocrlf) guarda saltos distintos: solo cuenta el contenido
  const ta = sinCR(fs.readFileSync(a, 'utf8'));
  let tb = sinCR(fs.readFileSync(b, 'utf8'));
  if (SIMULAR && n === 'stripe-checkout') tb += '\n// cambio simulado para la prueba\n';
  if (ta !== tb) mal.push(n + ': la copia que se desplegaría (supabase/functions/' + n + '/index.ts) NO es igual a la probada (supabase_functions/' + n + '.ts)');
  reglas.forEach(r => { if (!r.test(tb)) mal.push(n + ': falta la protección ' + r); });
}
if (mal.length) { console.log('ALTO: NO se debe desplegar.\n- ' + mal.join('\n- ')); process.exit(1); }
console.log('OK: stripe-checkout y libro-download son iguales a las versiones probadas y conservan sus protecciones.');
