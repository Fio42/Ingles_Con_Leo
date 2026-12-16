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
// 2) Los 6 conocimientos aprobados por Leo (15 dic) se explican, con sus correcciones
for (const id of ['presente-perfecto-continuo', 'pasado-perfecto-continuo', 'futuro-continuo', 'futuro-perfecto', 'futuro-perfecto-continuo'])
  t('aprobado ' + id, () => { const x = r('que es el ' + nombres[id][0]); assert.ok(!x.pendiente && x.tiempo === id, 'no explica'); });
t('resumen aprobado', () => { const x = r('cuantos tiempos verbales hay en ingles'); assert.ok(!x.pendiente && /12 tiempos/.test(x.texto)); });
t('PPC con efectos visibles', () => assert.ok(/efectos se notan/.test(r('que es el presente perfecto continuo').texto)));
t('futuro perfecto: frecuentemente con by', () => assert.ok(/frecuentemente con by/.test(r('que es el futuro perfecto').texto)));
t('FPC: uno de los menos usados', () => assert.ok(/uno de los menos usados/.test(r('que es el futuro perfecto continuo').texto)));
t('verbos de estado', () => assert.ok(/no se usan en formas continuas/.test(r('que son los verbos de estado').texto)));
t('estado en continuo', () => assert.ok(/verbo de estado/.test(r('conjuga know en presente continuo').texto)));
t('corrige I am knowing', () => assert.ok(/I know the answer/.test(T.correccion('esta bien I am knowing the answer').texto)));
t('corrige I\'m liking', () => assert.ok(/I like this song/.test(T.correccion("I'm liking this song").texto)));
t('I\'m having lunch es correcto', () => assert.ok(!T.correccion("I'm having lunch")));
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

// 9) Verificación completa de los 12 tiempos (15 dic 2026): formas correctas con un oráculo escrito a mano
const V = { work: ['works', 'worked', 'worked', 'working'], go: ['goes', 'went', 'gone', 'going'], eat: ['eats', 'ate', 'eaten', 'eating'], study: ['studies', 'studied', 'studied', 'studying'],
  stop: ['stops', 'stopped', 'stopped', 'stopping'], write: ['writes', 'wrote', 'written', 'writing'], have: ['has', 'had', 'had', 'having'], make: ['makes', 'made', 'made', 'making'],
  swim: ['swims', 'swam', 'swum', 'swimming'], watch: ['watches', 'watched', 'watched', 'watching'], try: ['tries', 'tried', 'tried', 'trying'], buy: ['buys', 'bought', 'bought', 'buying'] };
