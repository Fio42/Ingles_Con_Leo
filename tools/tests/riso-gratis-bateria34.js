/* Batería 34 a ciegas (15 dic 2026, 14:20): seguimientos naturales y preguntas fuera de lo cubierto (honestidad). Escrita ANTES de correrla.    Actualizada el 15 dic 2026 (16:40): Leo aprobó los 5 tiempos pendientes; esas preguntas ahora deben responderse. */
module.exports = [
  [['pasado continuo', 'otro ejemplo'], /was|were/i],
  [['futuro con will', 'y en pregunta'], /will you|Will va antes/i],
  [['presente perfecto', 'por que se usa?'], /experiencia|sigue|acaba/i],
  [['conjuga go en pasado simple', 'y en negativo?'], /didn'?t go/i],
  [['conjuga eat en presente continuo', 'y en pasado?'], /was eating/i],
  [['que es el presente simple', 'y en futuro?'], /will/i],
  [['negativo en pasado simple', 'y en pregunta?'], /did/i],
  ['que es el condicional mixto', /^nose\||mixed|mixto/i],
  ['que es el tercer condicional', /^nose\||had|would have/i],
  ['explicame la voz pasiva en presente perfecto', /^nose\||been|pasiva|passive/i],
  ['como se usa el causative have', /^nose\||causativ|have something/i],
  ['diferencia entre present perfect continuous y past perfect continuous', /presente perfecto continuo.*pasado perfecto continuo/i],
  ['que tiempo verbal es "I had been working"', /^nose\||pasado perfecto continuo|past perfect continuous/i],
  ['como digo "llevo 3 años trabajando aqui"', /^nose\||have been working/i],
  ['que es el futuro en el pasado', /^nose\||would|was going to/i],
];
