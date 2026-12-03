#!/usr/bin/env node
/* Destinos del botón «Continuar mi aprendizaje» en el Plan de estudio (3 dic 2026):
     ?duracion=rapida  primera práctica / retomar: sesión de 5, sin cambiar la duración guardada del alumno
     ?foco=<familia>&duracion=normal  refuerzo: el tema difícil MEZCLADO con otras habilidades de su nivel (no una sesión de un solo tema)
   Correr:  NODE_PATH=<carpeta con jsdom>/node_modules node tools/tests/plan-paso-inicio.test.js */
'use strict';
let JSDOM; try{ ({ JSDOM } = require('jsdom')); }catch(e){ require('./omitir.js')('plan-paso-inicio: OMITIDA (falta jsdom)'); process.exit(0); }
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const dom = new JSDOM('<!doctype html><html><body><div id="c"></div></body></html>', { url: 'https://inglesconleo.com/plan-estudio.html', runScripts: 'outside-only', pretendToBeVisual: true });
const w = dom.window;
w.HTMLElement.prototype.scrollIntoView = function(){};
w.matchMedia = w.matchMedia || (() => ({ matches: false, addEventListener(){}, removeEventListener(){} }));
w.IntersectionObserver = function(){ return { observe(){}, disconnect(){} }; };
w.Audio = function(){ return { play: () => Promise.resolve(), pause(){}, addEventListener(){} }; };
const ctx = dom.getInternalVMContext();
const run = code => new vm.Script(code).runInContext(ctx);
['data.js', 'temas.js', 'app.js'].forEach(f => run(read(f)));
run("_leoAccessTier = 'member'; _startRouteSynced = true; setUserLevel('facil');");
let p = 0, f = 0;
function test(n, fn){ try{ fn(); p++; console.log('  ok   ' + n); }catch(e){ f++; console.log('  FAIL ' + n + '\n       ' + e.message); } }
console.log('Plan de estudio: destinos de «Continuar mi aprendizaje»');
const html = read('plan-estudio.html');
test('plan-estudio.html pasa ?duracion= a renderPlanIntro (y limpia la dirección como siempre)', () => {
  assert(/length: params\.get\('duracion'\) \|\| undefined/.test(html));
});
test('?duracion=rapida: sesión de 5 ejercicios; la duración guardada del alumno no cambia', () => {
  run("setPlanLength('completa'); clearInflightSession('plan','facil');");
  run("renderPlanIntro(document.getElementById('c'), { autoStart: true, length: 'rapida' })");
  const s = JSON.parse(run("JSON.stringify(loadInflightSession('plan','facil'))"));
  assert.strictEqual(s.pool.length, 5, 'ejercicios: ' + s.pool.length);
  assert.strictEqual(run('getPlanLength()'), 'completa');
});
test('Una duración inventada en la dirección se ignora (vale la del alumno)', () => {
  run("setPlanLength('normal'); clearInflightSession('plan','facil');");
  run("renderPlanIntro(document.getElementById('c'), { autoStart: true, length: 'eterna' })");
  assert.strictEqual(JSON.parse(run("JSON.stringify(loadInflightSession('plan','facil'))")).pool.length, 9);
});
test('Refuerzo (?foco=pasado&duracion=normal): mezcla la familia difícil con otros ejercicios de su nivel', () => {
  run("clearInflightSession('plan','facil');");
  const sel = JSON.parse(run("JSON.stringify(computePlanSelection('facil', PLAN_LENGTHS.normal.items, { focusFamily: 'pasado' }))"));
  assert(sel.focus && sel.focus.familyId === 'pasado' && !sel.focus.temaOnly, 'hay foco en la familia y no es sesión de un solo tema');
  const otras = Object.keys(sel.bySkill).filter(k => sel.bySkill[k] > 0 && k !== 'gramatica').length;
  assert(sel.focus.count >= 2 && sel.focus.count < 9 && otras >= 1, JSON.stringify(sel));
});
test('Primer día (meta gratis cumplida): «Mañana te espera» + UN botón «Continuar mi aprendizaje» a la siguiente lección del curso gratis', () => {
  run("window.ACADEMIA_LIVE = true; localStorage.removeItem('leo_curso_gratis_ultimo');");
  let h = run("dailyGoalDoneHtml({ results: [{ isCorrect: true }] })");
  assert(/Mañana te espera/.test(h), 'dice qué le espera mañana');
  assert((h.match(/data-continuar-aprendizaje/g) || []).length === 1, 'un solo botón');
  assert(/href="academia\.html\?curso=to-be&amp;empezar=1" class="btn btn-primary btn-sm" data-continuar-aprendizaje[^>]*>Continuar mi aprendizaje</.test(h), 'TO BE por defecto');
  assert(/Curso Pasado simple/.test(h), 'el otro curso gratis sigue a un toque');
  // Una marca del dispositivo (de otra cuenta en un equipo compartido) no decide: solo el avance de ESTA cuenta.
  run("localStorage.setItem('leo_curso_gratis_ultimo', JSON.stringify({ curso: 'pasado-simple', at: Date.now() }))");
  h = run("dailyGoalDoneHtml({ results: [] })");
  assert(/curso=to-be&amp;empezar=1" class="btn btn-primary btn-sm" data-continuar-aprendizaje/.test(h), 'la marca del dispositivo no se usa');
  run("LS_P.setItem('leo_academia_piloto_v1', JSON.stringify({ lessons: { a: { done: true } }, days: ['2026-11-20'] })); LS_P.setItem('leo_academia_v1_pasado-simple', JSON.stringify({ lessons: {}, resume: { x: { idx: 2 } }, days: ['2026-12-02'] }))");
  h = run("dailyGoalDoneHtml({ results: [] })");
  assert(/curso=pasado-simple&amp;empezar=1" class="btn btn-primary btn-sm" data-continuar-aprendizaje/.test(h), 'sigue el curso gratis que esta cuenta usó más recientemente');
  run("LS_P.setItem('leo_academia_piloto_v1', JSON.stringify({ lessons: { a: {done:true}, b: {done:true}, c: {done:true}, d: {done:true}, e: {done:true} }, days: ['2026-12-03'] })); LS_P.removeItem('leo_academia_v1_pasado-simple')");
  h = run("dailyGoalDoneHtml({ results: [] })");
  assert(/curso=pasado-simple&amp;empezar=1" class="btn btn-primary btn-sm" data-continuar-aprendizaje/.test(h), 'con TO BE completo, el siguiente es Pasado simple');
  run("LS_P.removeItem('leo_academia_piloto_v1')");
  assert(!/—/.test(h.replace(/<[^>]+>/g, '')), 'sin guion largo');
});
test('Resumen del Plan: «Continuar mi aprendizaje» vuelve al Inicio (donde el botón principal elige el siguiente paso)', () => {
  const h = run("renderPlanSessionSummary({ correct: 4, graded: 5, total: 5, topics: [] })");
  assert(/href="miembros\.html"[^>]*data-continuar-aprendizaje>Continuar mi aprendizaje</.test(h) && !/dashboard/.test(h));
});
test('Resumen del Plan: dice qué le espera mañana según lo que pasó hoy (sin prometer lo que el Plan no hace)', () => {
  let h = run("renderPlanSessionSummary({ correct: 3, graded: 5, total: 5, topics: [] })");
  assert(/Mañana te espera un repaso de lo que fallaste hoy/.test(h), 'con fallos: repaso');
  h = run("renderPlanSessionSummary({ correct: 5, graded: 5, total: 5, topics: [] })");
  assert(/Mañana te espera una sesión nueva de tu nivel/.test(h) && !/fallaste/.test(h), 'sin fallos: no inventa un repaso');
});
test('Sesión personalizada: mezcla lo que domina (con diagnóstico), el refuerzo y ejercicios nuevos; sin diagnóstico, igual que antes', () => {
  run("var __cd = computeDiagnosis; computeDiagnosis = function(){ return { ready: true, units: [], weak: null, mastered: [{ type: 'family', id: 'presente-simple', label: 'Presente simple', acc: 95 }] }; };");
  try{
    run("clearInflightSession('plan','facil');");
    let sel = JSON.parse(run("JSON.stringify(computePlanSelection('facil', PLAN_LENGTHS.normal.items, { focusFamily: 'pasado' }))"));
    assert(sel.strong && sel.strong.familyId === 'presente-simple' && sel.strong.count === 1, 'normal: 1 de lo que domina ' + JSON.stringify(sel.strong));
    assert(sel.focus && sel.focus.familyId === 'pasado', 'el refuerzo sigue');
    const pool = JSON.parse(run("JSON.stringify(buildPlanPool('facil', computePlanSelection('facil', 9, { focusFamily: 'pasado' })).map(e => ({ s: !!e.strongReview, f: !!e.focus, id: e.item.id })))"));
    assert.strictEqual(pool.length, 9, 'la duración no cambia');
    assert.strictEqual(pool.filter(e => e.s).length, 1, 'un ejercicio de lo que domina');
    assert(pool.filter(e => e.f).length >= 2 && pool.filter(e => !e.s && !e.f).length >= 3, 'refuerzo + ejercicios nuevos del banco');
    assert.strictEqual(new Set(pool.map(e => e.id)).size, 9, 'sin repetidos');
    sel = JSON.parse(run("JSON.stringify(computePlanSelection('facil', PLAN_LENGTHS.completa.items, {}))"));
    assert(sel.strong && sel.strong.count === 2, 'completa: 2');
    const g = JSON.parse(run("JSON.stringify(summarizePlanSelection(computePlanSelection('facil', 9, {})))"));
    assert(g.some(x => /^Lo que ya dominas: Presente simple$/.test(x.label)) && g.reduce((a, x) => a + x.count, 0) === 9, JSON.stringify(g));
    sel = JSON.parse(run("JSON.stringify(computePlanSelection('facil', 9, { focusFamily: 'presente-simple' }))"));
    assert(!sel.strong, 'si lo que domina es lo mismo que refuerza, no se mezcla');
  } finally { run("computeDiagnosis = __cd;"); }
  const sel = JSON.parse(run("JSON.stringify(computePlanSelection('facil', 9, {}))"));
  assert(!sel.strong, 'sin diagnóstico (sin historial) no se afirma nada que domine');
});
test('Enlaces de correo: el destino sobrevive al inicio de sesión (?volver=)', () => {
  const S = v => run('leoSafeVolver(' + JSON.stringify(v) + ')');
  assert.strictEqual(S('plan-estudio.html?empezar=1&duracion=rapida'), 'plan-estudio.html?empezar=1&duracion=rapida');
  assert.strictEqual(S('plan-estudio.html?tema=pasado-regulares&empezar=1'), 'plan-estudio.html?tema=pasado-regulares&empezar=1');
  assert.strictEqual(S('plan-estudio.html?empezar=1&duracion=eterna'), 'plan-estudio.html?empezar=1');
  assert.strictEqual(S('practica.html?empezar=1'), 'practica.html?empezar=1');
  assert.strictEqual(S('practica.html?empezar=2'), 'practica.html');
  assert.strictEqual(S('academia.html?curso=to-be&empezar=1'), 'academia.html?curso=to-be&empezar=1');
  run("history.replaceState(null, '', '/plan-estudio.html?empezar=1&duracion=rapida')");
  assert.strictEqual(run('leoVolverActual()'), 'plan-estudio.html?empezar=1&duracion=rapida', 'la puerta de Miembros lo manda completo a miembros.html?volver=');
});
console.log('\n' + p + ' ok, ' + f + ' fallan'); process.exit(f ? 1 : 0);
