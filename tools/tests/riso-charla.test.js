#!/usr/bin/env node
/* Riso AI · conversación (riso/riso-charla.js), sin navegador: node tools/tests/riso-charla.test.js
   Comprueba lo que no puede salir mal: que practicar lleve a los ejercicios que ya existen, que las transformaciones
   nuevas (pasiva, plural) sean inglés correcto según el corrector, que las ayudas de memoria no se inventen contexto y que la charla no
   se meta en preguntas que son del motor de siempre. */
const path = require('path'), assert = require('assert'), raiz = path.join(__dirname, '..', '..', 'riso'); let n = 0; const si = (x, m) => { n++; assert.ok(x, m); };
global.window = global; ['tutor/conocimiento', 'tutor/diccionario', 'tutor/errores', 'tutor/ejemplos', 'tutor/clases', 'tutor/reglas', 'riso-mapa', 'tutor/riso-tutor', 'riso-saber', 'riso-tiempos', 'riso-traductor', 'riso-gramatica', 'tutor/conceptos', 'tutor/usos', 'riso-comprende', 'riso-charla', 'riso-guia'].forEach(f => require(path.join(raiz, f + '.js')));
const C = global.RisoCharla, X = C._int, G = global.RisoGramatica._int, low = s => s.toLowerCase(), di = (q, m, est) => C.antes(q, m || C.nueva(), est || null);
// 1. Practicar: reconoce el tema y lo manda a los ejercicios que ya existen. Nunca inventa un ejercicio (decisión de Leo, 22 dic 2026).
const temas = new Set(global.RISO_CONOCIMIENTO.temas.map(t => t.id)), va = (q, t, m, est) => { const r = di(q, m, est); si(r && 'practicar' in r && r.practicar === t && (!t || temas.has(t)), q + ' -> ' + JSON.stringify(r && r.practicar)); };
[['ponme un ejercicio de was y were', 'was-were'], ['hazme un ejercicio de much y many', 'much-many'], ['dame un ejercicio de do y does', 'do-does'], ['un ejercicio de presente continuo', 'presente-continuo'], ['ponme un ejercicio de present perfect en negativo', 'present-perfect-vs-past'], ['hazme una pregunta para practicar el pasado', 'pasado-regulares'], ['hazme una pregunta para practicar', null]].forEach(x => va(x[0], x[1]));
const mp = C.nueva(); mp.pila = [{ q: 'diferencia entre say y tell', clave: 'x' }]; va('ponme un ejercicio de eso', 'say-vs-tell', mp); va('un ejercicio', 'presente-simple', C.nueva(), { concepto: 's-tercera' });
si(/en que me equivoco/.test(di('hazme un ejercicio de mis errores').rehacer)); si(!X.crear && !X.comprobar && !/___/.test(require('fs').readFileSync(path.join(raiz, 'riso-charla.js'), 'utf8')));
// 2. Pasiva y plural.
[['My mother made this cake.', 'This cake was made by my mother.'], ['They will build a new school.', 'A new school will be built.'], ['She has written two letters.', 'Two letters have been written by her.'], ['He is washing the car.', 'The car is being washed by him.'], ['They can fix the phone.', 'The phone can be fixed.'], ["They don't sell books.", 'Books are not sold.'], ['They laughed at him.', 'He was laughed at.'], ['My aunt looks after the baby.', 'The baby is looked after by my aunt.'], ['She runs the company.', 'The company is run by her.']].forEach(x => { const r = X.pasiva(x[0]); si(r && r.r.correcta === x[1], x[0] + ' -> ' + (r && r.r.correcta || (r && r.r.texto))); });
['He sleeps.', 'I am tired.', 'They arrived.', 'He ran home.', 'They sleep in the car.', 'She has a car.'].forEach(f => { const r = X.pasiva(f); si(!r || !r.r.correcta, 'no tiene pasiva: ' + f); });
[['This book is good.', 'These books are good.'], ['She is a teacher.', 'They are teachers.'], ['The child plays.', 'The children play.'], ['I am tired.', 'We are tired.']].forEach(x => { const r = X.aPlural(x[0]); si(r && r.r.correcta === x[1], x[0] + ' -> ' + (r && r.r.correcta)); });
// 3. Análisis.
let p = X.partes('She has never been there.'); si(p.aux.join() === 'has' && p.verbo === 'been' && p.x.t === 'pp', JSON.stringify(p)); p = X.partes('The letter was written by her.'); si(p.pasiva && p.base === 'write', JSON.stringify(p));
[['slowly', 'adverbio'], ['beautiful', 'adjetivo'], ['because', 'conjunción'], ['friendly', 'adjetivo'], ['under', 'preposición'], ['went', 'pasado de go']].forEach(x => si(X.tipoPalabra(x[0]).r.texto.indexOf(x[1]) > 0, x.join(' ') + ' ' + X.tipoPalabra(x[0]).r.texto));
// 4. Ejemplos por oficio: inglés correcto.
X.OFICIOS.forEach(o => ['ps', 'past', 'pc', 'pp', 'goingto'].forEach(t => ['', 'neg', 'preg'].forEach(f => { for (let k = 0; k < 3; k++) X.conTrabajo(o, t, f, k).forEach(e => si(!G.corregirFrase(e[0]) && !/undefined|  /.test(e.join()), e.join(' / '))); })));
// 5. Sin contexto no lo inventa.
si(!di('volvamos al tema anterior'), 'sin tema anterior'); si(!di('dime mas'), 'sin nada que ampliar'); si(/Todavía no te he mostrado/.test(di('traduceme el segundo ejemplo').r.texto), 'sin ejemplos');
// 5b. Las precisiones de Leo a las 12 fichas (22 dic 2026).
const ficha = (q, ...re) => { const r = global.RisoComprende.responder(q, {}), x = r && r.r && r.r.texto || ''; re.forEach(e => si(e.test(x), q + ' sin ' + e + ': ' + x.slice(0, 160))); };
ficha('que es un adverbio', /adjetivo/, /otro adverbio/, /oración completa/); ficha('diferencia entre adjetivo y adverbio', /verbos de enlace/); ficha('both o either', /both of/, /either of/, /formal/); ficha('cuando uso neither', /neither of/, /también se oye en plural/); ficha('cuando uso there was', /no se cuenta/); ficha('diferencia entre would y used to', /normalmente se prefiere/, /contexto/); ficha('adjetivos en ed y ing', /solo para ese grupo/); ficha('verbos transitivos e intransitivos', /dos usos/, /con preposición/);
si(!G.corregirFrase('When I was a child, I would have a dog.') && !G.corregirFrase('There were a table and two chairs.') && !G.corregirFrase('Neither of them are ready.'));
// 6. Lo que es del motor de siempre, pasa de largo.
['quiero mas ejercicios de there is there are', 'cuantos ejercicios gratis hay al dia', 'quiero practicar listening', 'diferencia entre say y tell', 'como se dice pregunta', 'he estado aqui', 'cuando uso do y cuando does', 'como cancelo la membresia', 'que significa analizar', 'practicar vocabulario', 'ejercicios de listening', 'como hago una pregunta en pasado'].forEach(q => si(!di(q), 'no debía entrar: ' + q));
// 7. Un error doble se corrige completo, y una oración correcta no se toca.
["They doesn't works here", 'Do she works here?', "He don't likes it"].forEach(q => si(/^esta bien/.test((di(q) || {}).rehacer || ''), q)); ['She works here', 'I have already eaten', 'Do you like it?'].forEach(q => si(!di(q), q));
// 8. Dos dudas en un mensaje; una comparación sigue siendo una sola.
si(di('que significa however y como se usa').dos.length === 2); si(!di('cuando uso in y cuando on')); si(!di('diferencia entre make y do y como se usan'));
console.log('riso-charla: ' + n + ' ok');
