#!/usr/bin/env node
/* Riso AI «Recuerda entre días» (riso/riso-memoria.js): memoria local mínima POR CUENTA, sin IA y sin servidor.
   - Aislamiento: cada cuenta en su clave (riso_memoria_v1@@u:<id>); otra cuenta en el mismo equipo no la ve; sin cuenta
     (o con una sesión ilegible) no se guarda nada; con LeoScope (app.js) manda la cuenta de la página.
   - Saludo de seguimiento: solo otro día, como mucho una vez al día; «lo hiciste» SOLO si el perfil del servidor lo
     demuestra; si no, se ofrece de nuevo sin culpa; sin datos, nada (saludo normal).
   - Borrar: la persona lo borra y Riso empieza de cero. Nunca guarda el texto de la conversación.
   Uso (desde la carpeta inglesconLeo): node tools/tests/riso-memoria.test.js */
const path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
function almacen() { const d = {}; return { d, get length() { return Object.keys(d).length; }, key: i => Object.keys(d)[i] || null, getItem: k => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: k => { delete d[k]; } }; }
global.window = global;
global.localStorage = almacen();
const M = require(path.join(root, 'riso', 'riso-memoria.js'));
function entrar(id) { Object.keys(localStorage.d).filter(k => /^sb-/.test(k)).forEach(k => localStorage.removeItem(k)); if (id) localStorage.setItem('sb-proyecto-auth-token', JSON.stringify({ user: { id } })); }
let ok = 0, fail = 0;
function t(nombre, fn) { try { fn(); ok++; console.log('  ok   ' + nombre); } catch (e) { fail++; console.log('  FAIL ' + nombre + '\n       ' + e.message); } }
const AYER = Date.parse('2026-12-10T15:00:00'), HOY = '2026-12-11';
const REC_TEMA = { kind: 'reinforce', tema: 'pasado-simple', corto: 'reforzar «Pasado simple»', boton: { label: 'Practicar Pasado simple', href: 'plan-estudio.html?foco=pasado&tema=pasado-simple&empezar=1' } };
const perfil0 = { last_practice_at: '2026-12-09T10:00:00Z', recent: [{ tema: 'pasado-simple', label: 'Pasado simple', answers: 6 }], courses: [{ course: 'to-be', lessons_done: 3 }] };

