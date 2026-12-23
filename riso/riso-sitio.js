/* =========================================================
   Riso AI «sabe todo el sitio» (dic 2026). Sin IA y sin costo.
   Responde dudas de gramática, vocabulario y uso con lo que enseñan las clases (articulo-*.html) y el glosario del
   Profe Leo: 2 a 5 frases del propio sitio, 1 o 2 ejemplos del propio sitio y el enlace «Lee más: <título>».
   - El índice (riso/riso-sitio-indice.js, generado por tools/tutor/generar_indice_sitio.js) se descarga SOLO cuando una
     pregunta llega hasta aquí: después de todo lo que Riso ya responde (riso-saber, glosario del motor, fichas, clases).
   - Prefiere no contestar a contestar mal: si la coincidencia no es clara (palabras de la pregunta que el sitio no tiene,
     dos páginas igual de probables, otro idioma), devuelve null y la pregunta sigue su camino de siempre (la IA del
     servidor en el panel de Riso AI, o el «no sé» honesto en el chat público).
   - Nunca guarda ni envía el texto de la pregunta.
   ========================================================= */
(function (root) {
  'use strict';
  if (root.RisoSitio) return;

  // ---------- normalización (la de riso-saber.js si está; si no, una copia mínima) ----------
  function normBase(s) {
    var S = root.RisoSaber;
    var t = String(s || '').replace(/['’`´]/g, '');
    if (S && S._int && S._int.norm) return S._int.norm(t);
    return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/([a-z])\1{2,}/g, '$1').replace(/\s+/g, ' ').trim();
  }
  // Palabras que no distinguen nada (español de la pregunta). Las palabras cortas del inglés (in, on, at, a, an, no, not...)
  // NO están aquí: en «in on at» o «no o not» son justo lo que se pregunta.
  var VACIAS = ' que como cual cuales cuando donde por porque para con sin del las los una uno unos unas el la lo le les se es son esta estan este esto eso esa mi mis tu tus su sus en de y e o u al hay tiene tienen puedo puede pueden debo hago hacer hace decir dice digo dicen usar uso usa usan usamos utiliza utilizo utilizar diferencia diferencias dif diferenciar diferencian entre explicame explica explicar sobre significa significan significado quiere querer quieren mismo misma iguales igual va van pongo poner pone ingles english vs versus pa favor porfa ayuda ayudame sirve sirven seria era fue ser muy mas menos tambien solo cosa algo alguien siempre bien mal me te nos ya asi aqui ahi vez veces cada otro otra otros otras todo toda todos todas pregunta preguntas duda dudas saber se sabe confunden confundo confunde confundirlos confundir confundirlas lleva llevan cualquier someone explain correcto correcta ejemplo ejemplos un quien quiero quisiera necesito oye hola profe riso leo siendo estar estoy ';
  // Verbos de la pregunta que casi nunca distinguen la página («cómo PIDO la cuenta», «cómo DEJO propina»): pesan poco.
  var SUAVES = ' pronuncia pronuncio pronunciar pronuncian pido pedir pida dejo dejar deja tomo tomar toma contar cuento escribo escribir escribe hablo hablar habla respondo responder contesto contestar pregunto preguntar suena sonar suenan manejo manejar mando mandar hacerlo frases frase palabras palabra hago digo responden responde dar doy ';
  function vacia(w) { return VACIAS.indexOf(' ' + w + ' ') >= 0; }
  function suave(w) { return SUAVES.indexOf(' ' + w + ' ') >= 0; }
  // Raíz ligera: plurales fuera y, en palabras largas, las 7 primeras letras («pregunto», «preguntar» y «preguntas» se
  // encuentran; «participio» y «particular» no se confunden).
  // Raíz ligera e igual para la pregunta y para el sitio: sin plural, sin la -r del infinitivo ni la -n del plural verbal
  // («formar» y «forma», «suenan» y «suena» se encuentran).
  function raiz(w) {
    if (w.length > 4) w = w.replace(/(es|s)$/, '');
    if (w.length >= 5) w = w.replace(/([aei])r$/, '$1').replace(/([ae])n$/, '$1');
    return w;
  }
  // Sinónimos del español de la pregunta hacia las palabras que usa el sitio (pocos y seguros).
  var SINONIMOS = { quejo: 'reclamar', quejarme: 'reclamar', quejarse: 'reclamar', queja: 'reclamar', quejas: 'reclamar', reclamo: 'reclamar', email: 'correo', mail: 'correo', emails: 'correo', educado: 'cortesia', educada: 'cortesia', amable: 'cortesia', cortes: 'cortesia' };
  function toks(normStr) { return String(normStr || '').split(' ').filter(function (w) { return w && w.length > 0; }).map(raiz); }
  function toksPregunta(normStr) {
    return String(normStr || '').split(' ').filter(function (w) { return w && !vacia(w) && (w.length > 1 || w === 'a' || w === 'i'); })
      .map(function (w) { return { w: raiz(SINONIMOS[w] || w), suave: suave(w) }; });
  }

  // ---------- índice en memoria ----------
  var IDX = null;
  function preparar(datos) {
    if (IDX && IDX.datos === datos) return IDX;
    var docs = [], dfK = {}, dfB = {}, vocK = {};
    (datos.d || []).forEach(function (r) {
      var k = toks(r[6]), kset = {}, bset = {};
      k.forEach(function (w) { kset[w] = 1; });
      toks(normBase(r[4] + ' ' + (r[5] || []).map(function (e) { return e.join(' '); }).join(' ') + ' ' + r[3]) + ' ' + r[7]).forEach(function (w) { if (!kset[w]) bset[w] = 1; });
      Object.keys(kset).forEach(function (w) { dfK[w] = (dfK[w] || 0) + 1; vocK[w] = 1; });
      Object.keys(bset).forEach(function (w) { dfB[w] = (dfB[w] || 0) + 1; });
      docs.push({ r: r, k: kset, kl: ' ' + k.join(' ') + ' ', b: bset, pag: r[1].split('#')[0], slug: r[0] === 'glo' ? toks(r[1].replace(/^glosario\/|\/$/g, '').replace(/-/g, ' ')).filter(function (w) { return w !== 'vs'; }) : null });
    });
    var N = docs.length || 1, pre = {};
    Object.keys(dfK).concat(Object.keys(dfB)).forEach(function (w) { if (w.length >= 7) { var p = w.slice(0, 7); (pre[p] = pre[p] || {})[w] = 1; } });
    IDX = { datos: datos, docs: docs, vocK: vocK, N: N, pre: pre,
      idf: function (w) { var n = (dfK[w] || 0) + (dfB[w] || 0); return n ? Math.log(1 + N / n) : Math.log(1 + N / 0.5); },
      conocida: function (w) { return !!(dfK[w] || dfB[w]); } };
    return IDX;
  }
  function dist(a, b, max) {
    var S = root.RisoSaber;
    if (S && S._int && S._int.dist) return S._int.dist(a, b, max);
    if (a === b) return 0; if (Math.abs(a.length - b.length) > max) return max + 1;
    var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { var c = [i]; for (j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
    return p[b.length];
  }
  // Una palabra mal escrita («pasiba», «diferensia») se corrige SOLO hacia las palabras clave del sitio (títulos y nombres),
  // y solo si es larga: así «shall» no se vuelve «small».
  // Palabra larga que el sitio tiene con otra terminación («pregunto» y «preguntar», «direcciones» y «dirección»): vale
  // cualquiera de sus formas con las mismas 7 primeras letras.
  function formas(w, ix) {
    if (w.length < 7 || ix.vocK[w]) return [w];
    var p = ix.pre[w.slice(0, 7)], out = [w];
    if (p) Object.keys(p).forEach(function (f) { if (out.indexOf(f) < 0) out.push(f); });
    return out;
  }
  function corregir(w, ix) {
    if (ix.conocida(w) || w.length < 6 || (w.length >= 8 && ix.pre[w.slice(0, 7)])) return w;
    var tol = w.length >= 10 ? 2 : 1, mejor = null, md = tol + 1;
    Object.keys(ix.vocK).forEach(function (v) { if (Math.abs(v.length - w.length) > tol) return; var d = dist(w, v, tol); if (d < md) { md = d; mejor = v; } });
    return mejor || w;
  }

  // ---------- búsqueda ----------
  var OTRO_IDIOMA = /\b(aleman|frances|portugues|italiano|chino|japones|coreano|ruso|arabe|latin)\b/;
  var EN_ESPANOL = /\b(en espanol|del espanol|de espanol)\b/;
  var TRADUCIR = /^(como se dice|como digo|como le digo|traduce|traduceme|traducir|como se traduce)\b/;
  // Pedidos de crear algo nuevo («escríbeme un cuento») u opiniones («¿cuál es mejor?»): no están en el sitio.
  var CREAR = /\b(escribeme|redactame|hazme|creame|inventame|componme|dame tu opinion|que opinas|tu opinion|cual es (el |la )?(mejor|peor)|cual es mas (facil|dificil|util))\b/;
  var CFG = { cobertura: 0.75, clave: 0.45, margen: 0.9, minimo: 2.2, desconocidas: 1 };
  function buscar(q, datos, o) {
    o = o || {};
    datos = datos || root.RISO_SITIO;
    if (!datos || !q) return null;
    var n = normBase(q);
    if (!n || n.length > 160) return null;
    if (OTRO_IDIOMA.test(n) || (EN_ESPANOL.test(n) && !/\bingles\b/.test(n))) return null;   // «el subjuntivo en alemán», «el gerundio en español»
    if (CREAR.test(n)) return null;
    if (/\bletras? [a-z]\b/.test(n) && !/\bmudas?\b/.test(n)) return null;   // «la letra e»: la letra no es una palabra vacía aquí; la explica la guía del abecedario (23 dic 2026)
    var ix = preparar(datos), traducir = TRADUCIR.test(n);
    var vistos = {}, qt = [];
    toksPregunta(n).forEach(function (x) {
      var w = traducir ? x.w : corregir(x.w, ix);                                 // en «cómo se dice X» no se adivina X
      if (vistos[w]) return; vistos[w] = 1;
      var fs = formas(w, ix); fs.forEach(function (f) { vistos[f] = 1; });
      qt.push({ w: w, fs: fs, suave: x.suave, conocida: fs.some(function (f) { return ix.conocida(f); }) });
    });
    if (!qt.length) return null;
    var desconocidas = qt.filter(function (x) { return !x.conocida && !x.suave; });
    if (desconocidas.length > CFG.desconocidas) return null;                         // varias palabras que el sitio no tiene: no es de aquí
    if (desconocidas.length && traducir) return null;
    if (traducir && qt.some(function (x) { return !x.suave && x.w.length >= 8 && !ix.conocida(x.w); })) return null;   // «cómo se dice electroencefalograma» no es «correo electrónico» (7 dic 2026)                               // «cómo se dice hipoteca»: traducción que el sitio no tiene
    if (!qt.some(function (x) { return x.conocida; })) return null;
    // Peso de cada palabra: lo rara que es en el sitio. Una palabra que el sitio no tiene también cuenta (a medias): si es
    // importante en la pregunta, la cobertura baja y Riso no contesta.
    var pesos = qt.map(function (x) { var v = x.conocida ? Math.max.apply(null, x.fs.map(function (f) { return ix.idf(f); })) : ix.idf(x.w) * 0.5; return v * (x.suave ? 0.25 : 1); });
    var total = pesos.reduce(function (a, b) { return a + b; }, 0);
    var pares = []; for (var i = 0; i + 1 < qt.length; i++) pares.push(' ' + qt[i].w + ' ' + qt[i + 1].w + ' ');
    var fuertes = qt.filter(function (x) { return x.conocida && !x.suave; }).map(function (x) { return x.w; });
    var res = [];
    ix.docs.forEach(function (d) {
      var enK = 0, enB = 0;
      qt.forEach(function (x, j) { if (!x.conocida) return; if (x.fs.some(function (f) { return d.k[f]; })) enK += pesos[j]; else if (x.fs.some(function (f) { return d.b[f]; })) enB += pesos[j]; });
      if (!enK && !enB) return;
      var cob = (enK + enB) / total, cobK = enK / total;
      var frase = pares.filter(function (p) { return d.kl.indexOf(p) >= 0; }).length;
      // glosario: la entrada es justo de las palabras preguntadas (exacto) o las preguntadas son parte de su nombre (enNombre)
      var exacto = !!(d.slug && d.slug.length && d.slug.every(function (w) { return vistos[w]; }));
      var enNombre = !!(d.slug && fuertes.length && fuertes.every(function (w) { return d.slug.indexOf(w) >= 0; }));
      var kn = Object.keys(d.k).length, extra = Math.max(0, kn - qt.length);
      var sc = enK + enB * 0.4 + frase * 1.2 - extra * 0.04 + (exacto ? 1.5 : enNombre ? 0.8 : 0);
      res.push({ d: d, sc: sc, cob: cob, cobK: cobK, clase: exacto ? 2 : enNombre ? 1 : 0 });
    });
    if (!res.length) return null;
    res.sort(function (a, b) { return b.sc - a.sc; });
    var m = res[0];
    // El glosario tiene algunas entradas en espejo («borrow vs lend» y «lend vs borrow»): no son dos respuestas distintas.
    var espejo = function (x) { return m.d.slug && x.d.slug && m.d.slug.length === x.d.slug.length && m.d.slug.every(function (w) { return x.d.slug.indexOf(w) >= 0; }); };
    var otro = res.filter(function (x) { return x.d.pag !== m.d.pag && !espejo(x); })[0];
    if (o.depurar) o.depurar({ qt: qt.map(function (x) { return x.w + (x.suave ? '~' : '') + (x.conocida ? '' : '?'); }), mejor: m.d.r[1] + (m.d.r[0] === 'sombra' ? ' (sombra)' : ''), sc: +m.sc.toFixed(2), cob: +m.cob.toFixed(2), cobK: +m.cobK.toFixed(2), clase: m.clase, segundo: otro ? otro.d.r[1] + ' ' + otro.sc.toFixed(2) : null });
    if (m.d.r[0] === 'sombra') {
      // La parte que mejor coincide no tiene una respuesta corta: vale otra parte de LA MISMA página si también coincide bien
      // (la página es la correcta y «Lee más» lleva a ella); si no, no se adivina.
      var hermana = res.filter(function (x) { return x.d.pag === m.d.pag && x.d.r[0] !== 'sombra'; })[0];
      if (!hermana || hermana.sc < m.sc * 0.6 || hermana.cob < CFG.cobertura || hermana.cobK < CFG.clave) return null;
      if (otro && otro.sc > hermana.sc * CFG.margen) return null;
      m = hermana;
    }
    if (m.cob < CFG.cobertura || m.sc < CFG.minimo) return null;
    var lejos = !otro || otro.sc < m.sc * 0.6;
    // Las palabras clave de la pregunta están en el título o el nombre de la página; o, si solo están en su texto, la
    // pregunta está cubierta entera y ninguna otra página se le acerca.
    if (m.cobK < CFG.clave && !(m.cob >= 0.95 && lejos && m.sc >= 4)) return null;
    if (otro && otro.sc > m.sc * CFG.margen && !(m.clase > (otro.clase || 0))) return null;   // dos páginas igual de probables: mejor no adivinar
    return respuesta(m.d.r, m);
  }
  function respuesta(r, m) {
    var tipo = r[0], titulo = r[2];
    var texto = r[4];
    if (tipo === 'sec' || tipo === 'faq') texto = 'En la clase del Profe Leo: ' + texto.charAt(0).toLowerCase() + texto.slice(1);
    if (/^[A-Z]{2}|^[A-Z][a-z]*[A-Z]|^(I|I'm|TH|DID|WAS|WERE|Yes|No)\b/.test(r[4])) texto = (tipo === 'glo' ? '' : 'En la clase del Profe Leo: ') + r[4];   // no bajar mayúsculas de palabras en inglés o siglas
    return { texto: texto, ej: (r[5] || []).slice(0, 2), ref: r[1], refTexto: 'Lee más: ' + titulo, titulo: titulo, tipo: 'sitio', fuente: tipo, puntaje: +m.sc.toFixed(2) };
  }

  // ---------- carga diferida del índice ----------
  var CARGA = null;
  function cargar(base, v) {
    if (root.RISO_SITIO) return Promise.resolve(true);
    if (CARGA) return CARGA;
    CARGA = new Promise(function (ok) {
      try {
        var s = document.createElement('script'); s.src = (base || '') + 'riso/riso-sitio-indice.js?v=' + (v || '');
        s.async = true; s.onload = function () { ok(!!root.RISO_SITIO); }; s.onerror = function () { CARGA = null; ok(false); };
        document.head.appendChild(s);
      } catch (e) { CARGA = null; ok(false); }
    });
    return CARGA;
  }
  // responder(q): carga el índice si hace falta y busca. Nunca falla: sin índice o sin coincidencia clara, null.
  function responder(q, base, v) {
    return cargar(base, v).then(function (ok) { try { return ok ? buscar(q) : null; } catch (e) { return null; } }, function () { return null; });
  }

  var api = { buscar: buscar, responder: responder, cargar: cargar, CFG: CFG, _int: { normBase: normBase, toks: toks, preparar: preparar } };
  root.RisoSitio = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
