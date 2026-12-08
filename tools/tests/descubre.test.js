#!/usr/bin/env node
/* «Te puede servir» (descubre.js, 7 dic 2026): reglas, permisos y descanso. Corre con: node tools/tests/descubre.test.js */
const assert = require('assert'), path = require('path');
let passed = 0, failed = 0;
function test(n, fn){ try{ fn(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.log('  FAIL ' + n + '\n       ' + e.message); } }
function mem(){ const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, _m: m }; }
global.LeoScope = { store: mem() };
const D = require(path.join(__dirname, '..', '..', 'descubre.js'));
const HOY = '2026-12-07';
const ses = (n, skill, date) => Array.from({ length: n }, () => ({ skill: skill || 'grammar', date: date || '2026-12-05' }));
const reset = () => { global.LeoScope.store = mem(); };
console.log('Descubre: una herramienta que todavía no usa');

test('Cuenta gratis o visitante: nunca sugiere nada (oferta personal en medición)', () => {
  reset();
  assert.strictEqual(D.elegir({ member: false, sesiones: ses(10), objetivo: 'trabajo', hoy: HOY }), null);
  assert.strictEqual(D.elegir({}), null);
});
test('Miembro sin datos: no inventa nada', () => { reset(); assert.strictEqual(D.elegir({ member: true, hoy: HOY }), null); });
test('Aprobó un curso: primero la constancia, con el curso en el enlace', () => {
  reset();
  const r = D.elegir({ member: true, hoy: HOY, sesiones: ses(5), objetivo: 'trabajo', insignias: [{ id: 'to-be', title: 'TO BE' }] });
  assert.strictEqual(r.id, 'constancia'); assert.strictEqual(r.href, 'constancia.html?curso=to-be'); assert(/TO BE/.test(r.sub));
});
test('3 palabras falladas: Mis palabras con el número real', () => {
  reset();
  const r = D.elegir({ member: true, hoy: HOY, errores: [{ kind: 'vocab' }, { kind: 'vocab' }, { kind: 'vocab' }, { kind: 'grammar' }] });
  assert.strictEqual(r.id, 'palabras'); assert(/tienes 3 palabras/.test(r.porque));
});
test('2 palabras falladas no bastan; objetivo trabajo lleva a la ruta', () => {
  reset();
  const r = D.elegir({ member: true, hoy: HOY, errores: [{ kind: 'vocab' }, { kind: 'vocab' }], objetivo: 'trabajo' });
  assert.strictEqual(r.id, 'trabajo'); assert.strictEqual(r.href, 'ingles-para-trabajar.html#ruta');
});
test('3 sesiones sin conversación: propone conversar con Riso (sin enlace, abre Riso)', () => {
  reset();
  const r = D.elegir({ member: true, hoy: HOY, sesiones: ses(3) });
  assert.strictEqual(r.id, 'conversacion'); assert(!r.href && r.riso === 'practicar una conversación');
});
test('Listening solo si practicó 4+ veces y no hizo listening en 21 días', () => {
  reset(); D.marcarUsada('conversacion');
  assert.strictEqual(D.elegir({ member: true, hoy: HOY, sesiones: ses(4) }).id, 'listening');
  assert.strictEqual(D.elegir({ member: true, hoy: HOY, sesiones: ses(3).concat([{ skill: 'listening', date: '2026-12-01' }]) }), null);
  assert.strictEqual(D.elegir({ member: true, hoy: HOY, sesiones: ses(3).concat([{ skill: 'listening', date: '2026-11-01' }]) }).id, 'listening');
});
test('Usada no vuelve; pasa a la siguiente que aplica', () => {
  reset();
  const ctx = { member: true, hoy: HOY, sesiones: ses(5), objetivo: 'trabajo' };
  assert.strictEqual(D.elegir(ctx).id, 'trabajo'); D.marcarUsada('trabajo');
  assert.strictEqual(D.elegir(ctx).id, 'conversacion');
});
test('Vista 4 días sin abrirse: descansa 21 días y luego vuelve', () => {
  reset();
  const ctx = { member: true, sesiones: ses(3) };
  // marcarVista usa la fecha real: aquí se simula el estado guardado
  const s = LeoScope.store; s.setItem(D.KEY, JSON.stringify({ usadas: {}, vistas: {}, pausa: { conversacion: '2026-12-01' } }));
  assert.strictEqual(D.elegir(Object.assign({ hoy: '2026-12-10' }, ctx)), null, 'en descanso');
  assert.strictEqual(D.elegir(Object.assign({ hoy: '2026-12-22' }, ctx)).id, 'conversacion', 'vuelve a los 21 días');
});
test('marcarVista: al 4.º día distinto entra en descanso (y el mismo día no cuenta dos veces)', () => {
  reset();
  for(let i = 0; i < 3; i++) D.marcarVista('listening');
  let o = JSON.parse(LeoScope.store.getItem(D.KEY)); assert.strictEqual(o.vistas.listening.length, 1, 'mismo día = 1');
  o.vistas.listening = ['2026-11-01', '2026-11-02', '2026-11-03']; LeoScope.store.setItem(D.KEY, JSON.stringify(o));
  D.marcarVista('listening'); o = JSON.parse(LeoScope.store.getItem(D.KEY));
  assert(o.pausa.listening, 'en descanso'); assert.deepStrictEqual(o.vistas.listening, []);
});
test('Sin espacio de la cuenta (LeoScope): no guarda nada y no falla', () => {
  const prev = global.LeoScope; global.LeoScope = undefined;
  try{ D.marcarUsada('palabras'); D.marcarVista('palabras'); assert.strictEqual(D.elegir({ member: true, hoy: HOY, sesiones: ses(3) }).id, 'conversacion'); }
  finally{ global.LeoScope = prev; }
});
test('excluir respeta la lista; textos sin guiones largos ni «undefined»', () => {
  reset();
  const r = D.elegir({ member: true, hoy: HOY, sesiones: ses(5), objetivo: 'trabajo', insignias: [{ id: 'a1' }], excluir: ['constancia'] });
  assert.strictEqual(r.id, 'trabajo');
  const todas = [D.elegir({ member: true, hoy: HOY, insignias: [{ id: 'x', title: 'X' }] }), r, D.elegir({ member: true, hoy: HOY, sesiones: ses(5) })];
  todas.forEach(x => { const t = JSON.stringify(x); assert(!/—|undefined|NaN/.test(t), t); });
});
console.log(`\n${passed} ok, ${failed} fallos`);
process.exit(failed ? 1 : 0);
