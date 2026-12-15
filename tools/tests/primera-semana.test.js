// Pruebas de primera-semana.js (lógica pura). Ejecutar: node tools/tests/primera-semana.test.js
const assert = require('assert');
const mem = {};
globalThis.LeoScope = { store: { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } } };
const PS = require('../../primera-semana.js');
let ok = 0;
function t(nombre, fn) { for (const k in mem) delete mem[k]; fn(); ok++; console.log('ok -', nombre); }
const base = { activa: true, memberSince: '2026-12-20', hoy: '2026-12-21', cursos: [{ id: 'c1', title: 'Inglés básico', done: 0, total: 8 }], sesiones: [], errores: [], usadas: {} };

t('apagado: sin activa no devuelve nada', () => { assert.strictEqual(PS.plan(Object.assign({}, base, { activa: false })), null); });
t('fuera de la primera semana no aparece', () => {
  assert.strictEqual(PS.plan(Object.assign({}, base, { hoy: '2026-12-27' })), null);
  assert.ok(PS.plan(Object.assign({}, base, { hoy: '2026-12-26' })));
});
t('alumno nuevo sin nada: ruta y oído (no riso sin práctica)', () => {
  const p = PS.plan(base);
  assert.deepStrictEqual(p.pasos.map(x => x.id), ['ruta', 'oido']);
  assert.strictEqual(p.dia, 2);
});
t('personaliza por objetivo trabajo', () => {
  const p = PS.plan(Object.assign({}, base, { objetivo: 'trabajo' }));
  assert.ok(p.pasos.some(x => x.id === 'objetivo' && /entrevista/.test(x.titulo)));
});
t('tema difícil del perfil va antes que objetivo; máximo 3', () => {
  const p = PS.plan(Object.assign({}, base, { objetivo: 'viajes', sesiones: [{ skill: 'grammar', date: '2026-12-20' }],
    perfil: { difficulties: [{ tema: 'past-simple', label: 'Pasado simple', fails: 3, answers: 5 }] } }));
  assert.deepStrictEqual(p.pasos.map(x => x.id), ['ruta', 'debil', 'riso']);
  assert.strictEqual(p.total, 3);
});
t('no repite la ruta si ya es la acción principal del Inicio', () => {
  const p = PS.plan(Object.assign({}, base, { siguiente: { kind: 'lesson' } }));
  assert.ok(!p.pasos.some(x => x.id === 'ruta'));
});
t('curso a medias: terminarlo', () => {
  const p = PS.plan(Object.assign({}, base, { cursos: [{ id: 'c2', title: 'Pasado', started: true, done: 3, total: 8 }] }));
  assert.ok(/Termina/.test(p.pasos[0].titulo));
});
t('ya usó Explícame más y Mis palabras: no se los propone', () => {
  const p = PS.plan(Object.assign({}, base, { sesiones: [{ skill: 'vocabulary', date: '2026-12-20' }], errores: [{ kind: 'vocab' }, { kind: 'vocab' }],
    usadas: { riso_explica: '2026-12-10', palabras: '2026-12-10' } }));
  assert.ok(!p.pasos.some(x => x.id === 'riso' || x.id === 'palabras'));
});
t('el plan queda fijo en la semana y el paso que deja de aplicar cuenta como hecho', () => {
  const ctx = Object.assign({}, base, { errores: [{ kind: 'g' }, { kind: 'g' }, { kind: 'g' }] });
  const p1 = PS.plan(ctx);
  assert.deepStrictEqual(p1.pasos.map(x => x.id), ['ruta', 'errores', 'oido']);
  const p2 = PS.plan(Object.assign({}, ctx, { hoy: '2026-12-22', errores: [], sesiones: [{ skill: 'listening', date: '2026-12-21' }] }));
  assert.deepStrictEqual(p2.pasos.map(x => x.id), ['ruta', 'oido']);
  assert.strictEqual(p2.pasos[1].hecho, true);
  assert.strictEqual(p2.total, 3);
  assert.strictEqual(p2.hechos, 2);   // errores resuelto + oído hecho
});
t('texto visible sin rayas largas', () => {
  const p = PS.plan(Object.assign({}, base, { objetivo: 'examenes', errores: [{ kind: 'g' }, { kind: 'g' }, { kind: 'g' }] }));
  p.pasos.forEach(x => assert.ok(!/—/.test(x.titulo + x.sub + x.porque)));
});
t('usar Riso durante la semana lo marca hecho, no lo borra', () => {
  const ctx = Object.assign({}, base, { sesiones: [{ skill: 'grammar', date: '2026-12-20' }] });
  assert.ok(PS.plan(ctx).pasos.some(x => x.id === 'riso' && !x.hecho));
  const p = PS.plan(Object.assign({}, ctx, { usadas: { riso_explica: '2026-12-21' } }));
  assert.ok(p.pasos.some(x => x.id === 'riso' && x.hecho));
});
t('tema débil no se repite si ya es la acción principal (refuerzo)', () => {
  const p = PS.plan(Object.assign({}, base, { siguiente: { kind: 'reinforce' }, perfil: { difficulties: [{ tema: 'x', label: 'X', fails: 2, answers: 3 }] } }));
  assert.ok(!p.pasos.some(x => x.id === 'debil'));
});
console.log(ok + ' pruebas ok');
