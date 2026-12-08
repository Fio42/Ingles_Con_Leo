/* CONJUNTO RESERVADO 1 (8 dic 2026). NO se usa para ajustar a Riso: sirve para medir si generaliza.
   Regla: si una pregunta de aquí falla, el arreglo se escribe para el PATRÓN general y se prueba con baterías normales;
   esta lista no se edita para que pase. Se corre tal cual cada bloque y se compara con la corrida anterior.
   Incluye conversaciones con cambios de tema y preguntas con el estilo real de alumnos (faltas, sin acentos, abreviaturas).
   Criterio automático mínimo; la calificación que cuenta es la manual (rubrica de 6 categorías en RISO_EVALUACION_MANUAL.md).
   «^nose\|» = no sabe, con honestidad: NO cuenta como respuesta educativa correcta. */
module.exports = [
  // conversaciones con cambio de tema
  [['como se dice cocina', 'y refrigerador?'], /fridge|refrigerator|^nose\|/i],
  [['pasado de buy', 'y de sell?'], /sold/i],
  [['que significa however', 'como se dice gato'], /cat/i],
  [['diferencia entre in y on', 'dame un ejemplo con on'], /\bon\b/i],
  [['como se dice 300', 'y 3000?'], /three thousand/i],
  [['como se dice enfermera', 'y doctor en femenino?'], /doctor|^nose\|/i],
  // estilo real de alumnos
  ['cmo se dise mesa', /table/i],
  ['k es el presente perfecto', /have|has|participio|^nose\|/i],
  ['nesesito decir q llego tarde', /late|^nose\|/i],
  ['como digo q no entiendo', /understand|^nose\|/i],
  ['q diferencia ai entre much y many', /much|many/i],
  ['el pasado de go es goed?', /went/i],
  // vocabulario y expresiones
  ['sinonimo de fast', /quick|rapid|^nose\|/i],
  ['lo opuesto de expensive', /cheap|^nose\|/i],
  ['que significa piece of cake', /f[aá]cil|^nose\|/i],
  ['que significa get up', /levantar|^nose\|/i],
  ['library significa libreria?', /biblioteca|bookstore|no/i],
  // números, horas, fechas, dinero
  ['como se dice 1999 el año', /nineteen ninety-nine/i],
  ['como se dice las 3 y cuarto', /three fifteen|quarter past three/i],
  ['como se dice $15.99', /fifteen (dollars and )?ninety-nine/i],
  // trabajo y viajes
  ['como digo que tengo experiencia en ventas', /experience|sales|^nose\|/i],
  ['como pido la cuenta en un restaurante', /check|bill|^nose\|/i],
  // academia
  ['tienen certificado', /constancia|certific/i],
  ['cuanto cuesta', /membres|precio|pago|plan/i]
];
