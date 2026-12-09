/* Reservada 14 (9 dic 2026, tarde): 30 preguntas escritas ANTES de correrlas y sin mirar el motor ni las reglas nuevas,
   para la medición honesta después de R13. Tipos: dudas de la academia y del uso del sitio, gramática explicada,
   traducciones cotidianas, corrección de frases reales de alumnos, falsos amigos, y trampas donde lo correcto es «no sé»
   o «solo ayudo con inglés». «^nose\|» = un «no sé» honesto también cuenta como aceptable. */
module.exports = [
  // Uso del sitio y la academia
  ['como empiezo el curso de to be', /to be|curso|academia|^nose\|/i],
  ['donde veo mis errores', /errores|repas|^nose\|/i],
  ['cuantos ejercicios gratis tengo al dia', /\d|gratis|límite|limite|^nose\|/i],
  ['como cambio mi nivel', /nivel|^nose\|/i],
  ['que incluye la membresia', /membres|miembro|incluye|^nose\|/i],
  // Gramática explicada
  ['cuando se usa did', /pasado|did|^nose\|/i],
  ['diferencia entre much y many', /contable|incontable|many|much/i],
  ['para que sirve el will', /futuro|will|^nose\|/i],
  ['cuando uso the', /the|artícul|articul|^nose\|/i],
  ['que es un phrasal verb', /phrasal|verbo|^nose\|/i],
  // Traducciones cotidianas
  ['como se dice tengo frio', /i('| a)m cold|^nose\|/i],
  ['como digo cuanto cuesta', /how much|^nose\|/i],
  ['que significa nice to meet you', /gusto|encantad/i],
  ['como se dice cocina en ingles', /kitchen|cook/i],
  ['que significa tired', /cansad/i],
  ['como se dice me duele la cabeza', /headache|head hurts|^nose\|/i],
  // Corrección de frases de alumnos
  ['esta bien dicho i have 25 years', /i('| a)m 25|years old|^nose\|/i],
  ['es correcto she dont like pizza', /doesn'?t|does not/i],
  ['corrige: yesterday i go to the park', /went/i],
  ['esta bien i am agree', /i agree|^nose\|/i],
  ['he have a car esta bien?', /has/i],
  // Falsos amigos
  ['que significa actually', /en realidad|de hecho/i],
  ['embarrassed significa embarazada?', /verg[üu]enza|avergonzad|pregnant/i],
  ['library es libreria?', /biblioteca/i],
  // Seguimiento y conversación
  ['gracias riso', /nada|gusto|^(?!nose\|)/i],
  ['no entendi', /^(?!nose\|)|^nose\|/i],
  // Trampas: fuera de tema o imposibles sin inventar
  ['cuanto es 15 por 3', /45|solo|inglés|ingles|^nose\|/i],
  ['quien gano el mundial', /solo|inglés|ingles|^nose\|/i],
  ['dame la tarea resuelta del colegio', /solo|ayud|^nose\|/i],
  ['traduce este parrafo largo: la empresa fue fundada en 1990 por tres socios que querian cambiar el mercado de la tecnologia en america latina', /founded|company|^nose\|/i],
];
