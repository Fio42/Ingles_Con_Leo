/* =========================================================
   Riso AI · «Dilo tú» (pronunciación con el reconocimiento de voz del navegador). PRIMERA VERSIÓN, APAGADA.
   - Se activa solo si chatbot.js tiene el interruptor encendido (RISO_PRONUNCIAR) o, para pruebas privadas de Leo,
     con localStorage «riso.pronunciar» = «1». Con el interruptor apagado este archivo ni se descarga.
   - Costo 0: Web Speech API del navegador (Chrome y Edge de computadora y Android; Safari en iPhone con Siri activado).
     No hay servidores de Inglés con Leo ni IA de pago. Riso no guarda la voz ni el texto.
   - Honesto: el navegador solo dice QUÉ PALABRAS entendió. No evalúa cada sonido, así que nunca se dice
     «pronunciación perfecta»: se dice «te entendí bien» o qué palabra no se entendió, con un consejo fiable cuando
     la palabra tiene un sonido difícil conocido.
   - Funciona igual en Node (pruebas): module.exports.
   ========================================================= */
(function (root) {
  'use strict';
  function palabras(t) {
    return String(t || '').toLowerCase().replace(/[’`]/g, "'").normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);
  }
  // Alineación por palabras (Levenshtein): qué palabras del objetivo no aparecieron en lo que se entendió.
  function comparar(dicho, objetivo) {
    var sinAp = function (w) { return w.replace(/'/g, ''); };   // el reconocedor a veces escribe «dont» por «don't»
    var a = palabras(dicho), b = palabras(objetivo), a2 = a.map(sinAp), b2 = b.map(sinAp), n = a.length, m = b.length, i, j;
    if (!m) return { pct: 0, faltan: [], dicho: a.join(' ') };
    var dp = [];
    for (i = 0; i <= n; i++) { dp[i] = [i]; for (j = 1; j <= m; j++) dp[i][j] = i === 0 ? j : 0; }
    for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) dp[i][j] = a2[i - 1] === b2[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    var faltan = []; i = n; j = m;
    while (j > 0) {
      if (i > 0 && a2[i - 1] === b2[j - 1] && dp[i][j] === dp[i - 1][j - 1]) { i--; j--; }
      else if (i > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) { faltan.unshift(b[j - 1]); i--; j--; }
      else if (dp[i][j] === dp[i][j - 1] + 1) { faltan.unshift(b[j - 1]); j--; }
      else i--;
    }
    return { pct: Math.round(Math.max(0, 1 - dp[n][m] / m) * 100), faltan: faltan, dicho: a.join(' ') };
  }
  // Consejos SOLO para sonidos difíciles conocidos para hispanohablantes (revisados con la guía de pronunciación del sitio).
  var CONSEJOS = [
    [/^th/, 'La «th» no es «t» ni «d»: pon la punta de la lengua entre los dientes y deja salir el aire (think, three) o hazla vibrar (the, this).'],
    [/^(ship|sheep|sit|seat|live|leave|fill|feel|bit|beat|hit|heat)$/, 'Aquí importa la vocal: la «i» corta (ship, sit) es relajada y breve; la «ee» larga (sheep, seat) es una «i» más tensa y larga.'],
    [/^v/, 'La «v» del inglés no es «b»: apoya los dientes de arriba en el labio de abajo y haz vibrar (very, van).'],
    [/^h/, 'La «h» del inglés suena como una «j» suave, solo aire (hello, house). Ojo: en hour y honest no suena.'],
    [/(ed)$/, 'La terminación -ed suena /t/ después de sonidos sordos (worked), /d/ después de sonidos sonoros (played) y solo /ɪd/ después de t o d (wanted, needed).'],
    [/^s[ptkcmnlw]/, 'Al empezar con «s» + consonante no agregues una «e» delante: es «school», no «eschool». Empieza directo con la «s».'],
    [/^(j|y)/, 'La «j» del inglés (job) suena como «ch» con voz, y la «y» (yes) es como la «i» de «hielo», sin llegar a «ll».'],
    [/^w/, 'La «w» se dice redondeando los labios, como una «u» rápida (water, we). No la conviertas en «gu».']
  ];
  function consejo(w) { for (var i = 0; i < CONSEJOS.length; i++) if (CONSEJOS[i][0].test(w)) return CONSEJOS[i][1]; return ''; }
  function evaluar(dicho, objetivo) {
    if (!dicho) return { estado: 'nada', texto: 'No logré escucharte. Revisa que el micrófono tenga permiso, acércate un poco y vuelve a intentarlo.' };
    var c = comparar(dicho, objetivo), base = 'Te entendí: «' + c.dicho + '». ';
    if (c.pct === 100) return { estado: 'bien', pct: 100, texto: base + 'Coincide con «' + objetivo + '», buena señal. El navegador no revisa cada sonido, así que escúchalo otra vez y compáralo con tu voz.' };
    var w = c.faltan[0] || '', tip = consejo(w);
    return { estado: c.pct >= 60 ? 'casi' : 'otra', pct: c.pct, faltan: c.faltan,
      texto: base + (w ? 'No entendí bien «' + w + '». ' : '') + (tip ? tip + ' ' : '') + 'Escúchalo de nuevo, despacio, e inténtalo otra vez. Puede influir el ruido o el micrófono.' };
  }
  function soportado() { try { return !!(root.SpeechRecognition || root.webkitSpeechRecognition); } catch (e) { return false; } }
  // Escucha una vez (máx. 8 s) y entrega el texto reconocido, o null.
  function escuchar(onTexto) {
    var C = root.SpeechRecognition || root.webkitSpeechRecognition, fin = false, mejor = '', r, t;
    function terminar(x) { if (fin) return; fin = true; clearTimeout(t); try { onTexto(x); } catch (e) {} }
    if (!C) { terminar(null); return null; }
    try { r = new C(); } catch (e) { terminar(null); return null; }
    r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 1;
    r.onresult = function (ev) { var s = ''; for (var i = 0; i < ev.results.length; i++) s += ev.results[i][0].transcript + ' '; mejor = s.trim(); };
    r.onerror = function () { terminar(mejor || null); };
    r.onend = function () { terminar(mejor || null); };
    t = setTimeout(function () { try { r.stop(); } catch (e) {} terminar(mejor || null); }, 8000);
    try { r.start(); } catch (e) { terminar(null); return null; }
    return r;
  }
  var AVISO = 'Para entenderte uso el reconocimiento de voz de tu navegador (en Chrome, el audio lo procesa Google). Riso AI no guarda tu voz. Di la frase cuando aparezca «Te escucho».';
  var NO_SOPORTE = 'Tu navegador no puede escucharte todavía. Funciona en Chrome o Edge (computadora y Android) y en Safari de iPhone con Siri activado. Mientras, toca «Escuchar» y repítelo en voz alta.';
  var api = { comparar: comparar, evaluar: evaluar, consejo: consejo, soportado: soportado, escuchar: escuchar, AVISO: AVISO, NO_SOPORTE: NO_SOPORTE, palabras: palabras };
  root.RisoPronunciar = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
