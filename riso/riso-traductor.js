/* =========================================================
   Inglés con Leo · Riso AI · Traductor de frases sencillas SIN IA (15 dic 2026)
   Español → inglés e inglés → español para frases cortas (sujeto + verbo + complemento + cuándo), con reglas:
   - Verbos y palabras SOLO del diccionario del sitio (riso/tutor/diccionario.js) y formas inglesas de la tabla de verbos
     del sitio (riso-tiempos.js / riso-tutor.js). Nada se inventa.
   - Tiempos: presente, pasado simple (pretérito), futuro (-ré y «ir a»), presente y pasado continuo (estar + -ndo),
     presente y pasado perfecto (he / había + participio) y «llevo X años + -ndo».
   - Si una palabra no está, si un verbo tiene dos sentidos posibles (tocar = touch / play), si el sujeto es ambiguo
     («come pizza»: ¿él, ella o usted?), si el tiempo no es seguro (imperfecto: trabajaba) o si la frase tiene algo que
     estas reglas no cubren, NO traduce: devuelve null y Riso AI reconoce su límite. Precisión antes que cobertura.
   No llama a ningún modelo. Funciona en el navegador y en Node.
   ========================================================= */
(function (root) {
  'use strict';
  function sinTildes(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function low(s) { return String(s || '').toLowerCase().replace(/[¿?¡!.,;:"“”«»()]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function TT() { return root.RisoTiempos; }

  // ---------- Diccionario (exacto) ----------
  var IDX = null, INV = null;
  function dic() { return root.RISO_DICCIONARIO || []; }
  function idx() {
    if (IDX && IDX.n === dic().length) return IDX.m;
    var m = {}; dic().forEach(function (d) { var k = sinTildes(String(d[0]).toLowerCase()); if (!m[k]) m[k] = d; });
    IDX = { n: dic().length, m: m }; return m;
  }
  // Un solo sentido (o todos con la misma primera palabra); si no, es ambiguo y no se usa.
  function sentido(d) {
    if (!d) return null;
    var ss = String(d[1]).split('|').map(function (x) { return x.trim().toLowerCase().replace(/^to /, ''); }).filter(Boolean);
    if (!ss.length) return null;
    var p = ss[0].split(' ')[0]; if (ss.some(function (x) { return x.split(' ')[0] !== p; })) return null;
    return ss[0];
  }
  function inverso() {
    if (INV && INV.n === dic().length) return INV.m;
    var m = {};
    dic().forEach(function (d) { String(d[1]).split('|').forEach(function (en) { var k = en.trim().toLowerCase().replace(/^to /, ''); if (!k) return; (m[k] = m[k] || []); var es = sinTildes(String(d[0]).toLowerCase()); if (m[k].indexOf(es) < 0) m[k].push(es); }); });
    INV = { n: dic().length, m: m }; return m;
  }

  // ---------- Verbos en español: conjugación (regular + irregulares comunes) ----------
  // Personas: 0 yo, 1 tú, 2 él/ella/usted, 3 nosotros, 4 ellos/ustedes
  var IRR = {
    // inf: [presente(5), pretérito(5), raíz de futuro, gerundio, participio]
    ser: [['soy', 'eres', 'es', 'somos', 'son'], ['fui', 'fuiste', 'fue', 'fuimos', 'fueron'], 'ser', 'siendo', 'sido'],
    estar: [['estoy', 'estás', 'está', 'estamos', 'están'], ['estuve', 'estuviste', 'estuvo', 'estuvimos', 'estuvieron'], 'estar', 'estando', 'estado'],
    ir: [['voy', 'vas', 'va', 'vamos', 'van'], ['fui', 'fuiste', 'fue', 'fuimos', 'fueron'], 'ir', 'yendo', 'ido'],
    tener: [['tengo', 'tienes', 'tiene', 'tenemos', 'tienen'], ['tuve', 'tuviste', 'tuvo', 'tuvimos', 'tuvieron'], 'tendr', 'teniendo', 'tenido'],
    hacer: [['hago', 'haces', 'hace', 'hacemos', 'hacen'], ['hice', 'hiciste', 'hizo', 'hicimos', 'hicieron'], 'har', 'haciendo', 'hecho'],
    poder: [['puedo', 'puedes', 'puede', 'podemos', 'pueden'], ['pude', 'pudiste', 'pudo', 'pudimos', 'pudieron'], 'podr', 'pudiendo', 'podido'],
    querer: [['quiero', 'quieres', 'quiere', 'queremos', 'quieren'], ['quise', 'quisiste', 'quiso', 'quisimos', 'quisieron'], 'querr', 'queriendo', 'querido'],
    decir: [['digo', 'dices', 'dice', 'decimos', 'dicen'], ['dije', 'dijiste', 'dijo', 'dijimos', 'dijeron'], 'dir', 'diciendo', 'dicho'],
    venir: [['vengo', 'vienes', 'viene', 'venimos', 'vienen'], ['vine', 'viniste', 'vino', 'vinimos', 'vinieron'], 'vendr', 'viniendo', 'venido'],
    salir: [['salgo', 'sales', 'sale', 'salimos', 'salen'], null, 'saldr', null, null],
    poner: [['pongo', 'pones', 'pone', 'ponemos', 'ponen'], ['puse', 'pusiste', 'puso', 'pusimos', 'pusieron'], 'pondr', 'poniendo', 'puesto'],
    saber: [['sé', 'sabes', 'sabe', 'sabemos', 'saben'], ['supe', 'supiste', 'supo', 'supimos', 'supieron'], 'sabr', null, null],
    ver: [['veo', 'ves', 've', 'vemos', 'ven'], ['vi', 'viste', 'vio', 'vimos', 'vieron'], null, 'viendo', 'visto'],
    dar: [['doy', 'das', 'da', 'damos', 'dan'], ['di', 'diste', 'dio', 'dimos', 'dieron'], null, null, null],
    traer: [['traigo', 'traes', 'trae', 'traemos', 'traen'], ['traje', 'trajiste', 'trajo', 'trajimos', 'trajeron'], null, 'trayendo', 'traído'],
    oir: [['oigo', 'oyes', 'oye', 'oímos', 'oyen'], ['oí', 'oíste', 'oyó', 'oímos', 'oyeron'], 'oir', 'oyendo', 'oído'],
    conocer: [['conozco', 'conoces', 'conoce', 'conocemos', 'conocen'], null, null, null, null],
    conducir: [['conduzco', 'conduces', 'conduce', 'conducimos', 'conducen'], ['conduje', 'condujiste', 'condujo', 'condujimos', 'condujeron'], null, null, null],
    leer: [null, ['leí', 'leíste', 'leyó', 'leímos', 'leyeron'], null, 'leyendo', 'leído'],
    creer: [null, ['creí', 'creíste', 'creyó', 'creímos', 'creyeron'], null, 'creyendo', 'creído'],
    escribir: [null, null, null, null, 'escrito'], abrir: [null, null, null, null, 'abierto'], romper: [null, null, null, null, 'roto'],
    volver: [null, null, null, null, 'vuelto'], morir: [null, null, null, null, 'muerto'], descubrir: [null, null, null, null, 'descubierto']
  };
  // Cambios de raíz en presente (e→ie, o→ue, u→ue, e→i) y en el pretérito/gerundio de los verbos en -ir.
  var RAIZ = { ie: ['pensar', 'querer', 'empezar', 'entender', 'preferir', 'sentir', 'cerrar', 'comenzar', 'perder', 'mentir', 'despertar', 'despertarse', 'sentarse', 'nevar', 'recomendar', 'divertirse', 'calentar', 'encender'],
    ue: ['dormir', 'poder', 'volver', 'encontrar', 'recordar', 'almorzar', 'costar', 'contar', 'mostrar', 'morir', 'acostarse', 'llover', 'mover', 'soñar', 'probar', 'devolver', 'resolver'],
    uej: ['jugar'], i: ['pedir', 'servir', 'repetir', 'seguir', 'vestir', 'vestirse', 'medir', 'reir', 'sonreir', 'elegir', 'conseguir'] };
  function cambioRaiz(inf) { for (var k in RAIZ) if (RAIZ[k].indexOf(inf) >= 0) return k; return null; }
  function raizCambiada(raiz, tipo) {
    var from = tipo === 'ie' ? 'e' : tipo === 'ue' ? 'o' : tipo === 'uej' ? 'u' : 'e', to = tipo === 'ie' ? 'ie' : tipo === 'ue' || tipo === 'uej' ? 'ue' : 'i';
    var i = raiz.lastIndexOf(from); return i < 0 ? raiz : raiz.slice(0, i) + to + raiz.slice(i + 1);
  }
  // Todas las formas de un infinitivo: { pres:[5], pret:[5], fut:[5], ger, part }
  function conjugar(inf0) {
    var refl = /se$/.test(inf0) && inf0.length > 4, inf = refl ? inf0.slice(0, -2) : inf0;
    var t = inf.slice(-2), r = inf.slice(0, -2); if (!/^(ar|er|ir)$/.test(t)) return null;
    var irr = IRR[sinTildes(inf)] || [], cr = cambioRaiz(inf0) || cambioRaiz(inf);
    var pres, pret, fut, ger, part;
    var rp = cr ? raizCambiada(r, cr) : r;
    pres = t === 'ar' ? [rp + 'o', rp + 'as', rp + 'a', r + 'amos', rp + 'an'] : t === 'er' ? [rp + 'o', rp + 'es', rp + 'e', r + 'emos', rp + 'en'] : [rp + 'o', rp + 'es', rp + 'e', r + 'imos', rp + 'en'];
    if (cr === 'i' && /gu$/.test(rp)) pres[0] = rp.slice(0, -1) + 'o';   // sigo, consigo
    var r1 = t === 'ar' ? (/c$/.test(r) ? r.slice(0, -1) + 'qu' : /g$/.test(r) ? r + 'u' : /z$/.test(r) ? r.slice(0, -1) + 'c' : r) : r;
    var r3 = (t === 'ir' && cr) ? raizCambiada(r, cr === 'ue' ? 'uir' : 'i').replace(/ui/, 'u') : r;
    if (t === 'ir' && cr === 'ue') r3 = r.replace(/o(?=[^o]*$)/, 'u');   // durmió, murió
    if (t === 'ir' && (cr === 'ie' || cr === 'i')) r3 = r.replace(/e(?=[^e]*$)/, 'i');   // sintió, pidió, prefirió
    pret = t === 'ar' ? [r1 + 'é', r + 'aste', r + 'ó', r + 'amos', r + 'aron'] : [r + 'í', r + 'iste', r3 + 'ió', r + 'imos', r3 + 'ieron'];
    var fr = irr[2] || inf; fut = [fr + 'é', fr + 'ás', fr + 'á', fr + 'emos', fr + 'án'];
    ger = irr[3] || (t === 'ar' ? r + 'ando' : (t === 'ir' && cr ? r3 : r) + 'iendo');
    part = irr[4] || (t === 'ar' ? r + 'ado' : r + 'ido');
    if (irr[0]) pres = irr[0]; if (irr[1]) pret = irr[1];
    if (IRR[sinTildes(inf)] && irr[1] === null && sinTildes(inf) === 'salir') { /* salir: pretérito regular */ }
    return { inf: inf0, refl: refl, pres: pres, pret: pret, fut: fut, ger: ger, part: part };
  }

  // ---------- Tablas de la frase ----------
  var SUJ = { yo: [0, 'I'], tu: [1, 'you'], 'tú': [1, 'you'], el: [2, 'he'], 'él': [2, 'he'], ella: [2, 'she'], usted: [2, 'you'], nosotros: [3, 'we'], nosotras: [3, 'we'], ellos: [4, 'they'], ellas: [4, 'they'], ustedes: [4, 'you'] };
  var PRON_EN = ['I', 'you', 'he', 'she', 'we', 'they'];
  var CUANDO = [['todos los dias', 'every day'], ['cada dia', 'every day'], ['la semana pasada', 'last week'], ['el mes pasado', 'last month'], ['el ano pasado', 'last year'], ['el fin de semana pasado', 'last weekend'],
    ['la proxima semana', 'next week'], ['la semana que viene', 'next week'], ['el proximo mes', 'next month'], ['el proximo ano', 'next year'], ['este fin de semana', 'this weekend'], ['esta semana', 'this week'],
    ['esta noche', 'tonight'], ['anoche', 'last night'], ['ayer', 'yesterday'], ['hoy', 'today'], ['ahora mismo', 'right now'], ['ahora', 'now'], ['en este momento', 'right now'],
    ['en la manana', 'in the morning'], ['por la manana', 'in the morning'], ['en la tarde', 'in the afternoon'], ['por la tarde', 'in the afternoon'], ['en la noche', 'at night'], ['por la noche', 'at night'],
    ['los fines de semana', 'on weekends'], ['los lunes', 'on Mondays'], ['los martes', 'on Tuesdays'], ['los miercoles', 'on Wednesdays'], ['los jueves', 'on Thursdays'], ['los viernes', 'on Fridays'], ['los sabados', 'on Saturdays'], ['los domingos', 'on Sundays'],
    ['el lunes', 'on Monday'], ['el martes', 'on Tuesday'], ['el miercoles', 'on Wednesday'], ['el jueves', 'on Thursday'], ['el viernes', 'on Friday'], ['el sabado', 'on Saturday'], ['el domingo', 'on Sunday'],
    ['manana', 'tomorrow']];
  var PASADO_T = /^(yesterday|last |.* ago$)/, FUTURO_T = /^(tomorrow|next |tonight$|this weekend$)/, HABITO_T = /^(every |on (mondays|tuesdays|wednesdays|thursdays|fridays|saturdays|sundays|weekends)$)/;
  var FREC = { siempre: 'always', nunca: 'never', 'a veces': 'sometimes', normalmente: 'usually', generalmente: 'usually', 'casi siempre': 'almost always', 'casi nunca': 'hardly ever' };
  var NUM = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 };
  var NUM_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  var UNIDAD = { ano: 'year', anos: 'years', mes: 'month', meses: 'months', semana: 'week', semanas: 'weeks', dia: 'day', dias: 'days', hora: 'hour', horas: 'hours' };
  var ADJ = { grande: 'big', pequeno: 'small', pequena: 'small', nuevo: 'new', nueva: 'new', viejo: 'old', vieja: 'old', rojo: 'red', roja: 'red', azul: 'blue', negro: 'black', negra: 'black', blanco: 'white', blanca: 'white', verde: 'green', caro: 'expensive', cara: 'expensive', barato: 'cheap', barata: 'cheap', bueno: 'good', buena: 'good', malo: 'bad', mala: 'bad' };
  var LUGAR_SIN_THE = { casa: ['home', 'at home'], escuela: ['school', 'at school'], trabajo: ['work', 'at work'], iglesia: ['church', 'at church'], cama: ['bed', 'in bed'] };
  var BEBIDAS = ['agua', 'cafe', 'te', 'leche', 'jugo', 'cerveza', 'vino', 'refresco', 'soda', 'chocolate'];
  var INSTRUMENTOS = ['guitarra', 'piano', 'violin', 'bateria', 'flauta', 'saxofon', 'trompeta'];
  var DO_OBJ = ['tarea', 'tareas', 'ejercicio', 'ejercicios', 'deberes', 'compras', 'trabajo'], MAKE_OBJ = ['pastel', 'error', 'errores', 'cena', 'desayuno', 'comida', 'plan', 'planes', 'ruido', 'decision', 'promesa', 'cama', 'cafe', 'amigos'];
  // Sentido preferido de verbos con dos traducciones, solo donde en una frase sencilla no hay duda.
  var PREF_V = { terminar: 'finish', acabar: 'finish', empezar: 'start', comenzar: 'start', volver: 'come back', regresar: 'come back', buscar: 'look for', querer: 'want', escuchar: 'listen to', recibir: 'receive' };
  var PREF_N = { futbol: 'soccer', tiempo: 'time' };
  var DEPORTES = { tenis: 'tennis', futbol: 'soccer', baloncesto: 'basketball', basquetbol: 'basketball', basquet: 'basketball', beisbol: 'baseball', voleibol: 'volleyball', ajedrez: 'chess', golf: 'golf', videojuegos: 'video games' };
  // Sustantivos que en inglés van sin artículo como complemento (comida, bebidas, deportes, materias, cosas incontables)
  var SIN_ART = ['pizza', 'rice', 'bread', 'meat', 'chicken', 'fish', 'fruit', 'cheese', 'coffee', 'tea', 'water', 'milk', 'juice', 'beer', 'wine', 'soup', 'salad', 'pasta', 'food', 'time', 'money', 'homework', 'music', 'soccer', 'basketball', 'baseball', 'tennis', 'volleyball', 'chess', 'breakfast', 'lunch', 'dinner', 'sugar', 'salt', 'chocolate', 'ice cream', 'math', 'history', 'science', 'english', 'spanish', 'tv', 'television'];
  var ADV = { aqui: 'here', alli: 'there', alla: 'there', ahi: 'there', temprano: 'early', bien: 'well', 'muy bien': 'very well', mal: 'badly', mucho: 'a lot', rapido: 'fast', despacio: 'slowly', juntos: 'together', solo: 'alone', sola: 'alone' };
  var PAISES = { mexico: 'Mexico', colombia: 'Colombia', espana: 'Spain', argentina: 'Argentina', peru: 'Peru', chile: 'Chile', ecuador: 'Ecuador', venezuela: 'Venezuela', guatemala: 'Guatemala', 'estados unidos': 'the United States', canada: 'Canada', inglaterra: 'England', londres: 'London', 'nueva york': 'New York', bogota: 'Bogota', miami: 'Miami' };
  var IDIOMAS = { ingles: 'English', espanol: 'Spanish', frances: 'French', aleman: 'German', italiano: 'Italian', portugues: 'Portuguese' };
  var TENER_IDIOMA = { hambre: 'hungry', sed: 'thirsty', frio: 'cold', calor: 'hot', miedo: 'scared', sueno: 'sleepy', prisa: 'in a hurry', razon: 'right' };

  // ---------- Formas inglesas ----------
  function enVerbo(base) {
    var ws = base.split(' '), F = TT() && TT().formasDe(ws[0]); if (!F) return null;
    var resto = ws.slice(1).join(' '), add = function (x) { return resto ? x + ' ' + resto : x; };
    return { b: add(F.b), s: add(F.s), p: add(F.p), pp: add(F.pp), g: add(F.g), b0: F.b };
  }
  var BE = { pres: ['am', 'are', 'is', 'are', 'are'], past: ['was', 'were', 'was', 'were', 'were'] };
  function personaEn(p, en) { return p === 2 && en === 'you' ? 1 : p === 4 && en === 'you' ? 1 : p; }   // usted/ustedes conjugan con «are»
  function tercera(p, en) { return p === 2 && en !== 'you'; }

  // ---------- Análisis de la forma verbal ----------
  var FORMAS = null;
  function formas() {
    if (FORMAS && FORMAS.n === dic().length) return FORMAS.m;
    var m = {};
    function add(f, x) { var k = sinTildes(f); (m[k] = m[k] || []).push(x); x.tilde = f; }
    dic().forEach(function (d) {
      if (!d[4]) return; var inf = sinTildes(String(d[0]).toLowerCase()); if (!/^[a-zñ]+$/.test(inf)) return;
      var c = conjugar(inf); if (!c) return;
      c.pres.forEach(function (f, p) { add(f, { inf: inf, t: 'pres', p: p, c: c }); });
      c.pret.forEach(function (f, p) { add(f, { inf: inf, t: 'pret', p: p, c: c }); });
      c.fut.forEach(function (f, p) { add(f, { inf: inf, t: 'fut', p: p, c: c }); });
      add(c.ger, { inf: inf, t: 'ger', p: -1, c: c }); add(c.part, { inf: inf, t: 'part', p: -1, c: c });
      if (!/[aei]r$/.test(inf)) return;
      var r = inf.slice(0, -2), t = inf.slice(-2);
      add(t === 'ar' ? r + 'aba' : r + 'ía', { inf: inf, t: 'imp', p: 2, c: c }); add(t === 'ar' ? r + 'abas' : r + 'ías', { inf: inf, t: 'imp', p: 1, c: c });
      add(t === 'ar' ? r + 'aban' : r + 'ían', { inf: inf, t: 'imp', p: 4, c: c }); add(t === 'ar' ? r + 'ábamos' : r + 'íamos', { inf: inf, t: 'imp', p: 3, c: c });
    });
    FORMAS = { n: dic().length, m: m }; return m;
  }
  // Coincide la forma escrita por el alumno (con o sin tildes). Si escribió la tilde, solo las formas con esa tilde.
  function analizar(w, refl) {
    var c = formas()[sinTildes(w)] || [];
    if (refl === false && c.some(function (x) { return !x.c.refl; })) c = c.filter(function (x) { return !x.c.refl; });
    if (/[áéíóú]/.test(w)) c = c.filter(function (x) { return x.tilde === w; });
    else { var ex = c.filter(function (x) { return x.tilde === w; }); if (ex.length) c = ex; }   // «toco» es toco (no tocó sin tilde)
    return c;
  }
  var AUX_PERF = { he: 0, has: 1, ha: 2, hemos: 3, han: 4 }, AUX_PLUS = { habia: 2, habias: 1, habiamos: 3, habian: 4 };
  var ESTAR_P = { estoy: 0, estas: 1, esta: 2, estamos: 3, estan: 4 }, ESTAR_I = { estaba: 2, estabas: 1, estabamos: 3, estaban: 4 };
  var IR_P = { voy: 0, vas: 1, va: 2, vamos: 3, van: 4 }, LLEVAR = { llevo: 0, llevas: 1, lleva: 2, llevamos: 3, llevan: 4 };

  // ---------- Complemento (sustantivos, artículos, lugares) ----------
  function plural(en) { return /(s|x|ch|sh)$/.test(en) ? en + 'es' : /[^aeiou]y$/.test(en) ? en.slice(0, -1) + 'ies' : en + 's'; }
  var PLURALES_IRR = { man: 'men', woman: 'women', child: 'children', person: 'people', foot: 'feet', tooth: 'teeth', mouse: 'mice' };
  function sustantivo(w) {
    var d = idx()[w], esPl = false;
    if (!d || d[4]) { var s1 = w.replace(/es$/, ''), s2 = w.replace(/s$/, ''); d = (idx()[s2] && !idx()[s2][4]) ? idx()[s2] : (idx()[s1] && !idx()[s1][4]) ? idx()[s1] : null; esPl = !!d; }
    if (!d || d[4]) return null;
    var en = PREF_N[sinTildes(d[0])] || sentido(d); if (!en || en.split(' ').length > 2 || ADJ[w]) return null;
    if (esPl) en = PLURALES_IRR[en] || plural(en);
    return { en: en, pl: esPl };
  }
  // Frase nominal: [art|posesivo|demostrativo|número] sustantivo [adjetivo]. Devuelve { en, n (palabras usadas), pl }
  function nominal(ts, i, opts) {
    opts = opts || {};
    var w = ts[i], det = null, pl = false, k = i;
    var DET = { el: 'the', la: 'the', los: 'the', las: 'the', un: 'a', una: 'a', unos: 'some', unas: 'some', mi: 'my', mis: 'my', tu: 'your', tus: 'your', nuestro: 'our', nuestra: 'our', nuestros: 'our', nuestras: 'our', este: 'this', esta: 'this', estos: 'these', estas: 'these', ese: 'that', esa: 'that', esos: 'those', esas: 'those' };
    if (w === 'su' || w === 'sus') return null;   // su: ¿de él, de ella, de usted, de ellos? Ambiguo
    if (DET[w]) { det = DET[w]; k++; }
    else if (NUM[w] && NUM[w] > 1) { det = NUM_EN[NUM[w]]; k++; }
    var w2 = ts[k]; if (!w2) return null;
    if (IDIOMAS[w2] && !det) return { en: IDIOMAS[w2], n: k - i + 1 };
    if (PAISES[w2] && !det) return { en: PAISES[w2], n: k - i + 1, pais: true };
    var s = sustantivo(w2); if (!s) return null;
    var en = s.en, n = k - i + 1;
    var aj = ts[k + 1] && (ADJ[ts[k + 1]] || (s.pl && ADJ[ts[k + 1].replace(/s$/, '')]) || (s.pl && ADJ[ts[k + 1].replace(/es$/, '')])); if (aj) { en = aj + ' ' + en; n++; }
    if (det === 'the' && opts.general && s.pl) det = null;   // «me gustan los perros» = I like dogs
    if (det === 'a' && /^[aeiou]/.test(en) && !/^(uni|use|eu|one)/.test(en)) det = 'an';
    if (!det && !s.pl && !opts.sinArt && SIN_ART.indexOf(s.en.toLowerCase()) < 0) return null;   // «como manzana»: el inglés pide artículo; no se adivina
    return { en: (det ? det + ' ' : '') + en, n: n, pl: s.pl };
  }
  function complemento(ts, inf, opts) {
    var out = [], i = 0, mov = /^(ir|venir|viajar|llegar|volver|regresar|caminar|correr|manejar|conducir)$/.test(inf);
    while (i < ts.length) {
      var w = ts[i];
      if ((w === 'a' || w === 'al') && !(w === 'a' && (ts[i + 1] === 'las' || ts[i + 1] === 'la') && (NUM[ts[i + 2]] || /^\d{1,2}$/.test(ts[i + 2]) || ts[i + 2] === 'una'))) {
        if (!mov) return null;
        var lg = w === 'al' ? ts[i + 1] : ts[i + 1] === 'la' || ts[i + 1] === 'el' ? ts[i + 2] : ts[i + 1];
        var salto = w === 'al' ? 2 : (ts[i + 1] === 'la' || ts[i + 1] === 'el') ? 3 : 2;
        if (lg === 'casa' && w === 'a' && ts[i + 1] === 'casa') { out.push('home'); i += 2; continue; }
        if (LUGAR_SIN_THE[lg] && lg !== 'casa') { out.push('to ' + LUGAR_SIN_THE[lg][0]); i += salto; continue; }
        if (PAISES[ts[i + 1]] || PAISES[ts[i + 1] + ' ' + ts[i + 2]]) { var pk = PAISES[ts[i + 1] + ' ' + ts[i + 2]] ? ts[i + 1] + ' ' + ts[i + 2] : ts[i + 1]; out.push('to ' + PAISES[pk]); i += 1 + pk.split(' ').length; continue; }
        var nn = nominal(ts, w === 'al' ? i + 1 : i + 1); if (w === 'al') { var s0 = sustantivo(ts[i + 1]); if (!s0) return null; out.push('to the ' + s0.en); i += 2; continue; }
        if (!nn) return null; out.push('to ' + nn.en); i += 1 + nn.n; continue;
      }
      if (w === 'en') {
        var x = ts[i + 1], y = ts[i + 2];
        if (x === 'casa') { out.push('at home'); i += 2; continue; }
        if ((x === 'el' || x === 'la') && LUGAR_SIN_THE[y] && y !== 'casa') { out.push(LUGAR_SIN_THE[y][1]); i += 3; continue; }
        if (PAISES[x] || PAISES[x + ' ' + y]) { var pk2 = PAISES[x + ' ' + y] ? x + ' ' + y : x; out.push('in ' + PAISES[pk2]); i += 1 + pk2.split(' ').length; continue; }
        // «trabajo en un hospital», «vivo en una casa grande», «estudio en la universidad»: in
        if (/^(un|una|el|la)$/.test(x) && /^(trabajar|vivir|estudiar|estar)$/.test(inf)) { var ne = nominal(ts, i + 1); if (ne) { out.push('in ' + ne.en); i += 1 + ne.n; continue; } }
        return null;   // «en» tiene varios sentidos (in, on, at): fuera de estos casos no se adivina
      }
      // «a las 7», «a la una»: at + hora
      if (w === 'a' && (ts[i + 1] === 'las' || ts[i + 1] === 'la') && (NUM[ts[i + 2]] || /^\d{1,2}$/.test(ts[i + 2]) || ts[i + 2] === 'una')) { var hh = NUM[ts[i + 2]] || +ts[i + 2]; out.push('at ' + (/^\d/.test(ts[i + 2]) ? hh : NUM_EN[hh])); i += 3; continue; }
      if (ADV[w + ' ' + ts[i + 1]]) { out.push(ADV[w + ' ' + ts[i + 1]]); i += 2; continue; }
      if (ADV[w]) { out.push(ADV[w]); i++; continue; }
      if ((NUM[w] || /^\d+$/.test(w)) && UNIDAD[ts[i + 1]] && opts.perf) { var nf = NUM[w] || +w; out.push('for ' + (nf > 10 ? nf : NUM_EN[nf]) + ' ' + UNIDAD[ts[i + 1]]); i += 2; continue; }
      if (w === '__to__') { var nt = nominal(ts, i + 1); if (!nt) return null; out.push('to ' + nt.en); i += 1 + nt.n; continue; }
      if (w === 'con' || w === 'para') {
        if (ts[i + 1] === 'mi' && ts[i + 2] === 'familia') { out.push((w === 'con' ? 'with' : 'for') + ' my family'); i += 3; continue; }
        var nc = nominal(ts, i + 1); if (!nc) return null; out.push((w === 'con' ? 'with ' : 'for ') + nc.en); i += 1 + nc.n; continue;
      }
      if (w === 'desde' && ts[i + 1] === 'casa') { out.push('from home'); i += 2; continue; }
      if (w === 'de' && PAISES[ts[i + 1]] && opts.desde) { out.push('from ' + PAISES[ts[i + 1]]); i += 2; continue; }
      if (IDIOMAS[w]) { out.push(IDIOMAS[w]); i++; continue; }
      if (inf === 'jugar' && DEPORTES[w]) { out.push(DEPORTES[w]); i++; continue; }   // «jugar tenis»: el deporte (tenis también son zapatillas)
      var nm = nominal(ts, i, { general: opts.general, sinArt: opts.sinArt }); if (!nm) return null;
      out.push(nm.en); i += nm.n;
    }
    return out;
  }

  // Un infinitivo español → su verbo inglés, decidido por el complemento cuando tiene dos sentidos.
  function verboEn(inf, resto) {
    var o = /^(el|la|un|una|mi)$/.test(resto[0]) ? resto[1] : resto[0];
    if (inf === 'tomar') return BEBIDAS.indexOf(o) >= 0 ? 'drink' : 'take';
    if (inf === 'tocar') return INSTRUMENTOS.indexOf(o) >= 0 ? 'play' : null;
    if (inf === 'hacer') return DO_OBJ.indexOf(o) >= 0 ? 'do' : MAKE_OBJ.indexOf(o) >= 0 ? 'make' : null;
    if (inf === 'hablar') return IDIOMAS[o] ? 'speak' : resto[0] === 'con' ? 'talk' : null;
    if (inf === 'ver') return /^(tele|television|pelicula|peliculas|series|serie|partido|futbol)$/.test(o) ? 'watch' : null;
    return PREF_V[inf] || sentido(idx()[inf]);
  }

  // ---------- Español → inglés ----------
  var PIDE_ES = /^(?:(?:oye|hola|riso)\s+)*(?:como\s+(?:se\s+dice|digo|le\s+digo|puedo\s+decir|diria|se\s+traduce|traduzco|se\s+escribe)|traduce(?:me)?|traducir|traduccion\s+de|how\s+do\s+you\s+say)\s*:?\s+(?:al\s+ingles\s*:?\s+)?(?:que\s+)?(.+?)(?:\s+(?:en|al)\s+ingles)?$/;
  var WH = { donde: 'Where', cuando: 'When', 'por que': 'Why', 'a que hora': 'What time', que: 'What', como: 'How' };
  function esAEn(frase) {
    var pregunta = /[¿?]/.test(frase);
    var ts = low(frase).split(' ').map(function (w) { return w.toLowerCase(); }).filter(Boolean);
    var tsN = ts.map(sinTildes);
    if (ts.length < 2 || ts.length > 14) return null;
    // Cuándo (al final o al principio)
    var cuando = null, frec = null, i;
    var joined = ' ' + tsN.join(' ') + ' ';
    for (i = 0; i < CUANDO.length; i++) {
      var c = CUANDO[i][0];
      if (c === 'manana' && /\b(la|por|en) manana\b/.test(joined)) continue;
      if (joined.slice(-(c.length + 2)) === ' ' + c + ' ') { cuando = CUANDO[i][1]; ts = ts.slice(0, ts.length - c.split(' ').length); tsN = tsN.slice(0, tsN.length - c.split(' ').length); break; }
      if (joined.slice(0, c.length + 2) === ' ' + c + ' ') { cuando = CUANDO[i][1]; ts = ts.slice(c.split(' ').length); tsN = tsN.slice(c.split(' ').length); break; }
    }
    // hace N años (ago) / desde hace N años (for)
    var mh = /^(.*) (desde )?hace (\w+) (\w+)$/.exec(tsN.join(' '));
    var porTiempo = null;
    if (mh && (NUM[mh[3]] || /^\d+$/.test(mh[3])) && UNIDAD[mh[4]]) {
      var nnum = NUM[mh[3]] || +mh[3], unit = UNIDAD[mh[4]];
      if (mh[2]) porTiempo = 'for ' + (nnum > 10 ? nnum : NUM_EN[nnum]) + ' ' + unit; else { if (cuando) return null; cuando = (nnum > 10 ? nnum : NUM_EN[nnum]) + ' ' + unit + ' ago'; }
      var quitar = (mh[2] ? 4 : 3); ts = ts.slice(0, ts.length - quitar); tsN = tsN.slice(0, tsN.length - quitar);
    }
    // Pregunta con palabra interrogativa
    var wh = null;
    if (tsN[0] === 'a' && tsN[1] === 'que' && tsN[2] === 'hora') { wh = WH['a que hora']; ts = ts.slice(3); tsN = tsN.slice(3); pregunta = true; }
    else if (tsN[0] === 'por' && tsN[1] === 'que') { wh = 'Why'; ts = ts.slice(2); tsN = tsN.slice(2); pregunta = true; }
    else if (WH[tsN[0]] && tsN[0] !== 'que' && tsN[0] !== 'como') { wh = WH[tsN[0]]; ts = ts.slice(1); tsN = tsN.slice(1); pregunta = true; }
    else if ((tsN[0] === 'que' || tsN[0] === 'como') && pregunta) { wh = WH[tsN[0]]; ts = ts.slice(1); tsN = tsN.slice(1); }
    // Sujeto
    var suj = null, sujEn = null, sujP = null, k = 0;
    if (SUJ[tsN[0]] && !(tsN[0] === 'el' && tsN.length > 1 && sustantivo(tsN[1]) && !analizar(ts[1]).length)) { suj = tsN[0]; sujP = SUJ[suj][0]; sujEn = SUJ[suj][1]; k = 1; }
    else {
      // Sujeto con nombre: «mi hermano trabaja», «los niños juegan»
      var ns = nominal(tsN, 0);
      if (ns && tsN[ns.n] && analizar(ts[ns.n]).length) { sujEn = ns.en.charAt(0).toUpperCase() + ns.en.slice(1); sujP = ns.pl ? 4 : 2; k = ns.n; suj = 'nombre'; }
    }
    // Frecuencia antes del verbo
    var f2 = tsN[k] + ' ' + tsN[k + 1];
    if (FREC[f2]) { frec = FREC[f2]; k += 2; } else if (FREC[tsN[k]]) { frec = FREC[tsN[k]]; k++; }
    var neg = false; if (tsN[k] === 'no') { neg = true; k++; }
    var refl = null; if (/^(me|te|se|nos)$/.test(tsN[k]) && !/^(gusta|gustan)$/.test(tsN[k + 1])) { refl = tsN[k]; k++; }
    if (!frec && FREC[tsN[k]]) { frec = FREC[tsN[k]]; k++; }
    // Verbo
    var v = tsN[k], vt = ts[k], tiempo = null, inf = null, p = null, resto, an;
    if (!v) return null;
    if (AUX_PERF[v] !== undefined || AUX_PLUS[v] !== undefined) {
      an = analizar(ts[k + 1], !!refl).filter(function (x) { return x.t === 'part'; }); if (an.length !== 1) return null;
      tiempo = AUX_PERF[v] !== undefined ? 'perf' : 'plus'; p = AUX_PERF[v] !== undefined ? AUX_PERF[v] : AUX_PLUS[v]; inf = an[0].inf; resto = tsN.slice(k + 2);
      if (v === 'habia') { if (sujP === 0 || sujP === 2) p = sujP; else if (sujP === null) return null; }
    } else if ((ESTAR_P[v] !== undefined || ESTAR_I[v] !== undefined) && ts[k + 1] && analizar(ts[k + 1]).some(function (x) { return x.t === 'ger'; })) {
      an = analizar(ts[k + 1], !!refl).filter(function (x) { return x.t === 'ger'; }); if (an.length !== 1) return null;
      tiempo = ESTAR_P[v] !== undefined ? 'prog' : 'prog-pas'; p = ESTAR_P[v] !== undefined ? ESTAR_P[v] : ESTAR_I[v]; inf = an[0].inf; resto = tsN.slice(k + 2);
      if (v === 'estaba') { if (sujP === 0 || sujP === 2) p = sujP; else if (sujP === null) return null; }   // estaba: yo o él/ella; sin sujeto es ambiguo
    } else if (IR_P[v] !== undefined && tsN[k + 1] === 'a' && ts[k + 2] && /(ar|er|ir)$/.test(tsN[k + 2]) && idx()[tsN[k + 2]] && idx()[tsN[k + 2]][4]) {
      tiempo = 'goingto'; p = IR_P[v]; inf = tsN[k + 2]; resto = tsN.slice(k + 3);
    } else if (LLEVAR[v] !== undefined && (NUM[tsN[k + 1]] || /^\d+$/.test(tsN[k + 1])) && UNIDAD[tsN[k + 2]] && ts[k + 3] && analizar(ts[k + 3]).some(function (x) { return x.t === 'ger'; })) {
      an = analizar(ts[k + 3], !!refl).filter(function (x) { return x.t === 'ger'; }); if (an.length !== 1) return null;
      var nn2 = NUM[tsN[k + 1]] || +tsN[k + 1]; porTiempo = 'for ' + (nn2 > 10 ? nn2 : NUM_EN[nn2]) + ' ' + UNIDAD[tsN[k + 2]];
      tiempo = 'perfprog'; p = LLEVAR[v]; inf = an[0].inf; resto = tsN.slice(k + 4);
    } else if (/^(gusta|gustan)$/.test(tsN[k + 1]) && /^(me|te|nos)$/.test(tsN[k])) {
      var GP = { me: [0, 'I'], te: [1, 'you'], nos: [3, 'we'] }; p = GP[tsN[k]][0]; if (!sujEn) sujEn = GP[tsN[k]][1]; else if (suj !== 'nombre') return null;
      tiempo = 'pres'; inf = 'gustar'; resto = tsN.slice(k + 2); suj = suj || 'gustar';
    } else {
      an = analizar(vt).filter(function (x) { return /^(pres|pret|fut|imp)$/.test(x.t); });
      if (refl) { an = an.filter(function (x) { return x.c.refl || idx()[x.inf + 'se']; }); if (an.some(function (x) { return x.c.refl; })) an = an.filter(function (x) { return x.c.refl; }); }
      else an = an.filter(function (x) { return !x.c.refl; });   // sin «me/te/se» no es el verbo reflexivo
      if (sujP !== null) an = an.filter(function (x) { return x.p === sujP; });
      if (!an.length) return null;
      // Ambigüedad de tiempo (trabajamos: presente o pasado): la resuelve el «cuándo»
      var ts1 = {}; an.forEach(function (x) { ts1[x.t] = 1; });
      if (ts1.pres && ts1.pret) { if (cuando && PASADO_T.test(cuando)) an = an.filter(function (x) { return x.t === 'pret'; }); else if (cuando && (HABITO_T.test(cuando) || /^(now|today|right now)$/.test(cuando))) an = an.filter(function (x) { return x.t === 'pres'; }); else return null; }
      var infs = {}; an.forEach(function (x) { infs[x.inf] = 1; });
      if (infs.ser && infs.ir && Object.keys(infs).length === 2) { var aIr = /^(a|al)$/.test(tsN[k + 1]); an = an.filter(function (x) { return x.inf === (aIr ? 'ir' : 'ser'); }); infs = {}; infs[aIr ? 'ir' : 'ser'] = 1; }
      if (Object.keys(infs).length !== 1) return null;
      var ps = {}; an.forEach(function (x) { ps[x.p] = 1; }); if (Object.keys(ps).length !== 1) return null;
      if (an[0].t === 'imp') return null;   // imperfecto: used to / was -ing / pasado simple, según el contexto
      tiempo = an[0].t; inf = an[0].inf; p = an[0].p; resto = tsN.slice(k + 1);
    }
    if (refl) { var infR = /se$/.test(inf) && idx()[inf] ? inf : idx()[inf + 'se'] ? inf + 'se' : null; if (!infR) return null; var RP = { me: 0, te: 1, se: 2, nos: 3 }; if (RP[refl] !== p && !(refl === 'se' && p === 4)) return null; inf = infR; }
    // Sujeto implícito: solo si la persona es inequívoca
    if (!sujEn) { if (p === 0) sujEn = 'I'; else if (p === 1) sujEn = 'you'; else if (p === 3) sujEn = 'we'; else return null; }
    else if (suj !== 'nombre' && suj !== 'gustar' && SUJ[suj] && SUJ[suj][0] !== p) return null;
    // Coherencia de tiempo y «cuándo»
    if (cuando) {
      if (PASADO_T.test(cuando) && !/^(pret|plus|prog-pas)$/.test(tiempo)) return null;
      if (FUTURO_T.test(cuando) && !/^(fut|goingto|prog|pres)$/.test(tiempo)) return null;
      if (FUTURO_T.test(cuando) && tiempo === 'pres' && inf !== 'ir') return null;
      if (HABITO_T.test(cuando) && !/^(pres|pret|perf)$/.test(tiempo)) return null;
    }
    if (porTiempo && !/^(perf|perfprog)$/.test(tiempo)) { if (tiempo === 'pres') tiempo = 'perfprog-pres'; else return null; }
    // «quiero dormir», «puedo ayudar», «tengo que trabajar», «me gusta leer»: verbo + infinitivo (22 dic 2026)
    var esInf = function (w) { return !!w && /(ar|er|ir)$/.test(w) && idx()[w] && idx()[w][4]; }, dosV = null;
    if (inf === 'tener' && resto[0] === 'que' && esInf(resto[1])) dosV = { r: resto.slice(1), t: 'have to' };
    else if (/^(querer|necesitar|preferir|poder|deber|gustar)$/.test(inf) && esInf(resto[0])) dosV = { r: resto, t: { querer: 'want to', necesitar: 'need to', preferir: 'prefer to', poder: 'can', deber: 'should', gustar: 'like' }[inf] };
    if (dosV) {
      if (porTiempo || !/^(pres|pret)$/.test(tiempo) || /^(can|should)$/.test(dosV.t) && tiempo !== 'pres') return null;
      var i2 = dosV.r[0], r2v = dosV.r.slice(1), b2 = i2 === 'ser' || i2 === 'estar' ? null : verboEn(i2, r2v); if (!b2) return null;
      var V2 = enVerbo(b2), c2 = complemento(i2 === 'hablar' && r2v[0] === 'con' ? ['__to__'].concat(r2v.slice(1)) : r2v, i2, { sinArt: /^(ir|venir|vivir|trabajar|estudiar)$/.test(i2) }); if (!V2 || c2 === null) return null;
      var ter2 = tercera(p, sujEn) && suj !== null || (suj === 'nombre' && p === 2), mod = /^(can|should)$/.test(dosV.t), w1 = dosV.t.split(' ')[0], F1 = mod ? null : TT().formasDe(w1); if (!mod && !F1) return null;
      var tras = (dosV.t === 'like' ? V2.g : dosV.t.indexOf(' to') > 0 ? 'to ' + V2.b : V2.b) + (c2.length ? ' ' + c2.join(' ') : ''), nom = pregunta && sujEn !== 'I' ? sujEn.charAt(0).toLowerCase() + sujEn.slice(1) : sujEn, frz;
      if (frec || (neg && pregunta)) return null;
      if (mod) frz = pregunta ? (wh ? wh + ' ' : '') + dosV.t + ' ' + nom + ' ' + tras : sujEn + ' ' + (neg ? (dosV.t === 'can' ? "can't" : "shouldn't") : dosV.t) + ' ' + tras;
      else { var au2 = tiempo === 'pret' ? 'did' : ter2 ? 'does' : 'do'; frz = pregunta ? (wh ? wh + ' ' : '') + au2 + ' ' + nom + ' ' + F1.b + ' ' + tras : neg ? sujEn + ' ' + au2 + "n't " + F1.b + ' ' + tras : sujEn + ' ' + (tiempo === 'pret' ? F1.p : ter2 ? F1.s : F1.b) + ' ' + tras; }
      frz = (frz + (cuando ? ' ' + cuando : '')).replace(/\s+/g, ' ').trim();
      return { en: frz.charAt(0).toUpperCase() + frz.slice(1) + (pregunta ? '?' : '.'), tiempo: mod ? 'verbo modal' : tiempo === 'pret' ? 'pasado simple' : 'presente simple', inf: inf, base: w1 };
    }
    // Verbo en inglés (uno solo y sin ambigüedad; algunos se deciden por el complemento)
    var d = idx()[inf], base = null, obj0 = resto[0] === 'el' || resto[0] === 'la' || resto[0] === 'un' || resto[0] === 'una' || resto[0] === 'mi' || resto[0] === 'una' ? resto[1] : resto[0];
    if (inf === 'tomar') base = BEBIDAS.indexOf(obj0) >= 0 ? 'drink' : 'take';
    else if (inf === 'tocar') { if (INSTRUMENTOS.indexOf(obj0) < 0) return null; base = 'play'; }
    else if (inf === 'hacer') { base = DO_OBJ.indexOf(obj0) >= 0 ? 'do' : MAKE_OBJ.indexOf(obj0) >= 0 ? 'make' : null; if (!base) return null; }
    else if (inf === 'ser' || inf === 'estar') { return serEstar(inf, tiempo, p, sujEn, neg, resto, cuando, pregunta, wh); }
    else if (inf === 'tener' && TENER_IDIOMA[resto[0]] && resto.length === 1) { return serEstar('estar', tiempo, p, sujEn, neg, [], cuando, pregunta, wh, TENER_IDIOMA[resto[0]]); }
    else if (inf === 'tener' && (NUM[resto[0]] || /^\d+$/.test(resto[0])) && resto[1] === 'anos' && resto.length === 2) { var ed = NUM[resto[0]] || +resto[0]; return serEstar('ser', tiempo, p, sujEn, neg, [], cuando, pregunta, wh, (ed > 10 ? ed : NUM_EN[ed]) + ' years old'); }
    else if (inf === 'gustar') base = 'like';
    else if (inf === 'hablar') { if (IDIOMAS[obj0]) base = 'speak'; else if (resto[0] === 'con') { base = 'talk'; resto = ['__to__'].concat(resto.slice(1)); } else return null; }
    else if (inf === 'ver') { if (/^(tele|television|pelicula|peliculas|series|serie|partido|futbol)$/.test(obj0)) base = 'watch'; else return null; }
    else base = PREF_V[inf] || sentido(d);
    if (!base) return null;
    var V = enVerbo(base); if (!V) return null;
    if (TT() && /^(prog|prog-pas|perfprog|perfprog-pres)$/.test(tiempo) && ['know', 'like', 'love', 'want', 'need', 'prefer', 'believe', 'understand', 'own', 'belong'].indexOf(V.b0) >= 0) return null;
    // Complemento
    var comp = complemento(resto, inf, { general: inf === 'gustar', sinArt: /^(ir|venir|vivir|trabajar|estudiar)$/.test(inf) || inf === 'gustar', perf: /^(perf|plus)$/.test(tiempo) });
    if (comp === null) return null;
    if (inf === 'gustar' && !comp.length) return null;
    if (/^(tener|querer|necesitar|comprar|buscar|ver|leer|escribir|comer|beber|tomar|usar|vender)$/.test(inf) && !comp.length && !pregunta) { /* sin objeto: «como», «leo»: válido */ }
    // Armar la frase
    var pe = personaEn(p, sujEn), ter = tercera(p, sujEn) && suj !== null || (suj === 'nombre' && p === 2), plur = p >= 3 || sujEn === 'you' || sujEn === 'I';
    var compTxt = comp.join(' '), tiempoN, aux = null, main;
    var be = function (t) { return sujEn === 'I' ? (t === 'pres' ? 'am' : 'was') : (sujEn === 'you' || p >= 3) ? (t === 'pres' ? 'are' : 'were') : (t === 'pres' ? 'is' : 'was'); };
    switch (tiempo) {
      case 'pres': tiempoN = 'presente simple'; aux = ter ? 'does' : 'do'; main = neg || pregunta ? V.b : (ter ? V.s : V.b); break;
      case 'pret': tiempoN = 'pasado simple'; aux = 'did'; main = neg || pregunta ? V.b : V.p; break;
      case 'fut': tiempoN = 'futuro con will'; aux = 'will'; main = V.b; break;
      case 'goingto': tiempoN = 'futuro con going to'; aux = be('pres'); main = 'going to ' + V.b; break;
      case 'prog': tiempoN = 'presente continuo'; aux = be('pres'); main = V.g; break;
      case 'prog-pas': tiempoN = 'pasado continuo'; aux = be('past'); main = V.g; break;
      case 'perf': tiempoN = 'presente perfecto'; aux = ter ? 'has' : 'have'; main = V.pp; break;
      case 'plus': tiempoN = 'pasado perfecto'; aux = 'had'; main = V.pp; break;
      case 'perfprog': case 'perfprog-pres': tiempoN = 'presente perfecto continuo'; aux = ter ? 'has' : 'have'; main = 'been ' + V.g; break;
      default: return null;
    }
    var S = sujEn, partes;
    var NEGA = { do: "don't", does: "doesn't", did: "didn't", will: "won't", am: "am not", is: "isn't", are: "aren't", was: "wasn't", were: "weren't", have: "haven't", has: "hasn't", had: "hadn't" };
    var simple = /^(pres|pret)$/.test(tiempo);
    if (pregunta) {
      var Aux = aux.charAt(0).toUpperCase() + aux.slice(1);
      partes = [wh ? wh + ' ' + aux : Aux, S === 'I' ? 'I' : S.toLowerCase() === S ? S : S.charAt(0).toLowerCase() + S.slice(1), (neg ? 'not ' : '') + (frec ? frec + ' ' : '') + main];
      if (neg) return null;   // preguntas negativas: no se arriesgan
    } else if (neg) partes = [S, NEGA[aux], (frec ? frec + ' ' : '') + main];
    else partes = [S, simple ? (frec ? frec + ' ' : '') + main : aux + ' ' + (frec ? frec + ' ' : '') + main];
    if (neg && frec) return null;
    var fr = partes.join(' ') + (compTxt ? ' ' + compTxt : '') + (porTiempo ? ' ' + porTiempo : '') + (cuando ? ' ' + cuando : '');
    fr = fr.replace(/\s+/g, ' ').trim(); fr = fr.charAt(0).toUpperCase() + fr.slice(1) + (pregunta ? '?' : '.');
    if (wh && /^What /.test(fr) && compTxt) return null;   // «¿qué comes pizza?»: no tiene sentido; no se arriesga
    return { en: fr, tiempo: tiempoN, inf: inf, base: V.b0 };
  }
  // ser / estar (+ adjetivo del diccionario, + de país, + en casa) y «tener hambre / N años» (be + adjetivo)
  function serEstar(inf, tiempo, p, sujEn, neg, resto, cuando, pregunta, wh, fijo) {
    if (!/^(pres|pret)$/.test(tiempo) || wh) return null;
    var be = sujEn === 'I' ? (tiempo === 'pres' ? 'am' : 'was') : (sujEn === 'you' || p >= 3) ? (tiempo === 'pres' ? 'are' : 'were') : (tiempo === 'pres' ? 'is' : 'was');
    var pred = fijo;
    if (!pred) {
      if (resto[0] === 'de' && PAISES[resto[1]] && resto.length === 2) pred = 'from ' + PAISES[resto[1]];
      else if (resto[0] === 'en' && resto[1] === 'casa' && resto.length === 2) pred = 'at home';
      else if (resto.length === 1 || (resto.length === 2 && /^(muy|tan)$/.test(resto[0]))) {
        var a = resto[resto.length - 1], cands = [a, a.replace(/a$/, 'o'), a.replace(/as$/, 'os'), a.replace(/s$/, '')], en = null;
        cands.some(function (c) { var d = idx()[c]; if (d && !d[4]) { en = sentido(d); return !!en; } return false; });
        if (!en || en.split(' ').length > 1) return null;
        // Profesiones y cosas (soy doctor) las resuelve la regla de profesiones del sitio; aquí solo adjetivos claros.
        if (!/(ed|ful|ous|ive|al|y|ic|ble|ent|ant|less|ish)$/.test(en) && ['happy', 'sad', 'tall', 'short', 'big', 'small', 'old', 'young', 'new', 'busy', 'ready', 'sick', 'late', 'early', 'cold', 'hot', 'good', 'bad', 'right', 'wrong', 'free', 'open', 'closed', 'rich', 'poor', 'smart', 'kind', 'nice', 'quiet', 'clean', 'fast', 'slow', 'strong', 'weak', 'calm', 'safe', 'sure', 'fine', 'full', 'thin', 'fat', 'pretty', 'ugly'].indexOf(en.toLowerCase()) < 0) return null;
        pred = (resto.length === 2 ? 'very ' : '') + en.toLowerCase();
      } else return null;
    }
    var S = sujEn, fr;
    if (pregunta) { if (neg) return null; fr = be.charAt(0).toUpperCase() + be.slice(1) + ' ' + S + ' ' + pred; }
    else fr = S + ' ' + be + (neg ? ' not' : '') + ' ' + pred;
    fr += (cuando ? ' ' + cuando : ''); fr = fr.charAt(0).toUpperCase() + fr.slice(1) + (pregunta ? '?' : '.');
    return { en: fr, tiempo: tiempo === 'pres' ? 'presente simple' : 'pasado simple', inf: inf, base: 'be' };
  }

  // ---------- Inglés → español ----------
  var SUJ_EN = { i: ['yo', 0], you: ['tú', 1], he: ['él', 2], she: ['ella', 2], we: ['nosotros', 3], they: ['ellos', 4] };
  var CUANDO_ES = {}; CUANDO.forEach(function (c) { if (!CUANDO_ES[c[1]]) CUANDO_ES[c[1]] = c[0]; });
  var TILDES = { manana: 'mañana', ano: 'año', anos: 'años', proximo: 'próximo', proxima: 'próxima', dias: 'días', dia: 'día', miercoles: 'miércoles', sabados: 'sábados', sabado: 'sábado' };
  function conTildes(s) { return s.split(' ').map(function (w) { return TILDES[w] || w; }).join(' '); }
  var GEN_EXC = { dia: 'm', mano: 'f', mapa: 'm', problema: 'm', idioma: 'm', foto: 'f', radio: 'f', sofa: 'm', planeta: 'm', clima: 'm', tema: 'm', agua: 'f' };
  function genero(es) { if (GEN_EXC[es]) return GEN_EXC[es]; if (/(o|or|aje|an|on)$/.test(es) && !/cion$/.test(es)) return 'm'; if (/(a|cion|dad|tad|tud|umbre)$/.test(es)) return 'f'; return null; }
  function plEs(es) { return /[aeiou]$/.test(es) ? es + 's' : /z$/.test(es) ? es.slice(0, -1) + 'ces' : /cion$/.test(es) ? es.replace(/cion$/, 'ciones') : es + 'es'; }
  function nounEs(w) {   // un sustantivo inglés → español (una sola opción en el diccionario)
    var sing = w, pl = false, irr = null;
    if (PREF_NES[w]) { var pn = PREF_NES[w], sg = pn.replace(/s$/, ''); return { es: pn, g: genero(sinTildes(sg)) || 'm', pl: /s$/.test(pn) }; }
    for (var k in PLURALES_IRR) if (PLURALES_IRR[k] === w) irr = k;
    if (irr) { sing = irr; pl = true; }
    var cand = inverso()[sing];
    if (!cand && /s$/.test(w)) { sing = /ies$/.test(w) ? w.replace(/ies$/, 'y') : /(s|x|ch|sh)es$/.test(w) ? w.replace(/es$/, '') : w.replace(/s$/, ''); cand = inverso()[sing]; pl = !!cand; }
    if (!cand) return null;
    cand = cand.filter(function (c) { var d = idx()[c]; return d && !d[4] && !/ /.test(c); });
    var uniq = {}; cand.forEach(function (c) { uniq[c.replace(/a$/, 'o')] = c; });
    if (Object.keys(uniq).length !== 1) return null;
    var es = cand.filter(function (c) { return /o$/.test(c); })[0] || cand[0];
    var g = genero(es); es = conAcento(es); return g ? { es: pl ? plEs(es) : es, g: g, pl: pl } : null;
  }
  // Palabras con varias traducciones regionales: la más general, solo donde en una frase sencilla no hay duda.
  var PREF_VES = { want: 'querer', work: 'trabajar', watch: 'ver', cook: 'cocinar', drink: 'beber', make: 'hacer', send: 'enviar', start: 'empezar', finish: 'terminar', drive: 'manejar' };
  var PREF_NES = { car: 'carro', cars: 'carros', parents: 'padres', bank: 'banco', school: 'escuela', job: 'trabajo', money: 'dinero', coffee: 'café', phone: 'teléfono', key: 'llave', keys: 'llaves' };
  function conAcento(k) { var d = idx()[k], v = d && String(d[2] || '').toLowerCase(); return v && sinTildes(v).replace(/ñ/g, 'n') === sinTildes(k).replace(/ñ/g, 'n') ? v : k; }
  function verbEs(base) {   // un verbo inglés (base) → un solo infinitivo español
    if (PREF_VES[base]) return PREF_VES[base];
    var cand = (inverso()[base] || []).filter(function (c) { var d = idx()[c]; return d && d[4] && /(ar|er|ir)$/.test(c); });
    var u = {}; cand.forEach(function (c) { u[c] = 1; }); var k = Object.keys(u);
    return k.length === 1 ? conAcento(k[0]) : null;
  }
  function adjEs(w) { var c = Object.keys(ADJ).filter(function (k) { return ADJ[k] === w; }); c = c.filter(function (k) { return !/a$/.test(k) || c.indexOf(k.replace(/a$/, 'o')) < 0; }); return c.length === 1 ? conAcento(c[0]) : null; }
  function baseIngles(w) {   // forma inglesa → { base, tipo }
    var b = TT() && TT().baseDe(w); return b ? { base: b.v, como: b.como } : null;
  }
  function enAEs(frase) {
    var s = frase.toLowerCase().replace(/[?.!]+$/, '').trim(), pregunta = /\?\s*$/.test(frase);
    s = s.replace(/\b(i)'m\b/g, 'i am').replace(/\b(you|we|they)'re\b/g, '$1 are').replace(/\b(he|she|it)'s\b/g, '$1 is').replace(/\b(i|you|we|they)'ve\b/g, '$1 have').replace(/\b(\w+)'ll\b/g, '$1 will')
      .replace(/\bdon'?t\b/g, 'do not').replace(/\bdoesn'?t\b/g, 'does not').replace(/\bdidn'?t\b/g, 'did not').replace(/\bwon'?t\b/g, 'will not').replace(/\bisn'?t\b/g, 'is not').replace(/\baren'?t\b/g, 'are not')
      .replace(/\bhaven'?t\b/g, 'have not').replace(/\bhasn'?t\b/g, 'has not').replace(/\bwasn'?t\b/g, 'was not').replace(/\bweren'?t\b/g, 'were not');
    // Pregunta de sí o no: se pone en orden de afirmación, se traduce y se le ponen los signos.
    var pq = /^(do|does|did|will|am|is|are|was|were|have|has) (i|you|he|she|we|they) (.+)$/.exec(s);
    if (pq) {
      var res = pq[3].split(' '), f0 = TT() && TT().formasDe(res[0]), orden = /^(do|does|did)$/.test(pq[1]) ? (f0 ? pq[2] + ' ' + (pq[1] === 'did' ? f0.p : pq[1] === 'does' ? f0.s : f0.b) + ' ' + res.slice(1).join(' ') : null) : pq[2] + ' ' + pq[1] + ' ' + pq[3];
      var tr = orden && !/\bnot\b/.test(s) && enAEs(orden.trim()); if (!tr) return null;
      var q1 = tr.es.replace(/\.$/, ''); return { es: '¿' + q1.charAt(0).toUpperCase() + q1.slice(1) + '?', tiempo: tr.tiempo, tu: tr.tu };
    }
    if (pregunta) return null;   // las demás preguntas (what, where...): el orden cambia mucho
    var ws = s.split(/\s+/); if (ws.length < 2 || ws.length > 12) return null;
    // cuándo al final
    var cuando = '', i;
    for (var c in CUANDO_ES) { var cc = c.toLowerCase(); if ((' ' + s).slice(-(cc.length + 1)) === ' ' + cc) { cuando = conTildes(CUANDO_ES[c]); ws = ws.slice(0, ws.length - cc.split(' ').length); break; } }
    var sj = SUJ_EN[ws[0]]; if (!sj) return null;
    var p = sj[1], k = 1, neg = false, tiempo = null, base = null;
    var w1 = ws[1], w2 = ws[2], w3 = ws[3];
    function b(w) { var x = baseIngles(w); return x; }
    if ((w1 === 'do' || w1 === 'does' || w1 === 'did') && w2 === 'not') { neg = true; tiempo = w1 === 'did' ? 'pret' : 'pres'; var x1 = b(w3); if (!x1 || x1.como !== 'base') return null; base = x1.base; k = 4; if (w1 !== 'did' && (w1 === 'does') !== (p === 2)) return null; }
    else if (w1 === 'will') { var o = 2; if (w2 === 'not') { neg = true; o = 3; } var x2 = b(ws[o]); if (!x2 || x2.como !== 'base') return null; tiempo = 'fut'; base = x2.base; k = o + 1; }
    else if (/^(am|is|are)$/.test(w1) && (w2 === 'going' || (w2 === 'not' && w3 === 'going'))) { var o2 = w2 === 'not' ? 5 : 4; if (w2 === 'not') neg = true; if (ws[o2 - 1] !== 'to') return null; var x3 = b(ws[o2]); if (!x3 || x3.como !== 'base') return null; tiempo = 'goingto'; base = x3.base; k = o2 + 1; }
    else if (/^(am|is|are|was|were)$/.test(w1)) { var o3 = 2; if (w2 === 'not') { neg = true; o3 = 3; } var x4 = b(ws[o3]); if (!x4 || x4.como !== 'gerundio') return null; tiempo = /^(was|were)$/.test(w1) ? 'prog-pas' : 'prog'; base = x4.base; k = o3 + 1; }
    else if (/^(have|has)$/.test(w1) && (w2 === 'not' || (b(w2) && /^(participio|ambos|pasado)$/.test(b(w2).como)))) { var o4 = 2; if (w2 === 'not') { neg = true; o4 = 3; } var x5 = b(ws[o4]); if (!x5 || !/^(participio|ambos)$/.test(x5.como)) return null; tiempo = 'perf'; base = x5.base; k = o4 + 1; }
    else { var x6 = b(w1); if (!x6) return null; tiempo = x6.como === 'pasado' || x6.como === 'ambos' ? 'pret' : x6.como === 'base' || x6.como === 'tercera' ? 'pres' : null; if (!tiempo) return null;
      if (tiempo === 'pres' && ((x6.como === 'tercera') !== (p === 2))) return null; base = x6.base; k = 2; }
    if (base === 'be' || base === 'have' && tiempo !== 'perf' && false) return null;
    // Verbo + partícula con un solo sentido claro: look for, wait for, listen to...
    var PART = { 'look for': 'buscar', 'wait for': 'esperar', 'listen to': 'escuchar', 'come back': 'regresar', 'go out': 'salir', 'pay for': 'pagar', 'ask for': 'pedir' }[base + ' ' + ws[k]]; if (PART) k++;
    var inf = PART || verbEs(base); if (!inf) return null;
    var cj = conjugar(inf); if (!cj) return null;
    // complemento: [a/an/the/my/your] sustantivo | idioma | to the/to + lugar
    var resto = ws.slice(k), comp = [], pro = '';
    var ART = function (det, n) { if (det === 'the') return n.pl ? (n.g === 'm' ? 'los' : 'las') : (n.g === 'm' ? 'el' : 'la'); if (det === 'a' || det === 'an') return n.pl ? null : (n.g === 'm' ? 'un' : 'una'); if (/^(his|her|their)$/.test(det)) return n.pl ? 'sus' : 'su'; if (det === 'our') return (n.g === 'm' ? 'nuestro' : 'nuestra') + (n.pl ? 's' : ''); if (det === 'my') return n.pl ? 'mis' : 'mi'; if (det === 'your') return n.pl ? 'tus' : 'tu'; return null; };
    var IDI = {}; for (var id in IDIOMAS) IDI[IDIOMAS[id].toLowerCase()] = { ingles: 'inglés', espanol: 'español', frances: 'francés', aleman: 'alemán', italiano: 'italiano', portugues: 'portugués' }[id];
    for (i = 0; i < resto.length;) {
      var w = resto[i];
      if (IDI[w]) { comp.push(IDI[w]); i++; continue; }
      if (/^(me|us)$/.test(w) && i === 0 && resto.length === 1) { pro = w === 'me' ? 'me ' : 'nos '; i++; continue; }
      if (w === 'at' && resto[i + 1] === 'home' || w === 'from' && resto[i + 1] === 'home') { comp.push(w === 'at' ? 'en casa' : 'desde casa'); i += 2; continue; }
      if (/^(with|for)$/.test(w) && /^(a|an|the|my|your|his|her|our|their)$/.test(resto[i + 1]) && resto[i + 2]) { var nw = nounEs(resto[i + 2]), aw = nw && ART(resto[i + 1], nw); if (!aw) return null; comp.push((w === 'with' ? 'con ' : 'para ') + aw + ' ' + nw.es); i += 3; continue; }
      if (w === 'home' && /^(go|come)$/.test(base)) { comp.push('a casa'); i++; continue; }
      if (w === 'to' && /^(school|work|church)$/.test(resto[i + 1]) && /^(go|come)$/.test(base)) { comp.push({ school: 'a la escuela', work: 'al trabajo', church: 'a la iglesia' }[resto[i + 1]]); i += 2; continue; }
      if (w === 'in' && /^(a|an|the)$/.test(resto[i + 1]) && /^(work|live|study)$/.test(base)) { var ni = nounEs(resto[i + 2]); if (!ni || ni.pl) return null; comp.push('en ' + (resto[i + 1] === 'the' ? (ni.g === 'm' ? 'el' : 'la') : (ni.g === 'm' ? 'un' : 'una')) + ' ' + ni.es); i += 3; continue; }
      var ajEs = /^(a|an|the|my|your|his|her|our|their)$/.test(w) && resto[i + 2] ? adjEs(resto[i + 1]) : null;
      if (ajEs) { var na = nounEs(resto[i + 2]), ra = na && ART(w, na); if (!ra) return null; comp.push(ra + ' ' + na.es + ' ' + (na.g === 'f' ? ajEs.replace(/o$/, 'a') : ajEs).replace(/$/, na.pl ? (/[aeo]$/.test(ajEs) ? 's' : 'es') : '')); i += 3; continue; }
      if (/^(a|an|the|my|your|his|her|our|their)$/.test(w) && resto[i + 1]) { var n = nounEs(resto[i + 1]); if (!n) return null; var ar = ART(w, n); if (!ar) return null; comp.push(ar + ' ' + n.es); i += 2; continue; }
      var n2 = nounEs(w); if (n2 && (n2.pl || SIN_ART.indexOf(w) >= 0)) { comp.push(n2.es); i++; continue; }
      return null;
    }
    if (/^(want|like|need)$/.test(base) && comp.length && /^(un|una|el|la)\b/.test(comp[0]) === false && base === 'like') return null;
    if (base === 'like') return null;   // like → gustar: el orden cambia (me gusta / me gustan); se deja a la regla del sitio
    var forma, tN;
    switch (tiempo) {
      case 'pres': forma = cj.pres[p]; tN = 'presente'; break;
      case 'pret': forma = cj.pret[p]; tN = 'pretérito'; break;
      case 'fut': forma = cj.fut[p]; tN = 'futuro'; break;
      case 'goingto': forma = ['voy', 'vas', 'va', 'vamos', 'van'][p] + ' a ' + (cj.refl ? inf : inf); tN = 'ir a + infinitivo'; break;
      case 'prog': forma = ['estoy', 'estás', 'está', 'estamos', 'están'][p] + ' ' + cj.ger; tN = 'estar + gerundio'; break;
      case 'prog-pas': forma = ['estaba', 'estabas', 'estaba', 'estábamos', 'estaban'][p] + ' ' + cj.ger; tN = 'estaba + gerundio'; break;
      case 'perf': forma = ['he', 'has', 'ha', 'hemos', 'han'][p] + ' ' + cj.part; tN = 'pretérito perfecto'; break;
      default: return null;
    }
    if (cj.refl) return null;   // pronombres reflexivos (me levanto): se deja para más adelante
    var suj = sj[0], es = (p === 1 ? '' : suj + ' ') + (neg ? 'no ' : '') + pro + forma + (comp.length ? ' ' + comp.join(' ') : '') + (cuando ? ' ' + cuando : '');
    es = es.trim(); es = es.charAt(0).toUpperCase() + es.slice(1) + '.';
    return { es: es, tiempo: tN, tu: p === 1 };
  }

  // ---------- Entrada ----------
  var PIDE_EN = /^(?:(?:oye|hola|riso)\s+)*(?:que\s+significa|que\s+quiere\s+decir|como\s+se\s+traduce|traduce(?:me)?|traduccion\s+de|como\s+se\s+dice\s+en\s+espanol|que\s+es\s+en\s+espanol)\s+(.+?)(?:\s+en\s+espanol)?$/;
  // «los sábados» → on Saturdays, «el lunes» → on Monday, «en enero» → in January: nunca «the saturdays» (22 dic 2026).
  function dias(r) {
    if (!r || r.noSe) return r;
    var f = function (t) { return typeof t !== 'string' ? t : t.replace(/\b(?:(?:on|in|at) )?the ((?:mon|tues|wednes|thurs|fri|satur|sun)days?)\b(?! (?:after|before|of|when|that))/gi, function (m, d) { return 'on ' + d; }).replace(/\b(mon|tues|wednes|thurs|fri|satur|sun)(days?)\b/g, function (m, a, b) { return a.charAt(0).toUpperCase() + a.slice(1) + b; }); };
    r.texto = f(r.texto); if (r.ej) r.ej = r.ej.map(function (e) { return e && e[0] ? [f(e[0])].concat(e.slice(1)) : e; }); return r;
  }
  function responder(q) { return dias(responder0(q)); }
  function responder0(q) {
    if (!root.RISO_DICCIONARIO || !TT()) return null;
    var crudo = String(q || '').trim(), n = sinTildes(crudo.toLowerCase()).replace(/[¿¡]/g, '').trim();
    var mq = /["“«']([^"”»']{3,140})["”»']/.exec(crudo);
    // Inglés → español: «¿qué significa "I went to school yesterday"?» (frase con sujeto y verbo)
    var me = PIDE_EN.exec(n.replace(/[?!]+$/, ''));
    if (me) {
      var fr = (mq ? mq[1] : me[1]).trim();
      if (/^(?:(?:do|does|did|will|am|is|are|was|were|have|has)\s+)?(i|you|he|she|we|they)\s+\w+/i.test(fr) && fr.split(' ').length >= 3) {
        var r = enAEs(fr); if (!r) return { noSe: true };
        return { tipo: 'traduccion', texto: 'En español: «' + r.es + '»' + (r.tu ? ' (con «tú»; con «usted» cambia la forma del verbo).' : ''), ej: [[fr, r.es]], tiempo: r.tiempo, direccion: 'en-es' };
      }
      if (!PIDE_ES.test(n) || !(mq || /^traduce/.test(n)) || !tieneVerbo(fr) && !/^(yo|tu|el|ella|nosotros|ellos|ellas|mi|mis|los|las)\s/.test(sinTildes(fr.toLowerCase()))) return null;
    }
    // Español → inglés: «¿cómo se dice "ayer comí pizza"?», «cómo digo que mi hermano trabaja en un hospital»
    var m = PIDE_ES.exec(n.replace(/[?!]+$/, ''));
    if (!m) return null;
    var frase = mq ? mq[1] : crudo.replace(/^[¿¡\s]*/, '').replace(PIDE_ES_TILDES, '').replace(/\s+(en|al) ingl[eé]s\s*[?]?$/i, '').replace(/^que\s+/i, '');
    if (!mq) { var mm = PIDE_ES.exec(n.replace(/[?!]+$/, '')); frase = mm ? reTilde(crudo, mm[1]) : frase; }
    if (frase.split(/\s+/).length < 2) return null;   // una palabra: la responde el diccionario de siempre
    var r2 = esAEn(frase + (/\?\s*["”»]?\s*$/.test(crudo) && mq ? '?' : ''));
    // Una ciudad o un nombre que también es palabra (Lima, La Paz) se traduce igual: se aparta y se vuelve a poner tal cual.
    if (!r2) { var np = /\b(en|a|de|con) ((?:La |El |San |Santa |Buenos |Nueva )?[A-ZÁÉÍÓÚ][a-záéíóúñ]+|lima|santiago|la paz|leon|merida|puebla|cordoba|cali|cuenca)(?=[\s?!.,]|$)/.exec(frase); if (np && np.index > 0) { r2 = esAEn(frase.replace(np[0], np[1] + ' Peru')); if (r2 && /\bPeru\b/.test(r2.en)) r2.en = r2.en.replace(/\bPeru\b/, np[2].replace(/(^| )[a-z]/g, function (c) { return c.toUpperCase(); })); else r2 = null; } }
    if (!r2) return { noSe: true, frase: true };
    var temaId = { 'presente simple': 'presente-simple', 'pasado simple': 'pasado-regulares', 'presente continuo': 'presente-continuo', 'pasado continuo': 'pasado-continuo', 'presente perfecto': 'present-perfect-vs-past', 'futuro con will': 'will-going-to', 'futuro con going to': 'will-going-to', 'pasado perfecto': 'past-perfect' }[r2.tiempo] || null;
    return { tipo: 'traduccion', texto: 'Se dice: «' + r2.en + '» (' + r2.tiempo + ').', ej: [[r2.en, frase.replace(/^[¿¡]/, '').replace(/^./, function (c) { return c.toUpperCase(); })]], tiempo: r2.tiempo, tema: temaId, direccion: 'es-en', palabra: { en: r2.en.replace(/[.?]$/, '') } };
  }
  var PIDE_ES_TILDES = /^(?:(?:oye|hola|riso)\s+)*(?:c[oó]mo\s+(?:se\s+dice|digo|le\s+digo|puedo\s+decir|dir[ií]a|se\s+traduce|traduzco|se\s+escribe)|trad[uú]ce(?:me)?|traducir|traducci[oó]n\s+de|how\s+do\s+you\s+say)\s*:?\s+(?:al\s+ingl[eé]s\s*:?\s+)?(?:que\s+)?/i;
  // Recupera del texto original (con tildes) el trozo que corresponde a la frase normalizada.
  function reTilde(crudo, frN) {
    var ws = crudo.replace(/[¿¡?!"“”«»]/g, ' ').split(/\s+/).filter(Boolean), target = frN.split(' ');
    for (var i = 0; i + target.length <= ws.length; i++) { var ok = true; for (var j = 0; j < target.length; j++) if (sinTildes(ws[i + j].toLowerCase()) !== target[j]) { ok = false; break; } if (ok) return ws.slice(i, i + target.length).join(' ') + (/\?\s*$/.test(crudo) ? '?' : ''); }
    return frN;
  }

  // ¿La frase tiene un verbo español conjugado que NO es también otra palabra del diccionario? (juega sí; juego, como, trabajo no)
  function tieneVerbo(frase) {
    if (!root.RISO_DICCIONARIO) return false;
    var ws = low(frase).split(' ');
    return ws.some(function (w, i) {
      var a = analizar(w).filter(function (x) { return /^(pres|pret|fut|imp|ger)$/.test(x.t); }); if (!a.length || w.length <= 2) return false;
      var d = idx()[sinTildes(w)], sig = sinTildes(ws[i + 1] || '');
      // «cocina bien», «juego mucho»: una palabra que también es sustantivo, seguida de un adverbio, funciona como verbo
      return !(d && !d[4]) || !!ADV[sig] || sig === 'muy' || (i === 0 && /^(no|nunca|siempre|ya)$/.test(sinTildes(ws[i - 1] || '')));
    });
  }
  var api = { esAdjetivo: function (w) { return Object.keys(ADJ).some(function (k) { return ADJ[k] === w; }); }, esSustantivo: function (w) { return !!nounEs(w); }, responder: responder, tieneVerbo: tieneVerbo, esAEn: esAEn, enAEs: enAEs, conjugar: conjugar, _int: { analizar: analizar, nominal: nominal, complemento: complemento, sustantivo: sustantivo } };
  api.dias = dias;
  root.RisoTraductor = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
