/* =========================================================
   Inglés con Leo 2.0 · Capa de experiencia de ejercicios (bloque 3)
   Escucha lo que YA decidió el motor real y lo hace sentir:
     - Academia (academia.js): tarjeta .ac-fb.is-ok / .is-bad y fin de lección .ac-card-end
     - Práctica (app.js): #fb.feedback con .ok / .bad y resumen .session-summary
   Aporta sonidos, combos, animaciones, el Profe Leo en el error, celebraciones,
   pantalla de resultados y una razón para volver mañana.
   REGLAS: nunca decide si una respuesta es correcta, nunca guarda progreso,
   nunca toca respuestas, ids, errores, límites ni audios. Si algo falla aquí,
   el ejercicio sigue funcionando igual.
   ========================================================= */
(function(){
  if(!window.ICL_V2 || !window.ICL_V2.enabled || !window.K) return;
  var d = document, html = d.documentElement, K = window.K, A = K.ART, SND = K.SND;
  var I4 = A.I4 || {};
  /* Bloque C: icono de la familia propia dentro de su baldosa teñida (mismo componente que el resto de pantallas) */
  function tic(name, hue, fallback){ return I4[name] ? '<span class="v2-task__ic v2-task__ic--' + hue + ' v2-ic-sm">' + I4[name] + '</span>' : (fallback || ''); }
  var COMBO_AT = { 3: 'Combo ×3', 5: 'Combo ×5', 8: 'Combo ×8', 10: '¡Combo ×10!', 15: '¡Combo ×15!', 20: '¡Combo ×20!' };
  var run = null;                                   // racha de la sesión en curso (solo visual)
  function newRun(){ run = { ok: 0, bad: 0, first: 0, combo: 0, best: 0, t0: Date.now(), seen: new WeakSet(), mis0: null }; }
  newRun();

  function snapshotMistakes(){
    if(run.mis0 || !window.V2D) return;
    run.mis0 = 'pending';
    V2D.mistakes().then(function(m){ run.mis0 = m ? index(m) : null; });
  }
  function index(m){ var o = {}; ['active', 'recovered', 'mastered'].forEach(function(k){ m[k].forEach(function(e){ o[e.id] = { s: k, label: e.label || e.topic }; }); }); return o; }

  /* ---------- Una respuesta calificada por el motor ---------- */
  function graded(node, ok, ctx){
    if(run.seen.has(node)) return; run.seen.add(node);
    snapshotMistakes();
    var card = node;          // el efecto se aplica solo a la retroalimentación (nunca a la página entera)
    /* C15: el combo cuenta SOLO aciertos seguidos al primer intento (igual en práctica y en lecciones).
       Un reintento ("Volver a intentar") o la revancha de la Academia no suman ni rompen el combo:
       tienen su propio reconocimiento ("Revancha superada"). */
    var retry = !!(card && card.closest && (card.querySelector('.ac-retry-tag') || (card.closest('.ac-card') && card.closest('.ac-card').querySelector('.ac-retry-tag')))) || run.retryNext;
    run.retryNext = false;
    if(ok){
      run.ok++;
      if(!retry){ run.combo++; if(run.combo > run.best) run.best = run.combo; }
      SND.play(!retry && COMBO_AT[run.combo] ? 'combo' : 'correct'); SND.haptic(12);
      pulse(card, 'v2-fx-ok');
      if(retry) chip(node, A.STK.mend, 'Revancha superada');
      else if(COMBO_AT[run.combo]) combo(node, COMBO_AT[run.combo]);
      /* Rediseño 2026-11: la explicación del acierto también es del Profe Leo (antes solo llevaba su foto al fallar) */
      if(hasExplain(node)) leo(node);
    } else {
      run.bad++; if(!retry) run.combo = 0;
      SND.play('wrong'); SND.haptic([8, 40, 8]);
      pulse(card, 'v2-fx-bad');
      leo(node);
    }
  }
  function pulse(el, cls){ if(!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(function(){ el.classList.remove(cls); }, 900); }
  function combo(anchor, text){
    var c = K.h('<div class="v2-combo" role="status">' + A.STK.combo + '<b>' + text + '</b></div>');
    anchor.insertBefore(c, anchor.firstChild);
    c.classList.add('k-scope');
  }
  function chip(anchor, ico, text){ var c = K.h('<span class="v2-chip-fx">' + ico + text + '</span>'); c.classList.add('k-scope'); anchor.appendChild(c); }
  /* ¿La retroalimentación trae una explicación (no solo el veredicto «¡Correcto!»)? */
  function hasExplain(fb){
    var h = fb.querySelector('.fb-head'); if(h && /·\s*\d+\s*%/.test(h.textContent)) return false;      // puntuación de pronunciación: no es una explicación
    return Array.prototype.some.call(fb.querySelectorAll('.fb-explain, .ac-fb-p'), function(p){ return (p.textContent || '').trim().length > 10; });
  }
  /* El Profe Leo aparece para enseñar: junto a la explicación del motor, al acertar y al fallar */
  function leo(fb){
    if(fb.querySelector('.v2-leo-tip')) return;
    var t = d.createElement('div'); t.className = 'v2-leo-tip';
    // Foto real del Profe Leo (la ilustración anterior, v2/leo/leo-face.png, se conserva para volver atrás).
    t.innerHTML = '<img src="v2/leo/leo-profe.webp" alt="" width="30" height="30" decoding="async"><span>Profe Leo</span>';
    fb.insertBefore(t, fb.firstChild);
  }

  /* ---------- Fin de sesión o de lección: pantalla de resultados ---------- */
  function results(host, kind){
    if(!host || host.querySelector('.v2-results')) return;
    var total = run.ok + run.bad, firstPct = null;
    var engineText = (host.querySelector('.summary-score, .ac-text') || {}).textContent || '';
    var m = /(\d+)\s*(?:de|\/)\s*(\d+)/.exec(engineText);           // lo que el MOTOR dice (aciertos a la primera)
    if(m){ firstPct = Math.round(+m[1] / Math.max(1, +m[2]) * 100); }
    else if(total){ firstPct = Math.round(run.ok / total * 100); }
    /* Minutos con la MISMA medida que la meta de hoy (sesión guardada por el motor y su tope de tiempo): antes el
       resultado redondeaba hacia arriba ("1 min") mientras la meta contaba 0 y decía que faltaban los 10. */
    var msRun = Date.now() - run.t0;
    try{ var lastS = (typeof loadProgress === 'function') ? loadProgress().sessions.slice(-1)[0] : null; if(lastS && typeof sessionMs === 'function' && Date.now() - (lastS.startedAt || 0) < 6 * 3600000) msRun = sessionMs(lastS); }catch(e){}
    var minsTxt = Math.round(msRun / 60000) < 1 ? '<1 min' : Math.round(msRun / 60000) + ' min';
    var perfect = firstPct === 100;
    var title = kind === 'leccion' ? (perfect ? '¡Lección perfecta!' : '¡Lección completa!') : (perfect ? '¡Sesión perfecta!' : firstPct >= 90 ? '¡Excelente sesión!' : firstPct >= 70 ? '¡Muy bien!' : 'Sesión completada');
    /* Práctica pública (visitante o cuenta gratis): no hay historial de errores que prometer ni una medición de tiempo fiable */
    var freeCtx = !!window.ICL_V2_PUBLIC || !!(host.closest && host.closest('#practicaMain'));
    var sub = firstPct == null ? '' : freeCtx ? (perfect ? 'Todo a la primera. ¡Así se hace!' : firstPct >= 70 ? 'Vas firme. Repasa la explicación de lo que fallaste.' : 'Cada error es una pista: revisa su explicación y vuelve a intentarlo.') : perfect ? 'Todo a la primera. Así se construye el dominio.' : firstPct >= 90 ? 'Casi todo a la primera. Se nota la práctica.' : firstPct >= 70 ? 'Vas firme. Lo que fallaste ya está en tu repaso.' : 'Cada error quedó guardado para reforzarlo. Así se aprende.';
    var box = K.h('<div class="v2-results">' +
      '<div class="v2-results__top"><div class="ring ring--ok v2-results__ring" role="img" aria-label="Aciertos: ' + (firstPct == null ? 'sin datos' : firstPct + '%') + '">' + K.ring((firstPct || 0) / 100, 30, 8) + '<div class="ring__center"><b class="ring__n">' + (firstPct == null ? '–' : '<span data-n>' + 0 + '</span>%') + '</b></div></div>' +
      '<div><span class="t-eyebrow">' + (kind === 'leccion' ? 'Resultado de la lección' : 'Resultado de la sesión') + '</span><h2>' + title + '</h2><p>' + sub + '</p></div></div>' +
      '<div class="v2-results__chips">' +
        (m ? '<span>' + tic('goal', 'ok', A.ICO.target) + '<b>' + m[1] + '/' + m[2] + '</b><small>a la primera</small></span>' : (total ? '<span>' + tic('goal', 'ok', A.ICO.target) + '<b>' + run.ok + '/' + total + '</b><small>aciertos</small></span>' : '')) +
        '<span>' + tic('rush', 'streak', A.STK.combo) + '<b>' + run.best + '</b><small>mejor combo</small></span>' +
        (freeCtx ? '<span>' + tic('mix', 'brand', A.ICO.lesson) + '<b>' + total + '</b><small>ejercicios</small></span>' : '<span>' + tic('time', 'brand', A.ICO.time) + '<b>' + minsTxt + '</b><small>de práctica</small></span>') +
      '</div>' +
      '<div class="v2-results__mend" hidden></div>' +
      '<div class="v2-results__why"></div>' +
      '</div>');
    box.classList.add('k-scope');
    host.insertBefore(box, host.firstChild);
    var n = box.querySelector('[data-n]'); if(n) K.countTo(n, 0, firstPct, 900);
    SND.play('complete');
    if(kind === 'leccion' || firstPct >= 90) setTimeout(function(){ K.confetti(kind === 'leccion' ? .7 : .5); }, 250);
    if(kind === 'leccion' && window.V2SHELL && V2SHELL.staleStreak) V2SHELL.staleStreak();
    if(kind === 'leccion'){
      /* El avance del curso, visible: los tramos del curso con el de esta lección llenándose (dato real del motor) */
      try{
        var hp = location.hash.replace(/^#\/?/, '').split('/'), cid = hp[1], nl = parseInt(hp[3], 10), app = window.ICL_ACADEMIA && ICL_ACADEMIA.apps[cid], v = app && app.view();
        if(v && nl){
          var tr = ''; for(var i = 1; i <= v.total; i++){ var lz = v.lessons[i - 1] || {}; tr += '<i class="' + (i === nl ? 'is-new' : lz.done ? 'is-done' : '') + '"></i>'; }
          box.querySelector('.v2-results__chips').insertAdjacentHTML('beforebegin', K.px('<div class="v5-avance"><div class="v5-segs v5-segs--fin" aria-label="' + v.done + ' de ' + v.total + ' lecciones del curso completadas">' + tr + '</div><small>' + (v.done >= v.total ? 'Terminaste las lecciones de ' + K.esc(v.title) + '. Te espera la evaluación.' : v.done + ' de ' + v.total + ' lecciones de ' + K.esc(v.title)) + '</small></div>'));
        }
      }catch(e){}
      var rh = box.querySelector('.v2-results__top'); if(rh){ var rs = d.createElement('span'); rs.className = 'v5-res-riso'; rs.setAttribute('aria-hidden', 'true'); rh.appendChild(rs); K.riso(rs, 84, 'celebracion'); }
    }
    var won = dayWins(kind);
    if(won.html) box.querySelector('.v2-results__chips').insertAdjacentHTML('afterend', K.px(won.html));
    whyReturn(box.querySelector('.v2-results__why'), won);
    if(kind === 'sesion' && !host.classList.contains('free-wall')) simplify(host);   // en el muro, "Crear cuenta" y "Ya tengo cuenta" quedan a la vista
    mendDiff(box.querySelector('.v2-results__mend'));
    var finished = run; newRun(); run.mis0 = null; void finished;
  }
  /* Pocas decisiones a la vez: una acción principal; lo demás, plegado (se MUEVEN los botones reales) */
  function simplify(host){
    var acts = host.querySelector('.summary-actions'), sw = host.querySelector('.summary-switch');
    var back = acts && acts.querySelector('a[href="miembros.html"]');
    var again = acts && acts.querySelector('#againBtn, #dailyAgainBtn');
    var rec = Array.prototype.filter.call(host.querySelectorAll('a.btn-primary, button.btn-primary, a[class*="btn"][class*="primary"]'), function(b){ return b !== again; });
    if(again && rec.length) again.classList.replace('btn-primary', 'btn-ghost');
    if(sw || back){
      var det = d.createElement('details'); det.className = 'v2-details v2-more-opts'; det.innerHTML = '<summary>Más opciones</summary>';
      if(back) det.appendChild(back); if(sw) det.appendChild(sw);
      host.appendChild(det);
    }
  }
  /* Una razón clara para volver: racha real, meta de hoy en minutos y lo que toca mañana */
  /* Bloque C: lo que la práctica de hoy consiguió, reconocido dentro del resultado (sin ventanas encima).
     - Nuevo día de racha: SOLO si esta fue la primera práctica de hoy (una sesión real de hoy en el historial).
     - Meta de hoy cumplida: cuando los minutos reales de hoy llegan a la meta, una vez por día.
     Mismas llaves que Inicio para no celebrar dos veces. No cambia la racha ni la meta: solo las lee. */
  function dayWins(kind){
    var out = { html: '', streak: false, goal: false };
    try{
      if(!window.V2D || typeof computeStreak !== 'function') return out;
      var p = V2D.practice(), today = V2D.ymd(new Date()), rows = [];
      var todayN = 0; try{ todayN = loadProgress().sessions.filter(function(x){ return x && x.skill !== 'check' && x.date === today; }).length; }catch(e){}
      var seen = function(k){ try{ return localStorage.getItem(k) === today; }catch(e){ return true; } };
      var mark = function(k){ try{ localStorage.setItem(k, today); }catch(e){} };
      if(p.practicedToday && p.streak > 0 && !seen('icl.racha.celebrada')){
        mark('icl.racha.celebrada');
        if(todayN === 1){
          out.streak = true;
          rows.push('<li>' + (A.flame ? A.flame('new') : A.STK.flame) + '<span><b>' + (p.streak === 1 ? '¡Empieza tu racha!' : '¡Día ' + p.streak + ' de racha!') + '</b> Hoy ya cuenta. Vuelve mañana para el día ' + (p.streak + 1) + '.</span></li>');
        }
      }
      if(p.todayMin >= p.goal && !seen('icl.celebrado.meta')){
        mark('icl.celebrado.meta'); out.goal = true;
        rows.push('<li>' + tic('goal', 'ok', A.ICO.target).replace('v2-ic-sm', 'v2-ic-md') + '<span><b>Meta de hoy cumplida.</b> ' + p.todayMin + ' de ' + p.goal + ' minutos. Lo que sumes es extra.</span></li>');
      }
      if(rows.length){
        out.html = '<ul class="v2-wins" aria-label="Lo que conseguiste hoy">' + rows.join('') + '</ul>';
        setTimeout(function(){ SND.play(out.streak ? 'streak' : 'challenge'); SND.haptic([16, 40, 24]); if(out.streak && window.V2SHELL && V2SHELL.igniteStreak) V2SHELL.igniteStreak(); }, 1150);
      }
    }catch(e){}
    return out;
  }
  function whyReturn(el, won){
    var rows = [];
    won = won || {};
    try{
      if(window.V2D && typeof computeStreak === 'function'){
        var p = V2D.practice();
        if(p.practicedToday && !won.streak) rows.push('<li>' + (A.flame ? A.flame('on') : A.STK.flame) + '<span><b>' + p.streak + (p.streak === 1 ? ' día' : ' días') + ' de racha.</b> Hoy ya cuenta. Vuelve mañana para el día ' + (p.streak + 1) + '.</span></li>');
        var left = Math.max(0, p.goal - p.todayMin);
        if(!won.goal) rows.push('<li>' + tic('time', 'ok', A.ICO.time) + '<span>' + (left ? '<b>Te faltan ' + left + ' min</b> para tu meta de hoy (' + p.goal + ' min).' : '<b>Meta de hoy cumplida:</b> ' + p.todayMin + ' de ' + p.goal + ' min.') + '</span></li>');
      }
    }catch(e){}
    var next = d.querySelector('.ac-card-end ~ .ac-nav a.ac-btn-primary, .ac-nav-col a.ac-btn-primary');
    if(next && /Siguiente lección/.test(next.textContent)) rows.push('<li>' + tic('academia', 'brand', A.ICO.lesson) + '<span><b>Lo que sigue:</b> ' + K.esc(next.textContent.replace(/^Siguiente lección:\s*/, '')) + '.</span></li>');
    if(rows.length) el.appendChild(K.h('<ul class="v2-why">' + rows.join('') + '</ul>'));
  }
  /* Celebración honesta del Método Leo: compara mistake_stats antes y después (la base aplica las reglas) */
  function mendDiff(el){
    var before = run.mis0; if(!before || before === 'pending' || !window.V2D) return;
    var tries = 0;
    (function check(){
      tries++;
      V2D.mistakes().then(function(m){
        if(!m){ return; }
        var after = index(m), rec = [], mas = [];
        Object.keys(after).forEach(function(id){ var b = before[id]; if(!b) return; if(after[id].s === 'mastered' && b.s !== 'mastered') mas.push(after[id].label); else if(after[id].s === 'recovered' && b.s === 'active') rec.push(after[id].label); });
        if(!rec.length && !mas.length){ if(tries < 3) setTimeout(check, 2500); return; }
        var li = function(t, cls){ return '<li class="' + cls + '">' + K.esc(t) + '</li>'; };
        el.innerHTML = K.px('<div class="v2-mend-win">' + A.STK.mend + '<div><b>' + (mas.length ? 'Método Leo: ¡dominaste ' + mas.length + (mas.length === 1 ? ' error' : ' errores') + '!' : 'Método Leo: recuperaste ' + rec.length + (rec.length === 1 ? ' error' : ' errores')) + '</b>' +
          '<ul>' + mas.map(function(t){ return li('Dominado: ' + t, 'is-mas'); }).join('') + rec.map(function(t){ return li('Recuperado: ' + t, 'is-rec'); }).join('') + '</ul></div></div>');
        el.hidden = false;
        SND.play(mas.length ? 'achievement' : 'recovered'); SND.haptic([20, 40, 30]);
        K.toast(A.STK.mend, mas.length ? 'Error dominado' : 'Error recuperado', mas.length ? '4 aciertos seguidos: ya es tuyo.' : '2 aciertos seguidos. Dos más y lo dominas.');
      });
    })();
  }

  /* Evaluación aprobada: la insignia la entregó el SERVIDOR; aquí solo se celebra */
  function badgeWon(el){
    if(el.dataset.v2Done) return; el.dataset.v2Done = '1';
    var id = (location.hash.replace(/^#\/?/, '').split('/')[1]) || 'to-be';
    var sh = 'hex'; try{ var ord = Object.keys(ACADEMIA_CURSOS.courses), ix = ord.indexOf(id); sh = (K.STAGES.filter(function(s){ return ix >= s.from && ix < s.to; })[0] || {}).shape || 'hex'; }catch(e){}
    var art = K.h('<div class="v2-badge-reveal v5-premio"><span class="v5-rayos" aria-hidden="true"></span>' + K.emblem(id, { shape: sh, size: 132, ribbon: true }) + '<span class="v5-premio__riso" aria-hidden="true"></span></div>'); art.classList.add('k-scope');
    el.parentNode.insertBefore(art, el);
    K.riso(art.querySelector('.k-v5-premio__riso'), 92, 'celebracion');
    SND.play('achievement'); SND.haptic([20, 40, 30]);
    setTimeout(function(){ K.confetti(1); }, 200);
  }

  /* Control discreto de sonido dentro de la lección (abre la hoja de sonido y volumen) */
  function soundBtn(top){
    if(top.querySelector('.v2-snd-btn')) return;
    var b = d.createElement('button'); b.type = 'button'; b.className = 'v2-snd-btn';
    var paint = function(){ b.innerHTML = K.px(SND.enabled ? A.UI.speaker : A.UI.soundOff); b.setAttribute('aria-label', SND.enabled ? 'Sonidos de efectos activados. Ajustar' : 'Sonidos de efectos en silencio. Ajustar'); };
    paint(); window.addEventListener('v2:sound', paint);
    b.addEventListener('click', function(){ K.soundSheet(); });
    top.appendChild(b);
  }

  /* ---------- Observador: solo lee clases que pone el motor ---------- */
  /* Bloque C: la barra de progreso de la sesión avanza desde donde estaba (el motor la vuelve a dibujar en cada
     pregunta, así que sin esto saltaba). Solo presentación. */
  function growBar(fill){
    var host = fill.closest('#skillBody, #sessionArea, #planArea, #dailyChallengeBody, #errorsArea, main') || d.body;
    var target = fill.style.width, prev = host.__v2pct; host.__v2pct = target;
    if(!prev || prev === target || (K.reduced && K.reduced())) return;
    if(parseFloat(prev) > parseFloat(target)) return;        // sesión nueva: empieza de cero sin animar hacia atrás
    fill.style.transition = 'none'; fill.style.width = prev; void fill.offsetWidth;
    fill.style.transition = ''; fill.style.width = target; fill.classList.add('v2-grow');
  }
  function scan(n){
    if(!n || n.nodeType !== 1) return;
    var bars = n.matches && n.matches('.session-progress-fill') ? [n] : (n.querySelectorAll ? n.querySelectorAll('.session-progress-fill') : []);
    Array.prototype.forEach.call(bars, growBar);
    var tops = n.matches && n.matches('.ac-top') ? [n] : (n.querySelectorAll ? n.querySelectorAll('.ac-top') : []);
    Array.prototype.forEach.call(tops, soundBtn);
    var fbs = n.matches && n.matches('.ac-fb') ? [n] : n.querySelectorAll ? n.querySelectorAll('.ac-fb') : [];
    Array.prototype.forEach.call(fbs, function(f){ graded(f, f.classList.contains('is-ok')); });
    var end = n.matches && n.matches('.ac-card-end') ? n : (n.querySelector && n.querySelector('.ac-card-end'));
    if(end && /Lección .* completa|¡Lección completa!/.test(end.textContent)) results(end, 'leccion');
    var won = n.matches && n.matches('.ac-badge-won') ? n : (n.querySelector && n.querySelector('.ac-badge-won'));
    if(won) badgeWon(won);
    var sum = n.matches && n.matches('.session-summary') ? n : (n.querySelector && n.querySelector('.session-summary'));
    /* Muro de límite sin ejercicios respondidos en esta sesión (se abre al intentar otra): sin tarjeta de resultados en cero */
    if(sum && !(sum.classList.contains('free-wall') && !sum.querySelector('.summary-score'))) results(sum, 'sesion');
  }
  var mo = new MutationObserver(function(list){
    list.forEach(function(r){
      if(r.type === 'attributes'){
        var t = r.target;
        if(t.classList.contains('feedback') && t.classList.contains('show') && (t.classList.contains('ok') || t.classList.contains('bad')) && !t.dataset.v2Graded){
          t.dataset.v2Graded = '1'; graded(t, t.classList.contains('ok'));
          exAnswered(t);
        }
        return;
      }
      Array.prototype.forEach.call(r.addedNodes, scan);
      exCheckSoon();
      /* Un nuevo #fb vacío = nueva pregunta: se puede calificar otra vez */
      Array.prototype.forEach.call(r.addedNodes, function(n){ if(n.nodeType === 1){ var f = n.id === 'fb' ? n : n.querySelector && n.querySelector('#fb'); if(f) delete f.dataset.v2Graded; } });
    });
  });
  mo.observe(d.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

  /* Academia: modo enfoque dentro de lecciones, repasos y evaluaciones (sin barra inferior) */
  function focusMode(parts){
    parts = parts || location.hash.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean);
    var on = parts[0] === 'curso' && /^(leccion|repaso|practica|evaluacion)$/.test(parts[2] || '');
    html.classList.toggle('v2-focus', on);
    if(!on) newRun();
  }
  window.addEventListener('icl:academia-ruta', function(e){ focusMode(e.detail && e.detail.parts); });
  if(d.getElementById('acRoot')) focusMode();
  /* Práctica (app.js): al empezar otra sesión con "Hacer otra sesión" se reinicia el combo */
  d.addEventListener('click', function(e){ if(e.target.closest('#againBtn, #dailyAgainBtn, .skill-tab-btn, .daily-btn')) newRun(); }, true);
  /* "Volver a intentar": la próxima respuesta es un reintento (no cuenta para el combo) */
  d.addEventListener('click', function(e){ if(e.target.closest('.retry-btn')) run.retryNext = true; }, true);
  /* Toques con sensación de app: sonido suave al elegir una opción (no afecta la respuesta) */
  d.addEventListener('click', function(e){ if(e.target.closest('.ac-opt:not(:disabled), .option:not(:disabled), .ac-tok, .ac-mbtn')) SND.play('select'); }, true);

  /* =========================================================
     Bloque A (UX): modo concentración, salida clara, botón siempre a mano y feedback compacto.
     Solo presentación sobre el motor real (app.js): no cambia respuestas, guardado, límites ni eventos.
     ========================================================= */
  var page = (location.pathname.split('/').pop() || '').toLowerCase();
  var FREE = page === 'practica.html';
  /* Una práctica está "en curso" desde que la persona interactúa con un ejercicio hasta que ve el resultado */
  function exOn(){ return html.classList.contains('icl-ex'); }
  function exEnter(){ if(exOn()) return; html.classList.add('icl-ex'); exDecorate(); }
  function exLeave(){ html.classList.remove('icl-ex', 'icl-typing'); }
  var exT = 0;
  function exCheckSoon(){ if(exT) return; exT = setTimeout(function(){ exT = 0; exCheck(); }, 60); }
  function exCheck(){
    if(!exOn()) return;
    var card = d.querySelector('.session-card');
    var sum = d.querySelector('.session-summary');
    if(!card || sum){
      exLeave();
      /* Resultado: se muestra desde su inicio, debajo de la cabecera fija (scroll-margin-top en el CSS) */
      if(sum && sum.getBoundingClientRect().top < 60) sum.scrollIntoView({ block: 'start', behavior: K.reduced && K.reduced() ? 'auto' : 'smooth' });
    } else exDecorate();
  }
  function exTarget(){
    if(FREE) return 'practica.html';
    if(/^(gramatica|vocabulario|listening|speaking|writing|lectura|mixto|errores|plan-estudio|practica-miembros)\.html$/.test(page)) return 'practica-miembros.html';
    return 'miembros.html';
  }
  /* Botón "Salir" en la cabecera de la sesión (se vuelve a poner en cada pregunta porque el motor la redibuja) */
  function exDecorate(){
    Array.prototype.forEach.call(d.querySelectorAll('.session-head'), function(h){
      if(h.querySelector('.v2-ex-exit')) return;
      var b = d.createElement('button'); b.type = 'button'; b.className = 'v2-ex-exit';
      b.setAttribute('aria-label', FREE ? 'Salir de la práctica' : 'Salir de la práctica. Tu avance queda guardado');
      b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg><span>Salir</span>';
      b.addEventListener('click', function(){ exLeave(); location.href = exTarget(); });
      h.insertBefore(b, h.firstChild);
      /* Sonido a mano durante toda la práctica (la barra superior queda arriba al desplazarse) */
      var sn = d.createElement('button'); sn.type = 'button'; sn.className = 'v2-ex-snd';
      var paint = function(){ sn.innerHTML = K.px(SND.enabled ? A.UI.speaker : A.UI.soundOff); sn.setAttribute('aria-label', SND.enabled ? 'Sonidos activados. Ajustar' : 'Sonidos en silencio. Ajustar'); };
      paint(); window.addEventListener('v2:sound', paint);
      sn.addEventListener('click', function(){ K.soundSheet(); });
      h.appendChild(sn);
    });
  }
  /* Interactuar con el ejercicio = empieza la concentración (nunca al cargar la página: el centro de Practicar
     sigue siendo navegable aunque el motor muestre una sesión al final) */
  d.addEventListener('click', function(e){
    if(e.target.closest('.session-card .option, .session-card .word-chip, .session-card .error-word, .session-card .next-btn, .session-card .retry-btn, .session-card #reviewBtn, .session-card .listen-btn, .session-card .audio-btn, .session-card button')) exEnter();
  }, true);
  /* Escribiendo (Writing): la barra deja de estar fija para que nunca tape el campo ni quede encima del teclado */
  d.addEventListener('focusin', function(e){ if(e.target.matches && e.target.matches('.session-card textarea, .session-card input[type="text"]')){ exEnter(); html.classList.add('icl-typing'); } });
  d.addEventListener('focusout', function(e){ if(e.target.matches && e.target.matches('.session-card textarea, .session-card input[type="text"]')) setTimeout(function(){ html.classList.remove('icl-typing'); }, 150); });

  /* Feedback esencial siempre visible (acierto o error, respuesta correcta y regla breve).
     Los ejemplos extra y la transcripción se despliegan; Leo AI y el enlace a la clase siguen a la vista. */
  function exAnswered(fb){
    if(!fb || fb.id !== 'fb' || !fb.closest('.session-card')) return;
    exEnter();
    setTimeout(function(){
      if(!fb.dataset.v2Compact){
        fb.dataset.v2Compact = '1';
        Array.prototype.forEach.call(fb.querySelectorAll('.examples-block'), function(ex){
          if(ex.parentNode !== fb) return;
          var lab = ex.querySelector('.examples-label'), t = lab ? lab.textContent.trim() : '';
          var label = /otros ejemplos/i.test(t) ? 'Ver más ejemplos' : /transcripci/i.test(t) ? 'Ver la transcripción' : null;
          if(!label) return;                       /* p. ej. el ejemplo correcto de Writing: es parte de la respuesta */
          var det = d.createElement('details'); det.className = 'v2-fb-more';
          var sm = d.createElement('summary'); sm.textContent = label;
          det.appendChild(sm); fb.insertBefore(det, ex); det.appendChild(ex);
          det.addEventListener('toggle', function(){ if(det.open) SND.play('open'); });
        });
      }
      /* Lleva el feedback a la vista sin que la persona tenga que buscarlo; el botón queda fijo abajo */
      var nr = fb.closest('.session-card').querySelector('.next-row'), bar = nr && nr.offsetHeight && getComputedStyle(nr).position === 'sticky' ? nr.offsetHeight + 8 : 16;
      var r = fb.getBoundingClientRect(), room = innerHeight - bar;
      if(r.bottom > room){
        var by = Math.min(r.top - 72, r.bottom - room);
        if(by > 8) window.scrollBy({ top: by, behavior: K.reduced && K.reduced() ? 'auto' : 'smooth' });
      }
    }, 30);
  }

  /* =========================================================
     Bloque B (UX) · Plan de estudio: "Empezar" arriba (bloque A) y la configuración secundaria
     (duración y dificultad) agrupada en un desplegable con lo elegido a la vista. Solo mueve los
     controles reales que dibuja app.js (mismos botones, mismos eventos, mismo guardado).
     ========================================================= */
  function planGroup(){
    var area = d.getElementById('planArea'); if(!area) return;
    var shell = area.querySelector(':scope > .session-shell'); if(!shell || shell.querySelector('.v2-plan-cfg')) return;
    var len = shell.querySelector('#planLengthSelector'); if(!len) return;
    var lab = len.previousElementSibling, diffRow = shell.querySelector('.plan-difficulty-row'), diff = shell.querySelector('#planDifficultySelector');
    var on = len.querySelector('[aria-pressed="true"]');
    var lname = on ? on.querySelector('.length-name').textContent.trim() + ' · ' + on.querySelector('.length-sub').textContent.split('·')[0].trim() : '';
    var dname = diffRow ? (diffRow.querySelector('.plan-difficulty-current') || {}).textContent || '' : '';
    dname = dname.split('·')[0].trim();
    var det = d.createElement('details'); det.className = 'v2-plan-cfg'; if(planGroup.open) det.open = true;
    det.innerHTML = '<summary><span><b>Duración y dificultad</b><small>' + K.esc(lname + (dname ? ' · ' + dname : '')) + '</small></span><span class="v2-plan-cfg__ch">Cambiar</span></summary><div class="v2-plan-cfg__body"></div>';
    var body = det.querySelector('.v2-plan-cfg__body');
    shell.insertBefore(det, len.previousElementSibling && lab && lab.classList.contains('examples-label') ? lab : len);
    [lab && lab.classList.contains('examples-label') ? lab : null, len, diffRow, diff].forEach(function(x){ if(x) body.appendChild(x); });
    det.addEventListener('toggle', function(){ planGroup.open = det.open; if(det.open) SND.play('open'); });
  }
  if(page === 'plan-estudio.html'){
    var pa = d.getElementById('planArea');
    if(pa){ new MutationObserver(planGroup).observe(pa, { childList: true }); planGroup(); }
  }
})();
