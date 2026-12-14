/* =========================================================
   Inglés con Leo · Experiencia y «Nivel de práctica»
   «Todo tu esfuerzo suma. Tu progreso nunca se pierde.»

   Este archivo SOLO muestra. La experiencia la calcula y guarda el servidor
   (supabase/migrations/20261215000000_experiencia_niveles.sql): el navegador
   nunca escribe XP, solo lee su resumen (xp_resumen) y, al crear una cuenta,
   pide una única transferencia de su práctica de invitado (xp_importar_invitado).

   Dónde aparece (una sola pieza por pantalla, más el número en el avatar):
     - Avatar (barra superior, navegación y Perfil): número de nivel.
     - Inicio: franja con el nivel y un objetivo alcanzable.
     - Perfil: nivel y XP bajo el nombre.
     - Progreso: bloque con el desglose.
     - Academia: franja delgada en Mi ruta y en la portada del curso (nunca dentro de una lección).
     - Resumen al terminar (práctica o lección): +XP, de dónde vino y celebración breve al subir.
     - Invitado (práctica gratis sin cuenta): su experiencia de hoy y «Crea tu cuenta gratis y conserva tu experiencia».
   Nunca aparece nada durante un ejercicio. Sin ventanas emergentes. Los mensajes no mencionan la membresía.
   ========================================================= */
