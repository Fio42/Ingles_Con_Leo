/* =========================================================
   Inglés con Leo · Fase 6 · Iconos protagonistas (PILOTO, 10 iconos)
   Para tarjetas principales, habilidades, cursos y retos. Los iconos funcionales (navegación, ajustes) siguen en v4-icons.js.
   Una sola gramática visual, la misma de los botones de la academia:
   - luz desde arriba a la izquierda: degradado claro→base en la cara, brillo blanco suave arriba;
   - «canto» inferior más oscuro de 4 px (como el relieve de los botones): da volumen 2.5D sin motores 3D;
   - sombra de contacto elíptica y suave; trazos redondeados; un color por área (el mismo de su sección).
   SVG en línea, sin peticiones extra (~1 KB por icono). Se dibuja con aria-hidden: el texto de la tarjeta da el nombre.
   ========================================================= */
(function(){
  var A = window.K_ART = window.K_ART || {};
  /* color base y su canto (más oscuro) por área */
  var C = {
    brand: ['#4C6BFF', '#2D4BF0', '#1A2C9E'], grape: ['#9A7BFF', '#7656F5', '#4B2FB8'], teal: ['#2BD4C2', '#0EA396', '#07655D'],
    flame: ['#FFB547', '#FF8A1F', '#C2540A'], coral: ['#FF7A7A', '#F24E5E', '#A8263A'], mint: ['#5BE39A', '#22C36B', '#13804A'],
    marker: ['#FFE07A', '#FFC928', '#C28E00'], mend: ['#3FD0E0', '#12A7BC', '#0A6B7A'], ink: ['#FFFFFF', '#E9EDFF', '#AEB8E6']
  };
  function defs(id, names){
    return '<defs>' + names.map(function(n){ var c = C[n]; return '<linearGradient id="' + id + n + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".7" stop-color="' + c[1] + '"/></linearGradient>'; }).join('') +
      '<radialGradient id="' + id + 's" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".32"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>';
  }
  /* pieza con volumen: canto (desplazado 4 px abajo) + cara con degradado + brillo */
  function solid(id, n, d, hi){
    return '<path d="' + d + '" fill="' + C[n][2] + '" transform="translate(0 4)"/><path d="' + d + '" fill="url(#' + id + n + ')"/>' + (hi ? '<path d="' + hi + '" fill="#fff" opacity=".35"/>' : '');
  }
  function svg(id, body){ return '<svg class="ico6" viewBox="0 0 64 64" aria-hidden="true" focusable="false">' + body + '</svg>'; }
  function shadow(id, w){ return '<ellipse cx="32" cy="58" rx="' + (w || 20) + '" ry="4.5" fill="url(#' + id + 's)"/>'; }
  var W = '#FFFFFF';

  var HERO = {
    /* Practicar: mazo de tarjetas de ejercicio con un acierto (no el lápiz genérico) */
    practicar: (function(id, c){ return svg(id, defs(id, ['brand']) + shadow(id, 21) +
      '<rect x="17" y="10" width="34" height="38" rx="8" fill="' + c[2] + '" opacity=".55" transform="rotate(10 34 29)"/>' +
      solid(id, 'brand', 'M19 14a7 7 0 0 1 7-7h18a7 7 0 0 1 7 7v28a7 7 0 0 1-7 7H26a7 7 0 0 1-7-7z', 'M24 10h18a4 4 0 0 1 4 3H22a4 4 0 0 1 2-3z') +
      '<circle cx="35" cy="28" r="10.5" fill="' + W + '"/><path d="m29.5 28.2 3.9 3.9 7.2-7.6" fill="none" stroke="' + c[1] + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>'); })('h6pr', C.brand),

    /* Academia: birrete sobre un libro (estudio con método) */
    academia: (function(id, c){ return svg(id, defs(id, ['brand', 'grape']) + shadow(id, 22) +
      '<path d="M14 40h36v6a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z" fill="#E9EDFF"/><path d="M14 40h36v3H14z" fill="#C9D1F5"/>' +
      solid(id, 'grape', 'M12 38a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4v2H12z') +
      '<path d="M32 30v8" stroke="' + c[2] + '" stroke-width="3" />' +
      solid(id, 'brand', 'M32 9 57 20 32 31 7 20z', 'M32 12 50 20l-4 1.8L32 15.5 18 21.8 14 20z') +
      '<path d="M20 25v6c0 3 5.4 5.5 12 5.5S44 34 44 31v-6l-12 5.4z" fill="' + c[1] + '"/><path d="M20 25.5 32 31l12-5.5" fill="none" stroke="' + c[2] + '" stroke-width="1.5" opacity=".6"/>' +
      '<path d="M55 21v11" stroke="#FFC928" stroke-width="2.8" stroke-linecap="round"/><circle cx="55" cy="34" r="3.2" fill="#FFC928"/>'); })('h6ac', C.brand),

    /* Repasar errores: el error (x) que se convierte en acierto con el repaso circular */
    repasar: (function(id, c){ return svg(id, defs(id, ['mend']) + shadow(id, 20) +
      solid(id, 'mend', 'M32 8a22 22 0 1 1-22 22A22 22 0 0 1 32 8z', 'M20 14a18 18 0 0 1 22-3 22 22 0 0 0-22 9z') +
      '<path d="M45.5 21.5A15 15 0 1 0 47 32" fill="none" stroke="' + W + '" stroke-width="4" stroke-linecap="round"/><path d="m47.5 13.5-.8 9.2-9-.9z" fill="' + W + '"/>' +
      '<path d="m25.5 30.5 4.8 4.8 9-9.3" fill="none" stroke="' + W + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'); })('h6re', C.mend),

    /* Reto diario: hoja de calendario con la llama del día */
    reto: (function(id, c){ return svg(id, defs(id, ['flame', 'ink']) + shadow(id, 20) +
      solid(id, 'ink', 'M13 17a6 6 0 0 1 6-6h26a6 6 0 0 1 6 6v26a6 6 0 0 1-6 6H19a6 6 0 0 1-6-6z') +
      '<path d="M13 17a6 6 0 0 1 6-6h26a6 6 0 0 1 6 6v4H13z" fill="' + C.coral[1] + '"/><rect x="21" y="6" width="5" height="10" rx="2.5" fill="#5A6491"/><rect x="38" y="6" width="5" height="10" rx="2.5" fill="#5A6491"/>' +
      '<path d="M32 25c5 4 8 7.6 8 12a8 8 0 0 1-16 0c0-2.6 1.3-4.4 3-5.8.2 2.2 1.2 3.4 2.6 3.8C29 31 30 28 32 25z" fill="url(#' + id + 'flame)"/><path d="M32 34c2.4 2 3.6 3.7 3.6 5.4a3.6 3.6 0 0 1-7.2 0c0-1.6 1.4-3.4 3.6-5.4z" fill="#FFE07A"/>'); })('h6rt', C.flame),

    /* Gramática: bloques que encajan (palabras que forman una frase) */
    gramatica: (function(id, c){ return svg(id, defs(id, ['brand', 'grape']) + shadow(id, 23) +
      solid(id, 'grape', 'M9 33a4 4 0 0 1 4-4h14a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4z', 'M12 31h16a2 2 0 0 1 1.5.7H11a2 2 0 0 1 1-.7z') +
      solid(id, 'brand', 'M33 33a4 4 0 0 1 4-4h14a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H37a4 4 0 0 1-4-4z') +
      solid(id, 'brand', 'M21 13a4 4 0 0 1 4-4h14a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H25a4 4 0 0 1-4-4z', 'M24 11h16a2 2 0 0 1 1.5.7H23a2 2 0 0 1 1-.7z') +
      '<text x="32" y="25.5" text-anchor="middle" font-family="Baloo 2,Arial Rounded MT Bold,sans-serif" font-weight="800" font-size="13" fill="' + W + '">am</text>' +
      '<text x="20" y="45.5" text-anchor="middle" font-family="Baloo 2,Arial Rounded MT Bold,sans-serif" font-weight="800" font-size="14" fill="' + W + '">I</text>' +
      '<path d="M39 40h10M44 35v10" stroke="' + W + '" stroke-width="3.4" stroke-linecap="round" opacity=".9"/>'); })('h6gra', C.brand),

    /* Vocabulario: tarjeta de palabra con su dibujo (palabra + imagen) */
    vocabulario: (function(id, c){ return svg(id, defs(id, ['grape']) + shadow(id, 20) +
      solid(id, 'grape', 'M12 16a6 6 0 0 1 6-6h28a6 6 0 0 1 6 6v26a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6z', 'M17 13h30a4 4 0 0 1 3 2H14a4 4 0 0 1 3-2z') +
      '<rect x="17" y="15" width="30" height="18" rx="4" fill="' + W + '"/><circle cx="32" cy="25" r="6" fill="#F24E5E"/><path d="M32 19c.5-2 1.8-3 3.6-3.2-.3 1.8-1.5 3-3.6 3.2z" fill="#22C36B"/><ellipse cx="29.6" cy="23" rx="1.6" ry="1" fill="#fff" opacity=".6"/>' +
      '<rect x="21" y="38" width="22" height="4" rx="2" fill="' + W + '" opacity=".9"/>'); })('h6vo', C.grape),

    /* Listening: audífonos con volumen */
    listening: (function(id, c){ return svg(id, defs(id, ['teal']) + shadow(id, 21) +
      '<path d="M13 34v-4a19 19 0 0 1 38 0v4" fill="none" stroke="' + c[2] + '" stroke-width="5.5" stroke-linecap="round" transform="translate(0 2)"/>' +
      '<path d="M13 34v-4a19 19 0 0 1 38 0v4" fill="none" stroke="url(#' + id + 'teal)" stroke-width="5.5" stroke-linecap="round"/>' +
      solid(id, 'teal', 'M9 36a5 5 0 0 1 5-5h4a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3h-4a5 5 0 0 1-5-5z', 'M12 33h6a2 2 0 0 1 1.6.8H10.4A4 4 0 0 1 12 33z') +
      solid(id, 'teal', 'M55 36a5 5 0 0 0-5-5h-4a3 3 0 0 0-3 3v14a3 3 0 0 0 3 3h4a5 5 0 0 0 5-5z', 'M46 33h6a4 4 0 0 1 1.6.8H44.4A2 2 0 0 1 46 33z') +
      '<path d="M27 37q2.6 3 0 6M31.5 34.5q4.5 5.5 0 11" fill="none" stroke="' + c[1] + '" stroke-width="2.6" stroke-linecap="round" opacity=".75"/>'); })('h6li', C.teal),

    /* Speaking: micrófono con onda de voz */
    speaking: (function(id, c){ return svg(id, defs(id, ['coral']) + shadow(id, 16) +
      '<path d="M19 30a13 13 0 0 0 26 0" fill="none" stroke="#5A6491" stroke-width="3.6" stroke-linecap="round"/><path d="M32 43v7M25 51h14" stroke="#5A6491" stroke-width="3.6" stroke-linecap="round"/>' +
      solid(id, 'coral', 'M24 15a8 8 0 0 1 16 0v14a8 8 0 0 1-16 0z', 'M27 12a6 6 0 0 1 5-3 7 7 0 0 0-4 5v12h-1z') +
      '<path d="M26 19h5M26 24h5" stroke="' + c[2] + '" stroke-width="2" stroke-linecap="round" opacity=".5"/>' +
      '<path d="M50 14q3.4 5 0 10M54.5 11q6 8.5 0 17" fill="none" stroke="' + c[1] + '" stroke-width="2.8" stroke-linecap="round"/>'); })('h6sp', C.coral),

    /* Writing: cuaderno con renglones y la punta de una pluma */
    writing: (function(id, c){ return svg(id, defs(id, ['ink', 'marker']) + shadow(id, 21) +
      solid(id, 'ink', 'M13 13a5 5 0 0 1 5-5h22a5 5 0 0 1 5 5v32a5 5 0 0 1-5 5H18a5 5 0 0 1-5-5z') +
      '<path d="M13 13a5 5 0 0 1 5-5h4v42h-4a5 5 0 0 1-5-5z" fill="' + C.brand[1] + '"/><path d="M27 19h12M27 26h12M27 33h7" stroke="#AEB8E6" stroke-width="2.4" stroke-linecap="round"/>' +
      '<g transform="rotate(38 46 36)">' + solid(id, 'marker', 'M42 16a4 4 0 0 1 8 0v26l-4 8-4-8z', 'M43.5 14a3 3 0 0 1 3-1.5 4 4 0 0 0-2 3.5v24h-1z') + '<path d="M42 40h8l-4 10z" fill="#FBE2B5"/><path d="M44.6 46.5h2.8L46 50z" fill="#3A2600"/></g>'); })('h6wr', C.marker),

    /* Lectura: libro abierto con páginas */
    lectura: (function(id, c){ return svg(id, defs(id, ['mint']) + shadow(id, 23) +
      solid(id, 'mint', 'M6 18c9-3 18-2 26 3 8-5 17-6 26-3v30c-9-3-18-2-26 3-8-5-17-6-26-3z') +
      '<path d="M9.5 19.5c7.5-2 15-1 21 2.6V46c-6-3.4-13.5-4.4-21-2.6z" fill="' + W + '"/><path d="M54.5 19.5c-7.5-2-15-1-21 2.6V46c6-3.4 13.5-4.4 21-2.6z" fill="#F1F4FF"/>' +
      '<path d="M14 26c4-1 8-.6 12 1M14 31.5c4-1 8-.6 12 1M14 37c4-1 8-.6 12 1M38 27c4-1.6 8-2 12-1M38 32.5c4-1.6 8-2 12-1M38 38c4-1.6 8-2 12-1" stroke="#AEB8E6" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M44 16v10l3-2.2 3 2.2V15.2" fill="' + C.coral[1] + '"/>'); })('h6le', C.mint)
  };
  A.HERO = HERO;

  /* =========================================================
     Fase 7 · Sistema central de iconos protagonistas (18)
     Un solo registro para todo el sitio: nombre, archivo definitivo y respaldo.
     - Mientras un icono no tenga su imagen definitiva (listo:false), se sigue viendo el de siempre
       (el SVG de arriba o el icono funcional de v4-icons.js): no cambia nada en pantalla.
     - Cuando llegue la imagen: copiar los dos WebP a img/iconos/ y poner listo:true en su fila. Nada más.
     - Archivos: img/iconos/leo-<clave>-128.webp y -256.webp (cuadrados, fondo transparente).
       Opcional: -oscuro-128/-256.webp si en modo oscuro necesita otra versión (oscuro:true).
     - El hueco está reservado con el tamaño de la tarjeta (sin saltos de diseño, CLS 0) y la imagen
       carga en diferido. Si falla, vuelve sola al icono de respaldo.
     Uso: K.ART.iconoLeo('racha', 'lg')  ·  tamaños: sm 32 · md 48 · lg 56 · xl 96 (px CSS)
     ========================================================= */
  var R = A.ICONOS_LEO = [
    { k: 'practicar',   n: 'Practicar',             listo: false },
    { k: 'academia',    n: 'Academia',              listo: false },
    { k: 'repasar',     n: 'Repasar errores',       listo: false },
    { k: 'reto',        n: 'Reto diario',           listo: false },
    { k: 'gramatica',   n: 'Gramática',             listo: false },
    { k: 'vocabulario', n: 'Vocabulario',           listo: false },
    { k: 'listening',   n: 'Listening',             listo: false },
    { k: 'speaking',    n: 'Speaking',              listo: false },
    { k: 'writing',     n: 'Writing',               listo: false },
    { k: 'lectura',     n: 'Lectura',               listo: false },
    { k: 'racha',       n: 'Racha',                 listo: false, i4: 'flame' },
    { k: 'insignias',   n: 'Insignias',             listo: false, i4: 'badge' },
    { k: 'plan',        n: 'Plan de estudio',       listo: false, i4: 'plan' },
    { k: 'rush',        n: 'English Rush',          listo: false, i4: 'rush' },
    { k: 'clases',      n: 'Clases interactivas',   listo: false, i4: 'clases' },
    { k: 'examenes',    n: 'Exámenes',              listo: false, i4: 'exam' },
    { k: 'aprender',    n: 'Modo aprender',         listo: false, i4: 'lesson' },
    { k: 'progreso',    n: 'Progreso',              listo: false, i4: 'progreso' }
  ];
  var BY = {}, SVG0 = {}; R.forEach(function(r){ BY[r.k] = r; if(HERO[r.k]) SVG0[r.k] = HERO[r.k]; });
  var PX = { sm: 32, md: 48, lg: 56, xl: 96 };
  function respaldo(k){
    var r = BY[k] || {};
    if(SVG0[k]) return SVG0[k];
    var I4 = A.I4 || {};
    if(r.i4 === 'flame' && A.flame) return A.flame('on');
    return (r.i4 && I4[r.i4]) || '';
  }
  function src(k, dark, w){ return 'img/iconos/leo-' + k + (dark ? '-oscuro' : '') + '-' + w + '.webp'; }
  function img(k, dark, px, r){
    return '<img class="k-hico__img' + (r.oscuro ? (dark ? ' k-hico__img--oscuro' : ' k-hico__img--claro') : '') + '" src="' + src(k, dark, 128) + '"' +
      ' srcset="' + src(k, dark, 128) + ' 128w, ' + src(k, dark, 256) + ' 256w" sizes="' + px + 'px" width="' + px + '" height="' + px + '"' +
      ' alt="" loading="lazy" decoding="async" data-k="' + k + '">';
  }
  A.iconoListo = function(k){ return !!(BY[k] && BY[k].listo); };
  /* Devuelve el HTML del icono: la imagen definitiva si está lista, o el respaldo. Decorativo (el texto de la tarjeta lo nombra). */
  A.iconoLeo = function(k, size){
    var r = BY[k]; if(!r) return '';
    if(!r.listo) return respaldo(k);
    var px = PX[size] || PX.md;
    return '<span class="k-hico" style="--k-hico:' + px + 'px" aria-hidden="true">' + img(k, false, px, r) + (r.oscuro ? img(k, true, px, r) : '') + '</span>';
  };
  /* Los sitios que ya usan K.ART.HERO (Inicio y Practicar) reciben la imagen definitiva sin tocar su código. */
  R.forEach(function(r){ if(r.listo){ HERO[r.k] = A.iconoLeo(r.k, r.k === 'practicar' ? 'xl' : 'lg'); } });
  /* Si una imagen no carga (sin red, archivo ausente), se reemplaza por su icono de respaldo. */
  if(!A.__hicoErr){
    A.__hicoErr = true;
    document.addEventListener('error', function(e){
      var t = e.target; if(!t || !t.classList || !t.classList.contains('k-hico__img')) return;
      var box = t.closest('.k-hico'); if(!box || box.__fb) return; box.__fb = true;
      var k = t.getAttribute('data-k'); box.classList.add('k-hico--fb'); box.innerHTML = respaldo(k);
    }, true);
  }
})();
