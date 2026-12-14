/* Origen del primer contacto con el sitio (4 dic 2026, aprobado por Leo: medir canales de adquisición).
   Guarda en este navegador, una sola vez (90 días), POR DÓNDE llegó la persona la primera vez:
     s  canal: utm_source o el sitio que la trajo (google, tiktok, instagram, directo, chatgpt, perplexity, gemini, copilot...)
     m  utm_medium · c  utm_campaign (cuando la URL los trae, por ejemplo los enlaces /v/ de los videos)
     p  la página de entrada (solo la ruta, sin parámetros) · d  el día
   Nada personal: ni la URL completa del sitio anterior, ni búsquedas, ni IP. Con «No rastrear» o Global Privacy
   Control activado no se guarda nada. Al crear la cuenta, backend.js lo envía una vez a profiles.origen
   (función registrar_origen, que vuelve a limpiar cada dato en el servidor). */
(function(){
  'use strict';
  try{
    if(navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1') return;
    var K = 'icl_origen', previo = null;
    try{ previo = JSON.parse(localStorage.getItem(K) || 'null'); }catch(e){}
    if(previo && previo.t && Date.now() - previo.t < 90 * 864e5) return;   // primer contacto: no se pisa

    var q = new URLSearchParams(location.search);
    var limpio = function(v, n){ return String(v || '').toLowerCase().replace(/[^a-z0-9._\/-]/g, '').slice(0, n); };
    var host = '';
    try{ host = document.referrer ? new URL(document.referrer).hostname.toLowerCase().replace(/^www\./, '') : ''; }catch(e){}
    // Asistentes de IA (12 dic 2026, aprobado por Leo): un solo nombre por asistente, venga del referente o de utm_source
    // (ChatGPT agrega utm_source=chatgpt.com a sus enlaces). Con un nombre único se cuentan bien visitas, registros y membresías.
    function ia(v){
      v = String(v || '').toLowerCase().replace(/^www\./, '');
      // Las apps de Android llegan como android-app://paquete (com.openai.chatgpt, ai.perplexity.app.android...).
      if(/^(chatgpt(\.com)?|chat\.openai\.com|openai(\.com)?|com\.openai\.chatgpt)$/.test(v)) return 'chatgpt';
      if(/^(perplexity(\.ai)?|pplx\.ai|ai\.perplexity\.app\.android)$/.test(v)) return 'perplexity';
      if(/^(gemini(\.google\.com)?|bard\.google\.com|com\.google\.android\.apps\.bard)$/.test(v)) return 'gemini';
      if(/^(copilot(\.microsoft\.com)?|copilot\.cloud\.microsoft|m365copilot\.com|com\.microsoft\.copilot)$/.test(v)) return 'copilot';
      if(/^(claude(\.ai)?|com\.anthropic\.claude)$/.test(v)) return 'claude';
      if(/^(chat\.)?deepseek(\.com)?$/.test(v)) return 'deepseek';
      if(/^(grok(\.com)?)$/.test(v)) return 'grok';
      if(/^(meta\.ai)$/.test(v)) return 'meta-ai';
      return '';
    }
    var fuente = limpio(q.get('utm_source'), 30);
    if(ia(fuente)) fuente = ia(fuente);
    // Un paso dentro del mismo sitio sin dato guardado (por ejemplo, después de borrar los datos) no es un origen.
    if(!fuente && /(^|\.)inglesconleo\.com$/.test(host)) return;

    function canal(h){
      if(!h) return 'directo';
      if(ia(h)) return ia(h);
      if(/(^|\.)google\./.test(h)) return 'google';
      if(/(^|\.)bing\.com$/.test(h)) return 'bing';
      if(/(duckduckgo|yahoo|ecosia|yandex|search\.brave|qwant)\./.test(h)) return 'buscador';
      if(/(^|\.)tiktok\.com$/.test(h)) return 'tiktok';
      if(/(^|\.)instagram\.com$/.test(h)) return 'instagram';
      if(/(^|\.)(facebook\.com|fb\.com|fb\.me)$/.test(h)) return 'facebook';
      if(/(^|\.)(youtube\.com|youtu\.be)$/.test(h)) return 'youtube';
      if(/(^|\.)(whatsapp\.com|wa\.me)$/.test(h)) return 'whatsapp';
      if(/(^|\.)(t\.co|twitter\.com|x\.com)$/.test(h)) return 'x';
      if(/^com\.|^org\.|^app\./.test(h)) return 'app';          // la app de Play (android-app://paquete)
      return limpio('ref.' + h, 30);
    }

    localStorage.setItem(K, JSON.stringify({
      s: fuente || canal(host),
      // Medio «ia» cuando el canal es un asistente de IA y el enlace no trae su propio utm_medium.
      m: limpio(q.get('utm_medium'), 30) || (ia(fuente || canal(host)) ? 'ia' : ''),
      c: limpio(q.get('utm_campaign'), 60),
      p: limpio(location.pathname, 120),
      d: new Date().toISOString().slice(0, 10),
      t: Date.now()
    }));
  }catch(e){}
})();

/* 14 dic 2026: en los artículos carga la medición de clics internos (articulo-clics.js). Va aparte del bloque de arriba,
   que termina antes si ya hay un origen guardado o si el navegador pide «No rastrear». No cambia nada visible. */
(function(){
  try{
    if(!/^\/articulo-[a-z0-9-]+\.html$/i.test(location.pathname) || window.__iclArticuloClicsCargado) return;
    window.__iclArticuloClicsCargado = true;
    var s = document.createElement('script');
    s.src = '/articulo-clics.js?v=20261214a';
    s.defer = true;
    document.head.appendChild(s);
  }catch(e){}
})();

/* 14 dic 2026, Experiencia y Nivel de práctica (fase 1): en las páginas de la academia carga experiencia.js,
   que solo MUESTRA el nivel (lo calcula el servidor). Los visitantes sin cuenta no ven nada nuevo
   hasta la fase 2 (INVITADOS en experiencia.js). No cambia nada más de la página. */
(function(){
  try{
    if(window.__iclXPCargado) return;
    var p = (location.pathname.split('/').pop() || '').toLowerCase();
    if(p && p.indexOf('.') < 0) p += '.html';   // también /miembros (sin .html), que GitHub Pages sirve igual
    var LISTA = ['miembros.html','academia.html','progreso.html','practica.html','practica-miembros.html','gramatica.html','vocabulario.html',
                 'listening.html','speaking.html','writing.html','mixto.html','plan-estudio.html','errores.html','palabras.html','juego.html'];
    if(LISTA.indexOf(p) < 0) return;
    window.__iclXPCargado = true;
    var s = document.createElement('script');
    s.src = '/experiencia.js?v=20261215a';
    s.defer = true;
    document.head.appendChild(s);
  }catch(e){}
})();
