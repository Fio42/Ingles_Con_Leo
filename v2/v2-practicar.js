/* =========================================================
   Inglés con Leo 2.0 · Practicar (practica-miembros.html)
   Bloque B (UX): una recomendación principal y pocas alternativas.
     1. Tu práctica de hoy: el Plan de estudio real (empieza con un toque)
     2. También puedes: repasar tus errores clave (Método Leo real) y el Reto
        diario (la tarjeta REAL se mueve aquí y sigue funcionando igual)
     3. Elegir qué practicar (desplegable): habilidades, buscador de temas
        (catálogo real de temas.js) y más formas (English Rush, clases, aprender,
        exámenes)
   El motor por habilidad de esta página sigue existiendo: se muestra si se llega
   con ?skill= (enlaces antiguos); lo normal es abrir la página de cada habilidad.
   Las sesiones siguen corriendo en los motores de app.js, sin cambios.
   ========================================================= */
(function(){
  if(!window.ICL_V2 || !window.ICL_V2.enabled || !window.K || !window.V2D) return;
  if((location.pathname.split('/').pop() || '').toLowerCase() !== 'practica-miembros.html') return;
  var d = document, K = window.K, A = K.ART, SND = K.SND, esc = K.esc;
  var I4 = A.I4 || {};   /* Bloque C: familia de iconos propia (v4-icons.js); si faltara, se usan los de antes */
  var screen = null;
  /* Fase 6: iconos protagonistas (v6-iconos.js) en las tarjetas principales; si no cargó, el icono de siempre. */
  var HI = A.HERO || {};
  var hic = function(k, fb){ return HI[k] || fb; }, hc = function(k, c){ return HI[k] ? 'hero' : c; };
  /* Fase 7: los demás iconos protagonistas (Rush, Clases, Modo aprender, Exámenes) salen del registro central en cuanto su imagen esté lista */
  var lx = function(k){ return !!(A.iconoListo && A.iconoListo(k)); }, hix = function(k, fb){ return lx(k) ? A.iconoLeo(k, 'lg') : fb; }, hxc = function(k, c){ return lx(k) ? 'hero' : c; };
  var SKH = { grammar: 'gramatica', vocab: 'vocabulario', listen: 'listening', speak: 'speaking', write: 'writing', read: 'lectura' };
  var SK = [
    { k: 'gramatica', n: 'Gramática', ic: 'grammar', c: 'brand' }, { k: 'vocabulario', n: 'Vocabulario', ic: 'vocab', c: 'ok' },
    { k: 'listening', n: 'Listening', ic: 'listen', c: 'mend' }, { k: 'speaking', n: 'Speaking', ic: 'speak', c: 'streak' },
    { k: 'writing', n: 'Writing', ic: 'write', c: 'award' }, { k: 'lectura', n: 'Lectura', ic: 'read', c: 'brand' }
  ];
  var MORE = [
    { h: 'juego.html', ic: hix('rush', I4.rush || A.STK.rush), c: hxc('rush', 'streak'), t: 'English Rush', s: 'Modo juego con dificultad progresiva' },
    { h: 'clases.html', ic: hix('clases', I4.clases || A.ICO.lesson), c: hxc('clases', 'brand'), t: 'Clases interactivas', s: 'Situaciones reales: aeropuerto, restaurante, trabajo' },
    { h: 'aprender.html', ic: hix('aprender', I4.bulb || A.STK.bulb), c: hxc('aprender', 'mend'), t: 'Modo aprender', s: 'Microlecciones de 3 minutos para mirar y escuchar' },
    { h: 'examenes.html', ic: hix('examenes', I4.exam || A.STK.grad), c: hxc('examenes', 'award'), t: 'Preparación de exámenes', s: 'TOEFL, IELTS, TOEIC y Cambridge' }
  ];
  var withEngine = /[?&]skill=/.test(location.search) || location.hash === '#porHabilidad';
  function acc30(){
    var out = {}, cut = Date.now() - 30 * 86400000;
    try{ loadProgress().sessions.forEach(function(s){ if(!s.date || new Date(s.date + 'T12:00:00').getTime() < cut) return; var o = out[s.skill] || (out[s.skill] = { n: 0, ok: 0, s: 0 }); o.s++;
      (s.results || []).forEach(function(r){ if(r && (r.isCorrect === true || r.isCorrect === false)){ o.n++; if(r.isCorrect) o.ok++; } }); }); }catch(e){}
    return out;
  }
  function planInfo(){
    var o = { level: '', dur: '', resume: false };
    try{ var lv = getUserLevel(), m = LEVEL_META[lv]; o.level = m.label + ' ' + m.range;
      var L = PLAN_LENGTHS[getPlanLength()]; o.dur = (L.sub || '').split('·')[0].trim();
      var sv = loadInflightSession('plan', lv); o.resume = !!(sv && Array.isArray(sv.pool) && typeof sv.idx === 'number' && sv.idx < sv.pool.length); if(o.resume) o.left = sv.pool.length - sv.idx; }catch(e){}
    return o;
  }
  var chev = A.UI.chevron;
  function task(href, ic, c, t, s, extra){
    return '<a class="v2-task" href="' + href + '"' + (extra || '') + '><span class="v2-task__ic v2-task__ic--' + c + '">' + ic + '</span><span><b>' + t + '</b><small>' + s + '</small></span>' + chev + '</a>';
  }
  /* Fase 2 del rediseño (dark first): pocas decisiones. Una acción principal (la práctica de hoy) y tres caminos:
     Repasar mis errores (abre un panel con el repaso rápido, todos los errores y los de cada curso), Gramática (la habilidad
     más usada, a un toque) y el Reto diario (la tarjeta REAL). Las demás habilidades y «Más formas» quedan plegadas.
     No hay tarjetas vacías: sin errores, no aparece el camino de errores. */
  var CURSOS = null, cursosPedidos = false;   // errores guardados en los cursos de la Academia (academia_progress), solo lectura
  function render(mis){
    var acc = acc30(), act = mis ? mis.active : [];
    var quick = V2D.quickReview ? V2D.quickReview(act) : act.slice(0, 10);
    var pi = planInfo(), cur = CURSOS || [], curN = cur.reduce(function(t, f){ return t + f.n; }, 0);
    var hayErr = quick.length || cur.length;
    var g = acc.gramatica, gp = g && g.n ? Math.round(g.ok / g.n * 100) : null;
    var tile = function(attrs, mod, ic, c, t, sub, n){ return '<' + (attrs.indexOf('href=') === 0 ? 'a ' + attrs : 'button type="button" ' + attrs) + ' class="v5-tile v5-tile--' + mod + '">' + (n ? '<span class="v5-tile__n">' + n + '</span>' : '') + '<span class="v2-task__ic v2-task__ic--' + c + '">' + ic + '</span><span><b>' + t + '</b><small>' + sub + '</small></span></' + (attrs.indexOf('href=') === 0 ? 'a' : 'button') + '>'; };
    var html = '<div class="v2-screen v2-practicar v5-practicar v5-ancho v2-stack">' +
      '<header class="v5-hi"><p class="v5-hi__eyebrow">Practicar</p><h1 class="v2-h1">' + (pi.resume ? 'Sigue donde te quedaste' : 'Aprende algo hoy') + '</h1></header>' +
      '<div class="v5-practicar__grid"><div>' +
      '<section class="v2-next v5-mision' + (window.__v2Shone ? '' : ' v2-shine') + '" aria-labelledby="v2PlanT"><div class="v5-mision__art v5-mision__art--plan' + (A.HERO ? ' v5-mision__art--hero' : '') + '" aria-hidden="true">' + ((A.HERO && A.HERO.practicar) || I4.practicar || A.ICO.target) + '</div><span class="v2-next__eyebrow">' + (pi.resume ? 'Tu sesión a medias' : 'Tu práctica de hoy') + '</span>' +
        '<h2 id="v2PlanT">' + (pi.resume ? 'Continuar mi práctica' : 'Empezar mi práctica') + '</h2>' +
        '<div class="v2-next__meta">' + (pi.dur ? '<span>' + esc(pi.dur) + '</span>' : '') + (pi.level ? '<span>' + esc(pi.level) + '</span>' : '') + '</div>' +
        (V2D.whyPlan ? '<p class="v2-next__why">' + esc(pi.resume && pi.left ? 'Por qué: te ' + (pi.left === 1 ? 'queda 1 ejercicio' : 'quedan ' + pi.left + ' ejercicios') + ' de la sesión que empezaste.' : V2D.whyPlan(mis, pi.level)) + '</p>' : '') +
        '<a class="btn btn--lg btn--block btn--hero" href="plan-estudio.html?empezar=1" data-v2-plan>' + (pi.resume ? 'Continuar' : 'Empezar') + ' <span class="k-btn__go" aria-hidden="true">→</span></a>' +
        '<a class="v2-next__alt" href="plan-estudio.html">Cambiar duración o dificultad</a></section>' +
      '</div><div class="v2-stack-sm">' +
      '<section aria-label="O elige tú" class="v2-stack-sm"><h2 class="v2-eyebrow">O elige tú</h2><div class="v5-tiles">' +
        (hayErr ? tile('data-v5-err id="errores"', 'mend', hic('repasar', I4.mend || A.STK.mend), hc('repasar', 'mend'), 'Repasar mis errores', 'Tus errores clave' + (cur.length ? ' y tus cursos' : ''), quick.length || curN) : '') +
        tile('href="gramatica.html"', hayErr ? 'gram' : 'gram v5-tile--solo', hic('gramatica', I4.grammar || A.ICO.grammar), hc('gramatica', 'brand'), 'Gramática', gp == null ? 'La más usada por los alumnos' : gp + ' % de aciertos · 30 días') +
      '</div>' +
      '<div class="v2-reto-slot" id="reto"><div class="v2-slot-real" data-real="reto"></div></div></section>' +
      '<details class="v2-expand" id="porHabilidadV2"><summary><span class="v2-task__ic v2-task__ic--ok">' + (I4.vocab || A.ICO.vocab) + '</span><span>Practicar por habilidad<small>Vocabulario, listening, speaking, writing y lectura</small></span>' + chev + '</summary>' +
        '<div class="v2-expand__body"><div class="v2-grid2 v2-grid3">' + SK.map(function(s){ var a = acc[s.k], pct = a && a.n ? Math.round(a.ok / a.n * 100) : null;
          return '<a class="v2-skill" href="' + s.k + '.html"><span class="v2-task__ic v2-task__ic--' + hc(SKH[s.ic], s.c) + '">' + hic(SKH[s.ic], I4[s.ic] || A.ICO[s.ic]) + '</span><span><b>' + s.n + '</b><small>' + (pct == null ? 'Sin datos aún' : pct + ' % de aciertos') + '</small></span></a>'; }).join('') +
        '</div></div></details>' +
      '<details class="v2-expand" id="v2Elegir"><summary><span class="v2-task__ic v2-task__ic--brand">' + (I4.practicar || A.ICO.target) + '</span><span>Más formas de practicar<small>Mixto, un tema concreto, English Rush, clases y exámenes</small></span>' + chev + '</summary>' +
        '<div class="v2-expand__body">' +
          task('mixto.html', I4.mix || A.STK.combo, 'brand', 'Mixto', 'Un poco de todo en una sesión') +
          '<h3 class="v2-eyebrow">Buscar un tema</h3>' +
          '<div class="v2-topic"><label class="v2-sr" for="v2TopicQ">Buscar un tema</label><input id="v2TopicQ" class="v2-topic__q" type="search" autocomplete="off" placeholder="Ej.: pasado, much, present perfect"><div class="v2-topic__res" id="v2TopicRes" aria-live="polite"></div></div>' +
          '<h3 class="v2-eyebrow">Más formas de practicar</h3>' +
          MORE.map(function(m){ return task(m.h, m.ic, m.c, m.t, m.s); }).join('') +
        '</div></details>' +
      '</div></div>' +
      (withEngine ? '<h2 class="v2-engine-h" id="v2Engine">Tu sesión por habilidad</h2>' : '') +
      '</div>';
    var el = K.h(html); el.classList.add('k-scope');
    el.__v5 = { quick: quick, act: act, cur: cur };
    return el;
  }
  /* Panel «Repasar mis errores»: el repaso rápido (Método Leo), todos los errores y los de cada curso de la Academia */
  function errSheet(info){
    var CUR = {}; try{ CUR = ACADEMIA_CURSOS.courses; }catch(e){}
    var h = '<div class="v5-errsheet"><h3>Repasar mis errores</h3>' +
      (info.quick.length ? task('errores.html?modo=rapido', I4.mend || A.STK.mend, 'mend', 'Repaso rápido', (info.quick.length === 1 ? 'Tu error clave' : 'Tus ' + info.quick.length + ' errores clave') + ' · los que más te cuestan ahora') : '') +
      (info.act.length ? task('errores.html', I4.progreso || A.ICO.target, 'brand', 'Todos mis errores', info.act.length + (info.act.length === 1 ? ' error en refuerzo' : ' errores en refuerzo') + ' · por habilidad') : '') +
      (info.cur.length ? '<h4 class="v2-eyebrow">De tus cursos</h4>' + info.cur.map(function(f){ return task('academia.html#/curso/' + f.id + '/repaso/todo', hic('academia', I4.academia || A.STK.book), hc('academia', 'award'), esc(CUR[f.id].title), f.n + (f.n === 1 ? ' punto guardado' : ' puntos guardados') + ' en el curso'); }).join('') : '') +
      '</div>';
    SND.play('open'); track('practicar_errores_abierto');
    return K.sheet({ label: 'Repasar mis errores', html: K.px(h) });
  }
  /* Bloque C: mientras llegan los datos, un esqueleto con la forma de la pantalla (sin pantalla en blanco) */
  function skeleton(){ var s = d.createElement('div'); s.className = 'v2-skel-screen'; s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<div class="v2-skel v2-skel--h1"></div><div class="v2-skel v2-skel--hero"></div><div class="v2-skel v2-skel--row"></div><div class="v2-skel v2-skel--row"></div>'; return s; }
  function mount(){
    var main = d.querySelector('main'); if(!main) return;
    var sk = null; if(!screen){ sk = skeleton(); main.insertBefore(sk, main.firstChild); main.classList.add('v2-has-practice'); }
    V2D.mistakes().then(function(mis){
      if(sk) sk.remove();
      var wasOpen = !!(screen && screen.querySelector('#v2Elegir[open]')), q = screen && screen.querySelector('#v2TopicQ') ? screen.querySelector('#v2TopicQ').value : '';
      var fresh = render(mis);
      var reto = d.getElementById('dailyChallengeCard'), slot = fresh.querySelector('[data-real="reto"]');
      if(reto && slot) slot.appendChild(reto);
      if(screen) screen.replaceWith(fresh); else main.insertBefore(fresh, main.firstChild);
      screen = fresh;
      main.classList.add('v2-has-practice');
      main.classList.toggle('v2-no-engine', !withEngine);
      if(wasOpen){ fresh.querySelector('#v2Elegir').open = true; }
      wireTopics(fresh, q);
      if(!cursosPedidos){ cursosPedidos = true; cursosConErrores(); }
      var eb = fresh.querySelector('[data-v5-err]'); if(eb) eb.addEventListener('click', function(){ errSheet(fresh.__v5); });
      if(location.hash === '#errores' && eb && !mount.__abierto){ mount.__abierto = true; setTimeout(function(){ errSheet(fresh.__v5); }, 120); }
      if(location.hash === '#porHabilidad'){ var phd = fresh.querySelector('#porHabilidadV2'); if(phd) phd.open = true; }
      var dt = fresh.querySelector('#v2Elegir');
      dt.addEventListener('toggle', function(){ if(dt.open){ SND.play('open'); track('practicar_elegir_abierto'); } });
      fresh.querySelector('[data-v2-plan]').addEventListener('click', function(){ SND.play('check'); track('practicar_plan_empezar'); });
      if(location.hash === '#reto'){ var r = d.getElementById('reto'); if(r) r.scrollIntoView(); }
      if(location.hash === '#porHabilidad' && !/[?&]skill=/.test(location.search)){ var ph = d.getElementById('porHabilidadV2'); if(ph) ph.scrollIntoView(); }
      if(withEngine){ var e = d.getElementById('v2Engine'); if(e && /[?&]skill=/.test(location.search)) setTimeout(function(){ e.scrollIntoView({ block: 'start' }); }, 50); }
      d.title = 'Practicar - Inglés con Leo';
    });
  }
  /* Errores guardados en los cursos de la Academia (estado real de academia_progress: «missed»). Solo se listan los cursos
     que tienen alguno; cada fila abre el repaso de ese curso. Sin errores, no se muestra nada. Solo lectura. */
  function cursosConErrores(){
    var lb = null; try{ lb = LeoBackend; }catch(e){}
    if(!lb || !lb.getClient || !lb.getClient()) return;
    Promise.resolve(lb.getSession()).then(function(se){
      if(!se || !se.user) return null;
      return lb.getClient().from('academia_progress').select('course_id,state');
    }).then(function(r){
      if(!r || r.error || !Array.isArray(r.data)) return;
      var CUR = {}; try{ CUR = ACADEMIA_CURSOS.courses; }catch(e){}
      var orden = Object.keys(CUR), filas = r.data.map(function(x){ var m = x.state && x.state.missed; return { id: x.course_id, n: m && typeof m === 'object' ? Object.keys(m).length : 0 }; })
        .filter(function(x){ return x.n > 0 && CUR[x.id]; }).sort(function(a, b){ return orden.indexOf(a.id) - orden.indexOf(b.id); });
      if(!filas.length) return;
      CURSOS = filas; mount();
    }).catch(function(){});
  }
  function track(ev, p){ try{ if(typeof window.gtag === 'function') window.gtag('event', ev, p || {}); }catch(e){} }

  /* ---- Buscador de temas: catálogo real (TEMAS de temas.js) y destino real (contentForTema de app.js) ---- */
  var EN = { past: 'pasado', present: 'presente', future: 'futuro', perfect: 'perfecto', continuous: 'continuo', progressive: 'continuo',
    conditional: 'condicional', conditionals: 'condicional', comparative: 'comparativ', comparatives: 'comparativ', superlative: 'superlativ', superlatives: 'superlativ',
    passive: 'pasiva', modal: 'modal', modals: 'modal', preposition: 'preposici', prepositions: 'preposici', pronoun: 'pronombre', pronouns: 'pronombre',
    possessive: 'posesiv', possessives: 'posesiv', article: 'articulo', articles: 'articulo', numbers: 'numero', number: 'numero', question: 'pregunta', questions: 'pregunta',
    verb: 'verbo', verbs: 'verbo', irregular: 'irregular', countable: 'contable', uncountable: 'contable', reported: 'indirecto', speech: 'indirecto', relative: 'relativ',
    connectors: 'conector', linking: 'conector', vocabulary: 'vocabulario', words: 'palabra', greetings: 'saludo', family: 'familia', food: 'comida', work: 'trabajo', travel: 'viaje' };
  function norm(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9/'+ -]/g, ' '); }
  var IDX = null;
  function index(){
    if(IDX) return IDX;
    IDX = [];
    try{ TEMAS.forEach(function(t){
      var fam = ''; try{ fam = t.family && DIAG_FAMILY_BY_ID[t.family] ? DIAG_FAMILY_BY_ID[t.family].label : ''; }catch(e){}
      var hay = norm([t.label, fam, t.id.replace(/-/g, ' '), (t.topics || []).join(' '), (t.micros || []).map(function(m){ return m.label; }).join(' '), t.article || '', t.glossary || ''].join(' '));
      IDX.push({ t: t, hay: hay, label: norm(t.label) });
    }); }catch(e){}
    return IDX;
  }
  function search(q){
    var toks = norm(q).split(/\s+/).filter(function(x){ return x.length > 1; });
    if(!toks.length) return [];
    var out = [];
    index().forEach(function(r){
      var score = 0, ok = toks.every(function(tk){
        var alt = EN[tk];
        var hit = r.hay.indexOf(tk) >= 0 || (alt && r.hay.indexOf(alt) >= 0);
        if(hit && (r.label.indexOf(tk) >= 0 || (alt && r.label.indexOf(alt) >= 0))) score += 2; else if(hit) score += 1;
        return hit;
      });
      if(ok) out.push({ t: r.t, s: score + (r.label.indexOf(norm(q).trim()) === 0 ? 3 : 0) });
    });
    out.sort(function(a, b){ return b.s - a.s; });
    return out.slice(0, 6).map(function(x){ return x.t; });
  }
  var SKILL_N = { vocabulary: 'Vocabulario', listening: 'Listening' };
  function wireTopics(root, q0){
    var inp = root.querySelector('#v2TopicQ'), res = root.querySelector('#v2TopicRes'); if(!inp || !res) return;
    var tmr = 0;
    function paint(){
      var q = inp.value.trim();
      if(q.length < 2){ res.innerHTML = ''; return; }
      var list = search(q);
      if(!list.length){ res.innerHTML = '<p class="v2-topic__none">No encontramos ese tema. Prueba con otra palabra, en español o en inglés.</p>'; return; }
      res.innerHTML = list.map(function(t){
        var c = null; try{ c = contentForTema(t.id); }catch(e){}
        var href = c && c.practiceHref ? c.practiceHref : (t.skill ? (t.skill === 'vocabulary' ? 'vocabulario.html' : 'listening.html') : 'gramatica.html');
        var sub = (c && c.practiceKind === 'tema') ? 'Práctica de este tema' : (c && c.practiceKind === 'otro-nivel') ? 'Práctica de este tema (de otro nivel)' : (c && c.practiceLabel ? c.practiceLabel : 'Práctica');
        var cls = t.article ? '<a class="v2-topic__cls" href="' + esc(t.article) + '">Ver la clase</a>' : (t.glossary ? '<a class="v2-topic__cls" href="/glosario/' + esc(t.glossary) + '/">Ver explicación rápida</a>' : '');
        return '<div class="v2-topic__row"><a class="v2-task" href="' + esc(href) + '"><span><b>' + esc(t.label) + '</b><small>' + esc((t.skill ? SKILL_N[t.skill] + ' · ' : '') + sub) + '</small></span>' + chev + '</a>' + cls + '</div>';
      }).join('');
      if(q.length >= 3){ clearTimeout(tmr); tmr = setTimeout(function(){ track('practicar_buscar_tema', { resultados: list.length }); }, 1200); }
    }
    inp.addEventListener('input', paint);
    if(q0){ inp.value = q0; paint(); }
  }
  window.addEventListener('v2:shell', mount);
  /* Las sesiones de otro dispositivo llegan después: se vuelve a pintar con los datos completos */
  window.addEventListener('leo-progress-synced', function(){ if(screen) mount(); });
  if(d.querySelector('.v2-shell')) mount();
})();
