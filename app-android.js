/* Inglés con Leo · SOLO dentro de la app de Google Play (modo icl-app-android).
   pwa.js lo carga únicamente cuando la página se abre desde la app de Android. En la web no se descarga.

   Por qué existe: en Latinoamérica, Google Play exige que las compras digitales dentro de la app usen su
   sistema de cobro. Decisión de Leo (2026-12-01): la app no vende ni muestra precios; la membresía y el
   libro se venden en la web. Los miembros entran con su cuenta y usan todo igual.

   Qué hace (sin tocar el código de la Academia ni de los ejercicios):
   1) Bloquea las funciones de compra de backend.js (Mercado Pago, Stripe y PayPal) y los enlaces de pago.
   2) Esconde las secciones y botones de precio y de compra.
   3) Quita del texto las frases con precio («... por $2 USD al mes.»). Solo frases con USD, US$ o
      «$N al mes / al año»: el contenido de las lecciones no usa esos formatos.
   No cambia datos, sesión, progreso, Supabase ni el contenido de las lecciones. */
(function(){
  if(window.ICL_APP_ANDROID) return;
  window.ICL_APP_ANDROID = true;
  var d = document, r = d.documentElement;

  /* --- 1) Estilos: secciones de precio y compra --- */
  var CSS = [
    'section#planes', '.hm-hero-plan', '.hm-book', '.hm-plan-annual', '.hm-ai-note',
    '#gate .pricing-card', '.v2-invite', '.pricing-card', '.gate-divider', '.practice-members-cta', '.practice-members-price',
    '.book-note', '.upgrade-price', '.first-offer-price', '.ai-pitch-note', '.leo-ai-price',
    'a[href*="pagar=1"]', 'a[href*="buy.stripe.com"]', 'a[href*="paypal.com"]', 'a[href*="mercadopago"]',
    'a[href*="libro-100-errores"]', '.icl-solo-web',
    /* miembros.html: paso de pago que aparece al crear la cuenta (pasos, plan, Stripe, Mercado Pago, PayPal) */
    '#paySteps1', '#paySteps1Price', '#paySteps2', '#payLead', '#payChooser', '#mpEmailStep', '#paypalConfirming', '#paypalDelayed'
  ].map(function(s){ return 'html.icl-app-android ' + s; }).join(',\n') + '{display:none !important;}';
  var st = d.createElement('style'); st.id = 'icl-app-android-css'; st.textContent = CSS;
  (d.head || r).appendChild(st);

  /* --- 2) Bloqueo de compras --- */
  var PAY_URL = /(buy\.stripe\.com|checkout\.stripe\.com|invoice\.stripe\.com|paypal\.com|mercadopago\.|mpago\.)/i;
  function blockBackend(){
    /* backend.js declara «const LeoBackend» (no cuelga de window): se busca por su nombre global. */
    var B = null;
    try{ B = (typeof LeoBackend !== 'undefined') ? LeoBackend : (window.LeoBackend || null); }catch(e){ B = window.LeoBackend || null; }
    if(!B || B.__iclAppAndroid) return !!B;
    ['startCheckout', 'startStripeCheckout', 'startPaypalCheckout', 'markPurchaseIntent'].forEach(function(k){
      if(typeof B[k] === 'function'){
        try{ B[k] = function(){ return Promise.resolve({ ok:false, error:'app_android' }); }; }catch(e){}
      }
    });
    try{ B.__iclAppAndroid = true; }catch(e){}
    return true;
  }
  if(!blockBackend()){ var tries = 0, iv = setInterval(function(){ if(blockBackend() || ++tries > 120) clearInterval(iv); }, 250); }
  d.addEventListener('click', function(e){
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null; if(!a) return;
    var h = a.getAttribute('href') || '';
    if(PAY_URL.test(h) || /pagar=1/.test(h) || /libro-100-errores/.test(h)){ e.preventDefault(); e.stopPropagation(); }
  }, true);
  try{
    var _open = window.open;
    window.open = function(u){ if(u && PAY_URL.test(String(u))) return null; return _open.apply(window, arguments); };
  }catch(e){}

  /* La página del libro es una página de venta: en la app se muestra un aviso neutro. */
  var page = (location.pathname.split('/').pop() || '').toLowerCase();
  if(page.indexOf('libro-100-errores') === 0 || page.indexOf('libro-gracias') === 0){
    var swap = function(){
      var m = d.querySelector('main'); if(!m || m.getAttribute('data-icl-app') === '1') return;
      m.setAttribute('data-icl-app', '1');
      m.innerHTML = '<section style="padding:64px 0;"><div class="wrap wrap-narrow" style="text-align:center;">' +
        '<h1>Este contenido no está disponible en la app</h1>' +
        '<p style="margin:12px 0 24px;">Mientras tanto, sigue practicando con tus cursos y ejercicios.</p>' +
        '<a class="btn btn-primary" href="/academia.html">Ir a la Academia</a></div></section>';
    };
    if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', swap); else swap();
  }

  /* En lugar del paso de pago (miembros.html, al crear la cuenta): aviso neutro, sin precios ni enlaces de compra. */
  function appNote(){
    var lp = d.getElementById('loginPending'); if(!lp || lp.querySelector('.icl-app-note')) return;
    var box = d.createElement('div'); box.className = 'icl-app-note';
    box.innerHTML = '<p style="margin:0 0 6px;font-weight:700;">Tu cuenta está lista</p>' +
      '<p class="gate-hint" style="margin:0 0 16px;">Sigue con tus cursos gratis y tu práctica diaria.</p>' +
      '<a class="btn btn-primary btn-block" href="/academia.html">Ir a la Academia</a>' +
      '<a class="btn btn-ghost btn-block" href="/practica.html" style="margin-top:10px;">Practicar ahora</a>';
    lp.insertBefore(box, lp.firstChild);
  }
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', appNote); else appNote();

  /* --- 3) Botones de compra (por su texto) y frases con precio --- */
  var CTA = /(hazte miembro|hazme miembro|accede por|ver la membres|activar (mi |tu )?membres|activa tu membres|reactiva|desbloquea|comprar|^pagar|ver planes|elige tu plan|quiero ser miembro|suscr[ií]bete|mejora a miembro|únete a la membres|unete a la membres|empezar membres|cambiar (mi |el )?m[eé]todo de pago|gestionar (mi )?(suscripci|membres)|cancelar (mi )?(suscripci|membres)|^membres[ií]a$)/i;
  var PRICE = /(\bUSD\b|US\$\s?\d|\$\s?\d+(?:[.,]\d+)?\s*(?:USD\s*)?(?:al mes|al año|\/\s?mes|\/\s?año|por mes|por año|mensual|anual)|pago único|d[oó]lares al (mes|año))/i;
  var SENT = /[^.!?¿¡\n]*[.!?]?/g;

  function hideEl(el){ if(el && el.style){ el.style.setProperty('display', 'none', 'important'); el.setAttribute('data-icl-app-hidden', '1'); } }
  function cleanText(node){
    var t = node.nodeValue; if(!t || !PRICE.test(t)) return;
    var out = (t.match(SENT) || []).filter(function(s){ return s && !PRICE.test(s); }).join('').replace(/\s{2,}/g, ' ');
    node.nodeValue = out;
    var p = node.parentElement;
    if(p && !/\S/.test(p.textContent || '') && !p.querySelector('img,svg,input,video')) hideEl(p);
  }
  function scan(root){
    if(!root || root.nodeType === 3){ if(root) cleanText(root); return; }
    if(root.nodeType !== 1 || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|INPUT)$/.test(root.tagName)) return;
    if(root.isContentEditable) return;
    var btns = root.matches && root.matches('a,button,[role=button]') ? [root] : [];
    btns = btns.concat(Array.prototype.slice.call(root.querySelectorAll ? root.querySelectorAll('a,button,[role=button]') : []));
    btns.forEach(function(b){
      var t = (b.textContent || '').replace(/\s+/g, ' ').trim();
      if(t && (CTA.test(t) || PRICE.test(t))) hideEl(b);
    });
    Array.prototype.forEach.call(root.querySelectorAll ? root.querySelectorAll('details') : [], function(det){
      if(PRICE.test(det.textContent || '')) hideEl(det);
    });
    var w = d.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function(n){ var p = n.parentElement; return p && !p.closest('script,style,noscript,textarea,[contenteditable="true"]') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; }
    });
    var n, list = []; while((n = w.nextNode())) list.push(n);
    list.forEach(cleanText);
  }

  try{
    var _alert = window.alert;
    window.alert = function(msg){
      var s = String(msg == null ? '' : msg);
      if(PRICE.test(s)){ s = (s.match(SENT) || []).filter(function(x){ return x && !PRICE.test(x); }).join('').trim(); if(!s) return; }
      return _alert.call(window, s);
    };
  }catch(e){}

  var pending = [], timer = null;
  function flush(){ timer = null; var l = pending; pending = []; l.forEach(scan); }
  function start(){
    scan(d.body);
    new MutationObserver(function(muts){
      muts.forEach(function(m){
        if(m.type === 'characterData') pending.push(m.target);
        else Array.prototype.forEach.call(m.addedNodes, function(x){ pending.push(x); });
      });
      if(!timer) timer = setTimeout(flush, 30);
    }).observe(d.body, { childList:true, subtree:true, characterData:true });
  }
  if(d.body) start(); else d.addEventListener('DOMContentLoaded', start);
})();
