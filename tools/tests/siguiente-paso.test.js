#!/usr/bin/env node
/* «Continuar mi aprendizaje» (siguiente-paso.js): una acción principal por alumno, en orden y con evidencia suficiente.
   Casos: nuevo, lección a medias, curso casi terminado, solo evaluación, dificultades (nunca por 1 o 2 respuestas), inactivo,
   va bien (siguiente lección o curso), y permisos gratis vs miembro (cursos de miembros, límite diario).
   Corre con:  node tools/tests/siguiente-paso.test.js   (3 dic 2026) */
const path = require('path'), assert = require('assert');
const SP = require(path.join(__dirname, '..', '..', 'siguiente-paso.js'));
const IA = require(path.join(__dirname, '..', '..', 'inicio-alumno.js'));
let p = 0, f = 0;
function test(n, fn){ try{ fn(); p++; console.log('  ok   ' + n); }catch(e){ f++; console.log('  FAIL ' + n + '\n       ' + e.message); } }
const TODAY = '2026-12-03';
const c = (id, done, o) => Object.assign({ id, title: id.toUpperCase(), total: 5, done, started: done > 0, finished: done >= 5, inLesson: false, lastDay: done ? '2026-12-02' : '' }, o || {});
const base = (o) => Object.assign({ member: true, courses: [c('to-be', 0), c('pronombres', 0), c('pasado-simple', 0)], badges: [], hasPractice: true, awayDays: 0, today: TODAY, levelLabel: 'Fácil A1–A2', freeLeft: 6 }, o || {});
const diff = (o) => Object.assign({ tema: 'pasado-irregulares', label: 'Pasado simple (verbos irregulares)', fails: 3, answers: 5, free_practice: true }, o || {});
console.log('Continuar mi aprendizaje (siguiente-paso.js)');

