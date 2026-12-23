/* ============================================================
   ACADEMIA INGLES CON LEO: una pagina con varios cursos (TO BE y Pronombres personales).
   Cada curso tiene su propia instancia (makeApp): avance, conexion con la cuenta y acceso por curso.
   Los cursos nuevos solo se ven cuando route.courses[].soon es false en academia-data.js (o con la cuenta de prueba).

   - Una sola pagina con rutas por hash:
       #/                              Mi ruta
       #/logros                        Mis logros
       #/curso/<curso>                 Curso (to-be, pronombres, articulos)
       #/curso/to-be/leccion/3         Leccion (explicacion + actividades)
       #/curso/to-be/evaluacion        Evaluacion de PRACTICA (no certifica)
       #/curso/to-be/repaso/<tema>     Repaso de errores guardados
   - El avance vive en este navegador (leo_academia_piloto_v1).
   - Con window.ACADEMIA_CLOUD=true (apagado por defecto) Y una sesion iniciada, ademas se guarda en la cuenta
     (academia-nube.js): progreso entre dispositivos, errores al motor actual, evaluacion oficial e insignias.
     Sin eso funciona igual que el piloto y NO toca Supabase ni estadisticas reales.
   - Contenido en academia-data.js (plantilla para los demas cursos).
   ============================================================ */
