/* Batería 20 (9 dic 2026, madrugada): inglés profesional, faltas de ortografía, preguntas seguidas y ambiguas.
   Escrita antes de correrla. Lo que falle se corrige con reglas generales, no con estas frases. */
module.exports = [
  ['komo se dise reunion', /meeting/i],
  ['q significa deadline', /fecha l[ií]mite|plazo/i],
  ['como se dice jefe', /boss/i],
  ['como se dice sueldo', /salary|wage|pay/i],
  ['como digo que tengo una reunion', /i have a meeting/i],
  ['como se dice entrevista de trabajo', /job interview|interview/i],
  ['que significa follow up', /seguimiento|dar seguimiento|hacer seguimiento/i],
  ['como se dice factura', /invoice|bill/i],
  ['como se dice cliente', /client|customer/i],
  ['como se dice computadora', /computer/i],
  [['como se dice gato', 'y en plural?'], /cats/i],
  [['pasado de buy', 'y el participio?'], /bought/i],
  ['diferencia entre job y work', /job|work/i],
  ['que significa i am fine', /bien|estoy bien/i],
  ['como se dice buenos dias', /good morning/i],
  ['como se dice muchas gracias', /thank you (so|very) much|thanks a lot/i],
  ['como se dice de nada', /you'?re welcome/i],
  ['esta bien dicho he dont work', /doesn'?t/i],
  ['esta bien dicho we was at home', /were/i],
  ['como se dice ella es doctora', /she is a doctor|she'?s a doctor/i],
  ['plural de woman', /women/i],
  ['pasado de go', /went/i],
  ['como digo que vivo en mexico', /i live in mexico|^nose\|/i],
  ['como se pronuncia schedule', /sked|shed|skɛdʒ|^nose\|/i],   // 15 dic 2026: la respuesta correcta ahora llega en IPA
  ['que significa awkward', /inc[oó]mod|torpe/i],
];
