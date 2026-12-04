/* Origen del primer contacto con el sitio (4 dic 2026, aprobado por Leo: medir canales de adquisición).
   Guarda en este navegador, una sola vez (90 días), POR DÓNDE llegó la persona la primera vez:
     s  canal: utm_source o el sitio que la trajo (google, tiktok, instagram, directo...)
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
    var fuente = limpio(q.get('utm_source'), 30);
    // Un paso dentro del mismo sitio sin dato guardado (por ejemplo, después de borrar los datos) no es un origen.
    if(!fuente && /(^|\.)inglesconleo\.com$/.test(host)) return;

    function canal(h){
      if(!h) return 'directo';
      if(/(^|\.)(gemini\.google\.com|claude\.ai|copilot\.microsoft\.com)$/.test(h)) return 'asistente-ia';
      if(/(^|\.)google\./.test(h)) return 'google';
      if(/(^|\.)bing\.com$/.test(h)) return 'bing';
      if(/(duckduckgo|yahoo|ecosia|yandex|search\.brave|qwant)\./.test(h)) return 'buscador';
      if(/(^|\.)tiktok\.com$/.test(h)) return 'tiktok';
      if(/(^|\.)instagram\.com$/.test(h)) return 'instagram';
      if(/(^|\.)(facebook\.com|fb\.com|fb\.me)$/.test(h)) return 'facebook';
      if(/(^|\.)(youtube\.com|youtu\.be)$/.test(h)) return 'youtube';
      if(/(^|\.)(whatsapp\.com|wa\.me)$/.test(h)) return 'whatsapp';
      if(/(^|\.)(t\.co|twitter\.com|x\.com)$/.test(h)) return 'x';
      if(/(^|\.)(chatgpt\.com|openai\.com)$/.test(h)) return 'chatgpt';
      if(/(^|\.)perplexity\.ai$/.test(h)) return 'perplexity';
      if(/^com\.|^org\.|^app\./.test(h)) return 'app';          // la app de Play (android-app://paquete)
      return limpio('ref.' + h, 30);
    }

    localStorage.setItem(K, JSON.stringify({
      s: fuente || canal(host),
      m: limpio(q.get('utm_medium'), 30),
      c: limpio(q.get('utm_campaign'), 60),
      p: limpio(location.pathname, 120),
      d: new Date().toISOString().slice(0, 10),
      t: Date.now()
    }));
  }catch(e){}
})();
