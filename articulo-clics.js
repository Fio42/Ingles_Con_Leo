/* Medición de clics internos desde los artículos (14 dic 2026, pedido de Leo).
   Qué mide: cuando alguien toca un enlace de un artículo que lleva a otra página de inglesconleo.com, se envía UN evento
   de Google Analytics «articulo_clic_interno» con:
     pagina        el artículo de origen (sin «articulo-» ni «.html»)
     destino       la página de destino con sus datos útiles (skill, tema, curso, level), máximo 100 caracteres
     destino_tipo  ejercicio (practica con tema) · practica · curso (academia.html?curso=) · academia · registro (miembros)
                   · test_nivel · articulo · glosario · portada · otro
     cta_formato   recuadro (callout de práctica o curso) · boton · enlace (dentro del texto) · menu (cabecera, menú, índice)
                   · pie
     zona          arriba (primer 25 % del artículo) · medio · abajo (último 25 %) · menu · pie
     posicion      % del artículo donde está el enlace (0 = inicio, 100 = final), redondeado de 5 en 5
     seccion       número del subtítulo (h2) bajo el que está el enlace (0 = antes del primero)
   No cambia nada visible, no detiene ni retrasa la navegación y no toca los eventos que ya existían (por ejemplo
   articulo_practica_arriba del experimento 6, que sigue igual). Nada personal: ni textos escritos por el alumno ni datos
   de su cuenta. Un mismo enlace tocado dos veces en menos de 1,5 s cuenta una vez. Lo carga origen.js solo en
   /articulo-*.html. */
(function(){
  'use strict';
  if(window.__iclArticuloClics) return;                       // un solo oyente aunque el archivo se cargue dos veces
  if(!/^\/articulo-[a-z0-9-]+\.html$/i.test(location.pathname)) return;
  window.__iclArticuloClics = true;

  var pagina = location.pathname.replace(/^\/articulo-|\.html$/gi, '').slice(0, 60);
  var ultimo = { a: null, t: 0 };

  function tipoDestino(u){
    var p = u.pathname.toLowerCase(), q = u.searchParams;
    if(p === '/practica.html') return q.get('tema') ? 'ejercicio' : 'practica';
    if(p === '/academia.html') return q.get('curso') ? 'curso' : 'academia';
    if(p === '/academia-de-ingles.html') return 'academia';
    if(p === '/miembros.html') return 'registro';
    if(p === '/' || p === '/index.html') return 'portada';
    if(p === '/test-de-nivel-de-ingles.html') return 'test_nivel';
    if(/^\/ejercicios-/.test(p)) return 'ejercicio';
    if(/^\/articulo-/.test(p)) return 'articulo';
    if(/^\/glosario/.test(p)) return 'glosario';
    return 'otro';
  }
  function textoDestino(u){
    var keep = ['skill', 'tema', 'curso', 'level'], extra = [];
    keep.forEach(function(k){ var v = u.searchParams.get(k); if(v) extra.push(k + '=' + v); });
    return (u.pathname + (extra.length ? '?' + extra.join('&') : '')).slice(0, 100);
  }
  function ubicacion(a){
    if(a.closest('header, .nav-links, .mobile-nav, .article-toc')) return { zona: 'menu', formato: 'menu', pos: -1, sec: -1 };
    if(a.closest('footer')) return { zona: 'pie', formato: 'pie', pos: -1, sec: -1 };
    var art = a.closest('article') || document.querySelector('article') || document.body;
    var formato = a.closest('.ap-callout, .ap-course, .video-guia-actions') ? 'recuadro'
                : (/\bbtn\b/.test(a.className || '') ? 'boton' : 'enlace');
    var pos = -1, sec = 0;
    try{
      var ra = art.getBoundingClientRect(), rl = a.getBoundingClientRect();
      if(ra.height > 0) pos = Math.max(0, Math.min(100, Math.round(((rl.top - ra.top) / ra.height) * 20) * 5));
      var h2 = art.querySelectorAll('h2');
      for(var i = 0; i < h2.length; i++){
        if(h2[i].compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING) sec = i + 1; else break;
      }
    }catch(e){}
    var zona = pos < 0 ? 'medio' : (pos <= 25 ? 'arriba' : (pos >= 75 ? 'abajo' : 'medio'));
    return { zona: zona, formato: formato, pos: pos, sec: sec };
  }
  function alTocar(e){
    try{
      if(e.type === 'auxclick' && e.button !== 1) return;     // solo clic con la rueda (abrir en pestaña nueva)
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if(!a) return;
      var u = new URL(a.getAttribute('href'), location.href);
      if(u.origin !== location.origin) return;                 // enlaces externos: no
      if(u.pathname === location.pathname) return;             // saltos dentro del mismo artículo (índice): no
      var ahora = Date.now();
      if(ultimo.a === a && ahora - ultimo.t < 1500) return;    // doble toque
      ultimo = { a: a, t: ahora };
      var l = ubicacion(a);
      if(typeof gtag !== 'function') return;
      gtag('event', 'articulo_clic_interno', {
        pagina: pagina,
        destino: textoDestino(u),
        destino_tipo: tipoDestino(u),
        cta_formato: l.formato,
        zona: l.zona,
        posicion: l.pos,
        seccion: l.sec,
        transport_type: 'beacon'
      });
    }catch(err){}
  }
  document.addEventListener('click', alTocar, true);
  document.addEventListener('auxclick', alTocar, true);
})();
