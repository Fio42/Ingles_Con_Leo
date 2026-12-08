/* Batería 15 a ciegas (8 dic 2026): escrita ANTES de correrla. Conversaciones de 3 turnos con cambios de tema, ambigüedad,
   inglés británico/americano, inglés profesional, phrasal verbs y preguntas mal escritas. Se califica también a mano.
   «^nose\|» = no sabe (honesto, pero no cuenta como acierto educativo en la rúbrica manual). */
module.exports = [
  [['como se dice tienda', 'y en ingles britanico?', 'y supermercado?'], /supermarket|grocery|^nose\|/i],
  [['pasado de take', 'y el participio?', 'dame un ejemplo'], /taken|ejemplo|^nose\|/i],
  [['que significa give up', 'y look for?'], /buscar|^nose\|/i],
  [['diferencia entre much y many', 'como se dice cuanto cuesta'], /how much/i],
  [['como digo que tengo una entrevista', 'y como digo que soy puntual'], /punctual|on time|^nose\|/i],
  ['que significa pick up', /recoger|levantar|^nose\|/i],
  ['que significa run out of', /acabar|quedarse sin|^nose\|/i],
  ['como se dice camion en ingles britanico', /lorry|truck|^nose\|/i],
  ['cual es correcto i have 25 years o i am 25 years old', /i am 25|i'm 25|years old/i],
  ['como saludo en un correo formal', /dear|^nose\|/i],
  ['como digo que estoy disponible el lunes', /available|^nose\|/i],
  ['como se dice reunion', /meeting/i],
  ['k es un phrasal verb', /phrasal|verbo|^nose\|/i],
  ['bank significa banco de sentarse?', /bench|no|^nose\|/i],
  ['como se escribe 12:45 en ingles', /twelve forty-five|quarter to one/i],
  ['como digo que no estoy de acuerdo', /disagree|don't agree|^nose\|/i]
];
