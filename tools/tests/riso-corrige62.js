/* Riso sin IA: 80 oraciones de alumnos (batería 62, 23 dic 2026). 55 con un error típico y 25 correctas que parecen error.
   Uso: node tools/tests/riso-corrige62.js [--todo]   Sale con error si marca una correcta, si corrige mal o si baja del mínimo. */
const path = require('path'), root = path.join(__dirname, '..', '..');
global.window = global;
['tutor/conocimiento', 'tutor/diccionario', 'tutor/errores', 'tutor/ejemplos', 'tutor/riso-tutor', 'riso-saber', 'riso-tiempos', 'riso-traductor', 'riso-gramatica'].forEach(f => require(path.join(root, 'riso', f + '.js')));
const G = global.RisoGramatica, S = global.RisoSaber, MINIMO = 53;
const plano = a => String(a || '').toLowerCase().replace(/[.!?,]/g, '').replace(/\s+/g, ' ').trim();
const MAL = [
  ['My sister have a new phone', 'My sister has a new phone.'],
  ['The children is playing in the park', 'The children are playing in the park.'],
  ['My parents lives in Bogota', 'My parents live in Bogota.'],
  ['Maria work in a hospital', 'Maria works in a hospital.'],
  ['The teacher explain the lesson very well', 'The teacher explains the lesson very well.'],
  ['He always arrive late', 'He always arrives late.'],
  ['Does your brother works here?', 'Does your brother work here?'],
  ['Do she like coffee?', 'Does she like coffee?'],
  ['Did you went to the party?', 'Did you go to the party?'],
  ["She didn't came yesterday", "She didn't come yesterday."],
  ['Why did he left early?', 'Why did he leave early?'],
  ['My father was worked in a bank', 'My father worked in a bank.'],
  ['I have a dog black', 'I have a black dog.'],
  ['She bought a dress very expensive', 'She bought a very expensive dress.'],
  ['We live in a house big', 'We live in a big house.'],
  ['They are talls', 'They are tall.'],
  ['I like the reds shoes', 'I like the red shoes.'],
  ['We have differents ideas', 'We have different ideas.'],
  ['Is raining a lot today', 'It is raining a lot today.'],
  ['I think is a good idea', 'I think it is a good idea.'],
  ['I like Bogota because is very big', 'I like Bogota because it is very big.'],
  ['I have 20 years', 'I am 20 years old.'],
  ['My daughter has five years', 'My daughter is five years old.'],
  ['People is very friendly here', 'People are very friendly here.'],
  ['The people was happy', 'The people were happy.'],
  ['I have lived here since five years', 'I have lived here for five years.'],
  ['She has worked here for 2019', 'She has worked here since 2019.'],
  ['The meeting is in Monday', 'The meeting is on Monday.'],
  ['I was born on 1990', 'I was born in 1990.'],
  ['The class starts in 8 o\'clock', 'The class starts at 8 o\'clock.'],
  ['My birthday is on July', 'My birthday is in July.'],
  ['There are much cars in the street', 'There are many cars in the street.'],
  ["I don't have many money", "I don't have much money."],
  ['She is a engineer', 'She is an engineer.'],
  ['He works in an university', 'He works in a university.'],
  ['My sister is doctor', 'My sister is a doctor.'],
  ['This book is more better than that one', 'This book is better than that one.'],
  ['My car is more fast than yours', 'My car is faster than yours.'],
  ['I will to call you tomorrow', 'I will call you tomorrow.'],
  ['You should to study more', 'You should study more.'],
  ['You like pizza?', 'Do you like pizza?'],
  ['What you want to eat?', 'What do you want to eat?'],
  ['I am agree with you', 'I agree with you.'],
  ['Can you explain me the problem?', 'Can you explain the problem to me?'],
  ['It depends of the weather', 'It depends on the weather.'],
  ['She is married with a doctor', 'She is married to a doctor.'],
  ['I enjoy to read books', 'I enjoy reading books.'],
  ['I want learn English', 'I want to learn English.'],
  ['Thank you for help me', 'Thank you for helping me.'],
  ['There is many people here', 'There are many people here.'],
  ['The car of my father is red', "My father's car is red."],
  ['The house of Maria is beautiful', "Maria's house is beautiful."],
  ["I don't have some money", "I don't have any money."],
  ['He is the more tall of the class', ['He is the tallest of the class.', 'He is the tallest in the class.']],
  ['I am working here since January', ['I have been working here since January.']]
];
const BIEN = [
  'I have 20 years of experience', 'She has five years left', 'Is raining money a real expression?', 'I saw her leave the house',
  'Let him go home', 'The news is good today', 'Mathematics is difficult for me', 'He made me laugh', 'I stopped to buy some water',
  'She suggested that he study more', 'Would you like some coffee?', 'Who called you last night?', 'Who lives in that house?',
  'The people in the office are friendly', 'An hour later, we had a meeting', 'He is a university student', 'I used to live in Lima',
  'I am used to working at night', 'The dress was worn by my sister', 'My friends and family live in Peru',
  'She has been here for two days', 'We have been friends since 2010', 'I will meet you in the afternoon on Monday',
  'There is a lot of traffic in the morning', 'The more you practice, the better you speak'
];
function mirar(f) { const c = G.corregir('corrige "' + f + '"'); if (c) return c; try { const l = S.errorLibro && S.errorLibro('corrige "' + f + '"'); return l && l.correcta ? { correcta: l.correcta, libro: 1 } : null; } catch (e) { return null; } }
if (require.main === module) {
  const todo = process.argv.includes('--todo'); let ok = 0, malas = [], calla = [], falsas = [], libro = [];
  MAL.forEach(([m, b]) => { const c = mirar(m), r = c && [].concat(b).some(x => plano(x) === plano(c.correcta)); if (r) ok++; else (c ? malas : calla).push(m + ' -> ' + (c ? c.correcta : '(nada)')); if (todo) console.log((r ? 'ok   ' : 'NO   ') + m + ' -> ' + (c && c.correcta)); });
  BIEN.forEach(f => { const c = mirar(f); if (c && plano(c.correcta) !== plano(f)) (c.libro ? libro : falsas).push(f + ' -> ' + c.correcta); });
  console.log('Corrige bien ' + ok + '/' + MAL.length + ' · corrige mal ' + malas.length + ' · no corrige ' + calla.length + ' · correctas marcadas ' + falsas.length + '/' + BIEN.length);
  malas.forEach(x => console.log('MAL     ' + x)); calla.forEach(x => console.log('CALLA   ' + x)); falsas.forEach(x => console.log('INVENTA ' + x));
  libro.forEach(x => console.log('LIBRO   ' + x + '   (aviso: sale de errorLibro en riso-saber.js, no de las reglas)'));
  process.exit(ok < MINIMO || malas.length || falsas.length ? 1 : 0);
}
module.exports = { MAL, BIEN, mirar };
