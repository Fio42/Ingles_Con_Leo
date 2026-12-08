/* Batería 12 «a ciegas» (7 dic 2026, bloque 19): escrita ANTES de correrla y sin mirar las reglas de Riso.
   Sin preguntas reales nuevas en riso_sin_respuesta desde el 3 dic (solo «xjwunucneda» y «cómo se dice vaso», ya cubierto).
   Objetivo pedido por Leo: entender qué tipos de pregunta le cuestan a Riso. Por eso cada bloque es un TIPO:
   preguntas naturales (sin «cómo se dice»), errores ortográficos, errores típicos de hispanohablantes, respuestas
   alternativas, variedades del inglés, dificultades reales de los alumnos, dudas del sitio y fuera de tema.
   La PRIMERA corrida se registra aparte de los resultados posteriores a cualquier corrección.
   Cada línea: [pregunta, lo que debe aparecer en «destino|texto|botones»]. «^nose\|» = dijo con honestidad que no sabe. */
module.exports = [
  // Preguntas naturales (sin la fórmula «cómo se dice»)
  ['oye y como le digo a alguien que llegue tarde', /late|^nose\|/i],
  ['necesito decir que estoy buscando trabajo', /looking for a job|job|^nose\|/i],
  ['quiero pedir la cuenta en un restaurante', /check|bill|^nose\|/i],
  // Errores ortográficos
  ['como se dise cumpleaños', /birthday/i],
  ['pasdo de buy', /bought/i],
  ['q significa nevertheless', /sin embargo|no obstante|^nose\|/i],
  ['komo se dice mesero', /waiter|server/i],
  // Errores típicos de hispanohablantes
  ['esta bien decir i have 25 years', /I'm 25|I am 25|years old/i],
  ['se dice people is o people are', /people are/i],
  ['esta bien she dont like coffee', /doesn't|does not/i],
  ['puedo decir i am agree', /I agree/i],
  ['se dice in monday o on monday', /on monday/i],
  // Respuestas alternativas
  ['otra forma de decir thank you', /thanks|appreciate|^nose\|/i],
  ['como se dice de nada', /you're welcome|no problem|welcome/i],
  // Variedades del inglés
  ['elevator o lift cual es correcto', /elevator|lift|brit|american|^nose\|/i],
  ['se escribe color o colour', /color|colour|^nose\|/i],
  ['que significa have got', /have|tener|^nose\|/i],
  // Dificultades reales de los alumnos
  ['diferencia entre do y make', /do|make/i],
  ['cuando uso did', /did|pasado/i],
  ['pasado de bring', /brought/i],
  // Academia y sitio
  ['cuantos ejercicios gratis tengo al dia', /\b3\b|\b6\b|ejercicio/i],
  ['la constancia me sirve para el trabajo', /no es una certificaci|constancia|oficial/i],
  // Fuera de tema
  ['cuanto es 25 por 4', /ingl|^nose\||english|100/i],
  ['dime un chiste', /ingl|^nose\||english|chiste/i]
];
