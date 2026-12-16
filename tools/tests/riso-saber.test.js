#!/usr/bin/env node
/* Riso sin IA (riso/riso-saber.js): cada forma de preguntar por la academia llega a la respuesta oficial correcta, y las
   dudas de inglés NUNCA se confunden con preguntas de la academia. Además: toda respuesta apunta a un nodo que existe en
   chatbot.js, la lista de cursos de la respuesta coincide con academia-data.js y el diccionario está al día con data.js.
   Las frases vienen de 4 baterías «a ciegas» escritas antes de ajustar el motor (dic 2026).
   Uso: node tools/tests/riso-saber.test.js */
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const S = require(path.join(root, 'riso', 'riso-saber.js'));
const C = [
['ola cuanto me cuesta entrar a la academia','pricing'],['el precio es por mes o por año?','pricing'],['aceptan tarjeta de debito','pricing'],['se puede pagar en efectivo','pricing'],
['hice el pago y sigo sin acceso','paymentIssue'],['me descontaron y no tengo membresia','paymentIssue'],['necesito factura','paymentIssue'],
['como hago para que no me cobren mas','cancel'],['puedo anular la suscripcion cuando quiera?','cancel'],
['la membresia que me da?','members'],['que ventajas tiene pagar','members'],['vale la pena pagar?','members'],
['todo es de pago?','free'],['hay prueba gratis?','free'],['puedo estudiar gratis','free'],
['por que solo me deja hacer 3 ejercicios','limits'],['se me acabaron los ejercicios de hoy','limits'],
['existe la app en la play','app'],['tienen app movil','app'],['como pongo la pagina en mi pantalla de inicio','app'],['descargar en iphone','app'],['no encuentro la app en la tienda','app'],
['como abro una cuenta','signup'],['me quiero inscribir','signup'],['donde me registro gratis','signup'],
['no recuerdo mi clave','access'],['no puedo iniciar sesion con google','access'],['olvidé la contraseña','access'],['no me deja entrar','access'],
['quiero eliminar mi perfil','deleteAccount'],
['que curso me recomiendas','courses'],['que lecciones hay','courses'],['tienen curso de pasado simple','courses'],
['al final me dan un certificado?','insigniaInfo'],['el certificado tiene validez?','insigniaInfo'],
['mis palabras','misPalabras'],['como guardo palabras','misPalabras'],['tienen flashcards?','misPalabras'],['tienen repeticion espaciada','misPalabras'],
['leo es nativo?','aboutLeo'],['quien es leo','aboutLeo'],
['dan clases personalizadas','privateClasses'],['quiero un profesor particular','privateClasses'],
['las clases son en vivo o grabadas','privateClasses|schedule'],['hay horario fijo','schedule'],
['en cuanto tiempo hablo ingles','howLong'],['tienen italiano','onlyEnglish'],
['no se que nivel tengo','level'],['hay examen de nivel','level'],
['soy nuevo que hago','start'],['quiero empezar desde cero','start'],
['me preparo para el ielts aqui?','exams'],
['eres una ia?','risoInfo'],['riso es chatgpt?','risoInfo'],
['como los contacto','contact'],['tienen correo de soporte','contact'],['quiero hablar con un humano','contact'],
['no se oye nada','audioIssue'],['los audios no funcionan','audioIssue'],
['la web se queda en blanco','reportBug'],['hay un bug','reportBug'],
['si cierro la pagina pierdo lo que hice?','continueSession|progress'],
['que pasa si pierdo la racha','streakInfo'],
['como uso el juego english rush','practice'],
['donde practico','practice'],
['tienen tiktok','videos'],
['me pueden ayudar con mi tarea de quimica','null'],['quien es el presidente','null'],['dime un chiste','null'],
['buenas, me gustaria saber el costo','pricing'],['q valor tiene la membresia mensual','pricing'],['cobran en dolares?','pricing'],['puedo pagar desde peru','pricing'],
['me llego un cobro que no hice','paymentIssue'],['pague con paypal y no me activaron','paymentIssue'],['devuelvanme mi dinero','paymentIssue'],
['como me salgo de la suscripcion','cancel'],['quiero quitar la renovacion automatica','cancel'],
['que me ofrece la membresia premium','members'],['para que me sirve ser miembro','members'],
['es gratuito el curso de to be?','free'],['hay contenido free','free'],
['cuantos ejercicios gratis al dia','limits'],['por que ya no puedo seguir practicando','limits'],
['me pasan el link de la app','app'],['funciona en tablet','app'],['la app de android cuando sale','app'],['como la instalo en windows','app'],
['me quiero registrar','signup'],['necesito crear mi cuenta','signup'],
['se me olvido la clave','access'],['no me acuerdo de mi contraseña','access'],['no logro ingresar','access'],['como accedo a mi cuenta','access'],
['quiero que borren mi cuenta','deleteAccount'],
['cuales son los cursos','courses'],['de que trata la academia','courses|aboutSite'],
['el curso da constancia?','insigniaInfo'],
['quien es el profesor','aboutLeo'],['de donde es leo','aboutLeo'],
['tienen tutorias','privateClasses'],['cuanto cuesta una clase particular','privateClasses|pricing'],
['a que hora puedo estudiar','schedule'],
['cuanto se tarda en aprender','howLong'],['enseñan portugues','onlyEnglish'],
['como se cual es mi nivel','level'],['quiero hacer el test','level'],
['es para principiantes?','level|start'],['por donde arranco','start'],
['preparan toeic','exams'],
['tu eres humano?','risoInfo'],['eres inteligencia artificial','risoInfo'],
['tienen numero de telefono','contact'],['necesito ayuda de un humano','contact'],
['el sonido no sale','audioIssue'],
['me sale un error raro','reportBug'],['la pagina se congela','reportBug'],
['se guarda mi progreso?','progress|continueSession'],
['que es la racha','streakInfo'],
['tienen juegos?','practice'],
['quiero practicar listening','practice|practice_listening'],
['tienen instagram','videos'],
['es seguro dar mi tarjeta','safe'],
['me ayudas a hacer un ensayo de historia','null'],['cuanto es 15 x 4','null'],
['cuanto pago por mes','pricing'],['sale caro?','pricing'],['tienen precio para estudiantes','pricing'],['se paga una sola vez?','pricing'],
['no me reconoce el pago','paymentIssue'],['me cobraron pero no puedo entrar','paymentIssue'],
['como dejo de pagar','cancel'],['me quiero desuscribir','cancel'],
['que gano si me hago miembro','members'],['diferencia entre gratis y premium','free|members|null'],
['sin cuenta puedo practicar?','free|limits'],['me dice que llegue al limite diario','limits'],
['tienen aplicacion para el telefono','app'],['se puede descargar?','app'],['como agrego el icono al celular','app'],
['quiero registrarme gratis','signup'],['abrir cuenta','signup'],
['restablecer contraseña','access'],['el link para cambiar la contraseña no llega','access'],['como cierro sesion','logout'],
['borrar todos mis datos','deleteAccount'],
['que aprendo en el curso de presente simple','courses'],['los cursos tienen examen?','courses|insigniaInfo'],
['me dan algo al terminar el curso','insigniaInfo|courses'],
['leo da clases?','privateClasses|aboutLeo'],['puedo tomar clase con el profe por videollamada','privateClasses'],
['estudio a la hora que quiera?','schedule'],
['en cuanto tiempo veo resultados','howLong'],
['tienen ingles britanico?','null|onlyEnglish'],
['en que nivel empiezo','level|start'],
['soy principiante total','level|start'],
['quiero prepararme para un examen internacional','exams'],
['tu quien eres','risoInfo|null'],['como te llamas','risoInfo|null'],
['donde escribo para soporte','contact'],
['no escucho los audios','audioIssue'],
['el boton no funciona','reportBug'],
['si salgo de la leccion pierdo todo?','continueSession'],
['mis errores donde los veo','mistakesInfo'],   // 9 dic 2026: la página Mis errores, no el diagnóstico
['me recomiendas una guia de verbos irregulares','articles|null'],
['holi, el plan anual cuanto sale?','pricing'],['aceptan visa?','pricing'],['el precio incluye todos los cursos?','pricing|members'],
['ya pague, por que no puedo ver los cursos','paymentIssue'],['cobro duplicado','paymentIssue'],
['cancelacion de membresia','cancel'],['puedo cancelar en cualquier momento?','cancel'],
['que trae la suscripcion','members'],['beneficios premium','members'],
['es de gracia?','free|null'],['hay version gratuita','free'],
['me bloqueo la practica','limits'],
['bajar la app','app'],['tienen app para ios','app'],['instalar en android','app'],
['crear usuario','signup'],['como me uno','signup'],
['perdi mi contraseña','access'],['no puedo loguearme','access'],
['dar de baja mi cuenta y borrar todo','deleteAccount|cancel'],
['que cursos son gratis','free|courses'],['cuantas lecciones tiene cada curso','courses'],
['entregan certificado oficial','insigniaInfo'],
['tienen profesores','aboutLeo|privateClasses|null'],['clases privadas con leo','privateClasses'],
['hay fecha de inicio?','schedule'],
['en cuanto tiempo llego a b1','howLong|level'],
['tambien enseñan japones','onlyEnglish'],
['examen para saber mi nivel','level'],
['quiero aprender desde cero','start'],
['tienen preparacion para cambridge','exams'],
['eres un bot?','risoInfo'],
['necesito contactar a alguien','contact'],
['el audio se corta','audioIssue'],
['me aparece pantalla blanca','reportBug'],
['quiero seguir donde me quede','continueSession'],
['mi racha se perdio','streakInfo']
];
const NO = ['frases para cobrar en una caja','como atiendo una devolución en la tienda','que le digo a un cliente que quiere un reembolso','vocabulario para cobrar en el restaurante', 'cual es el pasado de buy','como se usa el present perfect','que significa awesome','como digo me gusta el cafe','is it correct to say i am agree','diferencia entre in on at','dame ejemplos con will','como pronuncio the','que hora es en ingles las 5','como se escribe 100 en ingles','explicame el verbo to be','conjugame have','que es un phrasal verb','I need help with my homework','tell me a story' ];
let ok = 0, fail = 0;
const t = (n, f) => { try { f(); ok++; } catch (e) { fail++; console.log('  FAIL ' + n + ': ' + e.message); } };
for (const [q, e] of C) t(q, () => { const r = S.responder(q), d = r ? r.nodo : 'null'; assert.ok(e.split('|').includes(d), q + ' -> ' + d + ' (esperado ' + e + ')'); });
for (const q of NO) t('ingles: ' + q, () => assert.strictEqual(S.responder(q), null, q));
t('cada intención apunta a un nodo real de chatbot.js', () => {
  const bot = fs.readFileSync(path.join(root, 'chatbot.js'), 'utf8');
  S._int.INTENCIONES.filter(i => i.nodo !== 'goal' && i.nodo !== 'skill').forEach(i => assert.ok(new RegExp('\\n    ' + i.nodo + ': ?\\{').test(bot), 'falta el nodo ' + i.nodo));
});
t('la respuesta «courses» nombra los mismos cursos que academia-data.js', () => {
  const src = fs.readFileSync(path.join(root, 'academia-data.js'), 'utf8'), ruta = src.slice(src.indexOf('route:'), src.indexOf('courses: {'));
  const ids = (ruta.match(/\{ id: '[a-z-]+'[^}]*\}/g) || []).filter(x => !/soon:\s*true/.test(x)).length;   // los cursos ocultos hasta su lanzamiento (soon) no se anuncian
  const bot = fs.readFileSync(path.join(root, 'chatbot.js'), 'utf8'), m = /con estos cursos cortos: ([^<]+)\.<br>/.exec(bot);
  // Regla de Leo (4 dic 2026): sin cantidades fijas de cursos en los textos; la lista de nombres sí debe coincidir con la Academia.
  assert.ok(m, 'texto de cursos'); assert.strictEqual(m[1].split(', ').length + 1, ids, 'cursos listados');
  assert.ok(!/con \d+ cursos/.test(bot), 'sin cantidad fija de cursos');
});
t('el diccionario se generó con el data.js actual', () => {
  global.window = global; delete global.RISO_DICCIONARIO; require(path.join(root, 'riso', 'tutor', 'diccionario.js'));
  assert.ok(Array.isArray(global.RISO_DICCIONARIO) && global.RISO_DICCIONARIO.length > 150);
  assert.ok(S.traducir('como se dice gato en ingles').texto.indexOf('cat') > 0);
  assert.ok(/I'm hungry/.test(S.traducir('como se dice tengo hambre en ingles').texto));
  assert.ok(/software developer/.test(S.traducir('como se dice desarrollador de software').texto));   // vocabulario ampliado (dic 2026)
  assert.strictEqual(S.traducir('como se dice desfibrilador'), null);   // lo que no está: null, nunca inventa
});
global.window = global; require(path.join(root, 'riso', 'tutor', 'conocimiento.js'));
const TEMAS = [['explicame el presente continuo', 'presente-continuo'], ['cuando uso much y many', 'much-many'], ['tienen curso de pasado simple', 'pasado-regulares'],
  ['will o going to', 'will-going-to'], ['como uso there is', 'there-is-are'], ['el verbo to be', 'to-be-presente'], ['a o an', 'a-an'], ['since y for', 'since-for'],
  ['me cuesta el presente perfecto', 'present-perfect-vs-past'], ['que es un phrasal verb', 'phrasal-verbs'], ['como hago preguntas', 'question-words'], ['que es el futuro', 'will-going-to'],
  ['los verbos modales', 'modales-obligacion'], ['cuando uso do y does', 'do-does'], ['quiero aprender colores', 'basicos-ingles'], ['say o tell', 'say-vs-tell'],
  ['voy a la tienda', null], ['cuanto cuesta la membresia', null], ['tienen app', null], ['hola como estas', null], ['como se dice gato', null], ['pasado de go', null]];
for (const [q, e] of TEMAS) t('tema: ' + q, () => { const x = S.temaDe(q); assert.strictEqual(x ? x.id : null, e, q + ' -> ' + (x && x.id)); });
t('cada tema recomienda solo páginas que existen', () => {
  global.RISO_CONOCIMIENTO.temas.forEach(x => S.enlacesTema(x, 'miembro').forEach(l => { const f = l.href.split(/[?#]/)[0]; if (f) assert.ok(fs.existsSync(path.join(root, f.endsWith('/') ? f + 'index.html' : f)), l.href); }));
});
t('curso gratis o de miembros: el enlace correcto según la cuenta', () => {
  const pc = global.RISO_CONOCIMIENTO.temas.find(x => x.c && !x.c[2]), ps = global.RISO_CONOCIMIENTO.temas.find(x => x.c && x.c[2]);
  assert.ok(S.enlacesTema(pc, 'visitante').some(l => l.href === 'academia-de-ingles.html'));
  assert.ok(S.enlacesTema(pc, 'miembro').some(l => /academia\.html#\/curso\//.test(l.href)));
  assert.ok(S.enlacesTema(ps, 'gratis').some(l => /academia\.html#\/curso\//.test(l.href)));
});
const SEG = [
  [{ nodo: 'app' }, '¿y para iphone?', { texto: 'como instalo la app en ios' }], [{ nodo: 'app' }, 'y en android', { texto: 'como instalo la app en android' }],
  [{ verbo: 'go', pide: 'pasado' }, '¿y el participio?', { texto: 'participio de go' }], [{ verbo: 'go', pide: 'pasado' }, 'y eat?', { texto: 'pasado de eat' }],
  [{ palabra: { en: 'grandmother' } }, '¿y cómo se pronuncia?', { texto: 'como se pronuncia grandmother' }], [{ palabra: { en: 'grandmother' } }, 'y abuelo?', { texto: 'como se dice abuelo' }],
  [{}, 'otro ejemplo', { accion: 'ejemplo' }], [{}, 'dame más ejemplos', { accion: 'ejemplo' }], [{}, 'no entendí', { accion: 'aclarar' }],
  [{ temaObj: {}, tema: 'x' }, '¿hay curso de eso?', { accion: 'tema' }],
  [{ nodo: 'app' }, '¿cuánto cuesta la membresía?', null], [{ verbo: 'go' }, 'cual es la capital de francia', null], [{ nodo: 'pricing' }, 'y para iphone', null]
];
for (const [ctx, q, e] of SEG) t('seguimiento: ' + q, () => assert.deepStrictEqual(S.seguimiento(q, ctx), e));
t('saludos y gracias coloquiales', () => { for (const q of ['holi', 'q onda', 'buenas', 'wenas riso']) assert.strictEqual(S.social(q), 'saludo', q); for (const q of ['grax', 'mil gracias', 'chido', 'ok']) assert.strictEqual(S.social(q), 'gracias', q); assert.strictEqual(S.social('hola cuanto cuesta'), null); });
t('diccionario: dos traducciones y dos ejemplos', () => { const r = S.traducir('como se dice aunque'); assert.ok(/although/.test(r.texto) && /though/.test(r.texto) && r.ej.length === 1 && r.mas.length === 1, JSON.stringify(r)); });
t('precio coloquial', () => { for (const q of ['cuanta plata cuesta', 'cuanta lana es', 'que vale la membresia']) assert.strictEqual((S.responder(q) || {}).nodo, 'pricing', q); });
const SITIO = [['que es ingles con leo', 'aboutSite'], ['ke es ingles con leo', 'aboutSite'], ['ingles con leo', 'aboutSite'], ['que es esto', 'explainPage'], ['que hago aqui', 'explainPage'],
  ['q es esta pagina', 'explainPage'], ['de que se trata esta pagina', 'explainPage'], ['para que sirve esta web', 'aboutSite'], ['como funciona la pagina', 'aboutSite'], ['que ofrecen', 'aboutSite'],
  ['que hago', 'explainPage'], ['quien es leo', 'aboutLeo'], ['quien es el profe de ingles con leo', 'aboutLeo'], ['quiero ingles para el trabajo', 'goalWork'], ['tengo una entrevista en ingles', 'goalWork'],
  ['necesito ingles para viajar', 'goalTravel'], ['me voy de vacaciones', 'goalTravel'], ['quiero perder el miedo a hablar', 'goalTalk'], ['quiero aprender a hablar ingles', 'goalTalk'],
  ['quiero hablar con un humano', 'contact'], ['practicar sin cuenta gramatica', 'practice_grammar'], ['quiero practicar listening', 'practice_listening'], ['ejercicios de vocabulario gratis', 'practice_vocab'], ['como se dice entrevista en ingles', 'null'], ['que es un phrasal verb', 'null'], ['que hago si olvide mi contrasena', 'access']];
for (const [q, e] of SITIO) t('sitio y metas: ' + q, () => { const r = S.responder(q); assert.strictEqual(r ? r.nodo : 'null', e, q); });
t('metas: los nodos existen', () => { const bot = fs.readFileSync(path.join(root, 'chatbot.js'), 'utf8'); ['goalWork', 'goalTravel', 'goalTalk', 'aboutSite', 'explainPage'].forEach(n => assert.ok(new RegExp('\\n    ' + n + ': ?\\{').test(bot), n)); });
// ---- herramientas sin IA (dic 2026): números, verbos en español, significado, libro y clases ----
require(path.join(root, 'riso', 'tutor', 'riso-tutor.js')); require(path.join(root, 'riso', 'tutor', 'errores.js')); require(path.join(root, 'riso', 'tutor', 'clases.js'));
const NUM = [['¿Cómo se dice 15 mil en inglés?', 'fifteen thousand'], ['como se dice 15mil', 'fifteen thousand'], ['15k', 'fifteen thousand'], ['quince mil en ingles', 'fifteen thousand'],
  ['como se dice 1 millon 200 mil', 'one million two hundred thousand'], ['doscientos treinta y cinco', 'two hundred thirty-five'], ['como se dice 25%', 'twenty-five percent'],
  ['como se dice $20', 'twenty dollars'], ['60 mil pesos', 'sixty thousand pesos'], ['como se dice 3/4', 'three quarters'], ['como se dice 21st', 'twenty-first'], ['como se dice 1999', 'nineteen ninety-nine'], ['kmo se dise 18 en ingles', 'eighteen']];
for (const [q, e] of NUM) t('número: ' + q, () => { const r = S.numeros(q); assert.ok(r && r.texto.indexOf(e) >= 0, q + ' -> ' + (r && r.texto)); });
t('número: frases que no son números no se tocan', () => { for (const q of ['como se dice perro', 'que hora es', 'como se dice 15.000']) assert.strictEqual(S.numeros(q), null, q); });
t('verbos en español', () => { assert.strictEqual(S.verboEspanol('pasado de comer').pregunta, 'pasado de eat'); assert.strictEqual(S.verboEspanol('correr en pasado').pregunta, 'pasado de run'); assert.strictEqual(S.verboEspanol('pasado de go'), null); });
t('significado (inglés → español) y «qué significa gato»', () => { assert.ok(/perro/.test(S.significado('que significa dog').texto)); assert.ok(/sin embargo/.test(S.significado('que significa however').texto)); assert.ok(/cat/.test(S.significado('que significa gato').texto)); });
const LIB = [['I have 30 years', 1, /30 years old/], ['esta bien decir "I have 18 years"', 1, /18 years old/], ['como se dice tengo 45 años', 1, /45 years old/], ['she have a car', 13, /she has/],
  ['he is doctor, esta bien?', 5, /a doctor/], ['my father dont speak english', 65, /doesn't/], ['people is happy', 4, /people are/], ['I am agree', 11, /I agree/], ['how many years do you have?', 1, /How old/], ['can you give me an advice?', 94, /advice/]];
for (const [q, n, re] of LIB) t('libro: ' + q, () => { const r = S.errorLibro(q); assert.ok(r && r.n === n && re.test(r.texto), q + ' -> ' + (r && r.n + ' ' + r.texto)); });
t('regla some/any en negativas (15 dic): corrige y no confunde ofrecimientos, «some of» ni frases afirmativas', () => {
  for (const q of ["I don't have some money, está bien?", "She doesn't need some help", "is it correct: we don't have some time"]) {
    const r = S.errorLibro(q); assert.ok(r && r.tema === 'some-any' && /\bany\b/.test(r.correcta) && !/est bien|correct/i.test(r.correcta), q + ' -> ' + (r && r.texto)); }
  for (const q of ["Don't you want some cake?", "I didn't like some of the songs", 'I have some money, está bien?']) { const r = S.errorLibro(q); assert.ok(!r || r.tema !== 'some-any', q + ' -> ' + (r && r.texto)); }
});
t('libro: frases correctas o ajenas no se «corrigen»', () => { for (const q of ['I have a car', 'I have two cats', 'como se dice gato', 'hola', 'she has a dog']) assert.strictEqual(S.errorLibro(q), null, q); });
t('clases: preguntas frecuentes del Profe Leo', () => { assert.ok(/26/.test(S.clases('cuantas letras tiene el abecedario').texto)); assert.ok(/for|since/i.test(S.clases('cuando uso for y since').texto)); assert.strictEqual(S.clases('cuanto cuesta'), null); assert.strictEqual(S.clases('que significa however'), null); });
t('clases: del tema a su explicación', () => { for (const [q, re] of [['para que sirve will', /will/i], ['cuando se pone the', /the/i], ['cuando uso much', /much/i]]) { const r = S.claseDeTema(S.temaDe(q), q); assert.ok(r && re.test(r.texto), q); } });
t('normalización: tildes, letras repetidas y abreviaturas', () => { assert.strictEqual(S._int.norm('¿Cuántooo CUESTA q?'), 'cuanto cuesta que'); });
t('traducir: formas reales de preguntar (3 dic 2026: «Cómo dices vaso» quedaba sin respuesta)', () => {
  for (const q of ['Cómo dices vaso', 'cmo se dice vaso', '¿Cómo le dicen al vaso en inglés?', 'como diria vaso', 'komo se dise vaso', 'traduccion vaso', 'how to say vaso']) assert.ok(/glass/.test((S.traducir(q) || {}).texto || ''), q);
  assert.ok(/perro/.test(S.traducir('como se dice dog en español').texto));
  assert.strictEqual(S.traducir('¿cómo estás?'), null);   // una pregunta normal no es una traducción
});
// ---- Regresión 3 dic 2026 (batería 5 «a ciegas» de principiante y auditoría) ----
t('núcleo: «cómo se forma el pasado» es el pasado SIMPLE (antes respondía con el pasado continuo)', () => {
  const r = S.nucleo('como se forma el pasado'); assert.ok(r && /pasado simple/i.test(r.texto) && /-ed/.test(r.texto) && /did/.test(r.texto), r && r.texto);
  assert.strictEqual(S.nucleo('como se forma el pasado continuo'), null, 'el continuo sigue yendo a su clase');
  const c = S.clases('como se forma el pasado'); assert.ok(!c || !/was o were/.test(c.texto), 'clases no debe responder con el continuo');
});
t('núcleo: is/are, few/little con la regla completa; «there is/are» no entra', () => {
  assert.ok(/Am va solo con I/.test(S.nucleo('cuando se usa is y cuando are').texto));
  const f = S.nucleo('cuando uso a little y a few').texto; assert.ok(/se cuentan/.test(f) && /no se cuenta/.test(f) && /casi nada/.test(f));
  assert.strictEqual(S.nucleo('como uso there is y there are'), null);
  assert.strictEqual(S.nucleo('cuando uso was y were'), null);
});
t('traducir: más formas («como es X en ingles», «ingles de X») y variantes regionales («parada de bus»)', () => {
  assert.ok(/spoon/.test(S.traducir('como es cuchara en ingles').texto));
  assert.ok(/pillow/.test(S.traducir('ingles de almohada').texto));
  assert.ok(/bus stop/.test(S.traducir('como se dice parada de bus').texto));
});
t('libro: «look forward to» corrige la frase del alumno y no marca como error las frases correctas', () => {
  assert.ok(/I look forward to hearing from you\./.test(S.errorLibro('I look forward to hear from you').texto));
  assert.ok(/She looks forward to making it\./.test(S.errorLibro('she look forward to make it').texto));
  for (const q of ['I look forward to hearing from you', 'I look forward to the weekend', 'We are looking forward to meeting you']) assert.strictEqual(S.errorLibro(q), null, q);
});

// ---- 3 dic 2026 (tarde): Riso AI conoce al alumno, entiende formas incompletas y sigue el tema de la conversación ----
const TT = id => global.RISO_CONOCIMIENTO.temas.find(x => x.id === id);
const TEMAS2 = [['kuando uso does', 'do-does'], ['me cuesta el do y el does', 'do-does'], ['doesnt', 'do-does'], ['como hago una pregunta con do', 'do-does'],
  ['presente perfeto', 'present-perfect-vs-past'], ['pasado simpel', 'pasado-regulares'], ['verbo tobe', 'to-be-presente'], ['am is are', 'to-be-presente'], ['cuando uso am', 'to-be-presente'],
  ['cuando uso was y were', 'was-were'], ['trhere is', 'there-is-are'], ['preposiciones', 'in-on-at'], ['como comparo cosas', 'comparativos'],
  ['cuando se pone la s en los verbos', 'presente-simple'], ['como niego en presente', 'presente-simple'],
  ['como uso there is', 'there-is-are'], ['cuanto cuesta', null], ['quiero un ejemplo', null], ['tengo una pregunta', null]];
for (const [q, e] of TEMAS2) t('tema (formas reales y errores de escritura): ' + q, () => { const x = S.temaDe(q); assert.strictEqual(x ? x.id : null, e, q + ' -> ' + (x && x.id)); });
t('«me cuesta X» es una dificultad de inglés, no un precio', () => {
  assert.strictEqual(S.responder('me cuesta el do y el does'), null);
  assert.strictEqual(S.responder('se me dificulta el pasado simple'), null);
  assert.strictEqual((S.responder('me cuesta mucho pagar la membresia') || {}).nodo, 'pricing');
  assert.strictEqual((S.responder('cuanto me cuesta la membresia') || {}).nodo, 'pricing');
});
const SEG2 = [
  [{ temaObj: TT('do-does') }, '¿y en negativo?', { accion: 'forma', forma: 'negativa' }], [{ temaObj: TT('do-does') }, 'y para preguntar', { accion: 'forma', forma: 'pregunta' }],
  [{ temaObj: TT('to-be-presente') }, 'y en pasado?', { accion: 'forma', forma: 'pasado' }], [{ temaObj: TT('to-be-presente') }, 'como es en negativo', { accion: 'forma', forma: 'negativa' }],
  [{ temaObj: TT('do-does') }, 'dame otro ejemplo porfa', { accion: 'ejemplo' }], [{ temaObj: TT('do-does') }, 'ejemplos', { accion: 'ejemplo' }], [{ temaObj: TT('do-does') }, 'otra', { accion: 'ejemplo' }],
  [{ verbo: 'go', pide: 'pasado' }, 'y en negativo?', { accion: 'forma-verbo', forma: 'negativa', verbo: 'go', pasado: true }],
  [{ verbo: 'eat', pide: 'tercera persona' }, 'y en pregunta', { accion: 'forma-verbo', forma: 'pregunta', verbo: 'eat', pasado: false }],
  [{ verbo: 'be', pide: 'pasado' }, 'y en negativo', null], [{}, 'y en negativo', null], [{ temaObj: TT('do-does') }, 'y el pasado simple de go en negativo con ejemplos por favor', null]
];
for (const [ctx, q, e] of SEG2) t('seguimiento de tema: ' + q, () => assert.deepStrictEqual(S.seguimiento(q, ctx), e));
t('forma del tema con la clase del Profe Leo (negativo, pregunta, pasado)', () => {
  assert.ok(/don't/.test(S.formaTema(TT('do-does'), 'negativa').texto) && /doesn't/.test(S.formaTema(TT('do-does'), 'negativa').texto));
  assert.ok(/do o does al inicio/.test(S.formaTema(TT('do-does'), 'pregunta').texto));
  assert.ok(/not/.test(S.formaTema(TT('to-be-presente'), 'negativa').texto));
  assert.strictEqual(S.formaTema(TT('to-be-presente'), 'pasado').temaNuevo.id, 'was-were');
  assert.ok(/didn't/.test(S.formaTema(TT('pasado-regulares'), 'negativa').texto));
  assert.strictEqual(S.formaTema(TT('much-many'), 'negativa'), null, 'sin sección propia: null (no inventa)');
});
t('ejemplos del tema para «otro ejemplo»', () => { const e = S.ejemplosTema(TT('do-does')); assert.ok(e.length >= 2 && e.every(x => x[0] && x[1])); assert.ok(S.ejemplosTema(TT('to-be-presente')).length >= 1); });
const PERF = { level: 'facil', member: false, difficulties: [{ tema: 'do-does', label: 'Do y does', fails: 5, answers: 8, free_practice: true }, { tema: 'a-an', label: 'A y an', fails: 1, answers: 2 }, { tema: 'since-for', label: 'Since y for', fails: 2, answers: 10 }, { tema: 'was-were', label: 'Was y were', fails: 2, answers: 4 }] };
t('dificultad solo con evidencia suficiente (2 fallos y 40 %)', () => {
  assert.strictEqual(S.dificultadDe(PERF, 'do-does').fails, 5);
  assert.strictEqual(S.dificultadDe(PERF, 'a-an'), null, '1 fallo no basta');
  assert.strictEqual(S.dificultadDe(PERF, 'since-for'), null, '20 % no basta');
  assert.ok(S.dificultadDe(PERF, 'was-were'));
  assert.strictEqual(S.dificultadDe(null, 'do-does'), null); assert.strictEqual(S.dificultadDe({}, 'do-does'), null);
});
t('una práctica según la cuenta (miembro, gratis, visitante, límite gratis)', () => {
  assert.deepStrictEqual(S.practicaTema(TT('do-does'), 'miembro'), { label: 'Practicar Do y does', href: 'practica.html?skill=grammar&tema=do-does', tipo: 'practica' });
  assert.strictEqual(S.practicaTema(TT('do-does'), 'gratis').label, 'Practicar Do y does gratis');
  assert.strictEqual(S.practicaTema(TT('do-does'), 'visitante').href, 'practica.html?skill=grammar&tema=do-does');
  assert.strictEqual(S.practicaTema(TT('do-does'), 'gratis', { limite: true }).href, 'articulo-do-vs-does.html', 'curso de miembros: a la clase');
  assert.strictEqual(S.practicaTema(TT('to-be-presente'), 'gratis', { limite: true }).href, 'academia.html#/curso/to-be', 'TO BE es gratis con cuenta');
  assert.strictEqual(S.practicaTema(TT('pasado-regulares'), 'gratis', { limite: true }).href, 'academia.html#/curso/pasado-simple');
  assert.strictEqual(S.practicaTema(TT('to-be-presente'), 'visitante', { limite: true }).href, 'articulo-verbo-to-be.html', 'sin cuenta no hay curso');
  assert.strictEqual(S.practicaTema(TT('vocab-numeros'), 'gratis').href, 'practica.html?skill=vocabulary&tema=vocab-numeros');
  global.RISO_CONOCIMIENTO.temas.forEach(x => ['miembro', 'gratis', 'visitante'].forEach(pl => [false, true].forEach(lim => { const l = S.practicaTema(x, pl, { limite: lim }); if (l) { const f = l.href.split(/[?#]/)[0]; assert.ok(fs.existsSync(path.join(root, f.endsWith('/') ? f + 'index.html' : f)), l.href); } })));
});
t('cierre de la explicación: personal solo con evidencia y con cuenta; nunca guion largo', () => {
  const c1 = S.cierreTema(TT('do-does'), 'gratis', PERF, { limite: false });
  assert.ok(c1.personal && /5 de tus 8/.test(c1.texto) && /costando/.test(c1.texto) && c1.link.tipo === 'practica', c1.texto);
  const c2 = S.cierreTema(TT('since-for'), 'gratis', PERF, { limite: false });
  assert.ok(!c2.personal && !/costando/.test(c2.texto) && /práctica corta/.test(c2.texto), 'sin evidencia: respuesta normal');
  const c3 = S.cierreTema(TT('do-does'), 'visitante', PERF, { limite: false }); assert.ok(!c3.personal, 'un visitante no tiene perfil');
  const c4 = S.cierreTema(TT('do-does'), 'gratis', null, { limite: true }); assert.ok(/ya usaste tus ejercicios gratis/.test(c4.texto) && c4.link.tipo === 'clase');
  const c5 = S.cierreTema(TT('do-does'), 'miembro', Object.assign({}, PERF, { member: true }), { limite: false }); assert.ok(c5.personal && c5.link.label === 'Practicar Do y does');
  [c1, c2, c3, c4, c5].forEach(c => assert.ok(!/—/.test(c.texto + c.link.label)));
});
t('«¿en qué estoy fallando?» responde con el perfil (y no inventa)', () => {
  for (const q of ['en que estoy fallando', 'que tema debo repasar', 'cuales son mis puntos debiles', 'en q debo mejorar']) assert.ok(S.pideDificultades(q), q);
  for (const q of ['que me cuesta', 'cuanto cuesta', 'mis errores', 'como estas']) assert.ok(!S.pideDificultades(q), q);
  assert.ok(/cuenta gratis/.test(S.respuestaDificultades(null, 'visitante').texto));
  const r1 = S.respuestaDificultades(PERF, 'gratis'); assert.ok(/«Do y does»/.test(r1.texto) && /5 de tus 8/.test(r1.texto) && /«Was y were»/.test(r1.texto) && !/Since/.test(r1.texto) && r1.link.href === 'practica.html?skill=grammar&tema=do-does', r1.texto);
  const r2 = S.respuestaDificultades({ difficulties: [{ tema: 'a-an', fails: 1, answers: 3 }] }, 'gratis'); assert.ok(/no veo un tema/.test(r2.texto) && !r2.temaObj);
  assert.ok(/no pude revisar/.test(S.respuestaDificultades(null, 'gratis').texto));
});
// ---- 3 dic 2026 (noche): casos reales de riso_sin_respuesta y batería 6 a ciegas ----
t('faltas en la palabra (5 dic 2026): suena igual -> la entiende y lo dice; con dudas o rr distinta, no adivina', () => {
  for (const q of ['komo se dise basso', 'como se dice baso', 'como se dise vazo en ingles']) assert.ok(/Entendí «vaso».*glass/.test((S.traducir(q) || {}).texto || ''), q);
  assert.ok(/car/.test((S.traducir('como se dice karro') || {}).texto || ''));
  assert.ok(/but/.test((S.traducir('como se dice pero') || {}).texto || ''));   // pero ≠ perro: la rr se respeta (9 dic: «pero» ya está en el diccionario: but, nunca dog)
  assert.ok(/expensive/.test(S.traducir('como se dice caro').texto) && !/Entendí/.test(S.traducir('como se dice caro').texto));
  assert.strictEqual(S.traducir('como se dice desfibrilador'), null);
});
t('«cmo s dice vaso» (real): la «s» suelta se entiende como «se»', () => {
  assert.strictEqual(S._int.norm('cmo s dice vaso'), 'como se dice vaso');
  assert.ok(/glass/.test((S.traducir('cmo s dice vaso') || {}).texto || ''));
  assert.strictEqual(S._int.norm('la s en los verbos'), 'la s en los verbos', 'la «s» de los verbos no cambia');
});
t('«¿cuándo va la s en los verbos?»: la regla exacta de he, she, it (y no la clase del to be)', () => {
  for (const q of ['cuando va la s en los verbos', 'por que se le pone s a los verbos', 'cuando se agrega la es a un verbo']) { const r = S.nucleo(q); assert.ok(r && r.tema === 'presente-simple' && /she works/.test(r.texto) && /doesn't work/.test(r.texto), q); }
  for (const q of ['que es un verbo', 'la s del plural en los sustantivos', 'tercera persona de eat', 'es verbo o adjetivo']) assert.strictEqual(S.nucleo(q), null, q);
  assert.ok(!/—/.test(S.nucleo('cuando va la s en los verbos').texto));
});
t('«que es un phrasal» (incompleta) y temaAlias solo con formas claras', () => {
  assert.strictEqual(S.temaDe('que es un phrasal').id, 'phrasal-verbs');
  assert.strictEqual(S.temaAlias('cuando va la s en los verbos').id, 'presente-simple');
  assert.strictEqual(S.temaAlias('el verbo to be'), null);
});
// perfil: una sola llamada guardada en la sesión; si falla, null en silencio
// 15 dic 2026: «Me too» sola es correcta; solo es error después de una frase negativa
t('«Me too» sola no se marca', () => { const r = S.errorLibro('Me too esta bien?'); assert.ok(!r || !/^(Casi|Tu frase)/.test(r.texto), r && r.texto); });
t('«I don\'t like it. Me too» sí se corrige', () => { const r = S.errorLibro("I don't like it. Me too. esta bien?"); assert.ok(r && /Me neither/.test(r.texto), r && r.texto); });
// 16 dic 2026: construcciones válidas menos habituales no se marcan como error
['I suggest that he go home esta bien?', 'It is vital that he attend the ceremony esta bien?', 'It is vital that he attends the ceremony esta bien?', 'I saw him leave esta bien?', 'He as well as I is ready esta bien?', 'If I was rich, I would travel esta bien?', 'Were I you, I would wait esta bien?']
  .forEach(q => t('válida: ' + q, () => { const r = S.errorLibro(q); assert.ok(!r || !/^(Casi|Tu frase)/.test(r.texto), r && r.texto); }));
t('«she go to school» sigue corrigiéndose', () => { const r = S.errorLibro('she go to school esta bien?'); assert.ok(r && /she goes/.test(r.texto)); });
t('«I haven\'t saw him» sigue corrigiéndose', () => { const r = S.errorLibro("I haven't saw him esta bien?"); assert.ok(r && /seen/.test(r.texto), r && r.texto); });
(async () => {
  const mem = {}; global.sessionStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
  let llamadas = 0;
  global.LeoBackend = { getSession: async () => ({ access_token: 'x', user: { id: 'u1' } }), getClient: () => ({ rpc: async (f) => { llamadas++; assert.strictEqual(f, 'my_learning_profile'); return { data: PERF, error: null }; } }) };
  const p1 = await S.perfilAlumno(), p2 = await S.perfilAlumno();
  assert.strictEqual(llamadas, 1, 'una sola llamada'); assert.strictEqual(p1.difficulties[0].tema, 'do-does'); assert.strictEqual(p2, p1);
  assert.ok(JSON.parse(mem['riso.perfil.v1']).uid === 'u1', 'guardado en la sesión');
  const p3 = await S.perfilAlumno({ fresco: true }); assert.strictEqual(llamadas, 2, '«fresco» vuelve a pedirlo'); assert.ok(p3);
  delete mem['riso.perfil.v1'];
  global.LeoBackend = { getSession: async () => ({ access_token: 'x', user: { id: 'u1' } }), getClient: () => ({ rpc: async () => { throw new Error('red'); } }) };
  assert.strictEqual(await S.perfilAlumno({ fresco: true }), null, 'error de red: null');
  global.LeoBackend = { getSession: async () => null, getClient: () => null };
  assert.strictEqual(await S.perfilAlumno({ fresco: true }), null, 'sin sesión: null');
  delete global.LeoBackend; assert.strictEqual(await S.perfilAlumno({ fresco: true }), null, 'sin backend: null');
  ok++;
})().catch(e => { fail++; console.log('  FAIL perfil: ' + e.message); }).then(() => { console.log(ok + ' ok, ' + fail + ' fallan'); process.exit(fail ? 1 : 0); });

