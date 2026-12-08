/* articulo-diferido.js · 8-dic-2026
   En los ARTÍCULOS, app.js (651 KB) y sus dependencias (Supabase, backend.js, temas.js) ya no se descargan mientras
   la página se está mostrando: se cargan después, cuando la persona interactúa (scroll, toque, tecla; no el simple movimiento del ratón) o cuando el
   navegador queda libre tras cargar la página (máximo ~3 s). Así el texto del artículo aparece antes en celulares con
   mala conexión y un fallo de descarga ya no rompe nada esencial (el menú vive en nav-base.js).
   Orden de ejecución garantizado (async=false). Al terminar inicia lo que antes se iniciaba en DOMContentLoaded
   (comentarios del artículo) y avisa con el evento «icl-app-lista». */
(function(){
  var me = document.currentScript;
  if(!me) return;
  var lista = (me.getAttribute('data-cargar') || '').split('|').filter(Boolean);
  var sri = me.getAttribute('data-sri') || '';
  var empezado = false;
  function listo(){
    try{
      if(typeof initArticleComments === 'function' && document.getElementById('article-comments')) initArticleComments();
    }catch(e){}
    try{ document.dispatchEvent(new CustomEvent('icl-app-lista')); }catch(e){}
  }
  function cargar(){
    if(empezado) return;
    empezado = true;
    quitar();
    var pendientes = lista.length;
    if(!pendientes){ listo(); return; }
    lista.forEach(function(src){
      var s = document.createElement('script');
      s.src = src;
      s.async = false;   // descarga en paralelo, ejecución en el orden de la lista
      if(sri && /supabase/.test(src)){ s.integrity = sri; s.crossOrigin = 'anonymous'; }
      s.onload = s.onerror = function(){ if(--pendientes === 0) listo(); };
      document.body.appendChild(s);
    });
  }
  /* Si alguien toca un botón de audio o un enlace medido antes de que llegue app.js, la llamada se guarda y se hace
     en cuanto app.js está listo (sus funciones reales reemplazan a estas al cargarse). */
  ['playAudioFile', 'trackLeoEvent'].forEach(function(nombre){
    if(typeof window[nombre] === 'function') return;
    var espera = function(){
      var args = arguments;
      cargar();
      document.addEventListener('icl-app-lista', function(){
        try{ if(typeof window[nombre] === 'function' && window[nombre] !== espera) window[nombre].apply(window, args); }catch(e){}
      }, { once: true });
    };
    window[nombre] = espera;
  });
  var evs = ['scroll', 'pointerdown', 'touchstart', 'keydown'];
  function quitar(){ evs.forEach(function(e){ removeEventListener(e, cargar, true); }); }
  evs.forEach(function(e){ addEventListener(e, cargar, { capture: true, passive: true, once: true }); });
  function alCargar(){
    var t = function(){ cargar(); };
    if('requestIdleCallback' in window) requestIdleCallback(t, { timeout: 3000 });
    else setTimeout(t, 1500);
  }
  if(document.readyState === 'complete') alCargar(); else addEventListener('load', alCargar);
})();
