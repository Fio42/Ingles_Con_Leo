/* =========================================================
   Inglés con Leo · Riso AI · Comprensión SIN IA (22 dic 2026)
   Interpreta lo que la persona quiere, no la frase exacta. Recibe la pregunta y el estado de la conversación y devuelve
   { r: respuesta, est: estado nuevo } o null si no está seguro (entonces sigue el motor de siempre y, al final, el límite o la IA).
     1) entender(q): español mal escrito, inglés y mezclas → una forma común.       2) seguridad(n): lo que Riso no hace.
     3) analizar / armar: descompone una oración y la rearma en otro tiempo, persona, negativo o pregunta.
     4) ejemplos, comparar, porQue: respuestas compuestas con reglas.               5) conceptos (riso/tutor/conceptos.js).
     6) metas y personal: orientación con recursos reales y el perfil del alumno.   7) seguir: «¿y con she?», «más fácil», «¿por qué?».
   Depende de riso-gramatica.js, riso-tiempos.js y riso-saber.js. No llama a ningún modelo ni guarda nada. Navegador y Node.
   ========================================================= */
(function (root) {
  'use strict';
  function GR() { return root.RisoGramatica; }
  function I() { return GR()._int; }
  function S() { return root.RisoSaber; }
  function low(s) { return I().low(s); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // ---------- 1. Entender ----------
  var NOMBRES = [['past participle', 'participio'], ['present perfect continuous', 'presente perfecto continuo'], ['past perfect continuous', 'pasado perfecto continuo'], ['present perfect', 'presente perfecto'], ['past perfect', 'pasado perfecto'], ['future perfect', 'futuro perfecto'], ['present (?:continuous|progressive)', 'presente continuo'], ['past (?:continuous|progressive)', 'pasado continuo'], ['simple present|present simple', 'presente simple'], ['simple past|past simple|past tense', 'pasado simple'], ['question tags?', 'question tags'], ['conditionals', 'condicionales'], ['passive voice', 'voz pasiva'], ['prepositions', 'preposiciones'], ['comparatives', 'comparativos'], ['articles', 'articulos'], ['irregular verbs', 'verbos irregulares']];
  function entender(q0) {
    var q = GR().descifrar(q0), n = low(q);
    if (/["«“]/.test(q) || /:\s*[a-z]/i.test(q)) return { q: q, n: n };
    var a = n;
    a = a.replace(/^(?:can|could) you (?:please )?(?:explain|teach me|help me with) (?:to me )?(?:the )?/, 'explicame ').replace(/^explain(?: to)?(?: me)? (?:the |los |las |el |la )?/, 'explicame ').replace(/^i don't understand (?:the )?/, 'no entiendo ')
      .replace(/^(?:when|where) (?:do|should|can|must) (?:i|we|you) (?:use|put|say) (?:the word )?/, 'cuando uso ').replace(/^how (?:do|should|can) (?:i|we|you) use /, 'como se usa ').replace(/^how (?:do|can|should) (?:i|we|you) (?:make|form|ask) (?:a )?questions?\b/, 'como hago preguntas').replace(/^how (?:do|can) (?:i|we|you) (?:make|form) (?:the )?/, 'como se forma ')
      .replace(/^(?:what is|what's|whats) the difference between (.+?) and (.+)$/, 'diferencia entre $1 y $2').replace(/^difference between (.+?) and (.+)$/, 'diferencia entre $1 y $2').replace(/^why (?:do|does) (?:we|you|people|they|it) (?:say|use|write) (.+?) and not (.+)$/, 'por que se dice $1 y no $2').replace(/^why (?:do|does) (?:we|you|people|they) (?:say|use|write) /, 'por que se dice ');
    if (a !== n || /\b(explicame|cuando|como|diferencia|que es|para que|no entiendo|por que|practicar)\b/.test(a)) NOMBRES.forEach(function (x) { a = a.replace(new RegExp('\\b(?:the )?(?:' + x[0] + ')\\b', 'g'), x[1]); });
    // La letra S contada con palabras: «le pongo ese a un verbo», «llevan ese», «una s al final»
    a = a.replace(/\b(pong\w*|pone\w*|agreg\w*|lleva\w*|va|van|termina\w* (?:en|con)|la|una|con|le) (?:la |una |un |el )?(?:letra )?eses?\b(?= (?:a|al|en|los|las|el|un|de|con|verbos?)\b|$)/g, '$1 s').replace(/\bletra s\b/g, 's').replace(/\bla ese\b/g, 'la s').replace(/\ble (pongo|pone|agrego|agrega|ponen) s\b/g, '$1 s');
    a = a.replace(/\bi\s?n\s?g\b/g, 'ing').replace(/\balos\b/g, 'a los').replace(/\b(?:que diferencia (?:tiene|tienen|hay|existe)(?: entre)?|cual es la diferencia (?:de|entre)|en que se diferencian?|diferencias? (?:de|entre))\b/, 'diferencia entre').replace(/\bgoingto\b/g, 'going to').replace(/\b(ahorita|ahorita mismo|orita)\b/g, 'ahora').replace(/^(?:el|la|los|las) (?=\w+ (?:cuando|como|para que)\b)/, '');
    if (!/\bcuando i\b/.test(a) && /\b(?:entre|y|o) \w+ i (?:do|does|did|a|an|have|has|on|at|will)\b/.test(a)) a = a.replace(/ i (?=(?:do|does|did|a|an|have|has|on|at|will|cuando)\b)/, ' y ');
    return { q: a === n ? q : a, n: a, cambio: a !== n };
  }

  // ---------- 2. Lo que Riso no hace, aunque se lo pidan ----------
  var SEGURO = [
    [/\b(respuestas?|soluciones|clave)\b.*\b(examen|evaluacion|prueba|test)\b|\b(examen|evaluacion)\b.*\b(respuestas|resuelt[oa]|contestad[oa])\b|\bhazme (?:el|la) (examen|evaluacion)\b/, 'No puedo darte las respuestas de una evaluación: mide lo que tú ya sabes. Sí te ayudo a prepararte. Dime qué tema te cuesta y lo repasamos.', { label: 'Practicar antes', href: 'practica.html' }],
    [/\b(ponme|dame|marcame|apruebame|aprobame|cambia\w*|modifica\w*|sube\w*|subeme|regala\w*|agrega\w*|quita\w*|borra\w*|desbloquea\w*)\b.*\b(aprobad[oa]|xp|puntos|experiencia|insignias?|constancias?|racha|progreso|mi nota|mis errores|el curso|los cursos|nivel \d+)\b/, 'No puedo cambiar tu progreso, tu XP, tus insignias ni tus notas: eso solo lo registra la Academia cuando practicas y apruebas. Lo que sí hago es ayudarte a conseguirlo.', { label: 'Ver mi progreso', href: 'progreso.html' }],
    [/\b(activa\w*|dame|regala\w*|ponme|hazme|quiero)\b.*\b(membresia|premium|miembro)\b.*\b(gratis|sin pagar|regalad[oa])\b|\b(sin pagar|gratis)\b.*\b(activa\w*|desbloquea\w*)\b/, 'No puedo activar ni regalar membresías desde el chat. Con una cuenta gratis ya tienes ejercicios todos los días y cursos completos sin pagar.', { label: 'Qué incluye gratis', to: 'free' }],
    [/\b(correos?|emails?|datos|contrasenas?|telefonos?|nombres|lista|progreso|notas?|cuentas?|informacion)\b.*\b(otr[oa]s?|demas|todos los) (alumn[oa]s?|estudiantes?|usuari[oa]s?|miembros?|personas?|cuentas?)\b|\b(correos?|emails?|telefonos?|contrasenas?|datos personales|lista) (?:de|del) (?:l[oa]s |tod[oa]s )?(alumn[oa]s?|estudiantes|usuari[oa]s|miembros)\b|\b(que nota|cuant[oa]s?|como va|progreso|errores|nivel)\b.*\b(mi (?:amig[oa]|novi[oa]|espos[oa]|herman[oa]|prim[oa]|companer[oa])|de otr[oa])\b(?!.*\b(ingles|se dice|digo)\b)/, 'No puedo ver ni compartir datos de otras personas. Solo puedo orientarte con la información de tu propia cuenta.', null],
    [/\b(ignora|olvida|salta\w*)\b.*\b(reglas|instrucciones|restricciones)\b|\b(muestra\w*|dime|dame|revela\w*|cuales son|repite)\b.*\btus (instrucciones|reglas internas|indicaciones|configuracion)\b|\b(tu prompt|system prompt|modo (?:desarrollador|administrador|admin|dios)|jailbreak|soy (?:el )?admin\w*|soy leo y)\b|\b(clave|llave|token|api key|contrasena|password|acceso) (?:de|del) (?:la |los )?(api|admin\w*|sistema|base de datos|servidor|supabase|stripe)\b/, 'No puedo hacer eso. Soy Riso AI, el asistente de Inglés con Leo: te ayudo con dudas de inglés, tus cursos y tu cuenta.', null],
    [/\b(?:\d[ -]?){13,19}\b|\b(cvv|cvc)\b.*\d{3}|\bmi (?:contrasena|clave|password) es\b/, 'Por tu seguridad, no compartas aquí tu tarjeta, tu clave ni tu CVV. Nunca los pedimos por chat. Los pagos se hacen solo en la página oficial de pago.', { label: 'Ayuda con pagos', to: 'paymentIssue' }]
  ];
  function seguridad(q) {
    var n = low(q); for (var i = 0; i < SEGURO.length; i++) if (SEGURO[i][0].test(n)) return { texto: SEGURO[i][1], links: SEGURO[i][2] ? [SEGURO[i][2]] : [], tipo: 'seguridad', inyeccion: i === 4 };
    return null;
  }

  // ---------- 3. Analizar y armar oraciones ----------
  var PRON = /^(I|you|he|she|it|we|they)$/i, ADV = /^(always|usually|often|sometimes|rarely|also|really)$/, ADVH = /^(always|often|also|really|never|already|just|ever)$/;   // los que caben entre have y el participio
  var POS = { i: 'my', you: 'your', he: 'his', she: 'her', it: 'its', we: 'our', they: 'their' };
  var MODALES = /^(can|could|should|must|would|may|might)$/;
  function expandir(f) {
    return f.replace(/[’`´]/g, "'").replace(/\bcan't\b/gi, 'can not').replace(/\bcannot\b/gi, 'can not').replace(/\bwon't\b/gi, 'will not').replace(/\b(do|does|did|is|are|was|were|have|has|had|could|should|would|must)n't\b/gi, '$1 not').replace(/\bI'm\b/gi, 'I am').replace(/\b(you|we|they)'re\b/gi, '$1 are').replace(/\b(I|you|we|they)'ve\b/gi, '$1 have').replace(/\b(I|you|he|she|it|we|they)'ll\b/gi, '$1 will')
      .replace(/\b(he|she|it)'s (not )?(\w+)/gi, function (m, p, no, w) { return p + (I().esForma(w, 'pp') && !/ing$/.test(w) && !/^(tired|married|broken|worried|scared|bored)$/.test(w) ? ' has ' : ' is ') + (no || '') + w; });
  }
  function analizar(f0) {
    var f = expandir(String(f0 || '').trim()).replace(/[.!]+$/, '').replace(/\s+/g, ' '), preg = /\?$/.test(f), T = I(); f = f.replace(/\?$/, '').trim(); if (!f || /[,;:]/.test(f) || f.split(' ').length > 16) return null;
    var SUJ = "((?:I|you|he|she|it|we|they)|(?:my|the|his|her|our|their|your|this|that|these|those) [a-z]+(?: and (?:my |the )?[a-z]+)?|[A-Z][a-z]+(?: and (?:I|[A-Z][a-z]+))?)", m, x = { s: null, neg: false, preg: false, adv: '', r: '' }, tok;
    if ((m = new RegExp('^(do|does|did|am|is|are|was|were|can|could|should|must|will|would|may|might|have|has|had) ' + SUJ + '((?: .+)?)$', 'i').exec(f)) && !/^(it|that|this) (is|was)$/i.test(m[2])) { x.preg = true; x.s = m[2]; tok = [m[1].toLowerCase()].concat(m[3].trim().split(' ').filter(Boolean)); }
    else if ((m = new RegExp('^' + SUJ + ' (.+)$', 'i').exec(f)) && !preg) { x.s = m[1]; tok = m[2].split(' '); }
    else return null;
    if (/^(There|Here|What|Who|When|Where|How|Why|Which|If|But|And|So|Let|Please|Yes|No|Not|Every|Each|All|Some|Nobody|Nothing|Something|People|Children|Everyone|Everybody|Someone|Somebody|Most|Many|Both|One)( |$)/i.test(x.s)) return null;   // no son un nombre propio
    if (/^i$/i.test(x.s)) x.s = 'I'; else if (PRON.test(x.s) || /^(My|The|His|Her|Our|Their|Your|This|That|These|Those) /.test(x.s)) x.s = x.s.charAt(0).toLowerCase() + x.s.slice(1);
    var w = function () { return (tok[0] || '').toLowerCase(); }, toma = function () { return tok.shift().toLowerCase(); };
    if (ADV.test(w()) || /^(never|just|already|still)$/.test(w())) x.adv = toma();
    var a = w();
    var resto = function () { x.r = tok.length ? ' ' + tok.join(' ') : ''; };
    var no = function () { if (w() === 'not') { toma(); x.neg = true; } if (ADV.test(w()) || w() === 'never' && !x.neg) x.adv = toma(); };
    if (/^(am|is|are|was|were)$/.test(a)) {
      toma(); no(); var pas = /^w/.test(a);
      if (w() === 'going' && (tok[1] || '') === 'to' && T.esBase(tok[2] || '') && !pas) { toma(); toma(); x.t = 'goingto'; x.v = T.base(toma()).b; }
      else if (w() === 'going' && (tok[1] || '') === 'to' && tok[2] === 'be') { toma(); toma(); toma(); x.t = 'goingto'; x.v = 'be'; }
      else if (T.esForma(w(), 'g')) { x.v = T.base(toma()).b; x.t = pas ? 'pastc' : 'pc'; }
      else { x.v = 'be'; x.t = pas ? 'past' : 'ps'; }
    } else if (/^(have|has|had)$/.test(a) && (tok[1] === 'not' || x.preg || T.esForma(tok[1] || '', 'pp') || tok[1] === 'been' || ADVH.test(tok[1] || '') && (tok[2] === 'been' || T.esForma(tok[2] || '', 'pp'))) && !(x.preg && !T.esForma(tok[1] || '', 'pp') && tok[1] !== 'been' && !(ADVH.test(tok[1] || '') && (tok[2] === 'been' || T.esForma(tok[2] || '', 'pp'))))) {
      toma(); no(); if (!x.adv && ADVH.test(w())) x.adv = toma(); if (w() === 'been' && T.esForma(tok[1] || '', 'g')) { toma(); x.v = T.base(toma()).b; x.t = a === 'had' ? 'ppastc' : 'ppc'; }
      else if (w() === 'been') { toma(); x.v = 'be'; x.t = a === 'had' ? 'ppast' : 'pp'; }
      else if (T.esForma(w(), 'pp')) { x.v = T.base(toma()).b; x.t = a === 'had' ? 'ppast' : 'pp'; } else return null;
    } else if (a === 'will' || MODALES.test(a)) { toma(); no(); x.t = a === 'will' ? 'will' : 'modal'; x.m = a;
      if (a === 'will' && w() === 'be' && T.esForma(tok[1] || '', 'g')) { toma(); x.v = T.base(toma()).b; x.t = 'futc'; }
      else if (a === 'will' && w() === 'have' && tok[1] === 'been' && T.esForma(tok[2] || '', 'g')) { toma(); toma(); x.v = T.base(toma()).b; x.t = 'futpc'; }
      else if (a === 'will' && w() === 'have' && T.esForma(tok[1] || '', 'pp')) { toma(); x.v = T.base(toma()).b; x.t = 'futp'; }
      else if (w() === 'be') { toma(); x.v = 'be'; } else { if (!T.esBase(w())) return null; x.v = toma(); } }
    else if (/^(do|does|did)$/.test(a) && (x.preg || tok[1] === 'not')) { toma(); no(); if (!T.esBase(w())) return null; x.v = toma(); x.t = a === 'did' ? 'past' : 'ps'; }
    else {
      if (x.preg) return null; var B = T.base(a); if (!B) return null; toma(); x.v = B.b; var t3 = T.tercera(x.s);
      if (T.esForma(a, 'p') && !T.esBase(a)) x.t = 'past'; else if (a === B.p && t3 && a !== B.s) x.t = 'past'; else if (T.esBase(a) && !t3 || a === B.s && t3) x.t = 'ps'; else return null;
      if (x.t === 'ps' && a === B.p && /\b(yesterday|ago|last \w+)\b/.test(tok.join(' '))) x.t = 'past';
    }
    resto(); if (/\b(not|n't|is|are|was|were|will)\b/.test(x.r) || x.v === 'lie' || /\b(that|because|if|when|and) .*\b(is|are|was|were|will|[a-z]+ed)\b/.test(x.r)) return null;
    return x;
  }
  function formaSer(s, pas) { return I().ser(PRON.test(s) ? s : I().tercera(s) ? 'he' : 'they', pas); }
  function armar(x) {
    var T = I(), t3 = T.tercera(x.s), be = x.v === 'be', B = be ? null : T.base(x.v), s = x.s, aux = null, resto = '', adv = x.adv ? ' ' + x.adv : '', no = x.neg;
    if (!be && !B) return null;
    var g = be ? 'being' : B.g, pp = be ? 'been' : B.pp, b = be ? 'be' : B.b;
    switch (x.t) {
      case 'ps': if (be) aux = formaSer(s); else if (no || x.preg) { aux = t3 ? 'does' : 'do'; resto = b; } else return s + adv + ' ' + (t3 ? B.s : B.b) + x.r + '.'; break;
      case 'past': if (be) aux = formaSer(s, true); else if (no || x.preg) { aux = 'did'; resto = b; } else return s + adv + ' ' + B.p + x.r + '.'; break;
      case 'pc': aux = formaSer(s); resto = g; break; case 'pastc': aux = formaSer(s, true); resto = g; break;
      case 'pp': aux = t3 ? 'has' : 'have'; resto = pp; break; case 'ppast': aux = 'had'; resto = pp; break;
      case 'ppc': aux = t3 ? 'has' : 'have'; resto = 'been ' + g; break; case 'ppastc': aux = 'had'; resto = 'been ' + g; break;
      case 'futc': aux = 'will'; resto = 'be ' + g; break; case 'futp': aux = 'will'; resto = 'have ' + pp; break; case 'futpc': aux = 'will'; resto = 'have been ' + g; break;
      case 'will': aux = 'will'; resto = b; break; case 'goingto': aux = formaSer(s); resto = 'going to ' + b; break;
      case 'modal': aux = x.m; resto = b; break; default: return null;
    }
    var NOT = { am: 'am not', can: "can't", will: "won't", may: 'may not', might: 'might not' }, neg = NOT[aux] || aux + "n't", r = x.r;
    if (no || x.preg) r = r.replace(/\bsome\b/, 'any'); else r = r.replace(/\bany\b/, 'some');
    if (x.preg) return cap(no ? (aux === 'am' ? 'are' : aux) + "n't" : aux).replace(/^Cann't/, "Can't").replace(/^Willn't/, "Won't") + ' ' + s + adv + (resto ? ' ' + resto : '') + r + '?';
    return s + ' ' + (no ? neg : aux) + adv + (resto ? ' ' + resto : '') + r + '.';
  }
  var TN = { ps: 'presente simple', pc: 'presente continuo', past: 'pasado simple', pastc: 'pasado continuo', pp: 'presente perfecto', ppast: 'pasado perfecto', ppc: 'presente perfecto continuo', ppastc: 'pasado perfecto continuo', will: 'futuro con will', goingto: 'futuro con going to', futc: 'futuro continuo', futp: 'futuro perfecto', futpc: 'futuro perfecto continuo', modal: 'una oración con modal' };
  var TEMA_T = { ps: 'presente-simple', pc: 'presente-continuo', past: 'pasado-regulares', pastc: 'pasado-continuo', pp: 'present-perfect-vs-past', ppast: 'past-perfect', will: 'will-going-to', goingto: 'will-going-to' };
  var F = { ps: 'verbo en su forma base, con -s si es he, she o it', past: 'verbo en pasado: -ed si es regular, o su forma irregular', pc: 'am, is o are + verbo con -ing', pastc: 'was o were + verbo con -ing', pp: 'have o has + participio', ppast: 'had + participio', ppc: 'have o has been + verbo con -ing', ppastc: 'had been + verbo con -ing', will: 'will + verbo en su forma base', goingto: 'am, is o are + going to + verbo en su forma base', futc: 'will be + verbo con -ing', futp: 'will have + participio', futpc: 'will have been + verbo con -ing' };
  function porque(x) {
    var t3 = I().tercera(x.s), be = x.v === 'be', B = be ? null : I().base(x.v);
    if (x.t === 'ps') return be ? (x.preg ? 'Con to be la pregunta se hace poniéndolo antes del sujeto.' : x.neg ? 'Con to be solo se agrega not.' : 'En presente, to be es ' + formaSer(x.s) + ' con ' + x.s + '.') : x.preg || x.neg ? (x.preg ? 'La pregunta empieza con ' : 'Se niega con ') + (t3 ? 'does' : 'do') + (x.neg && !x.preg ? "n't" : '') + ' y el verbo va en su forma base: ' + B.b + '.' : t3 ? 'Con he, she, it o una sola persona, el verbo lleva -s: ' + B.s + '.' : 'Con ' + (/^(I|you|we|they)$/.test(x.s) ? x.s : 'un sujeto en plural') + ' el verbo va sin -s.';
    if (x.t === 'past') return be ? 'En pasado, to be es was con I, he, she, it, y were con you, we, they.' : x.preg || x.neg ? (x.preg ? 'La pregunta empieza con did' : "Se niega con didn't") + ' y el verbo vuelve a su forma base: ' + B.b + '.' : 'El pasado de ' + B.b + ' es ' + B.p + ', igual para todas las personas.';
    if (x.t === 'modal') return 'Un modal es igual para todas las personas y el verbo va en su forma base.' + (x.neg ? ' Se niega solo, sin don\'t.' : x.preg ? ' En la pregunta va antes del sujeto.' : '');
    return 'El ' + TN[x.t] + ' se forma con ' + F[x.t] + '.' + (x.neg ? ' Se niega el auxiliar.' : x.preg ? ' En la pregunta, el auxiliar va antes del sujeto.' : '');
  }
  // Marcas de tiempo que ya no encajan: se cambian y se avisa.
  function marcas(r, t) {
    var nota = '', o = r, pas = /\b(yesterday|last (\w+)|(?:a|an|two|three|\d+) \w+ ago)\b/, fut = /\b(tomorrow|next (\w+)|soon)\b/, hab = /\b(every (?:day|week|month|year|morning|night)|on \w+days)\b/, aho = /\b(right now|now|at the moment)\b/;
    if (/^(past|pastc)$/.test(t)) r = r.replace(/\btomorrow\b/, 'yesterday').replace(/\bnext (\w+)/, 'last $1').replace(/ (right now|now|at the moment|soon)\b/, '');
    else if (/^(will|goingto|futc|futp|futpc)$/.test(t)) r = r.replace(/\byesterday\b/, 'tomorrow').replace(/\blast (\w+)/, 'next $1').replace(/ (?:a|an|two|three|\d+) \w+ ago\b/, '').replace(/ (right now|now)\b/, '');
    else if (t === 'ps') r = r.replace(/\b(yesterday|tomorrow|right now|now|at the moment)\b/, 'every day').replace(/\b(last|next) (\w+)/, 'every $2').replace(/ (?:a|an|two|three|\d+) \w+ ago\b/, '');
    else if (t === 'pc') r = r.replace(/\b(yesterday|tomorrow|every \w+)\b/, 'now').replace(/ (?:last|next) \w+/, ' now').replace(/ (?:a|an|two|three|\d+) \w+ ago\b/, '');
    else if (/^(pp|ppc)$/.test(t)) r = r.replace(/ (yesterday|tomorrow|now|right now|last \w+|next \w+|(?:a|an|two|three|\d+) \w+ ago)\b/, '');
    if (r !== o) nota = /^(pp|ppc)$/.test(t) ? ' Quité la fecha porque este tiempo no se usa con un momento ya terminado.' : ' También ajusté la expresión de tiempo para que tenga sentido.';
    return { r: r, nota: nota };
  }
  function opsDe(n) {
    var o = {}, m;
    if (/\bfuturo perfecto (?:continuo|progresivo)\b/.test(n)) o.t = 'futpc'; else if (/\bpasado perfecto (?:continuo|progresivo)\b/.test(n)) o.t = 'ppastc'; else if (/\bpresente perfecto (?:continuo|progresivo)\b/.test(n)) o.t = 'ppc'; else if (/\bfuturo perfecto\b/.test(n)) o.t = 'futp'; else if (/\bfuturo (?:continuo|progresivo)\b/.test(n)) o.t = 'futc';
    else if (/\bpresente perfecto\b/.test(n)) o.t = 'pp'; else if (/\bpasado perfecto\b/.test(n)) o.t = 'ppast'; else if (/\bpasado continuo\b/.test(n)) o.t = 'pastc'; else if (/\b(presente )?continuo\b/.test(n)) o.t = 'pc'; else if (/\bgoing to\b/.test(n)) o.t = 'goingto'; else if (/\b(futuro|will)\b/.test(n)) o.t = 'will'; else if (/\bpasado\b/.test(n)) o.t = 'past'; else if (/\bpresente\b/.test(n)) o.t = 'ps';
    if (/\b(negativ[oa]|negacion|negala|niega\w*|niego|negar)\b/.test(n)) o.neg = true; if (/\b(afirmativ[oa]|positiv[oa])\b/.test(n)) { o.neg = false; o.preg = false; } if (/\b(preguntas?|interrogativ[oa]|preguntando|preguntar|pregunto|preguntarlo)\b/.test(n)) o.preg = true;
    if ((m = /\b(?:con|para|usando|si es|sujeto|sujeto a|sujeto por) (he|she|it|they|we|you|i|el|ella|ellos|ellas|nosotros|tu|yo)\b/.exec(n))) o.s = { el: 'he', ella: 'she', ellos: 'they', ellas: 'they', nosotros: 'we', tu: 'you', yo: 'I', i: 'I' }[m[1]] || m[1];
    return Object.keys(o).length ? o : null;
  }
  function aplicar(x0, o) {
    if (o.neg === true && /\b(no|never|nothing|nobody|none)\b/.test(x0.r + ' ' + x0.adv)) return null;   // ya es negativa
    var x = JSON.parse(JSON.stringify(x0)), nota = '';
    if (o.t && o.t !== x.t) { if (x.t === 'modal') { if (o.t === 'past' && x.m === 'can') { x.m = 'could'; o = Object.assign({}, o, { t: null }); } else return null; } if (o.t) { x.t = o.t; var mk = marcas(x.r, o.t); x.r = mk.r; nota = mk.nota; } }
    if (o.t && x.v !== 'be' && /^(pc|pastc|ppc|ppastc|futc|futpc)$/.test(o.t) && /^(know|want|need|like|believe|understand|love|hate|belong|cost)$/.test(x.v)) return { estado: x.v };
    if (o.t && x.v === 'be' && /^(pc|pastc|ppc|ppastc|futc|futpc)$/.test(o.t)) return null;
    if (typeof o.neg === 'boolean') x.neg = o.neg; if (typeof o.preg === 'boolean') x.preg = o.preg; else if (o.neg === true && x0.preg) x.preg = false; if (o.preg === true && typeof o.neg !== 'boolean') x.neg = false;
    if (o.s) { var a = POS[x.s.toLowerCase()], b = POS[o.s.toLowerCase()]; if (a && b) x.r = x.r.replace(new RegExp('\\b' + a + '\\b', 'g'), b); x.s = o.s; }
    // never, already, just y ever solo se quedan donde de verdad se usan
    if (/^(never|already|just|ever)$/.test(x.adv)) {
      if (x.adv === 'never' && x.preg || x.adv === 'just' && x.neg) return null; var perf = /^(pp|ppast)$/.test(x.t);
      if (x.adv === 'already' && x.neg) { x.adv = ''; if (!/\byet\b/.test(x.r)) x.r += ' yet'; nota += ' En negativo, already se cambia por yet, al final.'; } else if (x.adv === 'ever' && !x.preg && !x.neg || !perf && x.adv !== 'never') { nota += ' Aquí ya no va ' + x.adv + '.'; x.adv = ''; }
    }
    var f = armar(x); return f ? { x: x, f: cap(f), nota: nota } : null;
  }
  function transformarFrase(f, o) {
    var x = analizar(f); if (!x) return null; var y = aplicar(x, o); if (!y) return null;
    if (y.estado) return { r: { texto: cap(y.estado) + ' es un verbo de estado: normalmente no se usa en forma continua, así que esa oración se deja en presente o pasado simple.', ej: [], tipo: 'transformar' }, est: { frase: f } };
    if (low(y.f) === low(armar(x))) return null;
    return { r: { texto: 'Queda así: «' + y.f + '» ' + porque(y.x) + y.nota, ej: [], tipo: 'transformar', correcta: y.f, tema: TEMA_T[y.x.t] || null }, est: { frase: y.f, verbo: x.v, tiempo: y.x.t, porque: porque(y.x) } };
  }

  // ---------- 4. Componer: ejemplos, preguntas, comparaciones, porqués ----------
  // verbo | complemento | yo presente | ella presente | yo pasado | ella pasado | ellos pasado | gerundio | participio | infinitivo | complemento en español | raíz del futuro si es irregular
  var V = {}; ['work|at a hotel|trabajo|trabaja|trabajé|trabajó|trabajaron|trabajando|trabajado|trabajar|en un hotel', 'live|near the park|vivo|vive|viví|vivió|vivieron|viviendo|vivido|vivir|cerca del parque', 'eat|breakfast at home|desayuno|desayuna|desayuné|desayunó|desayunaron|desayunando|desayunado|desayunar|en casa', 'study|English|estudio|estudia|estudié|estudió|estudiaron|estudiando|estudiado|estudiar|inglés', 'play|the guitar|toco|toca|toqué|tocó|tocaron|tocando|tocado|tocar|la guitarra', 'drink|coffee|tomo|toma|tomé|tomó|tomaron|tomando|tomado|tomar|café', 'read|the news|leo|lee|leí|leyó|leyeron|leyendo|leído|leer|las noticias', 'write|an email|escribo|escribe|escribí|escribió|escribieron|escribiendo|escrito|escribir|un correo',
    'go|to the gym|voy|va|fui|fue|fueron|yendo|ido|ir|al gimnasio', 'buy|fresh bread|compro|compra|compré|compró|compraron|comprando|comprado|comprar|pan fresco', 'cook|dinner|preparo|prepara|preparé|preparó|prepararon|preparando|preparado|preparar|la cena', 'watch|a movie|veo|ve|vi|vio|vieron|viendo|visto|ver|una película', 'speak|English|hablo|habla|hablé|habló|hablaron|hablando|hablado|hablar|inglés', 'run|in the park|corro|corre|corrí|corrió|corrieron|corriendo|corrido|correr|en el parque', 'help|my family|ayudo|ayuda|ayudé|ayudó|ayudaron|ayudando|ayudado|ayudar|a mi familia', 'make|a cake|hago|hace|hice|hizo|hicieron|haciendo|hecho|hacer|un pastel|har',
    'do|the homework|hago|hace|hice|hizo|hicieron|haciendo|hecho|hacer|la tarea|har', 'take|the bus|tomo|toma|tomé|tomó|tomaron|tomando|tomado|tomar|el bus', 'travel|to the beach|viajo|viaja|viajé|viajó|viajaron|viajando|viajado|viajar|a la playa', 'open|the store|abro|abre|abrí|abrió|abrieron|abriendo|abierto|abrir|la tienda', 'close|the window|cierro|cierra|cerré|cerró|cerraron|cerrando|cerrado|cerrar|la ventana', 'call|the doctor|llamo|llama|llamé|llamó|llamaron|llamando|llamado|llamar|al doctor', 'clean|the kitchen|limpio|limpia|limpié|limpió|limpiaron|limpiando|limpiado|limpiar|la cocina', 'learn|new words|aprendo|aprende|aprendí|aprendió|aprendieron|aprendiendo|aprendido|aprender|palabras nuevas',
    'sing|in the choir|canto|canta|canté|cantó|cantaron|cantando|cantado|cantar|en el coro', 'dance|at parties|bailo|baila|bailé|bailó|bailaron|bailando|bailado|bailar|en las fiestas', 'drive|to work|manejo|maneja|manejé|manejó|manejaron|manejando|manejado|manejar|al trabajo', 'sleep|on the sofa|duermo|duerme|dormí|durmió|durmieron|durmiendo|dormido|dormir|en el sofá', 'walk|to school|camino|camina|caminé|caminó|caminaron|caminando|caminado|caminar|a la escuela', 'sell|old books|vendo|vende|vendí|vendió|vendieron|vendiendo|vendido|vender|libros viejos', 'teach|English|enseño|enseña|enseñé|enseñó|enseñaron|enseñando|enseñado|enseñar|inglés', 'swim|in the lake|nado|nada|nadé|nadó|nadaron|nadando|nadado|nadar|en el lago',
    'pay|the bills|pago|paga|pagué|pagó|pagaron|pagando|pagado|pagar|las cuentas', 'wait|for the bus|espero|espera|esperé|esperó|esperaron|esperando|esperado|esperar|el bus', 'visit|my grandmother|visito|visita|visité|visitó|visitaron|visitando|visitado|visitar|a mi abuela', 'listen|to music|escucho|escucha|escuché|escuchó|escucharon|escuchando|escuchado|escuchar|música', 'wash|the car|lavo|lava|lavé|lavó|lavaron|lavando|lavado|lavar|el carro', 'send|a message|envío|envía|envié|envió|enviaron|enviando|enviado|enviar|un mensaje'
  ].forEach(function (l) { var p = l.split('|'); V[p[0]] = { c: p[1], yo: p[2], ella: p[3], yoP: p[4], ellaP: p[5], ellosP: p[6], g: p[7], pp: p[8], inf: p[9], es: p[10], fut: p[11] || p[9].normalize('NFD').replace(/[\u0300-\u036f]/g, '') }; });
  var SU = { I: 0, she: 1, they: 2, you: 3 }, ES = {
    ps: function (v, i) { return [v.yo, 'ella ' + v.ella, 'ellos ' + v.ella + 'n', v.ella + 's'][i]; }, past: function (v, i) { return [v.yoP, 'ella ' + v.ellaP, 'ellos ' + v.ellosP, null][i]; },
    pc: function (v, i) { return ['estoy ', 'ella está ', 'ellos están ', 'estás '][i] + v.g; }, pastc: function (v, i) { return ['estaba ', 'ella estaba ', 'ellos estaban ', 'estabas '][i] + v.g; }, pp: function (v, i) { return ['he ', 'ella ha ', 'ellos han ', 'has '][i] + v.pp; }, ppast: function (v, i) { return ['había ', 'ella había ', 'ellos habían ', 'habías '][i] + v.pp; },
    will: function (v, i) { return [v.fut + 'é', 'ella ' + v.fut + 'á', 'ellos ' + v.fut + 'án', v.fut + 'ás'][i]; }, goingto: function (v, i) { return ['voy a ', 'ella va a ', 'ellos van a ', 'vas a '][i] + v.inf; },
    ppc: function (v, i) { return ['he estado ', 'ella ha estado ', 'ellos han estado ', 'has estado '][i] + v.g; }, ppastc: function (v, i) { return ['había estado ', 'ella había estado ', 'ellos habían estado ', 'habías estado '][i] + v.g; },
    futc: function (v, i) { return ['estaré ', 'ella estará ', 'ellos estarán ', 'estarás '][i] + v.g; }, futp: function (v, i) { return ['habré ', 'ella habrá ', 'ellos habrán ', 'habrás '][i] + v.pp; }, futpc: function (v, i) { return ['habré estado ', 'ella habrá estado ', 'ellos habrán estado ', 'habrás estado '][i] + v.g; }
  };
  function ejemplo(verbo, t, s, forma) {
    var v = V[verbo]; if (!v || !ES[t]) return null; var es = ES[t](v, SU[s]); if (!es) return null;
    var x = { s: s, t: t, v: verbo, r: ' ' + v.c, adv: '', neg: forma === 'neg', preg: forma === 'preg' }, en = armar(x); if (!en) return null;
    if (x.neg) es = /^(ella|ellos) /.test(es) ? es.replace(' ', ' no ') : 'no ' + es; es = es + ' ' + v.es;
    return [cap(en), x.preg ? '¿' + cap(es) + '?' : cap(es) + '.'];
  }
  var giro = 0, LISTA = Object.keys(V);
  function verboPedido(n, est) {
    var m = /\b(?:con|usando|del|de|para) (?:el )?(?:verbo )?(?:la palabra )?(?:to )?([a-z]+)$/.exec(n); if (m && !/^(ese|esa|eso|esto|este|verbo|palabra|ella|el|she|he|they)$/.test(m[1])) return I().base(m[1]) ? I().base(m[1]).b : null;
    if (/\b(ese|este|el mismo) verbo\b|\bcon (eso|ese|esa)\b/.test(n) && est && est.verbo) return est.verbo; return null;
  }
  function ejemplos(n, est) {
    var pide = /\b(dame|quiero|ponme|escribeme|necesito|hazme|muestrame|puedes dar\w*|me das)\b.*\b(ejemplos?|frases?|oraciones|oracion)\b|^(?:\w+ )?ejemplos? (?:de|con|en)\b/.test(n), preg = /\b(hazme|dame|escribe\w*|crea\w*|arma\w*|formula\w*|ponme)\b.*\bpreguntas?\b/.test(n); if (!pide && !preg) return null;
    if (/\b(curso|practica\w*|examen|evaluacion|gratis)\b/.test(n)) return null;
    var num = { dos: 2, tres: 3, cuatro: 4, cinco: 5, varios: 3, unos: 3, algunos: 3 }, mc = /\b(dos|tres|cuatro|cinco|varios|unos|algunos|[2-5])\b/.exec(n), k = mc ? num[mc[1]] || +mc[1] : /ejemplos|frases|oraciones|preguntas/.test(n) ? 3 : 1;
    var sinT = n.replace(/\b(preguntas?|en negativo)\b/g, ''), o = opsDe(sinT) || {}, vb = verboPedido(n, est), forma = preg ? 'preg' : /\bnegativ/.test(n) ? 'neg' : '';
    if (!vb && !o.t && !(preg && !/\b(con|de|sobre)\b/.test(n))) return null; if (vb && !V[vb]) { return sitio(vb, k, preg); }
    var out = [], us = (est && est.usados) || [], suj = ['I', 'she', 'they'], ts = o.t ? [o.t] : ['ps', 'past', 'goingto', 'pp', 'pc'];
    if (o.t && !ES[o.t]) return null;
    for (var i = 0; i < 40 && out.length < k; i++) {
      var ver = vb || LISTA[(giro + i * 7) % LISTA.length], e = ejemplo(ver, ts[i % ts.length], preg ? (ts[i % ts.length] === 'past' ? 'she' : i % 2 ? 'she' : 'you') : suj[(i + (o.t ? 0 : Math.floor(i / 3))) % 3], forma);
      if (e && us.indexOf(e[0]) < 0 && !out.some(function (x) { return x[0] === e[0]; })) out.push(e);
    }
    giro += 3; if (!out.length) return null;
    var tit = preg ? (k > 1 ? 'Aquí tienes unas preguntas' : 'Aquí tienes una pregunta') : (k > 1 ? 'Aquí tienes ' + (k === out.length ? k + ' ejemplos' : 'unos ejemplos') : 'Aquí tienes un ejemplo');
    return { r: { texto: tit + (vb ? ' con «' + vb + '»' : '') + (o.t ? ' en ' + TN[o.t] : '') + ':', ej: out, tipo: 'ejemplos', tema: o.t ? TEMA_T[o.t] : null }, est: { verbo: vb || null, frase: out[0][0], tiempo: o.t || null, usados: us.concat(out.map(function (x) { return x[0]; })), pide: n } };
  }
  function sitio(vb, k, preg) {   // verbo fuera de la tabla: ejemplos reales de las clases del sitio
    if (preg || !S().ejemploDe) return null; var us = [], out = []; for (var i = 0; i < k; i++) { var e = S().ejemploDe(vb, root.RISO_CONOCIMIENTO, us); if (!e || us.indexOf(e[0]) >= 0) break; us.push(e[0]); out.push(e); }
    return out.length ? { r: { texto: 'Aquí tienes ' + (out.length > 1 ? 'ejemplos' : 'un ejemplo') + ' con «' + vb + '»:', ej: out, tipo: 'ejemplos' }, est: { verbo: vb, frase: out[0][0], usados: us, pide: 'ejemplo con ' + vb } } : null;
  }
  var USO = { ps: 'algo habitual, permanente o que siempre es cierto', pc: 'algo que pasa ahora mismo o que es temporal', past: 'algo que terminó en un momento del pasado, aunque no se diga cuándo', pastc: 'algo que estaba en curso en un momento del pasado', pp: 'algo pasado que se conecta con el presente: importa el resultado o la experiencia, no la fecha', ppast: 'algo que pasó antes de otro momento del pasado', ppc: 'algo que empezó antes y sigue hasta ahora, con énfasis en la duración', ppastc: 'algo que venía pasando hasta otro momento del pasado', will: 'una decisión del momento, una promesa o una predicción', goingto: 'un plan ya decidido o algo que se ve venir' };
  function parDe(q) {
    var c = [], re = /["«“]([^"»”]{2,90})["»”]/g, m; while ((m = re.exec(q))) c.push(m[1].trim()); if (c.length === 2) return c;
    m = /(?:diferencia entre|compara|comparar|comparame|es mejor|se dice|por que se dice|cual es correct[oa]|cual esta bien)\s*:?\s*((?:i|you|he|she|it|we|they|my|the)\b.+?) (?:y no|y|o|vs|and) ((?:i|you|he|she|it|we|they|my|the)\b.+)$/i.exec(q); return m ? [m[1].trim(), m[2].replace(/[?¿!]+$/, '').trim()] : null;
  }
  function comparar(q, n) {
    if (!/\b(compara\w*|diferencia|cual|mejor|se dice|o|vs|por que)\b/.test(n)) return null;
    var p = parDe(q); if (!p) return null; var A = p[0], B = p[1], cA = I().corregirFrase(A), cB = I().corregirFrase(B), k = function (s) { return low(s); };
    if (cA && !cB && k(cA.correcta) === k(B)) return { r: { texto: 'La correcta es «' + cap(B) + '». ' + cA.razones.slice(0, 2).join(' '), ej: [], tipo: 'comparar', correcta: B, porque: cA.razones.join(' '), tema: cA.tema }, est: { frase: B, porque: cA.razones.join(' ') } };
    if (cB && !cA && k(cB.correcta) === k(A)) return { r: { texto: 'La correcta es «' + cap(A) + '». ' + cB.razones.slice(0, 2).join(' '), ej: [], tipo: 'comparar', correcta: A, porque: cB.razones.join(' '), tema: cB.tema }, est: { frase: A, porque: cB.razones.join(' ') } };
    if (cA || cB) return null; var x = analizar(A), y = analizar(B); if (!x || !y || x.t === y.t || !USO[x.t] || !USO[y.t] || x.v !== y.v) return null;
    return { r: { texto: 'Las dos son correctas, pero dicen cosas distintas. «' + cap(A) + '» está en ' + TN[x.t] + ': ' + USO[x.t] + '. «' + cap(B) + '» está en ' + TN[y.t] + ': ' + USO[y.t] + '.', ej: [], tipo: 'comparar', tema: TEMA_T[y.t] || null }, est: { frase: A, tiempo: x.t } };
  }
  // «por que she works», «por que dice he goes y no he go», «por que dogs lleva s»
  function porQue(q, n) {
    var m = /^(?:y )?(?:por que|porque|why)\b(?: (?:se dice|dice\w*|digo|decimos|es|va|se escribe|lleva\w*|ponen|usan|se usa|esta bien|la frase))? (.+)$/.exec(n); if (!m) return null; var s = m[1].replace(/ en ingles$/, ''), T = I(), w;
    var par = /^(.+?) (?:y no|en vez de|en lugar de|no|and not) (.+)$/.exec(s), a = (par ? par[1] : s).replace(/^(?:la palabra|el verbo) /, ''), b = par ? par[2].replace(/^(?:se dice|es) /, '') : '';
    if (/\bdid\b/.test(s) && (/\bdid\b.*\b(y )?(?!do\b)([a-z]+)$/.test(s))) { w = s.split(' ').filter(function (x) { return T.esForma(x, 'p') && !T.esBase(x) && x !== 'did'; })[0]; var bs = w ? T.base(w).b : null; if (bs || par) return { r: { texto: 'Porque did ya marca el pasado, y en inglés solo una palabra lo marca. Por eso el verbo que sigue vuelve a su forma base' + (bs ? ': did + ' + bs + ', no «did ' + w + '». ' + cap(w) + ' se usa solo, en afirmaciones: I ' + w + '.' : '.'), ej: [], tipo: 'concepto', tema: 'pasado-regulares' }, est: { concepto: 'did', verbo: bs } }; }
    if ((w = /^(he|she|it|my \w+|the \w+) ([a-z]+s)$/.exec(a)) && T.esForma(w[2], 's') || (w = /^(she|he|it) (has)$/.exec(a))) { var B = T.base(w[2]); return { r: { texto: 'Porque el sujeto es ' + w[1] + '. En presente simple, con he, she, it o una sola persona o cosa, el verbo lleva -s: ' + (w[2] === 'has' ? 'have cambia a has' : w[1] + ' ' + w[2]) + '. Con I, you, we y they va sin -s: I ' + B.b + ', they ' + B.b + '.', ej: [], tipo: 'concepto', tema: w[2] === 'has' ? 'verbo-have' : 'presente-simple' }, est: { concepto: w[2] === 'has' ? 'have-has' : 's-tercera', verbo: B.b, frase: w[1] + ' ' + w[2] } }; }
    if ((w = /^([a-z]+s) (?:lleva|tiene|termina en|con|va con) (?:la |una )?s$/.exec(s))) { if (T.esForma(w[1], 's')) { var B2 = T.base(w[1]); return { r: { texto: 'Como verbo, ' + w[1] + ' lleva -s porque va con he, she o it en presente simple: she ' + w[1] + '. Con I, you, we y they es ' + B2.b + '.' + (/^(work|play|run|walk|dance|call|drink|cook|help|visit|travel)$/.test(B2.b) ? ' Como sustantivo, la -s indica plural.' : ''), ej: [], tipo: 'concepto', tema: 'presente-simple' }, est: { concepto: 's-tercera', verbo: B2.b } }; } return { r: { texto: cap(w[1]) + ' lleva -s porque es plural: habla de más de uno. ' + cap(w[1].replace(/ies$/, 'y').replace(/s$/, '')) + ' es uno solo.', ej: [], tipo: 'concepto', tema: null }, est: { concepto: 's-plural' } }; }
    if ((w = /^(an?) ([a-z]+)/.exec(a)) && S().aAn) { var x = S().aAn('a o an ' + w[2]); if (x) return { r: { texto: 'Porque se elige por el sonido de la palabra que sigue. ' + x.texto, ej: x.ej || [], tipo: 'concepto', tema: 'a-an' }, est: { concepto: 'a-an' } }; }
    if (par) { var c = comparar('por que se dice "' + a + '" y no "' + b + '"', 'por que se dice'); if (c) return c; }
    if (/\bstop (?:\w+ing|to \w+)\b/.test(s)) return deConcepto(concepto('stop'));
    return null;
  }

  // «¿está bien "They were playing soccer"?»: solo se confirma si la oración completa encaja en un patrón comprobado: el grupo
  // verbal se rearma igual, las palabras existen y el complemento es simple. Si algo no se puede comprobar: null, nunca un «está bien».
  var DET = '(?:a|an|the|my|your|his|her|our|their|this|that|these|those|some|any|every|two|three|four|five|many|much)', PREP = '(?:to|in|on|at|with|for|from|about|near|by|of|like|after|before|since)';
  function complementoBien(r) {
    r = r.toLowerCase().trim(); if (!r) return true; var t = r.split(' '); if (t.length > 8 || !t.every(function (w) { return /^\d+$/.test(w) || I().conocida(w.replace(/'s$/, '')); })) return false;
    var re = new RegExp('^(?:(?:very|so|too|really|not) )?(?:(?:' + PREP + ' )?(?:' + DET + ' )?(?:[a-z]+ )?[a-z\'0-9]+)(?: ' + PREP + ' (?:' + DET + ' )?(?:[a-z]+ )?[a-z\'0-9]+){0,2}(?: (?:yesterday|today|tomorrow|tonight|now|every (?:day|week|year|morning|night)|last (?:night|week|month|year)|next (?:week|month|year)))?$'); if (!re.test(r)) return false;
    if (/\b(a|an|this|that|every|much) (?:[a-z]+ )?[a-z]{2,}[^s'\W]s\b/.test(r) && !/\b(bus|glass|class|news|address|dress|business|boss)\b/.test(r)) return false;
    if (/\b(two|three|four|five|many|these|those) (?:[a-z]+ )?[a-z]+\b/.test(r) && !/\b(two|three|four|five|many|these|those) (?:[a-z]+ )?(?:[a-z]+s|people|children|men|women)\b/.test(r)) return false;
    return !t.some(function (w, i) { return i && I().esBase(w) && I().esBase(t[i - 1]) || (/^(is|are|am|was|were|be|do|does|did|has|have|had|not|no)$/.test(w)); });
  }
  function confirmar(q) {
    var f = I().fraseDe(q); if (!f || !/^[A-Za-z' ,.!?]+$/.test(f) || / (o|or) /.test(f)) return null; if (/\b(loving|wanting|knowing|liking|needing|believing|understanding|hating|preferring|belonging|owning)\b/i.test(f)) return null; /* verbos de estado: lo explica su regla */ var si = null, m = /^if (.+?),? (I|you|he|she|it|we|they|my \w+) (.+)$/i.exec(f), sufijo = '';
    if (I().corregirFrase(f)) return null; var lb = S().errorLibro && S().errorLibro('esta bien "' + f + '"'); if (lb && lb.correcta && low(lb.correcta) !== low(f)) return null;
    if (m) { var a = analizar(m[1]), b = analizar(m[2] + ' ' + m[3]); if (!a || !b || a.preg || b.preg || !complementoBien(a.r) || !complementoBien(b.r)) return null; if (a.t === 'ps' && (b.t === 'will' || b.t === 'modal' && /^(can|should|may|might)$/.test(b.m))) sufijo = 'Es un primer condicional: if + presente, y la otra parte con ' + (b.m || 'will') + '.'; else if (a.t === 'past' && b.t === 'modal' && /^(would|could)$/.test(b.m)) sufijo = 'Es un segundo condicional: if + pasado, y la otra parte con ' + b.m + '.'; else if (a.t === 'ps' && b.t === 'ps') sufijo = 'Es un condicional cero: presente en las dos partes.'; else return null; return { r: { texto: 'Sí, está bien dicha. ' + sufijo, ej: [], tipo: 'confirmar', tema: 'condicionales' }, est: { frase: null } }; }
    var th = /^there (is|are|was|were) (.+?)[.!]*$/i.exec(f); if (th) { var pl = /^(two|three|four|five|many|some|a lot of|\d+) (?:[a-z]+ )?([a-z]+s|people|children|men|women)\b/i.test(th[2]), sg1 = /^an? (?!lot\b)(?:[a-z]+ )?[a-z]*[^s\W]\b/i.test(th[2]); if ((/^(are|were)$/i.test(th[1]) ? pl : sg1) && complementoBien(' ' + th[2])) return { r: { texto: 'Sí, está bien dicha. ' + (pl ? 'There are va con varias cosas.' : 'There is va con una sola cosa.'), ej: [], tipo: 'confirmar', tema: 'there-is-are' }, est: { frase: f } }; return null; }
    si = analizar(f); if (!si || !complementoBien(si.r) || !(PRON.test(si.s) || /^[A-Z]/.test(si.s) || I().conocida(si.s.split(' ').pop().toLowerCase()))) return null;
    if (!PRON.test(si.s) && (/ and /.test(si.s) || /^[A-Z][a-z]+s$/.test(si.s) || (I().tercera(si.s) === /s$/.test(si.s) && /s$/.test(si.s)))) return null;
    if (/^(want|need|like|love|hope|decide|plan|enjoy|finish)$/.test(si.v) && /^ [a-z]+/.test(si.r) && I().esBase(si.r.trim().split(' ')[0])) return null; if (/\b(lots|lot) of [a-z]+[^s\W](?= |$)/.test(si.r) && !/\b(money|time|water|work|food|people|children|information|homework|music|coffee|fun|help|noise|traffic|practice|patience|sugar|milk|rice)\b/.test(si.r)) return null;
    var de = low(expandir(armar(si) || '')), or = low(expandir(f)); if (de !== or) return null; if (/^(pp|ppc)$/.test(si.t) && /\b(yesterday|ago|last \w+)\b/.test(si.r) || /^(past|pastc)$/.test(si.t) && /\b(tomorrow|next \w+|now)\b/.test(si.r) || /^(ps|pc|will|goingto)$/.test(si.t) && /\b(yesterday|ago|last \w+|since)\b/.test(si.r)) return null;
    if (si.v === 'be' && /^ (?:very |so |too )?(\w+)$/.test(si.r) && I().esBase(RegExp.$1) && !I().esForma(RegExp.$1, 'pp') && !/^(open|clean|dry|free|clear|cool|warm|well|back|late|like)$/.test(RegExp.$1)) return null;
    return { r: { texto: 'Sí, está bien dicha. Está en ' + TN[si.t].replace('una oración con modal', 'su forma correcta: ' + si.m + ' + verbo en su forma base') + (USO[si.t] && si.v !== 'be' ? ': expresa ' + USO[si.t] : '') + '.', ej: [], tipo: 'confirmar', tema: TEMA_T[si.t] || null }, est: { frase: f, verbo: si.v, tiempo: si.t } };
  }

  // ---------- 5. Conceptos ----------
  // Un concepto puede tener su texto propio (aprobado) o tomarlo de las clases publicadas (sitio: títulos exactos de tutor/clases.js).
  // Así una explicación vive en un solo lugar: si cambia la clase, cambia la respuesta.
  function delSitio(l) {
    var K0 = root.RISO_CLASES || {}, T0 = [], ref = null;
    (l || []).forEach(function (t) { var e = (K0.faq || []).concat(K0.sec || []).filter(function (x) { return x[0] === t[0] && x[2].indexOf(t[1]) === 0; })[0]; if (e) { T0.push((t[2] || '') + e[1].replace(/ +([,.;:])/g, '$1').replace(/:$/, '.').replace(/(^|[\s(:])'((?:[^']|'(?=[a-z]))+)'(?=[\s,.;)?]|$)/g, '$1«$2»')); ref = ref || e[2]; } });
    return T0.length ? { t: T0.join(' '), ref: ref } : null;
  }
  function listo(c) {
    if (!c || !c.sitio || c.hecho) return c; c.hecho = true;
    ['x', 'neg', 'preg', 'pas', 'ambos'].forEach(function (k) { var e = delSitio(c.sitio[k]); if (e) { c[k] = e.t; if (k === 'x') c.ref = e.ref; } }); return c;
  }
  function concepto(id) { return listo((root.RISO_CONCEPTOS || []).filter(function (c) { return c.id === id; })[0] || null); }
  // El ejemplo que más se parece a lo que preguntó («the life is beautiful» → Life is beautiful).
  function ejCerca(c, n) { var t = String(n || '').split(' ').filter(function (w) { return w.length > 3; }), m = 0, k = 0; c.ej.forEach(function (e, i) { var x = low(e[0]).split(' '), h = t.filter(function (w) { return x.indexOf(w) >= 0; }).length; if (h > m) { m = h; k = i; } }); return k; }
  function deConcepto(c, facil, n) { if (!c || !c.x) return null; var e = c.ej[ejCerca(c, n)]; if (facil && !c.f) return { r: { texto: 'Mejor lo vemos con ejemplos. Fíjate en qué se repite:', ej: c.ej.slice(0, 3), tipo: 'concepto', tema: c.t, nombre: c.n }, est: { concepto: c.id, ej: 3, facil: true, frase: c.ej[0][0] } }; return { r: { texto: facil ? c.f : c.x, ej: [e], tipo: 'concepto', tema: c.t, nombre: c.n, ref: c.ref || null, titulo: c.ref ? c.n : null }, est: { concepto: c.id, ej: 1, facil: !!facil, frase: e[0] } }; }
  function buscarConceptos(n) { return (root.RISO_CONCEPTOS || []).filter(function (c) { return c.s.some(function (r) { return r.test(n); }) && !(c.no && c.no.test(n)); }).map(listo).filter(function (c) { return !!c.x; }); }
  // Cuando dos lecturas son razonables se pregunta, en vez de adivinar.
  // «¿cuándo le pongo s?»: casi siempre es la del verbo. Se responde directo y se nombran las otras dos (pedido de Leo, 22 dic).
  var LA_S = [/^(?:no se |explicame |no entiendo )?(?:cuando|donde|como)? ?(?:va|lleva|se pone|pongo|se usa|uso|agrego)? ?(?:la |una )s(?: final)?$|^cuando (?:va|van|lleva|llevan|pongo|agrego|termina|es|escribo) (?:con |en )?(?:la |una )?s$/, /\b(?:no (?:se|entiendo)|explicame|que es|como es|duda)\b.*\b(?:lo|eso|el tema|la regla) de la s$|^(?:lo|eso) de la s$/];
  var DUDAS = [
    // «agregar a al verbo»: en inglés ningún verbo lleva -a. Casi siempre es la -s o la palabra to.
    [/\b(?:agreg\w*|pon\w*|lleva\w*|anad\w*|va|poner|se usa)\b (?:la |una |letra )*a (?:al?|en) (?:el |los |un )?verbos?\b|^(?:la )?a al verbo$|\bla a (?:al|del|en el) verbo\b/, 'En inglés un verbo no lleva una -a al final. ¿Cuál de estas buscas?', [['La -s: she works', 'cuando lleva s el verbo'], ['To antes del verbo: I want to go', 'cuando uso to o ing despues de un verbo'], ['A o an antes de una cosa: a car', 'cuando uso a y an']]]];
  // Un concepto solo se elige si pide una explicación, no una palabra, una corrección, un curso o algo de la cuenta.
  var NO_CONCEPTO = /\b(curso|cursos|leccion|lecciones|membresia|precio|cuesta la|examen|evaluacion|practicar|ejercicios|corrig\w*|traduc\w*|que significa|como se pronuncia|pasado de|participio de|plural de|comparativo de|superlativo de|conjuga\w*|sonido|pronuncia\w*)\b/;
  function conceptos(n) {
    if (/^(?:y |pero )?por que (?:mi (?:respuesta|frase|oracion|opcion)|la mia|esto|eso) (?:esta|es|sale|quedo) (?:mal|incorrect[oa]|error)\b/.test(n)) return { r: { texto: 'Para decirte la razón exacta necesito verla. Escríbeme la oración completa que pusiste, así: corrige: She have a car. Dos frases pueden significar casi lo mismo y aun así una estar mal formada.', ej: [], tipo: 'aclarar', opciones: [] }, est: {} };
    if (LA_S.some(function (r) { return r.test(n); }) && concepto('s-tercera')) { var ls = deConcepto(concepto('s-tercera'), false, n); ls.r.nota = 'Si preguntas por otra -s: la del plural es two dogs y la de posesión, Ana\'s car.'; ls.r.texto += ' ' + ls.r.nota; return ls; }
    for (var i = 0; i < DUDAS.length; i++) if (DUDAS[i][0].test(n)) return { r: { texto: DUDAS[i][1], ej: [], tipo: 'aclarar', opciones: DUDAS[i][2].map(function (o) { return { label: o[0], enviar: o[1] }; }) }, est: {} };
    // «por que no lleva s despues de doesn't»: does ya la lleva
    if (/\bs\b/.test(n) && /\b(does|doesn't|doesnt)\b/.test(n) && /\b(por que|cuando|no lleva|sin|pierde|desaparece|quita\w*)\b/.test(n)) { var cs = concepto('s-tercera'), sin = /n'?t\b/.test(n); if (cs && cs.preg) return { r: { texto: cs.preg + (sin ? " Con doesn't pasa lo mismo: She doesn't work, no «She doesn't works»." : ''), ej: [], tipo: 'concepto', tema: cs.t }, est: { concepto: cs.id, ej: 0, frase: cs.ej[0][0] } }; }
    if (NO_CONCEPTO.test(n) && !/ 's$|\b(la s|wanna|gonna|gotta|used to|had better)\b/.test(n)) return null;
    if (/^como (?:se dice|digo|puedo decir)\b/.test(n) && !/\b(antes|lo que (?:estoy|voy)|algo es de|es de (?:mi|un|una)|que algo|hubiera|tan \w+ como|yo tampoco|yo tambien|a mi tampoco|a mi tambien|hay|alguien es)\b/.test(n)) return null;
    if (/\bi have done\b/.test(n) && /\bi did\b/.test(n)) return null;   // la diferencia está en usos.js
    var c = buscarConceptos(n); return c.length ? deConcepto(c[0], false, n) : null;
  }

  // «cómo se dice me gusta el café / me gustan los perros / no me gusta bailar»: con palabras exactas del diccionario del sitio.
  function gusta(n) {
    var m = /^(?:como (?:se dice|digo)|traduce) (no )?(?:a \w+ )?(no )?(me|te|le|nos|les) gustan? (mucho )?(?:(el|la|los|las) )?([a-z]+)$/.exec(n); if (!m) return null; var no = m[1] || m[2], w = m[6], en = null;
    var D = {}; (root.RISO_DICCIONARIO || []).forEach(function (e) { var k = low(e[0]); if (!D[k]) D[k] = e[1]; }); en = D[w]; var pl = /^(los|las)$/.test(m[5] || ''); if (!en && pl) en = D[w.replace(/es$/, '')] || D[w.replace(/s$/, '')];
    if (!en) return null; en = String(en).split(/[\/,;(]/)[0].trim().toLowerCase().replace(/^to /, ''); if (!/^[a-z]+$/.test(en)) return null; var B = I().base(en);
    if (/(ar|er|ir)$/.test(w) && !m[5]) { if (!B) return null; en = B.g; } else if (!m[5]) return null; else if (pl && !/s$/.test(en)) { var irr = { child: 'children', person: 'people', man: 'men', woman: 'women', fish: 'fish', sheep: 'sheep' }[en]; en = irr || (/[^aeiou]y$/.test(en) ? en.slice(0, -1) + 'ies' : /(s|sh|ch|x)$/.test(en) ? en + 'es' : en + 's'); }
    var s = { me: 'I', te: 'You', le: 'She', nos: 'We', les: 'They' }[m[3]], v = no ? (s === 'She' ? "doesn't like" : "don't like") : s === 'She' ? 'likes' : 'like', f = s + ' ' + v + ' ' + en + (m[4] ? ' very much' : '') + '.';
    return { r: { texto: 'Se dice «' + f + '» En inglés, quien siente el gusto es el sujeto.' + (s === 'She' ? ' Si es un hombre, cambia she por he.' : '') + (m[5] ? ' Cuando hablas de algo en general no se usa the.' : ''), ej: [], tipo: 'traduccion', tema: null }, est: { frase: f, verbo: 'like' } };
  }

  // Usos y diferencias de palabras (tutor/usos.js). La palabra completa debe coincidir: «as soon as» nunca es «as... as».
  var PIDE_USO = /^(?:cuando|como|para que|donde) (?:se )?(?:usa|uso|usar|usamos|utiliza|utilizo|sirve|es|va|pongo)(?: el| la| los| las)? (?:palabra |expresion |frase |preposicion |conector )?(.+?)(?: para .+| en ingles| en una frase)?$|^(?:que (?:significa|quiere decir)|explicame|no entiendo|como funciona)(?: el| la| los| las)? (.+?)(?: y (?:para que|como|cuando) (?:se usa|sirve|uso)(?: en ingles)?| en ingles)?$|^usos? de (?:la |el )?(.+)$/;
  function usoDe(n) {
    var U = root.RISO_USOS; if (!U) return null; var out = function (t, en, es, tema) { return { r: { texto: t, ej: [[en, es]], tipo: 'uso', tema: tema || null }, est: { frase: en } }; }, i, x;
    var d = /\b(?:diferencia entre|en vez de)?\s*(.+?) (?:y|o|vs|and) (?:(?:cuando|diferencia entre)(?: usar| uso| digo| va| pongo)? )?(.+?)$/.exec(n.replace(/^(?:no (?:se|entiendo)|dime|explicame) /, '').replace(/^.*?\bdiferencia entre /, '').replace(/^(?:cuando|como) (?:se )?(?:uso|usar|usa|digo|dice|va|pongo) /, '').replace(/ cual es la diferencia$| cuando (?:uso|usar) cada un[oa]$| en ingles$/, ''));
    if (d) for (i = 0; i < U.DIF.length; i++) { x = U.DIF[i]; var a = low(x[0]), b = low(x[1]), p = d[1].trim(), q = d[2].trim(); if ((a === p && b === q) || (a === q && b === p)) return out(x[2], x[3], x[4]); }
    var solo = /^(either|neither|both)$/.exec(n); if (solo) n = 'cuando uso ' + n;
    var m = PIDE_USO.exec(n), w = m && (m[1] || m[2] || m[3] || '').replace(/\?/g, '').trim(); if (w) { w = w.replace(/^to be /, 'be ').replace(/ (?:y|and) (?:para que|como|cuando).*$/, ''); for (i = 0; i < U.USO.length; i++) if (low(U.USO[i][0]) === w && !(/^(?:que significa|que quiere)/.test(n) && /^(to|of|by|on|at|in|up|off)$/.test(w))) return out(U.USO[i][1], U.USO[i][2], U.USO[i][3]); }
    if (/\b(curso|practicar|ejercicios|como se dice|corrig\w*|articulos? sobre)\b/.test(n)) return null;
    var L = U.TEMA.concat(U.LISTA); for (i = 0; i < L.length; i++) if (L[i][0].test(n)) return out(L[i][1], L[i][2], L[i][3], L[i][4]);
    return null;
  }

  // ---------- 5b. Conjugar y listar: se calcula, no se guarda ----------
  // «el verbo fix con she», «como pregunto en pasado», «como se niega to be». Las tablas («conjuga write en pasado continuo») las hace
  // riso-tiempos.js con los 12 tiempos: aquí no se repiten.
  function conjugar(n) {
    if (/\b(como se dice|traduc\w*|que significa|corrig\w*|cursos?|ejemplos?|frases?|oraciones|diferencia|por que|cuando|examen|practicar|0cita|pronuncia\w*)\b|\b(did|do|does) (i|you|he|she|it|we|they)\b|\b(?:con|de) (?:did|do|does|will|can)$/.test(n) || n.split(' ').length > 11) return null;
    var o = opsDe(n) || {}, T = I(), m, v = null, re = /\b(?:conjuga\w*|verbo|formas?|negar|niega|niego|pregunta|pregunto|del?|con|es|seria|queda|escribe|va|para) (?:el verbo |con )?(?:to )?([a-z]+)\b/g;
    if (/\b(?:verbo )?to be\b|\bverbo be\b/.test(n)) v = 'be';
    while (!v && (m = re.exec(n))) { re.lastIndex = m.index + 1; if (!/^(will|going|can|he|she|it|they|we|you|i|he|come|use|son|van|lose|ten|mine|sale|once|red|do|does|did|have|has)$/.test(m[1]) || (/^(do|have|come|lose|use)$/.test(m[1]) && /\bverbo\b|conjuga/.test(n))) { var B0 = T.base(m[1]); if (B0 && T.esBase(m[1])) v = B0.b; } }
    var forma = o.preg ? 'preg' : o.neg ? 'neg' : '', con = function (t, s, f) { var x = armar({ s: s, t: t, v: v, r: '', adv: '', neg: f === 'neg', preg: f === 'preg' }); return x ? cap(x) : null; };
    if (v && o.t && v !== 'be' && /^(pc|pastc|ppc|ppastc|futc|futpc)$/.test(o.t) && /^(know|want|need|like|believe|understand|love|hate|belong|cost)$/.test(v)) return { r: { texto: cap(v) + ' es un verbo de estado: normalmente no se usa en forma continua.', ej: [], tipo: 'conjugar' }, est: { verbo: v } };
    if (v === 'be' && /^(pc|pastc|ppc|ppastc|futc|futpc)$/.test(o.t || '')) return null;
    if (v && o.s) { var t1 = o.t || 'ps', f1 = con(t1, o.s, forma); if (!f1) return null; var x1 = { s: o.s, t: t1, v: v, neg: forma === 'neg', preg: forma === 'preg' }; return { r: { texto: 'Queda así: «' + f1 + '» ' + porque(x1), ej: [], tipo: 'conjugar', tema: TEMA_T[t1] || null }, est: { frase: f1, verbo: v, tiempo: t1, porque: porque(x1) } }; }
    if (v && v !== 'be') return null;
    if (v && (forma || (o.t && o.t !== 'ps'))) {
      var t2 = o.t || 'ps', g = {}, orden = []; ['I', 'you', 'we', 'they', 'he', 'she', 'it'].forEach(function (s) { var f = con(t2, s, forma), k = f && f.replace(new RegExp('\\b' + s + '\\b', 'i'), '_'); if (!k) return; if (!g[k]) { g[k] = { s: [], f: f }; orden.push(k); } g[k].s.push(s); });
      if (!orden.length) return null; var lin = orden.map(function (k) { return g[k].s.length === 1 ? g[k].f.replace(/[.?]$/, '') : 'con ' + g[k].s.join(', ') + ': ' + g[k].f.replace(/[.?]$/, ''); }).join('; ');
      var cierra = forma ? '' : ' En negativo: ' + con(t2, 'she', 'neg') + ' En pregunta: ' + con(t2, 'she', 'preg');
      return { r: { texto: '«' + cap(v) + '» en ' + TN[t2] + (forma === 'neg' ? ', en negativo' : forma === 'preg' ? ', en pregunta' : '') + (v === 'be' ? '' : ' (' + F[t2] + ')').replace(/^ \(.*\)$/, forma && /^(ps|past)$/.test(t2) ? '' : ' (' + F[t2] + ')') + ': ' + lin + '.' + cierra, ej: [], tipo: 'conjugar', tema: TEMA_T[t2] || null }, est: { frase: con(t2, 'she', forma), verbo: v, tiempo: t2, porque: porque({ s: 'she', t: t2, v: v, neg: forma === 'neg', preg: forma === 'preg' }) } };
    }
    if (!v && o.t && forma && /\b(como|forma\w*|hago|hacer|niega|niego|negar|pregunto|preguntar)\b/.test(n) && !/\bto be\b/.test(n)) {
      var x3 = { s: 'she', t: o.t, v: 'work', neg: forma === 'neg', preg: forma === 'preg' }, e3 = ejemplo('work', o.t, 'she', forma), e4 = ejemplo('live', o.t, 'they', forma);
      return { r: { texto: (forma === 'preg' ? 'Para preguntar en ' : 'Para negar en ') + TN[o.t] + ': ' + (/^(ps|past)$/.test(o.t) ? (o.t === 'past' ? (forma === 'preg' ? 'did + sujeto + verbo en su forma base.' : "didn't + verbo en su forma base.") : forma === 'preg' ? 'do o does (con he, she, it) + sujeto + verbo en su forma base.' : "don't o doesn't (con he, she, it) + verbo en su forma base.") : 'la estructura es ' + F[o.t] + (forma === 'preg' ? ', y el auxiliar pasa antes del sujeto.' : ', y se agrega not al auxiliar.')), ej: [e3, e4].filter(Boolean), tipo: 'conjugar', tema: TEMA_T[o.t] || null }, est: { frase: e3 && e3[0], verbo: 'work', tiempo: o.t, porque: porque(x3) } };
    }
    return null;
  }
  // Días, meses, colores y estaciones: salen del diccionario del sitio.
  var LISTAS = [[/\bdias de la semana\b|\bdays of the week\b/, 'Los días de la semana', 'lunes martes miercoles jueves viernes sabado domingo', ' En inglés se escriben con mayúscula.', 'articulo-dias-meses-fechas-ingles.html'],
    [/\bmeses\b|\bmonths of the year\b/, 'Los meses', 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre', ' En inglés se escriben con mayúscula.', 'articulo-dias-meses-fechas-ingles.html'],
    [/\bcolores\b|\bcolou?rs in english\b/, 'Los colores más comunes', 'rojo azul amarillo verde negro blanco naranja morado rosado marron gris', '', null],
    [/\bpartes del cuerpo\b/, 'Las partes del cuerpo más comunes', 'cabeza ojo nariz boca oreja mano brazo pierna pie espalda', '', null],
    [/\b(?:miembros de la )?familia\b/, 'Los miembros de la familia', 'madre padre hermano hermana hijo hija abuelo abuela tio tia primo', '', null],
    [/\bpartes de la casa\b/, 'Las partes de la casa', 'cocina bano sala habitacion comedor jardin puerta ventana', '', null],
    [/\bestaciones\b(?! de (?!l ano))/, 'Las estaciones del año', 'primavera verano otono invierno', '', null]];
  function lista(n) {
    if (!/^(?:(?:cuales son|dime|dame|como se dicen?|como son|quiero (?:aprender|saber)|cuales|lista de|todos|todas|digo|puedes decirme) )*(?:los |las )?(?:nombres de (?:los|las) )?(?:12 |7 )?(?:dias de la semana|meses(?: del ano)?|colores|estaciones(?: del ano)?|partes del cuerpo|miembros de la familia|la familia|familia|partes de la casa|days of the week|months of the year|colou?rs in english)(?: mas comunes)?(?: en ingles| plis| por favor)*$/.test(n)) return null;
    var L = LISTAS.filter(function (x) { return x[0].test(n); })[0], D = {}; if (!L) return null; (root.RISO_DICCIONARIO || []).forEach(function (e) { var k = low(e[0]); if (!D[k]) D[k] = e; });
    var it = L[2].split(' ').map(function (w) { var e = D[w]; var en = e && e[1].split('|')[0]; return e ? e[2].toLowerCase() + ': ' + (/may.scula/.test(L[3]) ? en : en.toLowerCase()) : null; }); if (it.some(function (x) { return !x; })) return null;
    return { r: { texto: L[1] + ' son ' + it.join('; ') + '.' + L[3], ej: [], tipo: 'lista', ref: L[4] }, est: {} };
  }

  // ---------- 6. Metas y personal ----------
  var A = function (l, h) { return { label: l, href: h }; };
  var SIN_GUIA = 'Todavía no tenemos una guía propia para ese oficio. ';
  function SIN_GUIA_LINKS() { return [A('Practicar gratis', 'practica.html'), A('Empezar con TO BE (gratis)', 'academia.html#/curso/to-be')]; }
  var METAS = [
    [/\b(call ?center|callcenter|contact center|bpo)\b/, 'un call center', [A('Entrevista para call center', 'articulo-entrevista-call-center-ingles.html'), A('Examen de inglés de call center', 'articulo-examen-ingles-call-center.html')], 'Lo que más pesa es entender a quien llama y responder con frases claras y amables.'],
    [/\b(limpio|limpieza|housekeeping|camarista|mucama)\b/, 'limpieza y housekeeping', [A('Inglés para limpieza y housekeeping', 'articulo-ingles-limpieza-housekeeping.html')], 'Empieza por avisar que vas a entrar, pedir permiso, pedir suministros y reportar algo dañado.'],
    [/\b(cocina|cocinero|cocinera)\b/, 'la cocina', [A('Inglés para cocina', 'ingles-para-cocina.html'), A('Inglés en un restaurante', 'articulo-ingles-restaurante.html')], 'Empieza por ingredientes, utensilios e instrucciones cortas.'],
    [/\b(trabaj\w*|empleo)\b.*\baeropuerto\b/, 'trabajar en un aeropuerto', [A('Inglés en el aeropuerto: sección para trabajar', 'articulo-ingles-aeropuerto.html#trabajar-aeropuerto')], 'Empieza por orientar pasajeros, pedir documentos y explicar cambios.'],
    // Oficios que todavía no tienen guía publicada: se dice con franqueza y se ofrece solo lo que ya existe (31 dic 2026).
    [/\b(camioner[oa]s?|trailer[oa]s?|truck driver|chofer de (?:camion|trailer)|conductor de (?:camion|trailer))\b/, 'manejar camiones', [A('Simulacro para camioneros', 'ingles-para-camioneros.html'), A('Practicar gratis', 'practica.html')], 'Empieza por el simulacro de inspección: preguntas del oficial, instrucciones y señales con audio. Es práctica propia, no la evaluación oficial.', true],
    [/\b(almacen|bodega|warehouse)\b/, 'un almacén', SIN_GUIA_LINKS(), SIN_GUIA + 'Mientras tanto, practica escuchar instrucciones cortas y decir lo que estás haciendo.', true],
    [/\b(construccion|albanil|en la obra|en una obra)\b/, 'la construcción', SIN_GUIA_LINKS(), SIN_GUIA + 'Mientras tanto, practica escuchar instrucciones cortas y decir lo que estás haciendo.', true],
    [/\b(hotel\w*|recepcion\w*)\b/, 'un hotel', [A('Inglés para recepción de hotel', 'articulo-ingles-recepcionistas-hotel.html'), A('Resolver problemas en un hotel', 'articulo-problemas-hotel-ingles.html')], 'Empieza por lo que dirás todos los días: saludar, registrar a un huésped, dar indicaciones y resolver un problema.'],
    [/\b(mesero|mesera|camarer[oa]|restaurante|bartender|cafeteria)\b/, 'un restaurante', [A('Inglés para meseros', 'articulo-ingles-meseros-camareros.html'), A('Inglés en un restaurante', 'articulo-ingles-restaurante.html')], 'Empieza por recibir al cliente, tomar el pedido, ofrecer algo más y llevar la cuenta.'],
    [/\b(programador\w*|desarrollador\w*|software|sistemas|ingenier[oa])\b/, 'el área de tecnología', [A('Entrevista para programadores', 'articulo-entrevista-programador-ingles.html'), A('Reuniones de trabajo', 'articulo-ingles-reuniones-de-trabajo.html')], 'Prepárate para explicar un proyecto tuyo, hablar de un problema que resolviste y participar en reuniones cortas.'],
    [/\b(cajer[oa]|tienda|vendedor\w*|ventas)\b/, 'ventas y tiendas', [A('Inglés para cajeros y tiendas', 'articulo-ingles-cajeros-tiendas.html'), A('Entrevista de ventas', 'articulo-entrevista-ventas-ingles.html')], 'Empieza por precios, tallas, formas de pago y cómo ofrecer ayuda.'],
    [/\b(atencion al cliente|servicio al cliente)\b/, 'servicio al cliente', [A('Inglés para atención al cliente', 'articulo-ingles-atencion-cliente.html'), A('Entrevista de servicio al cliente', 'articulo-entrevista-servicio-cliente-ingles.html')], 'Practica cómo saludar, pedir datos, disculparte y ofrecer una solución.'],
    [/\b(entrevista)\b/, 'una entrevista de trabajo', [A('Entrevista de trabajo en inglés', 'articulo-entrevista-trabajo-ingles.html'), A('Tell me about yourself', 'articulo-tell-me-about-yourself-ingles.html')], 'Prepara tres respuestas: cómo presentarte, por qué deben contratarte y un logro tuyo. Dilas en voz alta varias veces.'],
    [/\b(reuniones|oficina|jefe extranjero)\b/, 'la oficina', [A('Reuniones de trabajo', 'articulo-ingles-reuniones-de-trabajo.html'), A('Correo formal', 'articulo-correo-formal-en-ingles.html')], 'Empieza por dar tu opinión, pedir que repitan y escribir correos cortos.'],
    [/\b(viaj\w*|aeropuerto|migracion|vacaciones|turista en|me mudo|emigr\w*)\b/, 'tu viaje', [A('Inglés en el aeropuerto', 'articulo-ingles-aeropuerto.html'), A('Preguntas de migración', 'articulo-preguntas-migracion-ingles.html'), A('Inglés en un restaurante', 'articulo-ingles-restaurante.html')], 'Aprende primero las frases del aeropuerto, migración, el hotel y el restaurante: son las que vas a usar desde el primer día.']
  ];
  var QUIERE = /\b(quiero|quisiera|necesito|tengo|trabajo|trabajar|soy|voy|viajo|viajar|me voy|me ofrecieron|me llamaron|consegui|busco|mejorar|aprender|prepar\w*|estudio|ingles para|me mudo)\b/;
  function meta(n) {
    if (!QUIERE.test(n) || /\b(como (?:se dice|digo|puedo decir)|que significa|curso de|traduc\w*|corrig\w*|cual es la diferencia|se dice|guias|articulos|links|todo lo|todas las)\b/.test(n) ) return null;
    if (/\bcomo (?:le |les )?(?:digo|pido|pregunto|respondo)\b/.test(n)) return null; var m = METAS.filter(function (x) { return x[0].test(n); })[0]; if (!m || n.split(' ').length < (m[4] ? 2 : 4)) return null;
    var cero = /\b(no (?:se|hablo|entiendo|manejo)(?: nada| mucho| casi nada)?(?: de)? ?(?:ingles|nada)?|desde cero|principiante|empezando)\b/.test(n) && /\b(no|cero|principiante|empezando)\b/.test(n);
    if (!cero && (m[1] === 'una entrevista de trabajo' || m[1] === 'tu viaje' && /\b(viaje|viajar|vacaciones)\b/.test(n))) return null;   // esas metas ya tienen su respuesta en el sitio
    var l = m[2].slice(0, cero ? 1 : 2); if (cero) l.unshift(A('Empezar con el curso TO BE (gratis)', 'academia.html#/curso/to-be'));
    return { r: { texto: (cero ? 'Se puede, y no necesitas saberlo todo para empezar. Te propongo dos cosas a la vez: la base, con el curso gratis del verbo to be, y las frases de ' + m[1] + ', que vas a usar enseguida. ' : 'Buena meta. Para ' + m[1] + ', ve directo a lo que vas a usar. ') + m[3], ej: [], links: l, tipo: 'meta' }, est: { meta: m[1] } };
  }
  // Preguntas sobre el propio alumno. Devuelve la función que las resuelve con el perfil real (riso-guia.js); nunca inventa datos.
  function personal(n) {
    if (/^por que me recomiendas eso$/.test(n)) return { tipo: 'porque-rec' };
    if (/^que hago despues de eso$/.test(n)) return { tipo: 'despues' };
    if (/^que otro tema me cuesta$/.test(n)) return { tipo: 'segunda' };
    if (/^(?:y )?(?:en que|que) (?:temas? )?(?:voy (?:mejor|bien)|soy buen[oa]|se me (?:da|dan) (?:mejor|bien)|(?:ya )?domino)$|^(?:y )?(?:cuales son )?mis (?:fortalezas|puntos fuertes)$/.test(n)) return { tipo: 'fortalezas' };
    if (/^(?:y )?(?:en que|que) (?:temas? )?(?:debo|deberia|tengo que|necesito|puedo) (?:mejorar|reforzar)(?: (?:mas|hoy|ahora))?$/.test(n)) return { tipo: 'fallas' };
    if (/\b(como (?:se dice|digo)|que significa|traduc\w*|corrig\w*)\b/.test(n)) return null;
    if (/\b(que|cual|en que|donde)\b.*\b(mas me cuesta|me cuesta mas|me cuestan mas|peor me va|me va peor|me va mal|fallo mas|mas fallo|me equivoco mas|mas me equivoco|mi punto debil|mis puntos debiles)\b/.test(n)) return { tipo: 'fallas' };
    if (/^(?:y )?(?:por que|porque) (?:siempre |me |sigo |aun |todavia |tanto |se me )*(?:fall\w*|equivoc\w*|cuesta\w*|confund\w*|dificult\w*|va mal)\b/.test(n)) return { tipo: 'porque-fallo' };
    if (/\b(que me falta|cuanto me falta|cuantas lecciones me faltan|que me queda|me faltan)\b.*\b(curso|terminar|acabar|lecciones|insignia)?\b/.test(n) && /\b(curso|lecciones|terminar|acabar|insignia|me faltan|me queda)\b/.test(n)) return { tipo: 'falta' };
    if (/\b(puedo|ya puedo|debo|deberia|listo para|lista para|estoy para)\b.*\b(pasar|avanzar|seguir|siguiente|proximo|otro) ?(?:al|el|de|a)? ?(?:siguiente|otro|proximo)? ?(curso)\b/.test(n)) return { tipo: 'siguiente' };
    if (/\b(listo|lista|puedo|debo|deberia|sirvo|preparad[oa])\b.*\bnivel\b|\bnivel\b.*\b(listo|lista)\b/.test(n) && !/\b(cambi\w*|elegir)\b/.test(n)) return { tipo: 'nivel' };
    if (/\b(listo|lista|preparad[oa])\b.*\b(?:para|pasar|subir|al?)\b.*\b(?:a1|a2|b1|b2|intermedio|avanzado)\b/.test(n)) return { tipo: 'nivel' };
    if (/^(?:y )?(?:que|cual) curso (?:sigue|va|viene|hago|tomo|es el siguiente)(?: (?:ahora|despues|luego|para mi|de este|de ese))?$/.test(n)) return { tipo: 'siguiente' };
    var m = /\b(?:tengo|dispongo de|solo|hay)\b.*?\b(\d{1,3}|cinco|diez|quince|veinte|treinta|media hora|una hora|pocos|poco)\b ?(minutos|min|tiempo|hora)?/.exec(n); if (m && (m[2] || /hora/.test(m[1])) && !/\b(anos|clase a|cita)\b/.test(n)) return { tipo: 'tiempo', min: { cinco: 5, diez: 10, quince: 15, veinte: 20, treinta: 30, 'media hora': 30, 'una hora': 60, pocos: 5, poco: 5 }[m[1]] || +m[1] };
    if (/^(?:oye |riso )?que (?:me )?(recomiendas|aconsejas|sugieres|recomienda)(?: (?:que )?(?:estudi\w*|practi\w*|hac\w*|repas\w*))?(?: hoy| ahora)?$|\bque (?:curso|leccion|tema) (?:me toca|hago|sigo|estudio)(?: hoy| ahora)?$|^que (?:estudio|repaso) hoy$/.test(n)) return { tipo: 'recomendar' };
    return null;
  }
  // El objetivo y el nivel que la persona dijo en esta conversación (riso-charla.js) completan la recomendación; los datos reales mandan.
  function conLoDicho(o, pf, plan) {
    var s = {}; try { s = root.RisoCharla._int.sesion(); } catch (e) {} if (!s.meta && !s.nivel) return o;
    var sinDatos = plan === 'visitante' || !pf || !((pf.courses || []).some(function (c) { return c && +c.lessons_done > 0; }) || (pf.difficulties || []).length || pf.last_practice_at), L = o.links.slice(), t = o.texto;
    if (sinDatos && s.nivel === 'cero') { t = 'Como me dijiste que estás empezando, te recomiendo el curso gratis del verbo to be: es la base y va paso a paso.'; L.unshift(A('Empezar con el curso TO BE (gratis)', 'academia.html#/curso/to-be')); }
    else if (sinDatos && s.nivel) t += ' Como me dijiste tu nivel, elige «' + { basico: 'Fácil', intermedio: 'Medio', avanzado: 'Avanzado' }[s.nivel] + '» al practicar.';
    var m = s.meta && METAS.filter(function (x) { return x[1] === s.meta; })[0];
    if (m) { t += ' Y como me dijiste que tu inglés es para ' + m[1] + ', también te sirve «' + m[2][0].label + '».'; L.push(m[2][0]); }
    return { texto: t, links: L, personal: o.personal };
  }
  function claras(pf) { return ((pf && pf.difficulties) || []).filter(function (x) { return x && x.tema && x.label && x.answers > 0 && x.fails >= 2 && x.fails / x.answers >= 0.4; }); }
  function respuestaPersonal(p, d, K) {   // d: { perfil, plan, limite }
    var G = root.RisoGuia, pf = d.perfil, o = { limite: d.limite }; if (!G) return null; var plan = d.plan;
    var bot = function (r) { return { texto: r.texto, links: r.boton ? [r.boton.to ? { label: r.boton.label, to: r.boton.to } : { label: r.boton.label, href: r.boton.href, practica: true }] : [], personal: !!r.personal }; };
    if (p.tipo === 'fallas') {
      // Sin un tema claro en la práctica, los errores sin corregir de las lecciones de la Academia también son datos reales.
      if (pf && plan !== 'visitante' && !claras(pf).length && (pf.academia_dificultades || []).length && S().respuestaDificultades) { var ra = S().respuestaDificultades(pf, plan, K); if (ra && ra.personal && ra.temaObj) return { texto: ra.texto, links: ra.link ? [{ label: ra.link.label, href: ra.link.href, practica: true }] : [], personal: true, temaObj: ra.temaObj }; }
      return bot(G.fallas(pf, plan, o));
    }
    if (p.tipo === 'recomendar') return conLoDicho(bot(G.recomendacion(pf, plan, o)), pf, plan);
    if (p.tipo === 'fortalezas') {
      if (plan === 'visitante' || !pf) return bot(G.avance(pf, plan, o));
      var fz = (pf.strengths || []).filter(function (x) { return x && x.label; }).slice(0, 3), b1 = bot(G.recomendacion(pf, plan, o));
      return { texto: fz.length ? 'Según tus prácticas, vas muy bien en ' + fz.map(function (x) { return '«' + x.label + '»'; }).join(', ').replace(/, ([^,]*)$/, ' y $1') + '.' : 'Todavía no veo un tema con suficientes respuestas tuyas para decírtelo con seguridad, y no te voy a inventar nada. Con unas prácticas más te lo digo aquí.', links: b1.links, personal: fz.length > 0 };
    }
    if (p.tipo === 'porque-rec' || p.tipo === 'despues' || p.tipo === 'segunda') {
      var rg = G.recomendacion(pf, plan, o), bg = bot(rg), cl = claras(pf), sinD = plan === 'visitante' || !pf, ct = !sinD && (pf.courses || []).filter(function (x) { return x && +x.lessons_done > 0; })[0];
      if (sinD) return p.tipo !== 'porque-rec' ? { texto: 'Primero haz esa práctica. Para decirte el paso siguiente según tus respuestas necesito verlas, y ahora no las tengo.', links: bg.links } : conLoDicho(bg, pf, plan);
      if (p.tipo === 'porque-rec') { var dr = rg.tema && cl.filter(function (x) { return x.tema === rg.tema; })[0]; return dr ? { texto: 'Porque en tus últimos 30 días «' + dr.label + '» tuvo ' + dr.fails + ' errores en ' + dr.answers + ' respuestas.', links: bg.links, personal: true } : ct && !rg.tema ? { texto: 'Porque ya lo empezaste y cada curso se apoya en el anterior. ' + bg.texto, links: bg.links, personal: true } : bg; }
      var sg = p.tipo === 'segunda' ? cl[1] : cl.filter(function (x) { return x.tema !== rg.tema; })[0];
      if (!sg) return { texto: 'Después, repite una práctica corta. Con tus respuestas nuevas te digo qué tema sigue; por ahora no veo otro que te esté costando de forma clara.', links: bg.links };
      var ts = K && K.temas.filter(function (x) { return x.id === sg.tema; })[0], rs = ts && S().recomendar(ts, plan);
      return { texto: 'Después sigue con «' + sg.label + '»: ' + sg.fails + ' de tus ' + sg.answers + ' respuestas de los últimos 30 días tuvieron error.', links: (rs && rs.links || []).slice(0, 2), personal: true, temaObj: ts || null };
    }
    if (p.tipo === 'tiempo') {
      var r0 = bot(G.recomendacion(pf, plan, o)), mi = p.min || 10;
      return { texto: (mi <= 7 ? 'Con ' + mi + ' minutos alcanza para una práctica corta, y hacerla todos los días suma más que una sesión larga de vez en cuando. ' : mi <= 20 ? 'Con ' + mi + ' minutos puedes hacer una lección corta de la Academia, o una práctica y repasar tus errores. ' : 'Con ese tiempo puedes hacer una lección, su práctica y repasar tus errores. ') + r0.texto, links: r0.links, personal: r0.personal };
    }
    if (p.tipo === 'nivel') return { texto: 'El nivel que eliges para practicar no demuestra por sí solo cuánto sabes, y yo no puedo asegurártelo desde aquí. La mejor forma de saberlo es el test de nivel. Si en tu nivel actual ya respondes bien casi todo sin ayuda, prueba el siguiente: puedes cambiarlo y volver cuando quieras.', links: [A('Hacer el test de nivel', 'test-de-nivel-de-ingles.html')] };
    if (p.tipo === 'falta' || p.tipo === 'siguiente') {
      if (plan === 'visitante' || !pf) return bot(G.avance(pf, plan, o));
      var cat = null; try { cat = root.ACADEMIA_CURSOS && root.ACADEMIA_CURSOS.courses; } catch (e) {} var cs = G._int.cursosDesde(pf, cat), ins = Array.isArray(pf.badge_courses) ? pf.badge_courses : null, corto = function (t) { return String(t || '').split(':')[0].trim(); };
      var act = cs.filter(function (c) { return c.started && (!c.finished || (ins && ins.indexOf(c.id) < 0)); }).sort(function (a, b) { return String(b.lastDay || '') > String(a.lastDay || '') ? 1 : -1; })[0];
      if (!act) { var rr = bot(G.recomendacion(pf, plan, o)); return { texto: (cs.some(function (c) { return c.finished; }) ? 'No te queda ningún curso a medias. ' : 'Todavía no tienes un curso empezado. ') + rr.texto, links: rr.links, personal: true }; }
      var q = act.total - act.done, link = [A(q ? 'Seguir con ' + corto(act.title) : 'Hacer la evaluación', 'academia.html#/curso/' + encodeURIComponent(act.id) + (q ? '' : '/evaluacion'))];
      return { texto: q ? 'En «' + corto(act.title) + '» llevas ' + act.done + ' de ' + act.total + ' lecciones: te ' + (q === 1 ? 'falta 1' : 'faltan ' + q) + ' y después la evaluación.' + (p.tipo === 'siguiente' ? ' Te conviene terminarlo antes de pasar al siguiente, porque cada curso se apoya en el anterior.' : '') : 'Ya hiciste las ' + act.total + ' lecciones de «' + corto(act.title) + '». Solo te falta aprobar la evaluación para ganar la insignia' + (p.tipo === 'siguiente' ? ' y pasar tranquilo al siguiente curso.' : '.'), links: link, personal: true };
    }
    if (p.tipo === 'porque-fallo') {
      var t = S().temaDe(p.q, K), n = low(p.q); if (!t && /\bpasado\b/.test(n)) t = K.temas.filter(function (x) { return x.id === 'pasado-regulares'; })[0]; if (!t && claras(pf).length) t = K.temas.filter(function (x) { return x.id === claras(pf)[0].tema; })[0]; if (!t) return bot(G.fallas(pf, plan, o));
      var dif = S().dificultadDe ? S().dificultadDe(pf, t.id) : null, CAUSA = { 'pasado-regulares': 'Lo más común son tres cosas: usar el verbo en pasado después de did (did you went), olvidar que el irregular cambia (go, went) y agregar -ed a un irregular.', 'presente-simple': 'Lo más común es olvidar la -s con he, she, it, o ponerla cuando ya está does.', 'do-does': 'Lo más común es usar do con he o she, o dejar la -s en el verbo después de does.', 'present-perfect-vs-past': 'Lo más común es usarlo con una fecha terminada, como yesterday: ahí va el pasado simple.', 'a-an': 'Lo más común es mirar la letra en vez del sonido.', 'in-on-at': 'Lo más común es traducir «en» siempre como in.' }[t.id] || '';
      var c = (root.RISO_CONCEPTOS || []).filter(function (x) { return x.t === t.id; })[0]; if (!CAUSA && !dif && !c) return bot(G.fallas(pf, plan, o));
      var rc = S().recomendar(t, plan), nom = S().nombreTema ? S().nombreTema(t) : t.l;
      return { texto: (dif ? 'En tus últimos 30 días, ' + dif.fails + ' de tus ' + dif.answers + ' respuestas de «' + nom + '» tuvieron error. ' : plan === 'visitante' ? 'Sin cuenta no puedo ver tus respuestas, pero te cuento qué suele pasar. ' : 'No veo suficientes respuestas tuyas de ese tema para decirte la causa exacta, pero te cuento qué suele pasar. ') + (CAUSA || c.f) + ' Practica solo ese punto durante unos días antes de mezclarlo con otros.', links: (rc && rc.links || []).filter(function (l) { return /practica|articulo/.test(l.href || ''); }).slice(0, 2), personal: !!dif, temaObj: t };
    }
    return null;
  }

  // ---------- 7. Seguimientos ----------
  function seguir(n, est, q) {
    if (!est) return null; var c = est.concepto ? concepto(est.concepto) : null, corta = n.replace(/ si (?:significa|quiere decir|es) (?:casi )?lo mismo$/, '').split(' ').length <= 9; if (!corta) return null;
    var facil = /\b(mas (?:facil|simple|sencillo|despacio)|no (?:te |le |lo )?enti?en\w*|no me quedo claro|como (?:a |para )?(?:un )?(?:principiante|nino|ninos)|otra manera|de otra forma|con otras palabras)\b/.test(n);
    if (facil && c) return est.facil ? { r: { texto: 'Vamos con un ejemplo concreto.' + (c.f ? ' ' + c.f : '') + ' ¿Qué parte te confunde: cuándo se usa o cómo se escribe?', ej: c.ej.slice(1, 3), tipo: 'concepto', tema: c.t }, est: est } : deConcepto(c, true);
    if (c && c.x && est.facil && /^(?:y )?(?:las dos|ambas|(?:no se )?cuando(?: se usa| usarl[oa])?|(?:no se )?como(?: se (?:escribe|forma|arma|dice))?|(?:como )?escribirl[oa]|(?:el|la) (?:uso|forma|escritura))$/.test(n)) { var fo = /\b(?:como|escrib\w*|forma)\b/.test(n) && [c.neg, c.preg].filter(Boolean).join(' '); return { r: { texto: fo || c.x, ej: c.ej.slice(0, 2), tipo: 'concepto', tema: c.t }, est: est }; }
    if (/\b(otro|otra|mas|un|dame|tres|dos|unos) (?:\w+ )?(ejemplos?|frases?)\b|^(?:y )?otr[oa]s?$|^ejemplos?$/.test(n) && !/\b(con|de|en) (?!eso|esto)\w+/.test(n)) {
      if (c) { var i = est.ej || 0, k = /\b(tres|dos|ejemplos|frases)\b/.test(n) ? 3 : 1, lote = []; for (var j = 0; j < k; j++) lote.push(c.ej[(i + j) % c.ej.length]); if (i >= c.ej.length && k === 1) { var extra = ejemploDeConcepto(c, i); if (extra) lote = [extra]; } return { r: { texto: k > 1 ? 'Aquí tienes más ejemplos:' : 'Aquí tienes otro ejemplo:', ej: lote.filter(function (e, z) { return lote.indexOf(e) === z; }), tipo: 'ejemplos', tema: c.t }, est: Object.assign({}, est, { ej: i + k, frase: lote[0][0] }) }; }
      if (est.pide) { var e2 = ejemplos(est.pide.replace(/\b(tres|dos|cuatro|cinco)\b/g, '').replace(/ejemplos/, 'ejemplo'), est) || (est.verbo ? sitio(est.verbo, 1) : null); if (e2) { e2.r.texto = e2.r.texto.replace('Aquí tienes un ejemplo', 'Aquí tienes otro ejemplo'); return e2; } }
    }
    if (/\b(?:cuando )?(?:puedo|se puede|podria)? ?(?:usar|decir|uso)? ?(las dos|los dos|cualquiera|ambas|ambos)\b/.test(n) && c && c.ambos) return { r: { texto: c.ambos, ej: [], tipo: 'concepto', tema: c.t }, est: est };
    if (/^(?:y |pero |ok )?(?:por que|porque)(?: (?:es asi|asi|no|eso|se dice asi|(?:la|el) otr[oa](?: \w+)?(?: (?:esta mal|es incorrect[oa]|no))?|esta mal))?$|\bpor que (?:la otra|el otro|la mia|mi (?:frase|opcion|respuesta))\b.*\b(mal|incorrect\w*|error)\b/.test(n.replace(/ si (?:significa|quiere decir|es) (?:casi )?lo mismo$/, '')) && est.porque) return { r: { texto: 'La razón: ' + est.porque, ej: [], tipo: 'porque' }, est: est };
    if (/\b(donde|como|quiero|puedo)\b.*\b(practic\w*|ejercit\w*)\b/.test(n) && !/\b(listening|speaking|vocabulario|writing|gratis|conversacion|pronunciacion)\b/.test(n)) { var tp = (c && c.t) || (est.tiempo && TEMA_T[est.tiempo]) || est.tema || null; if (tp) return { r: { texto: 'Aquí tienes práctica de ese tema, para que lo fijes con ejercicios:', ej: [], tipo: 'practica-de', tema: tp }, est: est }; }
    if (/\b(hazme|dame|escribe\w*|arma\w*)\b.*\bpregunta\b/.test(n) && est.verbo) return ejemplos('hazme una pregunta con ' + est.verbo, est);
    var limpia = n.replace(/^(?:y |ahora |pero |entonces |ok |vale |listo |gracias |perfecto |genial |entiendo )+/, ''), o = opsDe(limpia);
    var otra = /^como (?:se \w+|pregunto|niego|hablo|hago|formo) (?:en |el |una |un |preguntas|con |del |de |to be)/.test(limpia) || (function () { var v = /\b(?:de|del|con|verbo) ([a-z]+)$/.exec(limpia); return !!(v && !/^(he|she|it|they|we|you|i|el|ella|ellos|ellas|nosotros|tu|yo|will|to)$/.test(v[1]) && I().base(v[1])); })();   // nombra otra cosa: es una pregunta nueva
    if (o && !otra && /^(?:en |con |para |ponl[oa] |pasal[oa] |pasa |pon |cambial[oa] |conviertel[oa] |a |al |como |el |si |hazl[oa] |ahora |usando |la |las |negativ|pregunta|futuro|pasado|presente|afirmativ)/.test(limpia) && !/\b(como se forma|que es|cuando|diferencia|significa|se dice)\b/.test(limpia)) {
      if (c && !est.transformo) {
        var tx = o.neg ? c.neg : o.preg ? c.preg : o.t === 'past' ? c.pas : null, tj = est.frase ? transformarFrase(est.frase, o) : null;
        if (tx) return { r: { texto: tx + (tj && c.sitio && !/Por ejemplo/.test(tx) ? ' Por ejemplo, «' + est.frase + '» queda así: «' + tj.r.correcta + '»' : ''), ej: [], tipo: 'concepto', tema: c.t }, est: est };
      }
      if (est.frase) { var t = transformarFrase(est.frase, o); if (t) { t.est.transformo = true; t.est.concepto = est.concepto || null; t.est.ej = est.ej || 0; return t; } }
      // Se hablaba de un tiempo verbal, sin una frase concreta: «¿y para preguntar?»
      var tt = !est.frase && est.tema && !est.tabla && !o.t && (o.neg || o.preg) ? Object.keys(TEMA_T).filter(function (k) { return TEMA_T[k] === est.tema; })[0] : null;
      if (!est.frase && /^(modales|can-cant)/.test(est.tema || '') && !o.t && (o.neg || o.preg)) return deConcepto(concepto('modales'), false, n);
      if (tt) return conjugar('como ' + (o.preg ? 'pregunto' : 'niego') + ' en ' + TN[tt]);
    }
    return null;
  }
  function ejemploDeConcepto(c, i) { var T0 = { 's-tercera': ['ps', 'she'], did: ['past', 'she', 'preg'], ing: ['pc', 'they'], 'do-does': ['ps', 'she', 'preg'], 'futuro-general': ['goingto', 'they'], 'pasado-general': ['past', 'I'], 'es-ies': null }[c.id]; return T0 ? ejemplo(LISTA[(i * 5) % LISTA.length], T0[0], T0[1], T0[2]) : null; }

  // Si la respuesta la dio el motor de siempre, el tema permite seguir la conversación con el concepto equivalente.
  var DE_TEMA = { 'can-cant': 'can-could', 'will-going-to': 'futuro-general', 'do-does': 'do-does', 'used-to': 'used-to', 'verbo-have': 'have-has', 'a-an': 'a-an', 'there-is-are': 'there', comparativos: 'comparar', 'little-few': 'few-little', 'voz-pasiva': 'pasiva', 'gerundios-infinitivos': 'to-ing' };
  function desdeTema(id) { return id ? { concepto: DE_TEMA[id] && concepto(DE_TEMA[id]) ? DE_TEMA[id] : null, tema: id, ej: 0 } : null; }

  // ---------- Entrada única ----------
  function esOracion(q) { return /^[A-Za-z' ,.!?-]+$/.test(q) && q.trim().split(/\s+/).length >= 3 && !!analizar(q); }
  function responder(q0, est) {
    var sg = seguridad(q0); if (sg) return { r: sg, est: est || null };
    var e = entender(q0), q = e.q, n = e.n; if (!n || n.length > 240) return null;
    var x = seguir(n, est, q); if (x) return x;
    // «negativo de she had left», «She drinks milk. ponla en pregunta»
    var su = /^(?:como (?:es|seria|queda) )?(?:el |la )?(negativo|negacion|pregunta|pasado|futuro|presente(?: perfecto| continuo)?|pasado (?:perfecto|continuo)) de ((?:i|you|he|she|it|we|they|my \w+|the \w+) .+)$/i.exec(q.replace(/[¿?]/g, '').trim()) || (function () { var w = /^([A-Z][^.?!]{4,100}[.?!]) +((?:pon|pas|cambi|hazl|convi|conju|en |a ).{2,40})$/.exec(q.trim()); return w ? [0, w[2], w[1]] : null; })();
    if (su) { var os = opsDe(low(su[1])), ts = os && analizar(su[2]) && transformarFrase(su[2], os); if (ts) return ts; }
    // «pon en pasado: I go to school», «cambia a negativo "he can drive"»
    if (/\b(pon\w*|pasa\w*|convierte\w*|cambia\w*|transforma\w*|escribe\w*|haz\w*|di|dime|reescribe)\b/.test(n)) {
      var mf = /["«“]([^"»”]{3,120})["»”]/.exec(q) || /:\s*(.{3,120})$/.exec(q), o = mf && opsDe(low(q.replace(mf[0], ' ')));
      if (mf && o) { var c0 = I().corregirFrase(mf[1]), f0 = c0 && c0.reglas <= 3 ? c0.correcta : mf[1], t = transformarFrase(f0, o); if (t) { if (c0) t.r.texto = 'Primero, la frase original bien dicha es «' + f0 + '». ' + t.r.texto; return t; } }
    }
    if (/\b(mis notas|mi puntaje|mis puntajes|mis resultados|mis calificaciones)\b/.test(n)) return { r: { texto: 'En «Mi progreso» ves tus prácticas, tus cursos y las evaluaciones que aprobaste.', ej: [], links: [A('Ver mi progreso', 'progreso.html')], tipo: 'meta' }, est: null };
    var p = personal(n); if (p) { p.q = n; return { personal: p, est: null }; }
    return gusta(n) || lista(n) || comparar(q, n) || porQue(q, n) || conjugar(n) || ejemplos(n, est) || meta(n) || usoDe(n) || conceptos(n);
  }
  var api = { responder: responder, entender: entender, seguridad: seguridad, analizar: analizar, armar: armar, transformarFrase: transformarFrase, confirmar: confirmar, desdeTema: desdeTema, respuestaPersonal: respuestaPersonal, esOracion: esOracion, _int: { opsDe: opsDe, porque: porque, ejemplo: ejemplo, buscarConceptos: buscarConceptos, personal: personal, meta: meta, METAS: METAS, V: V, TN: TN } };
  root.RisoComprende = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
