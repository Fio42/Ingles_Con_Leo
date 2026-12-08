/* CONJUNTO RESERVADO 2 (8 dic 2026, escrito a ciegas antes de correrlo). NO se usa para ajustar a Riso.
   Mismas reglas que el reservado 1: si algo falla, se arregla el PATRÓN con baterías normales; esta lista no se edita.
   Cubre: errores de escritura, palabras escritas de oído, seguimientos con referencia («y en pasado?», «otro ejemplo»),
   cambios de tema, ambigüedad, inglés de trabajo, británico/estadounidense, phrasal verbs, modismos y gramática.
   «^nose\|» = no sabe con honestidad: NO cuenta como respuesta educativa correcta en la rúbrica manual. */
module.exports = [
  // seguimientos y referencias
  [['como se dice correr', 'y en pasado?'], /\bran\b/i],
  [['que significa look for', 'dame un ejemplo'], /look(?:ing|s|ed)? for/i],
  [['como se dice cuchara', 'y tenedor?'], /fork/i],
  [['pasado de write', 'y el participio?'], /written/i],
  [['como se dice estoy cansado', 'y como digo que estoy muy cansado?'], /very tired|exhausted|so tired|^nose\|/i],
  [['diferencia entre say y tell', 'como se dice ella me dijo la verdad'], /told me the truth|^nose\|/i],
  // estilo real (faltas, sin acentos, de oído)
  ['ke significa wachar', /watch|^nose\|/i],
  ['como se escrive cumpleaños en ingles', /birthday/i],
  ['q es el bervo to be', /\bam\b|\bis\b|\bare\b/i],
  ['nececito decir q tengo hambre', /hungry/i],
  ['como se pronunsia the', /th|^nose\|/i],
  // vocabulario, phrasal verbs y modismos
  ['que significa give up', /rendirse|dejar|^nose\|/i],
  ['que significa break a leg', /suerte|^nose\|/i],
  ['sinonimo de happy', /glad|cheerful|joyful|pleased|^nose\|/i],
  ['lo contrario de early', /late/i],
  // británico/estadounidense y trabajo
  ['como se dice departamento en ingles britanico', /flat/i],
  ['como digo en una entrevista que soy responsable', /responsible|reliable|^nose\|/i],
  ['como contesto el telefono en el trabajo en ingles', /good (?:morning|afternoon)|speaking|how (?:can|may) i help|^nose\|/i],
  // gramática
  ['cuando uso a y cuando an', /\ban\b.*vocal|vowel|sonido|^nose\|/i],
  ['es correcto decir she dont like', /doesn'?t|does not/i],
  ['como hago una pregunta en pasado', /\bdid\b/i],
  // números, horas y dinero
  ['como se dice 45 dolares', /forty-five dollars/i],
  ['como se dice son las 7 y media', /seven thirty|half past seven/i],
  // ambigüedad: debe ofrecer posibilidades o pedir contexto
  ['como se dice banco', /bank|bench|^nose\|/i]
];
