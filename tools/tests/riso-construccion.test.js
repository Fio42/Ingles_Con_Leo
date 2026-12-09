#!/usr/bin/env node
/* Guardia de construcción de Riso (pedido de Leo, 9 dic 2026). Los errores «I live in doctor» (una palabra parecida en
   vez de la exacta) e «I like read» (frase mal armada) se publicaron porque las pruebas solo revisaban que la respuesta
   tuviera la palabra esperada, no que la frase completa estuviera bien. Esta prueba revisa la frase ENTERA y, sobre todo,
   lo que NO debe pasar:
     A) correcciones de preposiciones, conjugaciones y construcción: la frase del alumno corregida, completa;
     B) frases CORRECTAS que se parecen a un error: Riso no debe decir «Casi»;
     C) traducciones de presente continuo: completas o con «no lo traduzco», nunca inventadas;
     D) frases armadas («cómo digo que...»): exactas, y si falta una palabra, no se arma nada;
     E) coincidencias falsas: oraciones en inglés que no son preguntas por la academia.
   Regla para cualquier regla nueva de Riso: antes de publicarla se agregan aquí al menos un caso que debe corregir y uno
   correcto que no debe tocar. Uso: node tools/tests/riso-construccion.test.js */
const path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
global.window = global;
['riso/tutor/diccionario.js', 'riso/tutor/conocimiento.js', 'riso/tutor/errores.js'].forEach(f => require(path.join(root, f)));
const S = require(path.join(root, 'riso', 'riso-saber.js'));
let ok = 0, mal = [];
const chk = (nombre, cond, detalle) => { if (cond) ok++; else mal.push(nombre + ' -> ' + detalle); };
const txt = r => r ? String(r.texto || '') : '';
const bienDicha = r => { const m = /Bien dicha: «([^»]+)»/.exec(txt(r)); return m ? m[1] : null; };

// A) Se corrige y la frase completa queda exactamente así.
const A = [
  ['i am waiting you', 'I am waiting for you.'],
  ['last week she buy a new phone', 'Last week she bought a new phone.'],
  ['two days ago they eat pizza', 'Two days ago they ate pizza.'],
  ['last night we watch a movie', 'Last night we watched a movie.'],
  ['she waited me all day', 'She waited for me all day.'],
  ['i listen the radio', 'I listen to the radio.'],
  ['we listened music', 'We listened to music.'],
  ['it depends of the weather', 'It depends on the weather.'],
  ['he is married with her', 'He is married to her.'],
  ['she married with him', 'She married him.'],
  ['i am good in english', 'I am good at English.'],
  ['she is interested on music', 'She is interested in music.'],
  ['i go to home', 'I go home.'],
  ['we discussed about the plan', 'We discussed the plan.'],
  ['i am in the bus', 'I am on the bus.'],
  ['i arrived to the airport', 'I arrived at the airport.'],
  ['they doesnt like it', "They don't like it."],
  ['i will going', 'I will go.'],
  ['she can swimming', 'She can swim.'],
  ['can you to help me', 'Can you help me?'],
  ['she must to go', 'She must go.'],
  ['i live in mexico since 2015', 'I have lived in Mexico since 2015.'],
  ['she works here since 2019', 'She has worked here since 2019.'],
  ['we was happy', 'We were happy.'],
  ['they was late', 'They were late.'],
  ['i have a car since 2020', 'I have had a car since 2020.']
];
A.forEach(([f, esperada]) => { const r = S.errorLibro('esta bien dicho ' + f); chk('A ' + f, /^Casi/.test(txt(r)) && bienDicha(r) === esperada, txt(r).slice(0, 160) || 'null'); });

// B) Frases correctas: nunca «Casi» ni «Tu frase tiene un error».
const B = ['it depends on you', 'she is married to a doctor', 'they are married with two kids', 'i am good at english', 'i am waiting for you',
  'i listen to music', 'i go home', 'we discussed the problem', 'i am on the bus', 'i am in the bus station', 'i arrived at the airport',
  'we arrived to find the door locked', "they don't like it", 'he doesnt like it', 'i will go', 'i have lived in mexico since 2015',
  'i can swim', 'i want to go', 'i have to go', 'i am going to travel', 'she looks good in that dress', 'he is interested in music',
  'i dont know since when', 'i have had a car since 2020', 'i used to live there', 'she is waiting for the bus',
  'yesterday i went to the park', 'last week she bought a phone', 'i go to the park every day', 'two days ago i was sick', 'last year i lived in lima'];
B.forEach(f => { const r = S.errorLibro('esta bien dicho ' + f); chk('B ' + f, !/^(Casi|Tu frase)/.test(txt(r)), txt(r).slice(0, 160)); });

