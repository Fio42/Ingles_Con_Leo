/* Batería 19 (9 dic 2026): «quiero seguir practicando X» (pedido de Leo: su mamá terminó el curso de to be y quiere seguir).
   Riso debe llevar a la práctica de ESE tema o habilidad, y tras terminar un curso, proponer el siguiente. Las quejas
   por el límite diario siguen yendo al límite. Escrita al corregir el fallo (no es a ciegas). */
module.exports = [
  ['mi mamá terminó el curso de to be y quiere seguir practicando to be', /^tema.*Practicar Verbo to be.*Siguiente curso: Artículos/],
  ['cómo le hago para seguir practicando el to be', /^tema.*Practicar Verbo to be/],
  ['quiero seguir practicando to be', /^tema.*Practicar Verbo to be/],
  ['ya termine el curso de pasado simple, quiero practicar mas', /^tema.*Practicar Pasado simple.*Siguiente curso/],
  ['quiero mas ejercicios de there is there are', /^tema.*Practicar There is/],
  ['necesito practicar los comparativos', /^tema.*Practicar Comparativos/],
  ['quiero repasar los posesivos', /^tema.*Practicar Posesivos/],
  ['quiero seguir practicando listening', /^tema.*Practicar Listening/],
  ['acabe el curso de can, que sigue', /^tema.*Siguiente curso: Presente simple/],
  ['termine el curso de presente continuo que sigue', /^tema.*Presente continuo.*Siguiente curso: PASADO SIMPLE/],
  ['ya no puedo seguir practicando', /^limits/],
  ['cuantos ejercicios gratis tengo', /^limits/],
  ['tienen ejercicios de listening', /^practice/],
  ['como se dice practicar en ingles', /practice/i]
];
