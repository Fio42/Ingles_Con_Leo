/* =========================================================
   Inglés con Leo · Riso AI · Tiempos verbales SIN IA (15 dic 2026)
   Un solo módulo de REGLAS (no respuestas sueltas) para los 12 tiempos verbales habituales y el futuro con going to:
   qué es, cuándo se usa, cómo se forma (afirmativa, negativa y pregunta), conjugación de cualquier verbo conocido,
   diferencias entre dos tiempos, ejemplos, corrección de errores frecuentes y preguntas de seguimiento
   («dame otro ejemplo», «¿y en negativo?», «¿y en pasado?», «¿por qué?»).
   Calidad educativa primero:
   - Solo responde con certeza: si la pregunta no nombra claramente un tiempo (o no es uno de sus errores conocidos),
     devuelve null y sigue el resto de Riso. Nunca contesta un tiempo con la explicación de otro.
   - Los textos de los tiempos que el sitio YA explica (clases y glosario del Profe Leo) están aprobados. Los de los tiempos
     que el sitio todavía no explica están escritos pero APAGADOS hasta que Leo los apruebe (APROBADOS, abajo): mientras
     tanto Riso dice con honestidad que aún no tiene esa respuesta.
   - Las formas de los verbos salen de la tabla de verbos del sitio (RISO_CONOCIMIENTO) y de las reglas de riso-tutor.js.
   Funciona igual en el navegador y en Node (pruebas). No llama a ningún modelo.
   ========================================================= */
