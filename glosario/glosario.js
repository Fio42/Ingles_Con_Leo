/* Glosario: menu movil, audio (sin autoplay), buscador, filtros y A-Z */
(function(){
  'use strict';

  /* Menu movil (mismo comportamiento que app.js) */
  var burger = document.querySelector('.nav-burger');
  var links = document.querySelector('.nav-links');
  if(burger && links){
    var close = function(){ links.classList.remove('mnav-open'); burger.setAttribute('aria-expanded','false'); };
    burger.setAttribute('aria-expanded','false');
    burger.addEventListener('click', function(e){
      e.stopPropagation();
      var open = links.classList.contains('mnav-open');
      if(open){ close(); } else { links.classList.add('mnav-open'); burger.setAttribute('aria-expanded','true'); }
    });
    links.addEventListener('click', function(e){ if(e.target.closest('a')) close(); });
    document.addEventListener('click', function(e){
      if(links.classList.contains('mnav-open') && !e.target.closest('.nav-links') && !e.target.closest('.nav-burger')) close();
    });
    window.addEventListener('resize', function(){ if(window.innerWidth >= 900) close(); });
  }

  /* Audio: una pista a la vez, solo al tocar */
  var current = null, currentBtn = null;
  function stop(){
    if(current){ current.pause(); current = null; }
    if(currentBtn){ currentBtn.disabled = false; currentBtn = null; }
  }
  document.querySelectorAll('.gl-play').forEach(function(btn){
    btn.addEventListener('click', function(){
      stop();
      var a = new Audio(btn.getAttribute('data-audio'));
      current = a; currentBtn = btn; btn.disabled = true;
      a.addEventListener('ended', stop, { once:true });
      a.addEventListener('error', function(){ stop(); btn.hidden = true; }, { once:true });
      var p = a.play();
      if(p && p.catch) p.catch(function(){ stop(); });
      if(typeof gtag === 'function') gtag('event', 'glosario_audio', { page: location.pathname });
    });
  });

  /* Miembros: "Practicar este tema". La pista la deja backend.js al verificar la cuenta
     (solo para mostrar; las paginas de miembros siempre verifican de verdad). */
  try{
    var hint = JSON.parse(localStorage.getItem('leo_member_hint') || 'null');
    if(hint && hint.m === 1 && Date.now() - hint.t < 7 * 86400000){
      var box = document.querySelector('.gl-tema');
      if(box){
        box.hidden = false;
        var free = document.querySelector('.article-cta');   // "practicar gratis" no aplica a miembros
        if(free) free.style.display = 'none';
        var qs = new URLSearchParams(location.search);
        if(qs.get('via') === 'rec' && qs.get('tema') === box.getAttribute('data-tema')){
          var ctx = box.querySelector('.gl-tema-context'); if(ctx) ctx.hidden = false;
        }
      }
    }
  }catch(e){}

  /* Mini práctica de la ficha (datos en <script class="gl-mini-data">, los arma tools/glosario/mini_practica.js).
     Opciones y fichas se mezclan en cada intento. */
  (function(){
    var sec = document.querySelector('.gl-mini');
    var dataEl = sec && sec.querySelector('.gl-mini-data');
    var box = sec && sec.querySelector('.gl-mini-box');
    if(!dataEl || !box) return;
    var D; try{ D = JSON.parse(dataEl.textContent); }catch(e){ return; }
    if(!D || !D.q || !D.q.length) return;
    var idx = 0, ok = 0, started = false;
    function ev(name, extra){ try{ if(typeof gtag === 'function') gtag('event', name, Object.assign({ ficha: D.slug }, extra || {})); }catch(e){} }
    function el(tag, cls, text){ var n = document.createElement(tag); if(cls) n.className = cls; if(text != null) n.textContent = text; return n; }
    function shuffle(a){ a = a.slice(); for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function sentenceWithBlank(s){
      var p = el('p', 'gl-mini-s');
      s.split('___').forEach(function(part, i){ if(i) p.appendChild(el('span', 'gl-mini-blank', '____')); p.appendChild(document.createTextNode(part)); });
      return p;
    }
    function progress(){ return el('p', 'gl-mini-n', 'Pregunta ' + (idx + 1) + ' de ' + D.q.length); }
    function mark(){ if(!started){ started = true; ev('glosario_mini_inicio'); } }
    function next(container, good, msg){
      if(good) ok++;
      var fb = el('p', 'gl-mini-fb ' + (good ? 'ok' : 'no'), good ? '¡Bien!' : msg);
      container.appendChild(fb);
      var b = el('button', 'btn btn-primary gl-mini-next', idx + 1 < D.q.length ? 'Siguiente →' : 'Ver resultado →');
      b.type = 'button';
      b.addEventListener('click', function(){ idx++; render(); });
      container.appendChild(b);
      b.focus({ preventScroll: true });
    }
    function renderChoice(q, titulo){
      var wrap = el('div');
      wrap.appendChild(progress());
      wrap.appendChild(el('p', 'gl-mini-q', titulo));
      if(q.s) wrap.appendChild(sentenceWithBlank(q.s));
      if(q.es) wrap.appendChild(el('p', 'gl-mini-es', q.es));
      var opts = el('div', 'gl-mini-opts');
      var order = shuffle(q.o.map(function(_, i){ return i; }));
      order.forEach(function(i){
        var b = el('button', 'gl-mini-opt', q.o[i]); b.type = 'button';
        b.addEventListener('click', function(){
          mark();
          Array.prototype.forEach.call(opts.children, function(x){ x.disabled = true; });
          var good = i === q.a;
          b.classList.add(good ? 'ok' : 'no');
          if(!good) opts.children[order.indexOf(q.a)].classList.add('ok');
          var msg = 'La respuesta correcta es: ' + q.o[q.a] + '.' + (q.x ? ' ' + q.x : (D.r ? ' ' + D.r : ''));
          next(wrap, good, msg);
        });
        opts.appendChild(b);
      });
      wrap.appendChild(opts);
      return wrap;
    }
    function renderOrder(q){
      var wrap = el('div');
      wrap.appendChild(progress());
      wrap.appendChild(el('p', 'gl-mini-q', 'Ordena la frase'));
      if(q.es) wrap.appendChild(el('p', 'gl-mini-es', q.es));
      var line = el('div', 'gl-mini-line'); line.setAttribute('aria-label', 'Tu frase');
      var bank = el('div', 'gl-mini-bank');
      var target = q.w.join(' ');
      var order = shuffle(q.w.map(function(_, i){ return i; }));
      for(var tries = 0; tries < 5 && order.map(function(i){ return q.w[i]; }).join(' ') === target; tries++) order = shuffle(order);
      var check = el('button', 'btn btn-primary gl-mini-next', 'Comprobar'); check.type = 'button'; check.disabled = true;
      function update(){ check.disabled = bank.querySelectorAll('.gl-mini-chip').length > 0; }
      order.forEach(function(i){
        var c = el('button', 'gl-mini-chip', q.w[i]); c.type = 'button';
        c.addEventListener('click', function(){ mark(); (c.parentNode === bank ? line : bank).appendChild(c); update(); });
        bank.appendChild(c);
      });
      check.addEventListener('click', function(){
        var built = Array.prototype.map.call(line.children, function(c){ return c.textContent; }).join(' ');
        Array.prototype.forEach.call(line.children, function(c){ c.disabled = true; });
        check.remove();
        var good = built.toLowerCase() === target.toLowerCase();
        line.classList.add(good ? 'ok' : 'no');
        next(wrap, good, 'Así queda: ' + target + q.fin);
      });
      wrap.appendChild(line); wrap.appendChild(bank); wrap.appendChild(check);
      return wrap;
    }
    function renderEnd(){
      ev('glosario_mini_fin', { aciertos: ok, total: D.q.length });
      var wrap = el('div', 'gl-mini-end');
      wrap.appendChild(el('p', 'gl-mini-score', 'Acertaste ' + ok + ' de ' + D.q.length + '.'));
      wrap.appendChild(el('p', 'gl-mini-msg', ok === D.q.length ? '¡Excelente! Ya dominas ' + D.t + '. Sigue con ejercicios cortos para que no se te olvide.' : 'Vas bien. Repasa la ficha y sigue con ejercicios cortos: así se fija.'));
      // Miembros (bloque «Practicar este tema» visible): el botón lleva a su Plan de ese tema, no a la práctica gratis.
      var tema = document.querySelector('.gl-tema:not([hidden]) a.btn');
      var go = el('a', 'btn btn-primary', tema ? 'Practicar este tema →' : 'Sigue practicando gratis →'); go.href = tema ? tema.getAttribute('href') : D.p;
      go.addEventListener('click', function(){ ev('glosario_mini_cta', { miembro: tema ? 1 : 0 }); });
      wrap.appendChild(go);
      if(!tema) wrap.appendChild(el('p', 'gl-mini-foot', 'Con tu cuenta gratis guardas tu progreso y Riso AI te prepara repasos con tus errores.'));
      var again = el('button', 'gl-mini-again', 'Repetir'); again.type = 'button';
      again.addEventListener('click', function(){ idx = 0; ok = 0; render(); });
      wrap.appendChild(again);
      return wrap;
    }
    function render(){
      box.innerHTML = '';
      var q = D.q[idx];
      if(!q){ box.appendChild(renderEnd()); return; }
      if(q.k === 'elige') box.appendChild(renderChoice(q, 'Elige la palabra que falta'));
      else if(q.k === 'bien') box.appendChild(renderChoice(q, '¿Cuál está bien dicha?'));
      else if(q.k === 'ordena') box.appendChild(renderOrder(q));
      else { idx++; render(); }
    }
    render();
  })();

  /* Buscador + filtros + A-Z (solo en el indice) */
  var list = document.getElementById('gl-list');
  if(!list) return;
  var input = document.getElementById('gl-q');
  var count = document.getElementById('gl-count');
  var none = document.getElementById('gl-none');
  var popular = document.querySelector('.gl-popular');
  var rows = Array.prototype.slice.call(list.querySelectorAll('.gl-row'));
  var sections = Array.prototype.slice.call(list.querySelectorAll('.gl-letter'));
  var letterLinks = Array.prototype.slice.call(document.querySelectorAll('.gl-az a'));
  var filters = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
  var active = 'todo';
  var total = rows.length;

  /* La puntuacion no cambia la palabra buscada: mustn't, mustn’t y mustnt
     deben llevar a la misma entrada. Conservamos solo letras y numeros para
     que espacios, guiones y apostrofes no hagan la busqueda fragil. */
  function norm(s){
    return String(s).toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g,'')
      .replace(/[\u2018\u2019\u02bc\uff07']/g,'')
      .replace(/[^a-z0-9]+/g,'');
  }

  function apply(){
    var q = norm(input.value.trim());
    var shown = 0;
    rows.forEach(function(r){
      var okType = active === 'todo' || (' ' + r.getAttribute('data-tipo') + ' ').indexOf(' ' + active + ' ') > -1;
      var okText = !q || r.getAttribute('data-q').indexOf(q) > -1;
      var ok = okType && okText;
      r.hidden = !ok;
      if(ok) shown++;
    });
    sections.forEach(function(s){
      var any = s.querySelector('.gl-row:not([hidden])');
      s.hidden = !any;
      var l = s.getAttribute('data-letter');
      letterLinks.forEach(function(a){ if(a.getAttribute('data-letter') === l) a.classList.toggle('off', !any); });
    });
    var filtering = !!q || active !== 'todo';
    if(popular) popular.hidden = filtering;
    none.hidden = shown !== 0;
    count.textContent = filtering ? (shown + (shown === 1 ? ' resultado' : ' resultados')) : (total + ' entradas');
  }

  input.addEventListener('input', apply);
  filters.forEach(function(b){
    b.addEventListener('click', function(){
      active = b.getAttribute('data-filter');
      filters.forEach(function(x){ var on = x === b; x.classList.toggle('active', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      apply();
    });
  });
  try{
    var qs = new URLSearchParams(location.search).get('q');
    if(qs) input.value = qs;
  }catch(e){}
  apply();
})();

/* Tema 2.0: el oscuro ya lo pone style.css sin JavaScript; aquí se aplica la preferencia
   guardada (Claro/Auto) y aparece el selector de tema en la cabecera. */
(function(){ if(window.ICL_TEMA) return; var s = document.createElement('script'); s.src = '/tema.js?v=20261129r'; document.head.appendChild(s); })();
