/* =========================================================
   Inglés con Leo · Fase 7 · Aprendizaje visual (PILOTO, desactivado para el público)
   Una sola biblioteca de ilustraciones que se reutiliza en cursos, vocabulario y ejercicios:
   - ASSETS: cada dibujo existe una vez (img/aprende/<grupo>/<id>.webp).
   - FRASES y PALABRAS: asociaciones explícitas, revisadas a mano. «tired» sirve igual en TO BE y en el
     vocabulario de principiante y de fácil; la misma mesa y la misma pelota sirven para todas las
     preposiciones (fijadas con img:'prep-on' en cada pantalla). Así no hace falta un dibujo por ejercicio.
   - Regla anti-pistas: solo se muestra en explicaciones y DESPUÉS de responder. Nunca junto a una
     pregunta sin contestar ni en evaluaciones. No toca respuestas, opciones ni calificación.
   Activar para revisar: añadir ?visual=1 a la dirección (se recuerda en este navegador); ?visual=0 lo quita.
   Mientras el estilo no esté aprobado, el público no ve nada (PUBLICO = false).
   ========================================================= */
(function(){
  'use strict';
  var V = window.LeoVisual = window.LeoVisual || {};
  var PUBLICO = false;          /* poner true solo cuando Leo apruebe el estilo */
  var KEY = 'leo_visual_piloto';

  /* listo:true cuando el WebP definitivo esté en img/aprende/<grupo>/<id>.webp (cuadrado 320×320, transparente) */
  var ASSETS = {
    /* objetos cotidianos */
    water:   { g: 'objetos', alt: 'Un vaso de agua' },
    book:    { g: 'objetos', alt: 'Un libro' },
    table:   { g: 'objetos', alt: 'Una mesa' },
    chair:   { g: 'objetos', alt: 'Una silla' },
    bread:   { g: 'objetos', alt: 'Un pan' },
    apple:   { g: 'objetos', alt: 'Una manzana' },
    coffee:  { g: 'objetos', alt: 'Una taza de café' },
    cup:     { g: 'objetos', alt: 'Una taza vacía' },
    door:    { g: 'objetos', alt: 'Una puerta' },
    window:  { g: 'objetos', alt: 'Una ventana' },
    phone:   { g: 'objetos', alt: 'Un teléfono móvil' },
    bed:     { g: 'objetos', alt: 'Una cama' },
    shoes:   { g: 'objetos', alt: 'Un par de zapatos' },
    /* lugares */
    house:   { g: 'lugares', alt: 'Una casa' },
    school:  { g: 'lugares', alt: 'Una escuela' },
    /* emociones y estados */
    happy:   { g: 'emociones', alt: 'Una persona feliz' },
    sad:     { g: 'emociones', alt: 'Una persona triste' },
    tired:   { g: 'emociones', alt: 'Una persona cansada' },
    hungry:  { g: 'emociones', alt: 'Una persona con hambre' },
    /* profesiones */
    teacher: { g: 'profesiones', alt: 'Una profesora frente a la pizarra' },
    nurse:   { g: 'profesiones', alt: 'Un enfermero' },
    doctor:  { g: 'profesiones', alt: 'Una doctora' },
    student: { g: 'profesiones', alt: 'Un estudiante con su mochila' },
    /* preposiciones: siempre la misma mesa, la misma caja y la misma pelota */
    'prep-in':       { g: 'preposiciones', alt: 'La pelota dentro de la caja' },
    'prep-on':       { g: 'preposiciones', alt: 'La pelota sobre la mesa' },
    'prep-under':    { g: 'preposiciones', alt: 'La pelota debajo de la mesa' },
    'prep-next-to':  { g: 'preposiciones', alt: 'La pelota al lado de la caja' },
    'prep-behind':   { g: 'preposiciones', alt: 'La pelota detrás de la caja' },
    'prep-in-front': { g: 'preposiciones', alt: 'La pelota delante de la caja' },
    'prep-between':  { g: 'preposiciones', alt: 'La pelota entre dos cajas' }
  };

  /* Asociaciones EXPLÍCITAS (revisadas a mano). Una coincidencia de palabras no basta: «My brother isn't at home» no se ilustra
     con una casa, «They are doctors» no con UNA doctora, ni «next to the bank» con la pelota y la caja.
     - FRASES: frase exacta de un curso → dibujo que la representa de verdad. Un ejercicio o pantalla también puede fijarlo con img:'id'.
     - PALABRAS: tarjeta de vocabulario de UNA palabra → su dibujo (mismo número: «Shoe» no usa el par de zapatos). */
  var FRASES = {
    'she is tired today.': 'tired',
    'they are at school.': 'school',
    'my phone is new.': 'phone',
    'my shoes are new.': 'shoes'
  };
  var PALABRAS = {
    water: 'water', book: 'book', table: 'table', chair: 'chair', bread: 'bread', apple: 'apple', coffee: 'coffee', cup: 'cup',
    door: 'door', window: 'window', bed: 'bed', house: 'house', school: 'school', shoes: 'shoes', phone: 'phone',
    happy: 'happy', sad: 'sad', tired: 'tired', hungry: 'hungry', teacher: 'teacher', nurse: 'nurse', doctor: 'doctor', student: 'student'
  };
  var NEGACION = /\b(not|never|no)\b|n't\b/i;
  function norm(t){ return String(t || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[’]/g, "'"); }

  /* Dónde se permite: explicación, después de responder, o un ejercicio cuya consigna ES la asociación con la imagen. */
  var PERMITIDO = { explicacion: true, despues: true, asociacion: true };

  function store(){ try{ return window.localStorage; }catch(e){ return null; } }
  (function flag(){
    var m = /[?&]visual=([01])/.exec(location.search || ''); if(!m) return;
    var s = store(); if(!s) return;
    try{ if(m[1] === '1') s.setItem(KEY, '1'); else s.removeItem(KEY); }catch(e){}
  })();
  function piloto(){ var s = store(); try{ return !!(s && s.getItem(KEY) === '1'); }catch(e){ return false; } }

  V.activo = function(){ return PUBLICO || piloto(); };
  V.assets = ASSETS;
  V.archivo = function(id){ var a = ASSETS[id]; return a ? 'img/aprende/' + a.g + '/' + id + '.webp' : ''; };
  /* id del dibujo para una frase de curso: solo asociaciones explícitas y nunca en negaciones */
  V.frase = function(texto){ var t = norm(texto); if(!t || NEGACION.test(t)) return null; return FRASES[t] || null; };
  /* id del dibujo para una tarjeta de vocabulario de una sola palabra */
  V.palabra = function(word){ return PALABRAS[norm(word)] || null; };
  /* ¿Se dibuja algo aquí? Respeta la regla anti-pistas y, fuera del piloto, solo los dibujos terminados. */
  function visible(id, ctx){
    if(!id || !ASSETS[id] || !PERMITIDO[ctx] || !V.activo()) return false;
    return !!ASSETS[id].listo || piloto();
  }
  function css(){
    if(document.getElementById('lvCss')) return;
    var st = document.createElement('style'); st.id = 'lvCss';
    st.textContent = '.lv-fig{flex:0 0 auto;margin:0;width:var(--lv,56px);height:var(--lv,56px);border-radius:14px;line-height:0;position:relative}' +
      '.lv-fig img{width:100%;height:100%;object-fit:contain;display:block}' +
      '.lv-fig--pend{border:2px dashed rgba(120,130,170,.55);display:flex;align-items:center;justify-content:center;line-height:1.1;text-align:center;font:700 10px/1.15 system-ui,sans-serif;color:#7a84a8;padding:3px;box-sizing:border-box}' +
      '.lv-fig--lg{--lv:96px}.ac-item.lv-has{display:flex;align-items:center;gap:10px}.ac-item.lv-has .ac-item-txt{flex:1 1 auto}' +
      '.vocab-card.lv-has{display:flex;align-items:center;gap:14px}.vocab-card.lv-has .lv-fig{order:-1}';
    (document.head || document.documentElement).appendChild(st);
  }
  /* HTML del dibujo (o del hueco «pendiente» en el piloto). El hueco tiene tamaño fijo: no mueve el diseño. */
  V.html = function(id, ctx, size){
    if(!visible(id, ctx)) return '';
    css();
    var a = ASSETS[id], cls = 'lv-fig' + (size === 'lg' ? ' lv-fig--lg' : '');
    if(!a.listo) return '<figure class="' + cls + ' lv-fig--pend" data-lv="' + id + '" title="Ilustración pendiente: ' + a.alt + '">' + id + '</figure>';
    var px = size === 'lg' ? 96 : 56;
    return '<figure class="' + cls + '" data-lv="' + id + '"><img src="' + V.archivo(id) + '" width="' + px + '" height="' + px + '" alt="' + a.alt + '" loading="lazy" decoding="async" onerror="this.parentNode.remove()"></figure>';
  };
  /* Vocabulario: la tarjeta que aparece DESPUÉS de responder (palabra + traducción) gana su dibujo a la izquierda */
  V.vocabReveal = function(card, word){
    if(!card) return;
    var h = V.html(V.palabra(word), 'despues'); if(!h) return;
    card.innerHTML = h + '<div>' + card.innerHTML + '</div>'; card.classList.add('lv-has');
  };
  /* Igual que html() pero como nodo, para el código que arma el DOM con elementos */
  V.nodo = function(id, ctx, size){
    var h = V.html(id, ctx, size); if(!h) return null;
    var t = document.createElement('div'); t.innerHTML = h; return t.firstChild;
  };
})();