// C) Presente continuo: traducción completa revisada, parcial honesta o nada.
const C = [
  ['que significa i am waiting for you', /«Te estoy esperando»/],
  ['que significa she is waiting for me', /«Ella me está esperando»/],
  ['que significa she is reading a book', /«Ella está leyendo un libro»/],
  ['que significa im listening to music right now', /«Estoy escuchando música ahora mismo»/],
  ['que significa they are watching tv', /«Están viendo la tele»/],
  ['que significa he is playing the guitar', /«Él está tocando la guitarra»/],
  ['que significa we are eating breakfast', /«Estamos desayunando»/],
  ['que significa i am cooking pasta', /«Estoy cocinando».*no lo traduzco/],
  ['que significa i am waiting you', /falta «for»/],
  ['que significa it is raining', /Está lloviendo/],
  ['que significa i am tired', /cansad/]
];
C.forEach(([q, re]) => { const r = S.significado(q); chk('C ' + q, re.test(txt(r)), txt(r).slice(0, 160) || 'null'); });
['que significa it is working', 'que significa we are looking for a job', 'que significa he are waiting'].forEach(q => {
  const r = S.significado(q); chk('C-nada ' + q, !r || /no lo traduzco/.test(txt(r)), txt(r).slice(0, 160));
});
// Toda la tabla de gerundios produce «estoy + gerundio en -ando/-iendo/-yendo».
const verbos = ['waiting', 'reading', 'writing', 'working', 'studying', 'eating', 'sleeping', 'cooking', 'running', 'swimming', 'dancing', 'learning', 'driving', 'building', 'laughing'];
verbos.forEach(v => { const r = S.significado('que significa i am ' + v); chk('C-ger ' + v, /«Estoy [a-záéíóúñ]+(ando|iendo|yendo)»/.test(txt(r)), txt(r).slice(0, 120) || 'null'); });

// D) «Cómo digo que...»: frase exacta; si no conoce una palabra, no arma nada (así nació «I live in doctor»).
const D = [
  ['como digo que vivo en mexico', 'I live in Mexico.'], ['como digo que vivo en colombia', 'I live in Colombia.'],
  ['como digo que vivo en estados unidos', 'I live in the United States.'], ['como digo que soy medico', 'I am a doctor.'],
  ['como digo que soy ingeniero', 'I am an engineer.'], ['como digo que me gusta leer', 'I like to read.'],
  ['como digo que me gusta nadar', 'I like to swim.'], ['como digo que quiero viajar', 'I want to travel.'],
  ['como digo que tengo un perro', 'I have a dog.'], ['como digo que hablo espanol', 'I speak Spanish.'],
  ['como digo que trabajo en una gasolinera', 'I work at a gas station.']
];
D.forEach(([q, f]) => { const r = S.fraseSimple(q); chk('D ' + q, txt(r).indexOf('«' + f + '»') >= 0, txt(r).slice(0, 140) || 'null'); });
['como digo que vivo en xyzlandia', 'como digo que soy flurbista', 'como digo que me gusta blorpear'].forEach(q => {
  const r = S.fraseSimple(q); chk('D-nada ' + q, !r, txt(r).slice(0, 140));
});
// Nunca una profesión en lugar de un país, ni un verbo sin «to» después de like/want/need.
['mexico', 'peru', 'chile', 'colombia', 'argentina', 'espana', 'canada'].forEach(p => {
  const r = S.fraseSimple('como digo que vivo en ' + p); chk('D-pais ' + p, !/doctor|nurse|teacher|lawyer/i.test(txt(r)), txt(r).slice(0, 120));
});
['leer', 'nadar', 'cocinar', 'bailar', 'correr', 'viajar', 'estudiar'].forEach(v => {
  ['me gusta', 'quiero', 'necesito'].forEach(p => { const r = S.fraseSimple('como digo que ' + p + ' ' + v); chk('D-to ' + p + ' ' + v, !r || /\b(like|want|need) to [a-z]+/.test(txt(r)), txt(r).slice(0, 120)); });
});

// E) Oraciones en inglés: no son preguntas por la academia (antes «i am waiting for you» llevaba a Lectura).
['i am waiting for you', 'i love speaking english', 'im listening', 'she is reading a book', 'we are writing a letter', 'they are speaking spanish'].forEach(q => {
  const r = S.responder(q); chk('E ' + q, !r, JSON.stringify(r));
});
[['quiero practicar listening', 'practice_listening'], ['i want to practice listening', 'practice_listening'], ['como funciona lectura', 'practice_reading']].forEach(([q, nodo]) => {
  const r = S.responder(q); chk('E-academia ' + q, r && r.nodo === nodo, JSON.stringify(r));
});

// F) Preposiciones de tiempo (9 dic 2026, R12) y coincidencias falsas con el libro.
[['es at night o in the night', /«at night»/], ['se dice in monday o on monday', /on Monday/], ['in the morning o on the morning', /«in the morning»/],
 ['at 5 oclock o in 5 oclock', /at 5 o'clock/], ['in december o on december', /«in December»/], ['que preposicion va con christmas', /at Christmas/]].forEach(([q, re]) => {
  const r = S.errorLibro(q); chk('F ' + q, re.test(txt(r)) && !/good at|mathematics/.test(txt(r)), txt(r).slice(0, 140) || 'null');
});
{ const r = S.errorLibro('esta bien dicho she doesnt like coffee'); chk('F confirma SU frase', /coffee/.test(txt(r)) && !/^Casi/.test(txt(r)) && !/«She doesn't like tea\.» está bien/.test(txt(r)), txt(r).slice(0, 140)); }
{ const r = S.errorLibro('esta bien dicho she dont work on sundays'); chk('F mayúscula en días', /on Sundays/.test(txt(r)), txt(r).slice(0, 160)); }

console.log('riso-construccion: ' + ok + ' bien, ' + mal.length + ' mal');
if (mal.length) { mal.forEach(m => console.log('  ✗ ' + m)); process.exit(1); }
