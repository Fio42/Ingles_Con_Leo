/* Batería 13 «a ciegas» (8 dic 2026, bloque nocturno 20): escrita ANTES de correrla y sin mirar las reglas nuevas.
   Pedido de Leo: comprensión natural y CONVERSACIÓN (seguimientos), sinónimos, antónimos, modismos, phrasal verbs, false
   friends, contracciones, preguntas incompletas, errores múltiples, lenguaje informal, dinero, horas, fechas, inglés laboral.
   Una entrada con un arreglo es una conversación: se pregunta todo en orden y se evalúa la ÚLTIMA respuesta.
   El criterio automático es mínimo; la evaluación educativa manual va aparte (private/RISO_EVALUACION_MANUAL.md).
   «^nose\|» = dijo con honestidad que no sabe. */
module.exports = [
  // Seguimientos (contexto de la conversación)
  [['pasado de eat', 'y el participio?'], /eaten/i],
  [['como se dice cansado', 'y en ingles britanico?'], /tired|^nose\|/i],
  [['que significa however', 'dame otro ejemplo'], /however|ejemplo|^nose\|/i],
  [['como se dice trabajar', 'y en pasado?'], /worked/i],
  // Sinónimos y antónimos
  ['sinonimo de big', /large|huge|^nose\|/i],
  ['lo contrario de happy', /sad|unhappy|^nose\|/i],
  // Modismos y phrasal verbs
  ['que significa break a leg', /suerte|^nose\|/i],
  ['que significa give up', /rendirse|dejar|abandonar/i],
  ['que significa look after', /cuidar|^nose\|/i],
  // False friends
  ['actually significa actualmente', /en realidad|realmente|no/i],
  ['embarrassed es embarazada', /avergonzad|pregnant|no/i],
  // Contracciones
  ['que significa won\'t', /will not|no/i],
  ['que es la contraccion de they are', /they're/i],
  // Preguntas incompletas, errores múltiples e informal
  ['ingles cansado', /tired|^nose\|/i],
  ['k signifika tuf', /tough|dif[ií]cil|duro|^nose\|/i],
  ['oye q onda como digo q onda en ingles', /what's up|^nose\|/i],
  // Dinero, horas y fechas
  ['como se dice 2.50 dolares', /two dollars and fifty cents|two fifty/i],
  ['como se dice las 7 y media', /seven thirty|half past seven/i],
  ['como se dice 4 de julio', /fourth of july|july 4th|july fourth/i],
  // Diferencias entre palabras
  ['diferencia entre make y do', /make|do/i],
  ['diferencia entre say y tell', /say|tell|^nose\|/i],
  // Inglés laboral y para viajar
  ['como digo en una entrevista que soy responsable', /responsible|^nose\|/i],
  ['como pido una habitacion en un hotel', /room|^nose\|/i],
  // Herramientas de la academia
  ['donde veo mis palabras guardadas', /palabras|mis palabras|^nose\|/i]
];
