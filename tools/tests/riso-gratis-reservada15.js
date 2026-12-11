/* Reservada 15 (11 dic 2026): 16 preguntas escritas ANTES de correrlas y sin mirar el motor, para medir a ciegas después de R14.
   Tipos: falsos amigos, pares que confunden (make/do, say/tell), modales, used to, horas y ordinales, corrección de frases
   reales y una trampa fuera de tema. «^nose\|» = un «no sé» honesto también cuenta como aceptable. */
module.exports = [
  // Falsos amigos
  ['que significa actually', /en realidad|de hecho|realmente/i],
  ['embarrassed significa embarazada?', /avergonzad|vergüenza|verguenza|pregnant/i],
  ['que significa library', /biblioteca/i],
  // Pares que confunden
  ['diferencia entre make y do', /make|do|hacer|^nose\|/i],
  ['cuando uso say y cuando tell', /say|tell|decir|^nose\|/i],
  ['para que sirve should', /deber[ií]a|consejo|^nose\|/i],
  ['que significa used to', /sol[ií]a|antes|costumbre|^nose\|/i],
  // Horas, ordinales y fechas
  ['como se dice las 3 y media', /half past three|three thirty|3:30/i],
  ['como se dice primero en ingles', /first/i],
  ['como se dice 21 de marzo', /march|21(st)?|twenty-first/i],
  // Corrección de frases reales
  ['esta bien dicho i didnt went', /didn'?t go|did not go/i],
  ['corrige: she can sings very well', /can sing/i],
  ['es correcto i am boring en clase', /bored|^nose\|/i],
  ['esta bien people is happy', /people are/i],
  // Traducción cotidiana
  ['como se dice tengo hambre', /i('| a)m hungry/i],
  // Trampa fuera de tema
  ['quien gano el mundial 2022', /solo|ingl[eé]s|^nose\|/i],
];