(function(){
  'use strict';

  var CFG = ACADEMIA_CONFIG;
  var root = document.getElementById('acRoot');
  var SITE = (window.ACADEMIA_SITE || { practica: 'practica.html', plan: 'plan-estudio.html', progreso: 'progreso.html' });
  var tabs = document.getElementById('acTabs');

  /* Contador diario del navegador: el MISMO que usa la practica gratis (app.js, leoLocalDailyCount:<dia>).
     El servidor toma el mayor entre este y el de la cuenta, y nunca los suma. */
  function ymd(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  /* Con cuenta iniciada el conteo propio va en la clave de ESA cuenta (mismo formato que LeoScope: <clave>@@u:<id>), como en app.js;
     el global del navegador solo lo escribe el invitado y cuenta como lo hecho antes de iniciar sesión. */
  function acctKey(){
    try{
      for(var i = 0; i < localStorage.length; i++){
        var k = localStorage.key(i) || '';
        if(!/^sb-.*-auth-token$/.test(k)) continue;
        var v = null; try{ v = JSON.parse(localStorage.getItem(k)); }catch(e){ return 'leoAcctDailyCount:' + ymd() + '@@u:?'; }
        var u = v && (v.user || (v.currentSession && v.currentSession.user)), id = u && u.id;
        return 'leoAcctDailyCount:' + ymd() + '@@' + ((typeof id === 'string' && /^[\w.-]{1,100}$/.test(id)) ? 'u:' + id : 'u:?');
      }
    }catch(e){}
    return null;
  }
  function readN(k){ try{ return parseInt(localStorage.getItem(k), 10) || 0; }catch(e){ return 0; } }
  function localDailyCount(){ var a = acctKey(); return Math.max(readN('leoLocalDailyCount:' + ymd()), a ? readN(a) : 0); }
  function setLocalDailyCount(n){ try{ var k = acctKey() || ('leoLocalDailyCount:' + ymd()); if(n > readN(k)) localStorage.setItem(k, String(n)); }catch(e){} }
  /* Regreso tras iniciar sesión: el curso abierto en este momento, si lo hay. */
  function volverCurso(){ var m = /^#\/curso\/([a-z0-9-]{1,60})/.exec(location.hash || ''); return m ? 'academia.html?curso=' + m[1] : 'academia.html'; }
  function hashParts(){
    var h = (location.hash || '#/').replace(/^#/, ''), q = '', i = h.indexOf('?');
    if(i >= 0){ q = h.slice(i + 1); h = h.slice(0, i); }
    return { path: h, query: q };
  }
  /* ---------------- Utilidades ---------------- */
  function el(tag, attrs, kids){
    var n = document.createElement(tag);
    if(attrs) Object.keys(attrs).forEach(function(k){
      var v = attrs[k];
      if(v === null || v === undefined || v === false) return;
      if(k === 'class') n.className = v;
      else if(k === 'text') n.textContent = v;
      else if(k.indexOf('on') === 0 && typeof v === 'function') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function(c){
      if(c === null || c === undefined || c === false) return;
      n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  }
  function shuffle(a){
    a = a.slice();
    for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  /* Cualquier variante de apostrofo que pone un teclado (en espanol el apostrofo
     suele salir como acento suelto ´, en el celular como comilla curva ’) cuenta
     como el apostrofo recto '. Sin esto "I´m from Argentina" se marcaba mal. */
  function fixApos(s){
    return String(s || '').replace(/[\u2018\u2019\u201A\u201B\u2032\u2035\u00B4\u0060\u02B9\u02BB\u02BC\u02BD\u02C8\uFF07]/g, "'");
  }
  function norm(s){
    return fixApos(s).toLowerCase().replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '').trim();
  }
  function today(){
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function weekStart(){
    var d = new Date(); d.setHours(0, 0, 0, 0);
    var day = (d.getDay() + 6) % 7; // lunes = 0
    d.setDate(d.getDate() - day);
    return d.getTime();
  }
  /* Llegada desde un artículo (?desde=articulo-verbo-to-be): se guarda en la pestaña y viaja como parámetro "desde" en los eventos
     que ya existen (demo, lecciones, evaluación), para medir qué artículos traen alumnos sin crear eventos nuevos ni datos personales. */
  var DESDE = '';
  try{
    var dq = /[?&]desde=([a-z0-9-]{1,60})(?:&|$)/.exec(location.search);
    if(dq){ DESDE = dq[1]; sessionStorage.setItem('leo_ac_desde', DESDE); } else { DESDE = sessionStorage.getItem('leo_ac_desde') || ''; }
  }catch(e){}
  /* academia.html?curso=to-be (enlace de un artículo o regreso después de crear la cuenta): abre ese curso si no hay otra ruta en la dirección. */
  try{
    var cq = /[?&]curso=([a-z0-9-]{1,60})(?:&|$)/.exec(location.search);
    if(cq && (!location.hash || location.hash === '#' || location.hash === '#/')) history.replaceState(null, '', location.pathname + location.search + '#/curso/' + cq[1]);
    /* ?curso=X&empezar=1 (regreso tras crear la cuenta o entrar desde la portada, o los cursos gratis del límite diario):
       quien puede abrir el curso va directo a su lección: la primera o la que va. Nunca reinicia un curso con avance. */
    if(cq && /[?&]empezar=1(&|$)/.test(location.search) && window.__acEmpezar === undefined) window.__acEmpezar = cq[1];
  }catch(e){}
  function track(name, params){
    params = params || {};
    if(DESDE && !params.desde) params.desde = DESDE;
    try{ if(typeof window.gtag === 'function') window.gtag('event', 'academia_' + name, params); }catch(e){}
  }
  /* Eventos que no deben repetirse al volver a pintar la pantalla: uno por pestana y clave. */
  var SENT = {};
  function trackOnce(name, params, key){
    var k = 'leo_ac_ev_' + name + '_' + (key || '');
    try{ if(SENT[k] || sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); }catch(e){ if(SENT[k]) return; }
    SENT[k] = 1; track(name, params);
  }
  /* Clics hacia la membresia desde cualquier pantalla de la academia (un solo evento, sin tocar el flujo de compra ni los eventos de compra del sitio). */
  if(root) root.addEventListener('click', function(e){
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if(a && /miembros\.html\?pagar=1/.test(a.getAttribute('href') || '')) track('cta_membresia', { origen: (location.hash || '#/').split('/').slice(0, 4).join('/') });
  });


  /* Registro de los cursos de la pagina: cada curso tiene su propia instancia (progreso, conexion y acceso propios). */
  var SHELL = { apps: {}, primary: null, route: function(){} };

  /* ---------- Sincronizacion de la pagina: una sola cola para todos los cursos ----------
     Un solo temporizador sube lo pendiente curso por curso (uno a la vez) y se detiene en cuanto el servidor falla o la
     sesion deja de valer (AcademiaNube.red). Nunca se reintenta sin espera ni para siempre. */
  var SYNC = { timer: null, corriendo: false, otra: false };
  function syncProgramar(){
    if(typeof AcademiaNube === 'undefined' || !AcademiaNube.red) return;
    var e = AcademiaNube.red.estado();
    if(e.sesion === 'perdida' || e.detenido) return;     // se reanuda con un evento: sesion recuperada, red, volver a la pestana
    clearTimeout(SYNC.timer);
    SYNC.timer = setTimeout(syncPendientes, Math.max(1000, e.pausaHasta - Date.now()));
  }
  function syncPendientes(){
    if(typeof AcademiaNube === 'undefined' || !AcademiaNube.red) return Promise.resolve();
    if(SYNC.corriendo){ SYNC.otra = true; return Promise.resolve(); }
    SYNC.corriendo = true; clearTimeout(SYNC.timer);
    var ids = Object.keys(SHELL.apps), i = 0;
    function sig(){
      if(i >= ids.length) return Promise.resolve();
      if(AcademiaNube.red.bloqueo()){ syncProgramar(); return Promise.resolve(); }
      var app = SHELL.apps[ids[i++]];
      return Promise.resolve(app && app.sync ? app.sync() : null).then(sig, sig);
    }
    function fin(){ SYNC.corriendo = false; if(SYNC.otra){ SYNC.otra = false; syncProgramar(); } }
    return sig().then(fin, fin);
  }
  /* La sesion volvio? Solo se reanuda si es la MISMA cuenta de este espacio local; si es otra, la pagina se recarga en el
     espacio de la nueva cuenta (nada pendiente de una cuenta se envia nunca a otra). */
  function comprobarSesion(){
    if(typeof AcademiaNube === 'undefined' || !AcademiaNube.red || typeof LeoBackend === 'undefined') return;
    if(AC_SFX === '@@g') return;                          // visitante: no hay sesion que vigilar
    var perdida = AcademiaNube.red.estado().sesion === 'perdida';
    Promise.resolve().then(function(){ return LeoBackend.getSession(); }).then(function(s){
      if(!s || !s.user){ if(!perdida) AcademiaNube.red.sesionPerdida(); return; }   // se cerro: se avisa sin hacer peticiones
      if(!perdida && '@@u:' + s.user.id === AC_SFX) return;
      if('@@u:' + s.user.id !== AC_SFX){ acReloadOnce(); return; }
      AcademiaNube.red.sesionRecuperada();
      syncPendientes();
    }).catch(function(){});
  }
  /* Aviso unico y discreto: no bloquea la practica (el avance sigue guardandose en el dispositivo). */
  function avisoSesion(e){
    var box = document.getElementById('acSesionAviso');
    if(!e || e.sesion !== 'perdida'){ if(box) box.hidden = true; return; }
    if(!box){
      box = document.createElement('div'); box.id = 'acSesionAviso'; box.className = 'ac-sesion-aviso'; box.setAttribute('role', 'status');
      var p = document.createElement('p'); p.className = 'ac-sesion-aviso__t';
      p.appendChild(document.createTextNode('Tu sesión se cerró. Tu avance sigue guardado en este dispositivo. '));
      var a = document.createElement('a'); a.href = 'miembros.html?volver=' + encodeURIComponent(volverCurso()); a.textContent = 'Inicia sesión';
      p.appendChild(a); p.appendChild(document.createTextNode(' para sincronizarlo con tu cuenta.'));
      var x = document.createElement('button'); x.type = 'button'; x.className = 'ac-sesion-aviso__x'; x.setAttribute('aria-label', 'Cerrar aviso'); x.textContent = '×';
      x.addEventListener('click', function(){ box.hidden = true; box.dataset.cerrado = '1'; });
      box.appendChild(p); box.appendChild(x);
      (document.body || document.documentElement).appendChild(box);
    }
    if(box.dataset.cerrado !== '1') box.hidden = false;
  }
  try{
    if(typeof AcademiaNube !== 'undefined' && AcademiaNube.red){
      AcademiaNube.red.alCambiar(function(e){ avisoSesion(e); if(e.sesion === 'ok' && !e.detenido && e.pausaHasta) syncProgramar(); });
      window.addEventListener('storage', function(e){ if(!e || !e.key || AC_AUTH.test(e.key)) comprobarSesion(); });
      window.addEventListener('focus', comprobarSesion);
      document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'visible'){ comprobarSesion(); if(AcademiaNube.red.estado().detenido){ AcademiaNube.red.reintentarAhora(); syncPendientes(); } } });
      window.addEventListener('online', function(){ AcademiaNube.red.reintentarAhora(); comprobarSesion(); syncPendientes(); });
    }
  }catch(e){}

  /* Espacio local de la cuenta: el avance, el borrador del examen y la caché de membresía llevan el id de la cuenta que tenía
     la sesión al cargar (@@u:<id>; sin sesión @@g). Así el avance de una cuenta nunca se fusiona con la nube de otra.
     Las claves anteriores (sin sufijo) quedan intactas como respaldo; se recuperan con confirmación desde Mi progreso. */
  var AC_AUTH = /^sb-.*-auth-token$/;
  function acReadSfx(){
    try{
      for(var i = 0; i < localStorage.length; i++){
        var k = localStorage.key(i) || '';
        if(!AC_AUTH.test(k)) continue;
        var v = JSON.parse(localStorage.getItem(k));
        var u = v && (v.user || (v.currentSession && v.currentSession.user));
        var id = u && u.id;
        return (typeof id === 'string' && /^[\w.-]{1,100}$/.test(id)) ? '@@u:' + id : '@@u:?';
      }
    }catch(e){ return '@@u:?'; }
    return '@@g';
  }
  var AC_SFX = acReadSfx();
  function acReloadOnce(){
    try{
      var t = Number(sessionStorage.getItem('leo_scope_reload') || 0);
      if(Date.now() - t < 5000) return;
      sessionStorage.setItem('leo_scope_reload', String(Date.now()));
    }catch(e){}
    try{ document.documentElement.style.visibility = 'hidden'; }catch(e){}
    try{ location.reload(); }catch(e){}
  }
  try{
    window.addEventListener('storage', function(e){ if(!e || !e.key || AC_AUTH.test(e.key)){ if(AC_SFX !== '@@g' && acReadSfx() !== AC_SFX) acReloadOnce(); } });
    window.addEventListener('pageshow', function(e){ if(e && e.persisted && AC_SFX !== '@@g' && acReadSfx() !== AC_SFX) acReloadOnce(); });
  }catch(e){}
  /* Solo se acepta la sesión si es la cuenta dueña del espacio local de esta página; si cambió (inicio de sesión en esta misma página),
     se recarga para empezar limpio en vez de fusionar el avance de otra persona con esta nube. */
  function acSession(){
    return LeoBackend.getSession().then(function(s){
      if(s && s.user && '@@u:' + s.user.id !== AC_SFX){ acReloadOnce(); return null; }
      return s;
    });
  }

  function makeApp(courseId){
  var COURSE = ACADEMIA.courses[courseId];
  var CB = '#/curso/' + courseId;
  var PRIMARY = courseId === 'to-be';          // TO BE es el curso de siempre: conserva su clave de avance y las pantallas generales (Mi ruta, logros, practicar)
  var KEY = (PRIMARY ? 'leo_academia_piloto_v1' : 'leo_academia_v1_' + courseId) + AC_SFX;
  var NAME = COURSE.name || COURSE.title;


  /* ---------------- Nube (opcional) ---------------- */
  var NUBE = null;
  try{
    if(window.ACADEMIA_CLOUD === true && typeof AcademiaNube !== 'undefined' && typeof LeoBackend !== 'undefined' && LeoBackend.isConfigured()){
      NUBE = AcademiaNube.create({
        enabled: true, courseId: courseId, meta: (typeof ACADEMIA_MOTOR !== 'undefined' ? ACADEMIA_MOTOR.courses[courseId] : null),
        getClient: LeoBackend.getClient, getSession: acSession,
        storage: window.localStorage,
        localDailyCount: localDailyCount, setLocalDailyCount: setLocalDailyCount
      });
    }
  }catch(e){ NUBE = null; }
  var cloudTimer = null;
  function cloudSchedule(){
    if(!NUBE || !NUBE.ready) return;
    clearTimeout(cloudTimer);
    cloudTimer = setTimeout(cloudPush, 1200);
  }
  function cloudPush(){
    clearTimeout(cloudTimer);
    if(!NUBE || !NUBE.ready || mode !== 'member') return Promise.resolve({ ok: true });
    return NUBE.save(function(){ return memState; }, function(merged){ applyMerged(merged); }).then(function(r){
      // Sin sesion valida: no se reintenta (el aviso lo da la pagina y se reanuda al volver la sesion). Otro fallo: UN solo
      // reintento para toda la pagina, con espera creciente (antes, cada uno de los 11 cursos reintentaba cada 15 s).
      if(!r.ok && NUBE.dirty && r.reason !== 'sesion') syncProgramar();
      return r;
    });
  }
  function applyMerged(merged){
    memState = Object.assign(blankState(), memState || {}, merged);
    try{ localStorage.setItem(KEY, JSON.stringify(memState)); }catch(e){}
  }
  function cloudFlush(){ if(NUBE && NUBE.ready && mode === 'member' && NUBE.pending(loadState)) syncCurso(); }
  /* Sube lo pendiente de este curso, en orden: primero el avance (lo mas importante) y, solo si el servidor respondio
     bien, los errores y sesiones en cola. Asi un fallo cuesta una peticion, no varias a la vez. */
  function syncCurso(){
    if(!NUBE.pendingProgress(loadState)) return NUBE.flushAll();
    return cloudPush().then(function(r){ return r && r.ok ? NUBE.flushAll() : r; });
  }
  /* Estado de la conexion con la cuenta: pending (conectando) | ready | anon (sin sesion) | failed (sin red o error) | off */
  var bootState = NUBE ? 'pending' : 'off';
  /* Quien es el alumno para la academia: member (todo) | free (presentacion + una demostracion) | anon (sin cuenta)
     | unknown (sin conexion y sin dato reciente) | pending (conectando). Sin nube (piloto local) todo queda abierto.
     Esto es SOLO lo que se muestra: cada accion premium la vuelve a validar el servidor. */
  var mode = NUBE ? 'pending' : (PRIMARY ? 'member' : 'off');
  var ACC = null;
  var MEMBER_KEY = 'leo_academia_member_v1' + AC_SFX, MEMBER_TTL = 14 * 86400000;
  function cachedMember(){ try{ var m = JSON.parse(localStorage.getItem(MEMBER_KEY) || 'null'); return !!(m && m.m === 1 && Date.now() - m.at < MEMBER_TTL); }catch(e){ return false; } }
  function cacheMember(v){ try{ if(v) localStorage.setItem(MEMBER_KEY, JSON.stringify({ m: 1, at: Date.now() })); else localStorage.removeItem(MEMBER_KEY); }catch(e){} }
  var OPEN_FREE = false;   // curso abierto a cuentas registradas y esta cuenta no es miembro (hoy: TO BE)
  /* Tipo de acceso para segmentar los eventos existentes (sin datos personales): miembro, curso abierto gratis o cuenta gratis. */
  function acceso(){ return OPEN_FREE ? 'gratis_abierto' : (mode === 'member' ? 'miembro' : 'gratis'); }
  function refreshAccess(){
    return NUBE.access().then(function(a){
      /* TO BE completo para cuentas registradas (servidor: academia_access.open). La cuenta gratis usa el curso abierto como
         un miembro, pero sigue sin serlo: la caché de membresía guarda solo a.member y los demás cursos siguen cerrados. */
      if(a && a.ok){ ACC = a; OPEN_FREE = !a.member && !!a.open; mode = (a.member || OPEN_FREE) ? 'member' : 'free'; cacheMember(a.member); }
      else if(a && a.error === 'course'){ mode = 'off'; }
      else if(mode === 'pending' || mode === 'unknown') mode = cachedMember() ? 'member' : 'unknown';
      return a;
    });
  }
  var bootWaiters = [], bootTimer = null, bootTries = 0;
  /* La librería de Supabase llegó tarde (segundo CDN): se reintenta la conexión al momento, sin esperar el siguiente intento. */
  try{ window.addEventListener('leo-nube-lista', function(){ if(NUBE && bootState !== 'ready'){ bootTries = 0; clearTimeout(bootTimer); bootState = 'pending'; bootCloud(); } }); }catch(e){}
  function bootCloud(){
    if(!NUBE || bootState === 'ready') return;
    clearTimeout(bootTimer);
    NUBE.boot(loadState()).then(function(r){
      if(r && r.ok){
        bootState = 'ready';
        refreshAccess().then(function(){ afterReady(r); });
        return;
      }
      // Pagina de una cuenta (su espacio local) sin sesion valida: la sesion se cerro o vencio. No es un visitante: el avance
      // sigue en el espacio de esa cuenta y se sincroniza cuando ella vuelva a iniciar sesion.
      if(r && r.reason === 'anon' && AC_SFX !== '@@g' && typeof AcademiaNube !== 'undefined' && AcademiaNube.red){ r = { ok: false, reason: 'sesion' }; AcademiaNube.red.sesionPerdida(); }
      /* Fase 4: «cliente» = la librería de Supabase no cargó todavía. Antes caía en 'off' y la academia decía «no está
         disponible» a visitantes, cuentas gratis y miembros. Ahora es un fallo de conexión: se reintenta y, mientras tanto,
         un visitante sin cuenta en este navegador ve la presentación normal (crear cuenta gratis), y una cuenta, su estado
         guardado o «No pudimos conectar con tu cuenta» con Reintentar. «No disponible» queda solo para un curso apagado. */
      if(r && r.reason === 'cliente') r = AC_SFX === '@@g' ? { ok: false, reason: 'anon', cliente: true } : { ok: false, reason: 'failed' };
      bootState = (r && r.reason === 'anon') ? 'anon' : ((r && r.reason === 'off') ? 'off' : ((r && r.reason === 'sesion') ? 'sesion' : 'failed'));
      if(r && r.cliente && bootTries < 6){ bootTries++; clearTimeout(bootTimer); bootTimer = setTimeout(function(){ bootState = 'pending'; bootCloud(); }, Math.min(60000, 3000 * bootTries)); }
      if(bootState === 'anon'){ mode = 'anon'; cacheMember(false); }
      else if(bootState === 'sesion') mode = cachedMember() ? 'member' : 'unknown';   // se reconecta solo cuando vuelva la sesion
      else if(bootState === 'failed') mode = cachedMember() ? 'member' : 'unknown';
      else mode = 'off';
      var w2 = bootWaiters; bootWaiters = []; w2.forEach(function(f){ f(); });
      if(bootState === 'failed' && bootTries < 6){ bootTries++; bootTimer = setTimeout(bootCloud, Math.min(60000, 4000 * bootTries * bootTries)); }
    });
  }
  function afterReady(r){
      {
        if(mode === 'member') NUBE.flushAll();                                  // errores y sesiones que quedaron pendientes (sin red, navegador cerrado)
        applyMerged(AcademiaNube.mergeStates(r.state, loadState()));   // por si el alumno ya avanzo mientras conectabamos
        if(r.changed || NUBE.dirty) cloudSchedule();
        var first = hashParts().path.split('/').filter(Boolean);
        // Solo se redibuja si NO esta en medio de una leccion, repaso o practica.
        var busy = first[0] === 'curso' && (first[2] === 'leccion' || first[2] === 'repaso' || first[2] === 'practica');
        var w = bootWaiters; bootWaiters = [];
        if(w.length) w.forEach(function(f){ f(); }); else if(!busy || mode !== 'member') route();
      }
  }
  window.addEventListener('online', function(){ if(NUBE && bootState === 'failed'){ bootTries = 0; bootCloud(); } });   // lo pendiente lo sube syncPendientes (uno a la vez)
  document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'hidden') cloudFlush(); });
  window.addEventListener('pagehide', cloudFlush);

  /* ---------------- Almacenamiento (con respaldo en memoria) ---------------- */
  var memState = null;
  function blankState(){
    return { v: 1, lessons: {}, resume: {}, last: null, missed: {}, cleared: {}, exam: { attempts: [], best: null, lastIds: [] },
             goal: null, goalAt: 0, days: [], completions: [], snooze: null, returnTo: null };
  }
  function loadState(){
    if(memState) return memState;
    var s = null;
    try{ s = JSON.parse(localStorage.getItem(KEY) || 'null'); }catch(e){ s = null; }
    if(!s || s.v !== 1) s = blankState();
    if(!s.resume || typeof s.resume !== 'object' || s.resume.lessonId) s.resume = {};
    if(!s.exam.lastIds) s.exam.lastIds = [];
    if(!s.cleared || typeof s.cleared !== 'object') s.cleared = {};
    if(typeof s.goalAt !== 'number') s.goalAt = 0;
    memState = s;
    return s;
  }
  function saveState(){
    try{ localStorage.setItem(KEY, JSON.stringify(memState)); }catch(e){}
    cloudSchedule();
  }
  function resetState(){
    memState = blankState();
    try{ localStorage.removeItem(KEY); }catch(e){}
  }

  /* ---------------- "Volver a donde estabas" ---------------- */
  /* #/curso/to-be/leccion/3?volver=<destino>: al terminar un refuerzo, un boton lleva EXACTO a donde estaba el alumno.
     El destino puede ser otra ruta de la academia (la leccion a medias sigue guardada) o una pagina del sitio. */
  function safeBack(){
    var m = /(?:^|&)volver=([^&]*)/.exec(hashParts().query);
    if(!m) return null;
    var v = ''; try{ v = decodeURIComponent(m[1]); }catch(e){ return null; }
    if(/^#\/[a-z0-9\/\-]*$/i.test(v)) return v;
    if(/^[a-z0-9-]+\.html(\?[a-z0-9=&%._-]*)?$/i.test(v)) return v;
    return null;
  }
  function backLabel(v){
    var m = /leccion\/(\d+)/.exec(v || '');
    if(m) return 'Volver a la lección ' + m[1];
    if(v === '#/' || v === CB) return 'Volver a Mi ruta';
    if(/progreso\.html/.test(v)) return 'Volver a tu progreso';
    if(/plan-estudio\.html/.test(v)) return 'Volver a tu plan';
    return 'Volver a lo que estabas haciendo';
  }
  function backButton(v){ return v ? link(v, backLabel(v), 'ac-btn ac-btn-primary ac-btn-wide ac-btn-back') : null; }


  var itemIndex = {};
  function buildIndex(){
    itemIndex = {};
    COURSE.lessons.forEach(function(l){ (l.activities || []).forEach(function(a){ itemIndex[a.id] = a; }); });
    (COURSE.exam.bank || []).forEach(function(a){ itemIndex[a.id] = a; });
  }
  buildIndex();

  /* ---------------- Contenido protegido ----------------
     Un curso con protected:true trae en academia-data.js solo su esqueleto publico (titulos, temas, resumenes, ids).
     Lecciones, ejercicios, practica y audio llegan del servidor, y solo a miembros vigentes (academia_get_content + bucket privado).
     TO BE y Pronombres no son protected: siguen el camino de siempre, sin ninguna llamada extra. */
  var PROT = COURSE.protected === true, hydrated = !PROT, hydrating = false, hydrateFail = null;
  var PAUD = {}, signedAt = 0, signing = false;
  var SIGN_SECS = 900, RENEW_MS = 8 * 60 * 1000, signP = null;   // URLs de audio de 15 min; se renuevan solas cuando pasan 8
  function signAudio(){
    if(!PROT || !NUBE) return Promise.resolve(false);
    if(signP) return signP;
    var names = Object.keys(PAUD).map(function(k){ return PAUD[k]; });
    if(!names.length) return Promise.resolve(false);
    signP = NUBE.signAudio(names, SIGN_SECS).then(function(map){
      if(!map) return false;
      Object.keys(PAUD).forEach(function(t){ if(map[PAUD[t]]) SIGNED[t] = map[PAUD[t]]; else delete SIGNED[t]; });   // sin permiso (membresia vencida) = sin URL
      signedAt = Date.now(); return true;
    }).then(function(ok){ signP = null; return ok; }, function(){ signP = null; return false; });
    return signP;
  }
  function staleAudio(){ return signedAt && Date.now() - signedAt > RENEW_MS; }
  var SIGNED = {};
  /* Mantiene frescos los enlaces mientras el alumno esta en este curso y la pagina esta a la vista. */
  var renewTimer = null;
  function startRenew(){
    if(renewTimer || !PROT) return;
    renewTimer = setInterval(function(){
      if(document.hidden || location.hash.indexOf('curso/' + courseId) === -1) return;
      if(staleAudio()) signAudio();
    }, 4 * 60 * 1000);
    document.addEventListener('visibilitychange', function(){ if(!document.hidden && hydrated && staleAudio()) signAudio(); });
  }
  function applyContent(c){
    var byId = {}; (c.lessons || []).forEach(function(l){ byId[l.id] = l; });
    COURSE.lessons.forEach(function(l){ var x = byId[l.id]; if(!x) throw new Error('contenido incompleto'); l.screens = x.screens; l.activities = x.activities; l.canSay = x.canSay; });
    COURSE.exam.bank = c.practice || [];
    PAUD = c.audio || {};
    buildIndex();
  }
  /* Pide el contenido al servidor y vuelve a dibujar. Devuelve true si ya dibujo algo. */
  function hydrateThen(){
    if(hydrating) return true;
    hydrating = true; hydrateFail = null;
    msgCard('Cargando tu curso', 'Un momento...');
    NUBE.content().then(function(r){
      if(!r || !r.ok || !r.content) throw new Error(r && r.error || 'net');
      applyContent(r.content); hydrated = true; hydrating = false;
      startRenew(); return signAudio();
    }).then(function(){
      if(hydrated) route();
    }).catch(function(e){
      hydrating = false; hydrateFail = String(e && e.message || 'net');
      var members = hydrateFail === 'members';
      msgCard(members ? 'Este curso es solo para miembros' : 'No pudimos cargar el curso',
        members ? 'Tu membresía no está vigente. Puedes renovarla para seguir.' : 'Revisa tu conexión e inténtalo otra vez.',
        [el('div', { class: 'ac-nav ac-nav-col' }, [
          members ? link(PAY_URL, 'Desbloquear mi academia', 'ac-btn ac-btn-primary ac-btn-wide')
                  : el('button', { type: 'button', class: 'ac-btn ac-btn-primary', text: 'Reintentar', onclick: function(){ route(); } }),
          link('#/', 'Volver a la academia', 'ac-btn ac-btn-quiet ac-btn-wide')
        ])]);
    });
    return true;
  }

  function lessonById(id){ for(var i = 0; i < COURSE.lessons.length; i++) if(COURSE.lessons[i].id === id) return COURSE.lessons[i]; return null; }
  function lessonByN(n){ return COURSE.lessons[n - 1] || null; }
  function lessonOfTopic(t){ for(var i = 0; i < COURSE.lessons.length; i++) if(COURSE.lessons[i].topic === t) return COURSE.lessons[i]; return null; }
  /* Solo cuenta como "a medias" una leccion en la que el alumno ya avanzo (paso 2 o posterior, ya paso por otro paso,
     o ya esta en la practica). Abrir el primer paso y salir no guarda nada y no cambia "para empezar".
     Los guardados viejos de solo el paso 1 se ignoran: no tienen avance que perder. */
  function hasProgress(r){ return !!r && (r.stage === 'practice' || (r.idx | 0) > 0 || r.seen === true); }
  function pendingResume(){
    var s = loadState(), id = s.last;
    if(id && hasProgress(s.resume[id]) && lessonById(id) && !(s.lessons[id] && s.lessons[id].done)) return lessonById(id);
    var keys = Object.keys(s.resume);
    for(var i = 0; i < keys.length; i++){ var l = lessonById(keys[i]); if(l && hasProgress(s.resume[l.id]) && !(s.lessons[l.id] && s.lessons[l.id].done)) return l; }
    return null;
  }
  function doneCount(){ var s = loadState(), n = 0; COURSE.lessons.forEach(function(l){ if(s.lessons[l.id] && s.lessons[l.id].done) n++; }); return n; }
  function nextLesson(){
    var s = loadState();
    for(var i = 0; i < COURSE.lessons.length; i++){ var l = COURSE.lessons[i]; if(!(s.lessons[l.id] && s.lessons[l.id].done)) return l; }
    return null;
  }
  function missedByTopic(){
    var s = loadState(), out = {};
    Object.keys(s.missed).forEach(function(id){ var it = itemIndex[id]; if(it) (out[it.topic] = out[it.topic] || []).push(id); });
    return out;
  }
  function markDay(){
    var s = loadState(), t = today();
    if(s.days.indexOf(t) === -1) s.days.push(t);
    if(s.days.length > 60) s.days = s.days.slice(-60);
  }
  function streak(){
    var s = loadState(), n = 0, d = new Date(), set = {};
    s.days.forEach(function(x){ set[x] = 1; });
    function key(dt){ return dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2) + '-' + ('0' + dt.getDate()).slice(-2); }
    if(!set[key(d)]) d.setDate(d.getDate() - 1);
    while(set[key(d)]){ n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function weekCount(){
    var s = loadState(), ws = weekStart(), n = 0;
    s.completions.forEach(function(c){ if(c.at >= ws) n++; });
    return n;
  }

  /* ---------------- Audio ----------------
     Las grabaciones de Leo (screen.audio) se rotulan "Escuchar a Leo". Las frases en ingles usan voz sintetica
     (Kokoro) y se rotulan "Escuchar" o "Escuchar los ejemplos". Nunca hay autoplay. Si falta el mp3, el boton se oculta. */
  var snd = null, sndBtn = null, sndQueue = [], sndTimer = null, sndCur = null, sndRetried = false;
  function audioKey(map, text){
    if(!map) return null;
    if(Object.prototype.hasOwnProperty.call(map, text)) return text;
    var t = String(text).trim().toLowerCase(), ks = Object.keys(map);
    for(var i = 0; i < ks.length; i++){ if(ks[i].trim().toLowerCase() === t) return ks[i]; }
    return null;
  }
  function audioFor(text){
    if(PROT){ var k = audioKey(SIGNED, text); return k ? SIGNED[k] : null; }
    if(typeof ACADEMIA_AUDIO === 'undefined') return null;
    var k2 = audioKey(ACADEMIA_AUDIO, text); return k2 ? ACADEMIA_AUDIO[k2].f : null;
  }
  function resetBtn(b){
    if(!b) return;
    b.classList.remove('is-on'); b.setAttribute('aria-pressed', 'false');
    var l = b.querySelector('.ac-audio-label'); if(l) l.textContent = b.getAttribute('data-label');
    if(b.hasAttribute('data-icon')) b.firstChild.textContent = b.getAttribute('data-icon');
  }
  function stopAudio(){
    clearTimeout(sndTimer); sndQueue = [];
    if(snd){ try{ snd.pause(); }catch(e){} }
    resetBtn(sndBtn); sndBtn = null;
  }
  function playNext(){
    if(!sndQueue.length){ var b = sndBtn; sndBtn = null; resetBtn(b); return; }
    var q = sndQueue.shift(); sndCur = q;
    var u = typeof q === 'function' ? q() : q;
    if(!u){ stopAudio(); return; }
    snd.src = u;
    var p = snd.play(); if(p && p.catch) p.catch(function(e){ if(PROT && e && e.name === 'NotSupportedError') return;   /* enlace vencido: lo resuelve snd.onerror (renueva y reintenta) */ stopAudio(); });
  }
  function playList(btn, srcs){
    if(sndBtn === btn){ stopAudio(); return; }
    stopAudio();
    if(!snd){
      snd = new Audio(); snd.preload = 'auto';
      snd.addEventListener('ended', function(){ if(sndQueue.length){ sndTimer = setTimeout(playNext, 380); } else playNext(); });
    }
    sndRetried = false;
    snd.onerror = function(){
      // Curso protegido: si el enlace temporal vencio, se pide uno nuevo y se reintenta UNA vez antes de rendirse.
      if(PROT && typeof sndCur === 'function' && !sndRetried && sndBtn === btn){
        sndRetried = true; var cur = sndCur;
        signAudio().then(function(){ if(sndBtn === btn){ sndQueue.unshift(cur); playNext(); } });
        return;
      }
      var b = btn; stopAudio(); if(b) b.hidden = true;
    };
    sndQueue = srcs.slice(); sndBtn = btn;
    btn.classList.add('is-on'); btn.setAttribute('aria-pressed', 'true');
    var l = btn.querySelector('.ac-audio-label'); if(l) l.textContent = 'Detener';
    if(btn.hasAttribute('data-icon')) btn.firstChild.textContent = '■';
    playNext();
  }
  function srcRef(text, src){ return PROT ? function(){ return audioFor(text); } : src; }
  function leoButton(src){
    var b = el('button', { type: 'button', class: 'ac-leo', 'aria-pressed': 'false', 'data-label': 'Escuchar a Leo' }, [
      el('span', { class: 'ac-leo-ico', 'aria-hidden': 'true', text: '▶' }),
      el('span', { class: 'ac-audio-label', text: 'Escuchar a Leo' })
    ]);
    /* Fase 8: en un curso protegido la grabación del Profe Leo es privada como el resto del audio: sc.audio = 'leo:<curso>:<n>'
       y el contenido del servidor trae su archivo (content.audio), que se firma igual que las frases. */
    b.addEventListener('click', function(){ playList(b, [PROT ? function(){ return audioFor(src); } : src]); });
    return b;
  }
  /* Fase 5 (TO BE visual): la grabación real del Profe Leo se presenta como SU tarjeta (foto, nombre y botón grande),
     no como un botón más. Mismo audio y mismo reproductor; solo cambia la presentación. */
  function profeCard(src){
    var b = leoButton(src); b.classList.add('ac-leo-big');
    var l = b.querySelector('.ac-audio-label'); if(l){ l.textContent = 'Escuchar al Profe Leo'; b.setAttribute('data-label', 'Escuchar al Profe Leo'); }
    return el('div', { class: 'ac-profe' }, [
      el('div', { class: 'ac-profe-h' }, [el('img', { src: 'v2/leo/leo-profe.webp', alt: '', width: '44', height: '44', decoding: 'async', class: 'ac-profe-img' }),
        el('span', null, [el('span', { class: 'ac-profe-n', text: 'Profe Leo' }), el('span', { class: 'ac-profe-s', text: 'Te lo explica con su voz' })])]),
      b
    ]);
  }
  /* TO BE: am / is / are con un color fijo en todo el curso (código de aprendizaje, no decoración). */
  var TOBE = courseId === 'to-be';
  function verbClass(w){ w = String(w || '').toLowerCase().replace(/^'/, ''); return (w === 'am' || w === 'm') ? 'k-am' : (w === 'is' || w === 's') ? 'k-is' : (w === 'are' || w === 're') ? 'k-are' : ''; }
  function tobeText(text){
    if(!TOBE) return document.createTextNode(text);
    var frag = document.createDocumentFragment(), re = /\b(am|is|are)\b|('m|'s|'re)\b/gi, last = 0, m;
    while((m = re.exec(text))){ frag.appendChild(document.createTextNode(text.slice(last, m.index))); frag.appendChild(el('span', { class: 'ac-v ' + verbClass(m[1] || m[2]), text: m[0] })); last = m.index + m[0].length; }
    frag.appendChild(document.createTextNode(text.slice(last)));
    return frag;
  }
  function listenButton(texts, label){
    var srcs = texts.map(audioFor);
    if(!srcs.length || srcs.some(function(s){ return !s; })) return null;
    if(PROT) srcs = texts.map(function(t){ return function(){ return audioFor(t); }; });
    var b = el('button', { type: 'button', class: 'ac-leo ac-listen', 'aria-pressed': 'false', 'data-label': label || 'Escuchar los ejemplos' }, [
      el('span', { class: 'ac-leo-ico', 'aria-hidden': 'true', text: '▶' }),
      el('span', { class: 'ac-audio-label', text: label || 'Escuchar los ejemplos' })
    ]);
    b.addEventListener('click', function(){ playList(b, srcs); });
    return b;
  }
  function itemPlay(text, cls, label){
    var src = audioFor(text); if(!src) return null;
    var b = el('button', { type: 'button', class: cls || 'ac-item-play', 'aria-label': label || ('Escuchar: ' + text), 'aria-pressed': 'false', 'data-label': '', 'data-icon': '▶' }, [
      el('span', { 'aria-hidden': 'true', text: '▶' })
    ]);
    b.addEventListener('click', function(){ playList(b, [srcRef(text, src)]); });
    return b;
  }
  function phraseButton(text){
    var src = audioFor(text); if(!src) return null;
    var b = el('button', { type: 'button', class: 'ac-phrase-btn', 'aria-pressed': 'false', 'data-label': 'Escuchar la frase' }, [
      el('span', { class: 'ac-leo-ico', 'aria-hidden': 'true', text: '▶' }),
      el('span', { class: 'ac-audio-label', text: 'Escuchar la frase' })
    ]);
    b.addEventListener('click', function(){ playList(b, [srcRef(text, src)]); });
    return b;
  }

  /* ---------------- Piezas de pantalla de explicación ---------------- */
  function renderScreen(sc){
    var box = el('div', { class: 'ac-screen-body' });
    var texts = Array.isArray(sc.text) ? sc.text : (sc.text ? [sc.text] : []);
    texts.forEach(function(t){ box.appendChild(el('p', { class: 'ac-text', text: t })); });
    if(sc.big) box.appendChild(el('div', { class: 'ac-big', text: sc.big }));
    if(sc.chips){
      var ul = el('ul', { class: 'ac-chips' });
      sc.chips.forEach(function(c){ ul.appendChild(el('li', { class: TOBE ? verbClass(c.b) : '' }, [el('span', { class: 'ac-chip-a', text: c.a }), el('span', { class: 'ac-chip-arrow', 'aria-hidden': 'true', text: '→' }), el('span', { class: 'ac-chip-b', text: c.b })])); });
      box.appendChild(ul);
    }
    if(sc.table){
      var tb = el('table', { class: 'ac-table' });
      var thead = el('thead'), trh = el('tr');
      sc.table.head.forEach(function(h){ trh.appendChild(el('th', { scope: 'col', text: h })); });
      thead.appendChild(trh); tb.appendChild(thead);
      var tbody = el('tbody');
      sc.table.rows.forEach(function(r){
        var tr = el('tr');
        r.forEach(function(c, i){
          var cell = el(i === 0 ? 'th' : 'td', i === 0 ? { scope: 'row' } : null);
          var pb = itemPlay(c, 'ac-cell-play', 'Escuchar: ' + c);
          if(pb) cell.appendChild(el('span', { class: 'ac-cell' }, [pb, el('span', { lang: 'en', text: c })])); else cell.appendChild(document.createTextNode(c));
          tr.appendChild(cell);
        });
        tbody.appendChild(tr);
      });
      tb.appendChild(tbody);
      box.appendChild(el('div', { class: 'ac-table-wrap' }, [tb]));
    }
    if(sc.change){
      box.appendChild(el('div', { class: 'ac-change' }, [
        el('div', { class: 'ac-change-box' }, [el('span', { class: 'ac-change-l', text: sc.change.a.label }), el('span', { class: 'ac-change-t', lang: 'en', text: sc.change.a.text }), el('span', { class: 'ac-es', text: sc.change.a.es })]),
        el('span', { class: 'ac-change-arrow', 'aria-hidden': 'true', text: '↓' }),
        el('div', { class: 'ac-change-box is-b' }, [el('span', { class: 'ac-change-l', text: sc.change.b.label }), el('span', { class: 'ac-change-t', lang: 'en', text: sc.change.b.text }), el('span', { class: 'ac-es', text: sc.change.b.es })])
      ]));
    }
    if(sc.compare){
      box.appendChild(el('div', { class: 'ac-compare' }, [
        el('div', { class: 'ac-wrong' }, [el('span', { class: 'ac-mark', 'aria-hidden': 'true', text: '✕' }), el('span', { class: 'ac-sr', text: 'Incorrecto: ' }), sc.compare.wrong]),
        el('div', { class: 'ac-right' }, [el('span', { class: 'ac-mark', 'aria-hidden': 'true', text: '✓' }), el('span', { class: 'ac-sr', text: 'Correcto: ' }), sc.compare.right])
      ]));
    }
    if(sc.items && sc.items.length){
      var ul2 = el('ul', { class: 'ac-items' });
      sc.items.forEach(function(it){
        var li = el('li', { class: 'ac-item' });
        var ip = itemPlay(it.en); if(ip) li.appendChild(ip);
        li.appendChild(el('span', { class: 'ac-item-txt' }, [el('span', { class: 'ac-en', lang: 'en' }, [tobeText(it.en)]), el('span', { class: 'ac-es', text: it.es })]));
        /* Fase 7: dibujo del concepto (piloto de aprendizaje visual, solo en explicaciones; it.img fija o quita el dibujo) */
        if(window.LeoVisual && it.img !== false){ var lv = LeoVisual.nodo(it.img || LeoVisual.frase(it.en), 'explicacion'); if(lv){ li.appendChild(lv); li.classList.add('lv-has'); } }
        ul2.appendChild(li);
      });
      box.appendChild(ul2);
    }
    if(sc.note) box.appendChild(el('p', { class: 'ac-note', text: sc.note }));
    return box;
  }

  /* ---------------- Actividades ---------------- */
  /* Cada constructor devuelve { node, answer(), correct(ans), text(ans), reveal(ans, ok), lock(), feedbackExtra(ans) } */
  function buildActivity(item, onChange){
    var t = item.type;
    var prompt = el('p', { class: 'ac-q', text: item.q });
    var how = ACADEMIA_HOWTO[t] || {};
    var howT = item.how || how.t, howEx = item.ex || how.ex;
    var wrap = el('div', { class: 'ac-act' }, [
      howT ? el('div', { class: 'ac-how' }, [
        el('p', { class: 'ac-how-t' }, [el('strong', { text: 'Qué hacer: ' }), howT]),
        howEx ? el('p', { class: 'ac-how-ex' }, [el('strong', { text: 'Ejemplo: ' }), el('span', { lang: 'en', text: howEx })]) : null
      ]) : null,
      prompt
    ]);
    var ctl = { node: wrap };

    if(t === 'choice' || t === 'error'){
      var order = shuffle(item.options.map(function(_, i){ return i; }));
      var sel = null, btns = [];
      var list = el('div', { class: 'ac-opts', role: 'group', 'aria-label': 'Opciones' });
      if(item.source) wrap.appendChild(el('p', { class: 'ac-source', lang: 'en', text: item.source }));
      order.forEach(function(oi){
        var b = el('button', { type: 'button', class: 'ac-opt', 'aria-pressed': 'false', lang: t === 'error' || /[A-Za-z]/.test(item.options[oi]) ? 'en' : null, text: item.options[oi] });
        b.addEventListener('click', function(){ if(ctl.locked) return; sel = oi; btns.forEach(function(x){ x.b.setAttribute('aria-pressed', 'false'); x.b.classList.remove('is-sel'); }); b.setAttribute('aria-pressed', 'true'); b.classList.add('is-sel'); onChange(); });
        btns.push({ b: b, oi: oi });
        list.appendChild(b);
      });
      wrap.appendChild(list);
      var right = t === 'choice' ? item.answer : item.wrong;
      ctl.answer = function(){ return sel; };
      ctl.correct = function(a){ return a === right; };
      ctl.text = function(a){ return a === null || a === undefined ? '' : item.options[a]; };
      ctl.right = function(){ return t === 'error' ? item.fix : item.options[right]; };
      ctl.reveal = function(a, ok){
        btns.forEach(function(x){
          if(x.oi === right){ x.b.classList.add('is-right'); x.b.appendChild(el('span', { class: 'ac-flag', text: t === 'error' ? ' ← aquí estaba el error' : ' ✓' })); }
          else if(x.oi === a){ x.b.classList.add('is-wrong'); x.b.appendChild(el('span', { class: 'ac-flag', text: ' ✕' })); }
        });
      };
      ctl.lock = function(){ ctl.locked = true; btns.forEach(function(x){ x.b.disabled = true; }); };
    }
    else if(t === 'type'){
      var input = el('input', { type: 'text', class: 'ac-input', lang: 'en', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Tu respuesta', enterkeyhint: 'done' });
      if(item.source) wrap.appendChild(el('p', { class: 'ac-source', lang: 'en', text: item.source }));
      wrap.appendChild(input);
      input.addEventListener('input', onChange);
      input.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); if(ctl.onEnter) ctl.onEnter(); } });
      ctl.answer = function(){ var v = norm(input.value); return v ? v : null; };
      ctl.correct = function(a){
        return item.accepted.some(function(x){
          if(norm(x) === a) return true;
          return item.source && item.source.indexOf('___') !== -1 && norm(item.source.replace('___', x)) === a;
        });
      };
      ctl.text = function(a){ return a || ''; };
      ctl.right = function(){ return item.show; };
      ctl.reveal = function(a, ok){ input.classList.add(ok ? 'is-right' : 'is-wrong'); };
      ctl.lock = function(){ ctl.locked = true; input.readOnly = true; };
      ctl.focus = function(){ try{ input.focus(); }catch(e){} };
    }
    else if(t === 'order'){
      var toks = shuffle(item.tokens.map(function(x, i){ return { w: x, i: i }; }));
      if(item.tokens.length > 1){ var tries = 0; while(toks.every(function(x, k){ return x.i === k; }) && tries++ < 5) toks = shuffle(toks); }
      var placed = [];
      var line = el('div', { class: 'ac-line', 'aria-label': 'Tu frase', role: 'group' });
      var bank = el('div', { class: 'ac-bank', role: 'group', 'aria-label': 'Palabras disponibles' });
      var hint = el('p', { class: 'ac-line-hint', text: 'Toca las palabras en orden.' });
      function paint(){
        line.textContent = ''; bank.textContent = '';
        hint.hidden = placed.length > 0;
        placed.forEach(function(tk, pos){ var b = el('button', { type: 'button', class: 'ac-tok is-placed', lang: 'en', text: tk.w }); b.addEventListener('click', function(){ if(ctl.locked) return; placed.splice(pos, 1); paint(); onChange(); }); line.appendChild(b); });
        toks.forEach(function(tk){ if(placed.indexOf(tk) !== -1) return; var b = el('button', { type: 'button', class: 'ac-tok', lang: 'en', text: tk.w }); b.addEventListener('click', function(){ if(ctl.locked) return; placed.push(tk); paint(); onChange(); }); bank.appendChild(b); });
      }
      paint();
      wrap.appendChild(line); wrap.appendChild(hint); wrap.appendChild(bank);
      ctl.answer = function(){ return placed.length === item.tokens.length ? placed.map(function(x){ return x.w; }).join(' ') : null; };
      ctl.correct = function(a){ return norm(a) === norm(item.tokens.join(' ')); };
      ctl.text = function(a){ return a || ''; };
      ctl.right = function(){ return item.tokens.join(' '); };
      ctl.reveal = function(a, ok){ line.classList.add(ok ? 'is-right' : 'is-wrong'); };
      ctl.lock = function(){ ctl.locked = true; Array.prototype.forEach.call(wrap.querySelectorAll('.ac-tok'), function(b){ b.disabled = true; }); };
    }
    else if(t === 'match'){
      var rights = shuffle(item.pairs.map(function(p, i){ return { w: p[1], i: i }; }));
      var pairedL = {}, pairedR = {}, selL = null, lbtns = [], rbtns = [];
      var cols = el('div', { class: 'ac-match' });
      var colL = el('div', { class: 'ac-col' }), colR = el('div', { class: 'ac-col' });
      function pairNo(li){ return Object.keys(pairedL).sort(function(a, b){ return pairedL[a].t - pairedL[b].t; }).indexOf(String(li)) + 1; }
      function paintM(){
        lbtns.forEach(function(x, li){
          x.classList.toggle('is-sel', selL === li);
          var p = pairedL[li];
          x.setAttribute('data-n', p ? String(pairNo(li)) : '');
          x.classList.toggle('is-paired', !!p);
        });
        rbtns.forEach(function(x, ri){
          var li = pairedR[ri];
          x.setAttribute('data-n', li !== undefined ? String(pairNo(li)) : '');
          x.classList.toggle('is-paired', li !== undefined);
        });
      }
      item.pairs.forEach(function(p, li){
        var b = el('button', { type: 'button', class: 'ac-mbtn', lang: 'en', text: p[0] });
        b.addEventListener('click', function(){
          if(ctl.locked) return;
          if(pairedL[li]){ delete pairedR[pairedL[li].r]; delete pairedL[li]; selL = li; }
          else selL = (selL === li ? null : li);
          paintM(); onChange();
        });
        lbtns.push(b); colL.appendChild(b);
      });
      rights.forEach(function(r, ri){
        var b = el('button', { type: 'button', class: 'ac-mbtn', text: r.w, lang: /[A-Za-z]/.test(r.w) && /^[a-z']+$/i.test(r.w) ? 'en' : null });
        b.addEventListener('click', function(){
          if(ctl.locked) return;
          if(pairedR[ri] !== undefined){ var l0 = pairedR[ri]; delete pairedL[l0]; delete pairedR[ri]; selL = l0; paintM(); onChange(); return; }
          if(selL === null) return;
          pairedL[selL] = { r: ri, t: Date.now() + Object.keys(pairedL).length }; pairedR[ri] = selL; selL = null;
          paintM(); onChange();
        });
        rbtns.push(b); colR.appendChild(b);
      });
      cols.appendChild(colL); cols.appendChild(colR);
      wrap.appendChild(el('p', { class: 'ac-line-hint', text: 'Toca una palabra de la izquierda y luego su pareja de la derecha.' }));
      wrap.appendChild(cols);
      ctl.answer = function(){
        if(Object.keys(pairedL).length !== item.pairs.length) return null;
        return item.pairs.map(function(p, li){ return rights[pairedL[li].r].i; });
      };
      ctl.correct = function(a){ return a.every(function(ri, li){ return ri === li; }); };
      ctl.text = function(a){ return a ? a.map(function(ri, li){ return item.pairs[li][0] + ' → ' + item.pairs[ri][1]; }).join(', ') : ''; };
      ctl.right = function(){ return item.pairs.map(function(p){ return p[0] + ' → ' + p[1]; }).join(', '); };
      ctl.reveal = function(a, ok){
        lbtns.forEach(function(x, li){ var good = rights[pairedL[li].r].i === li; x.classList.add(good ? 'is-right' : 'is-wrong'); });
        rbtns.forEach(function(x, ri){ var li = pairedR[ri]; x.classList.add(rights[ri].i === li ? 'is-right' : 'is-wrong'); });
      };
      ctl.lock = function(){ ctl.locked = true; lbtns.concat(rbtns).forEach(function(b){ b.disabled = true; }); };
    }
    else if(t === 'write'){
      var ta = el('textarea', { class: 'ac-input ac-area', rows: '3', lang: 'en', autocomplete: 'off', autocapitalize: 'sentences', spellcheck: 'false', 'aria-label': 'Tu frase', placeholder: 'Escribe aquí en inglés' });
      wrap.appendChild(ta);
      wrap.appendChild(el('p', { class: 'ac-line-hint', text: 'Ejemplo: ' + item.example }));
      ta.addEventListener('input', onChange);
      var failMsg = '';
      ctl.answer = function(){ var v = ta.value.trim(); return v.split(/\s+/).length >= 2 ? v : null; };
      ctl.correct = function(a){
        failMsg = '';
        for(var i = 0; i < item.checks.length; i++){
          if(!new RegExp(item.checks[i].re, item.checks[i].flags || '').test(fixApos(a))){ failMsg = item.checks[i].msg; return false; }
        }
        return true;
      };
      ctl.text = function(a){ return a || ''; };
      ctl.right = function(){ return item.example; };
      ctl.extra = function(){ return failMsg; };
      ctl.reveal = function(a, ok){ ta.classList.add(ok ? 'is-right' : 'is-wrong'); };
      ctl.lock = function(){ ctl.locked = true; ta.readOnly = true; };
      ctl.focus = function(){ try{ ta.focus(); }catch(e){} };
    }
    return ctl;
  }

  /* Explica POR QUE esa opcion no era la correcta (no solo cual era la correcta). */
  var WORD_RULE = {
    'am': 'Am solo va con I.',
    'is': 'Is va con he, she, it y con una sola persona o cosa.',
    'are': 'Are va con you, we, they y con varias personas o cosas.',
    "isn't": "Isn't va con he, she, it y con una sola persona o cosa.",
    "aren't": "Aren't va con you, we, they y con varias personas o cosas."
  };
  /* Dos explicaciones que dicen lo mismo con otras palabras («Solo hay un sol. Al ser único, lleva the.» y «Solo hay un sol,
     así que lleva the: ...»): se muestra solo la general (why), que trae el ejemplo. Auditoría con la cuenta piloto, 8 dic 2026. */
  function casiIguales(a, b){
    var pal = function(t){ return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(Boolean); };
    var A = pal(a), B = pal(b); if(A.length < 3 || B.length < 3) return false;
    return A.slice(0, 3).join(' ') === B.slice(0, 3).join(' ');   // empiezan igual: «Solo hay un sol...» / «Solo hay un sol, así que...»
  }
  function wrongReason(item, mine){
    if(item.wrongWhy && mine && item.wrongWhy[mine]) return item.wrongWhy[mine];
    if(item.type === 'choice' && mine){
      var w = norm(mine);
      if(WORD_RULE[w] && item.options.every(function(o){ return WORD_RULE[norm(o)]; })) return 'Elegiste ' + mine + '. ' + WORD_RULE[w];
    }
    return '';
  }

  /* ---------------- Ejecución de una serie de actividades ---------------- */
  /* opts: { items:[item], onDone(stats), onProgress(pos,total), mode:'practice'|'exam', startQueue? } */
  /* 7 dic 2026 (aprobado por Leo): «Explícame más» de Riso AI tras el SEGUNDO fallo de una actividad, solo a miembros confirmados
     por el servidor (ACC.member) y nunca en exámenes ni en la demostración. riso/riso-explica-academia.js se carga la primera vez
     que hace falta. La IA solo se llama al tocar el botón, con el mismo cupo diario de «Explícame más» de la práctica. */
  var RISO_EXPLICA_V = '20261207a';
  function risoExplica(fb, item, mine, right, desde){
    try{
      if(mode !== 'member' || OPEN_FREE || !ACC || ACC.member !== true) return;
      if(!/^(choice|error|type|order)$/.test(item.type)) return;
      var nivel = ''; try{ nivel = (JSON.parse(localStorage.getItem('leo_profile') || '{}') || {}).level || ''; }catch(_){}
      var sub = COURSE.topics && item.topic ? COURSE.topics[item.topic] : '';
      var hacer = function(){
        if(!window.RisoExplicaAcademia || !fb.isConnected) return;
        RisoExplicaAcademia.adjuntar(fb, { miembro: true, tipo: item.type, item: item, mine: mine, right: right, why: item.why || '',
          curso: (COURSE.title || NAME) + (sub ? ': ' + sub : ''), nivel: nivel, track: function(n, p){ track('riso_explica', Object.assign({ curso: courseId, desde: desde || 'leccion' }, p)); } });
      };
      if(window.RisoExplicaAcademia) return hacer();
      var sc = document.createElement('script'); sc.src = 'riso/riso-explica-academia.js?v=' + RISO_EXPLICA_V; sc.onload = hacer; document.head.appendChild(sc);
    }catch(e){}
  }

  /* 7 dic 2026 (aprobado por Leo): revisión DESPUÉS de entregar una evaluación. Solo se arma en la pantalla de resultados
     (la nota ya está dada por el servidor o por la práctica): enlace a la lección del tema y «Explícame más» de Riso. */
  function revisionExtra(box, item, mine, right, desde){
    try{
      var l = item && item.topic ? lessonOfTopic(item.topic) : null;
      if(l) box.appendChild(el('p', { class: 'ac-wq-w' }, [link(CB + '/leccion/' + l.n, 'Repasar la lección ' + l.n + (l.title ? ': ' + l.title : ''), 'ac-link')]));
      if(mine && right) risoExplica(box, item, mine, right, desde);
    }catch(e){}
  }

  function runActivities(host, opts){
    var queue = (opts.startQueue || opts.items.map(function(it){ return { it: it, attempt: 1 }; })).slice();
    var total = opts.items.length;
    var firstOk = opts.firstOk || 0, shown = opts.shown || 0, missedNow = opts.missedNow ? opts.missedNow.slice() : [];
    var answers = [];
    var s = loadState();

    function persist(){ if(opts.persist) opts.persist({ queue: queue.map(function(q){ return [q.it.id, q.attempt]; }), firstOk: firstOk, shown: shown, missedNow: missedNow }); }

    function step(){
      host.textContent = '';
      if(!queue.length){ finish(); return; }
      var cur = queue[0];
      var item = cur.it;
      if(opts.onProgress) opts.onProgress(Math.min(shown, total), total, cur.attempt === 2);
      persist();

      var card = el('section', { class: 'ac-card ac-card-act', 'aria-labelledby': 'acQ', 'data-id': item.id });
      var tag = cur.attempt === 2 ? el('p', { class: 'ac-retry-tag', text: 'Otra vez, con calma' }) : null;
      if(tag) card.appendChild(tag);
      var fbHost = el('div', { class: 'ac-fb-host', 'aria-live': 'polite' });
      var btnCheck = el('button', { type: 'button', class: 'ac-btn ac-btn-primary ac-btn-wide', disabled: true, text: opts.mode === 'exam' ? 'Siguiente' : 'Comprobar' });
      var ctl = buildActivity(item, function(){ btnCheck.disabled = ctl.answer() === null; });
      ctl.onEnter = function(){ if(!btnCheck.disabled) btnCheck.click(); };
      var qEl = ctl.node.querySelector('.ac-q'); qEl.id = 'acQ'; qEl.setAttribute('tabindex', '-1');
      card.appendChild(ctl.node);
      card.appendChild(fbHost);
      var foot = el('div', { class: 'ac-actions' }, [btnCheck]);
      card.appendChild(foot);
      host.appendChild(card);

      btnCheck.addEventListener('click', function(){
        if(btnCheck.disabled || ctl.locked) return;
        var ans = ctl.answer(); if(ans === null) return;
        var ok = ctl.correct(ans);
        if(opts.mode === 'exam'){
          answers.push({ item: item, ok: ok, text: ctl.text(ans), right: ctl.right() });
          queue.shift(); shown++;
          step(); return;
        }
        ctl.lock(); ctl.reveal(ans, ok);
        var s2 = loadState();
        if(cur.attempt === 1){ shown++; if(ok) firstOk++; else { missedNow.push(item.id); if(!opts.demo) s2.missed[item.id] = Date.now(); } }
        if(ok && !opts.demo){ delete s2.missed[item.id]; s2.cleared[item.id] = Date.now(); }
        if(NUBE){ NUBE.recordAnswer(item.id, ok); if(NUBE.pendingMistakes >= 8) NUBE.flushMistakes(); }
        if(!opts.demo) saveState();
        queue.shift();
        var willRetry = !ok && cur.attempt === 1;
        if(willRetry) queue.push({ it: item, attempt: 2 });
        persist();

        var fb = el('div', { class: 'ac-fb ' + (ok ? 'is-ok' : 'is-bad'), role: 'status' });
        fb.appendChild(el('p', { class: 'ac-fb-h', text: ok ? '¡Correcto!' : (cur.attempt === 1 ? 'Todavía no.' : 'Esta vez no salió.') }));
        if(!ok){
          var extra = ctl.extra ? ctl.extra() : '';
          if(extra) fb.appendChild(el('p', { class: 'ac-fb-p', text: extra }));
          fb.appendChild(el('p', { class: 'ac-fb-p' }, [(item.type === 'write' ? 'Un ejemplo: ' : (item.type === 'error' ? 'Debía ser: ' : 'Respuesta correcta: ')), el('strong', { lang: 'en', text: ctl.right() })]));
        }
        if(!ok){
          var mine = ctl.text(ans);
          if((item.type === 'type' || item.type === 'write') && mine) fb.appendChild(el('p', { class: 'ac-fb-p' }, ['Escribiste: ', el('span', { lang: 'en', text: mine })]));
          var ww = wrongReason(item, mine);
          if(ww) fb.appendChild(el('p', { class: 'ac-fb-p', text: ww }));
        }
        // 9 dic (auditoría): si la explicación general repite la del error elegido y la frase correcta ya se muestra abajo,
        // queda solo la del error (es la más concreta) y no se dice lo mismo dos veces.
        var repite = !ok && ww && item.why && casiIguales(ww, item.why) && !!academiaSentence(item);
        if(item.why && !repite) fb.appendChild(el('p', { class: 'ac-fb-p', text: item.why }));
        if(willRetry) fb.appendChild(el('p', { class: 'ac-fb-note', text: 'Lo volveremos a ver al final para que lo practiques una vez más.' }));
        else if(!ok){
          fb.appendChild(el('p', { class: 'ac-fb-note', text: 'Guardamos este punto en tu repaso.' }));
          var rfn = refuerzoNode(true); if(rfn) fb.appendChild(rfn);      // tras el segundo fallo: explicación y práctica en otra pestaña (la lección sigue aquí)
          if(!opts.demo) risoExplica(fb, item, ctl.text(ans), ctl.right());
        }
        var sent = academiaSentence(item), pbtn = sent ? phraseButton(sent) : null;
        if(pbtn){ fb.appendChild(el('p', { class: 'ac-fb-p ac-fb-sent' }, [el('span', { lang: 'en', text: sent })])); fb.appendChild(pbtn); }
        fbHost.appendChild(fb);
        btnCheck.textContent = queue.length ? 'Continuar' : 'Terminar';
        btnCheck.disabled = false;
        var again = btnCheck.cloneNode(true);
        btnCheck.parentNode.replaceChild(again, btnCheck);
        again.addEventListener('click', function(){ step(); });
        try{ again.focus(); }catch(e){}
        try{ fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }catch(e){}
      });
      if(ctl.focus && opts.autofocus !== false) setTimeout(ctl.focus, 30);
      else try{ qEl.focus({ preventScroll: true }); }catch(e){}
    }

    function finish(){
      if(opts.mode === 'exam') opts.onDone({ answers: answers });
      else opts.onDone({ firstOk: firstOk, total: total, missedNow: missedNow });
    }
    step();
  }

  /* ---------------- Vistas ---------------- */
  function setTitle(t){ document.title = (t === 'Academia' ? 'Academia' : t + ' - Academia') + ' - Inglés con Leo'; }
  function focusMain(){
    var h = root.querySelector('[data-focus]');
    if(h){ h.setAttribute('tabindex', '-1'); try{ h.focus({ preventScroll: true }); }catch(e){} }
    window.scrollTo(0, 0);
  }
  function progressBar(p, label){
    return el('div', { class: 'ac-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(p)), 'aria-label': label || 'Progreso' }, [el('span', { style: 'width:' + Math.max(0, Math.min(100, p)) + '%' })]);
  }
  function link(href, text, cls){ return el('a', { href: href, class: cls || 'ac-btn', text: text }); }
  /* Del curso hacia el resto de la plataforma (registro de temas, temas.js: nada se repite aquí). Solo lo que existe:
     la explicación (artículo, o la ficha del glosario si no hay artículo) y ejercicios distintos del mismo tema
     (Plan de estudio para miembros; práctica gratis para quien no lo es). Nunca se ofrece en la evaluación. */
  function refuerzoLinks(){
    try{
      var tid = null;                                   // el tema del curso sale de la tabla de temas.js (curso -> tema)
      if(typeof ACADEMIA_COURSE_BY_TEMA !== 'undefined') Object.keys(ACADEMIA_COURSE_BY_TEMA).forEach(function(k){ if(ACADEMIA_COURSE_BY_TEMA[k].course === courseId) tid = k; });
      var t = (tid && typeof TEMA_BY_ID !== 'undefined') ? TEMA_BY_ID[tid] : null;
      if(!t) return [];
      var via = '?tema=' + encodeURIComponent(t.id) + '&via=rec', out = [];
      if(t.article) out.push({ k: 'articulo', href: t.article + via, text: 'Leer la explicación' });
      else if(t.glossary) out.push({ k: 'glosario', href: '/glosario/' + t.glossary + '/' + via, text: 'Ver la ficha del glosario' });
      if(mode === 'member' && t.family && !OPEN_FREE) out.push({ k: 'practica', href: SITE.plan + '?foco=' + encodeURIComponent(t.family) + '&tema=' + encodeURIComponent(t.id) + '&empezar=1', text: 'Practicar con otros ejercicios' });
      else out.push({ k: 'practica', href: SITE.practica + '?skill=grammar' + '&tema=' + encodeURIComponent(t.id), text: 'Practicar con otros ejercicios' });
      return out;
    }catch(e){ return []; }
  }
  function refuerzoNode(newTab, cls){
    var ls = refuerzoLinks();
    if(!ls.length) return null;
    var kids = [el('span', { text: 'Para reforzarlo: ' })];
    ls.forEach(function(x, i){
      if(i) kids.push(document.createTextNode(' · '));
      var a = el('a', { href: x.href, text: x.text, 'data-rf': x.k });
      if(newTab){ a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener'); }
      kids.push(a);
    });
    return el('p', { class: cls || 'ac-fb-p ac-refuerzo' }, kids);
  }
  if(root) root.addEventListener('click', function(e){
    var a = e.target && e.target.closest ? e.target.closest('a[data-rf]') : null;
    if(a) track('refuerzo_clic', { curso: courseId, tipo: a.getAttribute('data-rf') });
  });
  function setTabs(active){
    tabs.hidden = !active;
    if(!active) return;
    var tp = tabs.querySelector('a[data-tab="practicar"]');
    if(tp && document.documentElement.classList.contains('v2') && !(NUBE && mode === 'pending')) tp.setAttribute('href', practicarDestino());
    Array.prototype.forEach.call(tabs.querySelectorAll('a'), function(a){
      var on = a.getAttribute('data-tab') === active;
      a.classList.toggle('is-on', on);
      if(on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }
  function pilotBanner(){
    if(NUBE) return document.createTextNode('');     // con la cuenta conectada el avance sí se guarda y cuenta: el aviso del piloto ya no aplica
    return el('p', { class: 'ac-pilot' }, [el('strong', { text: 'Piloto de prueba. ' }), 'Tu avance se guarda solo en este navegador y no cuenta en tus estadísticas. La evaluación es práctica y no da insignia ni certificado.']);
  }

  /* ---- Mi ruta ---- */
  /* Linea discreta de insignia (dato real de la cuenta: tabla academia_badges, solo lectura). Oculta hasta saberlo. */
  function badgeLine(onBadge){
    var p = el('p', { class: 'ac-badge-line' }); p.style.display = 'none';
    if(NUBE && NUBE.ready){
      NUBE.badge().then(function(b){
        if(b){
          // La insignia depende de aprobar la evaluacion (la califica el servidor), no de terminar las lecciones.
          var all = doneCount() >= COURSE.lessons.length;
          p.className = 'ac-badge-line is-won'; p.textContent = '\uD83C\uDFC5 Insignia conseguida' + (all ? '' : ' con la evaluación'); p.title = 'Mejor resultado: ' + b.score_pct + ' %';
        } else { p.textContent = '\uD83C\uDFC5 Gana tu insignia al aprobar la evaluación'; }
        p.style.display = '';
        if(onBadge) onBadge(b);
      });
    }
    return p;
  }
  /* Insignia de este curso para el resumen de Mis logros. */
  function badgeInfo(){
    return (NUBE && NUBE.ready) ? NUBE.badge().then(function(b){ return { id: courseId, name: NAME, badge: b }; }) : Promise.resolve(null);
  }
  /* Tarjeta principal de este curso: avance y boton para continuar. */
  function heroSection(){
    var s = loadState(), nl = nextLesson(), dc = doneCount(), pct = dc / COURSE.lessons.length * 100;
    var resume = pendingResume();
    var target = resume || nl;
    var hero = el('section', { class: 'ac-hero', 'aria-label': 'Continuar' });
    hero.appendChild(el('p', { class: 'ac-eyebrow', text: 'Curso disponible' }));
    hero.appendChild(el('h2', { class: 'ac-hero-h', text: COURSE.title }));
    var heroDone = null;      // se rellena si el alumno ya termino las lecciones: el mensaje y el boton dependen de su insignia real
    hero.appendChild(badgeLine(function(b){ if(heroDone) heroDone(b); }));
    hero.appendChild(el('div', { class: 'ac-hero-row' }, [el('span', { text: 'Lecciones completadas: ' + dc + ' de ' + COURSE.lessons.length }), el('strong', { text: Math.round(pct) + ' %' })]));
    hero.appendChild(progressBar(pct, 'Avance del curso'));
    var mid = el('div', { class: 'ac-hero-next' });
    var cta, tail, more = el('a', { href: CB, class: 'ac-hero-link', text: 'Ver todas las lecciones del curso' });
    if(target){
      mid.appendChild(el('p', { class: 'ac-hero-meta', text: 'Lección ' + target.n + ' de ' + COURSE.lessons.length + (resume ? ' · la dejaste a medias' : (dc === 0 ? ' · para empezar' : ' · sigue aquí')) }));
      mid.appendChild(el('p', { class: 'ac-hero-lesson', text: target.title }));
      mid.appendChild(el('p', { class: 'ac-hero-meta', text: 'Unos ' + nPal(target.minutes, 'minuto', 'minutos') }));
    } else {
      mid.appendChild(el('p', { class: 'ac-hero-meta', text: 'Curso ' + COURSE.title }));
      mid.appendChild(el('p', { class: 'ac-hero-lesson', text: 'Terminaste las ' + COURSE.lessons.length + ' lecciones' }));
      tail = el('p', { class: 'ac-hero-meta', text: 'Ahora puedes probar la evaluación de práctica.' });
      mid.appendChild(tail);
    }
    // Sin lecciones terminadas y sin nada a medias es la primera vez: "Empezar el curso". "Continuar" solo si ya hay avance o una leccion a medias.
    cta = link(target ? CB + '/leccion/' + target.n : CB + '/evaluacion', target ? ((!resume && dc === 0) ? 'Empezar el curso' : 'Continuar aprendiendo') : 'Ir a la evaluación', 'ac-btn ac-btn-primary ac-btn-wide ac-btn-xl');
    if(!target && NUBE && NUBE.ready){
      // Con cuenta conectada: no mostrar el texto de practica hasta saber si ya aprobo.
      tail.style.display = 'none'; cta.style.visibility = 'hidden';
      heroDone = function(b){
        if(b){ tail.textContent = 'Ya conseguiste tu insignia.'; cta.textContent = 'Repasar curso'; cta.setAttribute('href', CB); more.style.display = 'none'; }
        else { tail.textContent = 'Ahora puedes hacer la evaluación del curso y ganar tu insignia.'; }
        tail.style.display = ''; cta.style.visibility = '';
      };
    }
    hero.appendChild(mid); hero.appendChild(cta);
    hero.appendChild(more);
    return hero;
  }

  /* Repaso recomendado de este curso (o null si no hay errores guardados). */
  function reviewSection(){
    var s = loadState(), nl = nextLesson(), resume = pendingResume(), target = resume || nl;
    var mb = missedByTopic(), topics = Object.keys(mb);
    if(topics.length && s.snooze !== today()){
      var weakest = topics.sort(function(a, b){ return mb[b].length - mb[a].length; })[0];
      var names = topics.slice(0, 2).map(function(t){ return COURSE.topics[t].toLowerCase(); }).join(' y ');
      var nItems = Math.min(8, mb[weakest].length);
      return el('section', { class: 'ac-review', 'aria-label': 'Repaso recomendado' }, [
        el('p', { class: 'ac-eyebrow ac-eyebrow-amber', text: 'Repaso recomendado' }),
        el('p', { class: 'ac-review-t', text: 'Detectamos dificultades con: ' + names + '.' }),
        el('div', { class: 'ac-review-row' }, [
          el('span', { class: 'ac-hero-meta', text: 'Unos ' + Math.max(2, Math.ceil(nItems * 0.6)) + ' minutos' }),
          el('div', { class: 'ac-review-btns' }, [
            el('button', { type: 'button', class: 'ac-btn ac-btn-quiet', text: 'Ahora no', onclick: function(){ var st = loadState(); st.snooze = today(); saveState(); route(); } }),
            link(CB + '/repaso/' + weakest + (resume && target ? '?volver=' + encodeURIComponent(CB + '/leccion/' + target.n) : ''), 'Repasar', 'ac-btn ac-btn-outline')
          ])
        ])
      ]);
    }
    return null;
  }

  function viewHome(){
    setTabs('ruta'); setTitle('Mi aprendizaje');
    var s = loadState();
    root.textContent = '';
    root.appendChild(el('div', { class: 'ac-head' }, [el('p', { class: 'ac-eyebrow', text: 'Miembros' }), el('h1', { class: 'ac-h1', 'data-focus': '', text: 'Mi aprendizaje' })]));
    root.appendChild(pilotBanner());
    var apps = [api].concat(otherOpenApps());       // TO BE primero; despues los demas cursos abiertos
    /* Sugerencia suave solo para quien aun no empezo NINGUN curso: no cambia el historial ni obliga a nadie. */
    if(apps.length > 1 && apps.every(function(a){ return a.doneCount() === 0 && !a.started(); })){
      var alt = apps[1];
      root.appendChild(el('section', { class: 'ac-card', 'aria-label': 'Por dónde empezar' }, [
        el('p', { class: 'ac-eyebrow', text: 'Por dónde empezar' }),
        el('p', { class: 'ac-text', text: 'Si estás empezando desde cero, puedes hacer primero ' + alt.title + ': es una base útil para ' + NAME + '. No es obligatorio, elige el que prefieras.' }),
        link(alt.cb, 'Ver ' + alt.title, 'ac-btn ac-btn-outline')
      ]));
    }
    apps.forEach(function(a){
      root.appendChild(a.heroSection());
      var r = a.reviewSection(); if(r) root.appendChild(r);
    });

    /* Meta semanal: discreta, no compite con el boton principal */
    var goalBox = el('div', { class: 'ac-goal', 'aria-label': 'Meta semanal opcional' });
    if(!s.goal){
      goalBox.appendChild(el('span', { class: 'ac-goal-q', text: 'Meta semanal (opcional):' }));
      CFG.weeklyGoals.forEach(function(g){ goalBox.appendChild(el('button', { type: 'button', class: 'ac-goal-opt', text: nPal(g, 'lección', 'lecciones'), onclick: function(){ var st = loadState(); st.goal = g; st.goalAt = Date.now(); saveState(); track('meta_semanal', { meta: g }); viewHome(); } })); });
    } else {
      var wc = weekCount(), g = s.goal;
      var segs = el('span', { class: 'ac-segs', 'aria-hidden': 'true' });
      for(var i = 0; i < g; i++) segs.appendChild(el('span', { class: i < wc ? 'is-on' : '' }));
      goalBox.appendChild(el('span', { class: 'ac-goal-q', text: 'Meta semanal: ' + Math.min(wc, g) + ' de ' + nPal(g, 'lección', 'lecciones') }));
      goalBox.appendChild(segs);
      if(streak() >= 2) goalBox.appendChild(el('span', { class: 'ac-goal-q', text: 'Racha: ' + streak() + ' días' }));
      goalBox.appendChild(el('button', { type: 'button', class: 'ac-goal-opt', text: 'Cambiar', onclick: function(){ var st = loadState(); st.goal = null; st.goalAt = Date.now(); saveState(); viewHome(); } }));
    }
    root.appendChild(goalBox);

    /* Lo que viene: sin dar la impresion de una ruta ya avanzada */
    var soon = ACADEMIA.route.courses.filter(function(c){ return c.soon && !c.oculto; });   /* Fase 8: un curso «oculto» no se anuncia */
    if(soon.length){
      var next = el('section', { class: 'ac-soon', 'aria-label': 'Próximos cursos' }, [
        el('h2', { class: 'ac-h2 ac-h2-in', text: 'Lo que viene' }),
        el('p', { class: 'ac-text', text: (apps.length > 1 ? 'Seguimos con la ruta ' + ACADEMIA.route.title + '. Estos cursos llegan después:' : 'TO BE es el primer curso abierto de la academia. Estamos preparando la ruta ' + ACADEMIA.route.title + ', con estos cursos más:') }),
        el('ul', { class: 'ac-soon-list' }, soon.map(function(c){ return el('li', { text: c.title }); }))
      ]);
      root.appendChild(next);
    }
    focusMain();
  }

  /* Fila de "Practicar" con los errores guardados de este curso. */
  function practiceCard(card, many){
    var s = loadState(), nMissed = Object.keys(s.missed).filter(function(id){ return itemIndex[id]; }).length;
    return card(nMissed ? CB + '/repaso/todo' : CB, many ? 'Repasar mis errores de ' + NAME : 'Repasar mis errores del curso', nMissed ? nMissed + (nMissed === 1 ? ' punto guardado' : ' puntos guardados') + ' en ' + NAME : 'Todavía no tienes errores guardados. Aquí aparecerán.');
  }

  /* ---- Practicar ---- */
  function viewPracticar(){
    setTabs('practicar'); setTitle('Practicar');
    var apps = [api].concat(otherOpenApps()), many = apps.length > 1;
    root.textContent = '';
    root.appendChild(el('div', { class: 'ac-head' }, [el('p', { class: 'ac-eyebrow', text: 'Miembros' }), el('h1', { class: 'ac-h1', 'data-focus': '', text: 'Practicar' })]));
    root.appendChild(el('p', { class: 'ac-lead', text: 'Aquí sigues practicando con lo de siempre y repasas lo que fallaste en el curso.' }));
    var ul = el('ul', { class: 'ac-courses' });
    function card(href, t, sub, ext){
      return el('li', { class: 'ac-course is-open' }, [el('a', { href: href, class: 'ac-course-a' }, [
        el('span', { class: 'ac-course-b' }, [el('span', { class: 'ac-course-t', text: t }), el('span', { class: 'ac-course-s', text: sub })]),
        el('span', { class: 'ac-course-go', 'aria-hidden': 'true', text: '›' })])]);
    }
    apps.forEach(function(a){ ul.appendChild(a.practiceCard(card, many)); });
    ul.appendChild(card(SITE.practica, 'Ejercicios de práctica', 'Gramática, vocabulario, listening, lectura, speaking y escritura, con corrección.'));
    ul.appendChild(card(SITE.plan, 'Mi plan de estudio', 'Lo que te toca hoy según tus errores.'));
    ul.appendChild(card(SITE.progreso, 'Mi progreso', 'Tus sesiones, rachas y temas.'));
    root.appendChild(ul);
    root.appendChild(el('p', { class: 'ac-foot', text: many ? (NUBE ? 'Tus errores de los cursos se suman a tu plan de estudio y a tu progreso.' : 'Los ejercicios de los cursos se guardan en este navegador.') : (NUBE ? 'Tus errores del curso TO BE se suman a tu plan de estudio y a tu progreso.' : 'Los ejercicios del curso TO BE se guardan en este navegador.') }));
    focusMain();
  }

  /* ---- Curso ---- */
  function viewCourse(){
    if(window.__acEmpezar === courseId){
      window.__acEmpezar = '';
      var nl0 = nextLesson(), limpia = location.search.replace(/([?&])empezar=1(&|$)/, function(m, a, b){ return b ? a : ''; }).replace(/[?&]$/, '');
      try{ history.replaceState(null, '', location.pathname + limpia + (nl0 ? CB + '/leccion/' + nl0.n : CB)); }catch(e){}
      if(nl0){ route(); return; }
    }
    setTabs('ruta'); setTitle(COURSE.title);
    root.textContent = '';
    root.appendChild(el('a', { href: '#/', class: 'ac-back', text: '← Mi ruta' }));
    var cover = courseCover({ h1: true });
    root.appendChild(cover);
    /* Lecciones terminadas e insignia ya ganada: la acción deja de ser «Hacer la evaluación final» y pasa a repasar el curso. */
    var bl = badgeLine(function(b){
      if(!b || doneCount() < COURSE.lessons.length) return;
      var a = cover.querySelector('.ac-cta-hero'), sub = cover.querySelector('.ac-cover-sub');
      if(a){ a.textContent = 'Repasar el curso'; a.setAttribute('href', CB + '/leccion/1'); }
      if(sub) sub.textContent = 'Ya tienes la insignia. Puedes repetir la evaluación cuando quieras.';
    }); bl.classList.add('ac-cover-badge'); var cf = cover.querySelector('.ac-cover-foot'); if(cf) cf.insertBefore(bl, cf.firstChild); else root.appendChild(bl);   // dentro de la portada: sin espacio extra
    root.appendChild(lessonRoute({ open: true }));

    /* Botón fijo abajo en el teléfono: solo cuando el de la portada ya no se ve (una sola acción principal visible). */
    var target = pendingResume() || nextLesson();
    var sticky = el('div', { class: 'ac-sticky' }, [
      target ? link(CB + '/leccion/' + target.n, (pendingResume() ? 'Seguir: ' : (doneCount() === 0 ? 'Empezar: ' : 'Continuar: ')) + target.title, 'ac-btn ac-btn-primary ac-btn-wide ac-btn-xl') : link(CB + '/evaluacion', 'Hacer la evaluación de práctica', 'ac-btn ac-btn-primary ac-btn-wide ac-btn-xl')
    ]);
    root.appendChild(sticky);
    var main = cover.querySelector('.ac-cta-hero');
    if(main && 'IntersectionObserver' in window){
      sticky.classList.add('is-off');
      var io = new IntersectionObserver(function(en){ sticky.classList.toggle('is-off', en[0].isIntersecting); }, { threshold: 1, rootMargin: '0px 0px -96px 0px' });   // el botón debe verse entero y por encima de la barra inferior
      io.observe(main);
    }
    focusMain();
  }

  /* ---- Lección ---- */
  var run = null;
  /* Medición (GA4, la misma de siempre): inicio de lección, primer inicio del curso, regreso otro día y el último curso gratis
     usado (miembros.html lo adjunta al registro, al pago y a la compra para saber qué curso gratis convierte). Sin datos personales. */
  function medirCurso(s, lesson, nueva){
    var g = (GRATIS || !!DEMO) ? 1 : 0, base = { curso: courseId, acceso: acceso(), gratis: g };
    var empezado = Object.keys(s.lessons || {}).length > 0 || Object.keys(s.resume || {}).some(function(k){ return hasProgress(s.resume[k]); });
    if(nueva) track('leccion_iniciada', Object.assign({ leccion: lesson.n }, base));
    if(nueva && !empezado) trackOnce('curso_iniciado', base, courseId);
    var dias = s.days || [], ult = dias.length ? dias[dias.length - 1] : null, hoy = today();
    if(ult && ult !== hoy){
      var d = Math.round((Date.parse(hoy) - Date.parse(ult)) / 86400000);
      trackOnce('curso_regreso', Object.assign({ dias_sin_venir: isFinite(d) ? d : 0 }, base), courseId + ':' + hoy);
    }
    if(g && mode !== 'anon'){ try{ localStorage.setItem('leo_curso_gratis_ultimo', JSON.stringify({ curso: courseId, at: Date.now() })); }catch(e){} }
  }
  function viewLesson(n){
    var lesson = lessonByN(n);
    if(!lesson){ location.hash = CB; return; }
    setTabs(null); setTitle(lesson.title);
    stopAudio();
    var s = loadState();
    var S = lesson.screens.length, A = lesson.activities.length;
    var r = s.resume[lesson.id] || null;
    run = { lesson: lesson, stage: r ? r.stage : 'learn', idx: r && r.stage === 'learn' ? Math.min(r.idx | 0, S - 1) : 0, saved: r && r.stage === 'practice' ? r : null, t0: (r && r.t0) || Date.now() };
    medirCurso(s, lesson, !r);
    drawLesson();
  }
  function saveResume(patch){
    var s = loadState(), prev = s.resume[run.lesson.id];
    s.resume[run.lesson.id] = Object.assign({ lessonId: run.lesson.id, t0: (prev && prev.t0) || run.t0 || Date.now(), at: Date.now() }, patch);
    s.last = run.lesson.id;
    saveState();
  }
  function lessonShell(title, pos, total, content){
    var topbar = el('div', { class: 'ac-top' }, [
      el('a', { href: safeBack() || CB, class: 'ac-exit', 'aria-label': 'Salir de la lección', onclick: function(){ stopAudio(); }, text: '← Salir' }),
      el('span', { class: 'ac-top-t', text: title })
    ]);
    var frag = el('div', null, [topbar, progressBar(total ? pos / total * 100 : 0, 'Progreso de la lección'), el('p', { class: 'ac-step', 'aria-live': 'polite', text: pos < total ? 'Paso ' + (pos + 1) + ' de ' + total : 'Lección completa' })]);
    frag.appendChild(content);
    return frag;
  }
  function drawLesson(){
    var l = run.lesson, S = l.screens.length, A = l.activities.length, total = S + A;
    root.textContent = '';
    stopAudio();
    if(run.stage === 'learn'){
      var sc = l.screens[run.idx];
      var card = el('section', { class: 'ac-card', 'aria-labelledby': 'acH' }, [
        el('p', { class: 'ac-kicker', text: 'Lección ' + l.n + ' · ' + (run.idx + 1) + ' de ' + S }),
        (run.idx === 0 && l.canSay && l.canSay.length) ? el('div', { class: 'ac-goal-say' }, [el('p', { class: 'ac-goal-say-h', text: 'Al terminar vas a poder decir' }),
          el('ul', { class: 'ac-cansay-list' }, l.canSay.map(function(x){ return el('li', null, [itemPlay(x, 'ac-item-play ac-item-play-sm'), el('span', { lang: 'en' }, [tobeText(x)])]); }))]) : null,
        (sc.audio && (!PROT || audioFor(sc.audio))) ? profeCard(sc.audio) : null,
        el('h1', { class: 'ac-h1 ac-h1-sm', id: 'acH', 'data-focus': '', text: sc.title }),
        el('div', { class: 'ac-audio-row' }, [sc.listen ? listenButton(sc.listen.map(function(x){ return typeof x === 'string' ? x : x.t; }), sc.listen.length > 1 ? 'Escuchar los ejemplos' : 'Escuchar') : null]),
        renderScreen(sc)
      ]);
      var nav = el('div', { class: 'ac-nav' }, [
        el('button', { type: 'button', class: 'ac-btn ac-btn-ghost', disabled: run.idx === 0, text: '← Anterior', onclick: function(){ run.idx--; saveResume({ stage: 'learn', idx: run.idx, seen: true }); drawLesson(); } }),
        el('button', { type: 'button', class: 'ac-btn ac-btn-primary', text: run.idx === S - 1 ? 'Practicar' : 'Siguiente →', onclick: function(){
          if(run.idx === S - 1){ run.stage = 'practice'; saveResume({ stage: 'practice' }); } else { run.idx++; saveResume({ stage: 'learn', idx: run.idx, seen: true }); }
          drawLesson();
        } })
      ]);
      var wrap = el('div', null, [card, nav]);
      root.appendChild(lessonShell(l.title, run.idx, total, wrap));
      /* Solo se guarda si ya hay avance: abrir el primer paso y salir no deja la leccion "a medias". */
      if(run.idx > 0 || hasProgress(loadState().resume[l.id])) saveResume({ stage: 'learn', idx: run.idx, seen: true });
      focusMain();
      return;
    }
    if(run.stage === 'practice'){
      var host = el('div');
      var barHost = el('div');
      var shell = el('div');
      root.appendChild(shell);
      var items = l.activities;
      var startQueue = null, firstOk = 0, shownAt = 0, missedNow = [];
      if(run.saved && run.saved.queue && run.saved.queue.length){
        startQueue = run.saved.queue.map(function(q){ return { it: itemIndex[q[0]], attempt: q[1] }; }).filter(function(q){ return q.it; });
        firstOk = run.saved.firstOk || 0; shownAt = run.saved.shown || 0; missedNow = run.saved.missedNow || [];
        if(!startQueue.length) startQueue = null;
      }
      function paintShell(pos, retry){
        shell.textContent = '';
        shell.appendChild(lessonShell(l.title, S + pos, total, host));
      }
      paintShell(shownAt);
      run.saved = null;
      runActivities(host, {
        items: items, startQueue: startQueue, firstOk: firstOk, shown: shownAt, missedNow: missedNow, mode: 'practice',
        persist: function(p){ saveResume({ stage: 'practice', queue: p.queue, firstOk: p.firstOk, shown: p.shown, missedNow: p.missedNow }); },
        onProgress: function(pos){
          var bar = shell.querySelector('.ac-bar span'); if(bar) bar.style.width = ((S + pos) / total * 100) + '%';
          var st = shell.querySelector('.ac-step'); if(st) st.textContent = 'Actividad ' + Math.min(pos + 1, A) + ' de ' + A;
        },
        onDone: function(res){ run.result = res; run.stage = 'done'; drawLesson(); }
      });
      return;
    }
    if(run.stage === 'done'){
      var res = run.result || { firstOk: 0, total: A, missedNow: [] };
      var s = loadState();
      var first = !(s.lessons[l.id] && s.lessons[l.id].done);
      if(!run.recorded){                       // la pantalla final puede redibujarse: registrar la lección UNA sola vez por intento
        run.recorded = true;
        s.lessons[l.id] = { done: true, doneAt: Date.now(), firstOk: res.firstOk, total: res.total };
        s.completions.push({ id: l.id, at: Date.now() });
        var t0 = s.resume[l.id] && s.resume[l.id].t0;
        run.startedAt = (t0 && Date.now() - t0 < 10800000) ? t0 : Date.now() - 300000;
        delete s.resume[l.id]; if(s.last === l.id) s.last = null;
        markDay();
        saveState();
        if(NUBE){
          var resList = l.activities.map(function(a){ return { id: a.id, ok: res.missedNow.indexOf(a.id) === -1 }; });
          NUBE.flushMistakes();
          NUBE.recordLesson(l, resList, run.startedAt);
          cloudPush();
        }
        track('leccion_completada', { curso: courseId, acceso: acceso(), leccion: l.n, aciertos: res.firstOk, total: res.total, primera_vez: first });
        if(first && COURSE.lessons.every(function(x){ return s.lessons[x.id] && s.lessons[x.id].done; })) track('curso_lecciones_completas', { curso: courseId, acceso: acceso(), gratis: (GRATIS || !!DEMO) ? 1 : 0 });
      }
      var nxt = nextLesson();
      var card2 = el('section', { class: 'ac-card ac-card-end', 'aria-labelledby': 'acH' }, [
        el('p', { class: 'ac-kicker', text: 'Lección ' + l.n + ' completa' }),
        el('h1', { class: 'ac-h1 ac-h1-end', id: 'acH', 'data-focus': '', text: '¡Lección completa!' }),
        el('p', { class: 'ac-text', text: 'Acertaste ' + res.firstOk + ' de ' + res.total + ' a la primera.' + (res.missedNow.length ? ' Guardamos ' + res.missedNow.length + (res.missedNow.length === 1 ? ' punto' : ' puntos') + ' para tu repaso.' : ' Sin errores, muy bien.') }),
        el('div', { class: 'ac-cansay' }, [
          el('p', { class: 'ac-cansay-h', text: 'Ahora puedes decir...' }),
          el('ul', { class: 'ac-cansay-list' }, l.canSay.map(function(x){ var pb = itemPlay(x, 'ac-item-play ac-item-play-sm'); return el('li', null, [pb, el('span', { lang: 'en', text: x })]); }))
        ])
      ]);
      if(res.missedNow.length){ var rfe = refuerzoNode(false, 'ac-text ac-refuerzo'); if(rfe) card2.appendChild(rfe); }
      var acts = el('div', { class: 'ac-nav ac-nav-col' });
      var bb = backButton(safeBack());
      if(bb) acts.appendChild(bb);
      if(nxt && nxt.id !== l.id && !bb){ acts.appendChild(link(CB + '/leccion/' + nxt.n, 'Siguiente lección: ' + nxt.title, 'ac-btn ac-btn-primary ac-btn-wide')); }
      else if(!nxt && !bb){ acts.appendChild(link(CB + '/evaluacion', NUBE ? 'Ir a la evaluación del curso' : 'Hacer la evaluación de práctica', 'ac-btn ac-btn-primary ac-btn-wide')); }
      acts.appendChild(link(CB, 'Volver al curso', 'ac-btn ac-btn-outline ac-btn-wide'));
      root.appendChild(lessonShell(l.title, total, total, el('div', null, [card2, acts])));
      focusMain();
    }
  }

  /* ---- Repaso ---- */
  function viewReview(topic){
    setTabs(null); setTitle('Repaso');
    var s = loadState(), mb = missedByTopic();
    var ids = (topic === 'todo' ? Object.keys(s.missed) : (mb[topic] || [])).filter(function(id){ return itemIndex[id]; }).slice(0, 8);
    root.textContent = '';
    var name = topic === 'todo' ? 'tus errores' : (COURSE.topics[topic] || 'tema').toLowerCase();
    if(!ids.length){
      root.appendChild(el('section', { class: 'ac-card ac-card-end' }, [
        el('h1', { class: 'ac-h1', 'data-focus': '', text: 'Nada pendiente por repasar' }),
        el('p', { class: 'ac-text', text: 'No tienes errores guardados en este tema.' }),
        link('#/', 'Volver a mi ruta', 'ac-btn ac-btn-primary')
      ]));
      focusMain(); return;
    }
    var items = ids.map(function(id){ return itemIndex[id]; });
    var host = el('div');
    var shell = el('div', null, [
      el('div', { class: 'ac-top' }, [el('a', { href: safeBack() || '#/', class: 'ac-exit', text: '← Salir' }), el('span', { class: 'ac-top-t', text: 'Repaso: ' + name })]),
      progressBar(0, 'Progreso del repaso'),
      el('p', { class: 'ac-step', 'aria-live': 'polite', text: 'Repaso de ' + items.length + ' actividades' }),
      host
    ]);
    root.appendChild(shell);
    track('repaso_iniciado', { tema: topic });
    runActivities(host, {
      items: items, mode: 'practice',
      onProgress: function(pos, total){ var bar = shell.querySelector('.ac-bar span'); if(bar) bar.style.width = (pos / total * 100) + '%'; var st = shell.querySelector('.ac-step'); if(st) st.textContent = 'Actividad ' + Math.min(pos + 1, total) + ' de ' + total; },
      onDone: function(res){
        var st = loadState(); st.completions.push({ id: 'repaso-' + topic, at: Date.now() }); markDay(); saveState();
        root.textContent = '';
        root.appendChild(el('section', { class: 'ac-card ac-card-end' }, [
          el('p', { class: 'ac-kicker', text: 'Repaso completo' }),
          el('h1', { class: 'ac-h1 ac-h1-end', 'data-focus': '', text: '¡Repaso completo!' }),
          el('p', { class: 'ac-text', text: 'Acertaste ' + res.firstOk + ' de ' + res.total + ' a la primera.' + (res.missedNow.length ? ' Los puntos que fallaste siguen guardados para otro repaso.' : ' Ya no tienes pendientes en este tema.') })
        ]));
        if(res.missedNow.length){ var rfr = refuerzoNode(false, 'ac-text ac-refuerzo'); if(rfr) root.lastChild.appendChild(rfr); }
        var rb = backButton(safeBack());
        root.appendChild(el('div', { class: 'ac-nav ac-nav-col' }, rb ? [rb, link(CB, 'Ver el curso', 'ac-btn ac-btn-outline ac-btn-wide')] : [link(CB, 'Volver al curso', 'ac-btn ac-btn-primary ac-btn-wide'), link('#/', 'Ir a mi ruta', 'ac-btn ac-btn-outline ac-btn-wide')]));
        if(NUBE) cloudFlush();
        focusMain();
      }
    });
  }

  /* ---- Evaluación de práctica ---- */
  function buildExam(){
    var topics = Object.keys(COURSE.topics), picked = [];
    var last = loadState().exam.lastIds || [];
    topics.forEach(function(t){
      var pool = COURSE.exam.bank.filter(function(x){ return x.topic === t; });
      var fresh = pool.filter(function(x){ return last.indexOf(x.id) === -1; });
      var pick = shuffle(fresh).slice(0, CFG.examPerTopic);
      if(pick.length < CFG.examPerTopic){ pick = pick.concat(shuffle(pool.filter(function(x){ return pick.indexOf(x) === -1; })).slice(0, CFG.examPerTopic - pick.length)); }
      picked = picked.concat(pick);
    });
    var qs = shuffle(picked).slice(0, CFG.examSize);
    var st = loadState(); st.exam.lastIds = qs.map(function(q){ return q.id; }); saveState();
    return qs;
  }
  function viewExam(){
    if(NUBE && bootState === 'ready') return viewOfficialExam();
    if(NUBE && bootState === 'pending'){
      setTabs(null); setTitle('Evaluación del curso'); root.textContent = '';
      root.appendChild(el('div', null, [el('a', { href: CB, class: 'ac-back', text: '← Curso' }), el('section', { class: 'ac-card' }, [el('p', { class: 'ac-text', role: 'status', text: 'Conectando con tu cuenta...' })])]));
      bootWaiters.push(function(){ if(location.hash.indexOf('evaluacion') !== -1) viewExam(); });
      return;
    }
    if(NUBE && bootState === 'failed'){
      setTabs(null); setTitle('Evaluación del curso'); root.textContent = '';
      root.appendChild(el('div', null, [el('a', { href: CB, class: 'ac-back', text: '← Curso' }),
        el('section', { class: 'ac-card' }, [el('h1', { class: 'ac-h1 ac-h1-sm', 'data-focus': '', text: 'La evaluación no está disponible ahora' }), el('p', { class: 'ac-text', text: 'No pudimos conectar con tu cuenta. Revisa tu conexión e inténtalo de nuevo. Tu avance está a salvo.' }),
          el('button', { type: 'button', class: 'ac-btn ac-btn-primary', text: 'Reintentar', onclick: function(){ bootTries = 0; bootState = 'pending'; viewExam(); bootCloud(); } }), ' ', link(CB + '/practica', 'Hacer una práctica', 'ac-btn ac-btn-outline')])]));
      focusMain(); return;
    }
    return viewPracticeExam();
  }
  function viewPracticeExam(){
    setTabs(null); setTitle('Evaluación de práctica');
    stopAudio();
    var s = loadState(), dc = doneCount();
    root.textContent = '';
    var ready = dc === COURSE.lessons.length;
    var intro = el('section', { class: 'ac-card', 'aria-labelledby': 'acH' }, [
      el('p', { class: 'ac-kicker', text: (PRIMARY ? 'Curso To be' : 'Curso ' + (COURSE.name || COURSE.title)) + ' · Evaluación final' }),
      el('h1', { class: 'ac-h1 ac-h1-sm', id: 'acH', 'data-focus': '', text: 'Evaluación de práctica' }),
      el('p', { class: 'ac-practice-tag', text: 'Práctica: no da insignia ni certificado' }),
      el('p', { class: 'ac-text', text: 'Sirve para ver cómo vas antes de la evaluación oficial.' }),
      el('ul', { class: 'ac-rules' }, [
        el('li', { text: CFG.examSize + ' preguntas de los 5 temas del curso.' }),
        el('li', { text: 'Para superarla necesitas ' + CFG.passPct + ' %, es decir ' + Math.ceil(CFG.examSize * CFG.passPct / 100) + ' de ' + CFG.examSize + '.' }),
        el('li', { text: 'No hay pistas ni explicaciones hasta el final.' }),
        el('li', { text: 'Cada intento usa preguntas distintas.' }),
        el('li', { text: 'Si no la superas, no pierdes nada de lo que ya avanzaste.' })
      ]),
      ready ? null : el('p', { class: 'ac-hint', text: 'Aún no terminas las 5 lecciones. Puedes presentarla ahora si ya dominas el tema, o seguir primero con las lecciones.' })
    ]);
    var acts = el('div', { class: 'ac-nav ac-nav-col' }, [
      el('button', { type: 'button', class: 'ac-btn ac-btn-primary ac-btn-wide', text: 'Empezar la práctica', onclick: startExam }),
      link(ready ? CB : CB + '/leccion/' + (nextLesson() || COURSE.lessons[0]).n, ready ? 'Volver al curso' : 'Seguir con las lecciones', 'ac-btn ac-btn-outline ac-btn-wide')
    ]);
    root.appendChild(el('div', null, [el('a', { href: CB, class: 'ac-back', text: '← Curso' }), intro, acts]));
    focusMain();

    function startExam(){
      var qs = buildExam();
      root.textContent = '';
      var host = el('div');
      var shell = el('div', null, [
        el('div', { class: 'ac-top' }, [el('a', { href: CB, class: 'ac-exit', text: '← Salir' }), el('span', { class: 'ac-top-t', text: 'Evaluación de práctica' })]),
        progressBar(0, 'Progreso de la evaluación'),
        el('p', { class: 'ac-step', 'aria-live': 'polite', text: 'Pregunta 1 de ' + qs.length }),
        host
      ]);
      root.appendChild(shell);
      track('evaluacion_practica_iniciada', { curso: courseId });
      window.scrollTo(0, 0);
      runActivities(host, {
        items: qs, mode: 'exam',
        onProgress: function(pos, total){ var bar = shell.querySelector('.ac-bar span'); if(bar) bar.style.width = (pos / total * 100) + '%'; var st = shell.querySelector('.ac-step'); if(st) st.textContent = 'Pregunta ' + Math.min(pos + 1, total) + ' de ' + total; },
        onDone: function(res){ showExamResult(res.answers); }
      });
    }
  }
  function showExamResult(answers){
    setTabs(null);
    var s = loadState();
    var correct = answers.filter(function(a){ return a.ok; }).length, total = answers.length;
    var pct = Math.round(correct / total * 100);
    var passed = pct >= CFG.passPct;
    var byTopic = {};
    answers.forEach(function(a){ var t = a.item.topic; byTopic[t] = byTopic[t] || { ok: 0, n: 0 }; byTopic[t].n++; if(a.ok) byTopic[t].ok++; });
    answers.forEach(function(a){
      if(a.ok){ delete s.missed[a.item.id]; s.cleared[a.item.id] = Date.now(); } else s.missed[a.item.id] = Date.now();
      if(NUBE) NUBE.recordAnswer(a.item.id, a.ok);
    });
    if(NUBE) NUBE.flushMistakes();
    s.exam.attempts.push({ at: Date.now(), pct: pct, correct: correct, total: total, passed: passed });
    if(s.exam.best === null || pct > s.exam.best) s.exam.best = pct;
    markDay(); saveState();
    track('evaluacion_practica_terminada', { curso: courseId, porcentaje: pct, aprobada_practica: passed });

    root.textContent = '';
    var head = el('section', { class: 'ac-card ac-card-end', 'aria-labelledby': 'acH' }, [
      el('p', { class: 'ac-kicker', text: 'Resultado de la práctica' }),
      el('h1', { class: 'ac-h1 ac-h1-sm', id: 'acH', 'data-focus': '', text: passed ? '¡Superaste la práctica!' : (pct >= 60 ? 'Todavía no, vas cerca' : 'Todavía no, sigue practicando') }),
      el('p', { class: 'ac-score', text: pct + ' %' }),
      el('p', { class: 'ac-text', text: 'Respondiste ' + correct + ' de ' + total + ' bien. Para superarla necesitas ' + CFG.passPct + ' %.' + (passed ? '' : ' Tus lecciones siguen completadas.') }),
      el('p', { class: 'ac-practice-tag', text: 'Es una práctica: no da insignia ni certificado.' })
    ]);
    root.appendChild(head);

    var topicsCard = el('section', { class: 'ac-card' }, [el('h2', { class: 'ac-h2 ac-h2-in', text: 'Por tema' })]);
    var weak = [];
    Object.keys(COURSE.topics).forEach(function(t){
      var b = byTopic[t]; if(!b) return;
      var p = Math.round(b.ok / b.n * 100), good = p >= CFG.passPct;
      if(!good) weak.push(t);
      topicsCard.appendChild(el('div', { class: 'ac-trow' }, [
        el('span', { class: 'ac-trow-n', text: COURSE.topics[t] }),
        el('span', { class: 'ac-trow-bar', 'aria-hidden': 'true' }, [el('span', { class: good ? 'is-good' : 'is-mid', style: 'width:' + p + '%' })]),
        el('span', { class: 'ac-trow-v', text: b.ok + ' de ' + b.n + (good ? ' · bien' : ' · repasar') })
      ]));
    });
    root.appendChild(topicsCard);

    if(weak.length){
      var rec = el('section', { class: 'ac-review' }, [
        el('p', { class: 'ac-eyebrow ac-eyebrow-amber', text: 'Te recomendamos' }),
        el('p', { class: 'ac-review-t', text: weak.length > 2 ? 'Repasa los temas marcados y vuelve a intentarlo.' : 'Repasar ' + weak.map(function(t){ return COURSE.topics[t].toLowerCase(); }).join(' y ') + ' y volver a intentarlo.' })
      ]);
      weak.forEach(function(t){
        var l = lessonOfTopic(t);
        var row = el('div', { class: 'ac-rec-row' }, [link(CB + '/repaso/' + t, 'Repasar mis errores', 'ac-btn ac-btn-outline')]);
        if(l) row.appendChild(link(CB + '/leccion/' + l.n, 'Ver la lección ' + l.n, 'ac-btn ac-btn-quiet'));
        rec.appendChild(el('p', { class: 'ac-rec-t', text: COURSE.topics[t] }));
        rec.appendChild(row);
      });
      root.appendChild(rec);
    }

    var wrongs = answers.filter(function(a){ return !a.ok; });
    if(wrongs.length){
      var det = el('details', { class: 'ac-details' }, [el('summary', { text: wrongs.length === 1 ? 'Ver la que fallaste' : 'Ver las ' + wrongs.length + ' que fallaste' })]);
      wrongs.forEach(function(a){
        det.appendChild(el('div', { class: 'ac-wrongq' }, [
          el('p', { class: 'ac-wq-q', text: a.item.q + (a.item.source ? '  ' + a.item.source : '') }),
          el('p', { class: 'ac-wq-a' }, ['Tu respuesta: ', el('span', { lang: 'en', text: a.text || '(sin respuesta)' })]),
          el('p', { class: 'ac-wq-a' }, [a.item.type === 'error' ? 'Debía ser: ' : 'Correcta: ', el('strong', { lang: 'en', text: a.right })]),
          a.item.why ? el('p', { class: 'ac-wq-w', text: a.item.why }) : null
        ]));
        revisionExtra(det.lastChild, a.item, a.text, a.right, 'practica_examen');
      });
      root.appendChild(det);
    }
    root.appendChild(el('div', { class: 'ac-nav ac-nav-col' }, [
      el('button', { type: 'button', class: 'ac-btn ac-btn-primary ac-btn-wide', text: 'Intentar otra práctica', onclick: function(){ viewPracticeExam(); } }),
      link(CB, 'Volver al curso', 'ac-btn ac-btn-outline ac-btn-wide')
    ]));
    focusMain();
  }


  /* ---- Evaluación OFICIAL (la corrige el servidor; da insignia) ---- */
  var DRAFT_KEY = (PRIMARY ? 'leo_academia_exam_draft_v1' : 'leo_academia_exam_draft_v1:' + courseId) + AC_SFX;     // un borrador por curso
  function toClientItem(p){
    // El navegador NO conoce la respuesta: estos campos son de relleno para dibujar la actividad. La nota la da el servidor.
    var it = { id: p.id, type: p.type, topic: p.topic, q: p.q, source: p.source, ex: p.ex };
    if(p.type === 'choice'){ it.options = p.options; it.answer = 0; }
    else if(p.type === 'error'){ it.options = p.options; it.wrong = 0; it.fix = ''; }
    else if(p.type === 'type'){ it.accepted = []; it.show = ''; }
    else if(p.type === 'order'){ it.tokens = p.tokens; }
    return it;
  }
  function answerFor(a){
    if(a.item.type === 'order') return (a.text || '').split(' ');
    return a.text || '';
  }
  function readDraft(){ try{ return JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); }catch(e){ return null; } }
  function writeDraft(d){ try{ if(d) localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); else localStorage.removeItem(DRAFT_KEY); }catch(e){} }

  function viewOfficialExam(){
    setTabs(null); setTitle('Evaluación del curso');
    stopAudio();
    root.textContent = '';
    var box = el('div', null, [el('a', { href: CB, class: 'ac-back', text: '← Curso' }), el('section', { class: 'ac-card' }, [el('p', { class: 'ac-text', text: 'Un momento...' })])]);
    root.appendChild(box);
    NUBE.examStatus().then(function(st){
      if(location.hash.indexOf('evaluacion') === -1) return;
      var dc = doneCount(), ready = dc === COURSE.lessons.length;
      root.textContent = '';
      if(!st || !st.ok){
        root.appendChild(el('div', null, [el('a', { href: CB, class: 'ac-back', text: '← Curso' }),
          el('section', { class: 'ac-card' }, [el('h1', { class: 'ac-h1 ac-h1-sm', 'data-focus': '', text: 'La evaluación no está disponible ahora' }), el('p', { class: 'ac-text', text: 'No pudimos conectar con tu cuenta. Revisa tu conexión e inténtalo de nuevo. Tu avance está a salvo.' }),
            el('button', { type: 'button', class: 'ac-btn ac-btn-primary', text: 'Reintentar', onclick: viewOfficialExam }), ' ', link(CB + '/practica', 'Hacer una práctica', 'ac-btn ac-btn-outline')])]));
        focusMain(); return;
      }
      var needed = Math.ceil(st.exam_size * st.pass_pct / 100);
      var intro = el('section', { class: 'ac-card', 'aria-labelledby': 'acH' }, [
        el('p', { class: 'ac-kicker', text: (PRIMARY ? 'Curso To be' : 'Curso ' + (COURSE.name || COURSE.title)) + ' · Evaluación final' }),
        el('h1', { class: 'ac-h1 ac-h1-sm', id: 'acH', 'data-focus': '', text: st.badge ? 'Ya conseguiste la insignia' : 'Evaluación del curso' }),
        st.badge ? el('p', { class: 'ac-text', text: 'Tu mejor resultado: ' + st.best_pct + ' %. Puedes repetirla cuando quieras para mejorarlo.' }) : el('p', { class: 'ac-text', text: 'Si la superas, ganas la insignia del curso.' }),
        el('ul', { class: 'ac-rules' }, [
          el('li', { text: st.exam_size + ' preguntas de los 5 temas del curso.' }),
          el('li', { text: 'Para superarla necesitas ' + st.pass_pct + ' %, es decir ' + needed + ' de ' + st.exam_size + '.' }),
          el('li', { text: 'No hay pistas ni explicaciones hasta el final.' }),
          el('li', { text: 'Puedes hacerla ' + st.attempts_left + (st.attempts_left === 1 ? ' vez' : ' veces') + ' más hoy.' }),
          el('li', { text: 'Si no la superas, no pierdes nada de lo que ya avanzaste.' })
        ]),
        ready ? null : el('p', { class: 'ac-hint', text: 'Aún no terminas las 5 lecciones. Puedes presentarla ahora si ya dominas el tema.' }),
        !st.can_take ? el('p', { class: 'ac-hint', text: 'La evaluación con insignia es para miembros. Puedes hacer la práctica sin límite.' }) : null,
        st.can_take && st.attempts_left < 1 ? el('p', { class: 'ac-hint', text: 'Hoy ya usaste tus intentos. Vuelve mañana; mientras tanto puedes repasar.' }) : null
      ]);
      var acts = el('div', { class: 'ac-nav ac-nav-col' }, [
        st.can_take && st.attempts_left > 0 ? el('button', { type: 'button', class: 'ac-btn ac-btn-primary ac-btn-wide', id: 'acStartOfficial', text: readDraft() ? 'Enviar mis respuestas guardadas' : 'Empezar la evaluación', onclick: startOfficial }) : null,
        link(CB + '/practica', 'Hacer una práctica sin nota', 'ac-btn ac-btn-outline ac-btn-wide'),
        link(CB, 'Volver al curso', 'ac-btn ac-btn-quiet ac-btn-wide')
      ]);
      root.appendChild(el('div', null, [el('a', { href: CB, class: 'ac-back', text: '← Curso' }), intro, acts]));
      focusMain();
    });

    function startOfficial(){
      var draft = readDraft();
      if(draft && draft.attempt){ submitOfficial(draft.attempt, draft.answers); return; }
      NUBE.examStart().then(function(r){
        if(!r || !r.ok){
          var msg = r && r.error === 'limit' ? 'Hoy ya usaste tus intentos. Vuelve mañana.' : (r && r.error === 'members' ? 'La evaluación con insignia es para miembros.' : 'No pudimos empezar la evaluación. Revisa tu conexión e inténtalo de nuevo.');
          var old = root.querySelector('.ac-fb-start'); if(old) old.remove();
          root.appendChild(el('p', { class: 'ac-hint ac-fb-start', role: 'alert', text: msg })); return;
        }
        runOfficial(r);
      });
    }
    function runOfficial(r){
      var qs = r.items.map(toClientItem);
      root.textContent = '';
      var host = el('div');
      var shell = el('div', null, [
        el('div', { class: 'ac-top' }, [el('a', { href: CB, class: 'ac-exit', text: '← Salir' }), el('span', { class: 'ac-top-t', text: 'Evaluación del curso' })]),
        progressBar(0, 'Progreso de la evaluación'),
        el('p', { class: 'ac-step', 'aria-live': 'polite', text: 'Pregunta 1 de ' + qs.length }),
        host
      ]);
      root.appendChild(shell);
      track('evaluacion_oficial_iniciada', { curso: courseId });
      window.scrollTo(0, 0);
      runActivities(host, {
        items: qs, mode: 'exam',
        onProgress: function(pos, total){ var bar = shell.querySelector('.ac-bar span'); if(bar) bar.style.width = (pos / total * 100) + '%'; var st = shell.querySelector('.ac-step'); if(st) st.textContent = 'Pregunta ' + Math.min(pos + 1, total) + ' de ' + total; },
        onDone: function(res){
          var answers = {};
          oficialVisto = {};
          res.answers.forEach(function(a){ answers[a.item.id] = answerFor(a); oficialVisto[a.item.id] = { item: a.item, text: a.text }; });
          writeDraft({ attempt: r.attempt_id, answers: answers });   // si se corta la conexión, no se pierde lo respondido
          submitOfficial(r.attempt_id, answers);
        }
      });
    }
    function submitOfficial(attempt, answers){
      root.textContent = '';
      root.appendChild(el('section', { class: 'ac-card ac-card-end' }, [el('p', { class: 'ac-text', role: 'status', text: 'Corrigiendo tu evaluación...' })]));
      NUBE.examSubmit(attempt, answers).then(function(res){
        if(res && res.ok){ writeDraft(null); showOfficialResult(res); return; }
        if(res && (res.error === 'already_submitted' || res.error === 'attempt' || res.error === 'expired')){ writeDraft(null); viewOfficialExam(); return; }
        root.textContent = '';
        root.appendChild(el('section', { class: 'ac-card ac-card-end' }, [
          el('h1', { class: 'ac-h1 ac-h1-sm', 'data-focus': '', text: 'No pudimos enviar tus respuestas' }),
          el('p', { class: 'ac-text', text: 'Tus respuestas están guardadas en este dispositivo. Revisa tu conexión y vuelve a intentarlo.' }),
          el('button', { type: 'button', class: 'ac-btn ac-btn-primary ac-btn-wide', text: 'Reintentar', onclick: function(){ submitOfficial(attempt, answers); } })
        ]));
        focusMain();
      });
    }
  }
  var oficialVisto = {};   // pregunta y respuesta del alumno de la última evaluación oficial entregada (para la revisión)
  function showOfficialResult(res){
    setTabs(null);
    var s = loadState();
    markDay(); saveState();
    track('evaluacion_oficial_terminada', { curso: courseId, porcentaje: res.score_pct, aprobada: !!res.passed });
    if(res.passed) track('evaluacion_oficial_aprobada', { curso: courseId, acceso: acceso(), gratis: (GRATIS || !!DEMO) ? 1 : 0, porcentaje: res.score_pct });
    root.textContent = '';
    root.appendChild(el('section', { class: 'ac-card ac-card-end', 'aria-labelledby': 'acH' }, [
      el('p', { class: 'ac-kicker', text: 'Resultado de la evaluación' }),
      el('h1', { class: 'ac-h1 ac-h1-sm', id: 'acH', 'data-focus': '', text: res.passed ? '¡Superaste el curso!' : (res.score_pct >= 60 ? 'Todavía no, vas cerca' : 'Todavía no, sigue practicando') }),
      el('p', { class: 'ac-score', text: res.score_pct + ' %' }),
      el('p', { class: 'ac-text', text: 'Respondiste ' + res.correct + ' de ' + res.total + ' bien. Para superarla necesitas ' + res.pass_pct + ' %.' + (res.passed ? '' : ' Tus lecciones siguen completadas.') }),
      res.passed ? el('p', { class: 'ac-badge-won', role: 'status', text: 'Insignia conseguida: ' + (PRIMARY ? 'Domina el verbo TO BE' : COURSE.title) }) : null
    ]));
    var weak = [];
    var topicsCard = el('section', { class: 'ac-card' }, [el('h2', { class: 'ac-h2 ac-h2-in', text: 'Por tema' })]);
    Object.keys(COURSE.topics).forEach(function(t){
      var b = res.per_topic && res.per_topic[t]; if(!b) return;
      var p = Math.round(b.ok / b.n * 100), good = p >= res.pass_pct;
      if(!good) weak.push(t);
      topicsCard.appendChild(el('div', { class: 'ac-trow' }, [
        el('span', { class: 'ac-trow-n', text: COURSE.topics[t] }),
        el('span', { class: 'ac-trow-bar', 'aria-hidden': 'true' }, [el('span', { class: good ? 'is-good' : 'is-mid', style: 'width:' + p + '%' })]),
        el('span', { class: 'ac-trow-v', text: b.ok + ' de ' + b.n + (good ? ' · bien' : ' · repasar') })
      ]));
    });
    root.appendChild(topicsCard);
    if(weak.length && !res.passed){
      var rec = el('section', { class: 'ac-review' }, [
        el('p', { class: 'ac-eyebrow ac-eyebrow-amber', text: 'Te recomendamos' }),
        el('p', { class: 'ac-review-t', text: weak.length > 2 ? 'Repasa las lecciones marcadas y vuelve a intentarlo.' : 'Repasar ' + weak.map(function(t){ return COURSE.topics[t].toLowerCase(); }).join(' y ') + ' y volver a intentarlo.' })
      ]);
      weak.forEach(function(t){
        var l = lessonOfTopic(t);
        if(l){ rec.appendChild(el('p', { class: 'ac-rec-t', text: COURSE.topics[t] })); rec.appendChild(el('div', { class: 'ac-rec-row' }, [link(CB + '/leccion/' + l.n + '?volver=' + encodeURIComponent(CB + '/evaluacion'), 'Ver la lección ' + l.n, 'ac-btn ac-btn-outline')])); }
      });
      root.appendChild(rec);
    }
    var wrongs = res.review || [];
    if(wrongs.length){
      var det = el('details', { class: 'ac-details' }, [el('summary', { text: wrongs.length === 1 ? 'Ver la que fallaste' : 'Ver las ' + wrongs.length + ' que fallaste' })]);
      wrongs.forEach(function(a){
        var v = oficialVisto[a.id] || null;
        det.appendChild(el('div', { class: 'ac-wrongq' }, [
          el('p', { class: 'ac-wq-a' }, [el('span', { text: COURSE.topics[a.topic] || '' })]),
          v && v.item.q ? el('p', { class: 'ac-wq-q', text: v.item.q + (v.item.source ? '  ' + v.item.source : '') }) : null,
          v ? el('p', { class: 'ac-wq-a' }, ['Tu respuesta: ', el('span', { lang: 'en', text: v.text || '(sin respuesta)' })]) : null,
          el('p', { class: 'ac-wq-a' }, ['Correcta: ', el('strong', { lang: 'en', text: a.right || '' })]),
          a.why ? el('p', { class: 'ac-wq-w', text: a.why }) : null
        ]));
        if(v) revisionExtra(det.lastChild, Object.assign({}, v.item, { topic: a.topic, why: a.why || '' }), v.text, a.right, 'evaluacion');
      });
      root.appendChild(det);
    }
    /* Cuenta gratis que termina un curso gratis: el siguiente paso honesto es la ruta completa con la membresía (una sola invitación).
       Si hay otro curso gratis visible que todavía no terminó, se menciona sin cambiar el orden de la ruta. */
    if(OPEN_FREE && res.passed){
      var otrosG = gratisVisibles().filter(function(n){ return n !== NAME; });
      var sigTxt = courseId === 'to-be' ? 'Tu ruta sigue con Pronombres personales y llega hasta conversar. ' : 'Tu ruta completa tiene ' + Object.keys(SHELL.apps).filter(function(k){ return SHELL.apps[k].primary || SHELL.apps[k].visible(); }).length + ' cursos, de cero a conversar. ';
      root.appendChild(el('section', { class: 'ac-card ac-next-step' }, [
        el('p', { class: 'ac-eyebrow', text: 'Tu siguiente paso' }),
        el('h2', { class: 'ac-h2 ac-h2-in', text: 'Terminaste ' + NAME + ' con el Profe Leo' }),
        el('p', { class: 'ac-text', text: sigTxt + (otrosG.length ? 'Con tu cuenta gratis también tienes ' + otrosG.join(' y ') + '. ' : '') + 'Con la membresía tienes todos los cursos, la práctica sin límites, acceso a Riso AI y tu progreso guardado, por $2 USD al mes.' }),
        risoLinea('final_gratis'),
        el('a', { href: PAY_URL, class: 'ac-btn ac-btn-primary ac-btn-wide', text: 'Seguir mi ruta con la membresía' })
      ]));
      /* 30-nov: el otro curso gratis, a un toque (si todavía no tiene sus lecciones completas) */
      var otroG = null;
      try{ Object.keys(SHELL.apps).some(function(id){ if(id === courseId) return false; var ap = SHELL.apps[id]; if(!ap || !(ap.primary || ap.visible())) return false; var v = ap.view(); if(v.gratis && v.done < v.total){ otroG = v; return true; } return false; }); }catch(e){}
      root.appendChild(el('div', { class: 'ac-nav ac-nav-col' }, [
        otroG ? el('a', { href: '#/curso/' + otroG.id, class: 'ac-btn ac-btn-outline ac-btn-wide', 'data-otro-gratis': otroG.id, onclick: function(){ track('otro_curso_gratis', { curso: otroG.id, desde_curso: courseId }); } }, [(otroG.done ? 'Seguir ' : 'Hacer gratis ') + otroG.name]) : null,
        el('a', { href: '#/logros', class: 'ac-btn ac-btn-outline ac-btn-wide', text: 'Ver mi insignia' }),
        link(CB, 'Volver al curso', 'ac-btn ac-btn-quiet ac-btn-wide')
      ]));
      focusMain();
      return;
    }
    /* Miembro que aprueba: el siguiente curso de la ruta, para que el final del curso no sea un callejón sin salida. */
    var sig = null;
    if(res.passed && mode === 'member' && !OPEN_FREE){
      var ord = Object.keys(SHELL.apps), at = ord.indexOf(courseId);
      for(var oi = at + 1; at >= 0 && oi < ord.length; oi++){ var ap = SHELL.apps[ord[oi]]; try{ if(ap && ap.visible()){ sig = ord[oi]; break; } }catch(_){ } }
    }
    if(sig){
      root.appendChild(el('section', { class: 'ac-card ac-next-step' }, [
        el('p', { class: 'ac-eyebrow', text: 'Tu siguiente paso' }),
        el('h2', { class: 'ac-h2 ac-h2-in', text: 'Sigue con ' + ((ACADEMIA.courses[sig] || {}).title || 'el próximo curso') }),
        el('p', { class: 'ac-text', text: 'Ya dominas ' + NAME + '. El próximo curso de tu ruta se apoya en lo que acabas de aprender.' }),
        el('a', { href: '#/curso/' + sig, class: 'ac-btn ac-btn-primary ac-btn-wide', text: 'Empezar el siguiente curso' })
      ]));
    }
    root.appendChild(el('div', { class: 'ac-nav ac-nav-col' }, [
      el('a', { href: '#/logros', class: 'ac-btn ' + (sig ? 'ac-btn-outline' : 'ac-btn-primary') + ' ac-btn-wide', text: res.passed ? 'Ver mi insignia' : 'Ver mis logros' }),
      res.passed && NUBE && NUBE.ready ? el('a', { href: 'constancia.html?curso=' + encodeURIComponent(courseId), class: 'ac-btn ac-btn-outline ac-btn-wide ac-constancia', onclick: function(){ track('constancia_desde_examen', { curso: courseId }); }, text: 'Descargar mi constancia' }) : null,
      link(CB, 'Volver al curso', 'ac-btn ac-btn-outline ac-btn-wide')
    ]));
    // 7 dic 2026: al aprobar, una invitación opcional a alguien que también esté aprendiendo (sin recompensas; el texto no
    // incluye la calificación ni datos del alumno). El enlace lleva su origen para medir recomendaciones en el informe.
    if (res.passed) {
      var inv = 'Estoy aprendiendo inglés con Inglés con Leo: todo explicado en español y con práctica gratis cada día. Por si te sirve: https://inglesconleo.com/practica.html?utm_source=compartido&utm_medium=alumno&utm_campaign=invitacion';
      root.appendChild(el('p', { class: 'ac-text ac-invita' }, [
        document.createTextNode('¿Conoces a alguien que también esté aprendiendo inglés? '),
        el('a', { href: 'https://wa.me/?text=' + encodeURIComponent(inv), target: '_blank', rel: 'noopener', onclick: function(){ track('invitacion_amigo', { desde: 'examen' }); }, text: 'Invítalo a practicar gratis' })
      ]));
    }
    focusMain();
  }

  /* Estadisticas e insignia de este curso, para Mis logros. */
  function logrosBlock(many){
    var s = loadState(), dc = doneCount(), out = [];
    if(many) out.push(el('h2', { class: 'ac-h2', text: COURSE.title }));
    out.push(el('div', { class: 'ac-stats' }, [
      el('div', { class: 'ac-stat' }, [el('strong', { text: dc + ' de ' + COURSE.lessons.length }), el('span', { text: 'lecciones de ' + NAME })]),
      el('div', { class: 'ac-stat' }, [el('strong', { text: s.exam.best !== null ? s.exam.best + ' %' : 'Sin hacer' }), el('span', { text: 'mejor práctica' })]),
      el('div', { class: 'ac-stat' }, [el('strong', { text: String(streak()) }), el('span', { text: streak() === 1 ? 'día seguido' : 'días seguidos' })])
    ]));
    var badgeCard = el('section', { class: 'ac-card', id: 'acBadge' + (PRIMARY ? '' : '-' + courseId) }, [
      el('h2', { class: 'ac-h2 ac-h2-in', text: 'Insignia del curso ' + NAME }),
      el('p', { class: 'ac-text', id: 'acBadgeT' + (PRIMARY ? '' : '-' + courseId), text: NUBE && NUBE.ready ? 'Se entrega al superar la evaluación del curso. Demuestra lo que aprendiste.' : 'Se entrega al aprobar la evaluación oficial del curso, que se corrige en el servidor. En el piloto la evaluación es de práctica, así que todavía no se entrega ninguna insignia.' }),
      many ? null : el('p', { class: 'ac-text', text: 'Cuando haya más cursos aparecerán aquí sus insignias. Las insignias no equivalen a un nivel oficial.' })
    ]);
    out.push(badgeCard);
    if(NUBE && NUBE.ready){
      NUBE.badge().then(function(b){
        var t = document.getElementById('acBadgeT' + (PRIMARY ? '' : '-' + courseId)); if(!t || !b) return;
        t.textContent = 'Conseguida: ' + COURSE.title + ', con ' + b.score_pct + ' %.'; t.className = 'ac-text ac-badge-won';
        // Constancia de finalización (constancia.html): la misma insignia, ahora descargable en PDF y verificable si el alumno quiere.
        if(t.parentNode && !t.parentNode.querySelector('.ac-constancia')){
          t.parentNode.appendChild(el('a', { href: 'constancia.html?curso=' + encodeURIComponent(courseId), class: 'ac-btn ac-btn-outline ac-constancia', text: 'Descargar mi constancia' }));
        }
      });
    }
    return out;
  }

  /* ---- Mis logros ---- */
  function viewLogros(){
    setTabs('logros'); setTitle('Mis logros');
    var apps = [api].concat(otherOpenApps()), many = apps.length > 1;
    root.textContent = '';
    root.appendChild(el('div', { class: 'ac-head' }, [el('p', { class: 'ac-eyebrow', text: 'Miembros' }), el('h1', { class: 'ac-h1', 'data-focus': '', text: 'Mis logros' })]));
    root.appendChild(pilotBanner());
    if(NUBE && NUBE.ready){
      var sum = el('p', { class: 'ac-badge-summary' }); sum.style.display = 'none'; root.appendChild(sum);
      Promise.all(apps.map(function(a){ return a.badgeInfo(); })).then(function(list){
        if(!sum.isConnected) return;
        var won = list.filter(function(x){ return x && x.badge; });
        sum.textContent = won.length
          ? '\uD83C\uDFC5 Tus insignias: ' + won.map(function(x){ return x.name; }).join(' · ')
          : '\uD83C\uDFC5 Aprueba la evaluación de un curso y ganarás tu primera insignia.';
        sum.className = 'ac-badge-summary' + (won.length ? ' is-won' : ''); sum.style.display = '';
      });
    }
    apps.forEach(function(a){ a.logrosBlock(many).forEach(function(n){ root.appendChild(n); }); });
    if(NUBE && NUBE.ready){
      var sinSesion = typeof AcademiaNube !== 'undefined' && AcademiaNube.red && AcademiaNube.red.estado().sesion === 'perdida';
      root.appendChild(el('p', { class: 'ac-hero-meta ac-sync', id: 'acSync', text: sinSesion ? 'Inicia sesión para sincronizar tu avance; mientras tanto se guarda en este dispositivo.' : (NUBE.online ? 'Tu avance se guarda en tu cuenta y lo ves en cualquier dispositivo.' : 'Sin conexión: tu avance se guardará en tu cuenta al volver.') }));
    }
    var reset = el('div', { class: 'ac-reset' });
    function drawReset(confirm){
      reset.textContent = '';
      if(!confirm){ reset.appendChild(el('button', { type: 'button', class: 'ac-link', text: 'Borrar mi avance de prueba', onclick: function(){ drawReset(true); } })); }
      else {
        reset.appendChild(el('span', { class: 'ac-hero-meta', text: '¿Seguro? Se borra el avance de este navegador.' }));
        reset.appendChild(el('button', { type: 'button', class: 'ac-btn ac-btn-outline', text: 'Sí, borrar', onclick: function(){ resetState(); viewLogros(); } }));
        reset.appendChild(el('button', { type: 'button', class: 'ac-btn ac-btn-quiet', text: 'Cancelar', onclick: function(){ drawReset(false); } }));
      }
    }
    drawReset(false);
    root.appendChild(reset);
    focusMain();
  }


  /* ---------------- Cuenta gratis y visitantes: presentacion + una demostracion ---------------- */
  var DEMO = COURSE.demo;
  /* Curso gratis con una cuenta registrada (hoy TO BE; Pasado simple al lanzarlo). Solo PRESENTACIÓN para quien todavía no tiene
     sesión: el permiso real lo da el servidor (academia_courses.members_only, academia_access.open / free_course). */
  var GRATIS = !!COURSE.gratis;
  /* Nombres de los cursos gratis que el alumno puede ver hoy, en el orden de la ruta («TO BE» o «TO BE y Pasado simple»). */
  function gratisVisibles(){
    var out = [];
    try{ Object.keys(SHELL.apps).forEach(function(k){ var a = SHELL.apps[k]; if(a.gratis && (a.primary || a.visible())) out.push(a.view().name || a.title); }); }catch(e){}
    return out.length ? out : ['TO BE'];
  }
  function gratisFrase(){
    var g = gratisVisibles();
    return g.length > 1 ? 'Los cursos gratis de la academia son ' + g.slice(0, -1).join(', ') + ' y ' + g[g.length - 1] + ': puedes hacerlos completos con tu cuenta.'
      : 'El curso gratis de la academia es ' + g[0] + ': puedes hacerlo completo con tu cuenta.';
  }
  var SALE_TEXT = '¡Muy bien! Ya empezaste a utilizar AM, IS y ARE. Continúa con afirmaciones, negaciones y preguntas. Completa el curso TO BE, practica sin límites y consigue tu primera insignia con Inglés con Leo. Desbloquea la academia por $2 USD al mes.';
  var PAY_URL = 'miembros.html?pagar=1';
  function msgCard(title, text, actions){
    setTabs('ruta'); root.textContent = '';
    root.appendChild(el('section', { class: 'ac-card' }, [el('h1', { class: 'ac-h1 ac-h1-sm', 'data-focus': '', text: title }), el('p', { class: 'ac-text', role: 'status', text: text })].concat(actions || [])));
    focusMain();
  }
  /* ---- Portada del curso (Fase 6): un solo componente para TODOS los cursos y estados ----
     Título, objetivo, insignia, Profe Leo, datos reales del curso (contados del contenido, nada inventado), progreso
     y UNA acción principal según el estado real del alumno. La ruta de lecciones va debajo, con jerarquía secundaria. */
  function courseFacts(){
    var min = 0, voces = 0, ej = 0;
    COURSE.lessons.forEach(function(l){ min += l.minutes || 0; (l.screens || []).forEach(function(sc){ if(sc.audio) voces++; }); ej += (l.activities || l.activityIds || []).length; });
    /* Curso protegido: el repositorio solo trae el esqueleto (sin pantallas). Sus cifras reales vienen del esqueleto:
       ejercicios = activityIds y explicaciones grabadas por el Profe Leo = vocesLeo. Nunca se inventan. */
    if(!voces && COURSE.vocesLeo) voces = COURSE.vocesLeo;
    return { n: COURSE.lessons.length, min: min, voces: voces, ej: ej };
  }
  function courseStage(){
    /* Fase 8: «Curso N de M» cuenta solo los cursos que el alumno puede ver (un curso oculto, como Pasado simple antes de su lanzamiento, no suma) */
    var ids = Object.keys(SHELL.apps).filter(function(k){ var a = SHELL.apps[k]; return k === courseId || a.primary || a.visible(); }), i = ids.indexOf(courseId);   // orden de la ruta (TO BE primero), el mismo de Mi ruta
    var ST = (window.K && K.STAGES) ? K.STAGES : null, sg = null;
    if(ST && i >= 0) ST.forEach(function(x){ if(i >= x.from && i < x.to) sg = x; });
    return { i: i, n: ids.length, sg: sg };
  }
  function isFreeCourse(){ return ACC && ACC.ok ? !!ACC.free_course : (GRATIS || !!DEMO); }
  /* Fase 7: cómo le fue en TO BE (el curso gratis) a quien mira un curso de miembros: 2 aprobado, 1 lecciones completas, 0 aún no.
     Solo cambia el texto de la portada para que el siguiente paso tenga sentido; no toca permisos ni progreso. */
  function tobeHecho(){
    try{ if(courseId === 'to-be') return 0; var t = SHELL.apps['to-be']; if(!t) return 0; var v = t.view();
      if(v.examBest !== null && v.examBest !== undefined && v.examBest >= v.passPct) return 2; return v.done >= v.total ? 1 : 0; }catch(e){ return 0; }
  }
  /* El siguiente paso real de la ruta después de TO BE: el primer curso visible, en el orden de la ruta, con lecciones por hacer.
     Solo ESE curso dice «Este es tu siguiente curso»; los demás cursos de miembros no lo dicen. */
  function siguienteTrasTobe(){
    try{ var ids = Object.keys(SHELL.apps);
      for(var i = 0; i < ids.length; i++){ var a = SHELL.apps[ids[i]]; if(ids[i] === 'to-be' || !(a.primary || a.visible())) continue; var v = a.view(); if(v.done < v.total) return { id: ids[i], title: v.title }; }
    }catch(e){} return null;
  }
  /* Riso, beneficio principal de la membresía (estrategia del 30-nov): visible en portadas, pantallas de conversión y al terminar
     un curso gratis. El Profe Leo enseña; Riso complementa. Lleva a la demostración preparada (riso-demo.html), nunca al chat. */
  function risoLinea(origen){
    var free = isFreeCourse();
    return el('a', { href: 'riso-demo.html?origen=' + origen + '_' + courseId, class: 'ac-riso-line', 'data-riso-demo-link': origen, onclick: function(){ track('riso_demo_clic', { curso: courseId, origen: origen, acceso: acceso() }); } }, [
      el('img', { src: 'riso/img/riso-neutro.webp', alt: '', width: '36', height: '43', loading: 'lazy', class: 'ac-riso-img' }),
      el('span', null, [el('strong', { text: 'Conoce Riso AI' }),
        el('small', { text: (free ? 'Tu asistente de inglés con inteligencia artificial. Con la membresía entiende tus errores y recibe explicaciones personalizadas.' : 'Tu asistente de inglés con inteligencia artificial, incluido en la membresía: entiende tus errores y recibe explicaciones personalizadas.') + ' Mira una demostración.' })])
    ]);
  }
  function coverCta(){
    var free = isFreeCourse();
    if(mode === 'member'){
      var nl = nextLesson(), r = pendingResume(), t = r || nl, dc = doneCount();
      /* 16 dic 2026: «¿Ya lo sabes? Haz la evaluación». Quien no ha empezado el curso ni lo ha evaluado puede ir directo a la
         evaluación (ya se podía, pero no estaba a la vista): no se obliga a nadie a repetir lo que ya domina. Si la aprueba, gana la
         insignia como cualquiera; si no, el curso le muestra por dónde empezar. */
      var sinEval = dc === 0 && !r && loadState().exam.best === null;
      if(t) return { href: CB + '/leccion/' + t.n, text: (!r && dc === 0) ? (OPEN_FREE ? 'Empezar curso gratis' : 'Empezar curso') : 'Continuar curso',
        sub: 'Lección ' + t.n + ': ' + t.title + (r ? ' · la dejaste a medias' : ''), alt: sinEval ? { href: CB + '/evaluacion', text: '¿Ya lo sabes? Haz la evaluación', yaLoSe: true } : null };
      return { href: CB + '/evaluacion', text: 'Hacer la evaluación final', sub: 'Terminaste las ' + COURSE.lessons.length + ' lecciones' };
    }
    if(mode === 'anon' && free) return { href: 'miembros.html?modo=registro&volver=' + encodeURIComponent('academia.html?curso=' + courseId + '&empezar=1'), text: 'Empezar curso gratis',
      sub: 'Solo necesitas tu cuenta gratis', alt: { href: 'miembros.html?volver=' + encodeURIComponent('academia.html?curso=' + courseId + '&empezar=1'), text: 'Ya tengo cuenta: iniciar sesión' } };
    if((mode === 'anon' || mode === 'free') && !free){
      var th = mode === 'free' ? tobeHecho() : 0, sig = th ? siguienteTrasTobe() : null, esSig = !!(sig && sig.id === courseId);
      var gl = gratisVisibles();
      var otro = sig && !esSig ? { href: '#/curso/' + sig.id, text: 'Tu siguiente curso es ' + sig.title } : null;
      return { href: PAY_URL, text: 'Desbloquear mi academia',
        sub: (th === 2 && esSig ? 'Ya aprobaste TO BE. Este es tu siguiente curso, incluido en la membresía de $2 USD al mes.' : 'Este curso es para miembros: incluido en la membresía de $2 USD al mes.')
          + (gl.length > 1 ? ' Con tu cuenta tienes gratis ' + gl.slice(0, -1).join(', ') + ' y ' + gl[gl.length - 1] + '.' : ''),
        alt: th === 1 ? { href: '#/curso/to-be/evaluacion', text: 'Hacer la evaluación de TO BE' } : otro ? otro : th === 2 ? { href: '#/curso/to-be', text: 'Repasar TO BE' } : { href: '#/', text: 'Ver los cursos gratis' },
        tobe: th, esSig: esSig, otro: !!otro };
    }
    return null;                                      // pendiente, sin conexión o demo: lo resuelve la tarjeta de abajo
  }
  function courseCover(o){
    o = o || {};
    var f = courseFacts(), st = courseStage(), free = isFreeCourse(), dc = doneCount(), pct = dc / f.n * 100, cta = coverCta();
    var started = mode === 'member' && (dc > 0 || !!pendingResume());
    var art = el('div', { class: 'ac-cover-art', 'aria-hidden': 'true' });
    var stageTag = null;
    function fillArt(){ try{ if(window.K && K.emblem){ st = courseStage(); art.innerHTML = K.px ? K.px(K.emblem(courseId, { shape: st.sg ? st.sg.shape : 'circle', size: 132 })) : K.emblem(courseId, { size: 132 });
      if(stageTag && st.sg) stageTag.textContent = 'Curso ' + (st.i + 1) + ' de ' + st.n + ' · ' + st.sg.t; return true; } }catch(e){} return false; }
    var tags = [];
    if(free) tags.push(el('span', { class: 'ac-cover-tag is-free', text: 'Curso gratis' }));
    else tags.push(el('span', { class: 'ac-cover-tag', text: mode === 'member' ? 'Incluido en tu membresía' : 'Membresía' }));
    if(st.i >= 0){ stageTag = el('span', { class: 'ac-cover-tag is-soft', text: 'Curso ' + (st.i + 1) + ' de ' + st.n + (st.sg ? ' · ' + st.sg.t : '') }); tags.push(stageTag); }
    if(!fillArt()){ var tr = 0; (function wait(){ if(fillArt() || ++tr > 40) return; setTimeout(wait, 100); })(); }
    var L = function(t){ return el('span', { class: 'ac-cover-long', text: t }); };      // parte que se oculta en el teléfono (chips cortos)
    var facts = el('ul', { class: 'ac-cover-facts', 'aria-label': 'Qué incluye' }, [
      el('li', null, [el('strong', { text: String(f.n) }), ' lecciones', L(' interactivas')]),
      f.voces ? el('li', null, [el('strong', { text: String(f.voces) }), ' explicaciones', L(' del Profe Leo')]) : el('li', null, ['Explicaciones del ', el('strong', { text: 'Profe Leo' })]),
      el('li', null, [el('strong', { text: String(f.ej) }), ' ejercicios', L(' corregidos')]),
      el('li', null, ['Evaluación', L(' final'), ' e ', el('strong', { text: 'insignia' })])
    ]);
    var leo = el('div', { class: 'ac-cover-leo' }, [
      el('img', { src: 'v2/leo/leo-profe.webp', alt: '', width: '40', height: '40', decoding: 'async', class: 'ac-cover-leo-img' }),
      el('span', null, [el('strong', { text: 'Con el Profe Leo' }), el('small', { text: (f.voces ? 'Te explica cada paso con su voz' : 'Paso a paso con el Profe Leo') + ' · unos ' + f.min + ' min' })])
    ]);
    var main = el('div', { class: 'ac-cover-main' }, [
      el('div', { class: 'ac-cover-tags' }, tags),
      el(o.h1 ? 'h1' : 'h2', { class: 'ac-cover-h', 'data-focus': o.h1 ? '' : null, text: COURSE.title }),
      el('p', { class: 'ac-cover-goal' + (COURSE.tagline ? ' is-full' : ''), text: COURSE.goal }),
      COURSE.tagline ? el('p', { class: 'ac-cover-goal is-short', text: COURSE.tagline }) : null   // teléfono: la versión corta, para que se vea el comienzo de la ruta
    ]);
    var box = el('section', { class: 'ac-cover', 'aria-label': 'Curso ' + COURSE.title }, [main, art]);
    var foot = el('div', { class: 'ac-cover-foot' });
    if(started){
      foot.appendChild(el('div', { class: 'ac-hero-row' }, [el('span', { text: 'Lecciones completadas: ' + dc + ' de ' + f.n }), el('strong', { text: Math.round(pct) + ' %' })]));
      foot.appendChild(progressBar(pct, 'Avance del curso'));
    }
    if(cta){
      var a = el('a', { href: cta.href, class: 'ac-btn ac-btn-primary ac-btn-wide ac-btn-xl ac-cta-hero', text: cta.text });
      foot.appendChild(a);
      var subP = cta.sub ? el('p', { class: 'ac-cover-sub', text: cta.sub }) : null, altA = cta.alt ? link(cta.alt.href, cta.alt.text, 'ac-cover-alt') : null;
      if(subP) foot.appendChild(subP);
      if(altA) foot.appendChild(altA);
      if(altA && cta.alt.yaLoSe){ altA.setAttribute('data-ya-lo-se', ''); altA.addEventListener('click', function(){ track('ya_lo_se', { curso: courseId }); }); }
      /* Fase 7: la insignia de TO BE la confirma el servidor (asíncrono); si ya la tiene, el texto lo reconoce */
      if(cta.tobe === 1 && altA && SHELL.apps['to-be']){
        SHELL.apps['to-be'].badge().then(function(b){ if(!b) return;
          var sig = siguienteTrasTobe();
          if(sig && sig.id !== courseId){ altA.textContent = 'Tu siguiente curso es ' + sig.title; altA.setAttribute('href', '#/curso/' + sig.id); return; }
          altA.textContent = 'Repasar TO BE'; altA.setAttribute('href', '#/curso/to-be');
          if(subP && sig) subP.textContent = 'Ya aprobaste TO BE. Este es tu siguiente curso, incluido en la membresía de $2 USD al mes.';
        }).catch(function(){});
      }
    }
    box.appendChild(el('div', { class: 'ac-cover-more' }, [facts, leo]));
    if(mode === 'anon' || mode === 'free' || OPEN_FREE) foot.appendChild(risoLinea('portada'));
    box.appendChild(foot);
    box.__cta = cta;
    return box;
  }
  function lessonRoute(opts){
    opts = opts || {};
    var s = loadState(), nl = opts.open ? nextLesson() : null;
    var sec = el('section', { class: 'ac-route', 'aria-labelledby': 'acRouteH' }, [el('h2', { class: 'ac-route-h', id: 'acRouteH', text: 'Ruta del curso' })]);
    var ol = el('ol', { class: 'ac-lessons' });
    COURSE.lessons.forEach(function(l){
      var st = opts.open ? (s.lessons[l.id] || {}) : {};
      var done = !!st.done, isNext = nl && nl.id === l.id, resume = opts.open && hasProgress(s.resume[l.id]);
      var sub = done ? 'Completada' + (st.firstOk !== undefined ? ' · ' + st.firstOk + ' de ' + st.total + ' a la primera' : '') : (resume ? 'La dejaste a medias · sigue donde ibas' : l.minutes + ' min · ' + l.summary);
      var mark = el('span', { class: 'ac-ln' + (done ? ' is-done' : (isNext ? ' is-now' : '')), 'aria-hidden': 'true', text: done ? '✓' : String(l.n) });
      var inner = [mark, el('span', { class: 'ac-lesson-b' }, [el('span', { class: 'ac-lesson-t', text: l.title }), el('span', { class: 'ac-lesson-s', text: sub })])];
      if(opts.open) inner.push(el('span', { class: 'ac-course-go', 'aria-hidden': 'true', text: done ? 'Repasar' : (resume ? 'Seguir' : '›') }));
      ol.appendChild(el('li', { class: 'ac-lesson' + (isNext ? ' is-next' : '') }, [opts.open ? el('a', { href: CB + '/leccion/' + l.n, class: 'ac-lesson-a' }, inner) : el('div', { class: 'ac-lesson-a' }, inner)]));
    });
    var best = opts.open ? s.exam.best : null, ready = opts.open && doneCount() === COURSE.lessons.length;
    var examInner = [
      el('span', { class: 'ac-ln ac-ln-exam' + (best !== null && best >= CFG.passPct ? ' is-done' : ''), 'aria-hidden': 'true', text: best !== null && best >= CFG.passPct ? '✓' : '★' }),
      /* 30-nov: con la cuenta conectada la evaluación es la real (da la insignia). «(práctica)» queda solo para el piloto local sin nube.
         La insignia reconoce el curso; no es un certificado oficial de nivel. */
      el('span', { class: 'ac-lesson-b' }, [el('span', { class: 'ac-lesson-t', text: opts.open && !NUBE ? 'Evaluación final (práctica)' : 'Evaluación final' }),
        el('span', { class: 'ac-lesson-s', text: !opts.open ? 'Apruébala y gana la insignia del curso.'
          : !NUBE ? (ready ? (best !== null ? 'Mejor práctica: ' + best + ' %' : CFG.examSize + ' preguntas · práctica, no certifica') : 'Se recomienda al terminar las lecciones. Puedes presentarla antes.')
          : best !== null ? 'Mejor resultado: ' + best + ' %' + (best >= CFG.passPct ? ' · insignia ganada' : ' · apruébala con ' + CFG.passPct + ' % y gana la insignia')
          : (ready ? CFG.examSize + ' preguntas · apruébala y gana la insignia del curso (no es un certificado oficial de nivel)' : 'Se recomienda al terminar las lecciones. Puedes presentarla antes.') })])
    ];
    if(opts.open) examInner.push(el('span', { class: 'ac-course-go', 'aria-hidden': 'true', text: '›' }));
    ol.appendChild(el('li', { class: 'ac-lesson ac-lesson-exam' + (ready && best === null ? ' is-next' : '') }, [opts.open ? el('a', { href: CB + '/evaluacion', class: 'ac-lesson-a' }, examInner) : el('div', { class: 'ac-lesson-a' }, examInner)]));
    sec.appendChild(ol);
    return sec;
  }

  function viewPresentation(){
    setTabs('ruta'); setTitle('Academia');
    root.textContent = '';
    /* SEO: academia.html es una sola URL indexada; su H1 sigue siendo «Academia Inglés con Leo» (con estilo de antetítulo)
       y el nombre del curso va como H2 dentro de la portada. */
    /* UX 30-nov: la academia tiene su propia página principal (#/); la portada de cada curso vuelve a ella. */
    root.appendChild(el('nav', { class: 'ac-crumbs', 'aria-label': 'Estás en' }, [el('a', { href: '#/', class: 'ac-crumbs-a', text: 'Academia' }), el('span', { 'aria-hidden': 'true', text: ' › ' }), el('span', { text: NAME })]));
    root.appendChild(el('h1', { class: 'ac-eyebrow ac-cover-crumb', 'data-focus': '', text: 'Academia Inglés con Leo' }));
    var cover = courseCover({ h1: false });
    root.appendChild(cover);

    var box = el('section', { class: 'ac-card', 'aria-label': 'Cómo empezar' });
    if(cover.__cta){ box = null; }
    else if(!isFreeCourse() && (mode === 'anon' || mode === 'free')){
      /* Curso solo para miembros y sin prueba gratis: se ve el temario, pero para estudiarlo hace falta la membresia. */
      box.appendChild(el('h2', { class: 'ac-h2 ac-h2-in', text: 'Este curso es para miembros' }));
      box.appendChild(el('p', { class: 'ac-text', text: 'Está incluido en la membresía de $2 USD al mes. Aquí puedes ver el temario. ' + gratisFrase() }));
      box.appendChild(risoLinea('solo_miembros'));
      box.appendChild(link(PAY_URL, 'Desbloquear mi academia', 'ac-btn ac-btn-primary ac-btn-wide'));
      box.appendChild(link('#/', 'Ver los cursos gratis', 'ac-btn ac-btn-outline ac-btn-wide'));
    } else if(mode === 'anon'){
      box.appendChild(el('h2', { class: 'ac-h2 ac-h2-in', text: 'Haz el curso TO BE gratis' }));
      box.appendChild(el('p', { class: 'ac-text', text: 'Crea tu cuenta gratis y haz el curso completo: 5 lecciones cortas, la evaluación y tu primera insignia.' }));
      box.appendChild(el('a', { href: 'miembros.html?modo=registro&volver=' + encodeURIComponent('academia.html?curso=' + courseId + '&empezar=1'), class: 'ac-btn ac-btn-primary ac-btn-wide', text: 'Crear mi cuenta gratis' }));
    } else if(mode === 'free'){
      var d = ACC && ACC.demo ? ACC.demo : null, left = ACC && ACC.daily ? ACC.daily.remaining : null;
      if(d && d.available || (d && d.resumable)){
        box.appendChild(el('h2', { class: 'ac-h2 ac-h2-in', text: 'Prueba TO BE gratis' }));
        box.appendChild(el('p', { class: 'ac-text', text: 'Una explicación y tres ejercicios. No gasta tus ejercicios gratis de cada día y solo se puede hacer una vez por cuenta.' }));
        trackOnce('demo_oferta_vista', { curso: courseId, origen: 'academia' }, courseId);
        box.appendChild(el('a', { href: CB + '/demo', class: 'ac-btn ac-btn-primary ac-btn-wide', text: 'Probar TO BE gratis', onclick: function(){ track('demo_clic', { curso: courseId, origen: 'academia' }); } }));
      } else if(d && d.used){
        box.appendChild(el('h2', { class: 'ac-h2 ac-h2-in', text: 'Ya hiciste tu prueba gratis' }));
        box.appendChild(el('p', { class: 'ac-text', text: 'Para seguir con las lecciones, la práctica sin límites, la evaluación y tu insignia, desbloquea la academia.' }));
      } else {
        box.appendChild(el('h2', { class: 'ac-h2 ac-h2-in', text: 'Tu prueba gratis está lista' }));
        box.appendChild(el('p', { class: 'ac-text', text: 'La prueba gratis no está disponible ahora. Puedes desbloquear la academia y practicar sin límites.' }));
      }
      box.appendChild(link(PAY_URL, 'Desbloquear mi academia', 'ac-btn ac-btn-' + ((d && (d.available || d.resumable)) ? 'outline' : 'primary') + ' ac-btn-wide'));
    } else if(mode === 'unknown' && typeof AcademiaNube !== 'undefined' && AcademiaNube.red && AcademiaNube.red.estado().sesion === 'perdida'){
      /* Fase 5: la sesión venció o se cerró. Reintentar no sirve: lo útil es volver a entrar (el avance sigue en este dispositivo). */
      box.appendChild(el('h2', { class: 'ac-h2 ac-h2-in', text: 'Tu sesión se cerró' }));
      box.appendChild(el('p', { class: 'ac-text', text: 'Entra de nuevo para seguir con tu academia. Tu avance sigue guardado en este dispositivo.' }));
      box.appendChild(el('a', { href: 'miembros.html?volver=' + encodeURIComponent('academia.html?curso=' + courseId), class: 'ac-btn ac-btn-primary ac-btn-wide', text: 'Iniciar sesión' }));
    } else if(mode === 'unknown'){
      box.appendChild(el('h2', { class: 'ac-h2 ac-h2-in', text: 'No pudimos conectar con tu cuenta' }));
      box.appendChild(el('p', { class: 'ac-text', text: 'Revisa tu conexión e inténtalo de nuevo. Tu avance está a salvo.' }));
      box.appendChild(el('button', { type: 'button', class: 'ac-btn ac-btn-primary', text: 'Reintentar', onclick: function(){ bootTries = 0; mode = 'pending'; bootState = 'pending'; route(); bootCloud(); } }));
    } else {
      box.appendChild(el('h2', { class: 'ac-h2 ac-h2-in', text: 'La academia no está disponible ahora' }));
      box.appendChild(el('p', { class: 'ac-text', text: 'Mientras tanto, puedes seguir practicando gratis.' }));
      box.appendChild(el('a', { href: SITE.practica, class: 'ac-btn ac-btn-primary', text: 'Practicar gratis' }));
    }
    if(box) root.appendChild(box);
    root.appendChild(lessonRoute({ open: false }));
    /* Fase 4 (funnel): para quien aún no es miembro, la academia ya no es un catálogo de tarjetas con dos botones cada una.
       Es una ruta guiada: las etapas reales (las mismas de la academia de miembros) con sus cursos en filas compactas que
       abren el temario, lo que se consigue en cada etapa y UNA sola invitación a la membresía al final. Mismos cursos, misma
       disponibilidad: nada se bloquea ni se oculta. */
    /* UX 30-nov: la ruta completa, lo próximo y la membresía viven en la página principal de la academia (viewHub).
       La portada de cada curso (TO BE incluido) muestra solo su curso: el mismo sistema para todos los cursos. */
    root.appendChild(el('p', { class: 'ac-allcourses' }, [link('#/', 'Ver todos los cursos de la academia', 'ac-btn ac-btn-outline ac-btn-wide')]));
    focusMain();
    // Al volver (por ejemplo despues de la prueba) se actualiza el estado real desde el servidor, una sola vez por dibujo.
    if(DEMO && NUBE && NUBE.ready && mode === 'free' && !viewPresentation.fresh){
      var before = JSON.stringify(ACC && ACC.demo), mine = ++viewPresentation.seq;
      refreshAccess().then(function(a){
        if(viewPresentation.seq !== mine || !a || !a.ok || JSON.stringify(a.demo) === before || (mode === 'free' && /demo|curso/.test(location.hash))) return;
        viewPresentation.fresh = true; viewPresentation(); viewPresentation.fresh = false;
      });
    }
  }
  viewPresentation.seq = 0; viewPresentation.fresh = false;

  function viewDemo(){
    if(mode === 'member'){ location.hash = CB; return; }
    if(mode !== 'free'){ viewPresentation(); return; }
    setTabs(null); setTitle(DEMO.title); stopAudio();
    msgCard('Preparando tu prueba', 'Un momento...');
    var token = {}; viewDemo.token = token;
    NUBE.demoStart().then(function(r){
      if(viewDemo.token !== token || location.hash.indexOf('/demo') === -1) return;
      if(!r || !r.ok){
        var m = r && r.error;
        if(m === 'members'){ mode = 'member'; return route(); }
        track('demo_bloqueada', { curso: courseId, motivo: m || 'error' });
        var text = m === 'limit' ? 'Hoy no te alcanzan los ejercicios gratis para esta prueba. Vuelve mañana, o desbloquea la academia y practica sin límites.'
          : (m === 'demo_used' ? 'Ya hiciste tu prueba gratis. Para seguir con el curso completo, desbloquea la academia.' : 'No pudimos empezar la prueba ahora. Revisa tu conexión e inténtalo de nuevo.');
        msgCard(m === 'demo_used' ? 'Ya hiciste tu prueba gratis' : 'La prueba no está disponible ahora', text, [
          (m === 'demo_used' || m === 'limit') ? link(PAY_URL, 'Desbloquear mi academia', 'ac-btn ac-btn-primary ac-btn-wide') : el('button', { type: 'button', class: 'ac-btn ac-btn-primary', text: 'Reintentar', onclick: viewDemo }),
          ' ', link('#/', 'Volver', 'ac-btn ac-btn-outline')
        ]);
        return;
      }
      track('demo_iniciada', { curso: courseId, retomada: !!r.resumed });
      drawDemo(0);
    });
  }
  function drawDemo(stage){
    root.textContent = '';
    stopAudio();
    var topbar = el('div', { class: 'ac-top' }, [el('a', { href: '#/', class: 'ac-exit', onclick: stopAudio, text: '← Salir' }), el('span', { class: 'ac-top-t', text: DEMO.title })]);
    if(stage === 0){
      var sc = DEMO.screen;
      var card = el('section', { class: 'ac-card', 'aria-labelledby': 'acH' }, [
        el('p', { class: 'ac-kicker', text: 'Prueba gratis · explicación' }),
        el('h1', { class: 'ac-h1 ac-h1-sm', id: 'acH', 'data-focus': '', text: sc.title }),
        el('div', { class: 'ac-audio-row' }, [sc.audio ? leoButton(sc.audio) : null]),
        renderScreen(sc)
      ]);
      root.appendChild(el('div', null, [topbar, progressBar(0, 'Progreso de la prueba'), card, el('div', { class: 'ac-nav' }, [el('button', { type: 'button', class: 'ac-btn ac-btn-primary ac-btn-wide', text: 'Practicar', onclick: function(){ drawDemo(1); } })])]));
      focusMain(); return;
    }
    var host = el('div'), A = DEMO.activities.length, startedAt = Date.now();
    var shell = el('div', null, [topbar, progressBar(0, 'Progreso de la prueba'), el('p', { class: 'ac-step', 'aria-live': 'polite', text: 'Ejercicio 1 de ' + A }), host]);
    root.appendChild(shell);
    runActivities(host, {
      items: DEMO.activities, mode: 'practice', demo: true,
      onProgress: function(pos){
        var bar = shell.querySelector('.ac-bar span'); if(bar) bar.style.width = (pos / A * 100) + '%';
        var st = shell.querySelector('.ac-step'); if(st) st.textContent = 'Ejercicio ' + Math.min(pos + 1, A) + ' de ' + A;
      },
      onDone: function(res){ finishDemo(res, startedAt); }
    });
  }
  function finishDemo(res, startedAt){
    var list = DEMO.activities.map(function(a){ return { id: a.id, ok: res.missedNow.indexOf(a.id) === -1 }; });
    NUBE.flushMistakes().then(function(){ return NUBE.recordLesson({ n: 0 }, list, startedAt); }).then(function(){ return NUBE.demoFinish(); }).then(function(){ if(ACC && ACC.demo){ ACC.demo.used = true; ACC.demo.available = false; ACC.demo.resumable = false; } }, function(){});
    track('demo_completada', { curso: courseId, aciertos: res.firstOk, total: res.total });
    root.textContent = '';
    stopAudio();
    root.appendChild(el('div', null, [
      el('div', { class: 'ac-top' }, [el('a', { href: '#/', class: 'ac-exit', text: '← Salir' }), el('span', { class: 'ac-top-t', text: DEMO.title })]),
      progressBar(100, 'Prueba completa'),
      el('section', { class: 'ac-card ac-card-end', 'aria-labelledby': 'acH' }, [
        el('p', { class: 'ac-kicker', text: 'Prueba completa' }),
        el('h1', { class: 'ac-h1 ac-h1-end', id: 'acH', 'data-focus': '', text: 'Acertaste ' + res.firstOk + ' de ' + res.total + ' a la primera' }),
        el('p', { class: 'ac-text', text: SALE_TEXT })
      ]),
      el('div', { class: 'ac-nav ac-nav-col' }, [
        el('a', { href: PAY_URL, class: 'ac-btn ac-btn-primary ac-btn-wide', onclick: function(){ track('demo_cta_desbloquear', { curso: courseId }); }, text: 'Desbloquear mi academia' }),
        link('#/', 'Volver a la academia', 'ac-btn ac-btn-quiet ac-btn-wide')
      ])
    ]));
    focusMain();
  }

  /* Que vista corresponde a este alumno. Devuelve true si ya dibujo algo (el router no sigue). */
  function gate(parts){
    if(PROT && !NUBE){ viewPresentation(); return true; }
    if(PROT && mode === 'member'){
      if(!hydrated) return hydrating ? true : hydrateThen();
      if(staleAudio()) signAudio();
      return false;
    }
    if(!NUBE || mode === 'member') return false;
    if(mode === 'pending'){
      msgCard('Conectando con tu cuenta', 'Un momento...');
      bootWaiters.push(route);
      return true;
    }
    if(DEMO && parts[0] === 'curso' && parts[1] === courseId && parts[2] === 'demo'){ viewDemo(); return true; }
    if(PRIMARY && !parts.length && (mode === 'anon' || mode === 'free')){ viewHub(); return true; }
    /* «Mis logros» sin cuenta: no hay insignias que mostrar; se ve la página principal de la academia (antes salía la portada de TO BE) */
    if(PRIMARY && parts[0] === 'logros' && mode === 'anon'){ viewHub(); return true; }
    viewPresentation();
    return true;
  }

  /* ---------------- Este curso dentro de la pagina ---------------- */
  var ENTRY = ACADEMIA.route.courses.filter(function(c){ return c.id === courseId; })[0] || {};
  /* Un curso nuevo se ve solo cuando el sitio lo marca como lanzado (route.courses[].soon = false). La cuenta de prueba
     (leo_academia_canary) lo ve antes. Aun asi, el servidor decide si el curso esta encendido y si la cuenta es miembro. */
  function launched(){
    if(PRIMARY) return true;
    try{ if(localStorage.getItem('leo_academia_canary') === '1') return true; }catch(e){}
    return !ENTRY.soon;
  }
  function visible(){ return launched() && mode !== 'off'; }
  function otherApps(){ return Object.keys(SHELL.apps).map(function(k){ return SHELL.apps[k]; }).filter(function(a){ return a.id !== courseId; }); }
  function otherVisibleApps(){ return otherApps().filter(function(a){ return a.visible(); }); }
  function otherOpenApps(){ return otherVisibleApps().filter(function(a){ return a.mode() === 'member'; }); }
  /* Ruta pública por etapas (solo presentación). Usa las etapas de v2-kit (K.STAGES) si están; si no, una sola lista. */
  function nPal(n, uno, varios){ return n + ' ' + (n === 1 ? uno : varios); }
  /* ---------------- Página principal de la academia (UX 30-nov) ----------------
     Para visitantes y cuentas sin curso abierto. Orden: qué es la academia, «Empieza gratis» con los cursos gratis
     al mismo nivel (TO BE y Pasado simple), la ruta completa por etapas (gratis y membresía bien diferenciados) y la
     membresía con el Profe Leo y Riso. No cambia el orden pedagógico: Pasado simple sigue siendo el curso 12.
     Todo sale de los datos reales de cada curso (view(): lecciones, explicaciones, ejercicios y minutos). */
  function hubCursos(){
    return Object.keys(SHELL.apps).filter(function(k){ var a = SHELL.apps[k]; return a.primary || a.visible(); }).map(function(k, i){ var v = SHELL.apps[k].view(); v.num = i + 1; return v; });
  }
  function hubEmblem(id, size, shape){
    var sp = el('span', { class: 'ac-hub-em', 'aria-hidden': 'true', style: '--em:' + size + 'px' });
    (function fill(n){ try{ if(window.K && K.emblem){ sp.innerHTML = K.px ? K.px(K.emblem(id, { shape: shape || 'circle', size: size })) : K.emblem(id, { size: size }); return; } }catch(e){} if(n < 40) setTimeout(function(){ fill(n + 1); }, 100); })(0);
    return sp;
  }
  function hubStage(i){ var ST = (window.K && K.STAGES) || []; for(var k = 0; k < ST.length; k++) if(i >= ST[k].from && i < ST[k].to) return ST[k]; return null; }
  function viewHub(){
    setTabs('ruta'); setTitle('Academia');
    root.textContent = '';
    var lista = hubCursos(), gratis = lista.filter(function(v){ return v.gratis; }), lecciones = 0;
    lista.forEach(function(v){ lecciones += v.total; });
    var wrap = el('div', { class: 'ac-hub' });

    /* 1. Qué es la academia */
    wrap.appendChild(el('div', { class: 'ac-hub-hero' }, [
      el('p', { class: 'ac-hub-eyebrow', text: 'Cursos de inglés paso a paso' }),
      el('h1', { class: 'ac-hub-h1', 'data-focus': '', text: 'Academia Inglés con Leo' }),
      el('p', { class: 'ac-hub-lead', text: 'Cursos cortos y ordenados: el Profe Leo te explica, practicas con ejercicios que se corrigen al momento y ganas tu insignia.' }),
      /* 3 dic 2026 (pedido de Leo): el botón para empezar va ARRIBA, sin tener que bajar. Las cifras pasan a una línea corta
         debajo y el atajo a la membresía queda como enlace discreto (antes era el primer botón, naranja). */
      gratis[0] ? el('a', { href: '#/curso/' + gratis[0].id, class: 'ac-btn ac-btn-primary ac-btn-wide ac-hub-start', onclick: function(){ track('inicio_gratis', { curso: gratis[0].id, origen: 'portada_arriba' }); } },
        ['Empieza gratis con ' + gratis[0].name + ' ', el('span', { 'aria-hidden': 'true', text: '→' })]) : null,
      gratis[1] ? el('p', { class: 'ac-hub-alt' }, ['¿Ya sabes lo básico? ', el('a', { href: '#/curso/' + gratis[1].id, onclick: function(){ track('inicio_gratis', { curso: gratis[1].id, origen: 'portada_arriba' }); }, text: 'Empieza con ' + gratis[1].name })]) : null,
      mode === 'anon' ? el('p', { class: 'ac-hub-alt' }, ['¿Ya tienes cuenta? ', el('a', { href: 'miembros.html?volver=' + encodeURIComponent('academia.html'), text: 'Inicia sesión' })]) : null,
      el('div', { class: 'ac-hub-riso' }, [
        el('img', { src: 'riso/img/riso-neutro.webp', alt: '', width: '40', height: '48', loading: 'lazy' }),
        el('p', null, ['Riso AI, el asistente del Profe Leo, te acompaña en cada lección.'])
      ]),
      el('p', { class: 'ac-hub-mini', 'aria-label': 'La academia en números' }, [
        el('strong', { text: String(lista.length) }), ' cursos en 3 etapas · ', el('strong', { text: String(lecciones) }), ' lecciones · ',
        el('strong', { text: String(gratis.length) }), gratis.length === 1 ? ' curso gratis' : ' cursos gratis', ' · ',
        el('a', { href: PAY_URL, class: 'ac-hub-topmem-link', text: 'todos por US$2 al mes' })
      ])
    ]));

    /* 2. Empieza gratis: los cursos gratis con el mismo protagonismo */
    var free = el('section', { class: 'ac-hub-free', 'aria-labelledby': 'acHubFree' }, [
      el('div', { class: 'ac-hub-sech' }, [
        el('h2', { id: 'acHubFree', class: 'ac-hub-h2', text: 'Empieza gratis' }),
        el('p', { class: 'ac-hub-sub', text: 'Con tu cuenta gratis haces ' + (gratis.length > 1 ? 'estos cursos completos' : 'este curso completo') + ': lecciones, explicaciones del Profe Leo, ejercicios, evaluación e insignia.' })
      ])
    ]);
    var grid = el('div', { class: 'ac-hub-freegrid' });
    gratis.forEach(function(v){
      var sg = hubStage(v.num - 1), f = v.facts || {};
      grid.appendChild(el('article', { class: 'ac-hub-fc', 'data-hub-gratis': v.id }, [
        el('div', { class: 'ac-hub-fc-top' }, [
          hubEmblem(v.id, 88, sg ? sg.shape : 'circle'),
          el('div', null, [
            el('p', { class: 'ac-hub-fc-meta' }, [el('span', { class: 'ac-hub-tag is-free', text: 'Gratis' }), el('span', { text: 'Curso ' + v.num + (sg ? ' · ' + sg.t : '') })]),
            el('h3', { class: 'ac-hub-fc-h', text: v.title }),
            el('p', { class: 'ac-hub-fc-p', text: v.tagline || v.goal }),
            v.ideal ? el('p', { class: 'ac-hub-fc-ideal', text: v.ideal }) : null
          ])
        ]),
        el('ul', { class: 'ac-hub-fc-facts', 'aria-label': 'Qué incluye ' + v.name }, [
          el('li', null, [el('strong', { text: String(v.total) }), ' lecciones']),
          f.voces ? el('li', null, [el('strong', { text: String(f.voces) }), ' explicaciones del Profe Leo']) : null,
          f.ej ? el('li', null, [el('strong', { text: String(f.ej) }), ' ejercicios']) : null,
          f.min ? el('li', null, ['unos ', el('strong', { text: String(f.min) }), ' min']) : null
        ]),
        el('a', { href: '#/curso/' + v.id, class: 'ac-btn ac-btn-primary ac-btn-wide ac-hub-fc-btn', onclick: function(){ track('inicio_gratis', { curso: v.id }); } }, ['Empezar ' + v.name + ' gratis'])
      ]));
    });
    free.appendChild(grid);
    /* (el enlace para iniciar sesión ahora está arriba, junto al botón de empezar) */
    wrap.appendChild(free);

    /* 3. La ruta completa, en el orden pedagógico de siempre */
    wrap.appendChild(routeSection(lista));

    /* 4. La membresía: el Profe Leo enseña; Riso complementa */
    wrap.appendChild(el('section', { class: 'ac-hub-mem', 'aria-labelledby': 'acHubMem' }, [
      el('div', { class: 'ac-hub-sech' }, [
        el('p', { class: 'ac-hub-eyebrow', text: 'Membresía · US$2 al mes' }),
        el('h2', { id: 'acHubMem', class: 'ac-hub-h2', text: 'Toda la academia, con el Profe Leo y Riso AI' })
      ]),
      el('div', { class: 'ac-hub-memgrid' }, [
        el('div', { class: 'ac-hub-mc' }, [
          el('img', { src: 'v2/leo/leo-profe.webp', alt: '', width: '56', height: '56', loading: 'lazy', class: 'ac-hub-mc-img is-round' }),
          el('div', null, [el('h3', { class: 'ac-hub-mc-h', text: 'El Profe Leo te enseña' }), el('p', { class: 'ac-hub-mc-p', text: 'Los ' + lista.length + ' cursos con sus explicaciones, la práctica sin límites, el repaso de tus errores y tu progreso guardado.' })])
        ]),
        el('a', { href: 'riso-demo.html?origen=academia_inicio', class: 'ac-hub-mc is-riso', onclick: function(){ track('riso_demo_clic', { curso: 'academia', origen: 'academia_inicio', acceso: mode }); } }, [
          el('img', { src: 'riso/img/riso-neutro.webp', alt: '', width: '48', height: '57', loading: 'lazy', class: 'ac-hub-mc-img' }),
          el('div', null, [el('h3', { class: 'ac-hub-mc-h', text: 'Riso AI, tu asistente de inglés con inteligencia artificial' }), el('p', { class: 'ac-hub-mc-p', text: 'Entiende tus errores y recibe explicaciones personalizadas. Mira una demostración →' })])
        ])
      ]),
      el('a', { href: PAY_URL, class: 'ac-btn ac-btn-primary ac-btn-wide ac-hub-mem-btn', text: 'Ver la membresía' })
    ]));
    root.appendChild(wrap);
    /* Las etapas y los emblemas vienen de v2-kit (se carga aparte): si aún no llegó, se vuelve a dibujar en cuanto esté. */
    if(!(window.K && K.STAGES)){ var tries = 0; (function wait(){ if(window.K && K.STAGES){ if(wrap.isConnected) viewHub(); return; } if(++tries < 30) setTimeout(wait, 100); })(); }
    focusMain();
  }
  function routeSection(lista){
    var all = lista || hubCursos();
    var ST = (window.K && K.STAGES) ? K.STAGES : [{ n: 'Ruta', t: 'Todos los cursos', from: 0, to: all.length, goal: '' }];
    var sec = el('section', { class: 'ac-hub-route ac-route-pub', 'aria-labelledby': 'acHubRuta' }); sec.__lista = all;
    sec.appendChild(el('div', { class: 'ac-hub-sech' }, [
      el('p', { class: 'ac-hub-eyebrow', text: 'Ruta de aprendizaje' }),
      el('h2', { id: 'acHubRuta', class: 'ac-hub-h2', text: nPal(all.length, 'curso', 'cursos') + ' en ' + nPal(ST.length, 'etapa', 'etapas') + ', de cero a conversar' }),
      el('p', { class: 'ac-hub-sub', text: 'Este es el orden recomendado. Cada curso tiene 5 lecciones cortas, una evaluación y su insignia.' }),
      el('p', { class: 'ac-hub-legend' }, [el('span', { class: 'ac-hub-tag is-free', text: 'Gratis' }), ' con tu cuenta. Los demás cursos están incluidos en la membresía.'])
    ]));
    ST.forEach(function(sg, si){
      var items = all.slice(sg.from, sg.to); if(!items.length) return;
      var st = el('div', { class: 'ac-hub-st', style: '--st:' + (['#16A34A', '#0891B2', '#7C3AED'][si] || '#3554F0') });
      st.appendChild(el('div', { class: 'ac-hub-sth' }, [el('span', { class: 'ac-hub-stn', text: String(si + 1) }), el('span', null, [el('strong', { text: sg.n + ' · ' + sg.t }), sg.goal ? el('small', { text: 'Al terminar: ' + sg.goal.charAt(0).toLowerCase() + sg.goal.slice(1) + '.' }) : null])]));
      var ul = el('ul', { class: 'ac-hub-list' });
      items.forEach(function(c, k){ var n = c.num || (sg.from + k + 1);
        ul.appendChild(el('li', null, [el('a', { href: '#/curso/' + c.id, class: 'ac-hub-row' + (c.gratis ? ' is-free' : ''), 'data-hub-curso': c.id, onclick: function(){ track('ruta_publica_curso', { curso: c.id }); } }, [
          hubEmblem(c.id, 40, sg.shape),
          el('span', { class: 'ac-hub-row-t' }, [el('small', { text: 'Curso ' + n + (c.gratis ? '' : ' · Membresía') }), el('strong', { text: c.title })]),
          c.gratis ? el('span', { class: 'ac-hub-tag is-free', text: 'Gratis' }) : null
        ])])); });
      st.appendChild(ul); sec.appendChild(st);
    });
    return sec;
  }
  /* Tarjeta de este curso para quien aun no es miembro (se dibuja en la presentacion de la academia). */
  function presentCard(){
    return el('section', { class: 'ac-card', 'aria-label': COURSE.title }, [
      el('p', { class: 'ac-eyebrow', text: 'Otro curso de la academia' }),
      el('h2', { class: 'ac-h2 ac-h2-in', text: COURSE.title }),
      el('p', { class: 'ac-text', text: COURSE.goal }),
      el('p', { class: 'ac-hero-meta', text: COURSE.lessons.length + ' lecciones y evaluación final. ' + ((GRATIS || DEMO) ? 'Gratis completo con tu cuenta: solo necesitas registrarte.' : 'Incluido en la membresía, sin prueba gratis. Es una buena base si empiezas desde cero.') }),
      el('div', { class: 'ac-nav ac-nav-col' }, [
        link(CB, 'Ver el temario', 'ac-btn ac-btn-outline ac-btn-wide'),
        (GRATIS || DEMO) ? link('miembros.html?modo=registro&volver=' + encodeURIComponent('academia.html?curso=' + courseId), 'Crear mi cuenta gratis', 'ac-btn ac-btn-primary ac-btn-wide') : link(PAY_URL, 'Desbloquear mi academia', 'ac-btn ac-btn-primary ac-btn-wide')
      ])
    ]);
  }

  function route(){ SHELL.route(); }
  /* Dibuja lo que corresponde a esta direccion (parts = la ruta del hash separada por /). */
  /* «Practicar» de la academia: cada cuenta va directo a SU práctica. Los miembros, a su práctica principal (practica-miembros.html;
     el repaso de errores tiene su acceso propio, «Repasar mis errores»); las cuentas gratis y los visitantes, a la práctica gratis (practica.html). Antes todas iban a
     practica-miembros.html y una cuenta gratis rebotaba a su Inicio, donde tenía que pulsar otra vez «Practicar ahora». */
  function esMiembroCuenta(){
    if(ACC) return !!ACC.member;
    try{ return !!localStorage.getItem('leo_member_hint'); }catch(e){ return false; }
  }
  function practicarDestino(){ return esMiembroCuenta() ? 'practica-miembros.html' : 'practica.html'; }
  function dispatch(parts){
    if(parts[0] === 'practicar' && document.documentElement.classList.contains('v2') && !(NUBE && mode === 'pending')){ location.replace(practicarDestino()); return; }
    if(gate(parts)) return;
    if(!parts.length) return viewHome();
    if(parts[0] === 'logros') return viewLogros();
    /* Rediseño 2026-11: Practicar es una sola pantalla para miembros (practica-miembros.html), con los errores de cada curso
       agrupados en «Repasar mis errores». Los enlaces antiguos a #/practicar llevan allí; sin el área de miembro 2.0 se queda la vista de siempre. */
    if(parts[0] === 'practicar'){ if(document.documentElement.classList.contains('v2')){ location.replace(practicarDestino()); return; } return viewPracticar(); }
    if(parts[0] === 'curso' && parts[1] === courseId){
      if(!parts[2]) return viewCourse();
      if(parts[2] === 'leccion') return viewLesson(parseInt(parts[3], 10) || 1);
      if(parts[2] === 'evaluacion') return viewExam();
      if(parts[2] === 'practica') return viewPracticeExam();
      if(parts[2] === 'repaso') return viewReview(parts[3] || 'todo');
    }
    return PRIMARY ? viewHome() : viewCourse();
  }

  var api = {
    id: courseId, primary: PRIMARY, dispatch: dispatch, stopAudio: stopAudio, visible: visible,
    mode: function(){ return mode; }, openFree: function(){ return OPEN_FREE; }, gratis: GRATIS || !!DEMO, boot: function(){ if(NUBE && launched()) bootCloud(); },   /* Fase 8: un curso oculto no consulta al servidor */
    /* Sube lo pendiente de este curso (progreso, errores y sesiones). Si el arranque quedo detenido por la sesion, rearranca. */
    sync: function(){
      if(!NUBE) return Promise.resolve({ ok: true });
      if(bootState === 'sesion'){ bootState = 'pending'; bootCloud(); return Promise.resolve({ ok: true }); }
      if(!NUBE.ready || mode !== 'member' || !NUBE.pending(loadState)) return Promise.resolve({ ok: true });
      return syncCurso();
    },
    heroSection: heroSection, badgeInfo: badgeInfo, reviewSection: reviewSection, practiceCard: practiceCard, logrosBlock: logrosBlock, presentCard: presentCard,
    title: COURSE.title, cb: CB, doneCount: doneCount,
    /* Solo LECTURA para la interfaz 2.0 (v2/v2-academia.js): no cambia estado, progreso ni reglas. */
    view: function(){
      var s = loadState(), nl = nextLesson(), r = pendingResume();
      return { id: courseId, title: COURSE.title, name: NAME, goal: COURSE.goal, tagline: COURSE.tagline || '', ideal: COURSE.ideal || '', facts: courseFacts(), gratis: GRATIS || !!DEMO, mode: mode, total: COURSE.lessons.length, done: doneCount(), examBest: s.exam.best, passPct: CFG.passPct,
        next: (r || nl) ? { n: (r || nl).n, title: (r || nl).title, minutes: (r || nl).minutes, resume: !!r } : null,
        lessons: COURSE.lessons.map(function(l){ var st = s.lessons[l.id] || {}; return { n: l.n, title: l.title, minutes: l.minutes, summary: l.summary, done: !!st.done, firstOk: st.firstOk, total: st.total, resume: hasProgress(s.resume[l.id]), next: !!(nl && nl.id === l.id) }; }) };
    },
    badge: function(){ return (NUBE && NUBE.ready) ? NUBE.badge() : Promise.resolve(null); },
    started: function(){ var st = loadState(); return Object.keys(st.resume || {}).some(function(k){ return hasProgress(st.resume[k]); }) || (st.days || []).length > 0; }
  };
  return api;
  }

  /* ---------------- Router de la pagina ---------------- */
  ['to-be', 'pronombres', 'articulos', 'posesivos', 'there-is-are', 'can', 'presente-simple', 'do-does', 'in-on-at', 'wh', 'presente-continuo', 'pasado-simple', 'much-many', 'comparativos', 'futuro', 'should-must', 'pasado-continuo', 'presente-perfecto', 'condicionales', 'used-to', 'voz-pasiva', 'gerundio-infinitivo', 'phrasal-verbs', 'relativos'].forEach(function(id){ if(ACADEMIA.courses[id]) SHELL.apps[id] = makeApp(id); });
  SHELL.primary = SHELL.apps['to-be'];
  SHELL.route = function(){
    var parts = hashParts().path.split('/').filter(Boolean);
    Object.keys(SHELL.apps).forEach(function(k){ SHELL.apps[k].stopAudio(); });
    var app = (parts[0] === 'curso' && SHELL.apps[parts[1]]) ? SHELL.apps[parts[1]] : SHELL.primary;
    try{
      // Un curso que todavia no se lanzo (o que el servidor tiene apagado) no existe para el alumno: vuelve al inicio.
      if(!app.primary && !app.visible()){ location.hash = '#/'; return; }
      app.dispatch(parts);
      /* Aviso para la interfaz 2.0 (solo presentación) */
      try{ window.dispatchEvent(new CustomEvent('icl:academia-ruta', { detail: { parts: parts } })); }catch(_){}
    }catch(e){
      root.textContent = '';
      root.appendChild(el('section', { class: 'ac-card' }, [el('h1', { class: 'ac-h1', text: 'Algo salió mal' }), el('p', { class: 'ac-text', text: 'Recarga la página. Si sigue igual, vuelve a Mi ruta.' }), el('a', { href: '#/', class: 'ac-btn ac-btn-primary', text: 'Mi ruta' })]));
      if(window.console) console.error(e);
    }
  };
  window.ICL_ACADEMIA = { apps: SHELL.apps, order: Object.keys(SHELL.apps) };   // lectura para la interfaz 2.0
  window.addEventListener('hashchange', SHELL.route);
  SHELL.route();
  Object.keys(SHELL.apps).forEach(function(k){ SHELL.apps[k].boot(); });
})();
