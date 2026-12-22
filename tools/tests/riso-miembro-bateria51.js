/* Batería 51 FINAL, A CIEGAS (22 dic 2026): tiempos, reglas, corrección, mala escritura y preguntas abiertas mezcladas. Escrita
   antes de los arreglos de las 47 a 50 y NO se usa para mejorar a Riso. Vale su PRIMERA corrida. Miembro. Formato de la 45. */
const L = 'local', NO = /^$/, BIEN = /est[aá] bien|es correct|bien (dicha|dicho|escrita|armada)|perfect[ao]|s[ií],/i;
module.exports = [
  // Tiempos
  ['como hago negativo en pasado', /didn'?t/i, L], ['cuando digo I have done y cuando I did', /have[\s\S]*did|did[\s\S]*have/i, L], ['para que sirve el futuro continuo', /will be/i, L], ['explicame el pasado perfecto facil', /\bhad\b/i, L],
  ['como pregunto en presente perfecto', /have you|has she|has he/i, L], ['negativo de going to', /not going to|isn'?t going|aren'?t going/i, L], ['conjuga play en pasado simple', /played/i, L], ['conjuga study en presente simple', /studies/i, L],
  ['pasado de cut', /\bcut\b/i, L], ['participio de speak', /spoken/i, L], ['gerundio de write', /writing/i, L], ['que tiempo es "we are eating"', /presente continuo/i, L], ['en que tiempo esta "she went home"', /pasado simple/i, L],
  ['pon en pasado: he plays tennis', /he played tennis/i, L], ['pasa a negativo: they eat meat', /they don'?t eat meat/i, L], ['convierte en pregunta: she speaks French', /does she speak french/i, L], ['como se arma el segundo condicional', /would/i, L],
  // Reglas
  ['diferencia entre he y him', /\bhim\b/i, L], ['plural de baby', /babies/i, L], ['plural de mouse', /mice/i, L], ['se dice homeworks', /homework\b/i, L], ['cuando uso some', /afirma|algun|some/i, L], ['donde va usually', /antes|despu[eé]s/i, L],
  ['diferencia entre interested e interesting', /interes/i, L], ['good o well para como canta alguien', /\bwell\b/i, L], ['se dice at home o in home', /at home/i, L], ['se dice good in o good at', /good at/i, L], ['se dice listen music o listen to music', /listen to/i, L],
  ['diferencia entre like y would like', /quisiera|gustar[ií]a/i, L], ['diferencia entre hope y wish', /esper|dese/i, L], ['cual es la diferencia entre say y tell', /decir|persona/i, L], ['que diferencia hay entre remember y remind', /record/i, L], ['cuando uso so do I', /tambi[eé]n/i, L],
  ['diferencia entre must y should', /consejo|recomend/i, L], ['como se usa whose', /de qui[eé]n/i, L],
  // Corrección
  ['corrige "she no like fish"', /doesn'?t like/i, L], ['corrige "I have sleepy"', /I am sleepy|I'?m sleepy/i, L], ['corrige "where she works"', /where does she work/i, L], ['corrige "he didn\'t came"', /didn'?t come/i, L], ['corrige "I am working here since May"', /have (been working|worked)/i, L],
  ['corrige "she is more intelligent that me"', /than me|than I/i, L], ['corrige "we was late"', /we were/i, L], ['corrige "I went to buy a shoes"', /shoes|a pair/i, L], ['corrige "that cars are expensive"', /those cars/i, L], ['corrige "I need buy milk"', /need to buy/i, L],
  ['corrige "he speak english very good"', /speaks[\s\S]*well|very well/i, L], ['corrige "I am going at the school"', /going to (the )?school/i, L],
  ['esta bien "She has two brothers"', BIEN, L], ['esta bien "We didn\'t go to the party"', BIEN, L], ['esta bien "I would like a coffee"', BIEN, L], ['esta bien "He is taller than his brother"', BIEN, L],
  // Mal escrito
  ['kual es el pasado de run', /ran/i, L], ['q signifca kitchen', /cocina/i, L], ['comose dice gato', /\bcat\b/i, L], ['diferensia entre in i on', /\bin\b[\s\S]*\bon\b/i, L], ['presente perfeto como se ase', /have|has/i, L],
  ['esta vien "she have a cat"', /has/i, L], ['ay curso d futuro', /futuro/i, L], ['kiero practicar los berbos en pasado', /pasado/i, L], ['hola disculpa me ayudas con el there is y there are que no lo entiendo', /there is[\s\S]*there are/i, L], ['como digo pues que estoy cansada', /tired/i, L],
  ['whats the plural of child', /children/i, L], ['how do u say ventana', /window/i, L], ['cuanto nesesito pa pasar el examen', /80/i, L],
  // Vocabulario y traducción
  ['como se dice nevera', /fridge|refrigerator/i, L], ['que significa nevertheless', /sin embargo|no obstante/i, L], ['como se dice estoy buscando trabajo', /looking for (a )?(job|work)/i, L], ['que significa pretend', /fingir|aparentar/i, L], ['como se dice mi hijo tiene cinco años', /my son is five/i, L],
  // Abiertas: IA
  ['dame un parrafo corto sobre mi familia para practicar', NO, 'ia'], ['como le explico a un cliente que el envio se retraso sin quedar mal', NO, 'ia'], ['revisa: I am writing you for ask about the job, I have experience and I am very responsable', NO, 'ia'],
  ['que matiz tiene "I might as well go"', NO, 'ia'], ['hazme una lista de frases para romper el hielo en una reunion', NO, 'ia']
];
