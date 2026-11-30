/* =========================================================
   Inglés con Leo · Sonidos del inglés (PILOTO, Fase 8) · motor
   - Solo se califica lo que se ESCUCHA (elegir la palabra, igual o diferente, palabra dentro de una frase neutra).
   - Sin traducciones, imágenes ni contexto que delaten la respuesta antes de responder.
   - El micrófono es opcional: graba y te escuchas junto al modelo. NO califica acento ni sonidos.
   - Límite diario: el MISMO de la práctica gratis (app.js: freeDailyLimitReached, bumpFreeDailyExerciseCount,
     renderFreeDailyLimitReachedBlock). La sesión gratis trae solo los ejercicios que quedan hoy. Miembros: sin límite.
   - Retomar donde te quedaste: saveInflightSession / loadInflightSession de app.js.
   ========================================================= */
(function(){
  'use strict';
  var D = window.SONIDOS; if(!D) return;
  var root = document.getElementById('sndRoot'); if(!root) return;
  var SESSION = 10;                 /* ejercicios por sesión de un miembro */
  var esc = function(s){ return String(s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var has = function(f){ return typeof window[f] === 'function'; };
  function member(){ return window.__sndMember === true; }
  function left(){
    if(member()) return SESSION;
    try{
      if(typeof _leoAccessTier !== 'undefined' && _leoAccessTier === 'free') return Math.max(0, FREE_USER_DAILY_LIMIT - getFreeAcctExerciseCount());
      return Math.max(0, GUEST_EXERCISE_LIMIT - getLocalDailyCount());
    }catch(e){ return 0; }
  }
  function limitReached(){ return !member() && (has('freeDailyLimitReached') ? freeDailyLimitReached() : true); }
  function src(word, v){ return D.audio + word + '-' + v + '.mp3'; }
  function carrierSrc(word, k){ return D.audio + 'frase-' + word + '-' + (k + 1) + '.mp3'; }

  /* ---------- audio ---------- */
  var cur = null;
  function play(url, btn){
    try{ if(cur){ cur.pause(); } }catch(e){}
    var a = new Audio(url); cur = a;
    if(btn) btn.classList.add('is-playing');
    a.addEventListener('ended', function(){ if(btn) btn.classList.remove('is-playing'); });
    a.addEventListener('error', function(){ if(btn){ btn.classList.remove('is-playing'); btn.classList.add('is-missing'); btn.setAttribute('title', 'Audio pendiente'); } note('Este audio todavía no está disponible.'); });
    var p = a.play(); if(p && p.catch) p.catch(function(){});
    return a;
  }
  function playSeq(urls, btn){
    var i = 0; (function next(){ if(i >= urls.length) return; var a = play(urls[i++], btn); a.addEventListener('ended', function(){ setTimeout(next, 450); }); })();
  }
  function note(t){ var n = document.getElementById('sndNote'); if(n){ n.textContent = t; n.hidden = false; } }
  function pbtn(label, cls){ return '<button type="button" class="snd-play ' + (cls || '') + '"><span class="snd-play__ic" aria-hidden="true">▶</span><span>' + label + '</span></button>'; }

  /* ---------- pantalla: lista de pares ---------- */
  function home(){
    stop();
    root.innerHTML = '<p class="snd-lead">Elige un par. Primero escuchas cómo suena cada palabra y luego entrenas el oído.</p>' +
      '<div class="snd-grid">' + D.pairs.map(function(p){
        var saved = has('loadInflightSession') ? loadInflightSession('sonidos', p.id) : null;
        return '<a class="snd-pair" href="#' + p.id + '"><b>' + p.a.w + ' / ' + p.b.w + '</b><small>' + esc(p.sonidos) + (saved ? ' · a medias' : '') + '</small></a>';
      }).join('') + '</div>';
  }

  /* ---------- pantalla: explicación del par ---------- */
  function explain(p){
    stop();
    var side = function(x, how){
      return '<div class="snd-word"><div class="snd-word__w" lang="en">' + x.w + '</div><div class="snd-word__ipa">' + esc(x.ipa) + '</div>' +
        '<div class="snd-word__btns">' + pbtn('Voz de mujer', 'js-f') + pbtn('Voz de hombre', 'js-m') + '</div><p>' + esc(how) + '</p></div>';
    };
    var saved = has('loadInflightSession') ? loadInflightSession('sonidos', p.id) : null;
    var n = left();
    root.innerHTML = '<a class="snd-back" href="#">← Todos los pares</a>' +
      '<h2 class="snd-h2" lang="en">' + p.a.w + ' / ' + p.b.w + ' <small>' + esc(p.sonidos) + '</small></h2>' +
      '<div class="snd-words" data-a="' + p.a.w + '" data-b="' + p.b.w + '">' + side(p.a, p.a_how) + side(p.b, p.b_how) + '</div>' +
      '<p class="snd-tip"><b>Consejo:</b> ' + esc(p.tip) + '</p>' +
      '<p class="snd-voices">Los ejemplos usan voces naturales del sitio (no son la voz del Profe Leo).</p>' +
      (limitReached() ? '<div id="sndLimit"></div>' :
        '<button type="button" class="btn btn-primary snd-start">' + (saved ? 'Seguir donde lo dejé' : 'Entrenar el oído') + '</button>' +
        (member() ? '' : '<p class="snd-left">Hoy te quedan ' + n + ' ' + (n === 1 ? 'ejercicio gratis' : 'ejercicios gratis') + '.</p>')) +
      repeatBlock(p) + '<p id="sndNote" class="snd-note" hidden></p>';
    root.querySelectorAll('.snd-word').forEach(function(el, i){
      var w = i ? p.b.w : p.a.w;
      el.querySelector('.js-f').addEventListener('click', function(){ play(src(w, 'f'), this); });
      el.querySelector('.js-m').addEventListener('click', function(){ play(src(w, 'm'), this); });
    });
    var st = root.querySelector('.snd-start'); if(st) st.addEventListener('click', function(){ session(p); });
    var lim = document.getElementById('sndLimit'); if(lim && has('renderFreeDailyLimitReachedBlock')) lim.innerHTML = renderFreeDailyLimitReachedBlock([]);
    wireRepeat(p);
  }

  /* ---------- escuchar y repetir (opcional, sin nota) ---------- */
  function canRecord(){ return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder && window.isSecureContext && has('recordedAudioBlob')); }
  function repeatBlock(p){
    return '<section class="snd-rep"><h3>Escucha y repite</h3><p>Escucha el modelo y dilo en voz alta. Si quieres, grábate y compara. Esto no se califica.</p>' +
      '<div class="snd-rep__row">' + [p.a.w, p.b.w].map(function(w){ return '<div class="snd-rep__w" data-w="' + w + '"><b lang="en">' + w + '</b>' + pbtn('Modelo', 'js-model') +
        (canRecord() ? '<button type="button" class="snd-rec js-rec">● Grabarme</button><button type="button" class="snd-play js-mine" hidden>▶ Mi voz</button>' : '') + '</div>'; }).join('') + '</div>' +
      (canRecord() ? '<p class="snd-small">Tu grabación se queda en tu teléfono o computadora: no se envía ni se guarda.</p>' :
        '<p class="snd-small">Este navegador no permite grabar aquí. Repite en voz alta justo después del modelo: es igual de útil.</p>') + '</section>';
  }
  var rec = null;
  function wireRepeat(p){
    root.querySelectorAll('.snd-rep__w').forEach(function(box){
      var w = box.getAttribute('data-w'), mine = null;
      box.querySelector('.js-model').addEventListener('click', function(){ play(src(w, 'f'), this); });
      var rb = box.querySelector('.js-rec'), mb = box.querySelector('.js-mine');
      if(!rb) return;
      rb.addEventListener('click', function(){
        if(rec){ try{ rec.stop(); }catch(e){} return; }
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream){
          var chunks = []; rec = new MediaRecorder(stream);
          rec.ondataavailable = function(e){ if(e.data && e.data.size) chunks.push(e.data); };
          rec.onstop = function(){
            stream.getTracks().forEach(function(t){ t.stop(); });
            if(mine) URL.revokeObjectURL(mine);
            var recorder = rec; mine = URL.createObjectURL(recordedAudioBlob(chunks, recorder)); rec = null;   /* el mismo tipo de audio que el resto del sitio (iPhone mp4, Chrome webm) */
            rb.textContent = '● Grabar otra vez'; rb.classList.remove('is-rec'); mb.hidden = false;
          };
          rec.start(); rb.textContent = '■ Detener'; rb.classList.add('is-rec');
          setTimeout(function(){ if(rec && rec.state === 'recording') rec.stop(); }, 4000);
        }).catch(function(){ note('No pudimos usar el micrófono. Puedes repetir en voz alta sin grabarte.'); });
      });
      mb.addEventListener('click', function(){ if(mine) play(mine, mb); });
    });
  }

  /* ---------- sesión de escucha (lo único que se califica) ---------- */
  function rnd(n){ return Math.floor(Math.random() * n); }
  function build(p, n){
    var kinds = ['elegir', 'igual', 'frase'], out = [];
    for(var i = 0; i < n; i++){
      var k = kinds[i % 3], w = rnd(2) ? p.b.w : p.a.w, v = rnd(2) ? 'f' : 'm';
      if(k === 'elegir') out.push({ k: k, w: w, v: v });
      else if(k === 'frase'){ var c = rnd(D.carriers.length); out.push({ k: k, w: w, c: c, v: c === 0 ? 'f' : 'm' }); }
      else { var same = Math.random() < 0.4, w2 = same ? w : (w === p.a.w ? p.b.w : p.a.w); out.push({ k: k, w: w, w2: w2, v: v, same: same }); }
    }
    return out;
  }
  function urlsOf(it){
    if(it.k === 'elegir') return [src(it.w, it.v)];
    if(it.k === 'frase') return [carrierSrc(it.w, it.c)];
    return [src(it.w, it.v), src(it.w2, it.v)];   /* misma voz: la diferencia está solo en el sonido */
  }
  function session(p){
    stop();
    var saved = has('loadInflightSession') ? loadInflightSession('sonidos', p.id) : null;
    var st;
    if(saved && saved.items && saved.idx < saved.items.length) st = saved;
    else {
      var n = Math.min(SESSION, left());
      if(n <= 0 || limitReached()) return explain(p);
      st = { items: build(p, n), idx: 0, results: [], startedAt: Date.now() };
    }
    function render(){
      if(limitReached()){ root.innerHTML = has('renderFreeDailyLimitReachedBlock') ? renderFreeDailyLimitReachedBlock(st.results) : '<p>Ya completaste tus ejercicios gratis de hoy.</p>'; return; }
      if(has('saveInflightSession')) saveInflightSession('sonidos', p.id, st);
      var it = st.items[st.idx], total = st.items.length;
      var q = it.k === 'elegir' ? '¿Qué palabra escuchaste?' : it.k === 'frase' ? 'Escucha la frase. ¿Qué palabra dice al final?' : '¿Las dos palabras suenan igual o diferente?';
      var opts = it.k === 'igual' ? [{ t: 'Igual', ok: it.same }, { t: 'Diferente', ok: !it.same }] :
        (rnd(2) ? [p.a.w, p.b.w] : [p.b.w, p.a.w]).map(function(x){ return { t: x, ok: x === it.w, en: true }; });
      root.innerHTML = '<a class="snd-back" href="#' + p.id + '">← ' + p.a.w + ' / ' + p.b.w + '</a>' +
        '<div class="session-card snd-card"><div class="snd-count">Ejercicio ' + (st.idx + 1) + ' de ' + total + '</div>' +
        '<p class="practice-prompt">' + q + '</p>' + pbtn(it.k === 'igual' ? 'Escuchar las dos' : 'Escuchar', 'snd-big js-listen') +
        '<div class="option-list snd-opts">' + opts.map(function(o, i){ return '<button type="button" class="option" data-i="' + i + '"' + (o.en ? ' lang="en"' : '') + ' disabled><span class="dot"></span><span>' + esc(o.t) + '</span></button>'; }).join('') + '</div>' +
        '<p class="snd-small snd-hint">Escucha primero; después podrás elegir.</p><div class="snd-fb" aria-live="polite"></div><div class="next-row"></div></div><p id="sndNote" class="snd-note" hidden></p>';
      var lb = root.querySelector('.js-listen'), btns = root.querySelectorAll('.snd-opts .option');
      lb.addEventListener('click', function(){ playSeq(urlsOf(it), lb); btns.forEach(function(b){ if(!b.__done) b.disabled = false; }); root.querySelector('.snd-hint').hidden = true; });
      btns.forEach(function(b){ b.addEventListener('click', function(){
        var o = opts[+b.getAttribute('data-i')];
        btns.forEach(function(x, j){ x.disabled = true; x.__done = true; if(opts[j].ok) x.classList.add('correct'); else if(x === b) x.classList.add('incorrect'); });
        st.results.push({ itemId: 'snd:' + p.id + ':' + it.k, isCorrect: !!o.ok });
        if(!member() && has('bumpFreeDailyExerciseCount')) bumpFreeDailyExerciseCount();
        var words = it.k === 'igual' ? [it.w, it.w2] : [it.w];
        var pa = words.map(function(w){ var x = w === p.a.w ? p.a : p.b; return '<span lang="en"><b>' + x.w + '</b> ' + esc(x.ipa) + '</span>'; }).join(' y ');
        root.querySelector('.snd-fb').innerHTML = '<p class="snd-verdict ' + (o.ok ? 'is-ok' : 'is-no') + '">' + (o.ok ? '¡Bien escuchado!' : 'Esta vez no.') + '</p><p>Sonaba: ' + pa + '.</p>' +
          pbtn('Escuchar ' + p.a.w, 'js-ra') + pbtn('Escuchar ' + p.b.w, 'js-rb');
        root.querySelector('.js-ra').addEventListener('click', function(){ play(src(p.a.w, it.v), this); });
        root.querySelector('.js-rb').addEventListener('click', function(){ play(src(p.b.w, it.v), this); });
        var nx = document.createElement('button'); nx.type = 'button'; nx.className = 'btn btn-primary';
        nx.textContent = st.idx + 1 < total ? 'Siguiente →' : 'Ver resultado →';
        nx.addEventListener('click', function(){ st.idx++; if(st.idx < total) render(); else finish(); });
        root.querySelector('.next-row').appendChild(nx);
      }); });
    }
    function finish(){
      if(has('clearInflightSession')) clearInflightSession('sonidos', p.id);
      var ok = st.results.filter(function(r){ return r.isCorrect; }).length, n = st.results.length;
      root.innerHTML = '<div class="session-card snd-card"><h2 class="snd-h2">' + ok + ' de ' + n + ' bien escuchados</h2>' +
        '<p>' + (ok === n ? 'Tu oído ya separa ' + p.a.w + ' y ' + p.b.w + '. Prueba con otro par.' : 'Vuelve a escuchar las dos palabras con calma y repite la sesión mañana: el oído mejora con práctica corta y frecuente.') + '</p>' +
        '<div class="next-row"><a class="btn btn-primary" href="#' + p.id + '">Volver a ' + p.a.w + ' / ' + p.b.w + '</a> <a class="btn" href="#">Otro par</a></div></div>' +
        (!member() && limitReached() && has('renderFreeDailyLimitReachedBlock') ? renderFreeDailyLimitReachedBlock([]) : '');   /* el resultado ya está arriba: el aviso no lo repite */
    }
    render();
  }
  function stop(){ try{ if(cur) cur.pause(); }catch(e){} try{ if(rec) rec.stop(); }catch(e){} }

  function route(){
    var id = (location.hash || '').replace(/^#/, '');
    var p = D.pairs.filter(function(x){ return x.id === id; })[0];
    if(p) explain(p); else home();
    try{ window.scrollTo(0, 0); }catch(e){}
  }
  window.addEventListener('hashchange', route);
  window.SonidosStart = route;   /* sonidos.html lo llama cuando ya sabe si la cuenta es visitante, gratis o miembro */
})();
