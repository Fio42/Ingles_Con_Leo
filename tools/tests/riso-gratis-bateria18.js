/* Batería 18 (8 dic 2026, entrenamiento): patrones del reservado 5 (frases compuestas con el diccionario, contracciones,
   abreviaturas, «¿cómo pregunto…?» nunca es Soporte, phrasal verbs nuevos). El reservado 5 no se toca. */
module.exports = [
  ['como digo que perdi mi cartera', /i lost my wallet|^nose\|/i],
  ['como digo que no encuentro mis lentes', /can'?t find my glasses|^nose\|/i],
  ['como digo que tengo una cita manana', /appointment|date/i],
  ['como pregunto si aceptan efectivo', /accept cash\?.*pay in cash/i],
  ['como pregunto si aceptan tarjetas', /accept cards\?.*pay with a card/i],
  ['como pregunto si tienen estacionamiento', /have a parking lot\?/i],
  ['como le digo a mi jefe que llego tarde', /late/i],
  ['es correcto decir it is o it\'s', /contracci|lo mismo|correctas/i],
  ['cual es la diferencia entre can\'t y cannot', /contracci|lo mismo|correctas/i],
  ['que significa btw', /by the way/i],
  ['que significa fyi', /for your information/i],
  [['que significa put off', 'dame otro ejemplo'], /meeting|homework|put off/i],
  ['que significa get along', /llevarse bien/i],
  ['como digo que necesito un dia libre', /day off/i],
  ['como pregunto cuanto cuesta el boleto', /how much|^nose\|/i]
];