(function (root) {
  'use strict';

  // Tiempos cuyo texto ya está aprobado (sale de una clase o ficha del glosario del sitio). Para encender uno nuevo,
  // Leo lo aprueba en el documento «Riso AI: conocimientos nuevos para aprobar» y se agrega su id aquí.
  var APROBADOS = ['presente-simple', 'presente-continuo', 'presente-perfecto', 'presente-perfecto-continuo', 'pasado-simple', 'pasado-continuo', 'pasado-perfecto', 'pasado-perfecto-continuo',
    'futuro-will', 'futuro-going-to', 'futuro-continuo', 'futuro-perfecto', 'futuro-perfecto-continuo', 'resumen', 'estado'];   // los 6 últimos: aprobados por Leo el 15 dic 2026 15:19, con sus correcciones

  // ---------- Formas del verbo (reutiliza riso-tutor.js y la tabla de verbos del sitio) ----------
  function T() { return (root.RisoTutor && root.RisoTutor._int) || {}; }
  function K() { return root.RISO_CONOCIMIENTO || { verbos: [], regulares: [] }; }
  function primera(s) { return String(s || '').split(' / ')[0]; }
  function irregular(v) { var vs = K().verbos || []; for (var i = 0; i < vs.length; i++) if (vs[i][0] === v) return vs[i]; return null; }
  // Verbos frecuentes que las listas del sitio no traen (23 dic 2026, revisados uno por uno). «*»: dobla la consonante final.
  var MAS_REG = ('abandon accelerate accompany achieve adore advise announce annoy apologize applaud appreciate approach approve argue arrange arrest assemble attach attend avoid bake balance bark boil book borrow bother brake breathe browse brush button bump calculate calm celebrate charge chat* chew chop* clap* click coach collect combine comfort compare compete complete confess confirm confuse congratulate connect consult convert convince copy correct cough crash crawl cross cultivate cure damage dance decorate defend delay delete deliver deny deserve destroy develop direct disappear disconnect discover divide download drag* drain drown dry dye earn edit embarrass empty encourage enter equip* escape exaggerate examine exchange exercise exist expand explore expire export express faint fasten fear fold frighten fry function gain gather grab* graduate greet guard guide handle harvest heal heat hesitate hire hop* hug* hunt hurry ignore impress improve inform injure insist inspect install interrupt introduce invest investigate iron join joke jump kick knock land launch lick lock love manage match measure melt memorize mention mix mop* multiply murmur negotiate nod* notice obey observe obtain organize owe pack park participate paste peel perform persuade pinch plant polish postpone pour praise press print produce promise pronounce protect prune punish push race realize recognize recommend record recover recycle reduce refuse regret* rehearse reject relax release rely remind remove renew rent repair repeat replace replay request rescue research reserve resign resolve respect rest restart retire review rinse risk rob* row rub* sail sail scan* scare schedule scold score scratch scream scrub* search separate serve sew share shave shout shrug* sigh skate ski slice slip* smell smile smoke snack sneeze snore solve sort spell spray squeeze stack step* stir* store stretch struggle subtract succeed suffer supply support surf surprise surround suspend swallow sweat switch tap* taste tease thank tidy touch tow train transfer* transform translate trap* trim* trip* trust type underline unite unlock unpack unplug untie unwrap* update upgrade upload vaccinate vacuum verify vomit vote wave weigh whisper whistle wipe worry wrap* yawn yell').split(' ');
  var MAS_IRR = { deal: 'dealt', quit: 'quit', knit: 'knitted', fit: 'fit', submit: 'submitted', bind: 'bound', breed: 'bred', cling: 'clung', creep: 'crept', grind: 'ground', overcome: 'overcame|overcome', undo: 'undid|undone', shed: 'shed', withdraw: 'withdrew|withdrawn', swell: 'swelled|swollen', spit: 'spit', mow: 'mowed|mown', bear: 'bore|borne', slay: 'slew|slain', foresee: 'foresaw|foreseen', rebuild: 'rebuilt', rewrite: 'rewrote|rewritten', overhear: 'overheard', mislead: 'misled', broadcast: 'broadcast', kneel: 'knelt' };
  var MAS = null;
  function mas() {   // verbo → sus formas; una lista escrita a mano, nunca una adivinanza
    if (MAS) return MAS; MAS = {};
    var tercera = function (v) { return /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ies' : v === 'undo' ? 'undoes' : /(s|x|z|ch|sh)$/.test(v) ? v + 'es' : v + 's'; };
    var ing = function (v, d) { return (d ? v + v.slice(-1) : /[^eoy]e$/.test(v) ? v.slice(0, -1) : /ie$/.test(v) ? v.slice(0, -2) + 'y' : v) + 'ing'; };
    MAS_REG.forEach(function (x) { var d = /\*$/.test(x), v = x.replace('*', ''), p = d ? v + v.slice(-1) + 'ed' : /e$/.test(v) ? v + 'd' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ied' : v + 'ed'; MAS[v] = { b: v, s: tercera(v), p: p, pp: v === 'sew' ? 'sewn' : p, g: ing(v, d), es: '' }; });
    for (var k in MAS_IRR) { var f = MAS_IRR[k].split('|'); MAS[k] = { b: k, s: tercera(k), p: f[0], pp: f[1] || f[0], g: ing(k, /^(quit|knit|fit|submit|shed|spit)$/.test(k)), es: '', irr: true }; }
    return MAS;
  }
  function baseMas(w) { var m = mas(); for (var k in m) { var f = m[k]; if (w === k) return { v: k, como: 'base' }; if (w === f.p) return { v: k, como: f.p === f.pp ? 'ambos' : 'pasado' }; if (w === f.pp) return { v: k, como: 'participio' }; if (w === f.s) return { v: k, como: 'tercera' }; if (w === f.g) return { v: k, como: 'gerundio' }; } return null; }
  function formasDe(v) {
    if (v === 'be') return { b: 'be', s: 'is', p: 'was', pp: 'been', g: 'being', es: 'ser, estar' };
    var f = irregular(v), t = T();
    var regular = !f && (K().regulares || []).indexOf(v) >= 0;
    if (!f && !regular && ESTADO.indexOf(v) < 0) return Object.prototype.hasOwnProperty.call(mas(), v) ? mas()[v] : null;   // verbo que el sitio no tiene: no se inventan sus formas (los de estado son regulares)
    var p = f ? primera(f[1]) : (t.pasadoRegular ? t.pasadoRegular(v, K(), 'us') : v + 'ed');
    return { b: v, s: t.terceraPersona ? t.terceraPersona(v) : v + 's', p: p, pp: f ? primera(f[2]) : p, g: t.gerundio ? t.gerundio(v, K(), 'us') : v + 'ing', es: f ? f[3] : '' };
  }
  // Una forma conjugada que aparece en una frase → su verbo base (went → go, eaten → eat, works → work).
  function baseDe(w) {
    w = String(w || '').toLowerCase();
    var vs = K().verbos || [];
    for (var i = 0; i < vs.length; i++) {
      var f = vs[i];
      if (f[0] === w) return { v: f[0], como: 'base' };
      if (f[1].split(' / ').indexOf(w) >= 0) return { v: f[0], como: f[2].split(' / ').indexOf(w) >= 0 ? 'ambos' : 'pasado' };
      if (f[2].split(' / ').indexOf(w) >= 0) return { v: f[0], como: 'participio' };
    }
    var R = K().regulares || [];
    if (R.indexOf(w) >= 0) return { v: w, como: 'base' };
    var cands = [w.replace(/ied$/, 'y'), w.replace(/ed$/, ''), w.replace(/d$/, ''), w.replace(/(.)\1ed$/, '$1')];
    for (i = 0; i < cands.length; i++) if (cands[i] !== w && R.indexOf(cands[i]) >= 0 && /ed$/.test(w)) return { v: cands[i], como: 'ambos' };
    var c3 = [w.replace(/ies$/, 'y'), w.replace(/es$/, ''), w.replace(/s$/, '')];
    for (i = 0; i < c3.length; i++) if (c3[i] !== w && (R.indexOf(c3[i]) >= 0 || irregular(c3[i]))) return { v: c3[i], como: 'tercera' };
    if (/ing$/.test(w)) { var c4 = [w.replace(/ing$/, ''), w.replace(/ing$/, 'e'), w.replace(/(.)\1ing$/, '$1'), w.replace(/ying$/, 'ie')]; for (i = 0; i < c4.length; i++) if (R.indexOf(c4[i]) >= 0 || irregular(c4[i])) return { v: c4[i], como: 'gerundio' }; }
    return null;
  }

  // ---------- Los tiempos ----------
  // c(F): conjugación con las formas F del verbo (afirmativa, negativa y pregunta, con I y con he/she).
  var TIEMPOS = [
    { id: 'presente-simple', n: 'presente simple', en: 'present simple', tema: 'presente-simple', art: 'articulo-presente-simple.html',
      clave: 'rutinas, hábitos, hechos generales y horarios fijos',
      que: 'El presente simple habla de rutinas, hábitos, hechos generales y horarios fijos. Con he, she e it el verbo lleva -s (works, watches, studies); have pasa a has.',
      forma: 'Afirmativa: sujeto + verbo (con -s en he, she, it). Negativa: sujeto + don\'t o doesn\'t + verbo base. Pregunta: Do o Does + sujeto + verbo base.',
      neg: 'En negativo se usa don\'t (I, you, we, they) o doesn\'t (he, she, it) y el verbo vuelve a su forma base: con doesn\'t el verbo ya no lleva -s.',
      preg: 'Para preguntar se pone Do (I, you, we, they) o Does (he, she, it) al principio, y el verbo va en forma base: Does she work?, no Does she works?',
      senales: 'always, usually, often, sometimes, never, every day',
      ej: [['I work from home.', 'Trabajo desde casa.'], ['She drinks coffee every morning.', 'Ella toma café todas las mañanas.'], ['He doesn\'t eat meat.', 'Él no come carne.'], ['Do you speak English?', '¿Hablas inglés?'], ['The train leaves at nine.', 'El tren sale a las nueve.']],
      c: function (F) { return ['I ' + F.b + ' / she ' + F.s, 'I don\'t ' + F.b + ' / she doesn\'t ' + F.b, 'Do you ' + F.b + '? / Does she ' + F.b + '?']; },
      pasado: 'pasado-simple', futuro: 'futuro-will' },
    { id: 'presente-continuo', n: 'presente continuo', en: 'present continuous', tema: 'presente-continuo', art: 'articulo-presente-continuo.html',
      clave: 'lo que está pasando ahora o en esta temporada, y planes ya organizados',
      que: 'El presente continuo habla de lo que está pasando ahora mismo o en esta temporada, y de planes ya organizados. Se forma con am, is o are + el verbo con -ing.',
      forma: 'Afirmativa: sujeto + am / is / are + verbo con -ing. Negativa: sujeto + am not / isn\'t / aren\'t + verbo con -ing. Pregunta: Am / Is / Are + sujeto + verbo con -ing.',
      neg: 'En negativo se agrega not después de am, is o are: I\'m not working, she isn\'t working, they aren\'t working.',
      preg: 'Para preguntar, am, is o are pasan antes del sujeto: Are you working? Is she working?',
      senales: 'now, right now, at the moment, today, this week',
      ej: [['I\'m studying English right now.', 'Estoy estudiando inglés ahora mismo.'], ['She is working from home this week.', 'Ella está trabajando desde casa esta semana.'], ['They aren\'t listening.', 'Ellos no están escuchando.'], ['Are you watching TV?', '¿Estás viendo televisión?'], ['We\'re meeting Ana tomorrow.', 'Nos vemos con Ana mañana.']],
      c: function (F) { return ['I\'m ' + F.g + ' / she\'s ' + F.g, 'I\'m not ' + F.g + ' / she isn\'t ' + F.g, 'Are you ' + F.g + '? / Is she ' + F.g + '?']; },
      pasado: 'pasado-continuo', futuro: 'futuro-continuo' },
    { id: 'presente-perfecto', n: 'presente perfecto', en: 'present perfect', tema: 'present-perfect-vs-past', art: 'articulo-presente-perfecto.html',
      clave: 'experiencias sin fecha, algo que empezó en el pasado y sigue, o algo que acaba de pasar',
      que: 'El presente perfecto conecta el pasado con el presente: experiencias sin decir cuándo, acciones que empezaron en el pasado y siguen (con for y since) y cosas que acaban de pasar. Se forma con have o has + participio.',
      forma: 'Afirmativa: sujeto + have / has + participio. Negativa: sujeto + haven\'t / hasn\'t + participio. Pregunta: Have / Has + sujeto + participio.',
      neg: 'En negativo se usa haven\'t (I, you, we, they) o hasn\'t (he, she, it) + participio. Es muy común con yet: I haven\'t finished yet.',
      preg: 'Para preguntar, Have o Has va antes del sujeto: Have you ever been to Mexico? Has she called?',
      senales: 'ever, never, already, yet, just, for, since',
      ej: [['I have lived here since 2020.', 'Vivo aquí desde 2020.'], ['She has already finished her homework.', 'Ella ya terminó su tarea.'], ['I haven\'t seen that movie.', 'No he visto esa película.'], ['Have you ever been to Mexico?', '¿Alguna vez has ido a México?'], ['We\'ve just arrived.', 'Acabamos de llegar.']],
      c: function (F) { return ['I have ' + F.pp + ' / she has ' + F.pp, 'I haven\'t ' + F.pp + ' / she hasn\'t ' + F.pp, 'Have you ' + F.pp + '? / Has she ' + F.pp + '?']; },
      pasado: 'pasado-perfecto', futuro: 'futuro-perfecto' },
    { id: 'presente-perfecto-continuo', n: 'presente perfecto continuo', en: 'present perfect continuous', tema: null, art: null,
      clave: 'una acción que empezó en el pasado y sigue, destacando cuánto tiempo lleva, o una actividad reciente cuyos efectos se notan ahora',
      que: 'El presente perfecto continuo habla de una acción que empezó en el pasado y sigue ahora, destacando cuánto tiempo lleva (I have been studying for two years), y también de una actividad reciente cuyos efectos se notan ahora (I\'m tired because I have been running). Se forma con have o has + been + verbo con -ing.',
      forma: 'Afirmativa: sujeto + have / has been + verbo con -ing. Negativa: sujeto + haven\'t / hasn\'t been + verbo con -ing. Pregunta: Have / Has + sujeto + been + verbo con -ing.',
      neg: 'En negativo se usa haven\'t been o hasn\'t been + verbo con -ing: I haven\'t been sleeping well.',
      preg: 'Para preguntar, Have o Has va antes del sujeto: How long have you been studying English?',
      senales: 'for, since, how long, all day, lately',
      ej: [['I have been studying English for two years.', 'Llevo dos años estudiando inglés.'], ['I\'m tired because I have been running.', 'Estoy cansado porque he estado corriendo.'], ['The street is wet. It has been raining.', 'La calle está mojada. Ha estado lloviendo.'], ['She has been working all day.', 'Ella ha estado trabajando todo el día.'], ['It hasn\'t been raining much lately.', 'No ha estado lloviendo mucho últimamente.'], ['How long have you been waiting?', '¿Cuánto tiempo llevas esperando?']],
      c: function (F) { return ['I have been ' + F.g + ' / she has been ' + F.g, 'I haven\'t been ' + F.g + ' / she hasn\'t been ' + F.g, 'Have you been ' + F.g + '? / Has she been ' + F.g + '?']; },
      pasado: 'pasado-perfecto-continuo', futuro: 'futuro-perfecto-continuo' },
    { id: 'pasado-simple', n: 'pasado simple', en: 'past simple', tema: 'pasado-regulares', art: 'articulo-pasado-simple.html',
      clave: 'acciones terminadas en un momento definido del pasado',
      que: 'El pasado simple habla de acciones que terminaron en un momento definido del pasado (yesterday, last week, in 2019). Los verbos regulares llevan -ed y los irregulares tienen su propia forma (go → went).',
      forma: 'Afirmativa: sujeto + verbo en pasado (worked, went). Negativa: sujeto + didn\'t + verbo base. Pregunta: Did + sujeto + verbo base. Con to be: was / were.',
      neg: 'En negativo se usa didn\'t (did not) con todas las personas, y el verbo vuelve a su forma base: I didn\'t go, no I didn\'t went.',
      preg: 'Para preguntar se pone Did al principio con todas las personas y el verbo va en forma base: Did you go?, no Did you went?',
      senales: 'yesterday, last week, ago, in 2019, when I was a child',
      ej: [['I worked yesterday.', 'Trabajé ayer.'], ['We went to the beach last summer.', 'Fuimos a la playa el verano pasado.'], ['She didn\'t call me.', 'Ella no me llamó.'], ['Did you see the game?', '¿Viste el partido?'], ['They bought a new car two years ago.', 'Compraron un carro nuevo hace dos años.']],
      c: function (F) { return F.b === 'be' ? ['I was / you were', 'I wasn\'t / you weren\'t', 'Was I? / Were you?'] : ['I ' + F.p + ' / she ' + F.p, 'I didn\'t ' + F.b + ' / she didn\'t ' + F.b, 'Did you ' + F.b + '? / Did she ' + F.b + '?']; },
      presente: 'presente-simple', futuro: 'futuro-will' },
    { id: 'pasado-continuo', n: 'pasado continuo', en: 'past continuous', tema: 'pasado-continuo', art: 'articulo-pasado-continuo.html',
      clave: 'una acción que estaba en progreso en un momento del pasado, muchas veces interrumpida por otra',
      que: 'El pasado continuo habla de una acción que estaba en progreso en un momento del pasado, muchas veces interrumpida por otra en pasado simple (I was cooking when you called). Se forma con was o were + verbo con -ing.',
      forma: 'Afirmativa: sujeto + was / were + verbo con -ing. Negativa: sujeto + wasn\'t / weren\'t + verbo con -ing. Pregunta: Was / Were + sujeto + verbo con -ing.',
      neg: 'En negativo se usa wasn\'t (I, he, she, it) o weren\'t (you, we, they) + verbo con -ing: I wasn\'t sleeping.',
      preg: 'Para preguntar, was o were va antes del sujeto: What were you doing at 8?',
      senales: 'when, while, at 8 o\'clock yesterday',
      ej: [['I was cooking when you called.', 'Estaba cocinando cuando llamaste.'], ['They were watching TV at 9.', 'Estaban viendo televisión a las 9.'], ['She wasn\'t listening.', 'Ella no estaba escuchando.'], ['What were you doing yesterday at 6?', '¿Qué estabas haciendo ayer a las 6?']],
      c: function (F) { return ['I was ' + F.g + ' / they were ' + F.g, 'I wasn\'t ' + F.g + ' / they weren\'t ' + F.g, 'Were you ' + F.g + '? / Was she ' + F.g + '?']; },
      presente: 'presente-continuo', futuro: 'futuro-continuo' },
    { id: 'pasado-perfecto', n: 'pasado perfecto', en: 'past perfect', tema: 'past-perfect', art: 'glosario/past-perfect/',
      clave: 'algo que ya había pasado antes de otro momento del pasado',
      que: 'El pasado perfecto (past perfect) habla de algo que ya había pasado antes de otro momento del pasado. Se forma con had + participio y sirve para ordenar dos hechos: el que pasó primero va en pasado perfecto y el segundo en pasado simple.',
      forma: 'Afirmativa: sujeto + had + participio. Negativa: sujeto + hadn\'t + participio. Pregunta: Had + sujeto + participio. Had es igual con todas las personas.',
      neg: 'En negativo se usa hadn\'t (had not) + participio con todas las personas: I hadn\'t seen snow before that trip.',
      preg: 'Para preguntar, Had va antes del sujeto: Had you finished when she arrived?',
      senales: 'already, before, by the time, when',
      ej: [['She had already left when I called.', 'Ella ya se había ido cuando llamé.'], ['When I arrived, the meeting had started.', 'Cuando llegué, la reunión ya había empezado.'], ['I had never seen snow before that trip.', 'Nunca había visto nieve antes de ese viaje.'], ['Had you eaten before the class?', '¿Habías comido antes de la clase?']],
      c: function (F) { return ['I had ' + F.pp + ' / she had ' + F.pp, 'I hadn\'t ' + F.pp + ' / she hadn\'t ' + F.pp, 'Had you ' + F.pp + '? / Had she ' + F.pp + '?']; },
      presente: 'presente-perfecto', futuro: 'futuro-perfecto' },
    { id: 'pasado-perfecto-continuo', n: 'pasado perfecto continuo', en: 'past perfect continuous', tema: 'past-perfect', art: null,
      clave: 'una acción que llevaba un tiempo en progreso antes de otro momento del pasado',
      que: 'El pasado perfecto continuo habla de una acción que llevaba un tiempo en progreso antes de otro momento del pasado, y destaca cuánto duró. Se forma con had been + verbo con -ing.',
      forma: 'Afirmativa: sujeto + had been + verbo con -ing. Negativa: sujeto + hadn\'t been + verbo con -ing. Pregunta: Had + sujeto + been + verbo con -ing.',
      neg: 'En negativo se usa hadn\'t been + verbo con -ing: She hadn\'t been sleeping well.',
      preg: 'Para preguntar, Had va antes del sujeto: How long had you been waiting?',
      senales: 'for, since, how long, before, when',
      ej: [['I had been waiting for an hour when the bus came.', 'Llevaba una hora esperando cuando llegó el bus.'], ['She was tired because she had been working all day.', 'Estaba cansada porque había estado trabajando todo el día.'], ['How long had you been studying?', '¿Cuánto tiempo llevabas estudiando?']],
      c: function (F) { return ['I had been ' + F.g + ' / she had been ' + F.g, 'I hadn\'t been ' + F.g + ' / she hadn\'t been ' + F.g, 'Had you been ' + F.g + '? / Had she been ' + F.g + '?']; },
      presente: 'presente-perfecto-continuo', futuro: 'futuro-perfecto-continuo' },
    { id: 'futuro-will', n: 'futuro con will', en: 'future simple (will)', tema: 'will-going-to', art: 'articulo-will-vs-going-to.html',
      clave: 'decisiones que tomas en el momento, promesas, ofrecimientos y predicciones',
      que: 'El futuro con will se usa para decisiones que tomas en el momento de hablar, promesas, ofrecimientos y predicciones sin una señal clara. Después de will el verbo va en forma base: sin to, sin -s y sin -ing.',
      forma: 'Afirmativa: sujeto + will + verbo base. Negativa: sujeto + won\'t (will not) + verbo base. Pregunta: Will + sujeto + verbo base. Will es igual con todas las personas.',
      neg: 'En negativo se usa won\'t (will not) + verbo base con todas las personas: I won\'t tell anyone.',
      preg: 'Para preguntar, Will va antes del sujeto: Will you help me?',
      senales: 'tomorrow, next week, I think, probably',
      ej: [['I\'ll help you with that.', 'Te ayudo con eso.'], ['I think it will rain tomorrow.', 'Creo que mañana va a llover.'], ['I won\'t tell anyone.', 'No le diré a nadie.'], ['Will you call me later?', '¿Me llamas más tarde?']],
      c: function (F) { return ['I will ' + F.b + ' / she will ' + F.b, 'I won\'t ' + F.b + ' / she won\'t ' + F.b, 'Will you ' + F.b + '? / Will she ' + F.b + '?']; },
      pasado: 'pasado-simple', presente: 'presente-simple' },
    { id: 'futuro-going-to', n: 'futuro con going to', en: 'going to', tema: 'will-going-to', art: 'articulo-will-vs-going-to.html',
      clave: 'planes que ya decidiste y predicciones con una señal clara',
      que: 'Going to se usa para planes que ya decidiste antes de hablar y para predicciones cuando ves una señal clara (Look at the clouds. It\'s going to rain). Se forma con am, is o are + going to + verbo base.',
      forma: 'Afirmativa: sujeto + am / is / are + going to + verbo base. Negativa: sujeto + am not / isn\'t / aren\'t + going to + verbo base. Pregunta: Am / Is / Are + sujeto + going to + verbo base.',
      neg: 'En negativo se agrega not después de am, is o are: I\'m not going to work tomorrow. She isn\'t going to come.',
      preg: 'Para preguntar, am, is o are va antes del sujeto: Are you going to travel this year?',
      senales: 'tomorrow, next week, this weekend, look!',
      ej: [['I\'m going to visit my parents this weekend.', 'Voy a visitar a mis papás este fin de semana.'], ['Look at the clouds. It\'s going to rain.', 'Mira las nubes. Va a llover.'], ['She isn\'t going to come.', 'Ella no va a venir.'], ['Are you going to study tonight?', '¿Vas a estudiar esta noche?']],
      c: function (F) { return ['I\'m going to ' + F.b + ' / she\'s going to ' + F.b, 'I\'m not going to ' + F.b + ' / she isn\'t going to ' + F.b, 'Are you going to ' + F.b + '? / Is she going to ' + F.b + '?']; },
      pasado: 'pasado-simple', presente: 'presente-continuo' },
    { id: 'futuro-continuo', n: 'futuro continuo', en: 'future continuous', tema: null, art: null,
      clave: 'una acción que estará en progreso en un momento del futuro',
      que: 'El futuro continuo habla de una acción que estará en progreso en un momento concreto del futuro. Se forma con will be + verbo con -ing.',
      forma: 'Afirmativa: sujeto + will be + verbo con -ing. Negativa: sujeto + won\'t be + verbo con -ing. Pregunta: Will + sujeto + be + verbo con -ing.',
      neg: 'En negativo se usa won\'t be + verbo con -ing: I won\'t be working on Sunday.',
      preg: 'Para preguntar, Will va antes del sujeto: Will you be using the car tonight?',
      senales: 'at this time tomorrow, at 8 tonight, this time next week',
      ej: [['This time tomorrow, I\'ll be flying to Bogotá.', 'Mañana a esta hora estaré volando a Bogotá.'], ['She will be working at 8.', 'Ella estará trabajando a las 8.'], ['I won\'t be using the car tonight.', 'No voy a usar el carro esta noche.'], ['Will you be studying at 9?', '¿Estarás estudiando a las 9?']],
      c: function (F) { return ['I will be ' + F.g + ' / she will be ' + F.g, 'I won\'t be ' + F.g + ' / she won\'t be ' + F.g, 'Will you be ' + F.g + '? / Will she be ' + F.g + '?']; },
      pasado: 'pasado-continuo', presente: 'presente-continuo' },
    { id: 'futuro-perfecto', n: 'futuro perfecto', en: 'future perfect', tema: null, art: null,
      clave: 'algo que ya habrá terminado antes de un momento del futuro',
      que: 'El futuro perfecto habla de algo que ya habrá terminado antes de un momento del futuro, frecuentemente con by (by Friday, by 2030). Se forma con will have + participio.',
      forma: 'Afirmativa: sujeto + will have + participio. Negativa: sujeto + won\'t have + participio. Pregunta: Will + sujeto + have + participio.',
      neg: 'En negativo se usa won\'t have + participio: I won\'t have finished by then.',
      preg: 'Para preguntar, Will va antes del sujeto: Will you have finished by Friday?',
      senales: 'by Friday, by then, by the time, by 2030',
      ej: [['I will have finished the report by Friday.', 'Habré terminado el informe para el viernes.'], ['By 2030, she will have graduated.', 'Para 2030, ella ya se habrá graduado.'], ['They won\'t have arrived by 8.', 'No habrán llegado para las 8.'], ['Will you have finished by tonight?', '¿Habrás terminado para esta noche?']],
      c: function (F) { return ['I will have ' + F.pp + ' / she will have ' + F.pp, 'I won\'t have ' + F.pp + ' / she won\'t have ' + F.pp, 'Will you have ' + F.pp + '? / Will she have ' + F.pp + '?']; },
      pasado: 'pasado-perfecto', presente: 'presente-perfecto' },
    { id: 'futuro-perfecto-continuo', n: 'futuro perfecto continuo', en: 'future perfect continuous', tema: null, art: null,
      clave: 'cuánto tiempo llevará una acción en progreso al llegar un momento del futuro',
      que: 'El futuro perfecto continuo dice cuánto tiempo llevará una acción en progreso cuando llegue un momento del futuro. Se forma con will have been + verbo con -ing. Es uno de los menos usados de los 12 tiempos.',
      forma: 'Afirmativa: sujeto + will have been + verbo con -ing. Negativa: sujeto + won\'t have been + verbo con -ing. Pregunta: Will + sujeto + have been + verbo con -ing.',
      neg: 'En negativo se usa won\'t have been + verbo con -ing: By six, we won\'t have been waiting for long.',
      preg: 'Para preguntar, Will va antes del sujeto: How long will you have been living here by then?',
      senales: 'for, by then, by next year',
      ej: [['By next year, I will have been teaching for ten years.', 'El próximo año cumpliré diez años enseñando.'], ['In June, we will have been living here for five years.', 'En junio cumpliremos cinco años viviendo aquí.']],
      c: function (F) { return ['I will have been ' + F.g + ' / she will have been ' + F.g, 'I won\'t have been ' + F.g + ' / she won\'t have been ' + F.g, 'Will you have been ' + F.g + '? / Will she have been ' + F.g + '?']; },
      pasado: 'pasado-perfecto-continuo', presente: 'presente-perfecto-continuo' }
  ];
  var POR_ID = {}; TIEMPOS.forEach(function (t) { POR_ID[t.id] = t; });
  var RESUMEN = { id: 'resumen', ok: false,
    texto: 'En inglés se suelen enseñar 12 tiempos verbales: 3 momentos (presente, pasado y futuro) por 4 aspectos (simple, continuo, perfecto y perfecto continuo). Presente: simple (I work), continuo (I\'m working), perfecto (I have worked) y perfecto continuo (I have been working). Pasado: simple (I worked), continuo (I was working), perfecto (I had worked) y perfecto continuo (I had been working). Futuro: simple (I will work), continuo (I will be working), perfecto (I will have worked) y perfecto continuo (I will have been working). Además, going to (I\'m going to work) es muy común para planes. Para empezar, los más usados son el presente simple, el presente continuo, el pasado simple, el presente perfecto y el futuro.' };
  // Verbos de estado (aclaración aprobada por Leo el 15 dic 2026): normalmente no van en formas continuas.
  var ESTADO = ['know', 'like', 'love', 'hate', 'want', 'need', 'prefer', 'believe', 'understand', 'remember', 'mean', 'own', 'belong', 'seem', 'agree', 'depend', 'recognize', 'contain'];
  var ESTADO_TEXTO = 'Los verbos de estado (know, like, love, want, need, believe, understand, belong...) hablan de lo que piensas, sientes, quieres o tienes, no de una acción, y normalmente no se usan en formas continuas: se dice I know, no I\'m knowing; I want a coffee, no I\'m wanting a coffee. Algunos cambian de significado: I have a car (tengo un carro) es estado, pero I\'m having lunch (estoy almorzando) es una acción.';
  var ESTADO_EJ = [['I know the answer.', 'Sé la respuesta.'], ['She likes chocolate.', 'A ella le gusta el chocolate.'], ['I\'m having lunch.', 'Estoy almorzando.']];
  function esContinuo(id) { return /continuo/.test(id); }
  function notaEstado(v) { return ESTADO.indexOf(v) >= 0 ? ' Ojo: «' + v + '» es un verbo de estado y normalmente no se usa en forma continua; lo natural es el tiempo simple (I ' + v + ').' : ''; }
  function aprobado(id) { return APROBADOS.indexOf(id) >= 0; }

  // ---------- Entender la pregunta ----------
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,;:"“”«»()]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function dist(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 3;
    var d = []; for (var i = 0; i <= a.length; i++) { d[i] = [i]; } for (var j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  // Faltas de ortografía en las palabras de los tiempos (perfeto, continúo, precente, pasdo, futúro...).
  var CLAVES = ['presente', 'pasado', 'futuro', 'perfecto', 'continuo', 'progresivo', 'simple', 'present', 'past', 'future', 'perfect', 'continuous', 'progressive'];
  function corregir(n) {
    return n.split(' ').map(function (w) {
      if (w.length < 4 || CLAVES.indexOf(w) >= 0) return w;
      for (var i = 0; i < CLAVES.length; i++) { var k = CLAVES[i]; if (Math.abs(k.length - w.length) <= 2 && w[0] === k[0] && dist(w, k) <= (k.length >= 7 ? 2 : 1)) return k; }
      return w;
    }).join(' ');
  }
  // El orden importa: los nombres más largos primero (presente perfecto continuo antes que presente perfecto).
  var NOMBRES = [
    ['presente-perfecto-continuo', /\b(presente perfecto (continuo|progresivo)|present perfect (continuous|progressive))\b/],
    ['pasado-perfecto-continuo', /\b(pasado perfecto (continuo|progresivo)|past perfect (continuous|progressive)|pluscuamperfecto (continuo|progresivo))\b/],
    ['futuro-perfecto-continuo', /\b(futuro perfecto (continuo|progresivo)|future perfect (continuous|progressive))\b/],
    ['presente-perfecto', /\b(presente perfecto|present perfect|antepresente)\b/],
    ['pasado-perfecto', /\b(pasado perfecto|past perfect|pluscuamperfecto|antecopreterito)\b/],
    ['futuro-perfecto', /\b(futuro perfecto|future perfect)\b/],
    ['presente-continuo', /\b(presente (continuo|progresivo)|present (continuous|progressive))\b/],
    ['pasado-continuo', /\b(pasado (continuo|progresivo)|past (continuous|progressive)|copreterito)\b/],
    ['futuro-continuo', /\b(futuro (continuo|progresivo)|future (continuous|progressive))\b/],
    ['presente-simple', /\b(presente simple|present simple|simple present|presente indefinido)\b/],
    ['pasado-simple', /\b(pasado simple|past simple|simple past|preterito simple|pasado indefinido)\b/],
    ['futuro-going-to', /\b(futuro con going to|going to future|futuro going to|futuro (de|con) going|be going to)\b|^(que es |como se usa |cuando se usa |explicame |el |y )?(el )?going to$/],
    ['futuro-will', /\b(futuro simple|future simple|simple future|futuro con will|will future|futuro (de|con) will)\b/]
  ];
  // Sueltos: «en presente», «en pasado», «en futuro» (solo cuando se pide una forma: negativo, pregunta, conjugar...).
  var SUELTOS = [['presente-simple', /\b(el |en )?presente\b(?! (perfecto|continuo|progresivo))/], ['pasado-simple', /\b(el |en )?pasado\b(?! (perfecto|continuo|progresivo))/], ['futuro-will', /\b(el |en )?futuro\b(?! (perfecto|continuo|progresivo))/]];
  function tiemposEn(n) {
    var out = [], s = n;
    NOMBRES.forEach(function (x) { var m = x[1].exec(s); if (m) { out.push({ id: x[0], pos: m.index }); s = s.slice(0, m.index) + ' '.repeat(m[0].length) + s.slice(m.index + m[0].length); } });
    return out.sort(function (a, b) { return a.pos - b.pos; }).map(function (x) { return x.id; });
  }
  var PIDE = {
    negativo: /\b(negativo|negativa|negativas|negativos|negacion|negaciones|negar|negative)\b/,
    pregunta: /\b(pregunta|preguntas|interrogativo|interrogativa|interrogativas|preguntar|question|questions)\b/,
    forma: /\b(como se forma|como se forman|como formo|estructura|formula|como se construye|como se arma|forma afirmativa|afirmativo|afirmativa)\b/,
    uso: /\b(cuando (se )?usa|cuando (lo |la )?uso|cuando se utiliza|para que (se usa|sirve)|usos|uso del|uso de)\b/,
    ejemplos: /\b(ejemplo|ejemplos|oraciones|frases|example|examples)\b/,
    diferencia: /\b(diferencia|diferencias|difference|vs|versus|comparar|comparacion)\b/,
    conjugar: /\b(conjuga|conjugar|conjugacion|conjugame)\b/,
    ejercicios: /\b(ejercicio|ejercicios|practicar|practica|test|quiz)\b/,
    lista: /\b(cuantos tiempos|cuales son los tiempos|lista de (los )?tiempos|todos los tiempos|los 12 tiempos|los doce tiempos|tiempos verbales|tiempos del ingles|tenses|verb tenses)\b/
  };

  // ---------- Respuestas ----------
  function enlace(t) { return t.art ? { ref: t.art, refTexto: /glosario/.test(t.art) ? 'Ficha: ' + t.n : 'Clase: ' + t.n } : {}; }
  // La sección exacta de la clase, si existe (riso/tutor/clases.js: [título, párrafo, url#id]).
  function seccion(t, re) {
    var C = root.RISO_CLASES; if (!t.art || !C || !C.sec) return null;
    for (var i = 0; i < C.sec.length; i++) { var s = C.sec[i]; if (String(s[2]).split('#')[0] === t.art && re.test(norm(s[0]))) return s[2]; }
    return null;
  }
  function resp(t, texto, ej, extra) {
    var r = { texto: texto, ej: ej || [], tipo: 'tiempo', tema: t.tema || null, tiempo: t.id };
    var e = enlace(t); if (e.ref) { r.ref = e.ref; r.refTexto = e.refTexto; }
    for (var k in (extra || {})) r[k] = extra[k];
    return r;
  }
  function pendiente(t, que) {
    return { pendiente: true, tiempo: t ? t.id : 'resumen', tema: t ? t.tema : null, tipo: 'tiempo-pendiente',
      texto: 'Por ahora no tengo una respuesta precisa sobre ' + (t ? 'el ' + t.n + (que ? ' (' + que + ')' : '') : 'todos los tiempos verbales juntos') + '. ¡Sigo aprendiendo!' };
  }
  function ejemplosDe(t, usados) {
    var u = usados || []; return t.ej.filter(function (e) { return u.indexOf(e[0]) < 0; });
  }
  function explicar(t, pide, ctx) {
    if (!aprobado(t.id)) return pendiente(t, pide === 'negativo' ? 'en negativo' : pide === 'pregunta' ? 'en preguntas' : '');
    var ej;
    if (pide === 'negativo') { ej = t.ej.filter(function (e) { return /n't|\bnot\b|never/.test(e[0]); }); return resp(t, t.neg, ej.slice(0, 1), { pide: 'negativo', ref: seccion(t, /negativ/) || enlace(t).ref }); }
    if (pide === 'pregunta') { ej = t.ej.filter(function (e) { return /\?$/.test(e[0]); }); return resp(t, t.preg, ej.slice(0, 1), { pide: 'pregunta', ref: seccion(t, /pregunta|interrogativ/) || enlace(t).ref }); }
    if (pide === 'forma') return resp(t, 'Así se forma el ' + t.n + '. ' + t.forma, t.ej.slice(0, 1), { pide: 'forma', ref: seccion(t, /estructura|forma afirmativa|como se forma/) || enlace(t).ref });
    if (pide === 'uso') return resp(t, 'El ' + t.n + ' se usa para ' + t.clave + '. Palabras que suelen acompañarlo: ' + t.senales + '.', t.ej.slice(0, 2), { pide: 'uso', ref: seccion(t, /cuando|usos/) || enlace(t).ref });
    if (pide === 'ejemplos') { ej = ejemplosDe(t, ctx && ctx.usados); return resp(t, 'Ejemplos del ' + t.n + ':', ej.slice(0, 2), { pide: 'ejemplos', mas: ej.slice(2) }); }
    return resp(t, t.que + ' ' + t.forma + (esContinuo(t.id) ? ' Los verbos de estado (know, want, like, believe...) normalmente no se usan en forma continua.' : ''), t.ej.slice(0, 2), { pide: 'que', mas: t.ej.slice(2) });
  }
  function diferencia(a, b) {
    if (!aprobado(a.id) || !aprobado(b.id)) return pendiente(!aprobado(a.id) ? a : b, 'comparado con el ' + (!aprobado(a.id) ? b.n : a.n));
    var ea = a.ej[0], eb = b.ej[0], sp = function (x) { return x.replace(/[.!]$/, ''); };
    return resp(a, 'El ' + a.n + ' se usa para ' + a.clave + ' (' + sp(ea[0]) + '). El ' + b.n + ' se usa para ' + b.clave + ' (' + sp(eb[0]) + ').', [ea, eb], { pide: 'diferencia', otro: b.id });
  }
  function conjugar(t, F) {
    if (!aprobado(t.id)) return pendiente(t, 'conjugado');
    var c = t.c(F), fin = function (x) { return /[?.!]$/.test(x) ? x : x + '.'; };
    if (esContinuo(t.id) && ESTADO.indexOf(F.b) >= 0 && aprobado('estado')) {
      var simple = POR_ID[t.id.replace(/-continuo$/, '').replace(/^presente$/, 'presente-simple').replace(/^pasado$/, 'pasado-simple').replace(/^futuro$/, 'futuro-will')] || POR_ID['presente-simple'];
      return resp(t, '«' + F.b + '» es un verbo de estado: normalmente no se usa en ' + t.n + '. Lo natural es el ' + simple.n + ': ' + simple.c(F)[0] + '. (La forma continua sería ' + c[0] + ', pero casi no se usa con este verbo.)', [], { pide: 'conjugar', verbo: F.b });
    }
    return resp(t, '«' + F.b + '»' + (F.es ? ' (' + F.es + ')' : '') + ' en ' + t.n + '. Afirmativa: ' + c[0] + '. Negativa: ' + c[1] + '. Pregunta: ' + fin(c[2]), [], { pide: 'conjugar', verbo: F.b });
  }

  // ---------- Corrección de errores frecuentes con tiempos (reglas) ----------
  var SUJ = '(i|you|we|they|he|she|it|my \\w+|the \\w+|\\w+)';
  var FIN_PASADO = /\b(yesterday|ago|last (night|week|month|year|monday|tuesday|wednesday|thursday|friday|saturday|sunday|summer|weekend)|in (19|20)\d\d|when i was)\b/;
  function frase(q) {
    var m = /["“«]([^"”»]{3,120})["”»]/.exec(q) || /(?:^|\s)'([^']{3,120})'(?:\s|$|[?.!])/.exec(q);
    var s = (m ? m[1] : q).trim();
    // «está bien I am knowing», «es correcto she don't work», «corrígeme: ...»: solo la frase en inglés
    return s.replace(/^\s*[¿¡]?\s*(est[aá] bien( dicho)?|es correcto|esta correcto|est[aá] mal|se dice|se puede decir|corr[ií]ge(me)?( esto| esta frase)?|revisa( esta frase)?|como se corrige)\s*[:,]?\s*/i, '').trim();
  }
  function pareceFraseIngles(s) { return /\b(i|you|we|they|he|she|it|my|the)\b/i.test(s) && /\b(have|has|had|did|didn'?t|does|doesn'?t|do|don'?t|am|is|are|was|were|will|won'?t|i'm|you're|we're|they're|he's|she's|it's|going to)\b/i.test(s); }
  function corregir1(s0) {
    var s = ' ' + s0.toLowerCase().replace(/[.!?]+$/, '').replace(/\b(do|does|did|is|are|was|were|have|has|wo|ca)nt\b/g, "$1n't") + ' ', m, F;
    // 1) have/has + pasado irregular (I have went → I have gone)
    m = /\b(have|has|had)( not|n't)?( already| just| never| ever)? (\w+)\b/.exec(s);
    if (m) { var b1 = baseDe(m[4]); if (b1 && b1.como === 'pasado') { F = formasDe(b1.v); if (F && F.pp !== m[4]) return { mal: m[0].trim(), bien: m[0].trim().replace(new RegExp('\\b' + m[4] + '$'), F.pp), t: m[1] === 'had' ? 'pasado-perfecto' : 'presente-perfecto',
      porque: 'Después de ' + m[1] + ' va el participio, no el pasado: ' + F.b + ' → ' + F.p + ' → ' + F.pp + '.' }; } }
    // 2) presente perfecto + momento terminado (I have seen him yesterday → I saw him yesterday)
    m = /\b(i|you|we|they|he|she|it)( have| has|'ve|'s) (\w+)\b/.exec(s);
    var sinDesde = s.replace(/\bsince (last \w+|\w+ \w+ ago)\b/g, ' ');   // since last summer: punto de partida, va bien con el presente perfecto
    if (m && FIN_PASADO.test(sinDesde)) { var b2 = baseDe(m[3]); if (b2 && (b2.como === 'participio' || b2.como === 'ambos')) { F = formasDe(b2.v); if (F) return { mal: m[0].trim(), bien: m[1] + ' ' + F.p, t: 'pasado-simple',
      porque: 'Con un momento terminado del pasado (' + FIN_PASADO.exec(sinDesde)[0] + ') se usa el pasado simple, no el presente perfecto.' }; } }
    // 3) did / didn't / does / doesn't / do / don't + verbo conjugado (didn't went, does she works)
    m = /\b(did|didn't|did not|does|doesn't|does not|do|don't|do not)( (i|you|we|they|he|she|it))? (\w+)\b/.exec(s);
    if (m && m[4] !== 'not') { var b3 = baseDe(m[4]); if (b3 && b3.como !== 'base' && b3.v !== m[4] && b3.como !== 'gerundio') return { mal: m[0].trim(), bien: m[0].trim().replace(new RegExp('\\b' + m[4] + '$'), b3.v), t: /^did/.test(m[1]) ? 'pasado-simple' : 'presente-simple',
      porque: 'Después de ' + m[1].replace(' not', '') + ' el verbo va en forma base: ' + b3.v + ', no ' + m[4] + '.' }; }
    // 4) will + to / -s / -ed / -ing (will goes, will to go)
    m = /\b(will|won't)( to)? (\w+)\b/.exec(s);
    if (m && m[3] !== 'be' && m[3] !== 'have' && m[3] !== 'not') { var b4 = baseDe(m[3]); if (m[2] || (b4 && b4.como !== 'base' && b4.v !== m[3])) { var vb = b4 ? b4.v : m[3]; return { mal: m[0].trim(), bien: m[1] + ' ' + vb, t: 'futuro-will',
      porque: 'Después de will el verbo va en forma base: sin to, sin -s y sin -ed.' }; } }
    // 4b) going to sin am / is / are (I going to buy → I'm going to buy). 16 dic 2026, curso FUTURO de la Academia.
    m = /(^|\s)(i|you|we|they|he|she|it) (not )?going to (\w+)\b/.exec(s);
    if (m && /\b(am|is|are|isn't|aren't|was|were|what|where|when|why|how)\s+$/.test(s.slice(0, m.index + m[1].length))) m = null;   // pregunta: Are you going to...?
    if (m && aprobado('futuro-going-to')) { var b4b = baseDe(m[4]); var vb4b = b4b ? b4b.v : m[4]; var be4b = { i: "I'm", you: "you're", we: "we're", they: "they're", he: "he's", she: "she's", it: "it's" }[m[2]];
      return { mal: m[0].trim(), bien: be4b + ' ' + (m[3] ? 'not ' : '') + 'going to ' + vb4b, t: 'futuro-going-to', porque: 'Going to necesita am, is o are delante: I\'m going to, she\'s going to, they\'re going to.' }; }
    // 4c) going to + verbo con -s, en pasado o con -ing (she is going to buys → she is going to buy)
    m = /\b(am|is|are|'m|'re|'s|isn't|aren't)( not)? going to (\w+)\b/.exec(s);
    if (m && aprobado('futuro-going-to')) { var b4c = baseDe(m[3]); if (b4c && b4c.como !== 'base' && b4c.v !== m[3]) return { mal: 'going to ' + m[3], bien: 'going to ' + b4c.v, t: 'futuro-going-to', porque: 'Después de going to el verbo va en forma base: sin -s, sin -ed y sin -ing.' }; }
    // 5) am/is/are/was/were + verbo base de acción (she is work now → she is working now)
    m = /\b(i am|i'm|you are|you're|we are|we're|they are|they're|he is|he's|she is|she's|it is|it's|i was|he was|she was|it was|you were|we were|they were) (\w+)\b/.exec(s);
    if (m) { var b5 = baseDe(m[2]); var noPasiva = ['put', 'cut', 'set', 'let', 'hit', 'hurt', 'shut', 'cost', 'read', 'open', 'close', 'free', 'like', 'agree', 'want', 'need', 'know', 'mean',
        // 15 dic 2026: palabras que también son adjetivos («it's clean», «it's light», «the room is empty»): no son un verbo sin -ing.
        'clean', 'clear', 'light', 'dry', 'empty', 'warm', 'cool', 'quiet', 'calm', 'slow', 'wet', 'tidy', 'present', 'fine', 'smooth', 'ready', 'right', 'wrong', 'last', 'fit', 'busy', 'better', 'double', 'separate', 'perfect', 'correct', 'complete', 'live', 'still', 'even', 'fast', 'level', 'secure', 'safe', 'blind', 'narrow', 'open', 'round', 'square', 'total', 'equal', 'average', 'clean', 'loose', 'tight', 'sharp', 'brown', 'yellow', 'green', 'black', 'white', 'red', 'blue', 'gray', 'grey', 'cold', 'hot', 'dark', 'bright', 'short', 'long', 'low', 'high', 'mean', 'kind', 'cross', 'upset', 'sick', 'close'];
      if (b5 && b5.como === 'base' && noPasiva.indexOf(b5.v) < 0 && /\b(now|right now|at the moment|today|this week|every|when|while)\b|$/.test(s)) { F = formasDe(b5.v); if (F) return { mal: m[0].trim(), bien: m[1] + ' ' + F.g, t: /was|were/.test(m[1]) ? 'pasado-continuo' : 'presente-continuo',
        porque: 'Con am, is, are, was o were la acción en progreso lleva -ing: ' + m[1] + ' ' + F.g + '. Si es una rutina, usa el presente simple sin am, is ni are.' }; } }
    // 7) Verbo de estado en forma continua (I'm knowing → I know, she is wanting → she wants)
    m = /\b(i am|i'm|you are|you're|we are|we're|they are|they're|he is|he's|she is|she's|it is|it's) (knowing|wanting|liking|loving|hating|needing|preferring|believing|understanding|remembering|meaning|owning|belonging|seeming)\b/.exec(s);
    if (m && aprobado('estado')) { var b7 = null; ESTADO.forEach(function (v) { if (!b7 && formasDe(v) && formasDe(v).g === m[2]) b7 = { v: v }; }); if (b7) { F = formasDe(b7.v); if (F) { var sj = m[1].replace(/'(m|re|s)$|\s(am|are|is)$/, ''); var ter = /^(he|she|it)$/.test(sj); return { mal: m[0], bien: sj + ' ' + (ter ? F.s : F.b), t: 'presente-simple',
      porque: '«' + F.b + '» es un verbo de estado: normalmente no se usa en forma continua, sino en presente simple.' + (F.b === 'love' || F.b === 'like' ? ' «I\'m loving...» se oye en la conversación informal y en la publicidad para decir que algo te encanta en este momento, pero al escribir o en un examen usa el presente simple.' : ''), suave: F.b === 'love' || F.b === 'like' }; } } }
    // 6) Concordancia del auxiliar con el sujeto (they has → they have, he have → he has, we was → we were, she are → she is)
    var CONC = [[/\b(i|you|we|they) has\b/, 'has', 'have', 'Con I, you, we y they se usa have; has es solo para he, she e it.', 'presente-perfecto'],
      [/\b(he|she|it) have\b/, 'have', 'has', 'Con he, she e it se usa has, no have.', 'presente-perfecto'],
      [/\b(you|we|they) was\b/, 'was', 'were', 'Con you, we y they el pasado de to be es were.', 'pasado-simple'],
      [/\b(i|he|she|it) were\b/, 'were', 'was', 'Con I, he, she e it el pasado de to be es was (salvo en «If I were you»).', 'pasado-simple'],
      [/\b(he|she|it) are\b/, 'are', 'is', 'Con he, she e it se usa is.', 'presente-simple'],
      [/\b(you|we|they) is\b/, 'is', 'are', 'Con you, we y they se usa are.', 'presente-simple'],
      [/\b(i|you|we|they) does\b/, 'does', 'do', 'Con I, you, we y they se usa do; does es solo para he, she e it.', 'presente-simple'],
      [/\b(he|she|it) do\b(?! not| n't)/, 'do', 'does', 'Con he, she e it se usa does.', 'presente-simple']];
    if (!/\b(if|wish|wished|as if|as though|if only)\s+(i|he|she|it)\s+were\b|\bwere (i|he|she|it)\b/.test(s)) for (var k = 0; k < CONC.length; k++) { var mc = CONC[k][0].exec(s); if (mc && /\b(do|does|did|don't|doesn't|didn't|will|won't|would|can|can't|could|should|must|might|may|to|let|make|made|help|helped)\s+$/.test(s.slice(0, mc.index))) mc = null;   // «Does she have to...», «let him go»: el verbo va en forma base (16 dic 2026)
      if (mc && k === 3 && mc[1] === 'i' && /\band\s*$/.test(s.slice(0, mc.index))) mc = null;   // «My brother and I were»: sujeto plural (16 dic 2026; sin lookbehind por Safari viejo)
      if (mc) return { mal: mc[0], bien: mc[0].replace(new RegExp('\\b' + CONC[k][1] + '$'), CONC[k][2]), t: CONC[k][4], porque: CONC[k][3] }; }
    return null;
  }
  function correccion(q) {
    var s = frase(q);
    if (!pareceFraseIngles(s) || s.split(' ').length > 18) return null;
    var c = corregir1(s); if (!c) return null;
    s = s.replace(/\b(do|does|did|is|are|was|were|have|has|wo|ca)nt\b/gi, "$1n't");
    var t = POR_ID[c.t], correcta = s.replace(new RegExp(c.mal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), c.bien);
    correcta = correcta.replace(/\bi\b/g, 'I').replace(/\bi'(m|ve|ll|d)\b/g, "I'$1");
    correcta = correcta.charAt(0).toUpperCase() + correcta.slice(1);
    var r = { texto: (c.suave ? 'En inglés estándar lo natural es «' : 'Casi. Lo correcto es «') + correcta.replace(/\s+$/, '') + '». ' + c.porque, ej: [], tipo: 'tiempo-correccion', tema: t.tema || null, tiempo: t.id, correcta: correcta, termino: correcta, porque: c.porque };
    var e = enlace(t); if (e.ref && aprobado(t.id)) { r.ref = e.ref; r.refTexto = e.refTexto; }
    return r;
  }

  var OTRO_TEMA = /\b(reported speech|estilo indirecto|discurso indirecto|voz pasiva|pasiva|passive|condicional|condicionales|conditional|subjuntivo|subjunctive|causativ|wish|ojala|modal|modales|would have|should have|must have|could have|relative|relativ)\b/;
  var RECURSO = /\b(curso|cursos|clase|clases|leccion|lecciones|video|videos|link|enlace|pagina|tienen|tienes|hay algun|donde (esta|estan|encuentro|veo|practico)|llevame|abre|abrir|ir a|libro|examen|evaluacion|constancia|insignia)\b/;
  // ---------- ¿Qué tiempo es esta frase? (reglas de estructura) ----------
  var DETS = /^(a|an|the|my|your|his|her|our|their|this|that|some|any|no|two|three|lunch|breakfast|dinner|fun|time|to)$/;
  function tiempoDeFrase(s0) {
    var s = ' ' + String(s0).toLowerCase().replace(/[.!?]+$/, '') + ' ', m;
    if (/\b(will|'ll) have been \w+ing\b/.test(s)) return 'futuro-perfecto-continuo';
    if ((m = /\b(will|'ll|won't) have (\w+)\b/.exec(s)) && !DETS.test(m[2])) return 'futuro-perfecto';
    if (/\b(will|'ll|won't) be \w+ing\b/.test(s)) return 'futuro-continuo';
    if (/\bhad been \w+ing\b/.test(s)) return 'pasado-perfecto-continuo';
    if ((m = /\b(had|hadn't|'d) (already |just |never |ever )?(\w+)\b/.exec(s)) && !DETS.test(m[3]) && baseDe(m[3]) && /participio|ambos/.test(baseDe(m[3]).como)) return 'pasado-perfecto';
    if (/\b(have|has|'ve|haven't|hasn't) been \w+ing\b/.test(s)) return 'presente-perfecto-continuo';
    if ((m = /\b(have|has|'ve|haven't|hasn't) (already |just |never |ever |not )?(\w+)\b/.exec(s)) && !DETS.test(m[3]) && (m[3] === 'been' || (baseDe(m[3]) && /participio|ambos/.test(baseDe(m[3]).como)))) return 'presente-perfecto';
    if (/\b(am|is|are|'m|'re|'s|isn't|aren't) (not )?going to \w+/.test(s)) return 'futuro-going-to';
    if (/\b(am|is|are|'m|'re|isn't|aren't) (not )?\w+ing\b/.test(s)) return 'presente-continuo';
    if (/\b(was|were|wasn't|weren't) (not )?\w+ing\b/.test(s)) return 'pasado-continuo';
    if (/\b(will|'ll|won't) \w+/.test(s)) return 'futuro-will';
    if (/\b(did|didn't)\b/.test(s)) return 'pasado-simple';
    if ((m = /\b(had) (\w+)\b/.exec(s)) && DETS.test(m[2])) return 'pasado-simple';
    if ((m = /\b(has|have) (\w+)\b/.exec(s)) && DETS.test(m[2]) && m[2] !== 'to') return 'presente-simple';
    var ws = s.trim().split(' '); if (ws.length < 2) return null;
    if (/^(do|does|don't|doesn't)$/.test(ws[0])) return 'presente-simple';
    if (/^(did|didn't)$/.test(ws[0])) return 'pasado-simple';
    var w = ws[1] === 'always' || ws[1] === 'never' || ws[1] === 'usually' ? ws[2] : ws[1];
    if (/^(was|were)$/.test(w)) return 'pasado-simple';
    if (/^(am|is|are|'m|do|does|don't|doesn't)$/.test(w)) return 'presente-simple';
    var b = baseDe(w); if (!b) return null;
    if (b.como === 'pasado' || (b.como === 'ambos' && /ed$/.test(w))) return 'pasado-simple';
    if (b.como === 'base' || b.como === 'tercera') return 'presente-simple';
    return null;
  }
  function queTiempo(q) {
    var n = norm(q), m = /^(?:y )?(?:en )?(?:que|cual|q) tiempo(?: verbal)? (?:es|esta|seria|usa)(?: la frase| esta frase| esto)?\s+(.+)$|^(?:en )?que tiempo esta (?:la frase )?(.+)$/.exec(n);
    if (!m) return null;
    var fr = frase(q); if (!/^[a-z' ]+$/i.test(fr.replace(/[.!?,]/g, '')) || fr.split(' ').length < 2) fr = (m[1] || m[2]);
    var id = tiempoDeFrase(fr); if (!id) return null;
    var tt = POR_ID[id];
    return resp(tt, '«' + fr.replace(/^./, function (c) { return c.toUpperCase(); }) + '» está en ' + tt.n + '. ' + tt.forma.split('. ')[0] + '.', [], { pide: 'que-tiempo' });
  }

  // ---------- «¿Está bien...?» con una frase en futuro bien armada (16 dic 2026, curso FUTURO) ----------
  // Solo confirma la ESTRUCTURA del futuro (will + verbo base, am/is/are + going to + verbo base, con la persona correcta):
  // no dice que todo lo demás de la frase esté bien.
  function confirmaFuturo(q) {
    if (!/\b(esta bien|es correcto|esta correcto|is (this|it) correct|se dice asi)\b/.test(norm(q))) return null;
    var s0 = frase(q); if (!pareceFraseIngles(s0) || s0.split(' ').length > 14) return null;
    var s = ' ' + s0.toLowerCase().replace(/[.!?]+$/, '') + ' ', m, id = null;
    if ((m = /(^|\s)(i'm|i am|you're|you are|we're|we are|they're|they are|he's|he is|she's|she is|it's|it is)( not)? going to (\w+)\b/.exec(s)) && baseDe(m[4]) && baseDe(m[4]).como === 'base') id = 'futuro-going-to';
    else if ((m = /(^|\s)(i|you|we|they|he|she|it)('ll| will| won't| will not) (\w+)\b/.exec(s)) && baseDe(m[4]) && baseDe(m[4]).como === 'base') id = 'futuro-will';
    else if ((m = /^\s*(will|won't) (i|you|we|they|he|she|it) (\w+)\b/.exec(s)) && baseDe(m[3]) && baseDe(m[3]).como === 'base') id = 'futuro-will';
    if (!id || !aprobado(id)) return null;
    var tt = POR_ID[id]; if (!tt) return null;
    var fr = s0.replace(/^./, function (c) { return c.toUpperCase(); });
    var partes = tt.forma.split('. '), parte = /\?\s*$/.test(s0) ? (partes.filter(function (x) { return /^Pregunta/.test(x); })[0] || partes[0]) : /\b(not|won't|isn't|aren't)\b/.test(s) ? (partes.filter(function (x) { return /^Negativa/.test(x); })[0] || partes[0]) : partes[0];
    return resp(tt, 'La estructura del futuro está bien armada en «' + fr + '»: es ' + tt.n + '. ' + parte.replace(/\.$/, '') + '.', [], { pide: 'confirma' });
  }

  // ---------- Should, must y have to en una frase para revisar (16 dic 2026, curso SHOULD, MUST y HAVE TO) ----------
  // Corrige los errores de forma que enseña el curso y, si no hay ninguno, confirma solo la ESTRUCTURA del modal.
  var REF_MOD = { ref: 'articulo-verbos-modales.html', refTexto: 'Clase: verbos modales' };
  function modalResp(texto, corr) { var r = { texto: texto, ej: [], tipo: corr ? 'tiempo-correccion' : 'modal', tema: 'modales-obligacion', tiempo: null, ref: REF_MOD.ref, refTexto: REF_MOD.refTexto }; if (corr) r.correccion = corr; return r; }
  function modales(q) {
    var pide = /\b(esta bien|es correcto|esta correcto|is (this|it) correct|se dice asi|corrige|corrigeme)\b/.test(norm(q));
    var s0 = frase(q); if (!/\b(should|shoulds|must|musts|mustn'?t|shouldn'?t|have to|has to|had to|hasn'?t to|haven'?t to|(?:have|has) (?:i|you|we|they|he|she|it) to)\b/i.test(s0) || s0.split(' ').length > 14) return null;
    if (!/\b(i|you|we|they|he|she|it|my|the|your|his|her|our|their|everyone|students|visitors)\b/i.test(s0)) return null;
    var s = ' ' + s0.toLowerCase().replace(/[.!?]+$/, '').replace(/\b(do|does|did|has|have|should|must)nt\b/g, "$1n't") + ' ', m;
    var bien = function (mal, ok) { var c = s0.replace(new RegExp(mal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ok); c = c.replace(/\bi\b/g, 'I'); return c.charAt(0).toUpperCase() + c.slice(1); };
    if ((m = /\b(should|must)s\b/.exec(s))) return modalResp('Casi. Lo correcto es «' + bien(m[0], m[1]) + '». ' + m[1].replace(/^./, function (c) { return c.toUpperCase(); }) + ' es igual con todas las personas: nunca lleva -s.', m[0]);
    if ((m = /\b(do|does|did) (i|you|we|they|he|she|it) (should|must)\b/.exec(s))) return modalResp('Casi. ' + m[3].replace(/^./, function (c) { return c.toUpperCase(); }) + ' no va con do: para preguntar, ' + m[3] + ' va primero («' + m[3].replace(/^./, function (c) { return c.toUpperCase(); }) + ' ' + (m[2] === 'i' ? 'I' : m[2]) + '...?»).', m[0]);
    if ((m = /\b(don't|do not|doesn't|does not) (must|should)\b/.exec(s))) return modalResp('Casi. ' + m[2].replace(/^./, function (c) { return c.toUpperCase(); }) + ' se niega con not después: ' + m[2] + "n't" + (m[2] === 'must' ? ' (está prohibido). Si quieres decir que no es necesario, usa don\'t have to.' : '.'), m[0]);
    if ((m = /\b(should|must|shouldn't|mustn't)( to)? (\w+)\b/.exec(s)) && m[3] !== 'not' && m[3] !== 'have') { var bm = baseDe(m[3]); if (m[2] || (bm && bm.como !== 'base' && bm.v !== m[3])) { var vb = bm ? bm.v : m[3]; return modalResp('Casi. Lo correcto es «' + bien(m[0].trim(), m[1] + ' ' + vb) + '». Después de ' + m[1].replace(/n't$/, '') + ' el verbo va directo y sin cambios: sin to, sin -s y sin -ed.', m[0].trim()); } }
    if ((m = /\b(doesn't|does not|does|did|didn't|don't|do not|do)( \w+)? has to\b/.exec(s))) return modalResp('Casi. Lo correcto es «' + bien(m[0].trim(), m[0].trim().replace(/has to$/, 'have to')) + '». Después de do, does o did va have to, nunca has to.', m[0].trim());
    if ((m = /\b(he|she|it|[a-z]+) (hasn't|has not) to\b/.exec(s))) return modalResp('Casi. Lo correcto es «' + bien(m[0].trim(), m[1] + " doesn't have to") + "». Have to se niega con don't o doesn't: " + m[1] + " doesn't have to.", m[0].trim());
    if ((m = /\b(i|you|we|they) (haven't|have not) to\b/.exec(s))) return modalResp('Casi. Lo correcto es «' + bien(m[0].trim(), m[1] + " don't have to") + "». Have to se niega con don't o doesn't.", m[0].trim());
    var SING_N = 'mother|father|mom|dad|sister|brother|son|daughter|boss|teacher|friend|aunt|uncle|cousin|wife|husband|grandmother|grandfather|grandma|grandpa|baby|doctor|neighbor|manager|nurse|driver|student';
    // have to completo (16 dic 2026, pedido de Leo): concordancia de don't/doesn't y do/does, preguntas con have al principio y must en pasado.
    var SUJ3 = '(?:he|she|it|(?:my|your|his|her|our|their|the) (?:' + SING_N + '))';
    if ((m = new RegExp('(^|\\s)(' + SUJ3 + ") (don't|do not) have to\\b").exec(s))) return modalResp('Casi. Lo correcto es «' + bien(m[0].trim(), m[2] + " doesn't have to") + "». Con he, she, it (o una sola persona) se usa doesn't have to.", m[0].trim());
    if ((m = /(^|\s)(i|you|we|they) (doesn't|does not) have to\b/.exec(s))) return modalResp('Casi. Lo correcto es «' + bien(m[0].trim(), m[2] + " don't have to") + "». Con I, you, we y they se usa don't have to.", m[0].trim());
    if ((m = new RegExp('^\\s*do (' + SUJ3 + ') have to\\b').exec(s))) return modalResp('Casi. Lo correcto es «' + bien(m[0].trim(), 'does ' + m[1] + ' have to') + '». Con he, she, it (o una sola persona) la pregunta empieza con does.', m[0].trim());
    if ((m = /^\s*does (i|you|we|they) have to\b/.exec(s))) return modalResp('Casi. Lo correcto es «' + bien(m[0].trim(), 'do ' + m[1] + ' have to') + '». Con I, you, we y they la pregunta empieza con do.', m[0].trim());
    if ((m = /^\s*(have|has) (i|you|we|they|he|she|it) to (\w+)\b/.exec(s))) { var aux = /^(he|she|it)$/.test(m[2]) ? 'does' : 'do'; return modalResp('En el inglés de hoy esta pregunta se hace con ' + aux + ': «' + bien(m[0].trim(), aux + ' ' + m[2] + ' have to ' + m[3]) + '».', m[0].trim()); }
    if ((m = /\b(yesterday|last (?:night|week|month|year|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|\w+ ago)\b/.exec(s)) && (m = /\bmust (\w+)\b/.exec(s)) && m[1] !== 'have' && m[1] !== 'be' && baseDe(m[1]) && baseDe(m[1]).como === 'base') return modalResp('Casi. Para una obligación en el pasado se usa had to: «' + bien(m[0], 'had to ' + m[1]) + '». Must no tiene una forma de pasado para esto.', m[0]);
    if ((m = new RegExp('\\b(my|your|his|her|our|their|the) (' + SING_N + ') have to\\b').exec(s)) && !/\b(do|does|did|doesn't|didn't|will|would|can|could|might|may)\s+$/.test(s.slice(0, m.index))) return modalResp('Casi. Lo correcto es «' + bien(m[0].trim(), m[1] + ' ' + m[2] + ' has to') + '». Con una sola persona, como he o she, se usa has to.', m[0].trim());
    if ((m = /\b(have|has|had) to (\w+)\b/.exec(s))) { var bh = baseDe(m[2]); if (bh && bh.como !== 'base' && bh.v !== m[2]) return modalResp('Casi. Lo correcto es «' + bien(m[0].trim(), m[1] + ' to ' + bh.v) + '». Después de to el verbo va en forma base.', m[0].trim()); }
    if (!pide) return null;
    // Sin errores de forma: se confirma la estructura (no todo lo demás de la frase).
    var fr = s0.replace(/^./, function (c) { return c.toUpperCase(); }), qu = null;
    if ((m = /\b(mustn't|must not) (\w+)/.exec(s)) && baseDe(m[2]) && baseDe(m[2]).como === 'base') qu = 'mustn\'t + verbo base: está prohibido';
    else if ((m = /\b(don't|doesn't) have to (\w+)/.exec(s)) && baseDe(m[2]) && baseDe(m[2]).como === 'base') qu = 'don\'t / doesn\'t have to + verbo base: no es necesario';
    else if ((m = /\b(shouldn't|should not) (\w+)/.exec(s)) && baseDe(m[2]) && baseDe(m[2]).como === 'base') qu = 'shouldn\'t + verbo base: un consejo de no hacerlo';
    else if ((m = /\bshould (\w+)/.exec(s)) && baseDe(m[1]) && baseDe(m[1]).como === 'base') qu = 'should + verbo base: un consejo';
    else if ((m = /\bmust (\w+)/.exec(s)) && baseDe(m[1]) && baseDe(m[1]).como === 'base') qu = 'must + verbo base: una obligación o una regla';
    else if ((m = /(^|\s)(i|you|we|they|he|she|it) didn't have to (\w+)/.exec(s)) && baseDe(m[3]) && baseDe(m[3]).como === 'base') qu = 'didn\'t have to + verbo base: no fue necesario (con todas las personas)';
    else if ((m = /^\s*did (i|you|we|they|he|she|it) have to (\w+)/.exec(s)) && baseDe(m[2]) && baseDe(m[2]).como === 'base') qu = 'did + have to + verbo base: pregunta si fue necesario (con todas las personas)';
    else if ((m = /^\s*(do|does) (i|you|we|they|he|she|it) have to (\w+)/.exec(s)) && baseDe(m[3]) && baseDe(m[3]).como === 'base' && (m[1] === 'does') === /^(he|she|it)$/.test(m[2])) qu = m[1] + ' + have to + verbo base: una pregunta sobre una obligación';
    else if ((m = /(^|\s)(i|you|we|they|he|she|it) had to (\w+)/.exec(s)) && baseDe(m[3]) && baseDe(m[3]).como === 'base') qu = 'had to + verbo base: una obligación en el pasado (con todas las personas)';
    else if ((m = /(^|\s)(i|you|we|they|he|she|it) (have|has|had) to (\w+)/.exec(s)) && baseDe(m[4]) && baseDe(m[4]).como === 'base' && (m[3] === 'had' || (m[3] === 'has') === /^(he|she|it)$/.test(m[2]))) qu = m[3] + ' to + verbo base: una obligación';
    else if ((m = /^\s*(do|does) (i|you|we|they|he|she|it) have to (\w+)/.exec(s)) && baseDe(m[3]) && baseDe(m[3]).como === 'base' && (m[1] === 'does') === /^(he|she|it)$/.test(m[2])) qu = m[1] + ' + have to + verbo base: una pregunta sobre una obligación';
    if (!qu) return null;
    return modalResp('La estructura está bien armada en «' + fr + '»: ' + qu + '.', null);
  }

  // ---------- Entrada principal ----------
  // ctx (opcional): { verbo } para «conjuga X», y RisoSaber.verboEspanol para verbos en español.
  function responder(q, o) {
    o = o || {};
    var n0 = norm(q); if (!n0 || n0.length > 160) return null;
    var qt = queTiempo(q); if (qt) return qt;
    var cr = correccion(q); if (cr) return cr;
    var cf = confirmaFuturo(q); if (cf) return cf;
    var md = modales(q); if (md) return md;
    // Preguntas por los recursos del sitio («¿tienen curso de pasado simple?», «link de la clase del presente perfecto»):
    // las responde el resto de Riso con el curso, la clase o la práctica.
    if (RECURSO.test(n0)) return null;
    // La pregunta es sobre OTRO tema que menciona un tiempo («reported speech en pasado perfecto», «pasiva en presente
    // perfecto», «condicionales con pasado perfecto»): este módulo no lo sabe y no contesta solo la parte del tiempo.
    if (OTRO_TEMA.test(n0)) return null;
    // «¿cómo se dice comer en pasado?», «cómo digo dormir en presente continuo»: un verbo (en español o inglés) en un tiempo.
    var md = /^(?:y )?(?:como se dice|como digo|como se escribe|como queda|como seria) (?:el verbo )?([a-z]{2,15}) en (?:el )?(.+)$/.exec(n0);
    if (md) {
      var tsd = tiemposEn(corregir(md[2])); if (!tsd.length) for (var j = 0; j < SUELTOS.length; j++) if (SUELTOS[j][1].test(md[2])) { tsd = [SUELTOS[j][0]]; break; }
      var vd = md[1]; if (o.verboEspanol) { var ved = o.verboEspanol('conjuga ' + vd); if (ved && ved.en) vd = ved.en.split(' ')[0]; }
      var Fd = tsd.length ? formasDe(vd) : null;
      if (Fd) return conjugar(POR_ID[tsd[0]], Fd);
    }
    var n = corregir(n0), ts = tiemposEn(n);
    // «conjuga eat en todos los tiempos»: los tiempos aprobados, una línea cada uno.
    if (PIDE.conjugar.test(n) && /\btodos los tiempos\b/.test(n)) {
      var mt = /\b(?:conjuga(?:r|me)?|conjugacion de)\s+(?:el\s+)?(?:verbo\s+)?([a-z]{2,15})\b/.exec(n), vt = mt ? mt[1] : null;
      if (vt && o.verboEspanol) { var vte = o.verboEspanol('conjuga ' + vt); if (vte && vte.en) vt = vte.en.split(' ')[0]; }
      var Ft = vt ? formasDe(vt) : null; if (!Ft) return null;
      var lineas = APROBADOS.filter(function (id) { return POR_ID[id]; }).map(function (id) { var tt = POR_ID[id]; return tt.n.charAt(0).toUpperCase() + tt.n.slice(1) + ': ' + tt.c(Ft)[0].split(' / ')[0]; });
      return { texto: '«' + Ft.b + '»' + (Ft.es ? ' (' + Ft.es + ')' : '') + ' con I en los tiempos más usados. ' + lineas.join('. ') + '. Si quieres uno en negativo o en pregunta, dime cuál.', ej: [], tipo: 'tiempo', tema: null, verbo: Ft.b, ref: 'articulo-verbos-irregulares.html', refTexto: 'Verbos irregulares' };
    }
    var pide = null; ['diferencia', 'conjugar', 'negativo', 'pregunta', 'forma', 'uso', 'ejemplos'].some(function (k) { if (PIDE[k].test(n)) { pide = k; return true; } return false; });
    if (!ts.length) {
      // «¿cuántos tiempos verbales hay?», «lista de tiempos verbales» (sin un tiempo concreto)
      if (PIDE.lista.test(n) && !PIDE.ejercicios.test(n)) return aprobado('resumen') ? { texto: RESUMEN.texto, ej: [], tipo: 'tiempo', tema: null, tiempo: 'presente-simple', pide: 'lista' } : pendiente(null);
      // Verbos de estado: «¿qué son los verbos de estado?», «stative verbs», «¿por qué no se dice I'm knowing?»
      if (aprobado('estado') && /\b(verbos? de estado|stative verbs?|state verbs?|verbos estativos|non continuous verbs)\b|\b(i'?m|i am|is|are) (knowing|wanting|liking|loving|needing|believing|understanding|owning|belonging)\b.*\b(por que|porque|se puede|esta bien|correcto)\b|\b(por que|porque) no se (dice|puede decir)\b.*\b(knowing|wanting|liking|needing|understanding)\b/.test(n))
        return { texto: ESTADO_TEXTO, ej: ESTADO_EJ.slice(0, 2), tipo: 'tiempo', tema: 'presente-continuo', tiempo: 'presente-continuo', pide: 'estado' };
      // Sueltos solo con una forma pedida: «negativo en pasado», «preguntas en presente con he», «conjuga eat en futuro».
      if (pide && /^(negativo|pregunta|forma|conjugar)$/.test(pide) && !/\b(de|del) (verbo )?[a-z]+$/.test(n)) {
        for (var i = 0; i < SUELTOS.length; i++) if (SUELTOS[i][1].test(n)) { ts = [SUELTOS[i][0]]; break; }
      }
      if (!ts.length) return null;
    }
    if (PIDE.ejercicios.test(n) && !pide) return null;   // «ejercicios de presente perfecto»: la práctica la da el resto de Riso
    var t = POR_ID[ts[0]];
    if (pide === 'diferencia' && ts.length >= 2) {
      if (ts[0].indexOf('futuro') === 0 && ts[1].indexOf('futuro') === 0 && /will/.test(n) && /going/.test(n)) return null;   // will vs going to: la ficha aprobada del sitio
      return diferencia(t, POR_ID[ts[1]]);
    }
    if (pide === 'conjugar' || (!pide && /^(?:conjuga |el verbo )?([a-z]{2,15}) en /.test(n))) {
      var mv = /\b(?:conjuga(?:r|me)?|conjugacion de)\s+(?:el\s+)?(?:verbo\s+)?([a-z]{2,15})\b/.exec(n) || /^(?:el verbo )?([a-z]{2,15}) en /.exec(n);
      var v = mv ? mv[1] : null;
      if (v && o.verboEspanol) { var ve = o.verboEspanol('conjuga ' + v); if (ve && ve.en) v = ve.en.split(' ')[0]; }
      var F = v ? formasDe(v) : null;
      if (F) return conjugar(t, F);
      if (pide === 'conjugar') return null;
    }
    return explicar(t, pide === 'diferencia' ? null : pide, o);
  }

  // ---------- Seguimiento («¿y en negativo?», «otro ejemplo», «¿y en pasado?», «¿por qué?») ----------
  // c: lo último que respondió este módulo { tiempo, pide, verbo, usados }.
  var SEG = [
    ['negativo', /^(y |e )?(en |la |el )?(negativo|negativa|negacion|forma negativa)( como es| como seria)?$|^(y )?como (seria|es|queda) en negativo$|^y si es negativo$/],
    ['pregunta', /^(y |e )?(en |la |el |como )?(pregunta|interrogativo|interrogativa|forma interrogativa|como pregunto|como se pregunta)( como es| como seria)?$|^(y )?como (seria|es|queda) en pregunta$/],
    ['forma', /^(y )?como se forma$|^(y )?(cual es la )?estructura$/],
    ['uso', /^(y )?(por que|porque|xq|pq)( se usa| lo uso| se utiliza| se dice| es asi)?$|^(y )?(cuando|para que) (se usa|lo uso|sirve|se utiliza)$/],
    ['ejemplos', /^(dame |me das |quiero )?(otro|otra|mas) (ejemplo|ejemplos|oracion|frase)s?( mas)?$|^(otro|mas) ejemplo( por favor)?$|^(un |dame un |dame )?ejemplo$/],
    ['pasado', /^(y |e )?(en |el )?pasado$|^(y )?como (seria|es|queda) en pasado$/],
    ['presente', /^(y |e )?(en |el )?presente$|^(y )?como (seria|es|queda) en presente$/],
    ['futuro', /^(y |e )?(en |el )?futuro$|^(y )?como (seria|es|queda) en futuro$/],
    ['tercera', /^(y )?(con|para) (he|she|it|el|ella)$/]
  ];
  function seguimiento(q, c) {
    if (!c || !c.tiempo) return null;
    var n = norm(q).replace(/\bpor favor\b/, '').trim(), que = null;
    SEG.some(function (x) { if (x[1].test(n)) { que = x[0]; return true; } return false; });
    if (!que) return null;
    var t = POR_ID[c.tiempo]; if (!t) return null;
    if (que === 'pasado' || que === 'presente' || que === 'futuro') {
      var otro = POR_ID[t[que]]; if (!otro) return null;
      if (c.verbo) { var F0 = formasDe(c.verbo); if (F0) return conjugar(otro, F0); }
      return explicar(otro, c.pide === 'negativo' || c.pide === 'pregunta' ? c.pide : null);
    }
    if (!aprobado(t.id)) return pendiente(t);
    if (que === 'ejemplos') {
      var usados = c.usados || [], quedan = ejemplosDe(t, usados);
      if (!quedan.length) return resp(t, 'Ya te di todos los ejemplos que tengo del ' + t.n + '. En la clase hay muchos más.', [], { pide: 'ejemplos', usados: usados });
      return resp(t, 'Otro ejemplo del ' + t.n + ':', [quedan[0]], { pide: 'ejemplos', usados: usados.concat([quedan[0][0]]) });
    }
    if (que === 'tercera') {
      var F = formasDe(c.verbo || 'work'); if (!F) return null;
      var cj = t.c(F); return resp(t, 'Con he, she o it en ' + t.n + ': ' + cj.map(function (x) { return x.split(' / ')[1] || x; }).join('. ') + '.', [], { pide: 'tercera', verbo: F.b });
    }
    if (c.verbo && (que === 'negativo' || que === 'pregunta')) { var F2 = formasDe(c.verbo); if (F2) { var cc = t.c(F2); return resp(t, (que === 'negativo' ? 'En negativo: ' + cc[1] : 'En pregunta: ' + cc[2]) + '. ' + (que === 'negativo' ? t.neg : t.preg), [], { pide: que, verbo: F2.b }); } }
    return explicar(t, que, c);
  }

  var api = { responder: responder, seguimiento: seguimiento, correccion: correccion, tiempoDeFrase: tiempoDeFrase, formasDe: formasDe, baseDe: baseDe, baseMas: baseMas, masFormas: function (v) { return Object.prototype.hasOwnProperty.call(mas(), v) ? mas()[v] : null; }, tiemposEn: function (q) { return tiemposEn(corregir(norm(q))); },
    TIEMPOS: TIEMPOS, RESUMEN: RESUMEN, APROBADOS: APROBADOS, aprobado: aprobado };
  root.RisoTiempos = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
