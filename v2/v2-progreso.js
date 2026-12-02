/* =========================================================
   Inglés con Leo 2.0 · Centro de Progreso (progreso.html)
   Pantalla "Tu progreso" del prototipo v3 con datos REALES:
     historia de la semana, minutos, aciertos, racha, Método Leo
     (en refuerzo / recuperados / dominados), aciertos por semana,
     actividad diaria y cursos de la academia con sus insignias.
   No hay XP ni nivel inventado. Las estadísticas detalladas de siempre
   siguen disponibles (abajo, en "Estadísticas detalladas").
   ========================================================= */
(function(){
  if(!window.ICL_V2 || !window.ICL_V2.enabled || !window.K || !window.V2D) return;
  if((location.pathname.split('/').pop() || '').toLowerCase() !== 'progreso.html') return;
  var d = document, K = window.K, A = K.ART, SND = K.SND, esc = K.esc;
  var I4 = A.I4 || {};   /* Bloque C: familia de iconos propia (v4-icons.js); si faltara, se usan los de antes */
  var screen = null, details = null;
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var LEVEL = { principiante: 'Principiante', facil: 'Fácil', medio: 'Intermedio', avanzado: 'Avanzado' };

  function initial(){ var n = V2D.name() || ''; if(!n){ var a = d.getElementById('navAvatar'); n = a ? a.textContent.trim() : ''; } return (n.charAt(0) || '?').toUpperCase(); }
  function weekLabel(){
    var now = new Date(), mon = new Date(now.getFullYear(), now.getMonth(), now.getDate()); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7);
    var sun = new Date(mon); sun.setDate(sun.getDate() + 6);
    return 'Semana del ' + mon.getDate() + (mon.getMonth() !== sun.getMonth() ? ' de ' + MESES[mon.getMonth()] : '') + ' al ' + sun.getDate() + ' de ' + MESES[sun.getMonth()];
  }

  function render(p, mis, acad, bad){
    var acc = p.acc7.pct, prev = p.weeks[4].g.pct, cur = p.weeks[5].g.pct;
    var lvl = (function(){ try{ return LEVEL[getUserLevel()] || ''; }catch(e){ return ''; } })();
    var won = (bad || []).map(function(b){ return b.course_id; });
    /* Historia honesta: solo lo que pasó */
    var parts = [];
    parts.push('practicaste <b>' + p.weekDaysCount + ' ' + (p.weekDaysCount === 1 ? 'día' : 'días') + '</b> (' + p.weekMin + ' min)');
    if(mis && mis.recoveredWeek) parts.push('recuperaste <b>' + mis.recoveredWeek + ' ' + (mis.recoveredWeek === 1 ? 'error' : 'errores') + '</b>');
    if(p.accWeek.pct != null) parts.push('acertaste el <b>' + p.accWeek.pct + '%</b>');
    var story = p.weekDaysCount ? 'Esta semana ' + parts.join(', ').replace(/, ([^,]*)$/, ' y $1') + '.' : 'Esta semana todavía no practicas. Una sesión corta ya cuenta.';
    var tag = (cur != null && prev != null) ? (cur > prev ? '<span class="story__tag">' + A.UI.check + 'Aciertas más que la semana pasada</span>' : cur === prev ? '<span class="story__tag">Igual que la semana pasada</span>' : '<span class="story__tag v2-tag-soft">La semana pasada acertaste ' + prev + '%</span>') : '';

    /* Aciertos por semana (solo semanas con datos) */
    var wk = p.weeks.map(function(w, i){ return { i: i, v: w.g.pct, n: w.g.n, from: w.from }; }).filter(function(w){ return w.v != null; });
    var accChart = wk.length >= 2 ? K.lineChart({ series: [{ v: wk.map(function(w){ return w.v; }), c: 'var(--k-chart-a)', area: true }], min: Math.max(0, Math.min.apply(null, wk.map(function(w){ return w.v; })) - 10), max: 100,
        labels: wk.map(function(w){ return w.from.getDate() + '/' + (w.from.getMonth() + 1); }), aria: 'Porcentaje de aciertos por semana', tip: function(i){ return 'Semana del ' + wk[i].from.getDate() + '/' + (wk[i].from.getMonth() + 1) + ': ' + wk[i].v + '% (' + wk[i].n + ' respuestas)'; }, last: wk[wk.length - 1].v + '%' })
      : '<p class="panel__sub">Con dos semanas de práctica verás aquí cómo evolucionan tus aciertos.</p>';

    /* Método Leo: acumulado de recuperados por semana a partir de recovered_at (dato real) */
    var mendChart = '';
    if(mis){
      var all = mis.recovered.concat(mis.mastered).filter(function(e){ return e.recoveredAt; });
      if(all.length){
        var labels = [], vals = [];
        p.weeks.forEach(function(w){ var end = new Date(w.from); end.setDate(end.getDate() + 7); labels.push(w.from.getDate() + '/' + (w.from.getMonth() + 1)); vals.push(all.filter(function(e){ return new Date(e.recoveredAt) < end; }).length); });
        mendChart = K.lineChart({ series: [{ v: vals, c: 'var(--k-chart-mend)', area: true }], min: 0, max: Math.max(4, vals[vals.length - 1] + 2), labels: labels, aria: 'Errores recuperados (acumulado) por semana',
          tip: function(i){ return 'Hasta la semana del ' + labels[i] + ': ' + vals[i] + ' recuperados'; }, last: vals[vals.length - 1] });
      }
    }
    var listRow = function(e){ return '<li><span><b>' + esc(e.label || e.topic) + '</b><small>' + esc(e.topic) + (e.fails > 1 ? ' · fallado ' + e.fails + ' veces' : '') + '</small></span>' + K.steps(e.streak) + '</li>'; };

    /* Bloque B (UX): cuatro respuestas claras arriba (esta semana, lo que superaste, lo que aprendiste, lo que
       mejora) y un siguiente paso. Las gráficas, el detalle del Método Leo y los cursos quedan en desplegables;
       las estadísticas clásicas siguen al final. Mismos datos reales que antes. */
    var prevDays = (function(){ try{ var mon = new Date(); mon.setHours(12, 0, 0, 0); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7); var pm = new Date(mon); pm.setDate(pm.getDate() - 7);
      var a = V2D.ymd(pm), b = V2D.ymd(mon), set = {}; loadProgress().sessions.forEach(function(x){ if(x && x.skill !== 'check' && x.date >= a && x.date < b) set[x.date] = 1; }); return Object.keys(set).length; }catch(e){ return null; } })();
    var dd = prevDays == null ? '' : p.weekDaysCount > prevDays ? ' · ' + (p.weekDaysCount - prevDays) + (p.weekDaysCount - prevDays === 1 ? ' día más' : ' días más') + ' que la semana pasada' : p.weekDaysCount === prevDays && prevDays ? ' · igual que la semana pasada' : '';
    var names = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
    var dots = '<div class="v2-wdots" aria-label="Días practicados esta semana">' + names.map(function(n, i){ return '<span class="' + (p.weekDays[i] ? 'is-on' : '') + (i === p.todayIdx ? ' is-today' : '') + '"><i>' + (p.weekDays[i] ? A.UI.check : '') + '</i>' + n + '</span>'; }).join('') + '</div>';
    var row = function(ic, c, t, sub, href, cta){ return '<' + (href ? 'a href="' + href + '"' : 'div') + ' class="v2-task"><span class="v2-task__ic v2-task__ic--' + c + '">' + ic + '</span><span><b>' + t + '</b><small>' + sub + '</small></span>' + (href ? (cta ? '<span class="v2-task__cta">' + cta + '</span>' : A.UI.chevron) : '') + '</' + (href ? 'a' : 'div') + '>'; };
    var lessonsDone = (acad || []).reduce(function(t, c){ return t + (c.done || 0); }, 0);
    var quickN = mis ? (V2D.quickReview ? V2D.quickReview(mis.active) : mis.active.slice(0, 10)).length : 0;
    var nextStep = quickN ? '<a class="btn btn--lg btn--block btn--mend v2-prog-next" href="errores.html?modo=rapido">Repasar ' + (quickN === 1 ? 'mi error clave' : 'mis ' + quickN + ' errores clave') + ' <span class="k-btn__go" aria-hidden="true">→</span></a>'
      : '<a class="btn btn--lg btn--block v2-prog-next" href="plan-estudio.html?empezar=1">Empezar mi práctica de hoy <span class="k-btn__go" aria-hidden="true">→</span></a>';
    var exp = function(id, ic, c, t, sub, body){ return '<details class="v2-expand"' + (id ? ' id="' + id + '"' : '') + '><summary><span class="v2-task__ic v2-task__ic--' + c + '">' + ic + '</span><span>' + t + '<small>' + sub + '</small></span>' + A.UI.chevron + '</summary><div class="v2-expand__body">' + body + '</div></details>'; };
    /* Rediseño 2026-11 (Fase 2): resumen en dos niveles. Arriba, una sola tarjeta compacta que separa lo que suele
       mezclarse: constancia (días), actividad (minutos), aprendizaje (lecciones y errores superados), mejora (aciertos
       comparados con la semana anterior, solo si hay datos de las dos), logros (insignias) y el siguiente paso.
       Practicar varios días es constancia, no prueba de aprendizaje: por eso van en filas distintas. Todo sale de datos reales. */
    var pend = mis ? mis.active.filter(function(e){ return e.kind !== 'reading' && e.kind !== 'article'; }).length : 0;
    var fila = function(k, val, sub, href){ return '<' + (href ? 'a href="' + href + '"' : 'div') + ' class="v2-res__row"><span class="v2-res__k">' + k + '</span><span class="v2-res__v"><b>' + val + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + (href ? A.UI.chevron : '') + '</' + (href ? 'a' : 'div') + '>'; };
    var nuevo = !p.any && !lessonsDone && !(mis && (mis.active.length || mis.recovered.length || mis.mastered.length));
    /* Fase 2 del rediseño (dark first): menos informe, más aprendizaje. Tres bloques que se leen en segundos:
       1) Constancia de esta semana (días, minutos, racha). 2) Lo que aprendiste: aciertos de ESTA semana (frente a la
       anterior, solo si hay datos de ambas), errores superados EN TOTAL y lecciones EN TOTAL (porcentaje completado, que
       no es lo mismo que porcentaje de aciertos). 3) Insignias y la próxima. Luego el siguiente paso. Cálculos sin cambios. */
    var ultima = (function(){ try{ var best = ''; loadProgress().sessions.forEach(function(x){ if(x && x.skill !== 'check' && x.date > best) best = x.date; }); return best ? Math.round((new Date(V2D.ymd(new Date()) + 'T12:00:00') - new Date(best + 'T12:00:00')) / 86400000) : null; }catch(e){ return null; } })();
    var supera = mis ? mis.recovered.length + mis.mastered.length : 0;
    var totalLec = (acad || []).reduce(function(t, c){ return t + (c.total || 0); }, 0);
    var aw = p.accWeek && p.accWeek.pct != null ? p.accWeek.pct : null;
    var met = function(mod, v, l, s, up, pct, href){ return '<' + (href ? 'a href="' + href + '"' : 'div') + ' class="v5-met v5-met--' + mod + '"><span class="v5-met__v">' + v + '</span><span class="v5-met__l">' + l + '</span>' +
      (pct != null ? '<span class="v5-bar"><i style="width:' + Math.max(3, Math.min(100, pct)) + '%"></i></span>' : '') + (s ? '<span class="v5-met__s' + (up ? ' is-up' : '') + '">' + s + '</span>' : '') + '</' + (href ? 'a' : 'div') + '>'; };
    var proxima = (function(){ if(!acad || !acad.length) return null; var ord = V2D.courseOrder(); for(var i = 0; i < ord.length; i++){ var c = acad.filter(function(x){ return x.id === ord[i]; })[0]; if(c && won.indexOf(c.id) < 0) return c; } return null; })();
    var resumen = nuevo
      ? '<section class="v2-res v2-res--vacio" aria-label="Resumen"><b>Tu progreso aparecerá aquí</b><small>Después de tu primera práctica verás tus días, tus minutos y lo que vas aprendiendo.</small></section>'
      : '<section class="v5-semana v5-entra" aria-labelledby="v5SemT"><div class="v5-semana__top"><div><span class="v5-semana__k" id="v5SemT">Constancia · esta semana</span>' +
          (p.weekDaysCount ? '<span class="v5-big">' + p.weekDaysCount + '<small>' + (p.weekDaysCount === 1 ? 'día' : 'días') + ' · ' + p.weekMin + ' min</small></span>' : '<span class="v5-big v5-big--sm">Una sesión corta ya cuenta</span>') + '</div>' +
          (p.streak ? '<span class="v5-racha" aria-label="Racha de ' + p.streak + ' días">' + (A.flame ? A.flame(p.practicedToday ? 'on' : 'pending') : '') + p.streak + (p.streak === 1 ? ' día' : ' días') + '</span>' : '') + '</div>' +
          dots + (!p.weekDaysCount && ultima != null ? '<p class="v5-semana__pie">Tu última práctica fue hace ' + ultima + (ultima === 1 ? ' día' : ' días') + '. Todo lo que aprendiste sigue aquí.</p>' : '') + (dd ? '<p class="v5-semana__pie">' + dd.replace(/^ · /, '').replace(/^./, function(c){ return c.toUpperCase(); }) + '.</p>' : '') + '</section>' +
        '<section class="v2-stack-sm v5-entra" aria-labelledby="v5ApT"><h2 class="v2-eyebrow" id="v5ApT">Lo que aprendiste</h2><div class="v5-aprende">' +
          met('ok', aw == null ? '–' : aw + '%', aw == null ? 'sin práctica calificada esta semana' : 'aciertos esta semana', cur != null && prev != null ? (cur > prev ? '+' + (cur - prev) + ' vs. la anterior' : cur === prev ? 'igual que la anterior' : 'la anterior: ' + prev + '%') : 'sin semana anterior', cur != null && prev != null && cur > prev, aw) +
          (mis ? met('mend', supera, (supera === 1 ? 'error superado' : 'errores superados') + ' en total', mis.recoveredWeek ? '+' + mis.recoveredWeek + ' esta semana' : mis.active.length + ' en refuerzo', !!mis.recoveredWeek, supera + mis.active.length ? Math.round(supera / (supera + mis.active.length) * 100) : 0, '#metodo') : '') +
          (acad && acad.length ? met('brand', lessonsDone, (lessonsDone === 1 ? 'lección' : 'lecciones') + ' en total', totalLec ? Math.round(lessonsDone / totalLec * 100) + ' % de la ruta' : '', false, totalLec ? Math.round(lessonsDone / totalLec * 100) : null) : '') +
        '</div></section>' +
        (acad && acad.length ? '<a class="v5-insig v5-entra" href="academia.html#/logros"><span class="v5-insig__shelf" aria-hidden="true">' + (won.length ? won.slice(-4).map(function(id){ return K.emblem(id, { shape: 'hex', size: 44, ribbon: true }); }).join('') : (proxima ? K.emblem(proxima.id, { shape: 'hex', size: 44, locked: true }) : '')) + '</span>' +
          '<span class="v5-insig__t"><b>' + (won.length ? won.length + (won.length === 1 ? ' insignia' : ' insignias') : 'Tu primera insignia') + '</b><small>' + (proxima ? 'Próxima: ' + esc(proxima.title) + ' · ' + (proxima.finished ? 'falta la evaluación' : proxima.done + ' de ' + proxima.total + ' lecciones') : 'Ganaste todas las insignias abiertas') + '</small></span>' + A.UI.chevron + '</a>' : '');
    var html = '<div class="v2-screen is-wide v2-progreso v5-progreso v2-stack">' +
      '<header class="v5-hi"><p class="v5-hi__eyebrow">' + weekLabel() + (lvl ? ' · nivel ' + esc(lvl) : '') + '</p><h1 class="v2-h1">Tu progreso</h1></header>' +
      resumen +
      '<div class="v2-res__next"><h2 class="v2-eyebrow">Siguiente paso</h2>' + nextStep + '</div>' +
      '<section class="v2-stack-sm"><h2 class="v2-eyebrow">En detalle</h2>' +
      (mis && !nuevo ? exp('metodo', I4.mend || A.STK.mend, 'mend', 'Repaso de errores', mis.active.length + ' en refuerzo · ' + mis.recovered.length + (mis.recovered.length === 1 ? ' recuperado · ' : ' recuperados · ') + mis.mastered.length + ' dominados',
        '<p class="panel__sub">Un error se recupera con 2 aciertos seguidos y se domina con 4. Si vuelves a fallar, empieza de nuevo.</p>' +
        (mis.active.length && pend !== mis.active.length ? '<p class="panel__sub"><b>' + mis.active.length + ' en refuerzo</b> son todos tus errores sin superar. De ellos, <b>' + pend + '</b> son los <b>pendientes</b> que entran en tus sesiones y en «Repasar mis errores»; los otros ' + (mis.active.length - pend) + ' son de lecturas y artículos, y se refuerzan al volver a esos textos.</p>' : '') + mendChart +
        (mis.active.length ? '<h3 class="v2-sub">En refuerzo</h3><ul class="mlist mlist--panel">' + mis.active.slice(0, 6).map(listRow).join('') + '</ul>' : '') +
        (mis.recovered.length ? '<h3 class="v2-sub">Camino a dominarlos</h3><ul class="mlist mlist--panel">' + mis.recovered.slice(0, 4).map(listRow).join('') + '</ul>' : '') +
        (mis.active.length ? '<a class="btn btn--mend btn--block" href="errores.html">Ver todos mis errores</a>' : '<p class="panel__sub">Sin errores pendientes. Cuando falles algo, aparecerá aquí para reforzarlo.</p>')) : '') +
      exp('', I4.goal || A.ICO.target, 'ok', 'Aciertos y actividad', 'Gráficas por semana y por día',
        '<h3 class="v2-sub">Evolución de tus aciertos' + (cur != null && prev != null ? ' <b class="t-num delta">' + (cur - prev >= 0 ? '+' : '') + (cur - prev) + ' pts</b>' : '') + '</h3><p class="panel__sub">Porcentaje de respuestas correctas, por semana.</p>' + accChart +
        '<h3 class="v2-sub">Actividad: ' + p.weekMin + ' min</h3><p class="panel__sub">Minutos de práctica por día esta semana. Tu meta: ' + p.goal + ' min al día. Racha: ' + p.streak + ' (mejor: ' + p.bestStreak + ').</p>' + K.barChart(p.week, ['L', 'M', 'X', 'J', 'V', 'S', 'D'], p.todayIdx, 'min')) +
      (acad && acad.length ? exp('', I4.academia || A.ICO.lesson, 'brand', 'Cursos de la Academia', won.length + ' de ' + acad.length + ' aprobados · ' + lessonsDone + (lessonsDone === 1 ? ' lección' : ' lecciones'),
        '<p class="panel__sub">Un curso queda aprobado al superar su evaluación y ganar su insignia. La barra muestra sus lecciones.</p>' +
        '<div class="v2-course-list">' + V2D.courseOrder().map(function(id, i){ var c = acad.filter(function(x){ return x.id === id; })[0]; if(!c) return ''; var sg = K.STAGES.filter(function(s){ return i >= s.from && i < s.to; })[0] || K.STAGES[0], ok = won.indexOf(id) >= 0;
          return '<a class="v2-course" href="academia.html#/curso/' + id + '">' + K.emblem(id, { shape: sg.shape, locked: !ok && !c.done, size: 44, ribbon: ok }) + '<span><b>' + esc(c.title) + '</b><small>' + (ok ? 'Insignia conseguida' : c.finished ? 'Lecciones completas · falta la evaluación' : c.done ? c.done + ' de ' + c.total + ' lecciones' : 'Sin empezar') + '</small><span class="bar bar--sm bar--brand"><span class="bar__fill" style="width:' + Math.round(c.done / c.total * 100) + '%"></span></span></span></a>'; }).join('') + '</div>') : '') +
      '</section>' +
      '<p class="honest">' + A.UI.info + '<span><b>Minutos</b> = tiempo registrado mientras practicas' + (p.weekEstimated ? ' (esta semana, ' + p.weekEstimated + (p.weekEstimated === 1 ? ' sesión retomada se cuenta' : ' sesiones retomadas se cuentan') + ' como 1 min por ejercicio)' : '') + '. <b>Aciertos</b> = respuestas correctas sobre las calificadas. <b>Recuperado</b> = 2 aciertos seguidos; <b>dominado</b> = 4. Las <b>insignias</b> solo se ganan aprobando la evaluación de un curso.</span></p>' +
      '</div>';
    var el = K.h(html); el.classList.add('k-scope');
    return el;
  }

  /* Bloque C: mientras llegan los datos, un esqueleto con la forma de la pantalla (sin pantalla en blanco) */
  function skeleton(){ var s = d.createElement('div'); s.className = 'v2-skel-screen'; s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<div class="v2-skel v2-skel--h1"></div><div class="v2-skel v2-skel--hero"></div><div class="v2-skel v2-skel--row"></div><div class="v2-skel v2-skel--row"></div>'; return s; }
  function mount(){
    var main = d.querySelector('main'); if(!main) return;
    var p = V2D.practice();
    var sk = null; if(!screen){ sk = skeleton(); main.insertBefore(sk, main.firstChild); }
    Promise.all([V2D.mistakes(), V2D.academy(), V2D.badges()]).then(function(r){
      if(sk) sk.remove();
      var fresh = render(p, r[0], r[1], r[2]);
      if(screen) screen.replaceWith(fresh); else main.insertBefore(fresh, main.firstChild);
      screen = fresh;
      K.wireCharts(screen);
      if(!details){
        /* Lo clásico queda completo, plegado (divulgación progresiva) */
        details = d.createElement('details'); details.className = 'v2-details v2-classic-progress';
        details.innerHTML = '<summary>Estadísticas detalladas</summary>';
        K.$$('main > :not(.v2-screen):not(.v2-details)').forEach(function(n){ if(n.id !== 'acTabs') details.appendChild(n); });
        main.appendChild(details);
      }
      /* Enlaces a "tu diagnóstico" (Plan de estudio): está en las estadísticas detalladas, que se abren */
      if(location.hash === '#diagnostico' && details){ details.open = true; var dg = d.getElementById('diagnostico'); if(dg) setTimeout(function(){ dg.scrollIntoView({ block: 'start' }); }, 80); }
      if(location.hash === '#metodo' || location.hash === '#diagnostico'){ var m = d.getElementById('metodo'); if(m && location.hash === '#metodo'){ m.open = true; m.scrollIntoView(); } }
      screen.addEventListener('click', function(e){ var a = e.target.closest('a[href="#metodo"]'); if(!a) return; e.preventDefault(); var m = d.getElementById('metodo'); if(m){ m.open = true; m.scrollIntoView({ behavior: K.reduced() ? 'auto' : 'smooth', block: 'start' }); } });
      K.$$('.v2-expand', screen).forEach(function(dt){ dt.addEventListener('toggle', function(){ if(dt.open) SND.play('open'); }); });
      d.title = 'Tu progreso - Inglés con Leo';
    });
  }
  window.addEventListener('v2:shell', mount);
  window.addEventListener('v2:goal', mount);
  window.addEventListener('leo-progress-synced', function(){ if(screen) mount(); });
  if(d.querySelector('.v2-shell')) mount();
})();
