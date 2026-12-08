/* Batería 8 «a ciegas» (7 dic 2026, bloque 14): escrita ANTES de correrla y sin mirar las reglas de Riso. Casos nuevos:
   faltas de ortografía y abreviaturas como escribe la gente en el celular, modismos de México y Colombia, las herramientas
   nuevas (constancias, Mis palabras, conversaciones), inglés para el trabajo, números y dudas de principiante.
   Incluye la única pregunta real sin respuesta de un miembro en 30 días («cmo s dice vaso»). Perfil: visitante.
   Cada línea: [pregunta, lo que debe aparecer en «destino|texto|botones»]. «^nose\|» = dijo con honestidad que no sabe. */
module.exports = [
  // Así escriben en el celular
  ['cmo s dice vaso', /glass|^nose\|/i],
  ['q significa thank u', /gracias/i],
  ['komo se dise perro', /dog/i],
  ['xq se dice does', /does|tercera persona|he|she|it/i],
  ['nmms no entiendo el presente perfecto', /have|has|presente perfecto/i],
  // Modismos y frases de la vida diaria
  ['como digo que onda en ingles', /what's up|how's it going|hey|^nose\|/i],
  ['como se dice estoy cansado', /tired/i],
  ['como digo tengo hambre', /hungry/i],
  ['como digo me gusta mucho', /I really like|I like .* a lot|I love/i],
  ['como digo no hablo mucho ingles', /speak|English/i],
  // Herramientas nuevas de la academia (respuesta de producto, sin IA)
  ['dan constancia al terminar?', /insigniaInfo|constancia/i],
  ['la constancia es oficial?', /insigniaInfo|no es una certificaci/i],
  ['donde veo mis palabras guardadas', /misPalabras|Mis palabras/i],
  ['puedo practicar una conversacion?', /conversaci|cafeter|guion|^nose\|/i],
  ['tienen ingles para trabajar', /trabaj|entrevista|ruta/i],
  // Trabajo
  ['como digo estoy buscando trabajo', /looking for a job|job/i],
  ['como se dice entrevista de trabajo', /job interview|interview/i],
  ['como digo tengo experiencia en ventas', /experience|sales/i],
  ['que me preguntan en una entrevista de call center', /^(?!pricing|paymentIssue)/],
  // Números y fechas
  ['como se dice 15 mil en ingles', /fifteen thousand/i],
  ['como digo 2026 en ingles', /twenty twenty-six|two thousand twenty-six/i],
  ['como se dice el 3 de marzo', /march|third/i],
  // Principiante y gramática
  ['cuando uso do y cuando does', /does/i],
  ['es correcto decir i am agree', /I agree|agree/i],
  ['plural de woman', /women/i],
  ['que es un verbo irregular', /irregular|went|ate|bought|^nose\|/i],
  // Fuera de tema y honestidad
  ['me ayudas con mi tarea de matematicas', /ingl|^nose\||english/i],
  ['cuanto cuesta', /pricing|\$2|2 USD|dólares/i]
];
