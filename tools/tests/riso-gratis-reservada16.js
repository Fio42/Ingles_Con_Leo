/* Reservada 16 (13 dic 2026): escrita ANTES de correrla y sin mirar el motor (pedido de Leo: comprensión de preguntas,
   errores ortográficos, frases en inglés y distintas maneras de expresar una misma duda). Incluye los 2 casos reales de
   riso_sin_respuesta que siguen abiertos («cmo s dice vaso», «pasado participio»). «^nose\|» = un «no sé» honesto cuenta. */
module.exports = [
  // Faltas de ortografía, letras comidas y sin tildes
  ['cmo s dice vaso', /glass/i],
  ['komo se dise cuchara', /spoon/i],
  ['como se dic ventana', /window/i],
  ['q signfica beautiful', /hermos|bonit|lind/i],
  ['k significa tired', /cansad/i],
  ['cual es el pasado de comprar', /bought/i],
  // La misma duda dicha de varias formas
  ['como se dice manzana', /apple/i],
  ['manzana en ingles', /apple/i],
  ['como digo manzana en ingles', /apple/i],
  ['traduceme manzana', /apple/i],
  ['diferencia entre in y on', /\bin\b|\bon\b|^nose\|/i],
  ['cuando se usa in y cuando on', /\bin\b|\bon\b|^nose\|/i],
  ['no entiendo in on at', /\bin\b|\bon\b|\bat\b|^nose\|/i],
  // Participio y formas verbales
  ['Hola me ayudas con el pasado participio', /participio|have|has|^nose\|/i],
  ['que es el participio pasado', /participio|have|has|^nose\|/i],
  ['participio de write', /written/i],
  ['participio de ir', /gone|been/i],
  // Frases sueltas en inglés (sin pregunta)
  ['she is my sister', /hermana/i],
  ['we are hungry', /hambre/i],
  ['i dont like monday', /no me gusta|don'?t like|lunes/i],
  ['he go to school every day', /goes/i],
  ['they was at home', /were/i],
  // Coloquial y con saludo delante
  ['holaa oye como se dice perro', /dog/i],
  ['buenas, que significa weekend', /fin de semana/i],
];
