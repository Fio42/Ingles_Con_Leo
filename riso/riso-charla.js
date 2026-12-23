/* =========================================================
   Riso AI · la conversación (22 dic 2026). Sin IA y sin red.
   Una capa encima del motor (riso-comprende.js, riso-gramatica.js): recuerda lo que se está hablando y compone respuestas nuevas.
   - Memoria corta, solo en esta pestaña: últimos temas, oraciones, ejemplos mostrados, práctica abierta y trabajo del alumno.
     No se guarda en ningún lado y se borra al reiniciar la conversación o al cambiar de cuenta.
   - Analizar una oración, pasarla a pasiva o a plural, decir qué tipo de palabra es.
   - Si quiere practicar: reconoce el tema y lleva a los ejercicios y cursos que ya existen. Riso no tiene ejercicios propios.
   - Respuestas breves: lo largo se parte y el resto se da si lo piden («dime más»).
   Cómo se mantiene: tools/riso/RISO_MOTOR.md
   ========================================================= */
(function (root) {
  'use strict';
  var CP = function () { return root.RisoComprende; }, G = function () { return root.RisoGramatica; }, I = function () { return root.RisoGramatica._int; };
  function low(t) { return I().low(t); }
  function cap(t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; }
  function pick(a, k) { return a[((k % a.length) + a.length) % a.length]; }
  function R(texto, extra) { var o = { texto: texto, ej: [], tipo: 'charla', tema: null }; for (var k in extra || {}) o[k] = extra[k]; return o; }

  // ---------- 1. Memoria ----------
  function nueva() { return { pila: [], ejs: [], frases: [], resto: null, trabajo: null, turno: 0, vueltas: 0, datos: {}, par: null, ult: '' }; }
  // Objetivo, nivel y trabajo que la persona dijo: se guardan en la pestaña (riso-memoria.js) y se usan en las recomendaciones siguientes.
  var actual = null;
  function sesion(m) { m = m || actual; if (!m) return {}; var g = {}; try { g = root.RisoMemoria.leerSesion(); } catch (e) {} var d = m.datos || {}; return { meta: d.meta || g.meta || null, nivel: d.nivel || g.nivel || null, trabajo: d.trabajo || g.trabajo || null }; }
  function olvidarSesion() { if (actual) { actual.datos = {}; actual.trabajo = null; } }
  var NIVELES = [['cero', /^(?:hola )?(?:es que )?(?:yo )?(?:soy (?:muy |un |una )?principiante|estoy (?:apenas )?(?:empezando|iniciando|comenzando)|(?:empiezo|parto|estoy|comienzo) (?:de|desde|en) cero|no se (?:nada|casi nada)(?: de)? ingles|mi nivel es (?:cero|principiante|a0)|tengo nivel (?:cero|principiante|a0))\b/], ['basico', /^(?:hola )?(?:yo )?(?:soy|estoy en|tengo|mi (?:nivel|ingles) es|soy de) (?:un |el |de )?(?:nivel )?(?:basico|a1|a2)\b/], ['intermedio', /^(?:hola )?(?:yo )?(?:soy|estoy en|tengo|mi (?:nivel|ingles) es|soy de) (?:un |el |de )?(?:nivel )?(?:intermedio|b1|b2)\b/], ['avanzado', /^(?:hola )?(?:yo )?(?:soy|estoy en|tengo|mi (?:nivel|ingles) es|soy de) (?:un |el |de )?(?:nivel )?(?:avanzado|c1|c2)\b/]];
  var META_DICHA = /\b(es para|ingles para|trabajo (?:en|de|como)|trabajar (?:en|de|como)|soy|voy a (?:viajar|trabajar)|(?:tengo|tendre) (?:una )?entrevista|viajar|viajo|me mudo|mi (?:meta|objetivo) es|prepararme para)\b/;
  var NO_META = /^(?:como|que|cual|cuando|cuanto|donde|hay|tienen|dame|hazme|practicar|quiero practicar|i|my)\b|["«“:]|\b(se dice|significa|traduc\w*|corrig\w*|dialogo|ejemplos?|frases?|curso de)\b/;
  function apuntar(n, m) {
    var d = m.datos, nv = NIVELES.filter(function (x) { return x[1].test(n); })[0], cambio = false, of;
    if (nv && d.nivel !== nv[0]) { d.nivel = nv[0]; cambio = true; }
    if (META_DICHA.test(n) && !NO_META.test(n) && n.split(' ').length <= 20) {
      var mt = CP()._int.METAS.filter(function (x) { return x[0].test(n); })[0], va = mt && /viaje|entrevista/.test(mt[1]);
      if (mt && d.meta !== mt[1]) { d.meta = mt[1]; cambio = true; }
      if (!va && (of = oficio(n)) && (mt || /\b(soy|trabajo (?:en|de|como)|me dedico)\b/.test(n))) { m.trabajo = of; d.trabajo = of[1]; cambio = true; }
    }
    if (cambio) { var s = sesion(m); try { root.RisoMemoria.anotarSesion(s); } catch (e) {} }
    if (!m.trabajo) { var t = sesion(m).trabajo; if (t) m.trabajo = OFICIOS.filter(function (o) { return o[1] === t; })[0] || null; }
  }
  var PIDE_REC = /^(?:y |entonces |ok |bueno |oye )*(?:(?:que|cual) (?:curso |cursos |leccion |tema )?(?:me )?(?:recomiendas|aconsejas|sugieres|conviene)(?: (?:hoy|ahora|para mi|hacer|estudiar|practicar|para empezar))?|(?:que|cual) curso (?:hago|tomo|debo (?:hacer|tomar))(?: primero)?|por donde (?:empiezo|comienzo|inicio|debo empezar|debo comenzar)|que (?:hago|estudio|practico|repaso) (?:hoy|ahora|primero))$/;
  // Otro ejemplo de una pareja (much y many): una oración del sitio que la use. Con auxiliares no, porque no se sabe con qué sentido van.
  function ejemploPar(m) {
    var L = root.RISO_EJEMPLOS || [], p = m.par; if (!p || !L.length) return null; var ws = p.w.filter(function (w) { return /^[a-z]{3,}$/.test(w) && !/^(does|did|have|has|had|was|were|are|will|would|can|been|get|the)$/.test(w); }); if (!ws.length) return null;
    var w = ws[p.k % ws.length], re = new RegExp('\\b' + w + '\\b(?! (?:me|him|her|us|them|you) (?!the |a |an |your |my ))', 'i'), c = L.filter(function (e) { return e && e[1] && !/ejemplo\)/.test(e[1]) && re.test(e[0]) && e[0].split(' ').length <= 9 && p.vistos.indexOf(e[0]) < 0; })[0]; if (!c) return null;
    p.k++; p.vistos.push(c[0]); return { r: R('Aquí tienes otro ejemplo, con ' + w + ':', { ej: [c], tipo: 'ejemplos' }), est: { frase: c[0] } };
  }
  function anotar(m, q, res) {   // después de cada respuesta
    m.turno++; m.ultima = q; m.ult = (res && res.intencion) || ''; m.temaUlt = res && res.temaObj ? low(res.temaObj.l || '') : ''; var r = res && res.r; if (!res || res.tipo === 'nose' || res.charla === 'memoria') return;
    if (r && r.lineas) m.ejs = r.lineas; else if (r && r.ej && r.ej.length) m.ejs = r.ej.slice(0, r.tipo === 'ejemplos' || r.ej.length > 2 ? 5 : 2);
    var f = (res.comp && res.comp.frase) || (r && r.correcta); if (f && low(m.frases[0] || '') !== low(f)) { m.frases.unshift(f); m.frases = m.frases.slice(0, 4); }
    var clave = (res.comp && res.comp.concepto) || (res.temaObj && res.temaObj.id) || (res.intencion || '');
    if (!res.seguimiento && (res.tipo === 'tutor' || res.tipo === 'tema') && q && clave) { if (!m.pila[0] || m.pila[0].clave !== clave) { m.pila.unshift({ q: q, clave: clave }); m.pila = m.pila.slice(0, 5); } }
  }

  // ---------- 2. Breve primero ----------
  var MAX = 400;
  function breve(t) {   // [lo primero, el resto]
    var af = t ? t.indexOf(' Afirmativa: ') : -1; if (af > 150 && t.length > 340) return [t.slice(0, af), t.slice(af + 1)];   // primero para qué sirve; la tabla, si la piden
    if (!t || t.length <= MAX + 60) return [t, null];
    var c = t.slice(0, MAX), p = -1, re = /[.?!»] (?=[A-ZÁÉÍÓÚ¿¡«0-9])/g, m; while ((m = re.exec(c))) if (!/^(?:I|You|He|She|It|We|They|Do|Does|Did|Is|Are|Can|Will|Have|Has|My|The|What|Where)\b/.test(t.slice(m.index + 2)) && !/^[¿¡]/.test(m[0])) p = m.index + 1; if (p < 140) return [t, null];
    return [t.slice(0, p).trim(), t.slice(p).trim()];
  }

  // ---------- 3. La oración por dentro ----------
  var AUX = /^(am|is|are|was|were|do|does|did|have|has|had|will|can|could|should|would|must|may|might|be|been|being|going|to|not|don't|doesn't|didn't|isn't|aren't|wasn't|weren't|won't|can't|couldn't|shouldn't|wouldn't|haven't|hasn't|hadn't)$/i;
  function partes(f) {
    var x = CP().analizar(f); if (!x) return null; var toks = String(f).replace(/[.?!]+\s*$/, '').split(/\s+/), T = I(), rest = x.r.trim() ? x.r.trim().split(/\s+/).length : 0;
    var medio = toks.slice(0, toks.length - rest), sj = x.s.split(/\s+/).map(low), aux = [], verbo = null;
    medio.forEach(function (w) { var l = low(w); if (sj.indexOf(l) >= 0 && !AUX.test(w)) return; var b = T.base(l); if (x.v !== 'be' && b && b.b === x.v) { if (verbo) aux.push(verbo); verbo = w; } else if (AUX.test(w) || /^(i'm|you're|he's|she's|it's|we're|they're|i've|you've|we've|they've|i'll|you'll|he'll|she'll|it'll|we'll|they'll)$/i.test(w)) aux.push(w); });
    if (x.v === 'be') { verbo = aux.filter(function (a) { return /^(am|is|are|was|were|isn't|aren't|wasn't|weren't|been|be)$/i.test(a); }).pop() || aux.pop() || null; aux = aux.filter(function (a) { return a !== verbo; });
      var rp = x.r.trim().split(' '), pb = rp[0] && T.base(low(rp[0])); if (verbo && pb && !x.preg && low(rp[0]) === pb.pp && low(rp[0]) !== pb.b && T.esForma(low(rp[0]), 'pp') && (/^by$/.test(rp[1] || '') || !/^(tired|bored|interested|married|excited|worried|closed|lost|gone|done|used)$/.test(low(rp[0])))) return { x: x, sujeto: x.s, aux: aux.concat([verbo]), verbo: rp[0], base: pb.b, resto: rp.slice(1).join(' '), pasiva: true }; }
    return { x: x, sujeto: x.s, aux: aux, verbo: verbo, base: x.v, resto: x.r.trim() };
  }
  var TQ = { ps: 'habla de rutinas, hechos o estados', pc: 'habla de algo que ocurre ahora o en este periodo', past: 'habla de algo que ya terminó', pastc: 'habla de algo que estaba en curso en un momento del pasado', pp: 'conecta el pasado con el presente', ppast: 'habla de algo anterior a otro momento del pasado', ppc: 'habla de algo que empezó antes y sigue, o que acaba de terminar', ppastc: 'habla de algo que llevaba tiempo ocurriendo en el pasado', will: 'habla del futuro', goingto: 'habla de un plan o de algo que se ve venir', futc: 'habla de algo que estará en curso', futp: 'habla de algo que ya habrá terminado', futpc: 'mide cuánto tiempo llevará ocurriendo algo' };
  function describe(f, solo) {
    var p = partes(f); if (!p || !p.verbo) return null; var TN = CP()._int.TN, x = p.x, l = [];
    var nom = x.t === 'modal' ? 'un verbo modal (' + x.m + ') + verbo en su forma base' : TN[x.t], est = { frase: f, verbo: x.v, tiempo: x.t, porque: CP()._int.porque ? CP()._int.porque(x) : null };
    if (p.pasiva) nom += ', en voz pasiva'; var bv = p.pasiva ? p.base : x.v;
    if (solo === 'sujeto') return { r: R('El sujeto es «' + p.sujeto + '»: ' + (p.pasiva ? 'quien recibe la acción de ' + bv + '.' : x.v === 'be' ? 'de quien se dice algo.' : 'quien hace la acción de ' + x.v + '.')), est: est };
    if (solo === 'verbo') return { r: R('El verbo principal es «' + p.verbo + '»' + (low(p.verbo) !== bv ? ', una forma de ' + (bv === 'be' ? 'to be' : bv) : '') + '.' + (p.aux.length ? ' «' + p.aux.join(' ') + '» ' + (p.aux.length > 1 ? 'son los auxiliares.' : 'es el auxiliar.') : '')), est: est };
    if (solo === 'tiempo') return { r: R('Está en ' + nom + (TQ[x.t] ? ': ' + TQ[x.t] : '') + '.' + (est.porque ? ' ' + est.porque : '')), est: est };
    l.push('sujeto: ' + p.sujeto); if (p.aux.length) l.push((p.aux.length > 1 ? 'auxiliares: ' : 'auxiliar: ') + p.aux.join(' ')); l.push('verbo: ' + p.verbo + (low(p.verbo) !== bv ? ' (de ' + (bv === 'be' ? 'to be' : bv) + ')' : '')); if (x.adv) l.push('adverbio: ' + x.adv); if (p.resto) l.push('lo que completa la idea: ' + p.resto);
    return { r: R('«' + f + '» por partes. ' + cap(l.join('; ')) + '. Está en ' + nom + (TQ[x.t] ? ' y ' + TQ[x.t] : '') + '.' + (x.preg ? ' Es una pregunta.' : x.neg ? ' Es negativa.' : '')), est: est };
  }
  function funcion(w, f) {   // «¿qué función cumple does en Does he work here?»
    var p = partes(f); if (!p) return null; var l = low(w), x = p.x, t = null;
    if (p.aux.some(function (a) { return low(a) === l; })) t = /^(do|does|did|don't|doesn't|didn't)$/.test(l) ? 'es el auxiliar: ' + (x.neg ? 'sirve para negar' : 'sirve para hacer la pregunta') + ' y marca ' + (/^did/.test(l) ? 'el pasado' : 'el presente' + (/^does/.test(l) ? ' con he, she, it' : '')) + '. Por eso ' + x.v + ' queda en su forma base' : /^(can|could|should|would|must|may|might)/.test(l) ? 'es un verbo modal: matiza la acción y el verbo que sigue va en su forma base' : l === 'will' || l === "won't" ? 'es el auxiliar del futuro' : /^(have|has|had)/.test(l) ? 'es el auxiliar de los tiempos perfectos: acompaña al participio' : 'es un auxiliar: ayuda a formar el ' + CP()._int.TN[x.t];
    else if (low(p.verbo) === l) t = 'es el verbo principal'; else if ((' ' + low(p.sujeto) + ' ').indexOf(' ' + l + ' ') >= 0) t = 'forma parte del sujeto (' + p.sujeto + ')'; else if ((' ' + low(p.resto) + ' ').indexOf(' ' + l + ' ') >= 0) t = 'forma parte de lo que completa la idea (' + p.resto + ')';
    return t ? { r: R('Ahí «' + w + '» ' + t + '.'), est: { frase: f, verbo: x.v, tiempo: x.t } } : null;
  }
  var CLASES = [['pronombre', 'i you he she it we they me him us them mine yours hers ours theirs myself yourself himself herself itself ourselves themselves somebody someone anybody anyone nobody everybody everyone something anything nothing everything'], ['preposición', 'in on at of from with by for about into onto under over between among through during without against toward towards behind beside near across along around'], ['conjunción', 'and but or because although though unless while if whereas'], ['adverbio', 'very too always never often sometimes usually already yet still soon here there now then well just also again maybe perhaps almost quite rather ever today tomorrow yesterday'], ['determinante', 'a an the this that these those my your his her its our their some any every each no'], ['verbo modal', 'can could may might must shall should will would'], ['palabra de pregunta', 'what where when why who whom whose which how']];
  function tipoPalabra(w) {
    var l = low(w), t = [], T = I(); CLASES.forEach(function (c) { if ((' ' + c[1] + ' ').indexOf(' ' + l + ' ') >= 0) t.push(c[0]); });
    if (!t.length) {
      if (/[a-z]{3,}ly$/.test(l) && !/^(friendly|lovely|lonely|ugly|silly|early|daily|weekly|only|family|july|reply|apply|supply|fly|holy|elderly|likely|lively)$/.test(l)) t.push('adverbio'); if (/^(friendly|lovely|lonely|ugly|silly|elderly|lively)$/.test(l)) t.push('adjetivo');
      var tr = root.RisoTraductor; if (tr && tr.esAdjetivo && tr.esAdjetivo(l)) t.push('adjetivo'); if (T.base(l) && T.esBase(l)) t.push('verbo');
      if (/(tion|sion|ness|ment|ship|hood|ity)$/.test(l) && l.length > 5 && !/^(mention|question|position)$/.test(l) || tr && tr.esSustantivo && tr.esSustantivo(l)) t.push('sustantivo'); if (/(ful|less|ous|able|ible)$/.test(l) && l.length > 5 && t.indexOf('adjetivo') < 0) t.push('adjetivo');
      var b = !t.length && T.base(l); if (b) t.push(l === b.g ? 'verbo en -ing (de ' + b.b + ')' : l === b.s ? 'verbo en presente con he, she, it (de ' + b.b + ')' : l === b.p && l === b.pp ? 'pasado y participio de ' + b.b : l === b.p ? 'pasado de ' + b.b : 'participio de ' + b.b);
    }
    if (!t.length) return null; var fr = t.length > 1 ? '«' + cap(l) + '» puede ser ' + t.slice(0, 2).join(' o ') + ', según la oración.' : '«' + cap(l) + '» es ' + (/^(pasado|verbo en)/.test(t[0]) ? '' : /^(preposici|conjunci|palabra)/.test(t[0]) ? 'una ' : 'un ') + t[0] + '.';
    return { r: R(fr + (t[0] === 'adverbio' && /ly$/.test(l) ? ' Dice cómo se hace algo.' : '')), est: {} };
  }

  // ---------- 4. Pasiva, plural y cambio de sujeto ----------
  var OBJ = { me: 'I', him: 'he', her: 'she', us: 'we', them: 'they', it: 'it', you: 'you' }, SUJ = { i: 'me', he: 'him', she: 'her', we: 'us', they: 'them', it: 'it', you: 'you' };
  var SIN_PASIVA = /^(be|have|go|come|arrive|sleep|die|happen|live|fit|lack|cost|become|seem|look|work|run|walk|travel|swim|dance|want|like|need|rain|sit|stand|stay|fall|wait|listen|talk|smile|laugh|cry|get|let|resemble)$/;
  // Algunos verbos no llevan objeto directo, pero con su preposición sí forman pasiva: They laughed at him, He was laughed at.
  var CON_PREP = { laugh: 'at', look: 'at|after|for', listen: 'to', talk: 'about|to', speak: 'to|about', deal: 'with', pay: 'for', rely: 'on', think: 'about', care: 'for', ask: 'for' };
  var DOS_USOS = /^(run|walk|work|stand|smell|sing|dance)$/;   // tienen también un uso con objeto: She runs the company
  function pasiva(f) {
    var x = CP().analizar(f), T = I(); if (!x) return null;
    var no = function (t) { return { r: R(t), est: { frase: f, verbo: x.v } }; };
    if (/ by /.test(' ' + x.r) && T.esForma(x.r.trim().split(' ')[0], 'pp') && x.v === 'be') return no('Esa oración ya está en voz pasiva: be + participio.');
    var cp = CON_PREP[x.v], mp = cp && new RegExp('^ (' + cp + ') (.+)$').exec(x.r), prep = ''; if (mp) { prep = ' ' + mp[1]; x = JSON.parse(JSON.stringify(x)); x.r = ' ' + mp[2]; }
    var dos = DOS_USOS.test(x.v) && /^ (?:the|my|your|his|her|our|their|this|that|a|an) /.test(x.r) && !/\b(way|distance|miles?|line|hours?|day|night|while|bit|lot|race|marathon)\b/.test(x.r);
    if (!prep && !dos && SIN_PASIVA.test(x.v) && /^ (?:in|on|at|to|for|with|from|about|into|over|by) /.test(x.r)) return no('Lo normal es no pasar esa oración a pasiva, porque ' + (x.v === 'be' ? 'to be' : x.v) + ' no lleva aquí un objeto directo. Algunos verbos con preposición sí la admiten y la conservan: They laughed at him, He was laughed at.');
    if ((!prep && !dos && SIN_PASIVA.test(x.v)) || !x.r.trim()) return no('«' + cap(f.replace(/[.?!]+$/, '')) + '» no se pasa a pasiva: ' + (x.v === 'be' ? 'to be' : x.v) + ' no lleva aquí un objeto que reciba la acción.');
    var m = /^ (me|him|her|us|them|it|you|(?:(?:a|an|the|my|your|his|her|our|their|this|that|these|those|some|two|three|many|every) )?(?:[a-z'-]+ )??[a-z'-]+)((?: (?:in|on|at|to|for|with|from|every|yesterday|today|tomorrow|last|next|this|now|after|before|quickly|carefully|well)\b.*)?)$/i.exec(x.r); if (!m || /ly$/.test(m[1])) return null;
    var o = m[1], cola = m[2] || '', pr = OBJ[low(o)], s = pr || cap(o), ult = low(o.split(' ').pop()), pl = pr ? /^(we|they|you)$/.test(pr) : /^(these|those|many|two|three)\b/i.test(o) || /^(people|children|men|women|feet|teeth|mice)$/.test(ult) || (/[^su]s$/.test(ult) && !/^(news|glass|bus|class|dress|boss)$/.test(ult));
    var pp = T.base(x.v).pp + prep, y = { s: s, v: 'be', t: x.t, m: x.m, neg: x.neg, preg: false, adv: x.adv, r: ' ' + pp }; if (/^(ppc|ppastc|futc|futpc)$/.test(x.t) || x.preg) return null;
    var be = { ps: pl ? 'are' : s === 'I' ? 'am' : 'is', past: pl || s === 'you' ? 'were' : 'was' }, h = pl || s === 'I' || s === 'you' ? 'have' : 'has', nt = x.neg, w;
    if (s === 'you') { be.ps = 'are'; }
    switch (x.t) { case 'ps': w = be.ps + (nt ? ' not' : ''); break; case 'past': w = be.past + (nt ? ' not' : ''); break; case 'pc': w = be.ps + (nt ? ' not' : '') + ' being'; break; case 'pastc': w = be.past + (nt ? ' not' : '') + ' being'; break; case 'pp': w = h + (nt ? ' not' : '') + ' been'; break; case 'ppast': w = 'had' + (nt ? ' not' : '') + ' been'; break; case 'will': w = 'will' + (nt ? ' not' : '') + ' be'; break; case 'goingto': w = be.ps + (nt ? ' not' : '') + ' going to be'; break; case 'modal': w = x.m + (nt ? (x.m === 'can' ? 'not' : ' not') : '') + ' be'; break; default: return null; }
    var ag = SUJ[low(x.s)], por = /^(they|someone|somebody|people)$/i.test(x.s) ? '' : ' by ' + (ag || x.s.replace(/^(The|My|Your|His|Her|Our|Their|A|An|This|That)\b/, function (d) { return d.toLowerCase(); }));
    var out = cap(s) + ' ' + w + (x.adv ? ' ' + x.adv : '') + ' ' + pp + por + cola + '.';
    return { r: R('En pasiva: «' + out + '» Lo que recibía la acción (' + o + ') pasa a ser el sujeto, y el verbo queda como be + participio: ' + w + ' ' + pp + '.' + (prep ? ' El verbo conserva su preposición: ' + pp + '.' : '') + (por ? ' El by solo se deja si importa quién lo hizo.' : ''), { correcta: out, tema: 'voz-pasiva' }), est: { frase: out, verbo: x.v } };
  }
  function plural1(w) { var t = root.RisoTutor && root.RisoTutor._int, IR = { child: 'children', person: 'people', man: 'men', woman: 'women', foot: 'feet', tooth: 'teeth', mouse: 'mice', wife: 'wives', knife: 'knives', life: 'lives', leaf: 'leaves', fish: 'fish', sheep: 'sheep' }; void t; return IR[w] || (/[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : /(s|sh|ch|x|z)$/.test(w) || /^(tomato|potato|hero)$/.test(w) ? w + 'es' : w + 's'); }
  function aPlural(f) {
    var x = CP().analizar(f); if (!x) return null; var s = low(x.s), ns = { i: 'We', he: 'They', she: 'They', it: 'They', you: 'You' }[s], y = JSON.parse(JSON.stringify(x));
    if (!ns) { var m = /^(the|my|your|his|her|our|their|this|that|a|an) ((?:[a-z]+ )*)([a-z]+)$/i.exec(x.s); if (!m || !I().tercera(x.s)) return null; var d = { 'this': 'these', that: 'those', a: '', an: '' }[low(m[1])]; ns = cap(((d === undefined ? low(m[1]) : d) + ' ' + m[2] + plural1(low(m[3]))).trim()); }
    y.s = ns; if (x.v === 'be') { var mr = /^ (a|an) ((?:[a-z]+ )*)([a-z]+)$/.exec(x.r); if (mr) y.r = ' ' + mr[2] + plural1(mr[3]); }
    var out = CP().armar(y); if (!out || low(out) === low(f)) return null; out = cap(out);
    return { r: R('En plural: «' + out + '» Cambian el sujeto (' + x.s + ', ' + (/^(We|They|You)$/.test(ns) ? ns.toLowerCase() : low(ns)) + ') y el verbo, que tiene que concordar con él.', { correcta: out }), est: { frase: out, verbo: x.v, tiempo: x.t } };
  }

  // ---------- 5. Quiere practicar ----------
  // Riso no tiene ejercicios propios (decisión de Leo, 22 dic 2026): reconoce el tema y lleva a los ejercicios y cursos que ya existen.
  // Tema del sitio según las palabras que nombra, el concepto o el tiempo verbal del que se venía hablando.
  var PALABRAS = [['much-many', /\bmuch\b|\bmany\b/], ['a-an', /\ba (?:y|o|and) an\b|\ban\b/], ['was-were', /\bwas\b|\bwere\b/], ['do-does', /\bdo\b|\bdoes\b/], ['verbo-have', /\bhave (?:y|o|and) has\b|\bhas\b/], ['say-vs-tell', /\bsay\b|\btell\b/], ['since-for', /\bsince\b/], ['this-that', /\bthis\b|\bthese\b/], ['to-be-presente', /\bis\b|\bare\b|\bto be\b|\bam\b/], ['pasado-regulares', /\bdid\b/]];
  var DE_CONCEPTO = { 's-tercera': 'presente-simple', 'es-ies': 'presente-simple', did: 'pasado-regulares', ing: 'presente-continuo', 'pasado-general': 'pasado-regulares', 'ed-regulares': 'pasado-regulares', 'futuro-general': 'will-going-to', participio: 'present-perfect-vs-past' };
  var DE_TIEMPO = { ps: 'presente-simple', pc: 'presente-continuo', past: 'pasado-regulares', pastc: 'pasado-continuo', pp: 'present-perfect-vs-past', ppast: 'past-perfect', will: 'will-going-to', goingto: 'will-going-to' };
  var VERBOS = ['work', 'study', 'eat', 'go', 'buy', 'cook', 'watch', 'play', 'read', 'write', 'drink', 'take', 'travel', 'open', 'clean', 'visit', 'wash', 'walk'];
  function queTiempo(m, est) { var t = est && est.tiempo; return t && CP()._int.TN[t] && t !== 'modal' ? t : { 'presente-simple': 'ps', 'presente-continuo': 'pc', 'pasado-regulares': 'past', 'pasado-irregulares': 'past', 'pasado-continuo': 'pastc', 'present-perfect-vs-past': 'pp', 'past-perfect': 'ppast', 'will-going-to': 'goingto' }[(est && est.tema) || ''] || { 's-tercera': 'ps', did: 'past', ing: 'pc', 'pasado-general': 'past', 'futuro-general': 'goingto', participio: 'pp', 'es-ies': 'ps' }[(est && est.concepto) || ''] || null; }
  function pidePractica(n, m, est) {
    if (!/\b(ejercicios?|practi\w*|pregunta(?:me)?|pon(?:me|er)? a prueba|quiz|examiname|hazme una|reto)\b/.test(n) || /\b(gratis|cuantos|cuantas|limite|donde|curso|errores|test de|toefl|ielts|toeic|listening|speaking|writing|reading|vocabulario|lectura|escritura|pagina|al dia|por dia|diarios|como (?:hago|se hace)|seguir practicando|mas ejercicios|there|ese verbo|este verbo|con \w+ en)\b/.test(n)) return null;
    if (/\b(?:negativ|interrogativ)\w*\b/.test(n) && !/\bejercicios?\b/.test(n)) return null;
    if (!/^(?:y |ahora |ok |bueno |entonces )*(?:quiero |me gustaria |puedes |podrias )?(?:hazme|haz|hacer|ponme|poner|pon|dame|darme|preguntame|examiname|otro|un|una|hagamos|ejercicios?)\b/.test(n)) return null;
    var por = function (txt) { var h = PALABRAS.filter(function (k) { return k[1].test(txt); })[0]; return h ? h[0] : null; }, o = CP()._int.opsDe(n);
    var t = por(n) || DE_TIEMPO[tiempoDe(n) || ''] || (o && o.t && DE_TIEMPO[o.t]) || null, eso = !/\b(de|del|sobre|con) (?!eso|esto|ese|este|lo mismo|practica)[a-z]/.test(n);
    if (!t && !eso) return null;   // nombra otro tema: lo busca el motor
    if (!t && est) t = est.tema || DE_CONCEPTO[est.concepto || ''] || DE_TIEMPO[queTiempo(m, est) || ''] || null;
    if (!t && m.pila[0]) t = por(low(m.pila[0].q));
    return { practicar: t };
  }

  // ---------- 6. Ejemplos con el trabajo del alumno ----------
  // verbo | complemento | yo | ella | yo pasado | ella pasado | ellos pasado | gerundio | participio | infinitivo | complemento en español | raíz del futuro
  var OFICIOS = [
    [/\b(meser[oa]|camarer[oa]|restaurante|barista|cafeteria)\b/, 'en un restaurante', ['serve|the customers|atiendo|atiende|atendí|atendió|atendieron|atendiendo|atendido|atender|a los clientes', 'clean|the tables|limpio|limpia|limpié|limpió|limpiaron|limpiando|limpiado|limpiar|las mesas']],
    [/\b(cociner[oa]|chef|cocina)\b/, 'en la cocina', ['cook|the main dish|preparo|prepara|preparé|preparó|prepararon|preparando|preparado|preparar|el plato principal', 'cut|the vegetables|corto|corta|corté|cortó|cortaron|cortando|cortado|cortar|las verduras']],
    [/\b(call center|servicio al cliente|atencion al cliente|telefon\w*)\b/, 'en un call center', ['answer|the calls|contesto|contesta|contesté|contestó|contestaron|contestando|contestado|contestar|las llamadas', 'help|the customers|ayudo|ayuda|ayudé|ayudó|ayudaron|ayudando|ayudado|ayudar|a los clientes']],
    [/\b(vend\w*|ventas|tienda|comercio|almacen)\b/, 'en ventas', ['sell|new products|vendo|vende|vendí|vendió|vendieron|vendiendo|vendido|vender|productos nuevos', 'call|the customers|llamo|llama|llamé|llamó|llamaron|llamando|llamado|llamar|a los clientes']],
    [/\b(program\w*|desarroll\w*|software|sistemas|informatic\w*|ingenier\w*)\b/, 'en tecnología', ['write|code|escribo|escribe|escribí|escribió|escribieron|escribiendo|escrito|escribir|código', 'fix|the errors|corrijo|corrige|corregí|corrigió|corrigieron|corrigiendo|corregido|corregir|los errores']],
    [/\b(profesor\w*|maestr[oa]|docente|escuela|colegio)\b/, 'en la enseñanza', ['teach|a class|doy|da|di|dio|dieron|dando|dado|dar|una clase', 'prepare|the lesson|preparo|prepara|preparé|preparó|prepararon|preparando|preparado|preparar|la lección']],
    [/\b(enfermer[oa]|medic[oa]|doctor\w*|hospital|clinica|salud)\b/, 'en salud', ['help|the patients|ayudo|ayuda|ayudé|ayudó|ayudaron|ayudando|ayudado|ayudar|a los pacientes', 'check|the results|reviso|revisa|revisé|revisó|revisaron|revisando|revisado|revisar|los resultados']],
    [/\b(hotel|recepci\w*|turismo|camarista)\b/, 'en un hotel', ['welcome|the guests|recibo|recibe|recibí|recibió|recibieron|recibiendo|recibido|recibir|a los huéspedes', 'prepare|the rooms|preparo|prepara|preparé|preparó|prepararon|preparando|preparado|preparar|las habitaciones']],
    [/\b(chofer|conductor\w*|taxi\w*|uber|manejo|repartidor\w*|domicili\w*)\b/, 'al volante', ['drive|the truck|manejo|maneja|manejé|manejó|manejaron|manejando|manejado|manejar|el camión', 'deliver|the orders|entrego|entrega|entregué|entregó|entregaron|entregando|entregado|entregar|los pedidos']],
    [/\b(oficina|administrativ\w*|secretari\w*|contador\w*|contad\w*|banco|asistente|gerente|empresa)\b/, 'en la oficina', ['send|the reports|envío|envía|envié|envió|enviaron|enviando|enviado|enviar|los informes', 'organize|the meetings|organizo|organiza|organicé|organizó|organizaron|organizando|organizado|organizar|las reuniones']],
    [/\b(estudi\w*|universidad)\b/, 'en tus estudios', ['study|for the exam|estudio|estudia|estudié|estudió|estudiaron|estudiando|estudiado|estudiar|para el examen', 'read|the notes|leo|lee|leí|leyó|leyeron|leyendo|leído|leer|los apuntes']],
    [/\b(casa|hogar|ninera|mama|limpieza)\b/, 'en casa', ['clean|the kitchen|limpio|limpia|limpié|limpió|limpiaron|limpiando|limpiado|limpiar|la cocina', 'cook|dinner|preparo|prepara|preparé|preparó|prepararon|preparando|preparado|preparar|la cena']],
    [/\b(construccion|obra|albanil|carpinter\w*|electricista|mecanic\w*|taller|fabrica|operari\w*)\b/, 'en el taller', ['repair|the machine|reparo|repara|reparé|reparó|repararon|reparando|reparado|reparar|la máquina', 'use|the tools|uso|usa|usé|usó|usaron|usando|usado|usar|las herramientas']]
  ];
  function oficio(n) { return OFICIOS.filter(function (o) { return o[0].test(n); })[0] || null; }
  function conTrabajo(of, t, forma, k) {
    var V = CP()._int.V, out = [], S0 = ['I', 'she', 'they'];
    of[2].forEach(function (l, i) { var p = l.split('|'), id = p[0], antes = V[id]; V[id] = { c: p[1], yo: p[2], ella: p[3], yoP: p[4], ellaP: p[5], ellosP: p[6], g: p[7], pp: p[8], inf: p[9], es: p[10], fut: p[11] || p[9] }; try { var e = CP()._int.ejemplo(id, t || 'ps', S0[(k + i) % 3], forma || ''); if (e) out.push(e); } catch (x) {} if (antes) V[id] = antes; else delete V[id]; });
    return out;
  }

  // ---------- 7. Diálogos: los de las conversaciones guiadas ya publicadas ----------
  var SITUACION = [['cafeteria', /\b(cafe|cafeteria|coffee)\b/], ['restaurante', /\b(restaurant\w*|cena|mesero|comida|comer)\b/], ['hotel', /\bhotel\b/], ['aeropuerto', /\b(aeropuerto|migracion|vuelo|airport)\b/], ['compras', /\b(tienda|compra\w*|ropa|shopping|zapatos)\b/], ['direcciones', /\b(direccion\w*|calle|perdid[oa])\b/], ['farmacia', /\b(farmacia|medic\w*|doctor|enferm\w*)\b/], ['entrevista', /\b(entrevista|trabajo|interview)\b/], ['conocer', /\b(conocer|present\w*|amigos?|saludar\w*|small talk|fiesta)\b/], ['llamada', /\b(llamada|telefono|reunion|call center|cita)\b/]];
  function pideDialogo(n) { if (!/\b(dialogo|conversacion corta|conversacion de ejemplo|ejemplo de (?:un[ao] )?(?:conversacion|dialogo)|dialogue)\b/.test(n)) return null; var s = SITUACION.filter(function (x) { return x[1].test(n); })[0]; return { sit: s ? s[0] : null }; }
  function dialogo(sit) {   // necesita riso-guia.js
    var g = root.RisoGuia, l = g && g.GUIONES; if (!l) return null; var gu = l.filter(function (x) { return x.id === sit; })[0]; if (!gu) return null;
    var ls = gu.turnos.slice(0, 3).map(function (t) { var a = (t.opciones || []).filter(function (o) { return o.ok; })[0], b = a ? a.en : g.modeloDe ? g.modeloDe(t) : null; b = b && b.en ? b.en : b; return b ? [t.en, t.es, b] : null; }).filter(Boolean); if (ls.length < 2) return null;
    return { r: R('Un diálogo corto, «' + gu.titulo + '»:\n' + ls.map(function (x) { return 'A: ' + x[0] + ' (' + x[1] + ')\nB: ' + x[2]; }).join('\n') + '\nSi quieres, lo practicamos turno por turno.', { acciones: [{ label: 'Practicar esta conversación', enviar: 'practicar conversación de ' + gu.id }], articulo: gu.articulo, articuloTitulo: gu.articuloTitulo, lineas: ls.map(function (x) { return [x[0], x[1]]; }) }), est: {} };
  }

  // ---------- Dudas de la plataforma que no tenían respuesta propia ----------
  var AYUDA = [
    [/\b(sin (?:internet|conexion|datos|wifi)|offline)\b/, 'Inglés con Leo funciona en el navegador y necesita internet para abrir las lecciones y guardar tu avance. Si tus datos son limitados, usa wifi para las lecciones con audio.', []]
  ];
  var IGUAL = { alto: 'tall', bajo: 'short', grande: 'big', pequeno: 'small', viejo: 'old', joven: 'young', fuerte: 'strong', rapido: 'fast', lento: 'slow', inteligente: 'smart', bonito: 'pretty', hermoso: 'beautiful', guapo: 'good-looking', feliz: 'happy', triste: 'sad', cansado: 'tired', ocupado: 'busy', rico: 'rich', pobre: 'poor', amable: 'kind', simpatico: 'nice', divertido: 'funny', serio: 'serious', timido: 'shy', delgado: 'thin', bueno: 'good', famoso: 'famous', importante: 'important', perezoso: 'lazy' };
  function ayuda(n) { var a = AYUDA.filter(function (x) { return x[0].test(n); })[0]; return a && !/\b(como se dice|que significa|traduc\w*)\b/.test(n) ? { r: R(a[1], { acciones: a[2] }), est: null } : null; }

  // ---------- 8. Preguntas en inglés y varias dudas ----------
  function deIngles(n) {
    var m;
    if ((m = /^(?:when (?:do|should|can|to) (?:(?:i|we|you) )?use|explain when to use|how (?:do|to|can) (?:(?:i|we|you) )?use|explain how to use) (.+?)$/.exec(n))) return /^an?$|^a (?:and|or) an$/.test(m[1]) ? 'cuando se usa a y an' : 'cuando uso ' + m[1].replace(/^the (?=present|past|future|passive)/, '');
    if ((m = /^(?:what is|what's|whats|explain|tell me|can you explain)(?: me)? the difference between (.+?) and (.+?)$/.exec(n))) return 'diferencia entre ' + m[1] + ' y ' + m[2];
    if ((m = /^what does (.+?) mean$/.exec(n)) || (m = /^(?:what is|what's) the meaning of (.+?)$/.exec(n))) return 'que significa ' + m[1];
    if ((m = /^(?:what is|what's) the (past|past participle|plural|opposite) of (.+?)$/.exec(n))) return { past: 'pasado de ', 'past participle': 'participio de ', plural: 'plural de ', opposite: 'antonimo de ' }[m[1]] + m[2];
    if ((m = /^(?:can you |please )?(?:explain|teach me)(?: me)? (?:the )?(.+?)$/.exec(n)) && !/\b(to me|again|more)\b/.test(m[1])) return 'que es ' + m[1];
    return null;
  }
  var INT = '(?:como|que|cual|cuando|cuanto|cuantos|donde|por que|para que)';
  function dosDudas(n) {
    if (n.length > 200 || /["«:]/.test(n) || /\bdiferencia\b/.test(n)) return null;
    var m = new RegExp('^((?:' + INT + '|explicame|dime)\\b.{8,}?) (?:y|e|ademas|tambien|y (?:tambien|ademas|aparte)|y de paso) (' + INT + '\\b.{4,})$').exec(n); if (!m) return null; var a = m[1].trim(), b = m[2].trim();
    if (/^cuando\b/.test(a) && /^cuando\b/.test(b) || /^como\b/.test(b) && b.split(' ').length < 3 && !/^como (?:se )?(?:usa|dice|escribe|pronuncia)/.test(b) || a.split(' ').length < 3) return null;   // «cuando uso do y cuando does» es una comparación
    if (/^(?:que significa|que es|que quiere decir|como se dice)\b/.test(a) && /^(?:como|cuando|para que|donde) (?:se )?(?:usa|uso|sirve|pronuncia|escribe|va|dice)$/.test(b)) { var w = a.replace(/^(?:que significa|que es|que quiere decir|como se dice) (?:la palabra |el |la )?/, ''); b = (/pronuncia/.test(b) ? 'como se pronuncia ' : /escribe/.test(b) ? 'como se escribe ' : 'como se usa ') + w; }
    return [a, b];
  }

  // ---------- 9. Entrada ----------
  // Otra manera de decir lo mismo: solo se prueba cuando la primera lectura no dio una respuesta.
  function otraForma(q) {
    var n = low(G().descifrar(q)).replace(/[¿?¡!.]+/g, ' ').replace(/\s+/g, ' ').trim(), L = [], m, P = "([a-z][a-z']*(?: (?:been|to|of|have))?)"; if (!n || n.length > 120) return L; var pon = function (t) { if (t && t !== n && L.indexOf(t) < 0) L.push(t); };
    if ((m = new RegExp('^(?:cuando|como) (?:se )?(?:uso|usa|va|digo|pongo) ' + P + ' (?:y|o) (?:cuando|como) (?:(?:se )?(?:uso|usa|va|digo|pongo) )?' + P + '$').exec(n)) || (m = new RegExp('^' + P + ' (?:o|vs|versus) ' + P + '$').exec(n))) pon('diferencia entre ' + m[1] + ' y ' + m[2]);
    if ((m = /^\s*¿?\s*(?:se puede decir|puedo decir|se vale decir|es valido decir|es correcto decir|puedo usar|esta permitido decir)\s*:?\s*["«“]?([A-Za-z][A-Za-z' ,]{5,90})["»”]?\s*\??\s*$/i.exec(q)) && !ESP.test(m[1])) pon('esta bien "' + m[1].trim() + '"');
    if ((m = /^(?:es lo mismo |son iguales |significan? lo mismo )?([a-z' ]+?) (?:y|que|o) ([a-z' ]+?)(?: (?:significan|son|quieren decir|es|se usan)(?: (?:casi )?(?:lo mismo|iguales|igual))?)?$/.exec(n)) && /\b(lo mismo|iguales|igual)\b/.test(n) && !ESP.test(m[1] + ' ' + m[2])) pon('diferencia entre ' + m[1] + ' y ' + m[2]);
    if (/\b(como|que|cuando|cuanto|lo|la|si) ago\b/.test(n)) pon(n.replace(/ ago\b/, ' hago'));
    if (/\bapostrofo\b/.test(n)) pon(n.replace(/apostrofo/g, 'apostrofe')); if (/\b(?:doble|dos|dobles) ?-?(?:[bcdfglmnprst]\b|letras?\b|consonantes?\b)/.test(n) && /\b(cuando|por que|lleva|va|escrib\w*)\b/.test(n)) pon('cuando se duplica la consonante');
    if (/\bcuantificador\w*/.test(n)) pon('diferencia entre much y many');
    if (/\bigualdad\b/.test(n)) pon('como se usa as as'); if ((m = /\bplural de (?:la palabra |el |la )?([a-z]+)$/.exec(n))) pon('plural de ' + m[1]);
    if ((m = new RegExp('^(?:que onda con|que pasa con|que hay con|y que con|q onda con|para que es|explicame lo de|lo de|hablame de|ensename) (?:el |la |lo de |eso de )?' + P + '$').exec(n))) { pon('cuando uso ' + m[1]); pon('que es ' + m[1]); }
    if ((m = /^(.+?) (?:al|para|cuando me|antes de) (?:despedir\w*|despido|saludar\w*|saludo|llegar|irme|dormir)$/.exec(n)) && /^como (?:se )?(?:digo|dice)\b/.test(n)) pon(m[1]);
    if (/\bpasado de (?:los )?(?:verbos )?regulares\b/.test(n)) pon('como se forma el pasado de los verbos regulares con ed');
    return L.slice(0, 3);
  }
  // Un trozo de clase encontrado por parecido solo vale si habla de lo que se preguntó.
  var VACIAS = /^(cuando|donde|sirve\w*|final|pronuncia\w*|cuales|diferencia|explica\w*|ensen\w*|ingles|espanol|entre|sobre|frases?|oracion\w*|palabras?|verbos?|pregunt\w*|siempre|puedo|puede\w*|quiero|necesito|significa\w*|quiere|decir|llevan?|tienen?|existen?|funciona\w*|forma\w*|reglas?|gramatica|entiendo|aprender|hacer|hago|usar|usamos|usan|saber|mejor|manera\w*|forma\w*|dame|dime|ejemplos?|misma?|cosa|cosas|algun\w*|porque|tiempo|estoy|estas|tengo|hablar|digo|como|para|onda|leccion|clase|curso|teoria|tema|despues|antes|segun|cierto|verdad|questions?|grammar|english|futuro|pasado|presente|presento|presentar\w*)$/;
  function ajena(q, t) {
    var n = low(G().descifrar(q)).replace(/[^a-z' ]+/g, ' '), d = ' ' + low(t).replace(/[^a-z' ]+/g, ' ') + ' ', ws = n.split(/\s+/).filter(function (w) { return w.length >= 5 && !VACIAS.test(w); }), en = n.match(/\b(been|have|has|had|was|were|does|did|will|would|should|could|must|might|since|for|yet|already|still|just|ever|never|much|many|than|then|too|enough|either|neither|both|while|during|whose|whom|which|in|on|at|is|are|do|can|little|less|few|must|mustn't|don't)\b/g) || [];
    if (en.length && en.every(function (w) { return d.indexOf(' ' + w + ' ') >= 0; })) return false;
    return en.some(function (w) { return d.indexOf(' ' + w + ' ') < 0; }) || ws.length > 0 && !ws.some(function (w) { return d.indexOf(w.slice(0, Math.max(5, w.length - 3))) >= 0; });
  }
  var FUERA = /\b(ecuacion\w*|algebra|trigonometria|derivadas?|integrales|raiz cuadrada|fracciones|(?:tarea|examen|ejercicio) de (?:matematicas?|fisica|quimica|historia|biologia))\b/;

  var MF = /["«“]([^"»”]{3,120})["»”]/, OR1 = /(?::| en| de| esta| oracion| frase)\s+([A-Z][A-Za-z' ,-]{4,110}[.?!]?)\s*$/;
  function oracionDe(q) { var m = MF.exec(q) || /:\s*([A-Za-z][^:]{3,120})$/.exec(q) || OR1.exec(q); if (!m) return null; var f = m[1].trim(); if (!/^[A-Za-z' ,.?!-]+$/.test(f)) return null; if (!/[.?!]$/.test(f)) f += /^(do|does|did|is|are|was|were|can|will|have|has|should|could)\b/i.test(f) ? '?' : '.'; return cap(f); }
  // Devuelve { r, est } · { rehacer: pregunta, prefijo } · { dos: [a, b] } · { dialogo: id } · null (sigue el motor)
  var ESP = /[áéíóúñ¿¡]|\b(?:que|como|cual|cuando|porque|por|para|con|en|el|los|las|de|del|es|esta|estoy|estado|visto|tengo|hay|si|y|un|una|se|lo|mi|muy|yo|traduc\w*|significa|dice|ingles|sido|tenido|hecho|ido|dicho|aprendido|estudiado|bien|mal)\b/i, INICIO = /^(?:I|I'm|you|he|he's|she|she's|it|it's|we|we're|they|they're|my|the|his|her|our|their|this|these|those|do|does|did|is|are|was|were|can|has|have|there) /i;
  // Una oración escrita solo en inglés con un error claro: la revisa el corrector completo antes que cualquier regla suelta.
  function erronea(q) { q = String(q).trim(); if (!INICIO.test(q) || ESP.test(q) || !/^[A-Za-z' ,]{6,100}[.?!]?$/.test(q) || q.split(/\s+/).length < 3 || /\b(?:vs|or|and)\b/i.test(q) && q.split(/\s+/).length < 4 || /^(?:do|have|is|this|there|the) (?:and|or|vs)\b/i.test(q)) return null; return I().corregirFrase(q) ? 'esta bien "' + q + '"' : null; }
  // Lo que se da por bien dicho pasa por el corrector: si aún tiene un error, se responde con la corrección completa.
  function revisar(res) { var m = res && res.r && /^Casi\b/.test(res.r.texto || '') && /Bien dicha: «([^»]{5,120})»/.exec(res.r.texto), c = m && I().corregirFrase(m[1]); if (c && low(c.correcta) !== low(m[1])) { res.r.texto = 'Casi. Lo correcto es «' + c.correcta + '» ' + c.razones.slice(0, 2).join(' '); res.r.correcta = c.correcta; } return res; }
  // «Dame otro ejemplo» cuando el sitio no tiene más: se arman con el tiempo de la última oración.
  function ejemplosDe(est, m) {
    var x = est && est.frase && CP().analizar(est.frase); if (!x || !CP()._int.TN[x.t] || x.t === 'modal' || x.v === 'be') return null; var V = CP()._int.V, k = m.vueltas++, vs = V[x.v] ? [x.v].concat(VERBOS) : VERBOS;
    var L = ['she', 'they'].map(function (s, i) { return CP()._int.ejemplo(i === 0 && V[x.v] ? x.v : pick(vs, k + i + 1), x.t, s, x.preg ? 'preg' : x.neg ? 'neg' : ''); }).filter(function (e) { return e && low(e[0]) !== low(est.frase); });
    return L.length ? { r: R('Más ejemplos en ' + CP()._int.TN[x.t] + ':', { ej: L }), est: { frase: est.frase, verbo: x.v, tiempo: x.t, porque: est.porque || null } } : null;
  }
  // Frases de todos los días que se entienden enteras, no palabra por palabra. Además se buscan las oraciones ya traducidas del sitio.
  var FRASES = "what is your name|¿cómo te llamas?;what's your name|¿cómo te llamas?;where are you from|¿de dónde eres?;how old are you|¿cuántos años tienes?;how are you|¿cómo estás?;how are you doing|¿cómo te va?;how is it going|¿cómo va todo?;how's it going|¿cómo va todo?;what's up|¿qué tal?;what do you do|¿a qué te dedicas?;what are you doing|¿qué estás haciendo?;where do you live|¿dónde vives?;how much is it|¿cuánto cuesta?;how much does it cost|¿cuánto cuesta?;can you help me|¿me puedes ayudar?;could you help me|¿me podrías ayudar?;what does it mean|¿qué significa?;what does that mean|¿qué significa eso?;do you speak english|¿hablas inglés?;do you speak spanish|¿hablas español?;i don't understand|no entiendo;i don't know|no sé;see you tomorrow|nos vemos mañana;see you later|nos vemos luego;long time no see|¡cuánto tiempo sin verte!;take care|cuídate;have a nice day|que tengas un buen día;thank you very much|muchas gracias;you are welcome|de nada;you're welcome|de nada;excuse me|disculpe;i'm sorry|lo siento;never mind|no importa, olvídalo;what time is it|¿qué hora es?;are you ready|¿estás listo o lista?;i love you|te amo, te quiero;i miss you|te extraño;let me know|avísame;hurry up|apúrate;come here|ven aquí;what happened|¿qué pasó?;are you ok|¿estás bien?;are you okay|¿estás bien?;where is the bathroom|¿dónde está el baño?".split(';').map(function (f) { return f.split('|'); }), IDX = null;
  function llana(t) { return low(t).replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function frase(q) {
    var m = /^(?:que (?:significa|quiere decir|es)|traduc\w*(?: al espanol)?|significado de|como se traduce|en espanol)\s*:?\s*["«“]?([a-z][^"»”]{4,110})["»”]?(?: (?:al|en) espanol)?$/i.exec(low(q).replace(/[¿?]+\s*$/, '').replace(/^¿/, '')), t = llana(m ? m[1] : q); if (t.split(' ').length < 2 || ESP.test(t)) return null;
    if (!IDX) { IDX = {}; (root.RISO_EJEMPLOS || []).forEach(function (e) { if (!/ejemplo\)/.test(e[1])) IDX[llana(e[0])] = e; }); FRASES.forEach(function (f) { IDX[f[0]] = f; }); }
    var e = IDX[t]; return e ? { r: R('«' + cap(e[0].replace(/\.$/, '')) + '» significa «' + cap(e[1].replace(/\.$/, '')).replace(/^([¿¡])(.)/, function (x, a, b) { return a + b.toUpperCase(); }) + '».'), est: CP().analizar(e[0]) ? { frase: cap(e[0]) } : null } : null;
  }
  function enIngles(q) { return !ESP.test(q) && q.split(/\s+/).length > 2 && /\b(?:the|is|are|am|you|your|my|do|does|what|where|how|when|i|we|he|she|they|it)\b/i.test(q); }
  function suelta(q) { q = String(q).trim(); if (!/^(?:I|you|he|she|it|we|they|my|the|his|her|our|this|that|do|does|did|is|are|can) [a-z' ,]{3,90}[.?!]?$/i.test(q) || q.split(/\s+/).length < 3 || !CP().analizar(q)) return null; return 'esta bien "' + q + '"'; }
  var TIEMPOS = [['ppastc', /past perfect continuous|pasado perfecto continuo/], ['ppc', /present perfect continuous|presente perfecto continuo/], ['futpc', /future perfect continuous|futuro perfecto continuo/], ['futp', /future perfect|futuro perfecto/], ['futc', /future continuous|futuro continuo/], ['ppast', /past perfect|pasado perfecto|pluscuamperfecto/], ['pp', /present perfect|presente perfecto/], ['pastc', /past continuous|past progressive|pasado continuo/], ['pc', /present continuous|present progressive|presente continuo|presente progresivo/], ['past', /past simple|simple past|pasado simple/], ['ps', /present simple|simple present|presente simple/]];
  function tiempoDe(n) { var h = TIEMPOS.filter(function (t) { return t[1].test(n); })[0]; return h ? h[0] : null; }
  // El mismo tiempo dicho más simple: para qué sirve, la forma en tres oraciones y sin la tabla completa.
  function masSimple(t, k) {
    var N = CP()._int.TN[t]; if (!N || !TQ[t]) return null; var L = ['I', 'she', 'they'].map(function (s, i) { return CP()._int.ejemplo(pick(['work', 'study', 'cook', 'clean', 'visit'], k + i), t, s, ''); }).filter(Boolean); if (!L.length) return null;
    var p = partes(L[1] ? L[1][0] : L[0][0]); return { r: R('Más simple: el ' + N + ' ' + TQ[t] + '. Mira estas tres y fíjate en ' + (p && p.aux.length ? 'lo que va antes del verbo y en cómo termina el verbo' : 'cómo cambia el verbo') + ':', { ej: L }), est: { frase: L[0][0], tiempo: t, porque: null } };
  }
  function antes(q0, m, est, tc) {
    if (!root.RisoComprende || !root.RisoGramatica) return null;
    var x0; if ((x0 = erronea(q0))) return { rehacer: x0, prefijo: '' };
    var q = G().descifrar(q0), n = low(q).replace(/[¿?¡!.]+/g, ' ').replace(/\s+/g, ' ').trim(), x; if (!n || n.length > 240) return null;
    if (m.semilla != null) { actual = m; apuntar(n, m); }
    // La meta dicha como respuesta corta: «es para un call center»
    if ((x = /^(?:(?:lo (?:necesito|quiero)|es|seria|mi (?:meta|objetivo) es) )(?:para )?(.{3,60})$/.exec(n)) && /\bpara\b|\bmi (?:meta|objetivo)\b/.test(n) && CP()._int.METAS.some(function (y) { return y[0].test(x[1]); }) && !NO_META.test(n)) return { rehacer: 'quiero ingles para ' + x[1], prefijo: '' };
    var ses = sesion(m); if ((ses.meta || ses.nivel) && PIDE_REC.test(n)) return { rehacer: 'que me recomiendas', prefijo: '' };
    // Seguimientos de lo que Riso contó con el perfil: «por qué», «y después», «y la otra»
    if (/^(?:personal-)?(?:fallas|recomendar|avance|siguiente|falta|despues|dificultades|segunda|porque-rec|porque-fallo)$/.test(m.ult)) {
      if (/^(?:y |pero )?por que(?: (?:eso|ese|esa|ese curso|ese tema|me recomiendas eso))?$/.test(n)) return { rehacer: /segunda|despues/.test(m.ult) && m.temaUlt ? 'por que fallo en ' + m.temaUlt : /fallas|dificultades/.test(m.ult) ? 'por que fallo tanto' : 'por que me recomiendas eso', prefijo: '' };
      if (/^(?:y |ok |listo )*(?:despues|luego|que mas|y despues que|que sigue|despues que(?: hago)?|que hago despues|(?:la|el|lo) (?:otr[oa]|segund[oa]|siguiente))$/.test(n)) return { rehacer: /fallas|dificultades|porque-fallo/.test(m.ult) ? 'que otro tema me cuesta' : 'que hago despues de eso', prefijo: '' };
    }
    // «y la otra» después de comparar dos palabras; «y otro» después de un ejemplo
    if ((x = /\bdiferencia (?:entre|de) ([a-z' ]+?) y ([a-z' ]+)$/.exec(n))) m.par = { w: [x[1], x[2]], k: 0, t: m.turno, vistos: [] };
    else if (m.par && m.turno - m.par.t <= 4 && /\b(diferencia|otr[oa]|ejemplos?|entend\w*|entiendo)\b/.test(low(m.ultima || ''))) {
      if (/^(?:y )?(?:(?:la|el) )?otr[oa]$/.test(n) && !/\bejemplo\b/.test(low(m.ultima || ''))) return { rehacer: 'cuando se usa ' + m.par.w[1], prefijo: '' };
      if (/^(?:y )?(?:la|el) otr[oa]$/.test(n) && (x = ejemploPar(m))) return x;
      if (!(est && est.concepto) && /^(?:y )?(?:(?:dame |quiero )?(?:otro|un|mas) ejemplos?(?: mas)?|otro)$/.test(n) && (x = ejemploPar(m))) return x;
    }
    if (/^(?:y )?otro(?: mas)?$/.test(n) && /\bejemplo/.test(low(m.ultima || '')) && !(est && (est.concepto || est.pide))) return { rehacer: 'otro ejemplo', prefijo: '' };
    if (m.trabajo && /^(?:y )?(?:dame |quiero |muestrame )?(?:un |unos )?ejemplos?$/.test(n) && !(est && (est.concepto || est.frase || est.tema || est.pide || est.verbo))) { x = conTrabajo(m.trabajo, 'ps', '', m.vueltas++); if (x.length) return { r: R('Con tu trabajo ' + m.trabajo[1] + ', en ' + CP()._int.TN.ps + ':', { ej: x }), est: { frase: x[0][0], tiempo: 'ps', concepto: null, ej: 0, porque: null } }; }
    // Más de lo mismo
    if (/^(?:y )?(?:dime mas|mas detalles?|mas|sigue|continua|cuentame mas|amplia\w*|explicame mas|la explicacion completa|quiero saber mas|algo mas)$/.test(n)) { if (m.resto) { x = m.resto; m.resto = null; return { r: R(x.t, { tema: x.tema || null, completa: true }), est: est || {} }; } }
    // Otra manera de explicar un tiempo verbal
    if (/\b(?:mas (?:facil|simple|sencillo|corto)|otra (?:manera|forma)|otras palabras|no (?:te |le |lo )?ent(?:end|iend)\w*)\b/.test(n) && n.split(' ').length <= 9 && !(est && (est.concepto || est.porque)) && !/\b(decir|dice|digo|diferencia|cuando|como)\b/.test(n)) { var tq = { 'presente-simple': 'ps', 'presente-continuo': 'pc', 'pasado-simple': 'past', 'pasado-continuo': 'pastc', 'presente-perfecto': 'pp', 'pasado-perfecto': 'ppast' }, idt = tc && (tc.id || tc.tiempo || tc.clave || tc); x = masSimple(TQ[idt] ? idt : tq[idt] || queTiempo(m, est), m.vueltas++); if (x) return x; }
    if ((x = /^(?:que (?:es|significa) |explicame )?((?:should|could|would|must|might|may)(?:n't| not)? have)$/.exec(n))) return { rehacer: 'cuando se usa ' + x[1], prefijo: '' };
    if (/^(?:y )?(?:cuando|como|donde) (?:se (?:usa|pone)|(?:lo |la )?uso|va|pongo|(?:se )?escribe) (?:la |el )?an?$/.test(n)) return { rehacer: 'cuando se usa a y an', prefijo: '' };
    if (/^(?:y )?(?:por que|cuando|para que) (?:lleva|va|se (?:pone|usa)|le pongo|termina en|sirve)(?: con| el| en)? -?ing(?: al verbo)?$/.test(n) && !(est && /ing\b/.test(est.frase || ''))) return { rehacer: 'cuando se usa el ing', prefijo: '' };
    if (/\bfacil|\bsimple(?:mente)?$|\bsencill/.test(n) && /\b(explica\w*|entiendo|ensena\w*)\b/.test(n) && (x = tiempoDe(n)) && !/\b(diferencia|entre|y)\b/.test(n)) { x = masSimple(x, m.vueltas++); if (x) return x; }
    // Volver
    if (/\b(?:volvamos|volver|regres\w*|vuelve|volviendo|retomemos)\b.*\b(?:anterior|antes|otro tema|al tema|primero)\b|^(?:el )?tema anterior$/.test(n)) { if (m.pila.length > 1) { x = m.pila[1]; m.pila.splice(0, 1); return { rehacer: x.q, prefijo: 'Volvemos a eso. ' }; } return m.pila.length ? { rehacer: m.pila[0].q, prefijo: 'Seguimos con lo que veíamos. ' } : null; }
    // Traducir un ejemplo ya mostrado
    var ord = /\b(?:traduc\w*|que significa|en espanol|que quiere decir)\b/.test(n) && /\b(primer[oa]?|segund[oa]|tercer[oa]?|cuart[oa]|ultim[oa]|ese|esa|este|esta|el) ?(ejemplo|oracion|frase|primero|segundo|tercero|ultimo)?\b/.exec(n);
    if (ord && m.ejs.length && /\b(ejemplo|oracion|frase|primer[oa]|segund[oa]|tercer[oa]|ultim[oa])\b/.test(n) && !oracionDe(q)) { var i = /primer/.test(ord[0]) ? 0 : /segund/.test(n) ? 1 : /tercer/.test(n) ? 2 : /cuart/.test(n) ? 3 : /ultim/.test(n) ? m.ejs.length - 1 : 0, ej = m.ejs[i]; if (ej && ej[1]) return { r: R('«' + ej[0] + '» significa «' + ej[1].replace(/\.$/, '') + '».'), est: { frase: ej[0], porque: est && est.porque || null, concepto: est && est.concepto || null, ej: est && est.ej || 0 } }; if (!ej) return { r: R('Solo te mostré ' + m.ejs.length + (m.ejs.length === 1 ? ' ejemplo' : ' ejemplos') + ': «' + m.ejs.map(function (e) { return e[0]; }).join('» y «') + '».'), est: est }; }
    if (ord && !m.ejs.length && /\b(primer|segundo|tercer|ultimo) ejemplo\b/.test(n)) return { r: R('Todavía no te he mostrado ejemplos en esta conversación. Dime un tema y te doy varios, o escríbeme la frase y la traducimos.'), est: est };
    // «¿Eso aplica también para el pasado?»
    if (/\b(?:eso |esto |lo mismo |tambien |igual )*(?:aplica|funciona|vale|sirve|pasa|es igual|ocurre|sucede)\b.*\b(pasado|futuro|negativ\w*|preguntas?|plural)\b/.test(n) && est && est.frase) { var o = CP()._int.opsDe(/\bpasado\b/.test(n) ? 'en pasado' : /\bfuturo\b/.test(n) ? 'en futuro' : /\bnegativ/.test(n) ? 'en negativo' : /\bpregunta/.test(n) ? 'en pregunta' : ''), t = o && CP().transformarFrase(est.frase, o); if (t) { t.r.texto = 'Cambia un poco. De «' + est.frase + '» pasamos a ' + t.r.texto.replace(/^Queda así: /, ''); t.est.concepto = est.concepto || null; t.est.ej = est.ej || 0; return t; } }
    // «¿Y por qué en la otra oración no?»
    if (/\bpor que\b.*\b(?:la otra|el otro|la anterior|la primera|la de antes)\b/.test(n) && !/\b(mal|incorrect\w*|error)\b/.test(n) && m.frases.length > 1) { var a1 = CP().analizar(m.frases[0]), b1 = CP().analizar(m.frases[1]), por = CP()._int.porque; if (a1 && b1 && por) return { r: R('Porque cambia ' + (a1.s !== b1.s ? 'el sujeto' : a1.t !== b1.t ? 'el tiempo' : 'la forma') + '. En «' + m.frases[0] + '»: ' + por(a1) + ' En «' + m.frases[1] + '»: ' + por(b1)), est: est }; }
    // Ejemplo con su trabajo
    var of = oficio(n), quiereT = /\b(?:ejemplos?|frases?|oracion\w*)\b.*\b(?:mi trabajo|mi empleo|mi profesion|lo que hago|mi oficio)\b/.test(n), dice = /\b(?:soy|trabajo (?:de|en|como)|me dedico)\b/.test(n) && of;
    if (m.espera === 'trabajo' && (of || n.split(' ').length <= 6) || quiereT || (dice && /\bejemplos?\b/.test(n))) {
      if (of) m.trabajo = of; if (!m.trabajo && m.espera === 'trabajo') { m.espera = null; if (!/\?|^(como|que|cual|cuando|por que)\b/.test(n)) return { r: R('Todavía no tengo ejemplos de ese trabajo. Puedo darte de restaurante, ventas, call center, oficina, salud, hotel, enseñanza, tecnología o taller. ¿Cuál se parece más?'), est: est }; }
      if (m.trabajo) { m.espera = null; var t2 = queTiempo(m, est) || 'ps', L = conTrabajo(m.trabajo, t2, '', m.vueltas++); if (L.length) return { r: R('Con tu trabajo ' + m.trabajo[1] + ', en ' + CP()._int.TN[t2] + ':', { ej: L }), est: { frase: L[0][0], tiempo: t2, concepto: est && est.concepto || null, ej: est && est.ej || 0, porque: null } }; }
      else if (quiereT) { m.espera = 'trabajo'; return { r: R('Claro. ¿En qué trabajas? Dímelo en dos palabras, por ejemplo: ventas, restaurante, oficina o salud.'), est: est }; }
    }
    m.espera = null;
    // Analizar
    var f = oracionDe(q);
    if (f) {
      if (/\b(?:analiza\w*|partes|estructura|desglos\w*|descompon\w*|analisis)\b/.test(n)) { x = describe(f); if (x) return x; }
      if (/\b(?:cual|quien|que|identifica|senala|encuentra)\b.*\bsujeto\b/.test(n)) { x = describe(f, 'sujeto'); if (x) return x; }
      if (/\b(?:cual|que|identifica|senala|encuentra)\b.*\bverbo\b/.test(n) && !/\btiempo\b/.test(n)) { x = describe(f, 'verbo'); if (x) return x; }
      if (/\b(?:que|cual) tiempo\b|\ben que tiempo\b/.test(n)) { x = describe(f, 'tiempo'); if (x) return x; }
      var fw = /\b(?:funcion|papel|hace|sirve|cumple|es)\b.*?\b([a-z']+) (?:en|aqui en)\b/.exec(n); if (fw && /\b(funcion|papel|para que sirve|que hace)\b/.test(n)) { x = funcion(fw[1], f); if (x) return x; }
      if (/\bpasiv[ao]\b/.test(n) && /\b(pasa\w*|pon\w*|convi\w*|cambia\w*|transform\w*|como (?:es|queda|seria)|haz\w*)\b/.test(n)) { x = pasiva(f); if (x) return x; }
      if (/\bplural\b/.test(n) && /\b(pasa\w*|pon\w*|convi\w*|cambia\w*|transform\w*|haz\w*)\b/.test(n)) { x = aPlural(f); if (x) return x; }
      var sw = /\bcambia\w* (?:el sujeto )?(?:i|you|he|she|it|we|they|el sujeto) (?:por|a) (i|you|he|she|it|we|they)\b/.exec(n); if (sw) { x = CP().transformarFrase(f, { s: sw[1] === 'i' ? 'I' : sw[1] }); if (x) return x; }
      if (/^(?:haz\w*|pon\w*|pasa\w*|convi\w*|cambia\w*|deja\w*) (?:esta |esa )?(?:frase |oracion )?(?:en |a |la )?(?:negativ|pregunta|interrog|afirm)/.test(n)) { x = CP()._int.opsDe(low(q.replace(f.replace(/[.?!]$/, ''), ''))); x = x && CP().transformarFrase(f, x); if (x) return x; }
      if (/^(?:y |ahora )*(?:como (?:es|seria|queda) |cual es |dame |dime )?(?:el |la |en |una )?(?:negativ\w*|forma negativa|pregunta|interrogativ\w*|pasado|futuro|afirmativ\w*)(?: simple)? de /.test(n)) { x = CP()._int.opsDe('en ' + n.slice(0, n.search(/ de /)).replace(/^.*?(negativ|pregunta|interrog|pasado|futuro|afirmativ)/, '$1')); x = x && CP().transformarFrase(f, x); if (x) return x; }
    } else if (est && est.frase) {
      if ((x = /^(?:y )?(?:cual|quien|que) (?:es|seria) (?:el |su |la )?(sujeto|verbo|auxiliar|tiempo)(?: (?:de|en) (?:esa|la|esta) (?:frase|oracion))?$/.exec(n))) { x = describe(est.frase, x[1] === 'auxiliar' ? 'verbo' : x[1]); if (x) return x; }
      if ((x = /^(?:y )?(?:que pasa )?(?:si )?(?:cambio|cambias|cambiamos|cambia|pongo|uso) (?:el sujeto |(?:i|you|he|she|it|we|they) )?(?:por|a) (i|you|he|she|it|we|they)$/.exec(n))) { x = CP().transformarFrase(est.frase, { s: x[1] === 'i' ? 'I' : x[1] }); if (x) return x; }
      if (/^(?:y )?(?:analiza\w*|analizame esa|que tiempo es|en que tiempo esta)(?: (?:esa|eso|la) ?(?:oracion|frase)?)?$/.test(n)) { x = describe(est.frase, /tiempo/.test(n) ? 'tiempo' : null); if (x) return x; }
      if (/^(?:y )?(?:como (?:es|seria|queda) )?(?:en )?(?:voz )?pasiva$/.test(n)) { x = pasiva(est.frase); if (x) return x; } if (/^(?:y )?(?:como (?:es|seria|queda) )?en plural$/.test(n)) { x = aPlural(est.frase); if (x) return x; }
    }
    if (FUERA.test(n) && !/\b(como se dice|que significa|traduc\w*|en ingles)\b/.test(n)) return { r: R('Solo puedo ayudarte con inglés y con la academia. ¿Qué duda de inglés tienes?'), est: est };
    if ((x = /^(?:hazme |haz |dame |quiero |muestrame |ponme )?(?:la |una )?(?:tabla|conjugacion)(?: completa)? (?:de |del )(?:verbo )?(?:to )?([a-z]+)$/.exec(n) || /^(?:verbo )?(?:to )?([a-z]+) en todos los tiempos$/.exec(n)) && I().base(x[1])) return { rehacer: 'conjuga ' + x[1] + ' en todos los tiempos', prefijo: '' };
    if ((x = /^(?:como|cual) (?:se )?(?:hago|hace|hacer|formo|forma|es|escribo|escribe|digo|dice) (?:en |el )?plural (?:de|a) (?:la palabra |una palabra como )?([a-z]+)$/.exec(n)) && !/^(las|los|una|un)$/.test(x[1])) return { rehacer: 'plural de ' + x[1], prefijo: '' };
    if (/^(?:como|cual)\b.*\bpasado\b.*\bverbos? regulares?$/.test(n)) return { rehacer: 'regla para el pasado con ed', prefijo: '' };
    var tp = /^(?:que (?:tipo|clase) de palabra es|que es gramaticalmente|(?:es )?([a-z']+) es (?:un )?(?:adjetivo o adverbio|verbo o sustantivo|adjetivo o sustantivo|adverbio o adjetivo|sustantivo o verbo)) ?(?:la palabra )?([a-z']+)?$/.exec(n); if (tp && (tp[1] || tp[2])) { x = tipoPalabra(tp[1] || tp[2]); if (x) return x; }
    // Práctica
    x = pidePractica(n, m, est); if (x) return x;
    if (/\b(?:ejercicios?|preguntas?|practica\w*|quiz)\b.*\b(?:mis (?:errores|fallas|fallos)|lo que (?:mas )?(?:me cuesta|fallo)|en lo que fallo)\b/.test(n) && /^(?:quiero |puedes |me )?(?:hazme|haz|dame|ponme|pon|un|ejercicios?|preguntame)\b/.test(n)) return { rehacer: 'en que me equivoco mas', prefijo: '' };
    x = ayuda(n); if (x) return x;
    if (/^(?:me da|tengo|siento) (?:mucha |mucho |un poco de )?(?:pena|miedo|nervios|oso)\b.*\b(?:hablar|equivocar\w*|pronunciar)\b/.test(n)) return { rehacer: 'me da verguenza hablar en ingles', prefijo: '' };
    if ((x = /^(?:quiero |vamos a |podemos |quisiera )?(?:conversar|conversemos|platicar|platiquemos|simular|simulemos|practicar (?:una |la )?conversacion)\b.*\b(?:en|de|sobre|con) (.+)$/.exec(n)) && (x = SITUACION.filter(function (s) { return s[1].test(x[1]); })[0])) return { conversacion: x[0] };
    if ((x = /\btan ([a-z]+)( de [a-z]+)? como (yo|tu|usted|el|ella|nosotros|ellos|ellas|mi (?:hermano|hermana|mama|papa|amigo|amiga|hijo|hija|padre|madre))$/.exec(n)) && /\b(como|dice|digo|decir|traduc\w*|expreso)\b/.test(n.slice(0, x.index)) && !x[2]) { var ad = IGUAL[x[1].replace(/a$/, 'o')] || IGUAL[x[1]], PE = { yo: 'me', tu: 'you', usted: 'you', el: 'him', ella: 'her', nosotros: 'us', ellos: 'them', ellas: 'them', 'mi hermano': 'my brother', 'mi hermana': 'my sister', 'mi mama': 'my mother', 'mi papa': 'my father', 'mi madre': 'my mother', 'mi padre': 'my father', 'mi amigo': 'my friend', 'mi amiga': 'my friend', 'mi hijo': 'my son', 'mi hija': 'my daughter' }[x[3]]; if (ad) return { r: R('Se dice «as ' + ad + ' as ' + PE + '». La comparación de igualdad se arma con as + adjetivo + as.', { ej: [['She is as ' + ad + ' as ' + PE + '.', 'Ella es tan ' + x[1].replace(/o$/, 'a').replace('rapida', 'rápida').replace('pequena', 'pequeña').replace('timida', 'tímida').replace('simpatica', 'simpática') + ' como ' + ({ yo: 'yo', tu: 'tú', el: 'él', 'mi mama': 'mi mamá', 'mi papa': 'mi papá' }[x[3]] || x[3]) + '.']], tema: 'comparativos' }), est: { frase: 'She is as ' + ad + ' as ' + PE + '.' } }; }
    if (/^(?:cuales son |que son |explicame |dime )?(?:los )?pronombres(?: personales| sujeto)?(?: en ingles)?$/.test(n)) return { rehacer: 'pronombres sujeto', prefijo: '' };
    if (/\bpag(?:ue|o|ado|amos)\b/.test(low(m.ultima || '')) && /\b(bloquead[oa]s?|no me aparece\w*|no (?:se )?(?:activ\w*|abre\w*)|sigo (?:viendo|sin|igual)|no tengo acceso|no puedo (?:entrar|ver))\b/.test(n)) return { rehacer: 'pague y no se activo mi membresia', prefijo: '' };
    // Diálogo
    x = pideDialogo(n); if (x) return x.sit ? { dialogo: x.sit } : { r: R('¿De qué situación? Tengo diálogos de restaurante, cafetería, hotel, aeropuerto, tienda, farmacia, direcciones, entrevista, llamada y para conocer a alguien.'), est: est, espera: true };
    // Inglés y varias dudas
    if ((x = /\b(?:el )?(?:preterito perfecto(?: compuesto)?|(preterito (?:indefinido|perfecto simple|simple)))\b/.exec(n)) && n.split(' ').length <= 8 && !/\b(espanol|se dice)\b/.test(n)) return { rehacer: 'que es el ' + (x[1] ? 'pasado simple' : 'presente perfecto'), prefijo: 'En inglés se llama ' + (x[1] ? 'pasado simple' : 'presente perfecto') + '. ' };
    x = deIngles(n); if (x) return { rehacer: x, prefijo: '' };
    x = dosDudas(n); if (x) return { dos: x };
    return null;
  }
  function despues(m, res) {   // recorta lo largo y recuerda si quedó una práctica por seguir
    var r = res && res.r; 
    if (r && /^(concepto|tiempo|explicacion|uso)?$/.test(r.tipo || '') && !r.completa && res.intencion !== 'concepto-tiempos-general') { var nt = r.nota && r.texto.slice(-r.nota.length) === r.nota ? r.nota : null, b = breve(nt ? r.texto.slice(0, -nt.length).trim() : r.texto); if (b[1]) { r.texto = b[0] + (nt ? ' ' + nt : ''); m.resto = { t: b[1], tema: r.tema }; r.hayMas = true; } else m.resto = null; } else if (r && !r.completa) m.resto = null;
    return res;
  }
  var api = { nueva: nueva, suelta: suelta, otraForma: otraForma, ajena: ajena, frase: frase, enIngles: enIngles, ejemplosDe: ejemplosDe, revisar: revisar, erronea: erronea, antes: antes, despues: despues, anotar: anotar, dialogo: dialogo, _int: { sesion: sesion, olvidarSesion: olvidarSesion, partes: partes, describe: describe, pasiva: pasiva, aPlural: aPlural, tipoPalabra: tipoPalabra, pidePractica: pidePractica, breve: breve, dosDudas: dosDudas, pideDialogo: pideDialogo, deIngles: deIngles, OFICIOS: OFICIOS, conTrabajo: conTrabajo, VERBOS: VERBOS } };
  root.RisoCharla = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
