/* =========================================================
   Inglés con Leo · Riso AI · Descifrar y corregir SIN IA (22 dic 2026)
   1) descifrar(q): entiende mensajes mal escritos («ke kiere desir», «comosedice», «cual s el pasado d go», saludos y rodeos
      delante o detrás). Solo toca palabras que no existen en español ni en inglés; nunca lo que va entre comillas.
   2) corregir(q): cuando piden revisar una frase, aplica reglas de los errores típicos de hispanohablantes y devuelve la frase
      completa bien dicha con la razón. Si ninguna regla aplica, null: no afirma que esté bien (eso lo decide otra capa o la IA).
   Transformar frases y explicar conceptos: riso-comprende.js y tutor/conceptos.js.
   Las formas de los verbos salen de riso-tiempos.js y de la tabla del sitio. No llama a ningún modelo. Navegador y Node.
   ========================================================= */
(function (root) {
  'use strict';
  function sinTildes(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function low(s) { return sinTildes(s).toLowerCase().replace(/[’`´]/g, "'").replace(/[¿?¡!.,;:"“”«»()]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function TT() { return root.RisoTiempos || null; }
  function K() { return root.RISO_CONOCIMIENTO || {}; }

  // ---------- Verbos ----------
  var BASES = null, FORMAS = null;
  var MAS_VERBOS = 'accept add agree allow answer arrive ask believe borrow call carry change clean close cook copy cry dance decide delay deliver describe die discuss drop enjoy enter exercise explain finish fix follow happen hate help hope improve invite join jump kill laugh learn like listen live look love miss move need open paint pass pay plan play practice prefer prepare promise pull push rain receive relax remember repeat rest return save share shop show smile smoke snow start stay stop study talk thank touch travel try turn use visit wait walk want wash watch wish work worry'.split(' ');
  function prep() {
    if (BASES) return; if (!TT() || !(K().verbos || []).length) return;
    BASES = {}; FORMAS = {};
    var l = (K().verbos || []).map(function (v) { return v[0]; }).concat(K().regulares || [], MAS_VERBOS);
    l.forEach(function (v) {
      v = Array.isArray(v) ? v[0] : v; if (!/^[a-z]+$/.test(v || '') || BASES[v] || v === 'be' || /^(can|will|must|should|may|might|could|would|shall)$/.test(v)) return;
      var F = TT().formasDe(v); if (!F || !F.g) return;
      F = { b: v, s: F.s, p: String(F.p).split(' / ')[0], pp: String(F.pp).split(' / ')[0], g: F.g }; BASES[v] = F;
      ['s', 'p', 'pp', 'g'].forEach(function (k) { (FORMAS[F[k]] = FORMAS[F[k]] || []).push([v, k]); });
    });
  }
  function base(w) { prep(); w = String(w || '').toLowerCase(); if (!BASES) return null; return BASES[w] || (FORMAS[w] ? BASES[FORMAS[w][0][0]] : null); }
  function esForma(w, k) { w = String(w).toLowerCase(); return !!(FORMAS && FORMAS[w] && FORMAS[w].some(function (x) { return x[1] === k; })); }
  function esBase(w) { prep(); return !!(BASES && BASES[String(w).toLowerCase()]); }
  function ser(s, pasado) { s = s.toLowerCase(); return s === 'i' ? (pasado ? 'was' : 'am') : /^(he|she|it)$/.test(s) || !/^(you|we|they)$/.test(s) ? (pasado ? 'was' : 'is') : (pasado ? 'were' : 'are'); }
  function tercera(s) { return !/^(i|you|we|they)$/i.test(s) && !/\band\b/i.test(s) && !/^(my|the|his|her|our|their|your|these|those) \w+s$/i.test(s); }

  // ---------- 1. Descifrar ----------
  // Palabras con las que se pregunta. Si alguien escribe algo que no existe pero SUENA igual (o le falla una letra), es esa.
  var VOC = ('gracias como cuanto cuantos cuanta cuantas dice decir significa quiere cuando donde cual cuales porque para entre diferencia uso usar explica explicame explicar traduce traducir pronuncia pronunciar escribe escribir corrige corregir correcta correcto bien frase oracion palabra palabras verbo verbos ' +
    'presente pasado futuro simple continuo perfecto participio gerundio preterito plural singular comparativo comparativos superlativo superlativos condicional condicionales irregular irregulares regular regulares articulo articulos pronombre pronombres posesivo posesivos adjetivo adjetivos adverbio adverbios preposicion preposiciones gramatica vocabulario pregunta preguntas negativo negacion afirmativo ' +
    'curso cursos leccion lecciones examen evaluacion insignia insignias constancia certificado progreso practicar practica practico practicando ejercicio ejercicios escuchar escucha hablar leer academia siguiente sigue despues termine acabe aprobar aprobe necesito quiero puedo tengo hacer veo error errores repasar equivoco abre carga funciona ' +
    'numeros numero colores dias meses semana abecedario ingles espanol gracias hola casa agua perro gato comida desayuno nino nina hay encuentro entiendo aprender ayuda ayudame').split(' ');
  var VOC_EN = 'much many should would could going does doing where when which there their these those this that have has been since'.split(' ');
  var CORTAS = { q: 'que', k: 'que', ke: 'que', qe: 'que', d: 'de', cm: 'como', cmo: 'como', kmo: 'como', xq: 'por que', pq: 'por que', xk: 'por que', porq: 'por que', nose: 'no se', pa: 'para', x: 'por', tb: 'tambien', tmb: 'tambien', ta: 'esta', toy: 'estoy', asi: 'asi', aser: 'hacer', ase: 'hace', aki: 'aqui', aora: 'ahora', beo: 'veo', sige: 'sigue', oy: 'hoy', estoi: 'estoy', plurar: 'plural', bes: 'ves', acer: 'hacer', acabe: 'acabe', ola: null, ablar: 'hablar', dond: 'donde', cuand: 'cuando', whats: 'what is' };
  var CONOCIDAS = null, FON = null;
  // Clave de sonido del español: b=v, s=c=z, k=c=qu, y=ll, g=j ante e/i, h muda, letras dobles.
  function clave(w) {
    return sinTildes(w).toLowerCase().replace(/ch/g, '1').replace(/qu(?=[ei])/g, 'k').replace(/h/g, '').replace(/v/g, 'b').replace(/ll/g, 'y').replace(/c(?=[ei])/g, 's').replace(/z/g, 's').replace(/[cq]/g, 'k').replace(/g(?=[ei])/g, 'j').replace(/x/g, 'ks').replace(/ksk?(?=u)/g, 'sk').replace(/w/g, 'gu').replace(/(.)\1+/g, '$1');
  }
  function dist(a, b) {   // letras cambiadas, de más, de menos o intercambiadas
    var n = a.length, m = b.length, d = [], i, j; if (Math.abs(n - m) > 2) return 9;
    for (i = 0; i <= n; i++) { d[i] = [i]; for (j = 1; j <= m; j++) { d[i][j] = i ? Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) : j; if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); } }
    return d[n][m];
  }
  function conocida(w) {
    if (!CONOCIDAS) {
      CONOCIDAS = {}; FON = {};
      (root.RISO_DICCIONARIO || []).forEach(function (e) { (low(e[0]) + ' ' + low(e[1])).split(/[\s/'-]+/).forEach(function (x) { if (x) CONOCIDAS[x] = 1; }); });
      (root.RISO_EJEMPLOS || []).forEach(function (e) { (low(e[0]) + ' ' + low(e[1])).split(/[\s/'-]+/).forEach(function (x) { if (x) CONOCIDAS[x] = 1; }); });
      // Todo lo que ya está bien escrito en las clases, los temas y el mapa del sitio también es una palabra que existe.
      [root.RISO_CLASES, root.RISO_MAPA, K().temas, K().guias, K().glosario, root.RISO_REGLAS].forEach(function (x) { try { if (x) low(JSON.stringify(x).replace(/[^A-Za-zÀ-ÿñÑ' ]+/g, ' ')).split(/[\s']+/).forEach(function (w) { if (w) CONOCIDAS[w] = 1; }); } catch (e) {} });
      ('present past perfect continuous simple future progressive tense tenses participle plural singular conditional conditionals passive active voice modal modals verb verbs noun nouns adjective adjectives adverb adverbs sesion sesiones cierro cerrar presento presentar presentarme profe aprendiz escribirle contar conte cuento cuentas cuanta cuantas cuanto cuantos cuesta cuestan mes meses pago pagos pagar paga plan planes precio gratis correo cuenta clave usuario entrar entro salir hablo leo veo dices digo dicen diga tenia tuve hacia haces hacen sirve sirven opcion opciones respuesta respuestas otra otro mal diferente distinto hotel restaurante trabajo trabajar empresa entrevista viaje viajar mesero llega llego llegar tarda dura vale valen').split(' ').forEach(function (x) { CONOCIDAS[x] = 1; });
      VOC.concat(VOC_EN).forEach(function (x) { CONOCIDAS[x] = 1; });
      VOC.forEach(function (x) { FON[clave(x)] = FON[clave(x)] || x; });
      ['desir', 'dise', 'ase', 'vien', 'ay', 'aver'].forEach(function (x) { delete CONOCIDAS[x]; });
    }
    prep(); return !!(CONOCIDAS[w] || (BASES && (BASES[w] || FORMAS[w])));
  }
  function arreglar(w) {
    if (w.length < 4 || conocida(w)) return w;
    var f = FON[clave(w)] || (/x/.test(w) ? FON[clave(w.replace(/x/g, 'ch'))] : null); if (f) return f;
    // Plurales y formas con el mismo sonido de una palabra del diccionario del sitio («kosina» → cocina).
    var mejor = null, empate = false, md = 1.05, orden = function (x) { return x.split('').sort().join(''); };
    VOC.concat(w.length <= 6 ? VOC_EN : []).forEach(function (x, i) {
      if (x.length < 4) return; var en = i >= VOC.length, d = dist(w, x), f2 = en ? 9 : dist(clave(w), clave(x)) + 0.1;
      if (d > 1 && !(w.length >= 7 && d === 2 && f2 < 1.2)) return;                               // una letra; dos solo si además suena casi igual
      if (d > 1) d = 1.02; if (w[0] !== x[0] && clave(w)[0] !== clave(x)[0]) return;              // la primera letra casi nunca se falla
      // Otra terminación válida no es un error de tecleo: escribo / escribe, acabo / acabe, corregido / corregir.
      var c = 0; while (c < w.length && w[c] === x[c]) c++;
      if (c >= w.length - 1 && c >= x.length - 2 && orden(w) !== orden(x) && !/[^aeiousnrlz]$|[^aeiou][^aeiou]$/.test(w)) return;
      if (d < md) { md = d; mejor = x; empate = false; } else if (d === md && x !== mejor) empate = true;
    });
    return mejor && !empate ? mejor : w;
  }
  var ANTES = /^(?:(?:hola|buenas|buenos dias|buenas tardes|buenas noches|oye|oiga|hey|riso|riso ai|profe|profe leo|leo|disculpa|disculpe|perdon|perdona|una pregunta|una duda|una consulta|bueno|mira|pues|es que|a ver|amigo|por favor|porfa|yo|me gustaria saber|quisiera saber|quiero saber|queria saber|necesito saber|sabes|me puedes decir|me podrias decir|me puede decir|puedes decirme|tengo una (?:duda|pregunta)(?: (?:con|sobre|de))?|no se(?= (?:cual|como|que|cuando|donde|si)\b))\s+)+(?=\S+ \S+)/;
  var DESPUES = /(?:\s+(?:por favor|porfa|porfavor|porfis|gracias|muchas gracias|te lo agradezco|profe|profe leo|riso|que nunca entiendo|que no (?:lo |la )?entiendo|otra vez|plis|please))+$/;
  function descifrar(q0) {
    var q = String(q0 || '').trim(); if (!q || q.length > 260) return q;
    var citas = [], s = q.replace(/[«"“]([^»"”]*)[»"”]/g, function (m) { citas.push(m); return ' CITA' + (citas.length - 1) + 'Z '; });
    var dp = s.indexOf(':'), cola = ''; if (dp > 0 && /[a-z]/i.test(s.slice(dp + 1))) { cola = s.slice(dp); s = s.slice(0, dp); }   // «corrige: she can to swim»: lo de después de los dos puntos no se toca
    var n = s.replace(/CITA(\d+)Z/g, ' 0cita$1 '); n = low(n);
    var n0 = n, raras = /\b(dise|desir|komo|signfica|kiere|ke)\b/.test(n) ? 1 : 0;
    // pegadas: «comosedice agua», «quesignifica dog», «comose dice gato»
    n = n.replace(/\b(?:como|komo|cmo)\s?se\s?(di[cs]e|escribe|pronuncia|usa)(?=\s|$)/g, function (m, v) { return 'como se ' + v.replace('dise', 'dice'); }).replace(/\b[qk]u?e\s?signi?fica\b/g, 'que significa').replace(/\bcomose\b/g, 'como se');
    if (/\b(?:de|entre|del)\b|\b(?:como|que)\b/.test(n) || /\bd\b/.test(n)) n = n.replace(/\bcual(es)? s (el|la)\b/g, 'cual es $2');
    n = n.split(' ').map(function (w) {
      if (/^0cita/.test(w) || /^\d/.test(w)) return w;
      if (CORTAS.hasOwnProperty(w)) { if (CORTAS[w] === null) return w; if (CORTAS[w] !== w) raras++; return CORTAS[w]; }
      var a = arreglar(w); if (a !== w) raras++; return a;
    }).join(' ');
    if (raras && /\bcomo se dice ola$/.test(n)) n = n.replace(/ola$/, 'hola');
    n = n.replace(/\bay (?=curso|clase|leccion|algun|un )/g, 'hay ').replace(/\b(make|do|in|on|is|do|say|this) i (does|do|make|on|at|are|tell|that)\b/g, '$1 y $2').replace(/\bgoing tu\b/g, 'going to').replace(/\bcomo boy\b/g, 'como voy').replace(/\b(esta|ta) vien\b/g, 'esta bien').replace(/\bberbo/g, 'verbo').replace(/\btobe\b/g, 'to be').replace(/\bai (?=entre)/g, 'hay ').replace(/\bay (?=entre)/g, 'hay ').replace(/\bcomo s dice\b/g, 'como se dice');
    var an = n.replace(ANTES, ''); if (/\s/.test(an) || an.length > 3) n = an;
    var sd = n.replace(DESPUES, ''); if (!/\b(dice|significa|de|decir|escribe|pronuncia|digo|el|al|la|un|del|con|a|mi|es)$/.test(sd)) n = sd;
    n = n.replace(/^(?:me (?:puedes|puede|podrias|podria|ayudas|ayuda) (?:a )?(?:explicar|con|entender)|me explicas|explicarme)\s+(?:eso de |lo de )?(?=\S)/, 'explicame ');
    // Orden cambiado: «wanna que significa», «gotta que es», «casa como se dice»
    n = n.replace(/^([a-z']+(?: [a-z']+)?) (que significa|que quiere decir|como se dice|como se pronuncia)$/, '$2 $1');
    n = n.replace(/^how do (?:i|u|you) say (.+)$/, 'como se dice $1').replace(/^what (?:is|s|'s) the (past|past participle|plural|comparative|superlative) of (.+)$/, function (m, a, b) { return ({ past: 'pasado', 'past participle': 'participio', plural: 'plural', comparative: 'comparativo', superlative: 'superlativo' })[a] + ' de ' + b; });
    n = n.replace(/^que (?:le digo|digo) (?:pa|para) decir\b/, 'como digo').replace(/^como (?:hago|le hago|digo) para decir (?:que )?/, 'como se dice ').replace(/^como (?:le )?digo a alguien que\b/, 'como se dice').replace(/^como digo pues (?:que )?/, 'como se dice ');
    // «negativo de will», «going to en negativo»: el tiempo por su nombre
    n = n.replace(/^(?:el )?(?:negativo|negacion) (?:de|con) (will|going to)$/, 'futuro con $1 en negativo').replace(/^como (?:hago|pregunto|se pregunta) con (will|going to)$/, 'futuro con $1 en pregunta');
    // El examen de la Academia (no TOEFL): preguntas, nota, repetir
    if (/\b(cuantas preguntas|nota|aprobar|pasar|aprob|pase|repetir|perdi|reprob)/.test(n) && !/\b(toefl|ielts|toeic|cambridge)\b/.test(n)) n = n.replace(/\bel examen\b/g, 'la evaluacion').replace(/\bexamen\b/g, 'evaluacion');
    // Palabra española en una petición de forma inglesa: «comparativo de bueno», «plural de niño en ingles»
    var mf = /^(comparativo|superlativo|plural) (?:de|del) (?:la palabra )?([a-z]+)(?: en ingles)?$/.exec(n);
    if (mf) { var en = aIngles(mf[2]); if (en) n = mf[1] + ' de ' + en; else n = mf[1] + ' de ' + mf[2]; }
    n = n.replace(/^(?:como |quiero |puedo |donde )?(?:me )?(?:cambi\w*|pas\w*|sub\w*) (?:de )?(?:nivel )?(?:principiante|facil|medio|avanzado|dificil) (?:a|al) (?:nivel )?(?:principiante|facil|medio|avanzado|dificil)$/, 'como cambio el nivel de practica');
    n = n.replace(/^(?:cual es |cuales son )?(?:el )?pasado y (?:el )?participio (?:de|del)(?: verbo)? ([a-z]+)$/, 'conjuga $1');
    // Lo que se quiere lograr, con el nombre del tema: «un curso para hablar de planes futuros», «aprender a hablar de cantidades»
    if (/\b(curso|cursos|leccion|clase|aprender a|mejorar|practicar)\b/.test(n) && !/\bcomo se dice\b/.test(n)) n = n.replace(/\b(?:hablar|hablo) (?:de |del |sobre )?(?:mis |los |el )?(?:planes(?: futuros| a futuro)?|futuro)\b/, 'will y going to').replace(/\b(?:hablar|hablo) (?:de |sobre )?(?:las )?cantidades\b/, 'much y many').replace(/\b(?:hacer|hago|formular) (?:las )?preguntas\b/, 'palabras de pregunta').replace(/\bdar consejos\b/, 'should').replace(/\b(?:hablar|contar|hablo) (?:de |del |en |sobre )?(?:el |mi )?pasado\b/, 'pasado simple');
    n = n.replace(/^(?:what is|what's|whats) the price$|^how much (?:is it|does it cost|is the membership|does the membership cost)$/, 'cuanto cuesta la membresia').replace(/^(?:cuando|como) (?:se )?(?:le )?(?:agreg\w*|pon\w*|lleva\w*|va) (?:la )?(?:s|es) (?:al|en el|a los|en los) (?:plural(?:es)?|sustantivos?|nombres?|cosas?)$/, 'como se forma el plural').replace(/^como (?:se )?(?:hago|hace|formo|escribo) (?:el|un|los) plural(?:es)?$/, 'como se forma el plural').replace(/^como (?:se dice|digo|puedo decir) (?:que )?(?:yo )?antes (?:yo )?(?:no )?[a-z]+(?:aba|abas|aban|ia|ias|ian)\b.*$/, 'para que sirve used to');
    // «cuando va them y cuando they»: es una comparación
    n = n.replace(/\b(?:el )?(?:doe|dou|du) (y|o) (?:el )?(?:dos|das|does|dus|doez)\b/, 'do $1 does').replace(/^(?:la )?(?:forma )?ing (?:de|del verbo|con) ([a-z]+)$/, 'gerundio de $1').replace(/^como (?:es|se dice|seria|queda) (?:el verbo )?([a-z]+) en ((?:presente|pasado|futuro)(?: simple| continuo| perfecto)*)$/, function (m, v, t) { return esBase(v) ? 'conjuga ' + v + ' en ' + t : m; });
    n = n.replace(/^(?:cuando|como) (uso|se usa) (since|for|much|many|some|any|this|that|in|on|at) y cuando (?:uso |se usa )?(since|for|much|many|some|any|this|that|in|on|at)$/, 'cuando se usa $2 y $3').replace(/^cuando uso (since|for) y (since|for)$/, 'cuando se usa $1 y $2');
    n = n.replace(/^(?:no (?:se|entiendo) )?(?:cuando|como) (?:va|uso|pongo|digo|se usa) (they|them|he|him|she|her|we|us) y (?:cuando )?(?:va |uso |pongo |digo |se usa )?(they|them|he|him|she|her|we|us)$/, 'diferencia entre $1 y $2')
      .replace(/^.*\bhave been to\b.*\bhave gone to\b.*$|^.*\bhave gone to\b.*\bhave been to\b.*$/, 'diferencia entre been y gone')
      .replace(/^(?:diferencia entre|cuando|no (?:se|entiendo)) .*\b(?:have done\b.*\bdid|did\b.*\bhave done)$/, 'diferencia entre presente perfecto y pasado simple');
    if (n === n0) return q;
    var orig = {}; s.split(/\s+/).forEach(function (w) { orig[low(w)] = w.replace(/[¿?¡!.,;:()]/g, ''); });   // lo que no se tocó conserva sus tildes y la ñ
    n = n.split(' ').map(function (w) { return orig[w] || w; }).join(' ');
    return n.replace(/0cita(\d+)/g, function (m, i) { return citas[+i]; }) + cola.replace(/ ?CITA(\d+)Z ?/g, function (m, i) { return ' ' + citas[+i] + ' '; });
  }
  var ES_EN = { bueno: 'good', malo: 'bad', grande: 'big', pequeno: 'small', alto: 'tall', bajo: 'short', barato: 'cheap', caro: 'expensive', facil: 'easy', dificil: 'difficult', rapido: 'fast', lento: 'slow', feliz: 'happy', triste: 'sad', viejo: 'old', joven: 'young', bonito: 'pretty', hermoso: 'beautiful', largo: 'long', corto: 'short', fuerte: 'strong', frio: 'cold', caliente: 'hot', lejos: 'far',
    nino: 'child', nina: 'girl', hombre: 'man', mujer: 'woman', persona: 'person', diente: 'tooth', raton: 'mouse', oveja: 'sheep', pez: 'fish', pescado: 'fish', cuchillo: 'knife', ciudad: 'city', bebe: 'baby', caja: 'box', reloj: 'watch', hoja: 'leaf', esposa: 'wife', vida: 'life', perro: 'dog', gato: 'cat', casa: 'house', libro: 'book' };
  function aIngles(w) {
    if (ES_EN[w]) return ES_EN[w]; if (w.length < 4 || conocida(w)) return null;
    var c = Object.keys(ES_EN).map(function (k) { return ES_EN[k]; }).filter(function (x) { return x.length > 3 && dist(w, x) <= 1; }); return c.length === 1 ? c[0] : null;   // «chlid»
  }

  // ---------- 2. Corregir ----------
  var PIDE_CORR = /\b(corrige\w*|corregir|revisa\w*|esta bien|estan? bien|esta mal|es correct[oa]|esta correct[oa]|bien dich[oa]|bien escrit[oa]|suena bien|se dice|se puede decir|puedo decir|is it correct|is this correct|correct this)\b/;
  function fraseDe(q) {
    var m = /[«"“]([^»"”]{3,160})[»"”]/.exec(q); if (m) return m[1].trim();
    m = /^[^:]{4,80}:\s*([a-z][^:]{3,160})$/i.exec(q); if (m && PIDE_CORR.test(low(q.slice(0, q.indexOf(':'))))) return m[1].trim();   // «corrige esta oración y explícame por qué: ...»
    m = /^\s*(?:por favor )?(?:corr?i[gj]e|corregir|revisa|corrígeme|corrigeme|is (?:it|this) correct|correct this)\s*[:,]?\s*(.{3,160})$/i.exec(q) || /:\s*(.{3,160})$/.exec(q) || /^\s*¿?\s*(?:est[aá] bien|es correcto|est[aá] correcto|se dice)(?: (?:decir|dicho|escrito|as[ií]))?\s+(.{3,160})$/i.exec(q);
    return m ? m[1].replace(/[?¿]+\s*$/, function (x) { return /^(do|does|did|is|are|am|was|were|have|has|can|will|what|where|when|why|who|how|would|should)\b/i.test(m[1]) ? '?' : ''; }).trim() : null;
  }
  function esIngles(s) { var n = low(s), t = n.split(' '), ES = /^(el|la|los|las|un|una|que|de|en|con|por|para|yo|tu|es|esta|muy|mi|se|y|o|como|no se)$/; var es = t.filter(function (w) { return ES.test(w); }).length; return es / t.length < 0.25 && /\b(i|i'm|you|he|she|it|we|they|the|a|an|my|your|his|her|is|are|am|was|were|do|does|did|have|has|can|will|to|in|on|at|there|people|what|where|how|this|that|nobody|if|make|of|with|she's|he's|two|more)\b/.test(n); }
  var SUJ = '(I|you|he|she|it|we|they)', DE3 = '(?:he|she|it|my (?:brother|sister|mother|father|mom|dad|friend|boss|son|daughter|teacher|wife|husband|cousin|uncle|aunt|dog|cat))';
  var PERS = '(?:I|you|he|she|it|we|they|my (?:brother|sister|mother|father|mom|dad|friend|boss|son|daughter|teacher|wife|husband|cousin|uncle|aunt|parents|friends|brothers|sisters)|people|everybody|everyone)';
  var ADJ1 = { big: 'bigger biggest', small: 'smaller smallest', tall: 'taller tallest', short: 'shorter shortest', old: 'older oldest', young: 'younger youngest', cheap: 'cheaper cheapest', fast: 'faster fastest', slow: 'slower slowest', long: 'longer longest', hot: 'hotter hottest', cold: 'colder coldest', easy: 'easier easiest', happy: 'happier happiest', pretty: 'prettier prettiest', heavy: 'heavier heaviest', busy: 'busier busiest', early: 'earlier earliest', funny: 'funnier funniest', ugly: 'uglier ugliest', lazy: 'lazier laziest', dirty: 'dirtier dirtiest', healthy: 'healthier healthiest', strong: 'stronger strongest', weak: 'weaker weakest', rich: 'richer richest', poor: 'poorer poorest', nice: 'nicer nicest', high: 'higher highest', low: 'lower lowest', thin: 'thinner thinnest', fat: 'fatter fattest', hard: 'harder hardest', near: 'nearer nearest', new: 'newer newest', dark: 'darker darkest', clean: 'cleaner cleanest', warm: 'warmer warmest', kind: 'kinder kindest', good: 'better best', bad: 'worse worst', far: 'farther farthest' };
  var ADJ = Object.keys(ADJ1).concat('beautiful expensive difficult important interesting different intelligent modern red blue green yellow black white brown pink orange purple gray grey delicious famous dangerous comfortable'.split(' '));
  var ADJ_RE = '(' + ADJ.join('|') + ')';
  var INCONT = '(information|advice|homework|furniture|equipment|luggage|money|water|time|work|coffee|milk|food|music|rice|bread|sugar|traffic|news|knowledge|help|patience|experience)';
  var AMBIG = /^(help|work|rest|drink|study|love|change|sleep|answer|call|talk|walk|practice|play|cook|plan|visit|travel|look|try|set|cut|move|use|like|hope|need|want|show|start|stop|water|show|support|copy|shop|touch|turn|wish|laugh|smoke|snow|rain|win|run|break|check|order|pay|dream|wait|bet|test|offer|share|exercise|dance|return|kiss|cry|answer|paint|name|book)$/;
  var NO_VERBO_TRAS_BE = /^(open|clean|like|close|dry|free|clear|set|hurt|put|cut|cook|lost|left|found|made|cool|warm|fit|well|back|last|mean|love|head|light|slow|welcome|work out|agree|guide|guard|judge|host|coach|model|top|fine|let|shut|hit|cost|quit|spread|read|beat|come|become|run|bet|own)$/;
  var CIUDAD = /^(london|paris|new york|madrid|bogota|lima|miami|mexico|colombia|peru|spain|france|italy|canada|chile|argentina|ecuador|chicago|los angeles|boston|england|germany|japan|china|the united states|the city|the country)\b/i;
  function re(s, f) { return new RegExp('\\b' + s, f || 'i'); }
  function g(adj, i) { return ADJ1[adj.toLowerCase()].split(' ')[i]; }
  function noTras(s, pos, lista) { return new RegExp('\\b(?:' + lista + ')\\s+(?:\\w+\\s+)?$', 'i').test(s.slice(0, pos)); }
  // Cada regla: [id, función(frase) → frase nueva o la misma, razón, tema]. Se aplican en orden; se juntan las que cambiaron algo.
  function reglas() {
    return [
      ['no-verbo', function (s) { return s.replace(re('(' + PERS + ') (?:no|not) ([a-z]+)\\b'), function (m, p, v, pos) { if (noTras(s, pos, "am|is|are|was|were|do|does|did|have|has|had|can|will|would|should|could|must|why|and")) return m; var B = base(v); if (!B || /^(I|you|we|they|he|she|it)?$/i.test(v)) return m; return p + (tercera(p) && !/^people$/i.test(p) ? " doesn't " : " don't ") + B.b; }); }, 'En inglés un verbo normal no se niega con «no»: se usa don\'t, o doesn\'t con he, she e it, y el verbo en su forma base.', 'do-does'],
      ['tener-ser', function (s) { return s.replace(re('(' + PERS + ") (?:have|has|'ve) (?:a )?(hungry|thirsty|sleepy|afraid|scared|cold|hot|right|lucky|careful)\\b(?! (?:water|coffee|tea|food|drink|day|dog|chocolate|milk|weather|feet|hands|cold))"), function (m, p, a) { return /have a (cold)/i.test(m) ? m : p + ' ' + ser(p) + ' ' + a; }); }, 'En español «tenemos» hambre, sed, sueño o frío; en inglés se usa el verbo to be.', 'verbo-to-be'],
      ['edad', function (s) { return s.replace(re('(' + PERS + ') (?:have|has|had) (\\d{1,3}|[a-z]+(?:-[a-z]+)?) years?(?: old)?(?= *[.!?]*$)'), function (m, p, n) { return p + ' ' + ser(p, /\bhad\b/i.test(m)) + ' ' + n + ' years old'; }); }, 'La edad en inglés se dice con to be, no con have.', 'verbo-to-be'],
      ['sin-it', function (s) { return s.replace(/^(is|was) (?=(?:very |so |too |really )?(?:raining|snowing|cold|hot|sunny|cloudy|windy|late|early|important|easy|difficult|hard|possible|impossible|necessary|dangerous|true|good|bad|dark)\b)(.*)$/i, function (m, v, r) { return /\?\s*$/.test(s) ? v.charAt(0).toUpperCase() + v.slice(1) + ' it ' + r : (v.toLowerCase() === 'is' ? 'It is ' : 'It was ') + r; }); }, 'En inglés el verbo siempre lleva sujeto. Para el clima, la hora o una opinión general se pone it.', 'verbo-to-be'],
      ['do-can', function (s) { return s.replace(re('(?:do|does|did) ' + SUJ + ' (can|must|should|will|could|would) '), function (m, p, v) { return v + ' ' + p + ' '; }); }, 'Can, should, must y will hacen la pregunta solos: van antes del sujeto, sin do.', 'can-cant'],
      ['modal-s', function (s) { return s.replace(re('(' + PERS + ') (can|must|should|will|may)s '), '$1 $2 '); }, 'Can, must, should y will son iguales para todas las personas: nunca llevan -s.', 'can-cant'],
      ['modal-to', function (s) { return s.replace(re("(can|can't|cannot|must|mustn't|should|shouldn't|will|won't|could|couldn't|would|may|might) to (?=[a-z]+)"), function (m, a, pos) { return /\b(?:whatever|everything|anything|all|what|best|as \w+ as)(?: \w+)? $/i.test(s.slice(0, pos)) ? m : a + ' '; }); }, 'Después de can, must, should, will o could el verbo va directo, sin to.', 'can-cant'],
      ['explain-to', function (s) { return s.replace(/\b(explain|explains|explained|describe|described) (me|him|her|us|them) ((?:the|a|an|this|that|my|your|his|her|our|their) [a-z]+(?: [a-z]+)?)(?=[.!?]*$)/i, '$1 $3 to $2'); }, 'Explain y describe llevan primero la cosa y después to + la persona: explain the problem to me.', null],
      ['do-does-pregunta', function (s) { return s.replace(new RegExp('^((?:where|what|when|why|how|who|which)(?: [a-z]+)? )?do (' + DE3 + ') ', 'i'), function (m, w, p) { return (w || '') + (w ? 'does ' : 'Does ') + p + ' '; }).replace(/^((?:where|what|when|why|how|who|which)(?: [a-z]+)? )?does (I|you|we|they) /i, function (m, w, p) { return (w || '') + (w ? 'do ' : 'Do ') + p + ' '; }); }, 'En las preguntas, does va con he, she, it o una sola persona; do, con I, you, we y they.', 'do-does'],
      ['aux-base', function (s) { return s.replace(re("(doesn't|don't|didn't|does|do|did|can|can't|must|should|will|won't|could|would|couldn't|wouldn't|shouldn't)( not)?( (?:he|she|it|you|we|they|I|" + 'my \\w+' + '))? ([a-z]+)\\b'), function (m, a, no, p, v) { var B = base(v); if (!B || esBase(v) || /^(better|rather|left|saw|found|felt|does|did)$/i.test(v) && !/^d/i.test(a)) return m; if (/^(do|does|did)$/i.test(a) && !p && !no) return m; return a + (no || '') + (p || '') + ' ' + B.b; }); }, 'Después de do, does, did o de un modal, el verbo va en su forma base: el auxiliar ya marca la persona y el tiempo.', 'do-does'],
      ['dont-doesnt', function (s) { return s.replace(new RegExp("(^|[,.] |\\b(?:that|because|and|but|if|when) )(" + DE3 + ") don't\\b", 'i'), "$1$2 doesn't").replace(new RegExp("(^|\\b(?:that|because|and|but|if|when) )(I|you|we|they) doesn't\\b", 'i'), "$1$2 don't"); }, 'Con he, she, it o una sola persona se usa doesn\'t; con I, you, we y they, don\'t.', 'do-does'],
      ['be-persona', function (s) { return s.replace(/^(you|we|they) (is|was)\b/i, function (m, p, v) { return p + (/is/i.test(v) ? ' are' : ' were'); }).replace(/^(he|she|it) (are|were)\b/i, function (m, p, v) { return p + (/are/i.test(v) ? ' is' : ' was'); }).replace(/^I (is|are)\b/i, 'I am'); }, 'To be cambia con la persona: I am, he/she/it is, you/we/they are. En pasado: was con I, he, she, it; were con you, we, they.', 'to-be-presente'],
      ['wh-sin-do', function (s) {
        var m = /^(where|what|when|why|how|how often|what time|which one|how much|how many \w+|who) (you|he|she|they|we|I|it) ([a-z]+)((?: [a-z' ]+)?)([?.! ]*)$/i.exec(s); if (!m || s.split(' ').length > 8 || /\b(I|you|he|she|it|we|they|is|are|was|were|will|can|means|depends)\b/i.test(m[4]) || m[4].split(' ').some(function (x) { return x && (esForma(x, 's') || esForma(x, 'p')) && !esBase(x); })) return s;
        var B = base(m[3]); if (!B || (/^(have|has)$/i.test(m[3]) && /^ \w+(ed|en|ne|ade)\b/i.test(m[4]))) return s;
        var au = esForma(m[3], 'p') && !esBase(m[3]) ? 'did' : tercera(m[2]) ? 'does' : 'do'; return m[1] + ' ' + au + ' ' + (m[2].toLowerCase() === 'i' ? 'I' : m[2].toLowerCase()) + ' ' + B.b + m[4] + '?';
      }, 'En una pregunta falta el auxiliar: palabra interrogativa + do, does o did + sujeto + verbo en forma base.', 'wh'],
      ['wh-invertir', function (s) { return s.replace(/^(where|what|who|how|how old|how tall|why|when|how much|what time) (you|he|she|they|it|we|I) (are|is|was|were|can|will|should)((?: [a-z' ]+)?)[?.! ]*$/i, function (m, w, p, v, r) { if (/\b(is|are|was|were|will|can)\b/i.test(r) || (r.trim().split(' ').length > 3 && !/\?\s*$/.test(m))) return m; return w + ' ' + v + ' ' + p + r + '?'; }); }, 'En las preguntas el verbo to be (o el modal) va antes del sujeto.', 'wh'],
      ['from-where', function (s) { return s.replace(/^(you|he|she|they) (are|is) from where[?.! ]*$/i, function (m, p, v) { return 'Where ' + v + ' ' + p.toLowerCase() + ' from?'; }); }, 'La pregunta empieza por where, y from queda al final.', 'wh'],
      ['want-that', function (s) { return s.replace(re('(want|wants|wanted|need|needs|would like) that (I|you|he|she|it|we|they) ([a-z]+)\\b'), function (m, w, p, v) { var B = base(v); if (!B) return m; return w + ' ' + ({ i: 'me', you: 'you', he: 'him', she: 'her', it: 'it', we: 'us', they: 'them' })[p.toLowerCase()] + ' to ' + B.b; }); }, 'Con want no se usa that: se dice want + persona (me, you, him...) + to + verbo.', null],
      ['like-much', function (s) { return s.replace(re('(like|likes|love|loves|enjoy|enjoys) (?:very|to|too|so) much ((?:the |my |your )?[a-z]+(?: [a-z]+)?)([.! ]*)$'), '$1 $2 very much$3'); }, 'Very much va al final, después de lo que te gusta.', null],
      ['adj-plural', function (s) { return s.replace(re(ADJ_RE + 's (?=[a-z]+)'), function (m, a) { return /^(kind)$/i.test(a) || /^old$/i.test(a) && /(year|month|week)[ -]?$/i.test(s.slice(0, s.toLowerCase().indexOf(m.toLowerCase()))) || /^(new|good|cold|hot|white|black|short|orange|green|brown)$/i.test(a) && !/\b(two|three|four|five|many|some|these|those|are)\s+$/i.test(s.slice(0, s.toLowerCase().indexOf(m.toLowerCase()))) ? m : a + ' '; }); }, 'Los adjetivos en inglés no tienen plural: nunca llevan -s.', null],
      ['adj-orden', function (s) { return s.replace(re('(a|an|two|three|four|five|many|some) ([a-z]+) (?:very )?' + ADJ_RE + '(?=[.!? ]*$| and | in | with )'), function (m, d, n, a, pos) { if (ADJ.indexOf(n.toLowerCase()) >= 0 || /^(very|more|most|little|bit|lot|so|too|really|is|are|of|day|days|year|years|people)$/i.test(n) || /ly$/i.test(n) || /^kind$/i.test(a) || noTras(s, pos, 'paint|make|makes|made|get|keep|find|want')) return m; var de = /^an?$/i.test(d) ? (/^[aeiou]/i.test(a) ? 'an' : 'a') : d; return de + ' ' + (/ very /i.test(m) ? 'very ' : '') + a + ' ' + n; }); }, 'El adjetivo va antes del sustantivo, al revés que en español.', null],
      ['incontable', function (s) { return s.replace(re('(?:(many|several|some|the|an|a|my|these|those) )?(information|advice|homework|furniture|equipment|luggage|knowledge)s\\b( are| were)?'), function (m, d, w, v) { d = d || ''; var nd = /^many|several$/i.test(d) ? 'a lot of ' : /^(an|a)$/i.test(d) ? 'some ' : /^these$/i.test(d) ? 'this ' : /^those$/i.test(d) ? 'that ' : d ? d + ' ' : ''; return nd + w + (v ? (/are/.test(v) ? ' is' : ' was') : ''); }); }, 'Es un sustantivo incontable en inglés: no lleva plural y el verbo va en singular.', 'much-many'],
      ['said-me', function (s) { return s.replace(re('(say|says|said|saying) (me|him|us|them|her(?= (?:that|the|a|something|everything|nothing|to)\\b|[.!? ]*$))(?![a-z])'), function (m, v, p) { return ({ say: 'tell', says: 'tells', said: 'told', saying: 'telling' })[v.toLowerCase()] + ' ' + p; }); }, 'Si mencionas a la persona sin to, se usa tell: tell me, told him.', null],
      ['told-that', function (s) { return s.replace(re('(told|tells) that\\b'), function (m, v, pos) { return pos === 0 || /\b(am|is|are|was|were|be|been|being|got|get|'m|'re|'s) (?:\w+ )?$/i.test(s.slice(0, pos)) || /^all|^i told that/i.test(s) && false ? m : (v.toLowerCase() === 'told' ? 'said' : 'says') + ' that'; }); }, 'Tell necesita decir a quién (told me that). Si no hay persona, se usa say.', null],
      ['explain-me', function (s) { return s.replace(re('explain (me|him|her|us|them) (?!to\\b|that\\b)([a-z\']+(?: [a-z\']+){0,2})([?.! ]*)$'), 'explain $2 to $1$3'); }, 'Con explain, la persona va después y con to: explain something to me.', null],
      ['listen', function (s) { return s.replace(re('(listen|listens|listened|listening) (?=(?:me|him|her|us|them|music|the|this|that|my|your|a)\\b)'), '$1 to '); }, 'Listen lleva to antes de lo que se escucha.', null],
      ['wait', function (s) { return s.replace(re('(wait|waits|waited|waiting) (?=(?:me|him|her|us|them|you|the|my|your|a|an)\\b)(?!a (?:minute|moment|second|while|bit|few|little|long))(?!the (?:whole|entire))(?!an hour|a year|a day|a week|a month)'), '$1 for '); }, 'Wait lleva for antes de lo que se espera.', null],
      ['depend', function (s) { return s.replace(re('(depend|depends|depended|depending) (?:of|from|in)\\b'), '$1 on'); }, 'Depend siempre va con on.', null],
      ['arrive', function (s) { return s.replace(re('(arrive|arrives|arrived|arriving) to (home\\b)?(.*)$'), function (m, v, h, r) { return h ? v + ' home' + r : v + (CIUDAD.test(r) ? ' in ' : ' at ') + r; }); }, 'Arrive no lleva to: se usa at para un lugar concreto e in para ciudades y países.', 'in-on-at-lugar'],
      ['married', function (s) { return s.replace(re("((?:am|is|are|was|were|be|been|got|get|'m|'s|'re)(?: \\w+)? married) with\\b(?! (?:two|three|\\d|kids|children))"), '$1 to'); }, 'Estar casado con alguien es married to.', null],
      ['interested', function (s) { return s.replace(re('interested (?:on|about|for|at)\\b'), 'interested in'); }, 'Interested va con in.', null],
      ['good-at', function (s) { return s.replace(re("((?:am|is|are|was|were|'m|'s|'re)(?: not| very| really| so)? (?:good|bad)) (?:in|on|for) (?=(?:math|maths|english|sports|soccer|music|cooking|chess|history|science|tennis|singing|dancing|swimming|drawing)\\b)"), '$1 at '); }, 'Para decir que alguien es bueno en algo se usa good at.', null],
      ['noche', function (s) { return s.split(' ').length <= 7 ? s.replace(re('in the night(?=[.!? ]*$)'), 'at night') : s; }, 'Para «en la noche», en general, lo natural es at night.', 'in-on-at-tiempo'],
      ['momento', function (s) { return s.replace(re('at the (morning|afternoon|evening)\\b'), 'in the $1'); }, 'Con morning, afternoon y evening se usa in the.', 'in-on-at-tiempo'],
      ['fecha', function (s) { return s.replace(re('(?:on|at) ((?:19|20)\\d\\d)\\b'), 'in $1').replace(re('(?:in|at) (mondays?|tuesdays?|wednesdays?|thursdays?|fridays?|saturdays?|sundays?)\\b'), 'on $1').replace(re('(?:on|at) (january|february|march|april|june|july|august|september|october|november|december)\\b(?! \\d)'), 'in $1').replace(re("(?:in|on) (\\d{1,2}(?::\\d\\d)?(?: o'clock| ?[ap]m))\\b"), 'at $1'); }, 'Años y meses van con in, los días con on y las horas con at.', 'in-on-at-tiempo'],
      ['lost-bus', function (s) { return s.replace(re('(lose|lost|losing) (the|my) (bus|train|flight|plane|class|subway)\\b'), function (m, v, d, w) { return ({ lose: 'miss', lost: 'missed', losing: 'missing' })[v.toLowerCase()] + ' ' + d + ' ' + w; }); }, 'Perder un transporte o una clase es miss. Lose es perder un objeto o un partido.', null],
      ['make-do', function (s) { return s.replace(re('(make|makes|made|making|do|does|did|doing) (a|some|many|two)? ?(questions?)\\b'), function (m, v, a, w) { return ({ m: { make: 'ask', makes: 'asks', made: 'asked', making: 'asking', do: 'ask', does: 'asks', did: 'asked', doing: 'asking' } }).m[v.toLowerCase()] + ' ' + (a ? a + ' ' : '') + w; }).replace(re('(do|does|did|doing) (a|an|some|many|the same) (mistakes?|effort|decision|plans?)\\b'), function (m, v, a, w) { return ({ do: 'make', does: 'makes', did: 'made', doing: 'making' })[v.toLowerCase()] + ' ' + a + ' ' + w; }).replace(re('(make|makes|made|making) (the |my |your |his |her )?(homework|exercise)\\b'), function (m, v, a, w) { return ({ make: 'do', makes: 'does', made: 'did', making: 'doing' })[v.toLowerCase()] + ' ' + (a || '') + w; }); }, 'Es una combinación fija: make a mistake, do homework, do exercise y ask a question.', 'make-do'],
      ['ed-ing', function (s) { return s.replace(re("(I am|I'm|I was|I feel)( very| so| really)? (boring|exciting|tiring|confusing|surprising|annoying|frightening|disappointing)(?=[.!? ]*$| (?:because|with|about|of|today|now)\\b)"), function (m, a, b, c) { return a + (b || '') + ' ' + ({ tiring: 'tired', boring: 'bored', exciting: 'excited', confusing: 'confused', surprising: 'surprised', annoying: 'annoyed', frightening: 'frightened', disappointing: 'disappointed' })[c.toLowerCase()]; }); }, 'Para decir cómo te sientes se usa la forma con -ed. La forma con -ing describe lo que causa esa sensación.', 'participios-adjetivos'],
      ['more-er', function (s) { return s.replace(re('more ([a-z]+er|better|worse)\\b(?= than|[.!? ]*$)'), function (m, a) { return Object.keys(ADJ1).some(function (k) { return g(k, 0) === a.toLowerCase(); }) ? a : m; }).replace(re('(the )?(more|most) (' + Object.keys(ADJ1).filter(function (k) { return !/^(healthy|clean|dark|warm|weak|kind|funny|lazy|dirty|new|near|far|high|low|poor|rich|busy|heavy)$/.test(k); }).join('|') + ')\\b'), function (m, t, c, a) { return /most/i.test(c) ? 'the ' + g(a, 1) : (t || '') + g(a, 0); }); }, 'Los adjetivos cortos no usan more ni most: llevan -er y -est (tall, taller, the tallest). Good, bad y far son irregulares.', 'comparativos'],
      ['that-than', function (s) { return s.replace(re("((?:more|less) [a-z]+|" + Object.keys(ADJ1).map(function (k) { return g(k, 0); }).join('|') + ') (?:that|then) (?=(?:me|him|her|us|them|you|my|your|his|the|a|this)\\b)'), '$1 than '); }, 'Para comparar se usa than, no that.', 'comparativos'],
      ['ing-tras', function (s) { return s.replace(re("(enjoy|enjoys|enjoyed|finish|finishes|finished|avoid|avoids|avoided|suggest|suggests|suggested|can't stand|don't mind) to ([a-z]+)\\b"), function (m, a, v) { var B = base(v); return B ? a + ' ' + B.g : m; }); }, 'Después de enjoy, finish, avoid y suggest, el verbo va con -ing.', 'gerundio-infinitivo'],
      ['like-ing', function (s) { return s.replace(re("(like|likes|love|loves|hate|hates) ([a-z]+)\\b"), function (m, a, v, pos) { return esBase(v) && !AMBIG.test(v.toLowerCase()) && !/(look|looks|looked|would|'d|feel|feels|sound|sounds|seem|seems)\s$/i.test(s.slice(0, pos)) ? a + ' ' + base(v).g : m; }); }, 'Después de like, love y hate, el verbo va con -ing o con to: I like reading, I like to read.', 'gerundio-infinitivo'],
      ['a-an', function (s) { return s.replace(/\b(a|an|A|An) ([A-Za-z]+)/g, function (m, d, w) {
        if (/^[A-Z]{2,}|^[A-Z]$/.test(w)) return m; var l = w.toLowerCase();   // las siglas (a US firm, an SUV) dependen de cómo se leen: no se tocan
        var voc = /^(hour|honest|honor|heir)/.test(l) || /^[aeiou]/.test(l) && !/^(uni(?!n|m)|us[eua]|eur|eul|one\b|once\b|ewe|ubiq|uten|util|ukul)/.test(l); if (/^uv$|^herb|^hist|^x|^of$|^and$|^or$|^in$|^it$|^is$/.test(l)) return m;
        var b = voc ? 'an' : 'a'; return d.toLowerCase() === b ? m : (d.charAt(0) === 'A' ? cap1(b) : b) + ' ' + w; }); }, 'Se elige por el sonido: an antes de sonido de vocal (an hour) y a antes de sonido de consonante (a university).', 'a-an'],
      ['to-tras', function (s) { return s.replace(re("(want|wants|wanted|need|needs|needed|hope|hopes|decided|would like|'d like) ([a-z]+)\\b"), function (m, a, v, pos) { if (!esBase(v) || AMBIG.test(v.toLowerCase()) || noTras(s, pos, "don't|doesn't|didn't") && /^need/i.test(a) && false) return m; return a + ' to ' + v; }); }, 'Después de want, need, hope o would like, el segundo verbo lleva to.', 'gerundio-infinitivo'],
      ['will-ing', function (s) { return s.replace(re("(will|won't) (?:to )?([a-z]+ing)\\b"), function (m, w, v) { return esForma(v, 'g') ? w + ' ' + base(v).b : m; }); }, 'Después de will el verbo va en su forma base.', 'will-going-to'],
      ['falta-be', function (s) { return s.replace(/^(I|you|he|she|it|we|they)( not)? ([a-z]+ing)\b/i, function (m, p, no, v) { return esForma(v, 'g') ? p + ' ' + ser(p) + (no || '') + ' ' + v : m; }); }, 'La forma con -ing necesita el verbo to be delante: am, is o are.', 'presente-continuo'],
      ['be-base', function (s) { return s.replace(re("(I am|I'm|you are|you're|he is|he's|she is|she's|it is|it's|we are|we're|they are|they're)( not)? ([a-z]+)\\b"), function (m, a, no, v) { return esBase(v) && !NO_VERBO_TRAS_BE.test(v) ? a + (no || '') + ' ' + base(v).g : m; }); }, 'Después de am, is o are, una acción va con -ing. (Si es una rutina, se dice sin to be: I study.)', 'presente-continuo'],
      ['have-3', function (s) { return s.replace(re('(' + DE3 + ') have\\b'), function (m, p, pos) { return noTras(s, pos, "does|did|doesn't|didn't|can|will|would|should|must|could|may|might|let|make|if|that") ? m : p + ' has'; }); }, 'Con he, she e it se usa has, no have.', 'have-has'],
      ['have-pp', function (s) { return s.replace(re("(have|has|haven't|hasn't|had|hadn't|'ve)( (?:I|you|he|she|it|we|they))?( (?:ever|never|already|just|always|also))? ([a-z]+)\\b"), function (m, h, p, a, v) { v = v.toLowerCase(); var B = base(v); if (!B) return m; if (esForma(v, 'pp')) return m; if (esForma(v, 'p') && B.p !== B.pp) return h + (p || '') + (a || '') + ' ' + B.pp; if (esBase(v) && B.b !== B.pp && ((p && a) || (a && /ever|never|already|just/.test(a)) || /n't/.test(h) && !AMBIG.test(v.toLowerCase()))) return h + (p || '') + (a || '') + ' ' + B.pp; return m; }); }, 'Después de have o has, en presente perfecto, el verbo va en participio.', 'presente-perfecto'],
      ['if-would', function (s) {
        var m = /^(if )(.+?)((?:,)? (?:I|you|he|she|it|we|they) )(will|would)( .+)$/i.exec(s); if (!m) return s; var c = m[2], w = m[4].toLowerCase(), mp = /^(?:I|you|he|she|it|we|they|(?:my|the) \w+) (?:really |ever |just )?([a-z]+)/i.exec(c), pas = !!mp && (/^(was|were|had)$/i.test(mp[1]) || esForma(mp[1], 'p') && !esBase(mp[1]));
        var mw = /^((?:I|you|he|she|it|we|they)) will ([a-z]+)(.*)$/i.exec(c); if (mw && esBase(mw[2])) c = mw[1] + ' ' + (tercera(mw[1]) ? base(mw[2]).s : base(mw[2]).b) + mw[3];
        var mz = /^((?:I|you|he|she|it|we|they)) would ([a-z]+)(.*)$/i.exec(c); if (mz && w === 'would' && esBase(mz[2]) && !/^ [a-z]+ed\b/.test(mz[3])) c = mz[1] + ' ' + base(mz[2]).p + mz[3];
        return m[1] + c + m[3] + (pas && w === 'will' && !/\b(yesterday|ago|last)\b/i.test(c) ? 'would' : m[4]) + m[5];
      }, 'Will no va en la parte del if. Si es algo real: if + presente, y will en la otra parte. Si es imaginario: if + pasado, y would en la otra parte.', 'condicionales'],
      ['much-many', function (s) { return s.replace(re('much (people|friends|children|men|women|things|[a-z]{3,}[^s\'i]s)\\b'), function (m, w, pos) { return /\b(?:pretty|as|very) $/i.test(s.slice(0, pos)) || /(ness|class|glass|news|business|bus|gas|always|this|was|does|is|less|miss)$/i.test(w) ? m : (/much people/i.test(m) ? 'many people' : 'many ' + w); }).replace(re('many ' + INCONT + '\\b'), 'much $1'); }, 'Many va con lo que se puede contar; much, con lo que no se cuenta.', 'much-many'],
      ['this-plural', function (s) { return s.replace(re('(this|that) ([a-z]+s|people|children|men|women) (are|were)\\b'), function (m, d, w, v, pos) { return d.toLowerCase() === 'that' && pos > 0 || /(ss|us|is|news)$/i.test(w) ? m : (d.toLowerCase() === 'this' ? 'these ' : 'those ') + w + ' ' + v; }).replace(re('(like|love|want|buy|need|bought) (this|that) (shoes|books|cars|pants|clothes|people|things|flowers|jeans|glasses)\\b'), function (m, v, d, w) { return v + ' ' + (d.toLowerCase() === 'this' ? 'these ' : 'those ') + w; }); }, 'Con un plural, this cambia a these y that cambia a those.', 'this-that'],
      ['and-me', function (s) { return s.replace(/^((?:my |the )?[a-z]+) and me (?=(?:are|were|have|had|will|can|[a-z]+)\b)/i, function (m, a) { return a + ' and I '; }); }, 'Cuando es el sujeto (quien hace la acción) se dice «... and I», no «... and me».', 'pronombres'],
      ['de-mi', function (s) { return s.replace(re('the ([a-z]+) of (my|your|his|her) (mother|father|mom|dad|sister|brother|friend|boss|wife|husband|son|daughter|teacher|neighbor|grandmother|grandfather)\\b'), "$2 $3's $1"); }, 'Para decir de quién es algo, con personas se usa \'s: primero el dueño y después la cosa.', 'posesivos'],
      ['ayer-dont', function (s) { return /\b(yesterday|last (?:night|week|month|year|\w+day)|\w+ ago)\b(?!')/i.test(s) && !/\b(know|think|remember|and|but|because|that)\b/i.test(s) ? s.replace(/\b(don't|doesn't) ([a-z]+)\b/i, function (m, a, v) { var B = base(v); return B ? "didn't " + B.b : m; }).replace(/^(do|does) (I|you|he|she|it|we|they) /i, function (m, d, p) { return 'Did ' + p + ' '; }) : s; }, 'Con un momento terminado, como yesterday, la negación y la pregunta van en pasado: didn\'t y did, para todas las personas.', 'pasado-regulares'],
      ['doble-neg', function (s) { return s.replace(/\b(don't|doesn't|didn't|haven't|hasn't) ((?:have|has|had|want|need|see|know|got|eat|buy|find|make|do) )?no ([a-z]+)\b/i, function (m, n, v, w) { return n + ' ' + (v || '') + 'any ' + w; }).replace(re("(don't|doesn't|didn't|can't|isn't|aren't|wasn't|haven't|hasn't|won't|never)( [a-z]+(?: [a-z]+)?)? (nothing|nobody|nowhere|no one|none)\\b"), function (m, n, v, w) { return n + (v || '') + ' ' + ({ nothing: 'anything', nobody: 'anybody', nowhere: 'anywhere', 'no one': 'anyone', none: 'any' })[w.toLowerCase()]; }).replace(re("(nobody|nothing|no one) (didn't|doesn't|don't) ([a-z]+)\\b"), function (m, n, a, v) { var B = base(v); return B ? n + ' ' + (/did/i.test(a) ? B.p : B.s) : m; }); }, 'En inglés no se usan dos negaciones juntas: con una basta.', null],
      ['ir-a', function (s) { return s.replace(re('(go|goes|going|went) at (?!all|once|least|it|night|noon|\\d|this|that|any|full|about|around)(the |my )?(?=[a-z])'), '$1 to $2').replace(re('(go|goes|going|went|come|came) to home\\b'), '$1 home').replace(re('(going|go|went|goes) to the (school|work|bed|church)(?=[.!? ]*$)'), function (m, v, l) { return v + ' to ' + l; }); }, 'Go va con to para decir a dónde (go to school), y home va solo: go home.', null],
      ['since-ing', function (s) { return s.replace(re("(I am|I'm|you are|we are|they are|he is|she is|it is|he's|she's|they're|we're) ([a-z]+ing)( .*?)? since (?=\\S)"), function (m, a, v, r) { if (!esForma(v, 'g')) return m; var p = /^(I|you|we|they|he|she|it)/i.exec(a)[1]; return p + (tercera(p) ? ' has been ' : ' have been ') + v + (r || '') + ' since '; }); }, 'Algo que empezó antes y sigue hasta hoy va en presente perfecto continuo: have o has been + verbo con -ing.', 'presente-perfecto'],
      ['tercera-s', function (s) { return s.replace(new RegExp('^(' + DE3 + ') ([a-z]+)\\b', 'i'), function (m, p, v) { return esBase(v) && !esForma(v, 'p') && !/^(let|make|last|like|long|open|might|may|can|will|even)$/i.test(v) && BASES[v.toLowerCase()].s !== v ? p + ' ' + BASES[v.toLowerCase()].s : m; }).replace(/^(I|you|we|they) ([a-z]+s)\b/i, function (m, p, v) { return esForma(v, 's') && !esBase(v) ? p + ' ' + base(v).b : m; }); }, 'En presente simple, el verbo lleva -s solo con he, she e it.', 'presente-simple'],
      ['there', function (s) { return s.replace(re('there (is|was) (?=(?:two|three|four|five|six|seven|eight|nine|ten|many|several|a lot of [a-z]+s|some [a-z]+s)\\b)'), function (m, v) { return 'there ' + (/is/i.test(v) ? 'are ' : 'were '); }).replace(re('there (are|were) (?=(?:an?|one) (?!lot|few|couple|number|hundred|thousand|million|dozen|variety|wealth|bunch|estimated|range|series|host|total|handful|pair|group|good|great|limited|large|small|growing))'), function (m, v) { return 'there ' + (/are/i.test(v) ? 'is ' : 'was '); }); }, 'There is va con una cosa y there are con varias. En pasado: there was y there were.', 'there-is-are'],
      ['people-is', function (s) { return s.replace(re('people (is|was|has)\\b'), function (m, v, pos) { if (pos > 0 && !/\b(the|these|those|many|some|most|all|young|old|other|few) $/i.test(s.slice(0, pos))) return m; return 'people ' + ({ is: 'are', was: 'were', has: 'have' })[v.toLowerCase()]; }); }, 'People es plural: va con are, were o have.', null],
      ['good-well', function (s) { return s.replace(re('(speak|speaks|spoke|sing|sings|play|plays|played|cook|cooks|drive|drives|dance|dances|write|writes|work|works)( (?:the )?[a-z]+)? ((?:very|so|really) )?good(?=[.!? ]*$)'), '$1$2 $3well').replace(/undefined/g, ''); }, 'Para decir cómo se hace algo se usa el adverbio well, no good.', null]
    ];
  }
  function cap1(x) { return x.charAt(0).toUpperCase() + x.slice(1); }
  var REGLAS = null;
  function pulir(s) { s = s.replace(/\bi\b(?!\.)/g, 'I').replace(/\bi'(m|ve|ll|d)\b/g, "I'$1").replace(/\b(english|spanish|french|german|italian|portuguese|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|april|june|july|august|september|october|november|december)\b/g, function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).replace(/\s+([?.!,])/g, '$1').replace(/\s+/g, ' ').trim(); s = s.charAt(0).toUpperCase() + s.slice(1); return /[.!?]$/.test(s) ? s : s + (/^(what|where|when|why|who|how|which|do|does|did|is|are|am|was|were|can|could|will|would|should|have|has)\b/i.test(s) && !/^(what a|how nice)/i.test(s) && !/^have a\b/i.test(s) ? '?' : '.'); }
  function minus(s) { return s.replace(/^[A-Z][a-z]+(?=\s)/, function (w) { return /^(I|I'm)$/.test(w) ? w : base(w.toLowerCase()) || /^(He|She|It|We|They|You|My|The|This|That|These|Those|A|An|People|If|There|Is|Are|Was|Were|Do|Does|Did|Can|Where|What|When|Why|How|Who|Nobody|Nothing|Me)$/.test(w) ? w.toLowerCase() : w; }); }
  function corregirFrase(f0) {
    prep(); if (!BASES) return null; REGLAS = REGLAS || reglas();
    var s = minus(String(f0).replace(/[’`´]/g, "'").replace(/\b(do|does|did|ca|is|are|was|were|wo|have|has|should|would|could)nt\b/gi, "$1n't").replace(/\bim (?=[a-z])/gi, "I'm ").replace(/\s+/g, ' ').trim()), inicio = s, razones = [], temas = [];
    if (/[áéíóúñ¿¡]/i.test(s) || s.split(' ').length > 18 || /[.!?]\s+\S/.test(s)) return null;   // varias oraciones: eso lo revisa la IA
    for (var v = 0; v < 2; v++) REGLAS.forEach(function (r) { var x = r[1](s); if (x !== s && x) { s = x; if (razones.indexOf(r[2]) < 0) razones.push(r[2]); if (r[3]) temas.push(r[3]); } });
    if (s === inicio) return null;
    if (/\b(\w+) \1\b/i.test(s) && !/\b(\w+) \1\b/i.test(inicio)) return null;   // una corrección que repite una palabra no es segura
    return { correcta: pulir(s), razones: razones, tema: temas[0] || null, reglas: razones.length };
  }
  function corregir(q) {
    if (!PIDE_CORR.test(low(q))) return null;
    var f = fraseDe(q); if (!f || (f.split(' ').length < 3 && !/^(?:an?|is) /i.test(f)) || !esIngles(f) || /\s(o|or)\s+["«“]/i.test(q)) return null;
    var c = corregirFrase(f); if (!c || c.reglas > 3) return null;
    if (low(c.correcta) === low(f)) return null;
    // Si después de corregir el libro todavía ve un error, no se da por buena una frase a medias.
    try { var S = root.RisoSaber, l = S && S.errorLibro ? S.errorLibro('esta bien "' + c.correcta + '"') : null; if (l && /^(Casi|Tu frase|En inglés estándar)/.test(l.texto || '') && l.correcta && low(l.correcta) !== low(c.correcta)) return null; } catch (e) {}
    return { texto: 'Casi. Lo correcto es «' + c.correcta + '». ' + c.razones.slice(0, 3).join(' '), ej: [], tipo: 'regla', correcta: c.correcta, porque: c.razones.join(' '), tema: c.tema };
  }

  // ---------- Contable o incontable («¿advice es contable?») ----------
  function contable(q) {
    var n = low(q), m = /^(?:la palabra )?([a-z]+) (?:es|son) (?:contables?|incontables?)(?: o (?:in)?contables?)?$/.exec(n) || /^es (?:contable|incontable) (?:la palabra )?([a-z]+)$/.exec(n); if (!m) return null;
    var w = m[1]; if (!new RegExp('^' + INCONT + '$').test(w) || /^(time|work|experience|coffee|food)$/.test(w)) return null;
    return { texto: w.charAt(0).toUpperCase() + w.slice(1) + ' es incontable en inglés: no lleva plural ni a/an, y va con much, some o a lot of. Se dice «some ' + w + '», nunca «' + (/s$/.test(w) ? 'a ' + w : w + 's') + '».', ej: [], tipo: 'regla', tema: 'much-many' };
  }

  function responder(q) { return corregir(q) || contable(q); }
  var api = { descifrar: descifrar, corregir: corregir, contable: contable, responder: responder, _int: { base: base, esBase: esBase, esForma: esForma, ser: ser, tercera: tercera, low: low, fraseDe: fraseDe, corregirFrase: corregirFrase, clave: clave, arreglar: arreglar, conocida: conocida } };
  root.RisoGramatica = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
