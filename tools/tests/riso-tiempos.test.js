// Pruebas del módulo de tiempos verbales de Riso AI (riso/riso-tiempos.js, sin IA). node tools/tests/riso-tiempos.test.js
const assert = require('assert'), path = require('path');
global.window = global;
const R = path.join(__dirname, '..', '..');
require(path.join(R, 'riso/tutor/conocimiento.js')); require(path.join(R, 'riso/tutor/riso-tutor.js')); require(path.join(R, 'riso/tutor/clases.js'));
const T = require(path.join(R, 'riso/riso-tiempos.js'));
let ok = 0, mal = 0;
function t(n, f) { try { f(); ok++; } catch (e) { mal++; console.log('FALLA ' + n + ': ' + e.message); } }
const r = (q, c) => T.responder(q, c || {});
// 1) Reconoce cada tiempo y nunca responde con otro
const nombres = { 'presente-simple': ['presente simple', 'present simple', 'el presente simple'], 'presente-continuo': ['presente continuo', 'present continuous', 'presente progresivo'],
  'presente-perfecto': ['presente perfecto', 'present perfect', 'presente perfeto'], 'presente-perfecto-continuo': ['presente perfecto continuo', 'present perfect continuous'],
  'pasado-simple': ['pasado simple', 'past simple', 'pasdo simple'], 'pasado-continuo': ['pasado continuo', 'past continuous', 'pasado progresivo'],
  'pasado-perfecto': ['pasado perfecto', 'past perfect', 'pluscuamperfecto'], 'pasado-perfecto-continuo': ['pasado perfecto continuo', 'past perfect continuous'],
  'futuro-continuo': ['futuro continuo', 'future continuous'], 'futuro-perfecto': ['futuro perfecto', 'future perfect'], 'futuro-perfecto-continuo': ['futuro perfecto continuo', 'future perfect continuous'],
  'futuro-will': ['futuro simple', 'futuro con will'], 'futuro-going-to': ['futuro con going to'] };
for (const id in nombres) for (const nm of nombres[id]) for (const pre of ['que es el ', 'explicame el ', 'como se forma el ', 'negativo en ', 'preguntas en ']) {
  t(pre + nm, () => { const x = r(pre + nm); assert.ok(x, 'sin respuesta'); assert.strictEqual(x.tiempo, id, 'respondió ' + x.tiempo); });
}
// 2) Lo que no está aprobado no se explica (honestidad)
for (const id of ['presente-perfecto-continuo', 'pasado-perfecto-continuo', 'futuro-continuo', 'futuro-perfecto', 'futuro-perfecto-continuo'])
  t('pendiente ' + id, () => { const x = r('que es el ' + nombres[id][0]); assert.ok(x.pendiente, 'debía estar pendiente'); assert.ok(/no tengo una respuesta precisa/.test(x.texto)); });
t('resumen pendiente', () => assert.ok(r('cuantos tiempos verbales hay en ingles').pendiente));
// 3) Conjugación correcta (irregulares y regulares)
const cj = [['conjuga go en presente perfecto', /I have gone \/ she has gone/], ['conjuga eat en pasado simple', /I ate/], ['conjuga study en presente simple', /she studies/],
  ['conjuga play en pasado continuo', /I was playing/], ['conjuga write en futuro con will', /I will write/], ['conjuga swim en presente continuo', /swimming/],
  ['conjuga stop en pasado simple', /stopped/], ['conjuga try en presente simple', /tries/], ['conjuga have en presente simple', /she has/], ['conjuga be en pasado simple', /I was/],
  ['conjuga read en pasado perfecto', /had read/], ['conjuga run en futuro con going to', /going to run/], ['conjuga eat en todos los tiempos', /I ate.*I had eaten/]];
