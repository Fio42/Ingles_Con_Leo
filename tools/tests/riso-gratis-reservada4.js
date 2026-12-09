/* CONJUNTO RESERVADO 4 (8 dic 2026, escrito a ciegas tras los arreglos de patrones que sacó el reservado 3). NO se usa para ajustar a Riso.
   Se ejecuta solo en la próxima medición. Si algo falla, se arregla el PATRÓN con baterías normales y se escribe un reservado 5. Esta lista no se edita.
   «^nose\|» = no sabe con honestidad: NO cuenta como respuesta educativa correcta en la rúbrica manual. */
module.exports = [
  // seguimientos con referencia
  [['como se dice cuchillo', 'y en plural?'], /knives/i],
  [['pasado de go', 'y el de see?'], /saw/i],
  [['como se dice tengo frio', 'y tengo mucho frio?'], /very cold/i],
  [['que significa wake up', 'y get up?'], /levant|^nose\|/i],
  [['como se dice enfermera', 'dame un ejemplo'], /nurse/i],
  // estilo real (faltas, sin acentos, abreviaturas)
  ['xq se dice does y no do', /does|he|she|it|tercera/i],
  ['komo se dice cumpleaños', /birthday/i],
  ['quisiera saber como se dice carretera', /road|highway/i],
  ['me puedes decir que significa awesome', /genial|incre|asombr|^nose\|/i],
  ['como se pronuncia island', /ai|ái|silencios|^nose\|/i],   // 9 dic: «ÁI-land» con tilde no coincidía con /ai/
  // vocabulario y expresiones
  ['que significa give up', /rendir|dejar|^nose\|/i],
  ['que significa break a leg', /suerte|^nose\|/i],
  ['lo contrario de happy', /sad|unhappy/i],
  ['sinonimo de smart', /intelligent|clever|bright|^nose\|/i],
  ['plural de mouse', /mice/i],
  // trabajo y situaciones
  ['como digo que estoy enfermo y no puedo ir a trabajar', /sick|ill/i],
  ['como pregunto donde esta el baño', /bathroom|restroom|toilet/i],
  ['como pido la cuenta en un restaurante', /check|bill/i],
  // gramática
  ['cuando se usa in on at', /in|on|at/i],
  ['esta bien dicho she don\'t like', /doesn'?t/i],
  ['diferencia entre much y many', /much|many/i],
  // números y fechas
  ['como se dice 15 de septiembre', /september (15th|fifteenth)|fifteenth of september/i],
  ['como se dice 1999', /nineteen ninety-nine/i],
  // ambigüedad
  ['como se dice banco', /bank|bench/i]
];