(function(){
  'use strict';
  if(window.__iclXP) return; window.__iclXP = true;
  var d = document, W = window;

  /* ---------- Escala (idéntica a xp_umbral / xp_nivel del servidor) ---------- */
  function umbral(n){ return n <= 1 ? 0 : (n <= 30 ? 5 * n * (n - 1) : 4350 + 300 * (n - 30)); }
  function nivelDe(t){ var n = 1; t = +t || 0; if(t >= 4350) return 30 + Math.floor((t - 4350) / 300); while(umbral(n + 1) <= t) n++; return n; }
  var HITOS = [5, 10, 25, 50, 75, 100];
  function esHito(n){ return HITOS.indexOf(n) >= 0 || (n > 100 && n % 50 === 0); }
  var FREE_LIMIT = 6, GUEST_LIMIT = 3, TOPE_EJ = 20;
  // Fase 2 (experiencia de invitados y su transferencia): APAGADA hasta 48 h de funcionamiento estable de la fase 1.
  var INVITADOS = false;

  /* ---------- Utilidades ---------- */
  // Datos personales SIEMPRE en el espacio de la cuenta (mismo formato que LeoScope: clave@@u:<id>), también en páginas sin app.js
  function uid(){
    try{ for(var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i) || ''; if(!/^sb-.*-auth-token$/.test(k)) continue;
      var v = JSON.parse(localStorage.getItem(k)); var u = v && (v.user || (v.currentSession && v.currentSession.user)); return (u && u.id) || null; } }catch(e){}
    return null;
  }
  function clave(k){ if(typeof LeoScope !== 'undefined' && LeoScope.key) return LeoScope.key(k); var u = uid(); return k + '@@' + (u ? 'u:' + u : 'g'); }
  function lget(k){ try{ return localStorage.getItem(clave(k)); }catch(e){ return null; } }
  function lset(k, v){ try{ localStorage.setItem(clave(k), v); }catch(e){} }
  function gget(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function gset(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function fmt(n){ try{ return Number(n).toLocaleString('es'); }catch(e){ return String(n); } }
  function hoyStr(){ var t = new Date(Date.now() - 5 * 3600000); return t.toISOString().slice(0, 10); }   // día de Bogotá, como el servidor
  function diaIdx(){ return Math.floor((Date.now() - 5 * 3600000) / 86400000); }
  function track(ev, p){
    try{ if(typeof trackLeoEvent === 'function'){ trackLeoEvent(ev, p || {}); return; } }catch(e){}
    try{ if(typeof gtag === 'function') gtag('event', ev, p || {}); }catch(e){}
  }
  function sonido(n){ try{ if(W.K_SOUND && W.K_SOUND.enabled) W.K_SOUND.play(n); }catch(e){} }
  function reducido(){ try{ return W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } }
  function haySesion(){ try{ for(var i = 0; i < localStorage.length; i++){ if(/^sb-.*-auth-token$/.test(localStorage.key(i) || '')) return true; } }catch(e){} return false; }
  function esMiembro(){ try{ return W.__leoMemberVerified === true || !!localStorage.getItem('leo_member_hint'); }catch(e){ return false; } }
  function pagina(){ return (location.pathname.split('/').pop() || 'index.html').toLowerCase(); }

  /* ---------- Estilos (tokens del sistema 2.0; funcionan en claro y oscuro) ---------- */
  var CSS = [
    '.xpx{display:flex;flex-direction:column;gap:10px;padding:14px 16px;border-radius:var(--radius-lg,20px);background:var(--paper,#fff);border:1.5px solid var(--v2-line,#e8e1d4);box-shadow:var(--v2-card-shadow,none);text-decoration:none;color:var(--ink,#141a2e);font-family:var(--v2-font-body,Inter,system-ui,sans-serif);margin:0 0 14px;-webkit-tap-highlight-color:transparent}',
    '.xpx:hover{border-color:var(--v2-line-strong,#d8cfbf)}',
    '.xpx__row{display:flex;align-items:center;gap:12px}',
    '.xpx__lv{flex:none;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--v2-brand,#2f4fe8) calc(var(--p,0)*1%),var(--v2-brand-tint,#e4e8ff) 0);position:relative}',
    '.xpx__lv::before{content:"";position:absolute;inset:5px;border-radius:50%;background:var(--paper,#fff)}',
    '.xpx__lv b{position:relative;font:800 18px/1 var(--v2-font-display,"Baloo 2",sans-serif);color:var(--v2-brand-text,#2337c6)}',
    '.xpx__lv b.xp-3{font-size:15px}.xpx__lv b.xp-4{font-size:12.5px}',
    '.xpx__txt{flex:1;min-width:0}',
    '.xpx__eb{display:block;font:700 11px/1.2 var(--v2-font-body,Inter,sans-serif);letter-spacing:.08em;text-transform:uppercase;color:var(--ink-soft,#5b6170)}',
    '.xpx__t{display:block;font:700 16px/1.3 var(--v2-font-display,"Baloo 2",sans-serif);margin-top:2px;color:var(--ink,#141a2e)}',
    '.xpx__s{display:block;font:500 13.5px/1.4 var(--v2-font-body,Inter,sans-serif);color:var(--ink-soft,#5b6170);margin-top:2px}',
    '.xpx__n{flex:none;font:700 12.5px/1.2 var(--v2-font-body,Inter,sans-serif);color:var(--ink-soft,#5b6170);text-align:right}',
    '.xpx__n b{display:block;font:800 17px/1.1 var(--v2-font-display,"Baloo 2",sans-serif);color:var(--ink,#141a2e)}',
    '.xpx__bar{height:8px;border-radius:99px;background:var(--v2-brand-tint,#e4e8ff);overflow:hidden}',
    '.xpx__bar i{display:block;height:100%;border-radius:99px;background:var(--v2-brand,#2f4fe8);transition:width .9s cubic-bezier(.2,.8,.2,1)}',
    '.xpx--slim{padding:10px 14px;gap:8px}.xpx--slim .xpx__lv{width:38px;height:38px}.xpx--slim .xpx__lv b{font-size:15px}.xpx--slim .xpx__t{font-size:15px}',
    '.xpx__pie{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}',
    '.xpx__cif{font:600 12.5px/1.3 var(--v2-font-body,Inter,sans-serif);color:var(--ink-soft,#5b6170)}',
    '.xpx__btn,.xpgain__btn{display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:0 16px;border-radius:12px;background:var(--v2-brand,#2f4fe8);color:#fff!important;font:700 14px/1 var(--v2-font-body,Inter,sans-serif);text-decoration:none;box-shadow:0 3px 0 var(--v2-brand-lip,#1f35b8)}',
    '.xpx__btn:focus-visible,.xpgain__btn:focus-visible{outline:3px solid #FFB020;outline-offset:2px}',
    '.xpx__t{font-size:17px}',
    '.xpx--grande .xpx__lv{width:58px;height:58px}.xpx--grande .xpx__lv b{font-size:22px}.xpx--grande .xpx__t{font-size:20px}',
    '.xpbrk{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:2px}',
    '.xpbrk div{background:var(--paper-dim,#f3eee5);border-radius:12px;padding:10px 12px;font:600 12.5px/1.3 var(--v2-font-body,Inter,sans-serif);color:var(--ink-soft,#5b6170)}',
    '.xpbrk b{display:block;font:800 17px/1.2 var(--v2-font-display,"Baloo 2",sans-serif);color:var(--ink,#141a2e)}',
    '.xpgain{margin:0 0 16px;padding:16px;border-radius:18px;background:linear-gradient(135deg,#2f4fe8,#5b6cff);color:#fff;position:relative;overflow:hidden;text-align:left;font-family:var(--v2-font-body,Inter,sans-serif)}',
    '.xpgain__top{display:flex;align-items:center;justify-content:space-between;gap:10px;position:relative}',
    '.xpgain__plus{font:800 30px/1 var(--v2-font-display,"Baloo 2",sans-serif)}',
    '.xpgain__lv{font:800 15px/1.2 var(--v2-font-display,"Baloo 2",sans-serif);background:rgba(255,255,255,.2);padding:6px 12px;border-radius:99px;white-space:nowrap}',
    '.xpgain__chips{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0;position:relative}',
    '.xpgain__chips span{font:600 12.5px/1 var(--v2-font-body,Inter,sans-serif);background:rgba(255,255,255,.16);padding:6px 9px;border-radius:99px}',
    '.xpgain__bar{height:8px;border-radius:99px;background:rgba(255,255,255,.25);overflow:hidden;position:relative}',
    '.xpgain__bar i{display:block;height:100%;background:#7CF2B0;border-radius:99px;transition:width 1s cubic-bezier(.2,.8,.2,1)}',
    '.xpgain__msg{font:500 14px/1.45 var(--v2-font-body,Inter,sans-serif);margin:10px 0 0;position:relative;color:#fff}',
    '.xpgain__msg b{font-weight:800}',
    '.xpgain__pie{font:600 12.5px/1.3 var(--v2-font-body,Inter,sans-serif);color:#fff;margin-top:6px;position:relative}',
    '.xpgain__btn{margin-top:12px;background:#fff;color:#2337c6!important;box-shadow:0 3px 0 rgba(0,0,0,.18);position:relative}',
    '.xpgain__sube{display:flex;align-items:center;gap:14px;position:relative}',
    '.xpgain__medalla{flex:none;width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:#FFB020;color:#1b1300;font:800 28px/1 var(--v2-font-display,"Baloo 2",sans-serif);box-shadow:0 0 0 4px rgba(255,255,255,.35)}',
    '.xpgain__up{display:block;font:800 24px/1.1 var(--v2-font-display,"Baloo 2",sans-serif)}',
    '.xpgain__nv{display:block;font:700 14px/1.3 var(--v2-font-body,Inter,sans-serif);opacity:.95;margin-top:2px}',
    '.xpgain__plus--sm{display:inline-block;font-size:15px;margin-top:6px;background:rgba(255,255,255,.18);padding:4px 10px;border-radius:99px}',
    '.xpgain--up .xpgain__medalla{animation:xpMedalla .7s cubic-bezier(.2,1.4,.4,1) both, xpBrillo 1.6s ease-out .5s 1}',
    '@keyframes xpMedalla{0%{transform:scale(.4) rotate(-20deg);opacity:0}70%{transform:scale(1.12) rotate(4deg);opacity:1}100%{transform:scale(1) rotate(0)}}',
    '@keyframes xpBrillo{0%{box-shadow:0 0 0 4px rgba(255,255,255,.35)}50%{box-shadow:0 0 0 12px rgba(255,176,32,.25)}100%{box-shadow:0 0 0 4px rgba(255,255,255,.35)}}',
    '.xpgain__c{position:absolute;width:8px;height:8px;border-radius:2px;top:-12px;opacity:0;pointer-events:none}',
    '.xpgain--up .xpgain__c{animation:xpCaer 1.5s ease-out forwards}',
    '.xpgain--up .xpgain__lv{animation:xpLate .6s ease-out 2}',
    '.xpgain--hito{background:linear-gradient(135deg,#2337c6,#7a4dff)}',
    '@keyframes xpCaer{0%{opacity:0;transform:translateY(0) rotate(0)}10%{opacity:1}100%{opacity:0;transform:translateY(120px) rotate(320deg)}}',
    '@keyframes xpLate{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}',
    '@media (prefers-reduced-motion:reduce){.xpgain__c{display:none}.xpgain--up .xpgain__lv,.xpgain--up .xpgain__medalla{animation:none}.xpx__bar i,.xpgain__bar i{transition:none}}',
    '.xpav{position:relative;display:inline-grid}',
    '.xpav::after{content:attr(data-lv);position:absolute;right:-7px;bottom:-5px;min-width:19px;height:19px;padding:0 4px;border-radius:10px;background:#FFB020;color:#1b1300;font:800 11px/19px var(--v2-font-body,Inter,sans-serif);text-align:center;border:2px solid var(--paper,#fff);box-sizing:border-box;pointer-events:none}',
    '.xpav--ring>*:first-child{box-shadow:0 0 0 2px var(--paper,#fff),0 0 0 4px #FFB020}',
    '.xp-perfil-lv{margin:2px 0 0;font:600 14px/1.3 var(--v2-font-body,Inter,sans-serif);color:var(--ink-soft,#5b6170)}',
    '.xp-perfil-lv b{color:#b26a00}',
    'html[data-theme="dark"] .xp-perfil-lv b{color:#FFB020}'
  ].join('\n');
  function estilos(){ if(d.getElementById('xpCss')) return; var s = d.createElement('style'); s.id = 'xpCss'; s.textContent = CSS; (d.head || d.documentElement).appendChild(s); }

  /* ---------- Datos ---------- */
  var R = null;                  // resumen del servidor
  var antes = null;              // resumen al entrar a la página (para el «+XP» del resumen de sesión)
  var CACHE = 'icl_xp_v1';
  function cliente(){ try{ return (typeof LeoBackend !== 'undefined' && LeoBackend.isConfigured && LeoBackend.isConfigured()) ? LeoBackend.getClient() : null; }catch(e){ return null; } }
  function pedir(){
    var sb = cliente();
    if(!sb || !sb.rpc) return Promise.resolve(null);
    return Promise.resolve(sb.rpc('xp_resumen')).then(function(res){
      if(!res || res.error || !res.data || typeof res.data !== 'object') return null;
      lset(CACHE, JSON.stringify(res.data));
      return res.data;
    }).catch(function(){ return null; });
  }
  function cache(){ try{ var v = JSON.parse(lget(CACHE) || 'null'); return v && typeof v.total === 'number' ? v : null; }catch(e){ return null; } }

  /* ---------- Qué puede ganar todavía hoy (solo lo seguro) ---------- */
  function ejerciciosQueQuedan(){
    if(esMiembro()) return Infinity;
    var hechos = (R && R.hoy && R.hoy.ejercicios) || 0;      // contados por el servidor hoy
    try{ if(typeof getFreeAcctExerciseCount === 'function') hechos = Math.max(hechos, getFreeAcctExerciseCount() || 0); }catch(e){}
    return Math.max(0, FREE_LIMIT - hechos);
  }
  function leccionesDisponibles(){
    var hoyL = (R && R.hoy && R.hoy.lecciones) || 0, cupo = Math.max(0, 3 - hoyL);
    if(!cupo) return { n: 0 };
    if(esMiembro()){ var hechas = (R && R.desglose && R.desglose.leccion && R.desglose.leccion.n) || 0; return { n: hechas < 60 ? cupo : 0, curso: null }; }
    var cursos = [['to-be', 'leo_academia_piloto_v1', 'TO BE'], ['pasado-simple', 'leo_academia_v1_pasado-simple', 'Pasado simple']];
    for(var i = 0; i < cursos.length; i++){
      var st = null; try{ st = JSON.parse(lget(cursos[i][1]) || 'null'); }catch(e){}
      var les = (st && st.lessons) || {}, hechas2 = Object.keys(les).filter(function(k){ return les[k] && les[k].done; }).length;
      var total = 5; try{ total = +W.ACADEMIA_CURSOS.courses[cursos[i][0]].lessons || 5; }catch(e){}
      if(hechas2 < total) return { n: Math.min(cupo, total - hechas2), curso: cursos[i][2], id: cursos[i][0] };
    }
    return { n: 0 };
  }
  // XP seguro de hacer k ejercicios más hoy (practicar + volver + ejercicios + meta)
  function ganancia(k){
    if(!R || k <= 0) return 0;
    var h = R.hoy || {}, g = 0;
    if(!h.practico) g += 10;
    if(!h.practico && !h.volvio && R.ultimo_dia) g += 10;
    var cuenta = Math.min(k, Math.max(0, TOPE_EJ - (h.ejercicios || 0)));
    g += cuenta;
    if(!h.meta && (h.ejercicios || 0) + cuenta >= 6) g += 15;
    return g;
  }
  function plural(n, a, b){ return n === 1 ? a : b; }
  function elegir(lista, tipo){ return lista[(diaIdx() + tipo) % lista.length]; }

  /* Destinos de las acciones directas (siempre a una actividad real) */
  function urlPractica(){ return esMiembro() ? 'plan-estudio.html?empezar=1' : 'practica.html'; }
  function urlLeccion(lec){ return (lec && lec.id) ? 'academia.html?curso=' + encodeURIComponent(lec.id) + '&empezar=1' : 'academia.html'; }
  function titulo(r){ var f = Math.max(0, r.faltan); return f > 0 ? '¡Estás a ' + fmt(f) + ' XP del nivel ' + (r.nivel + 1) + '!' : '¡Nivel ' + (r.nivel + 1) + ' a la vista!'; }

  /* El objetivo alcanzable, calculado con su situación real: { tipo, t (título), s (una línea corta), accion } */
  function objetivo(){
    var r = R, faltan = Math.max(0, r.faltan), h = r.hoy || {};
    var quedan = Math.min(ejerciciosQueQuedan(), Math.max(0, TOPE_EJ - (h.ejercicios || 0)));
    var lec = leccionesDisponibles();
    var sinVenir = r.ultimo_dia && !h.practico && (Date.parse(r.hoy_fecha) - Date.parse(r.ultimo_dia)) / 86400000 > 2;
    var k = 0;
    if(quedan > 0){ for(var i = 1; i <= Math.min(quedan, 40); i++){ if(ganancia(i) >= faltan){ k = i; break; } } }
    var T = titulo(r);
    if(sinVenir) return { tipo: 'regreso', t: T, eb: 'Tu progreso sigue aquí', s: 'Volver hoy ya suma ' + (10 + (r.ultimo_dia ? 10 : 0)) + ' XP', accion: { t: 'Continuar', href: urlPractica() } };
    if(k) return { tipo: 'ejercicios', t: T, s: k === 1 ? '1 ejercicio más y lo logras hoy' : 'Con ' + k + ' ejercicios lo logras hoy', accion: { t: 'Practicar ahora', href: urlPractica() } };
    var maxEj = ganancia(quedan), conLec = maxEj + 10 * lec.n + (lec.n && !h.practico && !quedan ? 10 + (r.ultimo_dia ? 10 : 0) : 0);
    if(lec.n && conLec >= faltan){
      var m = Math.max(1, Math.ceil((faltan - maxEj) / 10));
      var que = lec.curso ? (m === 1 ? 'Una lección de ' + lec.curso : m + ' lecciones de ' + lec.curso) : (m === 1 ? 'Una lección nueva' : m + ' lecciones nuevas');
      return { tipo: 'leccion', t: T, s: que + (m === 1 ? ' te lo da hoy' : ' te lo dan hoy'), accion: { t: 'Hacer la lección', href: urlLeccion(lec) } };
    }
    if(conLec > 0) return { tipo: 'ritmo', t: T, s: 'Hoy puedes sumar hasta ' + fmt(conLec) + ' XP', accion: { t: 'Practicar', href: quedan ? urlPractica() : urlLeccion(lec) } };
    var manana = 20 + Math.min(esMiembro() ? TOPE_EJ : FREE_LIMIT, TOPE_EJ) + 15;
    return { tipo: 'manana', t: T, s: (h.xp ? 'Hoy ganaste ' + fmt(h.xp) + ' XP. ' : '') + (manana >= faltan ? 'Mañana puedes lograrlo' : elegir(['Mañana sigues sumando', 'Mañana sigues avanzando', 'Tu progreso te espera mañana'], 3)), accion: null };
  }

  /* ---------- Piezas ---------- */
  function pct(r){ var a = r.umbral_nivel, b = r.umbral_siguiente; return Math.max(2, Math.min(100, Math.round((r.total - a) / Math.max(1, b - a) * 100))); }
  function badgeNum(n){ var s = String(n); return '<b class="xp-' + Math.min(4, Math.max(2, s.length)) + '">' + esc(s) + '</b>'; }
  // Cifras del nivel actual: lo mismo que representa la barra (avance dentro del nivel)
  function cifras(r){ var a = r.umbral_nivel, b = r.umbral_siguiente; return fmt(Math.max(0, r.total - a)) + ' de ' + fmt(b - a) + ' XP del nivel ' + r.nivel; }
  function franja(opts){
    opts = opts || {};
    var r = R, o = objetivo(), p = pct(r);
    if(lget('icl_xp_visto_' + o.tipo) !== hoyStr()){ lset('icl_xp_visto_' + o.tipo, hoyStr()); track('xp_mensaje_visto', { tipo: o.tipo, nivel: r.nivel }); }
    var el = d.createElement('div');
    el.className = 'xpx' + (opts.slim ? ' xpx--slim' : ''); el.setAttribute('data-xp', 'franja');
    var acc = (!opts.sinAccion && o.accion) ? '<a class="xpx__btn" href="' + esc(o.accion.href) + '">' + esc(o.accion.t) + '</a>' : '';
    el.innerHTML = '<div class="xpx__row"><span class="xpx__lv" style="--p:' + p + '" aria-hidden="true">' + badgeNum(r.nivel) + '</span>' +
      '<span class="xpx__txt"><span class="xpx__eb">Nivel de práctica ' + r.nivel + (o.eb ? ' · ' + esc(o.eb) : '') + '</span>' +
      '<span class="xpx__t">' + esc(o.t) + '</span>' + (o.s ? '<span class="xpx__s">' + esc(o.s) + '</span>' : '') + '</span></div>' +
      '<div class="xpx__bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '" aria-label="' + esc(cifras(r)) + '"><i style="width:' + p + '%"></i></div>' +
      '<div class="xpx__pie"><span class="xpx__cif">' + esc(cifras(r)) + '</span>' + acc + '</div>';
    var b2 = el.querySelector('.xpx__btn');
    if(b2) b2.addEventListener('click', function(){ track('xp_mensaje_clic', { tipo: o.tipo, nivel: r.nivel }); });
    return el;
  }
  var NOMBRES = { practica: ['día practicando', 'días practicando'], regreso: ['regreso otro día', 'regresos otro día'], ejercicios: ['bloque de ejercicios', 'ejercicios respondidos'],
                  meta: ['bono de 6 ejercicios', 'bonos de 6 ejercicios'], leccion: ['lección nueva', 'lecciones nuevas'], error: ['error corregido', 'errores corregidos'],
                  tema: ['tema mejorado', 'temas mejorados'], examen: ['examen aprobado', 'exámenes aprobados'], invitado: ['día como invitado', 'días como invitado'] };
  function bloqueProgreso(){
    var r = R, p = pct(r), dg = r.desglose || {}, orden = ['practica', 'regreso', 'ejercicios', 'meta', 'leccion', 'error', 'examen', 'tema', 'invitado'];
    var celdas = orden.filter(function(k){ return dg[k] && dg[k].xp > 0; }).map(function(k){
      var n = dg[k].n, x = dg[k].xp, txt = k === 'ejercicios' ? 'Ejercicios respondidos' : n + ' ' + (n === 1 ? NOMBRES[k][0] : NOMBRES[k][1]);
      return '<div><b>' + fmt(x) + ' XP</b>' + esc(txt) + '</div>';
    }).join('');
    var o = objetivo(), el = d.createElement('div');
    el.className = 'xpx xpx--grande'; el.setAttribute('data-xp', 'progreso');
    el.innerHTML = '<div class="xpx__row"><span class="xpx__lv" style="--p:' + p + '" aria-hidden="true">' + badgeNum(r.nivel) + '</span>' +
      '<span class="xpx__txt"><span class="xpx__eb">Nivel de práctica ' + r.nivel + ' · ' + fmt(r.total) + ' XP en total</span><span class="xpx__t">' + esc(o.t) + '</span>' +
      (o.s ? '<span class="xpx__s">' + esc(o.s) + '</span>' : '') + '</span></div>' +
      '<div class="xpx__bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '" aria-label="' + esc(cifras(r)) + '"><i style="width:' + p + '%"></i></div>' +
      '<div class="xpx__pie"><span class="xpx__cif">' + esc(cifras(r)) + '</span>' + (o.accion ? '<a class="xpx__btn" href="' + esc(o.accion.href) + '">' + esc(o.accion.t) + '</a>' : '') + '</div>' +
      (celdas ? '<div class="xpbrk">' + celdas + '</div>' : '') +
      '<span class="xpx__s">Esta semana: +' + fmt(r.semana || 0) + ' XP. Tu progreso nunca se pierde. El nivel de práctica mide tu constancia, no tu nivel de inglés.</span>';
    return el;
  }

  /* ---------- Colocación (se repite si la página se vuelve a pintar) ---------- */
  function avatares(){
    if(!R) return;
    var sel = '.nav-avatar, .v2-nav-av, .v2-perfil__av';
    [].forEach.call(d.querySelectorAll(sel), function(av){
      var w = av.parentNode;
      if(w && w.classList && w.classList.contains('xpav')){ w.setAttribute('data-lv', R.nivel); return; }
      var s = d.createElement('span'); s.className = 'xpav xpav--ring'; s.setAttribute('data-lv', R.nivel); s.setAttribute('aria-label', 'Nivel de práctica ' + R.nivel);
      av.parentNode.insertBefore(s, av); s.appendChild(av);
    });
  }
  function enPerfil(){
    var head = d.querySelector('.v2-perfil__head'); if(!head || head.getAttribute('data-xp-ok')) return;
    head.setAttribute('data-xp-ok', '1');
    var h3 = head.querySelector('h3');
    if(h3){ var p = d.createElement('p'); p.className = 'xp-perfil-lv'; p.innerHTML = '<b>Nivel de práctica ' + R.nivel + '</b> · ' + fmt(R.total) + ' XP'; h3.parentNode.insertBefore(p, h3.nextSibling); }
    var f = franja({ slim: true, sinAccion: true }); f.style.margin = '12px 0 4px';
    head.parentNode.insertBefore(f, head.nextSibling);
  }
  function enInicio(){
    var scr = d.querySelector('.v2-home'); if(!scr || scr.querySelector('[data-xp="franja"]')) return;
    var side = scr.querySelector('.v2-home__side');
    if(side && W.innerWidth >= 900 && side.offsetParent){ side.insertBefore(franja(), side.firstChild); return; }
    var sub = scr.querySelector('.v2-sub');
    var hd = scr.querySelector('header.k-v5-hi') || (sub && (sub.closest('header') || sub));
    if(!hd) return;
    hd.parentNode.insertBefore(franja(), hd.nextSibling);
  }
  function enProgreso(){
    var res = d.querySelector('.v2-res') || d.querySelector('.v5-semana') || d.querySelector('.v2-res__next'); if(!res) return;   // Progreso v5: antes de «Constancia»
    var scr = res.parentNode; if(scr.querySelector('[data-xp="progreso"]')) return;
    scr.insertBefore(bloqueProgreso(), res);
  }
  function enAcademia(){
    var ruta = d.querySelector('.v2-route');   // «Tu ruta de inglés» (Academia v5): debajo del título
    if(ruta && !ruta.querySelector('[data-xp="franja"]')){
      var hr = ruta.querySelector(':scope > header');
      if(hr) hr.parentNode.insertBefore(franja({ slim: true }), hr.nextSibling);
    }
    var root = d.getElementById('acRoot'); if(!root) return;
    if(root.querySelector('[data-xp="franja"]')) return;
    if(root.querySelector('.ac-exit, .ac-card-end')) return;   // nunca dentro de una lección, repaso o evaluación
    var ancla = root.querySelector('.ac-crumbs') || root.querySelector('.v2-screen');
    if(ancla){ ancla.parentNode.insertBefore(franja({ slim: true }), ancla); return; }
    var cab = root.querySelector(':scope > .ac-head');   // «Mi aprendizaje»: debajo del título
    if(cab) cab.parentNode.insertBefore(franja({ slim: true }), cab.nextSibling);
  }

  /* ---------- Resumen al terminar: +XP y celebración ---------- */
  var celebrado = {};
  function confeti(n){
    var cols = ['#7CF2B0', '#FFD166', '#ff9fb2', '#a5b4ff', '#ffffff'], h = '';
    for(var i = 0; i < n; i++){ h += '<i class="xpgain__c" style="left:' + (4 + (i * 97 % 92)) + '%;background:' + cols[i % cols.length] + ';animation-delay:' + (i % 6) * 0.07 + 's"></i>'; }
    return h;
  }
  function tarjetaGanancia(nuevo, viejo){
    var dif = nuevo.total - viejo.total; if(dif <= 0) return null;
    var dg = nuevo.desglose || {}, dv = viejo.desglose || {}, chips = [];
    var ETQ = { practica: 'Practicaste hoy', regreso: 'Volviste otro día', ejercicios: 'Ejercicios', meta: 'Bono de 6 ejercicios', leccion: 'Lección nueva', error: 'Errores corregidos', tema: 'Tema mejorado', examen: 'Examen aprobado', invitado: 'Práctica de invitado' };
    Object.keys(ETQ).forEach(function(k){ var x = ((dg[k] && dg[k].xp) || 0) - ((dv[k] && dv[k].xp) || 0); if(x > 0) chips.push(ETQ[k] + ' +' + x); });
    var sube = nuevo.nivel > viejo.nivel, hito = sube && esHito(nuevo.nivel);
    R = nuevo;
    var o = objetivo(), p = pct(nuevo), anim = !reducido();
    var div = d.createElement('div');
    div.className = 'xpgain' + (sube ? ' xpgain--up' : '') + (hito ? ' xpgain--hito' : '');
    div.setAttribute('data-xp', 'ganancia'); div.setAttribute('role', 'status');
    var cabeza = sube
      ? '<div class="xpgain__sube"><span class="xpgain__medalla" aria-hidden="true">' + esc(nuevo.nivel) + '</span>' +
        '<span><span class="xpgain__up">¡Subiste de nivel!</span><span class="xpgain__nv">Nivel de práctica ' + nuevo.nivel + (hito ? ' · ¡un gran logro!' : '') + '</span>' +
        '<span class="xpgain__plus xpgain__plus--sm">+' + fmt(dif) + ' XP</span></span></div>'
      : '<div class="xpgain__top"><span class="xpgain__plus">+' + fmt(dif) + ' XP</span><span class="xpgain__lv">Nivel ' + nuevo.nivel + '</span></div>';
    div.innerHTML = (sube && anim ? confeti(hito ? 22 : 14) : '') + cabeza +
      (chips.length ? '<div class="xpgain__chips">' + chips.map(function(c){ return '<span>' + esc(c) + '</span>'; }).join('') + '</div>' : '') +
      '<div class="xpgain__bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '" aria-label="' + esc(cifras(nuevo)) + '"><i style="width:' + (sube ? 0 : pct(viejo)) + '%"></i></div>' +
      '<div class="xpgain__pie"><span>' + esc(cifras(nuevo)) + '</span></div>' +
      '<p class="xpgain__msg"><b>' + esc(o.t) + '</b>' + (o.s ? ' ' + esc(o.s) + '.' : '') + '</p>' +
      (o.accion && o.tipo !== 'regreso' ? '<a class="xpgain__btn" href="' + esc(o.accion.href) + '">' + esc(o.accion.t) + '</a>' : '');
    setTimeout(function(){ var b = div.querySelector('.xpgain__bar i'); if(b) b.style.width = p + '%'; }, sube ? 500 : 80);
    if(sube){
      setTimeout(function(){ sonido(hito ? 'achievement' : 'combo'); try{ if(W.K_SOUND) W.K_SOUND.haptic([18, 40, 18]); }catch(e){} }, 250);
      track('xp_nivel_subido', { nivel: nuevo.nivel, hito: hito ? 1 : 0 });
    } else setTimeout(function(){ sonido('xp'); }, 250);
    return div;
  }
  // El bloque de la caja que contiene al ancla (así la tarjeta va a todo el ancho, no dentro de una fila con el anillo de aciertos)
  function despuesDe(caja, el){ if(!el) return null; var f = el; while(f && f.parentNode !== caja) f = f.parentNode; return f; }
  function vigilarResumen(){
    var cand = d.querySelector('.ac-card-end .ac-h1-end + .ac-text, [data-daily-goal] h2, .session-summary .summary-score, .session-summary h2');
    if(!cand) return;
    var caja = cand.closest('.ac-card-end, [data-daily-goal], .session-summary');
    if(!caja || caja.getAttribute('data-xp-resumen')) return;
    if(!haySesion()){ caja.setAttribute('data-xp-resumen', '1'); if(INVITADOS) invitadoEnResumen(caja); return; }
    var viejo = antes || R || cache();
    if(!viejo){ setTimeout(vigilarResumen, 400); return; }              // todavía no llega el saldo inicial
    caja.setAttribute('data-xp-resumen', '1');
    var intentos = [1200, 2500, 5000, 9000], i = 0;
    (function intentar(){
      pedir().then(function(nuevo){
        if(nuevo && nuevo.total > viejo.total){
          if(celebrado[nuevo.total]) return; celebrado[nuevo.total] = 1;
          var t = tarjetaGanancia(nuevo, viejo); if(!t) return;
          var fila = despuesDe(caja, cand); caja.insertBefore(t, fila ? fila.nextSibling : caja.firstChild);
          antes = nuevo; R = nuevo; avatares();
        } else if(i < intentos.length){ setTimeout(intentar, intentos[i++]); }
      });
    })();
  }

  /* ---------- Fase 2: invitados ---------- */
  // Misma fecha local que usa el contador de ejercicios del invitado (leoLocalDailyCount:AAAA-MM-DD en app.js)
  function fechaLocal(i){ var t = new Date(Date.now() - i * 86400000); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); }
  function diasInvitado(){
    var out = [];
    for(var i = 6; i >= 0; i--){
      var k = fechaLocal(i);
      var n = parseInt(gget('leoLocalDailyCount:' + k), 10) || 0;
      if(n > 0) out.push({ dia: k, ejercicios: Math.min(n, GUEST_LIMIT) });
    }
    var hechos = (gget('icl_xp_invitado_hecho') || '').split(',');
    return out.filter(function(x){ return hechos.indexOf(x.dia) < 0; });
  }
  function xpInvitado(dias){ var t = 0; dias.forEach(function(x, i){ t += 10 + x.ejercicios + (i ? 10 : 0); }); return t; }
  function invitadoEnResumen(caja){
    var dias = diasInvitado(); if(!dias.length) return;
    var total = xpInvitado(dias), nv = nivelDe(total), ult = dias[dias.length - 1];
    var hechosHoy = (ult && ult.dia === fechaLocal(0)) ? ult.ejercicios : 0;
    // Con cuenta: el límite del día es 6 en total, así que le quedan 6 - lo ya hecho; cada uno suma 1 y al llegar a 6, el bono suma 15.
    var resta = Math.max(0, FREE_LIMIT - hechosHoy), k = 0, falt = umbral(nv + 1) - total;
    for(var i = 1; i <= resta; i++){ if(i + (hechosHoy + i >= 6 ? 15 : 0) >= falt){ k = i; break; } }
    var a0 = umbral(nv), b0 = umbral(nv + 1), p = Math.max(2, Math.round((total - a0) / Math.max(1, b0 - a0) * 100));
    // Si la pantalla ya tiene su invitación a crear la cuenta, la experiencia va justo antes y sin otro botón (no se duplica).
    var cta = caja.querySelector('a[href*="modo=registro"]');
    var div = d.createElement('div');
    div.className = 'xpx'; div.setAttribute('data-xp', 'invitado'); div.style.margin = '14px 0';
    div.innerHTML = '<div class="xpx__row"><span class="xpx__lv" style="--p:' + p + '" aria-hidden="true">' + badgeNum(nv) + '</span><span class="xpx__txt">' +
      '<span class="xpx__eb">Nivel de práctica ' + nv + ' · ganaste ' + fmt(total) + ' XP</span><span class="xpx__t">¡Estás a ' + fmt(falt) + ' XP del nivel ' + (nv + 1) + '!</span>' +
      '<span class="xpx__s">Crea tu cuenta gratis y conserva tu experiencia' + (k ? ': ' + (k === 1 ? '1 ejercicio más' : k + ' ejercicios más') + ' y lo logras hoy.' : '.') + '</span></span></div>' +
      '<div class="xpx__bar"><i style="width:' + p + '%"></i></div>' +
      '<div class="xpx__pie"><span class="xpx__cif">' + fmt(total - a0) + ' de ' + fmt(b0 - a0) + ' XP del nivel ' + nv + '</span>' +
      (cta ? '' : '<a class="xpx__btn" href="miembros.html?modo=registro&amp;volver=practica.html" data-xp-registro>Crear mi cuenta gratis</a>') + '</div>';
    var bt = div.querySelector('[data-xp-registro]'); if(bt) bt.addEventListener('click', function(){ track('xp_invitado_clic', { xp: total }); });
    if(cta){ var bloque = despuesDe(caja, cta); if(bloque){ caja.insertBefore(div, bloque); track('xp_invitado_visto', { xp: total }); return; } }
    var h = caja.querySelector('h2, .summary-score, h3');
    var fila = despuesDe(caja, h);
    if(fila) caja.insertBefore(div, fila.nextSibling); else caja.insertBefore(div, caja.firstChild);
    track('xp_invitado_visto', { xp: total });
  }
  function importarInvitado(){
    if(!INVITADOS) return Promise.resolve(false);
    var dias = diasInvitado(); if(!dias.length) return Promise.resolve(false);
    var sb = cliente(); if(!sb || !sb.rpc) return Promise.resolve(false);
    return Promise.resolve(sb.rpc('xp_importar_invitado', { p_dias: dias })).then(function(res){
      var r = res && res.data;
      if(r && (r.ok || r.motivo === 'ya_importado' || r.motivo === 'cuenta_antigua' || r.motivo === 'datos_invalidos')){
        var prev = (gget('icl_xp_invitado_hecho') || '').split(',').filter(Boolean);
        gset('icl_xp_invitado_hecho', prev.concat(dias.map(function(x){ return x.dia; })).slice(-30).join(','));   // no se vuelve a ofrecer en este navegador
        if(r.ok){ track('xp_invitado_importado', { xp: r.xp || 0 }); if(r.resumen){ R = r.resumen; lset(CACHE, JSON.stringify(R)); } return true; }
      }
      return false;
    }).catch(function(){ return false; });
  }

  /* ---------- Arranque ---------- */
  function pintar(){
    if(!R) return;
    avatares(); enInicio(); enProgreso(); enAcademia(); enPerfil();
  }
  var programado = false;
  function alCambiar(){
    if(programado) return; programado = true;
    setTimeout(function(){ programado = false; pintar(); vigilarResumen(); }, 120);
  }
  var conectado = false;
  function conSesion(){
    if(conectado) return; conectado = true;
    R = cache(); antes = R;
    if(R) pintar();
    var listo = function(){
      importarInvitado().then(function(){ return pedir(); }).then(function(r){
        if(!r) return;
        if(!antes) antes = r;
        R = r; pintar();
      });
    };
    // backend.js puede llegar después (Academia lo carga aparte): se espera sin bloquear nada
    var n = 0;
    (function esperar(){ if(cliente()) listo(); else if(n++ < 40) setTimeout(esperar, 250); })();
  }
  function iniciar(){
    estilos();
    var obs = new MutationObserver(function(){ if(!conectado && haySesion()) conSesion(); alCambiar(); });
    obs.observe(d.body, { childList: true, subtree: true });
    if(haySesion()){ conSesion(); return; }
    // Sin sesión al cargar: si el alumno inicia sesión en esta misma página (sin recargar), se activa en ese momento.
    W.addEventListener('storage', function(){ if(!conectado && haySesion()) conSesion(); });
    if(INVITADOS) alCambiar();       // invitado: solo su resumen de práctica (fase 2)
  }
  W.ICL_XP = { umbral: umbral, nivelDe: nivelDe, resumen: function(){ return R; }, refrescar: function(){ return pedir().then(function(r){ if(r){ R = r; pintar(); } return r; }); }, _objetivo: function(){ return R ? objetivo() : null; } };
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
