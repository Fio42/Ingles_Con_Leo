/* Batería 17 (8 dic 2026, entrenamiento): frases de situación unidas con «y»/«pero» y «¿cómo pregunto…?».
   Patrón sacado de la primera medición del reservado 4 (el reservado 4 NO se toca). */
module.exports = [
  ['como digo que no me siento bien y no puedo ir hoy', /don'?t feel well and i can'?t go today/i],
  ['como digo que tengo fiebre y me duele la cabeza', /fever and i have a headache/i],
  ['como digo estoy perdido y necesito ayuda', /lost and i need help/i],
  ['como pregunto a que hora cierran', /what time do you close/i],
  ['como le pregunto a alguien donde esta la salida', /where is the exit/i],
  ['como se pregunta cuanto cuesta esto', /how much is this/i],
  ['como digo que no entiendo pero necesito ayuda', /don'?t understand, but i need help/i],
  ['como digo que estoy enferma', /sick|ill/i],
  ['como se pronuncia listen', /la t no se pronuncia|^nose\|/i],
  ['como se pronuncia knife', /la k no se pronuncia|^nose\|/i],
  [['como se dice gato', 'dame un ejemplo'], /\bcats?\b.*\./i],
  [['como se dice paraguas', 'otro ejemplo'], /umbrella/i],
  ['cuando uso fewer y cuando less', /contables|fewer/i],
  ['explicame since y for', /since|for/i]
];
