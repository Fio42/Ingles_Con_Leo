/* Batería 47 DEV (22 dic 2026): TIEMPOS VERBALES, los 12 más condicionales, pasiva y formas. Miembro. Formato de la 45. */
const L = 'local', NO = /^$/;
module.exports = [
  // Presente simple y continuo
  ['para que se usa el presente simple', /rutina|h[aá]bito/i, L], ['como niego en presente simple con she', /doesn'?t/i, L], ['como pregunto en presente simple', /\bdo\b[\s\S]*\bdoes\b/i, L],
  ['cuando se agrega es en vez de s', /(-|«)?es\b[\s\S]*(o|ch|sh|ss|x)/i, L], ['explicame el presente continuo', /am|is|are[\s\S]*ing/i, L], ['negativo del presente continuo', /(isn'?t|aren'?t|not)[\s\S]*ing/i, L],
  ['presente simple vs presente continuo', /rutina|h[aá]bito|siempre/i, L], ['que verbos no llevan ing', /know|like|want|estado/i, L], ['puedo usar el presente continuo para el futuro', /s[ií]|plan|tomorrow|futuro/i, L],
  // Pasado
  ['como se forma el pasado simple', /-?ed\b/i, L], ['negativo del pasado simple', /didn'?t/i, L], ['por que se dice did you go y no did you went', /base|did/i, L],
  ['cuando se duplica la consonante en pasado', /dobla|duplica|stopped|planned/i, L], ['como se pronuncia la ed final', /\/t\/|\/d\/|\/[ɪi]d\/|id\b/i, L], ['cuando uso was y were', /was[\s\S]*were/i, L],
  ['como se forma el pasado continuo', /(was|were)[\s\S]*ing/i, L], ['diferencia entre pasado simple y pasado continuo', /was|were/i, L], ['cuando uso while y when en pasado', /while[\s\S]*when|when[\s\S]*while/i, L],
  // Perfectos
  ['como se forma el presente perfecto', /(have|has)[\s\S]*participio/i, L], ['negativo del presente perfecto', /haven'?t|hasn'?t/i, L], ['presente perfecto vs pasado simple', /(termin|fecha|cu[aá]ndo|yesterday)/i, L],
  ['donde va already en la oracion', /already/i, L], ['diferencia entre already y yet', /already[\s\S]*yet|yet[\s\S]*already/i, L], ['cuando uso ever y never', /ever[\s\S]*never|never[\s\S]*ever/i, L],
  ['que es el presente perfecto continuo', /been[\s\S]*ing/i, L], ['que es el pasado perfecto', /\bhad\b/i, L], ['cuando uso el pasado perfecto', /\bhad\b/i, L], ['pasado perfecto continuo', /had been/i, L],
  // Futuro
  ['como se forma el futuro con will', /will/i, L], ['negativo de will', /won'?t|will not/i, L], ['como se usa going to', /(am|is|are) (\+ )?going to/i, L], ['que es el futuro continuo', /will be/i, L],
  ['que es el futuro perfecto', /will have/i, L], ['futuro perfecto continuo', /will have been/i, L],
  // Condicionales, pasiva, reportado
  ['que es el condicional cero', /siempre|general|verdad|hecho/i, L], ['que es el tercer condicional', /had[\s\S]*would have|would have[\s\S]*had/i, L], ['diferencia entre primer y segundo condicional', /will[\s\S]*would/i, L],
  ['por que se dice if I were you', /were/i, L], ['que es la voz pasiva', /(be|is|was)[\s\S]*participio|participio/i, L], ['que es el reported speech', /said|told|dijo/i, L],
  // Conjugación y formas
  ['conjuga el verbo go en pasado', /went/i, L], ['conjuga be en futuro', /will be/i, L], ['conjuga work en presente perfecto', /(have|has) worked/i, L], ['conjuga eat en presente continuo', /eating/i, L],
  ['pasado y participio de drive', /drove[\s\S]*driven/i, L], ['pasado de read', /\bread\b/i, L], ['pasado de put', /\bput\b/i, L], ['participio de forget', /forgotten/i, L], ['pasado de stop', /stopped/i, L], ['pasado de try', /tried/i, L],
  ['pasado de lie', /lay|lied/i, L], ['gerundio de lie', /lying/i, L], ['gerundio de make', /making/i, L], ['tercera persona de watch', /watches/i, L],
  // Reconocer el tiempo
  ['en que tiempo esta "she has eaten"', /presente perfecto/i, L], ['en que tiempo esta "they were playing"', /pasado continuo/i, L], ['que tiempo es "I will call you"', /futuro/i, L], ['que tiempo es "he had left"', /pasado perfecto/i, L],
  // Poner una frase en otro tiempo
  ['pon en pasado: I go to school', /I went to school/i, L], ['pasa a negativo: she works here', /she doesn'?t work here/i, L], ['convierte en pregunta: they live in Mexico', /do they live in mexico/i, L], ['pasa a futuro: I study English', /I will study English|I am going to study/i, L],
  ['pon en pasado: she is happy', /she was happy/i, L], ['convierte en pregunta: he can swim', /can he swim/i, L],
  // Seguimientos
  [['que es el pasado simple', 'y en negativo?'], /didn'?t/i, L], [['que es el futuro con will', 'y para preguntar?'], /will (you|she|he|they)/i, L], [['conjuga go en pasado', 'y en futuro?'], /will go/i, L]
];
