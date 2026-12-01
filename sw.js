/* Inglés con Leo · service worker de la app (PWA y app de Android).
   Regla de oro: el sitio y Supabase mandan. Este archivo NUNCA debe dejar a nadie con una versión vieja:
   - Páginas (HTML): primero la red; la copia guardada solo se usa si no hay conexión.
   - JS, CSS y datos sin ?v=: primero la red.
   - JS y CSS con ?v=, imágenes y fuentes: se muestra la copia y se revisa en segundo plano
     (cada cambio publicado trae un ?v= nuevo; si se olvida, la visita siguiente ya trae lo nuevo).
   - Nunca se tocan: otros dominios (Supabase, pagos, Google, Meta), peticiones que no son GET,
     audios y videos (mp3/mp4, que usan descargas parciales) ni el propio sw.js.
   Para forzar una limpieza total en todos los dispositivos basta con cambiar VERSION. */
var VERSION = 'icl-sw-20261201a';
var PAGES = VERSION + '-paginas';
var STATIC = VERSION + '-archivos';
var OFFLINE_URL = '/offline.html';
var PRECACHE = [OFFLINE_URL, '/icon-192.png', '/icon-512.png', '/logo.png'];
var MAX_PAGES = 40, MAX_STATIC = 160;

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(STATIC).then(function(c){ return c.addAll(PRECACHE); }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k.indexOf(VERSION) !== 0; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

function trim(name, max){
  return caches.open(name).then(function(c){ return c.keys().then(function(keys){
    if(keys.length <= max) return;
    return Promise.all(keys.slice(0, keys.length - max).map(function(k){ return c.delete(k); }));
  }); });
}
function put(name, req, res, max){
  if(!res || res.status !== 200 || res.type !== 'basic') return;
  var copy = res.clone();
  caches.open(name).then(function(c){ return c.put(req, copy); }).then(function(){ return trim(name, max); }).catch(function(){});
}

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);
  if(url.origin !== self.location.origin) return;
  if(req.headers.has('range')) return;
  var path = url.pathname;
  if(path === '/sw.js' || /\.(mp3|mp4|m4a|wav|ogg|webm)$/i.test(path)) return;

  var isPage = req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') !== -1;
  if(isPage){
    e.respondWith(fetch(req).then(function(res){
      put(PAGES, req, res, MAX_PAGES);
      return res;
    }).catch(function(){
      return caches.match(req, { ignoreSearch: true }).then(function(hit){
        return hit || caches.match(OFFLINE_URL);
      });
    }));
    return;
  }

  /* JS, CSS o datos sin ?v=: primero la red (así nunca se mezcla un archivo viejo con uno nuevo).
     Con ?v= se usa la copia y se revisa en segundo plano: si alguien olvida subir un ?v=, la siguiente visita ya trae lo nuevo. */
  var versioned = /\.(js|css)$/i.test(path) && url.searchParams.has('v');
  if(!versioned && /\.(js|css|json|webmanifest|txt|xml)$/i.test(path)){
    e.respondWith(fetch(req).then(function(res){ put(STATIC, req, res, MAX_STATIC); return res; }).catch(function(){
      return caches.match(req).then(function(hit){ return hit || Response.error(); });
    }));
    return;
  }

  e.respondWith(caches.match(req).then(function(hit){
    var net = fetch(req).then(function(res){ put(STATIC, req, res, MAX_STATIC); return res; });
    if(hit){ net.catch(function(){}); return hit; }
    return net;
  }));
});
