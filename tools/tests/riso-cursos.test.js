#!/usr/bin/env node
/* Riso conoce TODOS los cursos publicados (16 dic 2026): el conocimiento generado (riso/tutor/conocimiento.js) enlaza cada curso
   abierto de academia-motor.js, y «¿tienen curso de...?» encuentra cada uno por su nombre. Si se publica un curso y no se
   regenera el conocimiento (node tools/tutor/generar_conocimiento.js), esta prueba falla (pasó con los 4 cursos del 16 dic). */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'academia-motor.js'), 'utf8') + '\nthis.M = ACADEMIA_MOTOR;', ctx);
const abiertos = Object.keys(ctx.M.courses).filter(id => ctx.M.courses[id].open).sort();
global.window = global; require(path.join(root, 'riso/tutor/conocimiento.js'));
const K = global.RISO_CONOCIMIENTO, enK = [...new Set(K.temas.filter(t => t.c).map(t => t.c[0]))].sort();
let ok = 0;
assert.deepStrictEqual(enK, abiertos, 'Riso no conoce todos los cursos publicados: regenera riso/tutor/conocimiento.js'); ok++;
const S = require(path.join(root, 'riso/riso-saber.js'));
const preguntas = { 'to-be': 'tienen curso del verbo to be', pronombres: 'hay curso de pronombres', articulos: 'curso de articulos', posesivos: 'quiero aprender los posesivos',
  'there-is-are': 'curso de there is', can: 'tienen curso de can', 'presente-simple': 'quiero aprender el presente simple', 'do-does': 'curso de do y does',
  'in-on-at': 'curso de in on at', wh: 'curso de wh questions', 'presente-continuo': 'curso de presente continuo', 'pasado-simple': 'quiero estudiar el pasado simple',
  'much-many': 'curso de much y many', comparativos: 'tienen curso de comparativos', futuro: 'quiero aprender el futuro', 'should-must': 'curso de should y must',
  'pasado-continuo': 'quiero aprender el pasado continuo', 'presente-perfecto': 'tienen curso de presente perfecto' };
const temaCurso = {}; K.temas.filter(t => t.c).forEach(t => { temaCurso[t.id] = t.c[0]; });
abiertos.forEach(id => { const q = preguntas[id]; assert(q, 'falta una pregunta de prueba para el curso ' + id); const t = S.cursoPedido(q); assert.strictEqual(temaCurso[t], id, q + ' -> ' + t); ok++; });
['diferencia entre will y going to', 'quiero aprender ingles', 'como se dice curso', 'que es el presente perfecto'].forEach(q => { assert.strictEqual(S.cursoPedido(q), null, q); ok++; });
console.log('riso-cursos: ' + ok + ' ok (' + abiertos.length + ' cursos publicados)');