test('Alumno nuevo (miembro): su primera práctica corta en su nivel, con el porqué y sin curso', () => {
  const s = SP.decide(base({ hasPractice: false }));
  assert.strictEqual(s.kind, 'first'); assert.strictEqual(s.href, 'plan-estudio.html?empezar=1&duracion=rapida');
  assert(/Fácil A1–A2/.test(s.why) && /cambiar el nivel/.test(s.why)); assert.strictEqual(s.course, undefined);
});
test('Alumno nuevo (gratis): práctica gratis directa; sin ejercicios hoy, la primera lección gratis (no gasta ejercicios)', () => {
  let s = SP.decide(base({ member: false, hasPractice: false }));
  assert.strictEqual(s.kind, 'first'); assert.strictEqual(s.href, 'practica.html?empezar=1');
  s = SP.decide(base({ member: false, hasPractice: false, freeLeft: 0 }));
  assert.strictEqual(s.kind, 'first'); assert.strictEqual(s.course.id, 'to-be'); assert.strictEqual(s.href, 'academia.html#/curso/to-be/leccion/1');
});
test('El perfil del servidor con práctica (otro dispositivo) ya no lo trata como nuevo', () => {
  const s = SP.decide(base({ hasPractice: false, profile: { last_practice_at: '2026-12-02T10:00:00Z', days_since_practice: 1, difficulties: [] } }));
  assert.notStrictEqual(s.kind, 'first');
});
test('Errores de la Academia (15 dic 2026): miembro sin dificultad clara en la práctica refuerza el tema de sus lecciones (3+ errores)', () => {
  const ac = [{ tema: 'pasado-regulares', label: 'Pasado simple (verbos regulares)', course: 'pasado-simple', errores: 22 }];
  let s = SP.decide(base({ courses: [c('to-be', 2)], profile: { days_since_practice: 0, difficulties: [], academia_dificultades: ac }, familyOf: () => 'pasado' }));
  assert.strictEqual(s.kind, 'reinforce'); assert.strictEqual(s.origen, 'academia'); assert(/22 respuestas sin corregir/.test(s.why));
  assert.strictEqual(s.href, 'plan-estudio.html?foco=pasado&empezar=1&duracion=normal');
  s = SP.decide(base({ courses: [c('to-be', 2)], profile: { days_since_practice: 0, difficulties: [diff()], academia_dificultades: ac }, familyOf: () => 'pasado' }));
  assert.strictEqual(s.origen, undefined, 'la dificultad de la práctica manda: nunca dos recomendaciones distintas');
  s = SP.decide(base({ courses: [c('to-be', 2)], profile: { days_since_practice: 0, difficulties: [], academia_dificultades: [Object.assign({}, ac[0], { errores: 2 })] } }));
  assert.notStrictEqual(s.kind, 'reinforce', 'con 2 errores no se afirma');
  s = SP.decide(base({ member: false, courses: [c('to-be', 2)], profile: { days_since_practice: 0, difficulties: [], academia_dificultades: ac } }));
  assert.notStrictEqual(s.origen, 'academia', 'cuenta gratis: no (el Plan de estudio es de miembros)');
});
test('Lección a medias: continuar donde se quedó (gana a todo lo demás menos a «nuevo»)', () => {
  const s = SP.decide(base({ courses: [c('to-be', 4), c('pronombres', 1, { inLesson: true, lastDay: '2026-12-01' })], badges: [], profile: { days_since_practice: 9, difficulties: [diff()] } }));
  assert.strictEqual(s.kind, 'lesson'); assert.strictEqual(s.course.id, 'pronombres'); assert.strictEqual(s.n, 2);
  assert.strictEqual(s.href, 'academia.html#/curso/pronombres/leccion/2'); assert.strictEqual(s.cta, 'Continuar lección');
  assert(/lección 2 a medias/.test(s.why));
});
test('Curso casi terminado (faltan 1 o 2 lecciones): terminarlo y ganar la insignia; con 3 pendientes no', () => {
  let s = SP.decide(base({ courses: [c('to-be', 4), c('pronombres', 3)] }));
  assert.strictEqual(s.kind, 'finish'); assert.strictEqual(s.course.id, 'to-be'); assert.strictEqual(s.left, 1); assert(/falta 1 lección/.test(s.why) && /insignia/.test(s.why));
  s = SP.decide(base({ courses: [c('to-be', 3)] }));
  assert.strictEqual(s.kind, 'finish'); assert(/faltan 2 lecciones/.test(s.why));
  s = SP.decide(base({ courses: [c('to-be', 2)] }));
  assert.strictEqual(s.kind, 'next'); assert.strictEqual(s.n, 3);
});
test('Solo falta la evaluación: evaluación (solo si las insignias se pudieron leer y no la tiene)', () => {
  let s = SP.decide(base({ courses: [c('to-be', 5), c('pronombres', 4)], badges: [] }));
  assert.strictEqual(s.kind, 'eval'); assert.strictEqual(s.href, 'academia.html#/curso/to-be/evaluacion');
  s = SP.decide(base({ courses: [c('to-be', 5), c('pronombres', 4)], badges: ['to-be'] }));
  assert.strictEqual(s.kind, 'finish'); assert.strictEqual(s.course.id, 'pronombres');
  s = SP.decide(base({ courses: [c('to-be', 5), c('pronombres', 0)], badges: null }));
  assert.notStrictEqual(s.kind, 'eval', 'sin saber las insignias no se manda a una evaluación que quizá ya aprobó');
});
test('Dificultad recurrente (reglas del perfil + 3 respuestas o más): sesión que mezcla el tema con su nivel', () => {
  const s = SP.decide(base({ courses: [c('to-be', 1)], profile: { days_since_practice: 0, difficulties: [diff()] }, familyOf: t => t === 'pasado-irregulares' ? 'pasado' : null }));
  assert.strictEqual(s.kind, 'reinforce'); assert.strictEqual(s.href, 'plan-estudio.html?foco=pasado&empezar=1&duracion=normal');
  assert(/fallaste 3 de tus últimas 5/.test(s.why) && /mezcla/.test(s.why));
  const sinFam = SP.decide(base({ profile: { days_since_practice: 0, difficulties: [diff()] } }));
  assert.strictEqual(sinFam.href, 'plan-estudio.html?empezar=1&duracion=normal');
});
test('Nunca por 1 o 2 ejercicios: 2 respuestas falladas o 1 fallo no cuentan como dificultad', () => {
  let s = SP.decide(base({ profile: { days_since_practice: 0, difficulties: [diff({ fails: 2, answers: 2 })] } }));
  assert.notStrictEqual(s.kind, 'reinforce');
  s = SP.decide(base({ profile: { days_since_practice: 0, difficulties: [diff({ fails: 1, answers: 3 })] } }));
  assert.notStrictEqual(s.kind, 'reinforce');
  s = SP.decide(base({ profile: null }));
  assert.notStrictEqual(s.kind, 'reinforce', 'sin perfil del servidor no se afirma ninguna dificultad');
});
test('Gratis con dificultad: solo si el tema tiene práctica gratis en su nivel y le quedan ejercicios hoy', () => {
  let s = SP.decide(base({ member: false, profile: { days_since_practice: 0, difficulties: [diff()] } }));
  assert.strictEqual(s.kind, 'reinforce'); assert.strictEqual(s.href, 'practica.html?empezar=1');
  s = SP.decide(base({ member: false, profile: { days_since_practice: 0, difficulties: [diff({ free_practice: false })] } }));
  assert.notStrictEqual(s.kind, 'reinforce');
  s = SP.decide(base({ member: false, freeLeft: 0, profile: { days_since_practice: 0, difficulties: [diff()] } }));
  assert.notStrictEqual(s.kind, 'reinforce'); assert(!/^practica\.html/.test(s.href || ''), 'sin ejercicios hoy nunca recomienda practicar');
});
test('Sin actividad en 3 días o más: sesión corta para retomar (perfil del servidor o sesiones locales)', () => {
  let s = SP.decide(base({ courses: [c('to-be', 1, { lastDay: '2026-11-20' })], awayDays: 5 }));
  assert.strictEqual(s.kind, 'retomar'); assert.strictEqual(s.href, 'plan-estudio.html?empezar=1&duracion=rapida'); assert(/5 días/.test(s.why));
  s = SP.decide(base({ courses: [c('to-be', 1, { lastDay: '2026-11-20' })], awayDays: 0, profile: { days_since_practice: 4, difficulties: [] } }));
  assert.strictEqual(s.kind, 'retomar');
  s = SP.decide(base({ courses: [c('to-be', 1, { lastDay: '2026-12-02' })], awayDays: 6 }));
  assert.strictEqual(s.kind, 'next', 'ayer avanzó en la Academia: no está inactivo');
  s = SP.decide(base({ courses: [c('to-be', 1, { lastDay: '2026-12-01' })], awayDays: 2 }));
  assert.strictEqual(s.kind, 'next', '2 días todavía no cuentan');
});
test('Va bien: contenido nuevo (siguiente lección del curso empezado; si no, el siguiente curso de la ruta)', () => {
  let s = SP.decide(base({ courses: [c('to-be', 2), c('pronombres', 0)] }));
  assert.strictEqual(s.kind, 'next'); assert.strictEqual(s.href, 'academia.html#/curso/to-be/leccion/3');
  s = SP.decide(base({ courses: [c('to-be', 5), c('pronombres', 0)], badges: ['to-be'] }));
  assert.strictEqual(s.kind, 'next'); assert.strictEqual(s.course.id, 'pronombres'); assert.strictEqual(s.n, 1); assert(/después de «TO-BE»/.test(s.why));
  s = SP.decide(base({ courses: [c('to-be', 5)], badges: ['to-be'] }));
  assert.strictEqual(s.kind, 'practice'); assert.strictEqual(s.href, 'plan-estudio.html?empezar=1');
});
test('Permisos: una cuenta gratis nunca recibe un curso de miembros (aunque lo tenga empezado de cuando era miembro)', () => {
  let s = SP.decide(base({ member: false, courses: [c('to-be', 5), c('pronombres', 1, { inLesson: true }), c('pasado-simple', 0)], badges: ['to-be'] }));
  assert.strictEqual(s.kind, 'next'); assert.strictEqual(s.course.id, 'pasado-simple');
  s = SP.decide(base({ member: false, courses: [c('pronombres', 4)], badges: [] }));
  assert(!s.course || s.course.id !== 'pronombres');
  s = SP.decide(base({ member: false, freeLeft: 0, courses: [c('to-be', 5), c('pasado-simple', 5)], badges: ['to-be', 'pasado-simple'] }));
  assert.strictEqual(s.kind, 'done'); assert.strictEqual(s.href, null);
});
test('Gratis sin ejercicios hoy y con un curso gratis: el curso (no gasta ejercicios), nunca la práctica', () => {
  const s = SP.decide(base({ member: false, freeLeft: 0, courses: [c('to-be', 1)], awayDays: 5 }));
  assert.strictEqual(s.kind, 'next'); assert.strictEqual(s.course.id, 'to-be');
});
test('Cada paso trae botón, destino y una línea corta con el porqué, sin guiones largos', () => {
  const casos = [base({ hasPractice: false }), base({ courses: [c('to-be', 1, { inLesson: true })] }), base({ courses: [c('to-be', 4)] }), base({ courses: [c('to-be', 5)] }),
    base({ profile: { days_since_practice: 0, difficulties: [diff()] } }), base({ awayDays: 7 }), base({ courses: [c('to-be', 2)] })];
  casos.forEach(x => { const s = SP.decide(x); assert(s.href && s.cta && s.why && s.why.length < 160, JSON.stringify(s)); assert(!/—/.test(s.why + s.cta + s.eyebrow + (s.title || '')), 'sin guion largo'); });
});
test('inicio-alumno: «lección a medias» sale del avance guardado (resume con progreso de una lección sin terminar)', () => {
  const CUR = { enabled: true, courses: { 'to-be': { title: 'TO BE', open: true, lessons: 5 } } };
  const mk = o => ({ getItem: k => (k in o ? JSON.stringify(o[k]) : null) });
  let l = IA.list(CUR, mk({ leo_academia_piloto_v1: { lessons: { l1: { done: true } }, resume: { l2: { idx: 3 } }, days: ['2026-12-01'] } }))[0];
  assert.strictEqual(l.inLesson, true); assert.strictEqual(l.done, 1);
  l = IA.list(CUR, mk({ leo_academia_piloto_v1: { lessons: { l1: { done: true } }, resume: { l1: { idx: 3 } }, days: [] } }))[0];
  assert.strictEqual(l.inLesson, false, 'una lección ya terminada no está a medias');
  l = IA.list(CUR, mk({ leo_academia_piloto_v1: { lessons: {}, resume: { l1: { idx: 0 } }, days: [] } }))[0];
  assert.strictEqual(l.inLesson, false, 'abrirla sin avanzar no cuenta');
});

console.log('\n' + p + ' ok, ' + f + ' fallan'); process.exit(f ? 1 : 0);
