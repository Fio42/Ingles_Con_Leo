#!/usr/bin/env node
/* Batería 63 (23 dic 2026): traducir frases cotidianas (ES→EN y EN→ES) y conjugar verbos frecuentes, sin IA.
   Las traducciones aceptables se escribieron a mano ANTES de ampliar el traductor. Formato de la 52: [categoría, pregunta, comprobación, tipo].
   Tipo 'no': lo correcto es reconocer que no está seguro. Uso: node tools/tests/riso-traduce63.js [--breve] */
const P = (i, r) => new RegExp('(?:' + i + ')' + (r || ''), 'i');
module.exports = [
  // Pretérito con pronombre
  ['pretérito', 'cómo se dice me fui', P('\\bI left\\b')], ['pretérito', 'cómo se dice me levanté', P('\\bI got up\\b')], ['pretérito', 'cómo se dice me caí', P('\\bI fell\\b')],
  ['pretérito', 'cómo se dice me quedé en casa', P('\\bI stayed (at )?home')], ['pretérito', 'cómo se dice me desperté tarde', P('\\bI woke up late')], ['pretérito', 'cómo se dice ya comí', P("I('ve| have)? already (ate|eaten)")],
  ['pretérito', 'cómo se dice se me olvidó', P('\\bI forgot')], ['pretérito', 'cómo se dice me equivoqué', P('I made a mistake|I was wrong')], ['pretérito', 'cómo se dice perdí mi pasaporte', P('I lost my passport')],
  ['pretérito', 'cómo se dice me perdí', P("I got lost|I('m| am) lost")], ['pretérito', 'cómo se dice nos conocimos en el trabajo', P('we met at work')], ['pretérito', 'cómo se dice me enfermé', P('I got sick')],
  // Estados, cuerpo y clima
  ['estado', 'cómo se dice tengo hambre', P("I('m| am) hungry")], ['estado', 'cómo se dice me duele la cabeza', P('I have a headache|my head hurts')], ['estado', 'cómo se dice me duele el estómago', P('stomachache|my stomach hurts')],
  ['estado', 'cómo se dice me duelen los pies', P('my feet hurt')], ['estado', 'cómo se dice me siento mal', P("I don't feel well|I feel (bad|sick)|I('m| am) not feeling well")], ['estado', 'cómo se dice tengo fiebre', P('I have a fever')],
  ['estado', 'cómo se dice tengo mucho sueño', P("I('m| am) (very|really|so) sleepy")], ['estado', 'cómo se dice hace frío', P("it('s| is) cold")], ['estado', 'cómo se dice hace mucho calor', P("it('s| is) (very|really|so) hot")],
  ['estado', 'cómo se dice está lloviendo', P("it('s| is) raining")], ['estado', 'cómo se dice estaba lloviendo', P('it was raining')], ['estado', 'cómo se dice tengo dolor de espalda', P('backache|my back hurts|back pain')],
  ['estado', 'cómo se dice soy alérgico a los mariscos', P("I('m| am) allergic to (shellfish|seafood)")],
  // Planes, gustos y obligación
  ['plan', 'cómo se dice voy a ir mañana', P("I('m| am) going to go tomorrow|I('m| am) going tomorrow")], ['plan', 'cómo se dice no me gusta levantarme temprano', P("I (don't|do not) like (getting|to get) up early")],
  ['plan', 'cómo se dice tengo que irme', P('I have to (go|leave)')], ['plan', 'cómo se dice voy a acostarme', P("I('m| am) going to (go to bed|lie down)")], ['plan', 'cómo se dice no puedo dormir', P("I (can't|cannot) sleep")],
  ['plan', 'cómo se dice quiero aprender inglés', P('I want to learn English')], ['plan', 'cómo se dice me gustaría viajar', P("I('d| would) (like|love) to travel")], ['plan', 'cómo se dice estoy buscando trabajo', P("I('m| am) looking for (a job|work)")],
  ['plan', 'cómo se dice vamos a llegar tarde', P("we('re| are) going to be late|going to arrive late")], ['plan', 'cómo se dice mi hijo no quiere comer', P("my son (doesn't|does not) want to eat")],
  // Viaje, tienda y casa
  ['viaje', 'cómo se dice cuánto cuesta esto', P('how much (is|does) this')], ['viaje', 'cómo se dice necesito ayuda con mi equipaje', P('I need help with my (luggage|baggage)')], ['viaje', 'cómo se dice dónde está el baño', P('where is the (bathroom|restroom)|where\'s the (bathroom|restroom)')],
  ['viaje', 'cómo se dice quisiera una habitación para dos personas', P("I('d| would) like a room for two( people)?")], ['viaje', 'cómo se dice la cuenta por favor', P('(the )?check,? please|(the )?bill,? please')], ['viaje', 'cómo se dice perdí mi vuelo', P('I missed my flight')],
  ['viaje', 'cómo se dice solo estoy mirando', P("I('m| am) just (looking|browsing)")], ['viaje', 'cómo se dice puedo pagar con tarjeta', P('(can I|I can) pay (with|by) (a )?(credit )?card')], ['viaje', 'cómo se dice a qué hora sale el vuelo', P('what time does the (flight|plane) leave')],
  ['casa', 'cómo se dice estoy lavando los platos', P("I('m| am) (washing|doing) the dishes")], ['casa', 'cómo se dice no hay agua caliente', P('there(( is|\'s) no| isn\'t any) hot water')], ['casa', 'cómo se dice sacar la basura', P('take out the (trash|garbage)')],
  // Expresiones fijas
  ['expresión', 'cómo se dice no te preocupes', P("don't worry")], ['expresión', 'cómo se dice nos vemos mañana', P('see you tomorrow')], ['expresión', 'cómo se dice tienes razón', P("you('re| are) right")],
  ['expresión', 'cómo se dice no importa', P("it doesn't matter|never mind")], ['expresión', 'cómo se dice que te vaya bien', P('have a (good|nice|great)|take care|good luck')], ['expresión', 'cómo se dice buen provecho', P('enjoy your (meal|food)')],
  ['expresión', 'cómo se dice más vale tarde que nunca', P('better late than never')], ['expresión', 'cómo se dice hace mucho que no te veo', P("I haven't seen you (in|for) (a long time|ages)|long time no see")], ['expresión', 'cómo se dice puede repetir por favor', P('(can|could) you (please )?repeat')],
  // Vocabulario
  ['trabajo', 'cómo se dice recursos humanos', P('human resources')], ['trabajo', 'cómo se dice hoja de vida', P('r[eé]sum[eé]')], ['trabajo', 'cómo se dice horas extras', P('overtime')], ['casa', 'cómo se dice trapeador', P('\\bmop\\b')], ['casa', 'cómo se dice gotera', P('\\bleak')],
  ['viaje', 'cómo se dice pase de abordar', P('boarding pass')], ['viaje', 'cómo se dice maleta de mano', P('carry-on')], ['salud', 'cómo se dice receta médica', P('prescription')], ['salud', 'cómo se dice presión alta', P('high blood pressure')], ['salud', 'cómo se dice curita', P('band-aid')],
  // Inglés → español
  ['inglés', 'qué significa I have been working', P('(yo )?he estado trabajando')], ['inglés', 'qué significa I got up early', P('me levant[eé] temprano')], ['inglés', "qué significa I'm looking for my keys", P('estoy buscando mis llaves')],
  ['inglés', "qué significa it's raining", P('est[aá] lloviendo')], ['inglés', 'qué significa I have to go', P('(me )?tengo que ir(me)?')], ['inglés', 'qué significa she wants to sleep', P('ella quiere dormir')],
  ['inglés', 'qué significa I was sleeping', P('estaba durmiendo')], ['inglés', "qué significa I can't sleep", P('no puedo dormir')], ['inglés', 'qué significa I like coffee', P('me gusta el caf[eé]')], ['inglés', 'qué significa where do you live', P('d[oó]nde vives')],
  // Conjugar
  ['conjugar', 'conjuga to buy en pasado', P('I bought|buy → bought')], ['conjugar', 'participio de write', P('written')], ['conjugar', 'pasado de catch', P('caught')], ['conjugar', 'pasado de tear', P('\\btore\\b')], ['conjugar', 'conjuga to be en presente', P('I am[\\s\\S]*(is|are)')],
  ['conjugar', 'tercera persona de fix', P('fixes')], ['conjugar', 'gerundio de lie', P('\\blying\\b')], ['conjugar', 'cómo se conjuga el verbo teach en pasado', P('taught')], ['conjugar', 'pasado de levantarse en inglés', P('got up|get up[\\s\\S]*pasado de «get» es «got»')],
  // Lo correcto es no adivinar
  ['límite', 'cómo se dice le eché la culpa al chancho por andar cachureando', /./, 'no'], ['límite', 'cómo se dice estaba en veremos lo del traspaso', /./, 'no'], ['límite', 'cómo se dice se me hizo bolas el engrudo', /./, 'no']
].map(c => [c[0], c[1], c[2], c[3] || 'r']);
// El motor real, con el mismo cargador que las demás baterías (riso-rapido.js).
if (require.main === module) { const r = require('child_process').spawnSync(process.execPath, [require('path').join(__dirname, 'riso-rapido.js'), 'reservada/../riso-traduce63', ...process.argv.slice(2)], { stdio: 'inherit' }); process.exit(r.status || 0); }