const ORACULO = {
  'presente-simple': (b, f) => [`I ${b} / she ${f[0]}`, `I don't ${b} / she doesn't ${b}`, `Do you ${b}? / Does she ${b}?`],
  'presente-continuo': (b, f) => [`I'm ${f[3]} / she's ${f[3]}`, `I'm not ${f[3]} / she isn't ${f[3]}`, `Are you ${f[3]}? / Is she ${f[3]}?`],
  'presente-perfecto': (b, f) => [`I have ${f[2]} / she has ${f[2]}`, `I haven't ${f[2]} / she hasn't ${f[2]}`, `Have you ${f[2]}? / Has she ${f[2]}?`],
  'presente-perfecto-continuo': (b, f) => [`I have been ${f[3]} / she has been ${f[3]}`, `I haven't been ${f[3]} / she hasn't been ${f[3]}`, `Have you been ${f[3]}? / Has she been ${f[3]}?`],
  'pasado-simple': (b, f) => [`I ${f[1]} / she ${f[1]}`, `I didn't ${b} / she didn't ${b}`, `Did you ${b}? / Did she ${b}?`],
  'pasado-continuo': (b, f) => [`I was ${f[3]} / they were ${f[3]}`, `I wasn't ${f[3]} / they weren't ${f[3]}`, `Were you ${f[3]}? / Was she ${f[3]}?`],
  'pasado-perfecto': (b, f) => [`I had ${f[2]} / she had ${f[2]}`, `I hadn't ${f[2]} / she hadn't ${f[2]}`, `Had you ${f[2]}? / Had she ${f[2]}?`],
  'pasado-perfecto-continuo': (b, f) => [`I had been ${f[3]} / she had been ${f[3]}`, `I hadn't been ${f[3]} / she hadn't been ${f[3]}`, `Had you been ${f[3]}? / Had she been ${f[3]}?`],
  'futuro-will': (b, f) => [`I will ${b} / she will ${b}`, `I won't ${b} / she won't ${b}`, `Will you ${b}? / Will she ${b}?`],
  'futuro-going-to': (b, f) => [`I'm going to ${b} / she's going to ${b}`, `I'm not going to ${b} / she isn't going to ${b}`, `Are you going to ${b}? / Is she going to ${b}?`],
  'futuro-continuo': (b, f) => [`I will be ${f[3]} / she will be ${f[3]}`, `I won't be ${f[3]} / she won't be ${f[3]}`, `Will you be ${f[3]}? / Will she be ${f[3]}?`],
  'futuro-perfecto': (b, f) => [`I will have ${f[2]} / she will have ${f[2]}`, `I won't have ${f[2]} / she won't have ${f[2]}`, `Will you have ${f[2]}? / Will she have ${f[2]}?`],
  'futuro-perfecto-continuo': (b, f) => [`I will have been ${f[3]} / she will have been ${f[3]}`, `I won't have been ${f[3]} / she won't have been ${f[3]}`, `Will you have been ${f[3]}? / Will she have been ${f[3]}?`]
};
for (const id in ORACULO) for (const b in V) t('oráculo ' + id + ' ' + b, () => {
  const tt = T.TIEMPOS.find(x => x.id === id), F = T.formasDe(b); assert.ok(F, 'sin formas'); assert.deepStrictEqual(tt.c(F), ORACULO[id](b, V[b]));
});
// Cada tiempo responde qué es, forma, negativo, pregunta, uso y ejemplos; y sus ejemplos usan ese tiempo.
const MARCA = { 'presente-simple': /^(?!.*\b(am|is|are|was|were|have|has|had|will|'ll|did|been)\b)|\b(do|does|don't|doesn't)\b/i, 'presente-continuo': /\b(am|is|are|'m|'re|'s|aren't|isn't)\b.*ing\b/i,
  'presente-perfecto': /\b(have|has|'ve|haven't|hasn't)\b/i, 'presente-perfecto-continuo': /\b(have|has|haven't|hasn't)\b.*\bbeen\b.*ing\b/i, 'pasado-simple': /ed\b|\b(went|bought|didn't|did|was|were)\b/i,
  'pasado-continuo': /\b(was|were|wasn't|weren't)\b.*ing\b/i, 'pasado-perfecto': /\bhad\b/i, 'pasado-perfecto-continuo': /\bhad\b.*\bbeen\b.*ing\b/i, 'futuro-will': /\b(will|'ll|won't)\b/i,
  'futuro-going-to': /\bgoing to\b/i, 'futuro-continuo': /\b(will|'ll|won't)\b.*\bbe\b.*ing\b/i, 'futuro-perfecto': /\b(will|won't)\b.*\bhave\b/i, 'futuro-perfecto-continuo': /\bwill have been\b.*ing\b/i };
for (const tt of T.TIEMPOS) {
  for (const pide of ['que es el', 'como se forma el', 'negativo en', 'pregunta en', 'cuando se usa el', 'ejemplos del'])
    t(pide + ' ' + tt.n, () => { const x = r(pide + ' ' + tt.n); assert.ok(x && !x.pendiente && x.tiempo === tt.id, x ? x.tiempo : 'null'); });
  tt.ej.forEach(e => t('ejemplo de ' + tt.id + ': ' + e[0], () => { assert.ok(MARCA[tt.id].test(e[0])); assert.ok(e[1] && e[1].length > 3, 'sin traducción'); }));
  t('negativo con ejemplo ' + tt.id, () => { const x = r('negativo en ' + tt.n); assert.ok(/n't|not/.test(x.texto)); });
  t('pregunta ' + tt.id, () => { const x = r('pregunta en ' + tt.n); assert.ok(/antes del sujeto|al principio|Para preguntar/.test(x.texto)); });
}
// Diferencias entre cualquier par (excepto will vs going to, que responde la ficha aprobada del sitio)
const ids = T.TIEMPOS.map(x => x.id);
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
  const a = T.TIEMPOS[i], b = T.TIEMPOS[j]; if ((a.id === 'futuro-will' && b.id === 'futuro-going-to')) continue;
  t('diferencia ' + a.id + ' / ' + b.id, () => { const x = r('diferencia entre ' + a.n + ' y ' + b.n); assert.ok(x && !x.pendiente && x.texto.includes(a.n) && x.texto.includes(b.n), x ? x.texto.slice(0, 60) : 'null'); });
}
// Seguimientos para cada tiempo
for (const tt of T.TIEMPOS) for (const q of ['y en negativo?', 'y en pregunta?', 'otro ejemplo', 'por que?', 'como se forma'])
  t('seguimiento ' + tt.id + ' ' + q, () => { const x = T.seguimiento(q, { tiempo: tt.id, usados: [] }); assert.ok(x && !x.pendiente, 'null'); });
for (const tt of T.TIEMPOS) for (const k of ['pasado', 'presente', 'futuro']) if (tt[k])
  t('y en ' + k + ' desde ' + tt.id, () => { const x = T.seguimiento('y en ' + k + '?', { tiempo: tt.id, verbo: 'work' }); assert.ok(x && x.tiempo === tt[k], x ? x.tiempo : 'null'); });

// 10) ¿Qué tiempo es esta frase?
const QT = [['I will have finished', 'futuro-perfecto'], ['I had a car', 'pasado-simple'], ['I had eaten', 'pasado-perfecto'], ['she has a dog', 'presente-simple'], ['she has eaten', 'presente-perfecto'],
  ['I have been there', 'presente-perfecto'], ['They are going to travel', 'futuro-going-to'], ['I was sleeping', 'pasado-continuo'], ['He works here', 'presente-simple'], ['We went home', 'pasado-simple'],
  ['I will call you', 'futuro-will'], ['I have been working', 'presente-perfecto-continuo'], ['By June I will have been living here', 'futuro-perfecto-continuo'], ['I had been waiting', 'pasado-perfecto-continuo'],
  ['Do you like it?', 'presente-simple'], ['Did you see it?', 'pasado-simple'], ['She will be working', 'futuro-continuo']];
QT.forEach(([s, id]) => t('qué tiempo: ' + s, () => assert.strictEqual(T.tiempoDeFrase(s), id)));
t('qué tiempo es (pregunta)', () => assert.ok(/futuro perfecto/.test(r('que tiempo es "I will have finished"').texto)));

// 15 dic 2026: adjetivos que parecen verbos no se corrigen como si faltara -ing, y «I'm loving» no se trata como error absoluto
["It's clean now", "It's light", 'The room is empty', 'The towels are dry', 'He is quiet today', 'The road is clear'].forEach(s => t('adjetivo válido: ' + s, () => { const x = T.correccion(s); assert.ok(!x, x && x.texto); }));
t('«I\'m loving this song» se matiza (no es «Casi»)', () => { const x = T.correccion("I'm loving this song"); assert.ok(x && /^En inglés estándar/.test(x.texto) && /informal/.test(x.texto), x && x.texto); });
t('«I\'m knowing the answer» sigue siendo error', () => { const x = T.correccion("I'm knowing the answer"); assert.ok(x && /^Casi/.test(x.texto), x && x.texto); });
['I wish I were rich', 'I wish he were here', 'If she were taller', 'It is as if it were new'].forEach(s => t('subjuntivo válido: ' + s, () => { const x = T.correccion(s); assert.ok(!x, x && x.texto); }));
t('«I were happy yesterday» sigue siendo error', () => { const x = T.correccion('I were happy yesterday'); assert.ok(x && /I was happy/.test(x.texto)); });
// 16 dic 2026 (cursos FUTURO y SHOULD, MUST y HAVE TO): corrige la forma y confirma solo la estructura
[['esta bien "I going to buy a car"?', /I'm going to buy a car/], ['esta bien "She is going to buys a car"?', /going to buy/], ['esta bien "He doesn\'t has to pay"?', /doesn't have to pay/],
 ['esta bien "She shoulds rest"?', /She should rest/], ['esta bien "Do I should wait here?"', /should va primero/], ['esta bien "She hasn\'t to pay"', /doesn't have to pay/], ['esta bien "You should to rest"', /You should rest/]]
  .forEach(([q, re]) => t('corrige: ' + q, () => { const x = T.responder(q, {}); assert.ok(x && /^Casi/.test(x.texto) && re.test(x.texto), x && x.texto); }));
[['esta bien "We are going to eat at home"?', /bien armada/], ['esta bien "You mustn\'t smoke here"?', /prohibido/], ['esta bien "You should see a doctor"', /consejo/], ['esta bien "She has to leave early"', /obligaci/]]
  .forEach(([q, re]) => t('confirma la estructura: ' + q, () => { const x = T.responder(q, {}); assert.ok(x && !/^Casi/.test(x.texto) && re.test(x.texto), x && x.texto); }));
['Are you going to come?', 'Is she going to call?', 'What are you going to do?', 'You must be tired', 'He must have left', 'I had to go', 'Should I call her?', 'Do you have to work?', 'Does she have to pay?', 'I will have to leave early', 'They are going to the beach'].forEach(v => t('válida, no se corrige: ' + v, () => { const x = T.responder('esta bien "' + v + '"?', {}); assert.ok(!x || !/^Casi/.test(x.texto), x && x.texto); }));
// 16 dic 2026 (pedido de Leo): have to completo, afirmativo, negativo, pregunta y pasado
[["She don't have to pay", /She doesn't have to pay/], ["My brother don't have to study", /doesn't have to study/], ["They doesn't have to pay", /They don't have to pay/],
 ['Do she have to come?', /Does she have to come/], ['Does they have to come?', /Do they have to come/], ['Last week I must work late', /had to work/],
 ["I didn't had to pay", /didn't have to pay/], ['Did you had to wait?', /Did you have to wait/], ['I had to worked yesterday', /had to work/]]
  .forEach(([q, re]) => t('have to, corrige: ' + q, () => { const x = T.responder(q, {}); assert.ok(x && /^Casi/.test(x.texto) && re.test(x.texto), x && x.texto); }));
[['Have you to go?', /Do you have to go/], ['Has she to work today?', /Does she have to work today/]]
  .forEach(([q, re]) => t('have to, pregunta antigua sin decir que es error: ' + q, () => { const x = T.responder(q, {}); assert.ok(x && !/^Casi/.test(x.texto) && re.test(x.texto), x && x.texto); }));
[["I didn't have to pay, esta bien?", /no fue necesario/], ['Did you have to wait? es correcto?', /si fue necesario/], ['I had to work yesterday, esta bien?', /pasado/], ['Do you have to work on Sunday? esta bien?', /pregunta/]]
  .forEach(([q, re]) => t('have to, confirma: ' + q, () => { const x = T.responder(q, {}); assert.ok(x && !/^Casi/.test(x.texto) && re.test(x.texto), x && x.texto); }));
['You must be tired', 'I must have left my keys at home', "You don't have to come if you're busy", 'Do I have to pay now?', 'Yesterday I had to work', 'Did she have to leave?']
  .forEach(v => t('have to, válida, no se corrige: ' + v, () => { const x = T.responder(v, {}); assert.ok(!x || !/^Casi/.test(x.texto), x && x.texto); }));
console.log(ok + ' ok, ' + mal + ' fallan'); process.exit(mal ? 1 : 0);
