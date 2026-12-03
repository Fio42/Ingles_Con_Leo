/* =========================================================
   Inglés con Leo 2.0 · Inicio del alumno (miembros.html, solo miembros)
   Pantalla "Inicio" del prototipo v3 con datos REALES:
     siguiente lección (academia_progress), meta diaria en minutos (sesiones
     reales), racha (computeStreak), aciertos (últimos 7 días), reto diario,
     Método Leo (mistake_stats) e insignias (academia_badges).
   Las tarjetas reales de sugerencia de nivel y de opinión se conservan.
   SEO: solo corre cuando la página ya mostró el área de miembro.
   ========================================================= */
(function(){
  if(!window.ICL_V2 || !window.ICL_V2.enabled || !window.K || !window.V2D) return;
  var d = document, K = window.K, A = K.ART, SND = K.SND, esc = K.esc;
  var I4 = A.I4 || {};   /* Bloque C: familia de iconos propia (v4-icons.js); si faltara, se usan los de antes */
  if((location.pathname.split('/').pop() || '').toLowerCase() !== 'miembros.html') return;
  var screen = null, celebrated = false;
  var COURSES = function(){ try{ return ACADEMIA_CURSOS.courses; }catch(e){ return {}; } };
  var px = function(s){ return K.px(s); };

  function weekHTML(p){
    var names = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
    return '<div class="week" aria-label="Días practicados esta semana">' + names.map(function(n, i){
      return '<div><span>' + n + '</span><i class="' + (p.weekDays[i] ? 'is-on' : '') + ' ' + (i === p.todayIdx ? 'is-today' : '') + '">' + (p.weekDays[i] ? A.UI.check : '') + '</i></div>'; }).join('') + '</div>';
  }
  function nextFrom(courses){
    if(!courses || !courses.length) return null;
    var pick = window.InicioAlumno ? InicioAlumno.pick(courses) : null;
    if(pick) return { c: pick, n: Math.min(pick.done + 1, pick.total), state: 'continue' };
    var fresh = courses.filter(function(c){ return !c.started && !c.finished; })[0];
    if(fresh) return { c: fresh, n: 1, state: 'start' };
    return { c: courses[courses.length - 1], n: 0, state: 'done' };
  }

  /* Bloque B (UX): Inicio = una acción principal evidente + "Hoy también" (con check solo si hay práctica real
     de hoy) + meta diaria. La racha está en la barra superior; aciertos y estadísticas en Progreso; las insignias
     en Mis logros. Ningún dato se inventa: todo sale de las sesiones, el Método Leo y la Academia reales. */
  function lastPracticeDays(){
    try{ var best = ''; loadProgress().sessions.forEach(function(s){ if(s && s.skill !== 'check' && s.date && s.date > best) best = s.date; });
      if(!best) return null; return Math.round((new Date(V2D.ymd(new Date()) + 'T12:00:00') - new Date(best + 'T12:00:00')) / 86400000); }catch(e){ return null; }
  }
  function didToday(skill){ try{ var t = V2D.ymd(new Date()); return loadProgress().sessions.some(function(s){ return s.skill === skill && s.date === t; }); }catch(e){ return false; } }
  var HI = A.HERO || {}; function hic(k, fb){ return HI[k] || fb; } function hc(k, c){ return HI[k] ? 'hero' : c; }   /* Fase 6: iconos protagonistas */
  function task(href, ic, c, t, sub, done, extra){
    return '<a class="v2-task' + (done ? ' is-done' : '') + '" href="' + href + '"' + (extra || '') + '><span class="v2-task__ic v2-task__ic--' + c + '">' + ic + '</span><span><b>' + t + '</b><small>' + sub + '</small></span>' +
      (done ? '<span class="v2-task__check" aria-label="Hecho hoy">' + A.UI.check + '</span>' : A.UI.chevron) + '</a>';
  }
  /* Fase 0: una línea con el porqué de la recomendación (datos reales; ver V2D.whyCourse / V2D.whyPlan) */
  function whyLine(t){ return t ? '<p class="v2-next__why">' + esc(t) + '</p>' : ''; }
  function levelLabel(){ try{ var m = LEVEL_META[getUserLevel()]; return m ? m.label + ' ' + m.range : ''; }catch(e){ return ''; } }
  /* Fase 2 del rediseño (dark first): composición propia de Inglés con Leo.
     Izquierda (o arriba en el teléfono): la clase de hoy con Profe Leo, el emblema del curso y sus lecciones como un
     camino de 5 tramos. Derecha: el día (meta con anillo, semana y racha) y lo que también se puede hacer hoy.
     Solo datos reales; un alumno nuevo no ve racha ni errores; quien vuelve tras días ve dónde se quedó, sin culpa. */
  function segs(c, n){ var o = ''; for(var i = 1; i <= c.total; i++) o += '<i class="' + (i <= c.done ? 'is-done' : i === n ? 'is-now' : '') + '"></i>'; return '<div class="v5-segs" aria-label="' + c.done + ' de ' + c.total + ' lecciones completadas">' + o + '</div>'; }
  function profe(t){ return '<div class="v5-profe"><img src="v2/leo/leo-profe.webp" alt="" width="44" height="44" decoding="async"><span><b>Profe Leo</b><small>' + t + '</small></span></div>'; }
  function goalRing(p){
    var pct = Math.min(1, p.todayMin / Math.max(1, p.goal)), R = 26, C = 2 * Math.PI * R;
    return '<svg class="v5-ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="' + R + '" class="v5-ring__t"/><circle cx="32" cy="32" r="' + R + '" class="v5-ring__f" style="stroke-dasharray:' + C.toFixed(1) + ';stroke-dashoffset:' + (C * (1 - pct)).toFixed(1) + '"/></svg>';
  }
  function render(data){
    var p = data.p, acad = data.acad, mis = data.mis;
    var name = V2D.name();
    var metDone = p.todayMin >= p.goal;
    var nx = nextFrom(acad);
    var away = lastPracticeDays(), back = away != null && away >= 3 && !p.practicedToday;
    var fresh = !p.any && (!nx || nx.state === 'start');
    var lessonsDone = (acad || []).reduce(function(t, c){ return t + (c.done || 0); }, 0);
    var won = (data.bad || []).map(function(b){ return b.course_id; });
    var line = back ? (lessonsDone ? 'Todo lo que aprendiste sigue aquí: ' + lessonsDone + (lessonsDone === 1 ? ' lección completada.' : ' lecciones completadas.') : 'Todo lo que aprendiste sigue aquí.')
      : fresh ? 'Tu membresía está activa. Tu primera clase te espera.'
      : nx && nx.state === 'done' ? 'Tu ruta está al día. Practicar mantiene fresco lo que aprendiste.'
      : metDone ? 'Hoy ya cumpliste tu meta. Lo que sumes es extra.'
      : p.practicedToday ? 'Buen ritmo hoy. Sigue donde lo dejaste.' : 'Una clase corta ya cuenta para hoy.';
    var mission;
    if(nx && nx.state !== 'done'){
      var href = 'academia.html#/curso/' + nx.c.id + '/leccion/' + nx.n;
      var eyebrow = nx.state === 'start' ? (fresh ? 'Tu primera clase' : 'Empieza aquí') : (back ? 'Retoma donde lo dejaste' : 'Tu clase de hoy');
      mission = '<section class="v2-next v5-mision' + (window.__v2Shone ? '' : ' v2-shine') + '" id="v2Mission" aria-labelledby="v2MissionT">' +
        '<div class="v5-mision__art" aria-hidden="true">' + K.emblem(nx.c.id, { shape: 'hex', size: 112 }) + '</div>' +
        '<span class="v2-next__eyebrow">' + eyebrow + '</span>' +
        '<h2 id="v2MissionT">' + esc(nx.c.title) + '</h2>' +
        profe('Lección ' + nx.n + ' de ' + nx.c.total) +
        segs(nx.c, nx.n) +
        (V2D.whyCourse ? whyLine(V2D.whyCourse(nx, acad)) : '') +
        '<a class="btn btn--lg btn--block btn--hero" href="' + href + '">' + (nx.state === 'start' ? (fresh ? 'Empezar mi clase' : 'Empezar lección') : 'Continuar lección') + ' <span class="k-btn__go" aria-hidden="true">→</span></a>' +
        (fresh ? '<a class="v2-next__alt" href="academia.html">Ver todos los cursos</a>' : '') + '</section>';
    } else if(nx && nx.state === 'done'){
      var sinEval = acad.filter(function(c){ return c.finished && won.indexOf(c.id) < 0; });
      var shelf = '<div class="v5-shelf" aria-hidden="true">' + won.slice(-5).map(function(id){ return K.emblem(id, { shape: 'hex', size: 56, ribbon: true }); }).join('') + '</div>';
      mission = sinEval.length
        ? '<section class="v2-next v5-mision v5-mision--eval" id="v2Mission" aria-labelledby="v2MissionT"><div class="v5-mision__art" aria-hidden="true">' + K.emblem(sinEval[0].id, { shape: 'hex', size: 112 }) + '</div><span class="v2-next__eyebrow">Tu próxima insignia</span>' +
          '<h2 id="v2MissionT">' + esc(sinEval[0].title) + '</h2>' + profe('Lecciones completas · falta la evaluación') +
          '<p class="v2-next__why">' + (sinEval.length === 1 ? 'Apruébala y gana su insignia.' : 'Tienes ' + sinEval.length + ' evaluaciones pendientes. Empieza por esta.') + '</p>' +
          '<a class="btn btn--lg btn--block btn--award" href="academia.html#/curso/' + sinEval[0].id + '">Hacer la evaluación <span class="k-btn__go" aria-hidden="true">→</span></a></section>'
        : '<section class="v2-next v5-mision v5-mision--done" id="v2Mission" aria-labelledby="v2MissionT"><span class="v2-next__eyebrow">Ruta completa</span>' +
          '<h2 id="v2MissionT">Aprobaste todos los cursos abiertos</h2>' + shelf + '<p class="v2-next__why">Tienes ' + won.length + (won.length === 1 ? ' insignia' : ' insignias') + '. Practicar unos minutos mantiene fresco lo que aprendiste.</p>' +
          '<a class="btn btn--lg btn--block" href="plan-estudio.html?empezar=1">Empezar mi práctica de hoy <span class="k-btn__go" aria-hidden="true">→</span></a></section>';
    } else {
      mission = '<section class="v2-next v5-mision" id="v2Mission" aria-labelledby="v2MissionT"><span class="v2-next__eyebrow">Tu práctica de hoy</span>' +
        '<h2 id="v2MissionT">' + (p.practicedToday ? 'Sigue con tu práctica' : 'Empezar mi práctica de hoy') + '</h2>' + (V2D.whyPlan ? whyLine(V2D.whyPlan(mis, levelLabel())) : '') +
        '<a class="btn btn--lg btn--block" href="plan-estudio.html?empezar=1">Empezar <span class="k-btn__go" aria-hidden="true">→</span></a></section>';
    }
    /* El día: meta con anillo (toca para cambiarla), semana y racha. Un alumno nuevo solo ve su meta. */
    var day = '<section class="v5-dia" aria-labelledby="v5DiaT"><h2 class="v2-sr" id="v5DiaT">Tu día</h2>' +
      '<button type="button" class="v5-dia__meta" id="v2Goal" aria-label="Meta de hoy: ' + p.todayMin + ' de ' + p.goal + ' minutos. Cambiar meta">' + goalRing(p) +
        '<span><small>Meta de hoy</small><b>' + p.todayMin + '<span> / ' + p.goal + ' min</span></b><em>' + (metDone ? 'Cumplida' : p.todayMin ? 'Te faltan ' + (p.goal - p.todayMin) + ' min' : 'Toca para cambiarla') + '</em></span></button>' +
      (p.any ? '<div class="v5-dia__sem">' + weekHTML(p) + (p.streak ? '<span class="v5-dia__racha">' + (A.flame ? A.flame(p.practicedToday ? 'on' : 'pending') : '') + '<b aria-label="' + p.streak + (p.streak === 1 ? ' día' : ' días') + ' de racha">' + p.streak + '</b><span class="v5-racha-t" aria-hidden="true"> ' + (p.streak === 1 ? 'día' : 'días') + ' de racha</span></span>' : '') + '</div>' : '') +
      '</section>';
    var retoHoy = didToday('reto-diario'), errHoy = didToday('errores');
    var tasks = [task('practica-miembros.html#reto', hic('reto', I4.reto || A.STK.calendar), hc('reto', 'streak'), 'Reto diario', retoHoy ? 'Hecho hoy. Mañana hay otro.' : '5 preguntas variadas de tu nivel', retoHoy)];
    if(mis){
      var act = mis.active, quick = V2D.quickReview ? V2D.quickReview(act) : act.slice(0, 10);
      if(quick.length || errHoy) tasks.push(task('errores.html?modo=rapido', hic('repasar', I4.mend || A.STK.mend), hc('repasar', 'mend'), quick.length ? 'Repasa ' + (quick.length === 1 ? 'tu error clave' : 'tus ' + quick.length + ' errores clave') : 'Errores clave', errHoy ? 'Repasados hoy' : 'Los que más te cuestan ahora', errHoy));
    }
    if(fresh) tasks.push(task('test-de-nivel-de-ingles.html', I4.level || A.ICO.level, 'brand', '¿No sabes tu nivel?', 'Test de nivel de unos 5 minutos', false));
    var doneN = tasks.filter(function(t){ return t.indexOf('is-done') >= 0; }).length;
    var html = '<div class="v2-screen v2-home v5-home v5-ancho v2-stack">' +
      '<header class="v5-hi"><p class="v5-hi__eyebrow">' + (back ? 'Hola de nuevo' : K.greeting()) + '</p><h1 class="v2-h1">' + (name ? esc(name) : 'Hola') + '</h1><p class="v2-sub">' + line + '</p></header>' +
      '<div class="v2-home__cols"><div class="v2-home__main">' + mission + '</div>' +
      '<div class="v2-home__side v2-stack-sm">' + day +
      '<section class="v2-stack-sm" aria-labelledby="v2HoyT"><h2 class="v2-eyebrow" id="v2HoyT">Hoy también <small>' + doneN + ' de ' + tasks.length + ' hecho' + (doneN === 1 ? '' : 's') + '</small></h2>' + tasks.join('') + '</section></div></div>' +
      '<div class="v2-slot-real v2-level-slot" data-real="nivel"></div>' +
      '<div class="v2-slot-real" data-real="opinion"></div>' +
      '</div>';
    html = html.replace(/<section\b/g, '<div role="region"').replace(/<\/section>/g, '</div>');
    var el = K.h(html); el.classList.add('k-scope');
    return el;
  }

  function mount(data){
    var mc = d.getElementById('memberContent'); if(!mc) return;
    var fresh = render(data);
    /* Tarjetas reales que deben seguir funcionando: se mueven, no se copian */
    [['nivel', 'levelSuggest'], ['opinion', 'feedbackCard']].forEach(function(x){ var real = d.getElementById(x[1]), slot = fresh.querySelector('[data-real="' + x[0] + '"]'); if(real && slot) slot.appendChild(real); });
    if(screen){ screen.replaceWith(fresh); } else { mc.insertBefore(fresh, mc.firstChild); mc.classList.add('v2-has-home'); }
    screen = fresh;
    d.title = 'Inicio - Inglés con Leo';
    wire(data);
  }
  function wire(data){
    var p = data.p;
    var g = d.getElementById('v2Goal'); if(g) g.addEventListener('click', function(){ SND.play('open'); goalSheet(p); });
    /* La racha vive en la barra superior: en Inicio, tocarla abre su detalle (antes estaba en la fila de estadísticas) */
    var tb = d.getElementById('v2Streak');
    if(tb && !tb.dataset.v2Sheet){ tb.dataset.v2Sheet = '1'; tb.addEventListener('click', function(e){ if(!screen || !d.body.contains(screen)) return; e.preventDefault(); SND.play('open'); streakSheet(V2D.practice()); }); }
    var cta = screen.querySelector('.v2-next .k-btn'); if(cta) cta.addEventListener('click', function(){ SND.play('check'); });
    /* Celebración honesta: solo cuando la meta de hoy ya está cumplida con práctica real, una vez por día */
    if(!celebrated && p.todayMin >= p.goal){
      celebrated = true;
      var k = 'icl.celebrado.meta', today = V2D.ymd(new Date()), seen = null;
      try{ seen = localStorage.getItem(k); }catch(e){}
      if(seen !== today){ try{ localStorage.setItem(k, today); }catch(e){} setTimeout(function(){ SND.play('challenge'); K.confetti(.6); K.toast(A.ICO.target, 'Meta diaria cumplida', p.goal + ' minutos hoy. Lo que sumes es extra.'); }, 600); }
    }
  }
  function goalSheet(p){
    var m = K.sheet({ label: 'Meta de hoy', cls: 'modal--sheet', html:
      '<div class="modal__art">' + K.ring(p.todayMin / p.goal, 30, 9, 'v2-goal-ring') + '</div><h3>' + p.todayMin + ' de ' + p.goal + ' minutos hoy</h3>' +
      '<p>Cuentan los minutos reales de tus lecciones y prácticas. Elige una meta que puedas cumplir todos los días.</p>' +
      '<div class="seg v2-goal-seg" role="group" aria-label="Meta diaria">' + [5, 10, 15, 20].map(function(g){ return '<button type="button" data-goal="' + g + '" aria-pressed="' + (p.goal === g) + '">' + g + ' min</button>'; }).join('') + '</div>' +
      '<a class="btn btn--block" href="' + (screen && screen.querySelector('.v2-next .k-btn') ? screen.querySelector('.v2-next .k-btn').getAttribute('href') : 'practica-miembros.html') + '">Practicar ahora</a>' });
    m.box.addEventListener('click', function(e){ var b = e.target.closest('[data-goal]'); if(!b) return; SND.play('select'); V2D.setGoal(+b.getAttribute('data-goal')); m.close(true); refresh(); });
  }
  function streakSheet(p){
    var m = K.sheet({ label: 'Racha', cls: 'modal--streak', html:
      '<div class="modal__art streak-hero' + (p.practicedToday ? '' : ' is-pending') + '">' + (A.flame ? A.flame(!p.streak ? 'off' : p.practicedToday ? 'on' : 'pending').replace('class="ico ', 'class="ico v2-flame-xl ') : A.STK.flame) + '</div>' +
      '<h3>' + p.streak + ' ' + (p.streak === 1 ? 'día' : 'días') + ' de racha</h3>' +
      '<p>' + (p.practicedToday ? 'Racha protegida por hoy. Vuelve mañana para sumar otro día.' : 'Cualquier práctica de hoy suma un día.') + '</p>' +
      '<div class="streak-week">' + weekHTML(p) + '</div>' +
      '<div class="streak-stats"><div><b>' + p.streak + '</b><span>Actual</span></div><div><b>' + p.bestStreak + '</b><span>Mejor racha</span></div><div><b>' + p.weekDaysCount + '/7</b><span>Esta semana</span></div></div>' +
      (p.practicedToday ? '<button type="button" class="btn btn--block" data-close>Genial</button>' : '<a class="btn btn--block" href="practica-miembros.html">Practicar ahora</a>') +
      '<a class="btn btn--block btn--ghost" href="progreso.html">Ver mi progreso</a>' });
    var c = m.box.querySelector('[data-close]'); if(c) c.addEventListener('click', function(){ m.close(true); });
  }

  function refresh(){
    var p = V2D.practice();
    Promise.all([V2D.academy(), V2D.mistakes(), V2D.badges()]).then(function(r){ mount({ p: p, acad: r[0], mis: r[1], bad: r[2] }); });
    if(window.V2SHELL) V2SHELL.paintTop();
  }
  /* Arranca con el shell (que solo existe si el área de miembro ya está visible) */
  /* Bloque B (UX): cuenta gratis o vencida (vista previa de miembros.html). Misma lógica de permisos de siempre:
     una práctica principal gratis, lo que también es gratis y UNA invitación (que usa el botón real de pago).
     Lo que incluye la membresía queda plegado. Nada de pagos, límites ni permisos cambia. */
  var PASADO_SIMPLE_PUBLICO = true;   // Pasado simple lanzado el 30-nov (segundo curso gratis)
  var pvScreen = null;
  function guiaCerrada(){ try{ return localStorage.getItem('icl.riso.guia') === 'cerrada'; }catch(e){ return false; } }
  /* FASE 2 del sistema diario (3 dic 2026): Inicio de la cuenta gratis = su meta de hoy (los 6 ejercicios) con UN boton principal.
     Orden del boton: practica de hoy (con el repaso de lo que le costo, si hay ejercicios nuevos de ese tema) mientras le queden
     ejercicios; con la meta cumplida, el curso empezado ocupa el lugar principal (tarjeta de abajo). Todo sale de datos reales
     (contador del dia, sesiones y errores de su cuenta). Interruptor: HOY_GRATIS_V1 = false vuelve al Inicio anterior. */
  var HOY_GRATIS_V1 = true, hoyPrimario = false;
  var hoyUsed = 0;
  function hoyGratis(nEj, remoto){
    var used = 0, p = null, plan = null;
    try{ used = Math.max(0, Math.min(nEj, Math.max(typeof getFreeAcctExerciseCount === 'function' ? getFreeAcctExerciseCount() : 0, remoto || 0))); }catch(e){}
    hoyUsed = used;
    try{ p = V2D.practice(); }catch(e){}
    try{ plan = typeof dailyTomorrowPlan === 'function' ? dailyTomorrowPlan() : null; }catch(e){}
    var done = used >= nEj, dots = '';
    hoyPrimario = !done;
    for(var i = 0; i < nEj; i++) dots += '<i class="' + (i < used ? 'is-on' : '') + '"></i>';
    var href = (plan && plan.href) ? plan.href : 'practica.html?empezar=1';
    var why = done ? 'Meta cumplida. Mañana te esperan ' + nEj + ' ejercicios nuevos' + (plan ? ', con el repaso de ' + esc(plan.label) : '') + '.'
      : plan ? 'Hoy incluye ejercicios nuevos de <b>' + esc(plan.label) + '</b>, el tema que te costó.'
      : 'Unos 5 minutos, con la explicación del Profe Leo.';
    var racha = p && p.any ? '<div class="v2-hoy__sem">' + weekHTML(p) + (p.streak ? '<span class="v2-hoy__racha">' + (A.flame ? A.flame(p.practicedToday ? 'on' : 'pending') : '') + '<b>' + p.streak + (p.streak === 1 ? ' día' : ' días') + '</b></span>' : '') + '</div>' : '';
    return '<section class="v2-next v2-hoy" aria-labelledby="v2HoyGT"><span class="v2-next__eyebrow">Tu meta de hoy</span>' +
      '<h2 id="v2HoyGT">' + used + ' de ' + nEj + ' ejercicios</h2><div class="v2-hoy__dots" aria-hidden="true">' + dots + '</div>' +
      '<p class="v2-hoy__why">' + why + '</p>' +
      (done ? '' : '<a class="btn btn--lg btn--block btn--hero" href="' + href + '" data-v2-free data-hoy-continuar>' + (used ? 'Continuar mi práctica' : 'Empezar mi práctica') + ' <span class="k-btn__go" aria-hidden="true">→</span></a>') +
      racha + '</section>';
  }
  function renderPreview(){
    var pv = d.getElementById('memberPreview'); if(!pv || pvScreen) return;
    var lapsed = pv.classList.contains('is-lapsed'), name = V2D.name();
    var vis = function(id){ var e = d.getElementById(id); return !!(e && getComputedStyle(e).display !== 'none'); };
    var also = [];
    /* 30-nov (P4): los dos cursos gratis con el mismo peso que la práctica diaria, con sus insignias reales; si hay un curso
       gratis empezado, arriba una tarjeta para seguir su lección (el mismo componente del Inicio de miembro). Solo usa el avance
       real (academia_progress); nada nuevo en la base. */
    var FREE = [];
    if(vis('previewAcademia')){ FREE.push({ id: 'to-be', name: 'TO BE', sub: '5 lecciones, evaluación e insignia' }); if(PASADO_SIMPLE_PUBLICO) FREE.push({ id: 'pasado-simple', name: 'Pasado simple', sub: '5 lecciones, evaluación e insignia' }); }
    var shapeOf = function(id){ try{ var i = V2D.courseOrder().indexOf(id); for(var k = 0; k < K.STAGES.length; k++){ if(i >= K.STAGES[k].from && i < K.STAGES[k].to) return K.STAGES[k].shape; } }catch(e){} return 'circle'; };
    var nEj = (typeof FREE_USER_DAILY_LIMIT === 'number' ? FREE_USER_DAILY_LIMIT : 6);
    var freeGrid = '<section class="v2-stack-sm" aria-labelledby="v2FreeT"><h2 class="v2-eyebrow" id="v2FreeT">' + (HOY_GRATIS_V1 && !lapsed ? 'Cursos gratis con tu cuenta' : 'Gratis con tu cuenta') + '</h2><div class="v2-free-grid">' +
      (HOY_GRATIS_V1 && !lapsed ? '' : '<a class="v2-free-card v2-free-card--practica" href="practica.html?empezar=1" data-v2-free><span class="v2-free-card__em v2-free-card__ic" aria-hidden="true">' + ((A.HERO && A.HERO.practicar) || (A.NAV_ICO || {}).practicar || '') + '</span>' +
        '<span class="v2-free-card__t"><small>Tu práctica de hoy</small><b>' + nEj + ' ejercicios al día</b><em>Con la explicación del Profe Leo</em></span><span class="btn btn--sm v2-free-card__go">Practicar ahora</span></a>') +
      FREE.map(function(c){ return '<a class="v2-free-card" href="academia.html#/curso/' + c.id + '" data-free-go="' + c.id + '"><span class="v2-free-card__em" aria-hidden="true">' + K.emblem(c.id, { shape: shapeOf(c.id), size: 56 }) + '</span>' +
        '<span class="v2-free-card__t"><small>Curso completo gratis</small><b>' + esc(c.name) + '</b><em data-free-st="' + c.id + '">' + c.sub + '</em></span><span class="btn btn--sm btn--secondary v2-free-card__go" data-free-btn="' + c.id + '">Ver el curso</span></a>'; }).join('') +
      '</div></section>';
    if(vis('previewModoAprender')) also.push(task('aprender.html', I4.bulb || A.STK.bulb, 'mend', 'Tu primera microlección', '3 minutos, solo mirando y escuchando', false));
    also.push(task('juego.html', (A.iconoListo && A.iconoListo('rush')) ? A.iconoLeo('rush', 'lg') : (I4.rush || A.STK.rush), (A.iconoListo && A.iconoListo('rush')) ? 'hero' : 'streak', 'English Rush', 'Preguntas rápidas, modo juego', false));
    var act = d.getElementById('previewActivateBtn');
    var html = '<div class="v2-screen v2-home v2-stack v2-preview-home">' +
      '<header><h1 class="v2-h1">Hola' + (name ? ', ' + esc(name) : '') + '</h1><p class="v2-sub">' + (lapsed ? 'Tu membresía no está activa. Tu progreso y tus insignias siguen aquí.' : 'Tu cuenta gratis está lista.') + '</p></header>' +
      (HOY_GRATIS_V1 && !lapsed ? hoyGratis(nEj) : '') +
      '<div data-free-mision></div>' +
      (FREE.length ? freeGrid : HOY_GRATIS_V1 && !lapsed ? '' :
      '<section class="v2-next" aria-labelledby="v2PvT"><span class="v2-next__eyebrow">' + (lapsed ? 'Mientras tanto, gratis' : 'Tu práctica de hoy') + '</span>' +
        '<h2 id="v2PvT">' + nEj + ' ejercicios gratis al día</h2><p>Con la explicación del Profe Leo. Tu racha y tu progreso quedan guardados.</p><div class="v2-next__meta"></div>' +
        '<a class="btn btn--lg btn--block" href="practica.html?empezar=1" data-v2-free>Practicar ahora</a></section>') +
      (!lapsed && !guiaCerrada() ? '<div class="v2-riso-guia" id="v2RisoGuia"><img src="riso/img/riso-neutro.webp" alt="" width="38" height="46" loading="lazy"><button type="button" class="v2-riso-guia__a" data-riso-guia>¿No sabes por dónde empezar? <b>Riso AI te guía</b></button><button type="button" class="v2-riso-guia__x" aria-label="Cerrar la guía de Riso AI" data-riso-guia-x>×</button></div>' : '') +
      (also.length ? '<section class="v2-stack-sm"><h2 class="v2-eyebrow">También gratis</h2>' + also.join('') + '</section>' : '') +
      /* Riso, beneficio principal de la membresía (estrategia 30-nov): una tarjeta propia, no escondida en la lista. Lleva a la demostración preparada. */
      (!lapsed ? '<a class="v2-riso-pv" href="riso-demo.html?origen=inicio_gratis" data-riso-demo-link="inicio_gratis"><img src="riso/img/riso-neutro.webp" alt="" width="44" height="52" loading="lazy"><span><b>Conoce Riso AI</b><small>Tu asistente de inglés con inteligencia artificial, incluido en la membresía. Mira cómo funciona.</small></span></a>' : '') +
      (act ? '<section class="v2-invite"><span class="v2-task__ic v2-task__ic--brand">' + (I4.trophy || A.STK.trophy) + '</span><div><b>' + (lapsed ? 'Vuelve donde lo dejaste' : 'Practica sin límite') + '</b><p>' + (lapsed ? 'Reactiva por $2 USD al mes y retoma la Academia, la práctica sin límite y Riso AI.' : 'Todos los cursos, la práctica sin límite y acceso a Riso AI, por $2 USD al mes.') + '</p>' +
        '<button type="button" class="btn btn--sm btn--secondary" data-v2-activate>' + esc(act.textContent.trim() || 'Activar membresía') + '</button></div></section>' : '') +
      '<details class="v2-expand" id="v2PvIncl"><summary><span class="v2-task__ic">' + (I4.academia || A.ICO.lesson) + '</span><span>Qué incluye la membresía<small>Todo lo que se abre al activarla</small></span>' + A.UI.chevron + '</summary><div class="v2-expand__body v2-pv-slot"></div></details>' +
      '</div>';
    var el = K.h(html); el.classList.add('k-scope');
    /* Guía de Riso (sin IA): abre la ayuda en «primeros pasos»; al cerrarla no vuelve. */
    var g = el.querySelector('[data-riso-guia]'), gx = el.querySelector('[data-riso-guia-x]');
    if(g) g.addEventListener('click', function(){ try{ if(window.LeoBotAPI) window.LeoBotAPI.abrir('primerosPasos'); }catch(e){} try{ if(typeof trackLeoEvent === 'function') trackLeoEvent('riso_guia_abierta', { origen: 'inicio_gratis' }); }catch(e){} });
    if(gx) gx.addEventListener('click', function(){ try{ localStorage.setItem('icl.riso.guia', 'cerrada'); }catch(e){} var c = d.getElementById('v2RisoGuia'); if(c) c.remove(); });
    var wrap = pv.querySelector('.member-preview-wrap') || pv;
    wrap.insertBefore(el, wrap.firstChild);
    var grid = pv.querySelector('.locked-grid'), slot = el.querySelector('.v2-pv-slot');
    if(grid && slot) slot.appendChild(grid);
    pv.classList.add('v2-pv-on');
    pvScreen = el;
    /* El contador del día también viaja con la cuenta (otro dispositivo): si el servidor sabe de más ejercicios, se corrige la meta. */
    if(HOY_GRATIS_V1 && !lapsed && typeof LeoBackend !== 'undefined' && LeoBackend.getMemberProfile) Promise.resolve(LeoBackend.getMemberProfile()).then(function(pf){
      try{
        var hoy = typeof todayStr === 'function' ? todayStr() : '';
        if(!pf || pvScreen !== el || pf.free_daily_date !== hoy || !(pf.free_daily_count > hoyUsed)) return;
        var old = el.querySelector('.v2-hoy'); if(old) old.replaceWith(K.h(hoyGratis(nEj, pf.free_daily_count)));
      }catch(e){}
    }, function(){});
    /* Avance real de los cursos gratis: estado de cada tarjeta y, si hay uno empezado, «Tu clase de hoy» arriba */
    if(FREE.length) Promise.resolve(V2D.academy()).then(function(courses){
      if(!courses || pvScreen !== el) return;
      var mine = courses.filter(function(c){ return FREE.some(function(f){ return f.id === c.id; }); });
      mine.forEach(function(c){
        var st = el.querySelector('[data-free-st="' + c.id + '"]'), bt = el.querySelector('[data-free-btn="' + c.id + '"]'), go = el.querySelector('[data-free-go="' + c.id + '"]');
        if(c.finished){ if(st) st.textContent = 'Lecciones completas · ' + c.done + ' de ' + c.total; if(bt) bt.textContent = 'Ver el curso'; }
        else if(c.started){ if(st) st.textContent = 'Lección ' + Math.min(c.done + 1, c.total) + ' de ' + c.total; if(bt) bt.textContent = 'Continuar'; if(go) go.setAttribute('href', 'academia.html#/curso/' + c.id + '/leccion/' + Math.min(c.done + 1, c.total)); }
      });
      var pk = window.InicioAlumno ? InicioAlumno.pick(mine) : null, slot = el.querySelector('[data-free-mision]');
      if(pk && slot){
        var n = Math.min(pk.done + 1, pk.total);
        slot.outerHTML = K.px('<section class="v2-next v5-mision" id="v2Mission" aria-labelledby="v2MissionT"><div class="v5-mision__art" aria-hidden="true">' + K.emblem(pk.id, { shape: shapeOf(pk.id), size: 112 }) + '</div>' +
          '<span class="v2-next__eyebrow">Tu clase de hoy</span><h2 id="v2MissionT">' + esc(pk.title) + '</h2>' + profe('Lección ' + n + ' de ' + pk.total) + segs(pk, n) +
          '<a class="btn btn--lg btn--block ' + (hoyPrimario ? 'btn--secondary' : 'btn--hero') + '" href="academia.html#/curso/' + pk.id + '/leccion/' + n + '" data-free-continuar>Continuar lección <span class="k-btn__go" aria-hidden="true">→</span></a></section>');
      }
    }, function(){});
    el.addEventListener('click', function(e){
      if(e.target.closest('[data-v2-activate]')){ SND.play('tap'); if(act) act.click(); return; }
      if(e.target.closest('[data-v2-free]')){ SND.play('check'); try{ if(typeof trackLeoEvent === 'function') trackLeoEvent('preview_free_practice_clicked'); }catch(_){} }
    });
    d.title = 'Inicio - Inglés con Leo';
  }
  function start(){
    var pvEl = d.getElementById('memberPreview');
    if(d.documentElement.classList.contains('v2-preview') && pvEl && getComputedStyle(pvEl).display !== 'none'){ renderPreview(); return; }
    var mc = d.getElementById('memberContent');
    /* C8: con la vista previa de una cuenta gratis o vencida hay barra 2.0, pero NO Inicio de miembro */
    if(!mc || mc.style.display === 'none' || getComputedStyle(mc).display === 'none') return;
    if(d.querySelector('.v2-shell')) refresh();
  }
  window.addEventListener('v2:shell', start);
  window.addEventListener('v2:goal', function(){ if(screen) refresh(); });
  window.addEventListener('leo-progress-synced', function(){ if(screen) refresh(); });
  start();
})();
