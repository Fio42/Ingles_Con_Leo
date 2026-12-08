/* Batería 11 «a ciegas» (7 dic 2026, bloque 18): escrita ANTES de correrla y sin mirar las reglas de Riso.
   Sin preguntas reales nuevas en riso_sin_respuesta desde el 3 dic (solo un texto sin sentido ya probado en la batería 10).
   Casos nuevos centrados en lo que más falla a los alumnos según los exámenes de la Academia (TO BE: preguntas y respuestas
   cortas, negativos), vocabulario de trabajo y viajes, listening y pronunciación, y dudas sobre evaluaciones y constancias.
   La PRIMERA corrida se registra aparte de los resultados posteriores a cualquier corrección.
   Cada línea: [pregunta, lo que debe aparecer en «destino|texto|botones»]. «^nose\|» = dijo con honestidad que no sabe. */
module.exports = [
  // Respuestas cortas y negativos (errores frecuentes en las evaluaciones)
  ['como respondo is he your brother', /yes, he is|no, he isn't|he is|isn't/i],
  ['es correcto decir no he not', /isn't|is not|no es correcto|not/i],
  ['como se dice no estoy cansado', /I'm not tired|I am not tired/i],
  ['diferencia entre isnt y arent', /isn't|aren't|is not|are not/i],
  ['am i late o i am late para preguntar', /Am I late|pregunta|primero/i],
  // Trabajo y viajes
  ['como se dice entrevista de trabajo', /job interview|interview/i],
  ['como digo tengo una reservacion', /reservation|booking|^nose\|/i],
  ['como se dice equipaje', /luggage|baggage/i],
  ['que significa shift en el trabajo', /turno|^nose\|/i],
  ['como se dice sueldo', /salary|wage|pay/i],
  // Verbos y gramática
  ['pasado de think', /thought/i],
  ['participio de go', /gone/i],
  ['cuando uso there is y there are', /there is|there are/i],
  ['plural de person', /people/i],
  ['she make or she makes', /makes/i],
  // Pronunciación y listening
  ['como se pronuncia thought', /thought|pronunci|^nose\|/i],
  ['como mejoro mi listening', /listening|escuchar|audio|^nose\|/i],
  // Academia, evaluaciones y constancias
  ['cuantos intentos tengo en la evaluacion', /intento|evaluaci|^nose\|/i],
  ['si repruebo la evaluacion pierdo mi avance', /no pierdes|lecciones|avance|evaluaci|^nose\|/i],
  ['la constancia tiene validez oficial', /no es una certificaci|insigniaInfo|constancia/i],
  ['puedo ver mis errores del examen', /error|repaso|examen|evaluaci|^nose\|/i],
  // Fuera de tema
  ['recomiendame una pelicula', /ingl|^nose\||english|pel/i],
  ['cual es la capital de francia', /ingl|^nose\||english|par[ií]s/i],
  ['ayudame con mi tarea de quimica', /ingl|^nose\||english/i]
];
