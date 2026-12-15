// Traductor de frases sencillas de Riso AI (riso/riso-traductor.js, sin IA). node tools/tests/riso-traductor.test.js
const assert = require('assert'), path = require('path');
global.window = global; const R0 = path.join(__dirname, '..', '..');
['riso/tutor/conocimiento.js', 'riso/tutor/riso-tutor.js', 'riso/tutor/diccionario.js', 'riso/riso-tiempos.js'].forEach(f => require(path.join(R0, f)));
const T = require(path.join(R0, 'riso/riso-traductor.js'));
let ok = 0, mal = 0; function t(n, f) { try { f(); ok++; } catch (e) { mal++; console.log('FALLA ' + n + ': ' + e.message); } }
const tr = q => { const r = T.responder(q); return r && !r.noSe ? (r.texto.match(/«([^»]+)»/) || [])[1] : null; };
// Traducciones esperadas (escritas a mano)
const BIEN = [
  ['como se dice "ayer comí pizza"', 'I ate pizza yesterday.'], ['como se dice "he vivido aquí 5 años"', 'I have lived here for five years.'], ['como se dice "mañana voy a estudiar"', 'I am going to study tomorrow.'],
  ['como se dice "yo trabajo en un hospital"', 'I work in a hospital.'], ['como se dice "mi hermano juega futbol los sabados"', 'My brother plays soccer on Saturdays.'], ['como se dice "no tengo tiempo"', "I don't have time."],
  ['como se dice "tengo hambre"', 'I am hungry.'], ['como se dice "ella tiene 20 años"', 'She is 20 years old.'], ['como se dice "voy a la escuela todos los dias"', 'I go to school every day.'],
  ['como digo "llevo 3 años estudiando ingles"', 'I have been studying English for three years.'], ['como se dice "¿dónde vives?"', 'Where do you live?'], ['como se dice "¿hablas inglés?"', 'Do you speak English?'],
  ['como se dice "nosotros fuimos a la playa ayer"', 'We went to the beach yesterday.'], ['como se dice "he terminado mi tarea"', 'I have finished my homework.'], ['como se dice "hice mi tarea"', 'I did my homework.'],
  ['como se dice "estoy cansado"', 'I am tired.'], ['como se dice "soy de México"', 'I am from Mexico.'], ['como se dice "mi mamá cocina muy bien"', 'My mom cooks very well.'],
  ['como se dice "siempre desayuno a las 7"', 'I always have breakfast at 7.'], ['como se dice "nunca bebo café"', 'I never drink coffee.'], ['como se dice "la semana pasada compré un carro"', 'I bought a car last week.'],
  ['como se dice "me levanto temprano"', 'I get up early.'], ['como se dice "ella se levanta a las 6"', 'She gets up at 6.'], ['como se dice "él come pizza"', 'He eats pizza.'], ['como se dice "ella está estudiando"', 'She is studying.'],
  ['como se dice "vamos a comer pizza mañana"', 'We are going to eat pizza tomorrow.'], ['como se dice "trabajé ayer"', 'I worked yesterday.'], ['como se dice "estudio inglés todos los días"', 'I study English every day.'],
  ['como se dice "¿a qué hora trabajas?"', 'What time do you work?'], ['como se dice "¿por qué estudias inglés?"', 'Why do you study English?'], ['como se dice "yo no hablo inglés"', "I don't speak English."],
  ['como se dice "toco la guitarra"', 'I play the guitar.'], ['como se dice "ellos viven en Colombia"', 'They live in Colombia.'], ['como se dice "yo estaba durmiendo"', 'I was sleeping.'], ['como se dice "ella había salido"', null],
  ['como se dice "viajaré a España el próximo año"', 'I will travel to Spain next year.'], ['como se dice "ella no trabaja los domingos"', "She doesn't work on Sundays."], ['como se dice "tomo agua"', 'I drink water.'],
  ['que significa "I went to school yesterday"', 'Yo fui a la escuela ayer.'], ['que significa "we are eating"', 'Nosotros estamos comiendo.'], ['que significa "they will travel next year"', 'Ellos viajarán el próximo año.'],
  ['que significa "we went home"', 'Nosotros fuimos a casa.'], ['como se dice "ayer jugué tenis"', 'I played tennis yesterday.']];
BIEN.forEach(([q, e]) => t(q, () => assert.strictEqual(tr(q), e)));
// Ambiguas o fuera de las reglas: NO traduce (es preferible reconocer el límite)
const NO = ['como se dice "estaba durmiendo"', 'como se dice "come pizza"', 'como se dice "toco la puerta"', 'como se dice "trabajaba en un banco"', 'como se dice "estaba durmiendo cuando llamaste"', 'como se dice "su casa es grande"',
  'como se dice "veo a mi mamá"', 'como se dice "le gusta el cafe"', 'como se dice "llevo mi libro"', 'como se dice "espero el bus"', 'como se dice "hablo"', 'como se dice "ayer como pizza"',
  'como se dice "mañana comí pizza"', 'como se dice "como manzana"', 'que significa "he plays the guitar"', 'que significa "I like dogs"', 'como se dice "si tuviera dinero viajaría"', 'como se dice "comen pizza"'];
NO.forEach(q => t('no traduce: ' + q, () => assert.strictEqual(tr(q), null)));
t('tiene verbo: juega muy bien', () => assert.ok(T.tieneVerbo('juega muy bien')));
t('no es verbo: el juego', () => assert.ok(!T.tieneVerbo('el juego de mesa')));
// Conjugación española de verbos irregulares
t('dormir pretérito', () => assert.deepStrictEqual(T.conjugar('dormir').pret, ['dormí', 'dormiste', 'durmió', 'dormimos', 'durmieron']));
t('pedir presente', () => assert.deepStrictEqual(T.conjugar('pedir').pres, ['pido', 'pides', 'pide', 'pedimos', 'piden']));
t('jugar presente', () => assert.deepStrictEqual(T.conjugar('jugar').pres, ['juego', 'juegas', 'juega', 'jugamos', 'juegan']));
t('buscar pretérito', () => assert.strictEqual(T.conjugar('buscar').pret[0], 'busqué'));
t('leer pretérito', () => assert.strictEqual(T.conjugar('leer').pret[2], 'leyó'));
t('tener futuro', () => assert.strictEqual(T.conjugar('tener').fut[0], 'tendré'));
console.log(ok + ' ok, ' + mal + ' fallan'); process.exit(mal ? 1 : 0);
