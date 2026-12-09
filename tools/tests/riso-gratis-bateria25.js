/* Batería 25 (9 dic 2026, mañana): oraciones en inglés que antes caían en la ayuda de la academia («i am waiting for you» -> Lectura)
   y el presente continuo. Escrita junto con la corrección: es regresión, no medición a ciegas. */
module.exports = [
  ['i am waiting for you', /te estoy esperando/i],
  ['que significa i am waiting for you', /te estoy esperando/i],
  ['i am reading a book', /leyendo un libro/i],
  ['i am writing a letter', /escribiendo una carta/i],
  ['im listening', /escuchando/i],
  ['i love speaking english', /^(?!practice_)/i],
  ['quiero practicar listening', /Listening/],
  ['como funciona lectura', /practice_reading/],
  ['she is cooking pasta', /cocinando/i],
  ['he are waiting', /is waiting/i],
];
