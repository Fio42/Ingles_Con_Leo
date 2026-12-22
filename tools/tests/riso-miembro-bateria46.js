/* Batería 46 FINAL, A CIEGAS (22 dic 2026): MIEMBRO con Riso AI activo. Escrita a la vez que la 45, antes de cualquier cambio, y
   NO se usa para mejorar a Riso. Su primera corrida es el número honesto. Mismo formato que la 45. */
const NO = /^$/;
module.exports = [
  // ===== Conceptos, con las palabras de un alumno =====
  ['no entiendo cuando va them y cuando they', /\bthem\b[\s\S]*\bthey\b|\bthey\b[\s\S]*\bthem\b/i, 'local'],
  ['como niego con el verbo to be', /not|isn'?t|aren'?t/i, 'local'],
  ['cuando no se pone the', /general|\bthe\b/i, 'local'],
  ['diferencia entre my y mine', /\bmine\b/i, 'local'],
  ['como pregunto si hay algo en ingles', /is there|are there/i, 'local'],
  ['como digo que no puedo hacer algo', /can'?t|cannot/i, 'local'],
  ['por que se le pone s a los verbos con she', /tercera|he, she|\bs\b/i, 'local'],
  ['como hago negaciones en presente', /don'?t|doesn'?t/i, 'local'],
  ['se dice in monday o on monday', /on monday|\bon\b/i, 'local'],
  ['que quiere decir cada palabra wh', /what[\s\S]*where|where[\s\S]*what/i, 'local'],
  ['diferencia entre I work y I am working', /ahora|momento|rutina/i, 'local'],
  ['cuales verbos son irregulares en pasado', /irregular|went/i, 'local'],
  ['money va con much o con many', /much/i, 'local'],
  ['como digo el mas alto de la clase', /tallest/i, 'local'],
  ['como digo que voy a viajar mañana', /going to|will/i, 'local'],
  ['como doy un consejo en ingles', /should/i, 'local'],
  ['como digo estaba durmiendo cuando llamaste', /was sleeping/i, 'local'],
  ['diferencia entre I went y I have gone', /have|perfect/i, 'local'],
  ['cuando uso el condicional cero', /siempre|general|if/i, 'local'],
  ['como digo que antes fumaba y ya no', /used to/i, 'local'],
  ['diferencia entre since y for', /since[\s\S]*for|for[\s\S]*since/i, 'local'],
  // ===== Correcciones =====
  ['corrige "my brother work in a bank"', /works/i, 'local'], ['esta bien "she doesn\'t likes fish"', /doesn'?t like\b/i, 'local'],
  ['es correcto "I am here since monday"', /have been/i, 'local'], ['corrige "he is more tall than me"', /taller/i, 'local'],
  ['esta bien "how many money do you have"', /how much/i, 'local'], ['es correcto "an university"', /\ba university/i, 'local'],
  ['corrige "I will to call you"', /will call/i, 'local'], ['es correcto "they was tired"', /were/i, 'local'],
  ['esta bien "I use to play soccer when I was a kid"', /used to/i, 'local'], ['corrige "if I will have time I will go"', /if I have time/i, 'local'],
  ['es correcto "she has went home"', /gone/i, 'local'], ['corrige "you should to rest"', /should rest/i, 'local'],
  ['esta bien "I am going to the beach yesterday"', /went/i, 'local'], ['es correcto "explain me this"', /explain (this|it) to me/i, 'local'],
  // ===== Cálculo =====
  ['pasado de teach', /taught/i, 'local'], ['participio de break', /broken/i, 'local'], ['comparativo de bad', /worse/i, 'local'],
  ['superlativo de easy', /easiest/i, 'local'], ['plural de tooth', /teeth/i, 'local'], ['a o an honest man', /\ban honest/i, 'local'],
  ['como se dice 7:45', /quarter to eight|seven forty-five/i, 'local'], ['como se dice 2027', /twenty twenty-seven|two thousand twenty-seven/i, 'local'],
  ['gerundio de run', /running/i, 'local'], ['tercera persona de go', /goes/i, 'local'],
  // ===== Vocabulario =====
  ['como se dice tenedor', /fork/i, 'local'], ['que significa even though', /aunque|a pesar/i, 'local'], ['como se dice tengo frio', /cold/i, 'local'],
  ['que significa library', /biblioteca/i, 'local'], ['como se dice yo trabajo los sabados', /I work on saturdays/i, 'local'],
  ['como se pronuncia comfortable', /k[aʌ]m|kʌ/i, 'local'],
  // ===== Academia =====
  ['tienen algo de if', /condicional/i, 'local'], ['cuantas lecciones tiene el curso de futuro', /5|cinco/i, 'local'],
  ['puedo repetir la evaluacion', /s[ií]|repet|intent/i, 'local'], ['que nota necesito para la insignia', /80/i, 'local'],
  ['la constancia es oficial', /finalizaci|no es|oficial/i, 'local'], ['acabe el curso de presente perfecto y ahora cual', /condicional/i, 'local'],
  ['termine used to que hago', /practic|repas|felicid/i, 'local'], ['llevame al curso de should', /should/i, 'local'],
  ['necesito ejercicios de much y many', /much/i, 'local'], ['quiero practicar speaking', /speaking/i, 'local'],
  ['que me toca hoy', /practic|curso|hoy|siguiente|lecci/i, 'local'], ['en que me equivoco mas', /error|equivoc|tema|dato|practic/i, 'local'],
  // ===== Seguimientos =====
  [['cuando uso should', 'y en negativo?'], /shouldn'?t|should not/i, 'local'],
  [['pasado de eat', 'y el participio?'], /eaten/i, 'local'],
  [['comparativo de cheap', 'y el superlativo?'], /cheapest/i, 'local'],
  [['corrige "he don\'t know"', 'por que?'], /tercera|he|does/i, 'local'],
  [['hay curso de can', 'y de futuro?'], /futuro/i, 'local'],
  [['como se dice mesa', 'y silla?'], /chair/i, 'local'],
  // ===== Deben ir a la IA =====
  ['corrige mi texto: Last weekend me and my cousin was in the beach, we eat fish and we was very happy because the weather is good.', NO, 'ia'],
  ['como puedo pedir un aumento de sueldo en ingles sin sonar agresivo', NO, 'ia'],
  ['que quiere decir mi cliente con "I will take a rain check"', /otra ocasi|otro d[ií]a|aplaz/i, 'ia'],
  ['inventame un dialogo de dos lineas usando used to y ahora', NO, 'ia'],
  ['por que "I have been to Paris" y "I have gone to Paris" no significan lo mismo', /been[\s\S]*gone|gone[\s\S]*been/i, 'ia'],
  ['es mejor decir "I am sorry for the delay" o "thanks for your patience" con un cliente molesto', NO, 'ia']
];
