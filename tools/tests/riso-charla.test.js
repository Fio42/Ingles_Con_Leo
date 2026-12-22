#!/usr/bin/env node
/* Riso AI · conversación (riso/riso-charla.js), sin navegador: node tools/tests/riso-charla.test.js
   Comprueba lo que no puede salir mal: que cada ejercicio generado tenga una sola respuesta correcta y la acepte, que las transformaciones
   nuevas (pasiva, plural) sean inglés correcto según el corrector, que las ayudas de memoria no se inventen contexto y que la charla no
   se meta en preguntas que son del motor de siempre. */
const path = require('path'), assert = require('assert'), raiz = path.join(__dirname, '..', '..', 'riso'); let n = 0; const si = (x, m) => { n++; assert.ok(x, m); };
global.window = global; ['tutor/conocimiento', 'tutor/diccionario', 'tutor/errores', 'tutor/ejemplos', 'tutor/clases', 'tutor/reglas', 'riso-mapa', 'tutor/riso-tutor', 'riso-saber', 'riso-tiempos', 'riso-traductor', 'riso-gramatica', 'tutor/conceptos', 'tutor/usos', 'riso-comprende', 'riso-charla', 'riso-guia'].forEach(f => require(path.join(raiz, f + '.js')));
const C = global.RisoCharla, X = C._int, G = global.RisoGramatica._int, low = s => s.toLowerCase(), di = (q, m, est) => C.antes(q, m || C.nueva(), est || null);
// 1. Ejercicios: el hueco completa la oración, el corrector no ve errores, la respuesta buena se acepta y la otra opción no.
let ejs = 0; const pide = [];
for (const t of ['ps', 'pc', 'past', 'pastc', 'pp', 'ppast', 'ppc', 'ppastc', 'will', 'goingto', 'futc', 'futp', 'futpc']) for (const forma of ['', 'neg', 'preg']) pide.push({ t, forma }); Object.keys(X.PARES).forEach(par => pide.push({ par }));
pide.forEach(que => { let vistos = 0; for (let i = 0; i < 90; i++) { const m = C.nueva(); m.semilla = i; const it = X.crear(m, que); if (!it) continue; vistos++; ejs++;
  const h = /«(.*?)»/.exec(it.q)[1]; si((h.match(/___/g) || []).length === 1, it.q); si(low(h.replace('___', it.ok[0])) === low(it.frase), it.q + ' / ' + it.ok[0]); si(!G.corregirFrase(it.frase), 'con error: ' + it.frase); si(it.por && !/undefined|null/.test(it.q + it.por), it.q + it.por);
  m.practica = it; let r = di(it.ok[0], m); si(r && /^¡/.test(r.r.texto), 'no acepta ' + it.ok[0] + ' en ' + it.q);
  if (it.ops) { const otra = it.ops.filter(o => o !== low(it.ok[0]))[0], m2 = C.nueva(); m2.practica = it; r = di(otra, m2); si(r && /^Casi/.test(r.r.texto), 'aceptó ' + otra + ' en ' + it.q); } } si(vistos > 40, 'pocos ejercicios: ' + JSON.stringify(que)); });
// 2. Pasiva y plural.
[['My mother made this cake.', 'This cake was made by my mother.'], ['They will build a new school.', 'A new school will be built.'], ['She has written two letters.', 'Two letters have been written by her.'], ['He is washing the car.', 'The car is being washed by him.'], ['They can fix the phone.', 'The phone can be fixed.'], ["They don't sell books.", 'Books are not sold.']].forEach(x => { const r = X.pasiva(x[0]); si(r && r.r.correcta === x[1], x[0] + ' -> ' + (r && r.r.correcta || (r && r.r.texto))); });
['He sleeps.', 'I am tired.', 'They arrived.', 'She has a car.'].forEach(f => { const r = X.pasiva(f); si(!r || !r.r.correcta, 'no tiene pasiva: ' + f); });
[['This book is good.', 'These books are good.'], ['She is a teacher.', 'They are teachers.'], ['The child plays.', 'The children play.'], ['I am tired.', 'We are tired.']].forEach(x => { const r = X.aPlural(x[0]); si(r && r.r.correcta === x[1], x[0] + ' -> ' + (r && r.r.correcta)); });
// 3. Análisis.
let p = X.partes('She has never been there.'); si(p.aux.join() === 'has' && p.verbo === 'been' && p.x.t === 'pp', JSON.stringify(p)); p = X.partes('The letter was written by her.'); si(p.pasiva && p.base === 'write', JSON.stringify(p));
[['slowly', 'adverbio'], ['beautiful', 'adjetivo'], ['because', 'conjunción'], ['friendly', 'adjetivo'], ['under', 'preposición'], ['went', 'pasado de go']].forEach(x => si(X.tipoPalabra(x[0]).r.texto.indexOf(x[1]) > 0, x.join(' ') + ' ' + X.tipoPalabra(x[0]).r.texto));
// 4. Ejemplos por oficio: inglés correcto.
X.OFICIOS.forEach(o => ['ps', 'past', 'pc', 'pp', 'goingto'].forEach(t => ['', 'neg', 'preg'].forEach(f => { for (let k = 0; k < 3; k++) X.conTrabajo(o, t, f, k).forEach(e => si(!G.corregirFrase(e[0]) && !/undefined|  /.test(e.join()), e.join(' / '))); })));
// 5. Sin contexto no lo inventa.
si(!di('volvamos al tema anterior'), 'sin tema anterior'); si(!di('dime mas'), 'sin nada que ampliar'); si(/Todavía no te he mostrado/.test(di('traduceme el segundo ejemplo').r.texto), 'sin ejemplos');
// 6. Lo que es del motor de siempre, pasa de largo.
['quiero mas ejercicios de there is there are', 'cuantos ejercicios gratis hay al dia', 'quiero practicar listening', 'diferencia entre say y tell', 'como se dice pregunta', 'he estado aqui', 'cuando uso do y cuando does', 'como cancelo la membresia', 'que significa analizar', 'practicar vocabulario', 'ejercicios de listening', 'como hago una pregunta en pasado'].forEach(q => si(!di(q), 'no debía entrar: ' + q));
// 7. Un error doble se corrige completo, y una oración correcta no se toca.
["They doesn't works here", 'Do she works here?', "He don't likes it"].forEach(q => si(/^esta bien/.test((di(q) || {}).rehacer || ''), q)); ['She works here', 'I have already eaten', 'Do you like it?'].forEach(q => si(!di(q), q));
// 8. Dos dudas en un mensaje; una comparación sigue siendo una sola.
si(di('que significa however y como se usa').dos.length === 2); si(!di('cuando uso in y cuando on')); si(!di('diferencia entre make y do y como se usan'));
console.log('riso-charla: ' + n + ' ok (' + ejs + ' ejercicios generados)');
