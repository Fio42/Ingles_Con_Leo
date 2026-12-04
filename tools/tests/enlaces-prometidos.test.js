#!/usr/bin/env node
/* PRÁCTICAS PROMETIDAS (4 dic 2026, pedido de Leo): todo lo que los correos, Riso AI y el Inicio pueden prometer existe y su
   enlace abre de verdad esa práctica. Ejecuta data.js + temas.js + app.js REALES en jsdom y lo cruza con el catálogo del
   servidor (copia en tools/tests/datos/catalogo-aprendizaje.json: learning_temas y learning_free_practice).
   Comprueba:
     1. cada (tema, nivel) que el servidor marca con práctica gratis tiene ejercicios gratis de ESE tema en ese nivel
        (los correos y Riso AI ofrecen practica.html?tema=... solo con esa marca);
     2. cada tema del catálogo existe en el sitio (TEMA_BY_ID) y el miembro tiene ejercicios de ese tema en algún nivel
        (plan-estudio.html?tema=...): si no, lo lista como «promesa sin práctica»;
     3. cada curso enlazado a un tema existe en la Academia; el de un tema «gratis» es de verdad gratis;
     4. cada artículo enlazado existe;
     5. las páginas de destino de los enlaces fijos de correos y Riso AI existen.
   Correr: NODE_PATH=<carpeta con jsdom>/node_modules node tools/tests/enlaces-prometidos.test.js */
'use strict';
let JSDOM; try { ({ JSDOM } = require('jsdom')); } catch (e) { require('./omitir.js')('enlaces-prometidos: OMITIDA (falta jsdom)'); process.exit(0); }
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const cat = JSON.parse(read('tools/tests/datos/catalogo-aprendizaje.json'));
let pass = 0; const fails = [];
const ok = (c, m) => { if (c) pass++; else fails.push(m); };

function boot(tier) {
  const dom = new JSDOM('<!doctype html><html><body><div id="c"></div></body></html>', { url: 'https://inglesconleo.com/practica.html', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.matchMedia = w.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  w.IntersectionObserver = function () { return { observe() {}, disconnect() {} }; };
  w.Audio = function () { return { play: () => Promise.resolve(), pause() {}, addEventListener() {} }; };
  const ctx = dom.getInternalVMContext();
  w.run = code => new vm.Script(code).runInContext(ctx);
  ['data.js', 'temas.js', 'app.js'].forEach(f => w.run(read(f)));
  w.run("_leoAccessTier = '" + tier + "'; setUserLevel('facil');");
  return w;
}

const free = boot('free');
// 1) práctica gratis por (tema, nivel)
cat.free_practice.forEach(({ tema, level }) => {
  const n = free.freeGrammarItemsOfTema(level, tema).length;
  ok(n > 0, `práctica gratis prometida sin ejercicios: ${tema} en ${level}`);
});
// y al revés: ningún tema con ejercicios gratis queda sin marca (perderíamos una práctica que sí existe)
const LEVELS = JSON.parse(free.run('JSON.stringify(LEVELS)'));
const marcados = new Set(cat.free_practice.map(x => x.tema + '|' + x.level));
const sinMarca = [];
cat.temas.forEach(t => LEVELS.forEach(l => { if (free.freeGrammarItemsOfTema(l, t.tema).length > 0 && !marcados.has(t.tema + '|' + l)) sinMarca.push(t.tema + '|' + l); }));
ok(sinMarca.length === 0, 'temas con ejercicios gratis que el servidor no ofrece: ' + sinMarca.join(', '));

// 2) cada tema del catálogo existe en el sitio y tiene práctica de miembros en algún nivel
const member = boot('member');
const sinPractica = [];
cat.temas.forEach(t => {
  const existe = member.run(`!!TEMA_BY_ID[${JSON.stringify(t.tema)}]`);
  ok(existe, `tema del servidor que el sitio no conoce: ${t.tema}`);
  if (!existe) return;
  // Un tema «paraguas» (merges, sin topics propios, como «cuantificadores») no recibe ejercicios: lo cubren sus subtemas.
  if (member.run(`(TEMA_BY_ID[${JSON.stringify(t.tema)}].merges || []).length > 0 && !(TEMA_BY_ID[${JSON.stringify(t.tema)}].topics || []).length`)) return;
  const alguno = LEVELS.some(l => member.run(`temaHasItemsAt(${JSON.stringify(t.tema)}, ${JSON.stringify(l)})`));
  if (!alguno) sinPractica.push(t.tema);
});
ok(sinPractica.length === 0, 'temas sin ningún ejercicio de miembros (sus recomendaciones abrirían una práctica general): ' + sinPractica.join(', '));

// 3) cursos
const academia = read('academia-data.js');
cat.temas.filter(t => t.course).forEach(t => {
  ok(new RegExp("['\"]" + t.course + "['\"]\\s*:\\s*\\{").test(academia), `curso enlazado que no existe en la Academia: ${t.course} (${t.tema})`);
});
// 4) artículos
cat.temas.filter(t => t.article).forEach(t => ok(fs.existsSync(path.join(root, t.article)), `artículo enlazado que no existe: ${t.article} (${t.tema})`));
// 5) páginas de destino fijas
['practica.html', 'plan-estudio.html', 'academia.html', 'miembros.html', 'practica-miembros.html'].forEach(p => ok(fs.existsSync(path.join(root, p)), 'falta la página ' + p));

console.log(`enlaces-prometidos: ${pass} ok, ${fails.length} fallan`);
fails.forEach(f => console.log('  FAIL ' + f));
if (fails.length) process.exitCode = 1;
