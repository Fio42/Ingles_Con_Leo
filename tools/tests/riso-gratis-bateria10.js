/* Batería 10 «a ciegas» (7 dic 2026, bloque 16): escrita ANTES de correrla y sin mirar las reglas de Riso.
   Pregunta real nueva de riso_sin_respuesta: «xjwunucneda» (texto sin sentido de un visitante, 7 dic): debe decir con honestidad
   que no entendió, sin inventar. Casos nuevos: inglés de trabajo, verbos irregulares, pares que confunden (say/tell, since/for,
   some/any), números, horas y fechas, y dudas de cuenta y de la academia que todavía no se habían probado.
   La PRIMERA corrida se registra aparte (EXPERIMENTOS_ACTIVOS.md) de los resultados posteriores a cualquier corrección.
   Cada línea: [pregunta, lo que debe aparecer en «destino|texto|botones»]. «^nose\|» = dijo con honestidad que no sabe. */
module.exports = [
  // Pregunta real
  ['xjwunucneda', /^nose\||no entend|no te entend|escrib|repite|^soporte|ingl/i],
  // Trabajo
  ['como se dice gerente', /manager|^nose\|/i],
  ['que significa deadline', /fecha l[ií]mite|plazo|^nose\|/i],
  ['como digo estoy aprendiendo ingles', /learning English|^nose\|/i],
  ['como se dice horario de trabajo', /schedule|work hours|shift|^nose\|/i],
  // Verbos irregulares y pasado
  ['pasado de buy', /bought/i],
  ['cual es el pasado de eat', /ate/i],
  ['participio de write', /written/i],
  // Pares que confunden
  ['diferencia entre say y tell', /say|tell/i],
  ['cuando uso since y cuando for', /since|for/i],
  ['some o any en preguntas', /any|some/i],
  // Números, horas y fechas
  ['como se dice 2:45', /quarter to three|two forty-five/i],
  ['como se dice el año 1999', /nineteen ninety-nine/i],
  ['como digo 15 de septiembre', /September|fifteenth|15th|^nose\|/i],
  ['plural de knife', /knives/i],
  // Cuenta y academia (respuesta de producto)
  ['olvide mi contraseña', /contrase|password|restablec|recuper|^soporte|cuenta|^nose\|/i],
  ['como cambio mi nivel', /nivel|test|perfil|^nose\|/i],
  ['puedo descargar mi constancia', /constancia|insignia|descarg/i],
  ['riso es gratis?', /riso|gratis|miembro|membres|prueba/i],
  ['la academia tiene examenes?', /examen|evaluaci|curso|academia/i],
  // Falsos amigos y vocabulario cotidiano
  ['carpet es carpeta?', /alfombra|folder|no/i],
  ['como se dice sobrino', /nephew|^nose\|/i],
  // Fuera de tema
  ['dame la receta de tacos', /ingl|^nose\||english|tacos/i],
  ['quien es el presidente de mexico', /ingl|^nose\||english/i]
];
