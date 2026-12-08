/* Batería 14 (8 dic 2026): valida los PATRONES generales detectados con el conjunto reservado 1, con frases DISTINTAS
   (el conjunto reservado no se toca). Seguimientos «y de X», «cómo digo que...», frases de supervivencia, años, situaciones. */
module.exports = [
  [['pasado de eat', 'y de drink?'], /drank/i],
  [['pasado de write', 'y del verbo read?'], /read/i],
  ['necesito decir que no hablo mucho ingles', /don't speak much english|english isn't/i],
  ['como le explico a alguien que estoy perdida', /i'm lost/i],
  ['k digo si no entiendo lo q me dicen... como digo q no entiendo', /don't understand/i],
  ['como digo que me puede ayudar', /help me/i],
  ['como digo q voy a llegar tarde al trabajo', /late|^nose\|/i],
  ['en que año naciste se dice 1987 el año como', /nineteen eighty-seven/i],
  ['como se dice en el año 2008', /two thousand eight/i],
  ['como pido el menu en un restaurante', /menu/i],
  ['como pregunto donde esta mi puerta en el aeropuerto', /gate/i],
  ['como digo que estoy enfermo', /sick|ill/i]
];
