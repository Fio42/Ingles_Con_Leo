#!/usr/bin/env node
/* Riso: qué es una consulta de cuenta, pagos o problemas del sitio (ayuda oficial, sin IA) y qué es una duda de inglés.
   Las palabras de cuenta dentro de una pregunta de inglés («¿Cómo se dice pago en inglés?») no son Soporte. */
const assert = require('assert'), path = require('path');
const T = require(path.join(__dirname, '..', '..', 'riso', 'tutor', 'riso-tutor.js')), I = T._int;
const destino = (q) => { const n = I.norm(q), r = I.capaFiltro(q, n, I.intencion(q, n)); return r ? (r.soporte || r.tipo) : 'ingles'; };
const casos = [
  ['¿Cuánto cuesta la membresía?', 'pricing'], ['¿Qué incluye la membresía?', 'members'],
  ['Tengo un problema con mi pago', 'paymentIssue'], ['No pasó mi pago', 'paymentIssue'], ['Me cobraron dos veces', 'paymentIssue'],
  ['¿Cómo cancelo mi membresía?', 'cancel'], ['Quiero darme de baja', 'cancel'],
  ['Encontré un error en un ejercicio', 'reportBug'], ['El audio no suena', 'audioIssue'], ['No puedo entrar a mi cuenta', 'contact'],
  ['¿Cuándo utilizo did?', 'ingles'], ['¿Cómo se dice pago en inglés?', 'ingles'], ['¿Cómo se dice "mi pago" en inglés?', 'ingles'],
  ['¿Cómo se dice cancelar en inglés?', 'ingles'], ['¿Qué significa refund?', 'ingles'], ['Encontré un error en mi frase, ¿por qué está mal?', 'ingles'],
  ['pago', 'aclarar'], ['precio', 'aclarar']
];
let ok = 0, fail = 0;
for (const [q, esperado] of casos) {
  try { assert.strictEqual(destino(q), esperado); ok++; console.log('  ok   ' + q + ' -> ' + esperado); }
  catch (e) { fail++; console.log('  FAIL ' + q + ': ' + e.message); }
}
console.log('\n' + ok + ' ok, ' + fail + ' fallos'); process.exit(fail ? 1 : 0);
