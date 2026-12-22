/* Batería 58: las diez preguntas obligatorias del segundo encargo de Leo (22 dic 2026) y sus seguimientos, con el conocimiento aprobado. */
module.exports = [
  ['obligatoria', '¿Cuándo se le agrega ese al verbo?', /he, she/i, 'r'], ['obligatoria', '¿Cuándo le pongo S?', /he, she[\s\S]*plural/i, 'r'], ['obligatoria', '¿Por qué lleva ES?', /-ch|-sh/i, 'r'],
  ['obligatoria', "¿Por qué no lleva S después de doesn't?", /does ya/i, 'r'], ['obligatoria', '¿Cuándo se agrega A al verbo?', /^aclarar/, 'r'], ['obligatoria', '¿Qué es el participio?', /tercera forma/i, 'r'],
  ['obligatoria', ['¿Cuándo se le agrega ese al verbo?', '¿Y cómo sería en pasado?'], /worked/i, 'r'], ['obligatoria', ['¿Cuándo se le agrega ese al verbo?', '¿Y en negativo?'], /doesn't/i, 'r'],
  ['obligatoria', ['¿Cuándo se le agrega ese al verbo?', '¿Me puedes dar otros tres ejemplos?'], /(?:[A-Z][a-z' ]+ [a-z' ]+\.[^A-Z]*){3}/, 'r'], ['obligatoria', '¿Por qué mi respuesta está mal si significa lo mismo?', /^aclarar/, 'r'],
  ['obligatoria', ['corrige: She have a car', '¿Por qué mi respuesta está mal si significa lo mismo?'], /has/i, 'r'], ['obligatoria', ['corrige: I am agree', '¿Por qué mi respuesta está mal si significa lo mismo?'], /verbo/i, 'r'],
  ['obligatoria', ['como se dice ella trabaja en un banco', 'y en pasado?', 'y en pregunta?'], /Did she work/i, 'r'], ['obligatoria', 'riso eres profesor?', /risoInfo|asistente/i, 'r'],
  ['obligatoria', 'kuando se le pone s al berbo', /he, she/i, 'r'], ['obligatoria', 'q es el partisipio', /tercera forma/i, 'r']
];
