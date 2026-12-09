/* CONJUNTO RESERVADO 3 (8 dic 2026, escrito a ciegas tras publicar los arreglos del reservado 2). NO se usa para ajustar a Riso.
   Si algo falla, se arregla el PATRÓN con baterías normales y se escribe un reservado 4. Esta lista no se edita.
   «^nose\|» = no sabe con honestidad: NO cuenta como respuesta educativa correcta en la rúbrica manual. */
module.exports = [
  // seguimientos con referencia
  [['como se dice manzana', 'y en plural?'], /apples/i],
  [['pasado de eat', 'y el de drink?'], /drank/i],
  [['que significa turn off', 'y turn on?'], /encender|prender|^nose\|/i],
  [['como se dice tengo sed', 'y tengo mucha sed?'], /very thirsty/i],
  [['como se dice cocinero', 'otro ejemplo'], /cook|chef|^nose\|/i],
  // estilo real
  ['k significa wey en ingles', /dude|^nose\|/i],
  ['como se dise ojala', /hope|wish|^nose\|/i],
  ['q diferencia ay entre make y do', /make|do/i],
  ['nesesito saber como se dice estacionamiento', /parking/i],
  ['como se pronunsia knife', /k|naif|silencios|^nose\|/i],
  // vocabulario y expresiones
  ['que significa hang out', /pasar el rato|salir|^nose\|/i],
  ['que significa it\'s raining cats and dogs', /llov|lluev|^nose\|/i],
  ['sinonimo de big', /large|huge|^nose\|/i],
  ['lo contrario de cheap', /expensive/i],
  ['como se dice camiseta en ingles britanico', /t-shirt|vest|^nose\|/i],
  // trabajo y situaciones
  ['como pido un aumento de sueldo en ingles', /raise|^nose\|/i],
  ['como digo que llego tarde al trabajo', /late/i],
  ['como saludo a un cliente en una tienda', /help|hello|hi|welcome|^nose\|/i],
  // gramática
  ['cuando se usa some y any', /some|any/i],
  ['esta bien dicho i have 20 years', /i'?m 20|years old/i],
  ['como se forma el futuro con will', /will/i],
  // números y fechas
  ['como se dice 2026 el año', /twenty twenty-six|two thousand twenty-six/i],
  ['como se dice el 3 de mayo', /may (3rd|third)|third of may/i],
  // ambigüedad
  ['como se dice planta', /plant/i]
];
