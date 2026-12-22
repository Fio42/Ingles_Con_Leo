/* Batería 48 DEV (22 dic 2026): REGLAS GRAMATICALES fuera de los tiempos. Miembro. Formato de la 45. */
const L = 'local';
module.exports = [
  // Artículos, plurales, sustantivos
  ['cuando se usa the', /espec[ií]f|conocid|el, la|sabe/i, L], ['se dice the life is beautiful', /life is beautiful/i, L], ['cuales son los plurales irregulares', /children|men|feet/i, L], ['plural de city', /cities/i, L],
  ['plural de knife', /knives/i, L], ['plural de fish', /fish/i, L], ['advice es contable', /incontable|no se cuenta|advice/i, L], ['se dice furnitures', /furniture\b/i, L], ['homework es contable o incontable', /incontable|no se cuenta/i, L],
  // Pronombres y posesivos
  ['diferencia entre I y me', /\bme\b[\s\S]*(objeto|despu[eé]s|acci[oó]n)|(sujeto|antes)[\s\S]*\bme\b/i, L], ['diferencia entre his y her', /(él|el)[\s\S]*ella/i, L], ['cuando uso its y cuando it\'s', /it is|it's/i, L], ['diferencia entre your y you\'re', /you are/i, L],
  ['como se usa el apostrofe s', /'s|posesi/i, L], ['que son los pronombres reflexivos', /myself/i, L], ['diferencia entre their, there y they\'re', /ah[ií]|all[aá]|they are/i, L],
  // Adjetivos y adverbios
  ['donde va el adjetivo en ingles', /antes/i, L], ['los adjetivos tienen plural en ingles', /no (tienen|cambian|llevan)|nunca/i, L], ['orden de los adjetivos', /opini[oó]n|tama[ñn]o/i, L], ['diferencia entre good y well', /adverbio|adjetivo|bien/i, L],
  ['donde va always en la frase', /antes|despu[eé]s/i, L], ['adverbios de frecuencia', /always|usually/i, L], ['diferencia entre tired y tiring', /-ed|-ing|cansad/i, L], ['diferencia entre bored y boring', /aburrid/i, L],
  ['diferencia entre too y very', /demasiado/i, L], ['como se usa enough', /suficiente/i, L], ['diferencia entre so y such', /such a|such/i, L], ['diferencia entre fun y funny', /divertid|gracios/i, L], ['como se dice tan alto como', /as tall as/i, L],
  // Cuantificadores
  ['diferencia entre some y any', /some[\s\S]*any/i, L], ['diferencia entre few y a few', /pocos|algunos/i, L], ['diferencia entre little y few', /contable|contar|little/i, L], ['diferencia entre each y every', /cada/i, L],
  ['diferencia entre other y another', /another[\s\S]*other|other[\s\S]*another/i, L], ['diferencia entre both y either', /ambos|los dos/i, L], ['a lot of o much', /much/i, L], ['como se usa no y not', /\bnot\b/i, L],
  // Modales
  ['diferencia entre can y could', /could/i, L], ['diferencia entre may y might', /may|might/i, L], ['diferencia entre should y must', /consejo|recomend/i, L], ['diferencia entre mustn\'t y don\'t have to', /prohib|no es necesario|no hace falta|no tienes que/i, L],
  ['como pido algo con educacion', /could|would|please|can I/i, L], ['los modales llevan to', /no (llevan|lleva|se)|sin to|base/i, L],
  // Preposiciones
  ['se dice at night o in the night', /at night/i, L], ['se dice in the bus o on the bus', /on the bus/i, L], ['depend of o depend on', /depend on/i, L], ['diferencia entre in y at para lugares', /\bin\b[\s\S]*\bat\b/i, L], ['se dice in 2020 o on 2020', /in 2020|\bin\b/i, L],
  ['diferencia entre between y among', /entre/i, L], ['diferencia entre by y until', /hasta|para/i, L], ['diferencia entre during y while', /durante|mientras/i, L], ['diferencia entre to y for', /para/i, L], ['married with o married to', /married to/i, L],
  // Verbos + to / -ing
  ['cuando uso to y cuando ing', /to[\s\S]*ing|ing[\s\S]*to/i, L], ['se dice enjoy to dance o enjoy dancing', /enjoy dancing|-?ing/i, L], ['se dice want go o want to go', /want to/i, L], ['que es un gerundio', /-?ing/i, L], ['que es un phrasal verb', /verbo[\s\S]*(preposici|part[ií]cula|palabra)/i, L],
  ['diferencia entre say y tell', /say[\s\S]*tell|tell[\s\S]*say/i, L], ['diferencia entre make y do', /make[\s\S]*do|do[\s\S]*make/i, L], ['diferencia entre look, see y watch', /ver|mirar/i, L], ['diferencia entre listen y hear', /escuchar|o[ií]r/i, L], ['diferencia entre bring y take', /traer|llevar/i, L],
  ['diferencia entre lend y borrow', /prestar|prestado/i, L], ['diferencia entre learn y teach', /aprender|ense[ñn]ar/i, L], ['diferencia entre speak y talk', /hablar|conversar/i, L], ['diferencia entre job y work', /trabajo/i, L], ['diferencia entre used to y be used to', /acostumbrad/i, L],
  // Oración, conectores, preguntas
  ['orden de las palabras en una oracion', /sujeto[\s\S]*verbo/i, L], ['siempre hay que poner sujeto en ingles', /s[ií]|sujeto|\bit\b/i, L], ['que son los question tags', /isn'?t|don'?t|verdad|tag/i, L], ['diferencia entre who, that y which', /persona[\s\S]*cosa/i, L],
  ['diferencia entre although y however', /aunque|sin embargo/i, L], ['diferencia entre because y because of', /because of/i, L], ['diferencia entre what y which', /opci|cu[aá]l/i, L], ['como contesto do you like pizza', /yes, I do|no, I don'?t/i, L], ['como se dice yo tambien y yo tampoco', /me too|so do I|neither/i, L],
  ['diferencia entre how much y how many', /contar|contable/i, L], ['que son las contracciones', /I'?m|don'?t/i, L], ['cuando se usan mayusculas en ingles', /d[ií]as|meses|nacionalidad|\bI\b/i, L]
];