t('sin cuenta (invitado) no se guarda nada', () => {
  entrar(null);
  assert.strictEqual(M.clave(), null);
  assert.strictEqual(M.anotarTema({ id: 'do-does', l: 'Do y does' }), false);
  assert.strictEqual(Object.keys(localStorage.d).filter(k => /riso_memoria/.test(k)).length, 0);
});
t('sesión ilegible: no se guarda nada (espacio aparte, vacío)', () => {
  localStorage.setItem('sb-proyecto-auth-token', '{roto');
  assert.strictEqual(M.clave(), null);
  assert.strictEqual(M.anotarTema({ id: 'do-does', l: 'Do y does' }), false);
});
t('cada cuenta en su espacio: B no ve la memoria de A en el mismo equipo', () => {
  entrar('aaaa-1111');
  assert(M.anotarTema({ id: 'do-does', l: 'Do y does (presente)' }, { ahora: AYER }));
  assert.strictEqual(M.clave(), 'riso_memoria_v1@@u:aaaa-1111');
  assert.strictEqual(M.leer().tema.label, 'Do y does');
  entrar('bbbb-2222');
  assert.strictEqual(M.leer(), null, 'B no ve lo de A');
  assert.strictEqual(M.saludo(perfil0, { hoy: HOY }), null, 'B no recibe el saludo de A');
  M.anotarTema({ id: 'to-be', l: 'To be' }, { ahora: AYER });
  entrar('aaaa-1111');
  assert.strictEqual(M.leer().tema.id, 'do-does', 'lo de A sigue intacto');
});
t('con LeoScope (app.js) manda la cuenta de la página', () => {
  entrar('aaaa-1111');
  global.LeoScope = { uid: () => 'cccc-3333' };
  assert.strictEqual(M.clave(), 'riso_memoria_v1@@u:cccc-3333');
  global.LeoScope = { uid: () => null };   // página de invitado
  assert.strictEqual(M.clave(), null);
  delete global.LeoScope;
});
t('solo guarda lo mínimo (nada del texto de la conversación)', () => {
  entrar('dddd-4444');
  M.anotarRecomendacion(REC_TEMA, perfil0, { ahora: AYER });
  const m = M.leer();
  assert.deepStrictEqual(Object.keys(m).sort(), ['rec', 't', 'v']);
  assert.deepStrictEqual(Object.keys(m.rec).sort(), ['base', 'boton', 'corto', 'kind', 't', 'tema', 'ultima']);
  assert.strictEqual(m.rec.base, 6);
});
t('no anota recomendaciones que no se pueden comprobar (visitante, sin perfil, día terminado)', () => {
  entrar('eeee-5555');
  ['visitante', 'sinperfil', 'done'].forEach(k => assert.strictEqual(M.anotarRecomendacion({ kind: k, corto: 'x', boton: { label: 'x', href: 'x' } }, perfil0), false));
  assert.strictEqual(M.leer(), null);
});
t('sin datos: saludo normal (null)', () => {
  entrar('ffff-6666');
  assert.strictEqual(M.saludo(perfil0, { hoy: HOY }), null);
});
t('lo practicó (el perfil lo demuestra): lo reconoce y sugiere lo de hoy; una sola vez al día', () => {
  entrar('gggg-7777');
  M.anotarRecomendacion(REC_TEMA, perfil0, { ahora: AYER });
  const despues = { last_practice_at: '2026-12-10T22:00:00Z', recent: [{ tema: 'pasado-simple', label: 'Pasado simple', answers: 11 }], courses: [] };
  const sig = { kind: 'next', corto: 'seguir con el curso «TO BE»', boton: { label: 'Continuar el curso', href: 'academia.html?curso=to-be&empezar=1' } };
  const s = M.saludo(despues, { hoy: HOY, siguiente: sig });
  assert(s && s.siguio === true, JSON.stringify(s));
  assert(/La última vez te recomendé reforzar «Pasado simple»\. Vi que lo hiciste/.test(s.texto) && /Para hoy te sugiero seguir con el curso «TO BE»/.test(s.texto));
  assert(/borrarlo/.test(s.privacidad) && s.borrar && s.boton.href === sig.boton.href);
  assert.strictEqual(M.saludo(despues, { hoy: HOY, siguiente: sig }), null, 'segunda vez el mismo día: nada');
  assert(M.saludo(despues, { hoy: '2026-12-12' }), 'otro día sí');
});
t('no lo practicó: lo ofrece de nuevo, sin culpa', () => {
  entrar('hhhh-8888');
  M.anotarRecomendacion(REC_TEMA, perfil0, { ahora: AYER });
  const s = M.saludo(perfil0, { hoy: HOY });
  assert(s && s.siguio === false && /lo retomamos hoy: sin apuro/.test(s.texto) && s.boton.href === REC_TEMA.boton.href, JSON.stringify(s));
  assert(!/(deberías|no lo hiciste|olvidaste)/i.test(s.texto));
});
t('practicó OTRA cosa (mismo número de respuestas del tema): no se afirma que lo practicó', () => {
  entrar('iiii-9999');
  M.anotarRecomendacion(REC_TEMA, perfil0, { ahora: AYER });
  const otra = { last_practice_at: '2026-12-10T22:00:00Z', recent: [{ tema: 'do-does', label: 'Do y does', answers: 4 }, { tema: 'pasado-simple', label: 'Pasado simple', answers: 6 }] };
  assert.strictEqual(M.saludo(otra, { hoy: HOY }).siguio, false);
});
t('cursos y práctica del día: se comprueban con las lecciones hechas y la última práctica', () => {
  entrar('jjjj-0000');
  M.anotarRecomendacion({ kind: 'next', corto: 'seguir con el curso «TO BE»', boton: { label: 'Continuar el curso', href: 'academia.html?curso=to-be&empezar=1' } }, perfil0, { ahora: AYER });
  assert.strictEqual(M.siguio(M.leer().rec, { courses: [{ course: 'to-be', lessons_done: 4 }] }), true);
  assert.strictEqual(M.siguio(M.leer().rec, { courses: [{ course: 'to-be', lessons_done: 3 }] }), false);
  M.anotarRecomendacion({ kind: 'practice', corto: 'tu práctica de hoy', boton: { label: 'Empezar mi práctica de hoy', href: 'plan-estudio.html?empezar=1' } }, perfil0, { ahora: AYER });
  assert.strictEqual(M.leer().rec.corto, 'tu práctica del día', '«de hoy» no queda viejo al día siguiente');
  assert.strictEqual(M.siguio(M.leer().rec, { last_practice_at: '2026-12-10T22:00:00Z' }), true);
  assert.strictEqual(M.siguio(M.leer().rec, { last_practice_at: '2026-12-09T22:00:00Z' }), false);
  assert.strictEqual(M.siguio(M.leer().rec, null), null, 'sin perfil no se sabe');
});
t('sin perfil del servidor: no afirma nada; si solo hay tema, recuerda de qué se habló', () => {
  entrar('kkkk-1212');
  M.anotarRecomendacion(REC_TEMA, perfil0, { ahora: AYER });
  M.anotarTema({ id: 'pasado-simple', l: 'Pasado simple' }, { ahora: AYER });
  const s = M.saludo(null, { hoy: HOY });
  assert(s && s.siguio === null && /hablamos de «Pasado simple»/.test(s.texto) && !/Vi que/.test(s.texto), JSON.stringify(s));
});
t('el mismo día de la última charla no hay saludo de seguimiento', () => {
  entrar('llll-1313');
  M.anotarTema({ id: 'do-does', l: 'Do y does' }, { ahora: Date.parse('2026-12-11T09:00:00') });
  assert.strictEqual(M.saludo(perfil0, { hoy: HOY }), null);
});
t('borrar: la memoria de ESA cuenta desaparece; la de otra cuenta no se toca', () => {
  entrar('mmmm-1414'); M.anotarTema({ id: 'a-an', l: 'A y an' }, { ahora: AYER });
  entrar('nnnn-1515'); M.anotarTema({ id: 'to-be', l: 'To be' }, { ahora: AYER });
  assert(M.borrar()); assert.strictEqual(M.leer(), null); assert.strictEqual(M.saludo(perfil0, { hoy: HOY }), null);
  entrar('mmmm-1414'); assert.strictEqual(M.leer().tema.id, 'a-an');
});
t('pedidos de borrar escritos como la gente', () => {
  ['olvida lo que hablamos', 'borra tu memoria', 'Olvídate de todo lo que te dije', 'no recuerdes nada', 'eliminar lo que recuerdas'].forEach(q => assert(M.pideBorrar(q), q));
  ['como se dice olvidar', 'borrar mi cuenta', 'que practico hoy'].forEach(q => assert(!M.pideBorrar(q), q));
});
console.log('\n' + ok + ' ok, ' + fail + ' fallos');
process.exit(fail ? 1 : 0);
