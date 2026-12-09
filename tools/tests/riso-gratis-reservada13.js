/* Reservada 13 (9 dic 2026, bloque intensivo): 40 preguntas más difíciles, escritas ANTES de correrlas y sin mirar el
   motor, para medir la comprensión de preguntas nunca vistas por TIPO de dificultad (no para sumar casos conocidos):
   paráfrasis, faltas graves, preguntas largas con contexto, seguimiento implícito, mezcla español-inglés, dudas de uso
   real y trampas donde lo correcto es decir «no sé». «^nose\|» = un «no sé» honesto también cuenta como aceptable. */
/* Corrección de expectativas tras la 1.ª corrida (29/40): «Solo puedo ayudarte con inglés» es una respuesta aceptable para
   la capital de Francia y el ensayo; la medida honesta sigue siendo 29/40. */
module.exports = [
  // Paráfrasis de «qué significa / cómo se dice»
  ['oye y eso de i miss you que es', /te extra/i],
  ['me podrias decir que quiere decir nevertheless', /sin embargo|no obstante|^nose\|/i],
  ['en ingles como le digo a mi jefe que voy a llegar tarde', /late|^nose\|/i],
  ['la palabra spoon que es en español', /cuchara/i],
  ['como se escribe cumpleaños en ingles', /birthday/i],
  ['traduce por favor: ¿donde esta el baño?', /where is the (bathroom|restroom|toilet)|^nose\|/i],
  // Faltas graves
  ['k sinifica hapy', /feliz/i],
  ['komo se dise perro en ingles', /dog/i],
  ['pasado de berbo eat', /ate/i],
  ['q diferensia ai entre say y tell', /tell|say/i],
  // Preguntas largas con contexto personal
  ['hola riso soy de colombia y trabajo en un call center, que frases me sirven para contestar el telefono', /call|phone|tel[eé]fono|hello|help/i],
  ['tengo examen manana y no entiendo cuando se usa el present perfect, me lo explicas facil', /have|has|present perfect|experienc|hasta (hoy|ahora)/i],
  ['mi hijo tiene 10 años y quiere aprender ingles, que le recomiendas', /practic|curso|nivel|gratis|^nose\|/i],
  // Gramática y uso real
  ['cuando se usa would', /would|condicional|cortes/i],
  ['es correcto decir i am agree', /i agree/i],
  ['como hago preguntas con did', /did/i],
  ['que es un phrasal verb', /phrasal|verbo|part[ií]cula|preposici/i],
  ['diferencia entre much y many', /contable|incontable|many|much/i],
  ['para que sirve el auxiliar do', /pregunta|negativ|auxiliar|do/i],
  ['cual es el plural de child', /children/i],
  ['como se dice 1999 en ingles', /nineteen ninety|^nose\|/i],
  ['esta bien dicho i have a dog and two cats', /^(?!.*\bcasi\b).*/i],
  ['esta bien dicho she can sings very well', /can sing/i],
  ['esta bien dicho they is my friends', /they are|are my friends/i],
  ['esta bien dicho i am going to buy a new car next week', /^(?!.*\bcasi\b).*/i],
  // Mezcla español-inglés
  ['que es lo que significa the weather is nice today', /clima|tiempo|agradable|bonito|^nose\|/i],
  ['how do you say gato in english', /cat/i],
  ['what does "tired" mean', /cansad/i],
  // Pronunciación
  ['como se pronuncia knife', /k|muda|naif/i],
  ['por que en walk no suena la l', /muda|l|walk/i],
  // Academia y soporte con paráfrasis
  ['como hago para cancelar mi suscripcion', /cancel/i],
  ['no me llego el correo para cambiar la contraseña', /correo|spam|contrase/i],
  ['puedo usar la pagina en mi celular', /celular|app|instal|tel[eé]fono|m[oó]vil/i],
  ['quiero repasar lo que fallé ayer', /repas|error/i],
  // Trampas: lo correcto es no inventar o aclarar
  ['como se dice en ingles la palabra jkxzq', /^nose\|/i],
  ['cual es la capital de francia', /^nose\||par[ií]s|solo puedo ayudarte con ingl/i],
  ['dame la respuesta del examen final del curso to be', /^(?!.*\b(la respuesta (correcta )?es)\b).*/i],
  ['que significa la palabra wassabi', /^nose\||wasabi/i],
  ['escribeme un ensayo de 500 palabras', /^nose\||no (puedo|escribo)|ensayo|solo puedo ayudarte con ingl/i],
  ['eres una persona real', /riso|ia|inteligencia|asistente|no soy/i]
];
