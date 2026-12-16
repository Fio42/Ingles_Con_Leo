/* Inglés con Leo — niveles.js (16 dic 2026)
   Copia mínima de LEVELS y LEVEL_META de data.js (menos de 1 KB) para las páginas que cargan data.js (1,1 MB) en
   diferido: miembros.html la usa para pintar el registro, el pago y la vista gratis sin esperar los bancos de ejercicios.
   Debe ser idéntica a data.js: lo comprueba tools/tests/niveles-sync.test.js. */
var LEVELS = ['principiante', 'facil', 'medio', 'avanzado'];
var LEVEL_META = {
  principiante: { label: 'Principiante', range: 'A0',    audioFolder: 'a0', desc: 'Lo más básico: saludos, números, colores y palabras simples.' },
  facil:    { label: 'Fácil',    range: 'A1–A2', audioFolder: 'a1', desc: 'Palabras y frases del día a día.' },
  medio:    { label: 'Medio',    range: 'B1–B2', audioFolder: 'b1', desc: 'Conversaciones más largas y matices.' },
  avanzado: { label: 'Avanzado', range: 'C1+',   audioFolder: 'c1', desc: 'Matices y precisión de nativo.' }
};
