#!/usr/bin/env node
/* «UN PASO MÁS» (9 dic 2026). Corre con: node tools/tests/plan-paso-mas.test.js
   Usa app.js, data.js, temas.js y backend.js REALES con la nube simulada.
   Reglas:
   - sin haber recorrido el banco de su nivel: nunca hay ejercicios de otro nivel;
   - recorrió el banco y DOMINA (85 % acertado, 80 % de aciertos recientes): hasta un tercio de la Gramática sale del nivel
     siguiente, marcada con cl/xt, y el aviso honesto lo dice; el nivel guardado no cambia;
   - recorrió el banco y NO domina: no sube de nivel y el ciclo nuevo empieza por lo que nunca acertó;
   - avanzado no tiene nivel siguiente. */
const assert = require('assert');
const vm = require('vm');
const { createCloud, makeDevice } = require('../e2e/lib/sim.js');
let passed = 0;
function test(name, fn){ try{ fn(); passed++; console.log('  ok  ' + name); }catch(e){ console.error('FALLA ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } }

function alumno(level){
  const cloud = createCloud(); cloud.profile.level = level;
  const D = makeDevice(cloud, {});
  D.store.leo_profile = JSON.stringify({ name:'QA', level, createdAt: 1 });
  const run = c => vm.runInContext(c, D.ctx);
  const bank = D.memberBankItems('gramatica', run('PLAN_BANK_BY_SKILL').gramatica[level]);
  let t = Date.now() - 100 * 86400000;
  // Responde todo el banco de Gramática de su nivel (en bloques de 9), con la tasa de aciertos indicada.
  function recorrer(acierto, cuantos){
    const ids = bank.map(i => i.id).slice(0, cuantos || bank.length);
    let n = 0;
    for(let i = 0; i < ids.length; i += 9){
      const results = ids.slice(i, i + 9).map(id => ({ itemId:id, isCorrect: ((n++ % 100) < acierto * 100), skill:'gramatica' }));
      D.recordSession({ skill:'gramatica', level, topics:[], results, startedAt: (t += 3600000) });
    }
  }
  return { D, bank, recorrer, level };
}
const otroNivel = (pool, level) => pool.filter(e => e.pasoMas || (e.cl && e.cl !== level));

test('alumno nuevo: sin ejercicios de otro nivel', () => {
  const a = alumno('facil');
  const sel = a.D.computePlanSelection('facil', 9, {});
  assert.strictEqual(sel.pasoMas, null);
  assert.strictEqual(otroNivel(a.D.buildPlanPool('facil', sel), 'facil').length, 0);
});

test('recorrió medio banco con buenos aciertos: todavía no sube', () => {
  const a = alumno('facil'); a.recorrer(1, Math.floor(a.bank.length / 2));
  const sel = a.D.computePlanSelection('facil', 9, {});
  assert.strictEqual(sel.pasoMas, null, 'cobertura insuficiente');
});

test('recorrió el banco y domina: un paso más con el nivel siguiente', () => {
  const a = alumno('facil'); a.recorrer(1);
  const sel = a.D.computePlanSelection('facil', 9, {});
  assert.ok(sel.pasoMas, 'debe ofrecer un paso más');
  assert.strictEqual(sel.pasoMas.level, 'medio');
  assert.ok(sel.pasoMas.count >= 1 && sel.pasoMas.count <= 3); assert.strictEqual(Object.values(sel.bySkill).reduce((a,b)=>a+b,0) + sel.mistakeCount, 9, 'la duración no cambia');
  const pool = a.D.buildPlanPool('facil', sel);
  const otros = otroNivel(pool, 'facil');
  assert.strictEqual(otros.length, sel.pasoMas.count);
  const medio = new Set(a.D.memberBankItems('gramatica', vm.runInContext('PLAN_BANK_BY_SKILL', a.D.ctx).gramatica.medio).map(i => i.id));
  otros.forEach(e => { assert.ok(medio.has(e.item.id), 'debe venir del banco de medio'); assert.strictEqual(e.cl, 'medio'); });
  assert.strictEqual(new Set(pool.map(e => e.item.id)).size, pool.length, 'sin repetidos en la sesión');
  const resumen = vm.runInContext('summarizePlanSelection', a.D.ctx)(sel).map(g => g.label).join(' | ');
  assert.ok(/Un paso más/.test(resumen), resumen);
  assert.ok(/paso más/i.test(vm.runInContext('planHonestNoteHtml', a.D.ctx)(otros[0], 'facil', 0)));
  assert.strictEqual(JSON.parse(a.D.store.leo_profile).level, 'facil', 'el nivel guardado no cambia');
});

test('recorrió el banco pero NO domina: no sube y empieza por lo nunca acertado', () => {
  const a = alumno('facil'); a.recorrer(0.55);
  const sel = a.D.computePlanSelection('facil', 9, {});
  assert.strictEqual(sel.pasoMas, null);
  assert.ok(sel.dominio && !sel.dominio.domina);
  assert.strictEqual(otroNivel(a.D.buildPlanPool('facil', sel), 'facil').length, 0);
  // Solo Gramática normal (sin errores ni refuerzo) para mirar el orden del ciclo nuevo.
  const pool = a.D.buildPlanPool('facil', Object.assign({}, sel, { mistakeCount:0, focus:null, strong:null, bySkill:{ gramatica:6 } }));
  const normales = pool.filter(e => e.kind === 'grammar' && !e.reviewOrigin && !e.focusLabel && !e.strongReview);
  assert.ok(normales.length > 0);
  const pend = sel.dominio.pendientes;
  const enPend = normales.filter(e => pend.has(e.item.id)).length;
  assert.strictEqual(enPend, Math.min(normales.length, pend.size), 'los nunca acertados van primero (' + enPend + '/' + normales.length + ')');
});

test('avanzado no tiene nivel siguiente', () => {
  const a = alumno('avanzado'); a.recorrer(1);
  const sel = a.D.computePlanSelection('avanzado', 9, {});
  assert.strictEqual(sel.pasoMas, null);
});

test('un tema pedido por enlace no recibe paso más', () => {
  const a = alumno('facil'); a.recorrer(1);
  const sel = a.D.computePlanSelection('facil', 9, { focusTema:'presente-simple' });
  assert.ok(!sel.pasoMas);
});

console.log('plan-paso-mas: ' + passed + ' pruebas pasaron');
