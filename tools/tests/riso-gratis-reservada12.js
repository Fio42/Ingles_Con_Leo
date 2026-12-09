/* Reservada 12 (9 dic 2026, mediodía): escrita ANTES de correrla, sin mirar el motor. Mezcla de dudas reales de
   alumnos: frases CORRECTAS que Riso no debe marcar como error (lo que Leo pidió evitar), traducciones, conjugación,
   preposiciones, comprensión con faltas de ortografía y preguntas de la academia. Lo que falle en la primera corrida es
   la medida honesta; después se corrige con reglas generales y casos negativos en riso-construccion. */
module.exports = [
  // Frases correctas: nunca «Casi» ni «error».
  ['esta bien dicho i have been working here for two years', /^(?!.*\b(casi|error|incorrect)).*/i],
  ['esta bien dicho she doesnt like coffee', /^(?!.*\bcasi\b).*/i],
  ['es correcto decir we are going to the beach tomorrow', /^(?!.*\bcasi\b).*/i],
  ['esta bien dicho i went to the doctor yesterday', /^(?!.*\bcasi\b).*/i],
  // Errores reales que sí debe corregir.
  ['esta bien dicho she dont work on sundays', /doesn'?t work/i],
  ['esta bien dicho i have 25 years', /i'?m 25|i am 25|years old/i],
  ['esta bien dicho he go to school every day', /goes/i],
  ['esta bien dicho we was at home', /were/i],
  // Traducción y significado.
  ['como se dice estoy aprendiendo ingles', /i'?m learning english|i am learning english|^nose\|/i],
  ['que significa i am working', /estoy trabajando/i],
  ['que significa they are eating', /est[aá]n comiendo/i],
  ['como digo que tengo frio', /i'?m cold|i am cold/i],
  ['como se dice cuchara', /spoon/i],
  ['que significa grateful', /agradecid/i],
  // Conjugación y formas.
  ['cual es el pasado de buy', /bought/i],
  ['pasado de think', /thought/i],
  ['participio de write', /written/i],
  // Preposiciones.
  ['se dice in monday o on monday', /on monday/i],
  ['es at night o in the night', /at night/i],
  // Comprensión con faltas.
  ['q diferencia ay entre make y do', /make|do/i],
  ['como se pronunsia thought', /pronunc|θ|th|tot|zot/i],
  // Academia.
  ['quiero seguir practicando el presente simple', /presente simple/i],
  ['cuanto cuesta la membresia al año', /20|anual|año/i],
  ['tienen ejercicios de listening gratis', /listening/i]
];
