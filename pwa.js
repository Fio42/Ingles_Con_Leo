/* Inglés con Leo · app (PWA y app de Android). Lo carga tema.js en todas las páginas.
   1) Registra el service worker (sw.js) para que el sitio se pueda instalar y abra sin conexión.
   2) Detecta si la persona está DENTRO de la app: ?app=pwa (instalada desde el navegador),
      ?app=android o referrer android-app:// (app de Google Play). Marca <html class="icl-app icl-app-android">.
   3) En la app de Android carga app-android.js (sin precios ni compras dentro de la app).
   4) Guarda el aviso de instalación de Chrome para el botón «Instalar» de app.html.
   Apagado de emergencia: abrir cualquier página con ?sw=off borra el service worker y su copia en ese dispositivo.
   No toca contenido, sesión, pagos ni Supabase. */
(function(){
  if(window.ICL_APP) return;
  var r = document.documentElement, qs, ss = null;
  try{ qs = new URLSearchParams(location.search); }catch(e){ qs = { get: function(){ return null; } }; }
  try{ ss = window.sessionStorage; }catch(e){}

  /* --- modo app --- */
  var mode = null;
  var q = qs.get('app');
  if(q === 'android' || q === 'pwa') mode = q;
  /* 18 dic 2026: solo NUESTRA app (android-app://com.inglesconleo.app). Antes cualquier app de Android que abriera el sitio
     (ChatGPT, Gmail, WhatsApp... con android-app://otro.paquete) quedaba marcada como la app de Google Play. */
  if(document.referrer && document.referrer.indexOf('android-app://com.inglesconleo.app') === 0) mode = 'android';
  if(!mode && ss){ try{ mode = ss.getItem('icl_app'); }catch(e){} }
  var standalone = false;
  try{ standalone = matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; }catch(e){}
  /* Abierta como app sin marca (p. ej. un enlace del correo que Android abre en la app): en Android se trata como
     la app de Google Play, por la regla de cobros de Play; la PWA instalada desde Chrome ya trae ?app=pwa al abrir. */
  if(!mode && standalone) mode = /Android/i.test(navigator.userAgent || '') ? 'android' : 'pwa';
  if(mode !== 'android' && mode !== 'pwa') mode = null;
  if(mode){
    if(ss){ try{ ss.setItem('icl_app', mode); }catch(e){} }
    r.classList.add('icl-app', 'icl-app-' + mode);
    /* App de Google Play: sin precios ni compras dentro de la app (ver app-android.js). La web no lo descarga. */
    if(mode === 'android' && !document.getElementById('icl-app-android')){
      var sa = document.createElement('script'); sa.id = 'icl-app-android'; sa.src = '/app-android.js?v=20261201c';
      (document.head || r).appendChild(sa);
    }
  }

  var deferred = null, listeners = [];
  function emit(){ listeners.forEach(function(f){ try{ f(api); }catch(e){} }); }
  var api = window.ICL_APP = {
    mode: mode,
    isApp: !!mode,
    isAndroidApp: mode === 'android',
    plataforma: mode === 'android' ? 'android_app' : (mode === 'pwa' ? 'pwa' : 'web'),
    canInstall: function(){ return !!deferred; },
    install: function(){
      if(!deferred) return Promise.resolve('unavailable');
      var ev = deferred; deferred = null;
      ev.prompt();
      return ev.userChoice.then(function(c){
        track('app_install_prompt', { outcome: c && c.outcome });
        emit(); return c && c.outcome;
      });
    },
    onChange: function(f){ listeners.push(f); }
  };

  function track(name, params){ try{ if(typeof window.gtag === 'function') window.gtag('event', name, params || {}); }catch(e){} }

  window.addEventListener('beforeinstallprompt', function(e){ deferred = e; emit(); });
  window.addEventListener('appinstalled', function(){ deferred = null; track('app_installed', {}); emit(); });

  if(mode && ss){
    var k = 'icl_app_open_sent';
    var sent = null; try{ sent = ss.getItem(k); }catch(e){}
    if(!sent){
      try{ ss.setItem(k, '1'); }catch(e){}
      window.addEventListener('load', function(){ setTimeout(function(){ track('app_open', { app_mode: mode, plataforma: api.plataforma }); }, 1500); });
    }
  }

  /* --- plataforma (18 dic 2026, pedido de Leo: separar app de Google Play, PWA instalada y navegador) ---
     GA4: propiedad de usuario «plataforma» (android_app, pwa, web) para separar usuarios, aperturas y lecciones.
     Supabase: UNA fila por alumno con sesión, día y plataforma (registrar_plataforma; repetir no duplica). No cambia nada visible. */
  (function(){
    var plat = api.plataforma;
    function ga(){ try{ if(typeof window.gtag === 'function'){ window.gtag('set', 'user_properties', { plataforma: plat }); return true; } }catch(e){} return false; }
    if(!ga()) window.addEventListener('load', ga);
    function hoy(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    var intentos = 0;
    function registrar(){
      var B = null; try{ B = (typeof LeoBackend !== 'undefined') ? LeoBackend : null; }catch(e){}
      if(!B || typeof B.getSession !== 'function' || typeof B.getClient !== 'function'){ if(++intentos < 6) setTimeout(registrar, 3000); return; }
      B.getSession().then(function(s){
        var uid = s && s.user && s.user.id; if(!uid) return;
        var dia = hoy(), k = 'icl_plat_' + uid.slice(0, 8) + '_' + dia + '_' + plat, ls = null;
        try{ ls = window.localStorage; if(ls.getItem(k)) return; }catch(e){}
        var sb = B.getClient(); if(!sb || typeof sb.rpc !== 'function') return;
        sb.rpc('registrar_plataforma', { p_plataforma: plat, p_dia: dia }).then(function(r){
          if(r && !r.error && ls){ try{ ls.setItem(k, '1'); }catch(e){} }
        }, function(){});
      }, function(){});
    }
    if(document.readyState === 'complete') setTimeout(registrar, 2500); else window.addEventListener('load', function(){ setTimeout(registrar, 2500); });
  })();

  /* --- service worker --- */
  if(!('serviceWorker' in navigator)) return;
  if(location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
  if(qs.get('sw') === 'off'){
    navigator.serviceWorker.getRegistrations().then(function(list){ list.forEach(function(x){ x.unregister(); }); });
    if(window.caches) caches.keys().then(function(keys){ keys.forEach(function(k){ if(k.indexOf('icl-sw-') === 0) caches.delete(k); }); });
    return;
  }
  function reg(){ navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function(){}); }
  if(document.readyState === 'complete') setTimeout(reg, 1000); else window.addEventListener('load', function(){ setTimeout(reg, 1000); });
})();
