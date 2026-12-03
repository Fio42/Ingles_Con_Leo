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
['restablecer contraseña','access'],['el link para cambiar la contraseña no llega','access'],['como cierro sesion','access'],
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
['mis errores donde los veo','diagnosis'],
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
const NO = [ 'cual es el pasado de buy','como se usa el present perfect','que significa awesome','como digo me gusta el cafe','is it correct to say i am agree','diferencia entre in on at','dame ejemplos con will','como pronuncio the','que hora es en ingles las 5','como se escribe 100 en ingles','explicame el verbo to be','conjugame have','que es un phrasal verb','I need help with my homework','tell me a story' ];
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
  const ids = (ruta.match(/\{ id: '([a-z-]+)'/g) || []).length;
  const bot = fs.readFileSync(path.join(root, 'chatbot.js'), 'utf8'), m = /con (\d+) cursos cortos: ([^<]+)\.<br>/.exec(bot);
  assert.ok(m, 'texto de cursos'); assert.strictEqual(+m[1], ids, 'número de cursos'); assert.strictEqual(m[2].split(', ').length + 1, ids, 'cursos listados');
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

console.log(ok + ' ok, ' + fail + ' fallan'); process.exit(fail ? 1 : 0);
