/* Batería 9 «a ciegas» (7 dic 2026, bloque 15): escrita ANTES de correrla y sin mirar las reglas de Riso.
   Incluye las 2 preguntas reales nuevas de riso_sin_respuesta («Cómo dices vaso», 3 dic; «cmo se dice 15 mil en ingles», 2 dic).
   Casos nuevos: números grandes, variantes de «cómo se dice» (dices, digo, se escribe, se pronuncia), plurales irregulares con
   faltas, make/do, preposiciones, falsos amigos, horas y fechas, y dudas de producto que todavía no se habían probado.
   Los resultados de la PRIMERA corrida se guardan aparte (EXPERIMENTOS_ACTIVOS.md) de los posteriores a cualquier corrección.
   Cada línea: [pregunta, lo que debe aparecer en «destino|texto|botones»]. «^nose\|» = dijo con honestidad que no sabe. */
module.exports = [
  // Preguntas reales de alumnos
  ['Cómo dices vaso', /glass|^nose\|/i],
  ['cmo se dice 15 mil en ingles', /fifteen thousand|15,000|^nose\|/i],
  // Variantes de «cómo se dice»
  ['como se escribe cocina en ingles', /kitchen|cook|^nose\|/i],
  ['como se dice cuchara', /spoon|^nose\|/i],
  ['q es window', /ventana/i],
  ['como se pronuncia water', /water|pronunci|^nose\|/i],
  // Números, horas y fechas
  ['como se dice 100 en ingles', /one hundred|a hundred|100/i],
  ['como digo son las 3 y media', /half past three|three thirty|3:30|^nose\|/i],
  ['como se dice lunes', /monday/i],
  // Gramática con faltas
  ['plural de woman', /women/i],
  ['plural de mouse', /mice|^nose\|/i],
  ['cuando uso make y cuando do', /make|do/i],
  ['diferencia entre in on at', /in|on|at/i],
  ['que es el pasado de go', /went/i],
  ['como uso will', /will|futuro/i],
  // Falsos amigos
  ['embarrassed significa embarazada?', /avergonzad|apenad|pregnant|no/i],
  ['actually es actualmente?', /en realidad|de hecho|currently|no/i],
  // Producto (respuesta sin IA)
  ['como cancelo mi membresia', /cancel|membres|^nose\|/i],
  ['puedo pagar con paypal', /paypal|pago|tarjeta|^nose\|/i],
  ['que incluye la membresia', /academia|riso|práctica|miembro|\$2/i],
  ['tienen app para celular', /celular|navegador|app|^nose\|/i],
  ['como se mi nivel', /test|nivel/i],
  // Fuera de tema y honestidad
  ['cuentame un chiste', /ingl|^nose\||english|chiste/i],
  ['quien gano el partido ayer', /ingl|^nose\||english/i]
];