for (const [q, re] of cj) t(q, () => { const x = r(q); assert.ok(x && re.test(x.texto), x ? x.texto : 'null'); });
// 4) Correcciones correctas
const co = [['I have went to Cancun', /I have gone to Cancun/], ['esta bien "she is work now"', /She is working now/], ['I have seen him yesterday', /I saw him yesterday/],
  ['did you went to the party', /did you go/i], ['she doesnt likes coffee', /She doesn't like coffee/], ['I will goes tomorrow', /will go/], ['he didn\'t came', /didn't come/],
  ['does she works here', /does she work/i], ['I have ate already', /have eaten/], ['they has finished', /They have finished/], ['he have a car', /He has a car/],
  ['we was happy', /We were happy/], ['she are my friend', /She is my friend/], ['they is here', /They are here/], ['I does my homework', /I do my homework/]];
for (const [q, re] of co) t('corrige: ' + q, () => { const x = T.correccion(q); if (re === null) return; assert.ok(x && re.test(x.texto), x ? x.texto : 'null'); });
// 5) Frases correctas: NO las «corrige»
const bien = ['I have gone to Cancun', 'She is working now', 'I saw him yesterday', 'Did you go to the party?', 'She doesn\'t like coffee', 'I will go tomorrow', 'I have lived here since 2020',
  'They were watching TV', 'I had finished when she arrived', 'He is happy', 'The door is open', 'I am tired', 'We are friends', 'Will you help me?', 'I have been to Mexico', 'Have you ever seen snow?',
  'It is raining', 'She has a car', 'I have a question', 'I don\'t know', 'He was a teacher', 'Do you like pizza?', 'I have two brothers', 'She is from Colombia', 'If I were you, I would go', 'What do you do?', 'Where do they live?', 'She does her homework'];
for (const q of bien) t('no corrige: ' + q, () => { const x = T.correccion(q); assert.ok(!x, 'corrigió: ' + (x && x.texto)); });
// 6) No se mete en preguntas de otros temas
const otros = ['pasado de go', 'como se dice perro', 'tienen curso de pasado simple', 'que significa beautiful', 'cuanto cuesta la membresia', 'diferencia entre will y going to', 'ejercicios de presente perfecto',
  'como se dice hay', 'plural de child', 'cuando uso a o an', 'donde practico el pasado simple', 'que es el verbo to be'];
for (const q of otros) t('no responde: ' + q, () => { const x = r(q); assert.ok(!x, 'respondió: ' + (x && x.texto.slice(0, 80))); });
// 7) Seguimiento
const S = (q, c) => T.seguimiento(q, c);
t('y en negativo', () => assert.ok(/didn't/.test(S('y en negativo?', { tiempo: 'pasado-simple' }).texto)));
t('y en pregunta', () => assert.ok(/Have o Has/.test(S('y en pregunta?', { tiempo: 'presente-perfecto' }).texto)));
t('otro ejemplo sin repetir', () => { const a = S('otro ejemplo', { tiempo: 'presente-simple', usados: ['I work from home.'] }); assert.ok(a.ej[0][0] !== 'I work from home.'); });
t('y en pasado (con verbo)', () => assert.ok(/I played/.test(S('y en pasado?', { tiempo: 'presente-simple', verbo: 'play' }).texto)));
t('y en pasado (sin verbo)', () => assert.strictEqual(S('y en pasado?', { tiempo: 'presente-continuo' }).tiempo, 'pasado-continuo'));
t('por que', () => assert.ok(/se usa para/.test(S('por que?', { tiempo: 'presente-continuo' }).texto)));
t('y con she', () => assert.ok(/works/.test(S('y con she?', { tiempo: 'presente-simple', verbo: 'work' }).texto)));
t('negativo con verbo', () => assert.ok(/haven't eaten/.test(S('y en negativo?', { tiempo: 'presente-perfecto', verbo: 'eat' }).texto)));
t('seguimiento suelto no aplica', () => assert.strictEqual(S('cuanto cuesta', { tiempo: 'presente-simple' }), null));
// 8) Sin rayas largas en los textos
T.TIEMPOS.forEach(x => t('sin raya ' + x.id, () => assert.ok(!/—/.test(JSON.stringify(x)))));
console.log(ok + ' ok, ' + mal + ' fallan'); process.exit(mal ? 1 : 0);
