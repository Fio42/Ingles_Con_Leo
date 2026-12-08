/* nav-base.js · 8-dic-2026
   Lo mínimo para que el menú de los ARTÍCULOS funcione al instante, sin esperar app.js (651 KB):
   botón del menú del celular, «Mi cuenta» para quien ya inició sesión y «Entrar / Crear cuenta» para visitantes.
   Es una COPIA exacta de esas funciones de app.js (initMobileNavToggle, personalizeNav, leoHasSavedSession,
   leoSessionAwarePublicNav, leoVisitorPublicNav). Si cambian en app.js, cambiarlas aquí también.
   Todas son idempotentes (marcas data-*), así que cuando app.js llega después no duplica nada. */
(function(){
function isMemberUnlocked(){ try{ return sessionStorage.getItem('leo_member_unlocked') === '1'; }catch(e){ return false; } }
function initMobileNavToggle(){
  const burger = document.querySelector('.nav-burger');
  // miembros.html tiene dos juegos de enlaces (visitante y alumno); el menú abre el que corresponde. El resto de páginas tiene uno.
  const de = document.documentElement, visitante = !!(de && de.classList && de.classList.contains('icl-visitante'));
  const links = (visitante && document.querySelector('.nav-links--publica'))
    || document.querySelector('.nav-links:not(.nav-links--publica)') || document.querySelector('.nav-links');
  if(!burger || !links || burger.dataset.navInit) return;   // 8-dic: nav-base.js (artículos) puede haberlo iniciado ya; no duplicar el evento
  burger.dataset.navInit = '1';

  function closeMenu(){
    links.classList.remove('mnav-open');
    burger.setAttribute('aria-expanded','false');
  }
  function openMenu(){
    links.classList.add('mnav-open');
    burger.setAttribute('aria-expanded','true');
  }

  burger.setAttribute('aria-expanded','false');
  burger.addEventListener('click', (e)=>{
    e.stopPropagation();
    const isOpen = links.classList.contains('mnav-open');
    if(isOpen) closeMenu(); else openMenu();
  });
  links.addEventListener('click', (e)=>{
    if(e.target.closest('a')) closeMenu();
  });
  document.addEventListener('click', (e)=>{
    if(!links.classList.contains('mnav-open')) return;
    if(e.target.closest('.nav-links') || e.target.closest('.nav-burger')) return;
    closeMenu();
  });
  window.addEventListener('resize', ()=>{
    if(window.innerWidth >= 1200) closeMenu();   // 30-nov: el menú compacto se usa hasta 1199 px (así siempre están Entrar y Crear cuenta)
  });
}
function personalizeNav(){
  const cta = document.querySelector('.nav-cta');
  if(cta && (isMemberUnlocked() || leoHasSavedSession())){
    cta.textContent = 'Mi cuenta';
    cta.href = 'miembros.html';
  }
}
/* Fase 0 · navegación pública con sesión: quien ya inició sesión (cuenta gratis o miembro) y abre una página pública
   (portada, artículos, práctica gratis) ve "Mi cuenta" en vez de "Entrar a miembros" (escritorio) o "Miembros" con candado
   (barra inferior del móvil). Mismo destino (miembros.html); solo cambia la etiqueta para que se entienda que ya está dentro.
   Los buscadores y los visitantes ven la página igual que siempre. */
function leoHasSavedSession(){
  try{ for(let i = 0; i < localStorage.length; i++){ if(/^sb-.*-auth-token$/.test(localStorage.key(i) || '')) return true; } }catch(e){}
  return false;
}
function leoSessionAwarePublicNav(){
  try{
    const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if(page === 'miembros.html' || !(leoHasSavedSession() || isMemberUnlocked())) return;
    personalizeNav();
    document.querySelectorAll('.mobile-nav:not(.mobile-nav--miembro) .mnav-item').forEach(btn => {
      if(btn.getAttribute('onclick') !== "location.href='miembros.html'" || btn.dataset.leoMine) return;
      btn.dataset.leoMine = '1';
      const svg = btn.querySelector('svg');
      if(svg) svg.innerHTML = '<circle cx="12" cy="8" r="4" stroke="currentColor" stroke-width="2"/><path d="M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
      Array.from(btn.childNodes).forEach(n => { if(n.nodeType === 3 && n.textContent.trim()) n.textContent = ' Mi cuenta '; });
      btn.setAttribute('aria-label', 'Mi cuenta');
    });
  }catch(e){}
}
/* 30-nov · Navegación pública clara para VISITANTES: tres caminos distintos en vez de un solo «Entrar a miembros».
   «Iniciar sesión» (miembros.html), «Crear cuenta gratis» (miembros.html?modo=registro) y «Membresía» (miembros.html?pagar=1:
   paso 1 crear cuenta, paso 2 elegir plan). Solo cambian etiquetas y destinos de enlaces; los buscadores ven la página igual. */
function leoVisitorPublicNav(){
  try{
    const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if(page === 'miembros.html' || leoHasSavedSession() || isMemberUnlocked()) return;
    const cta = document.querySelector('header .nav-cta');
    if(cta && !cta.dataset.leoVisitor){
      cta.dataset.leoVisitor = '1';
      cta.textContent = 'Crear cuenta gratis';
      cta.href = 'miembros.html?modo=registro';
      const login = document.createElement('a');
      login.href = 'miembros.html'; login.className = 'nav-login'; login.textContent = 'Entrar'; login.setAttribute('aria-label', 'Iniciar sesión');
      cta.parentNode.insertBefore(login, cta);
    }
    const links = document.querySelector('header .nav-links');
    if(links && !links.dataset.leoVisitor){
      links.dataset.leoVisitor = '1';
      links.querySelectorAll('a[href="miembros.html"]').forEach(a => { if(a.textContent.trim() === 'Miembros'){ a.textContent = 'Membresía'; a.href = 'miembros.html?pagar=1'; } });
      /* Menú del celular (y pantallas medianas): entrar y crear cuenta también a la vista */
      const l1 = document.createElement('a'); l1.href = 'miembros.html'; l1.className = 'nav-acc nav-acc-login'; l1.textContent = 'Iniciar sesión';
      const l2 = document.createElement('a'); l2.href = 'miembros.html?modo=registro'; l2.className = 'nav-acc nav-acc-signup'; l2.textContent = 'Crear cuenta gratis';
      links.appendChild(l1); links.appendChild(l2);
    }
    document.querySelectorAll('.mobile-nav:not(.mobile-nav--miembro) .mnav-item').forEach(btn => {
      if(btn.getAttribute('onclick') !== "location.href='miembros.html'" || btn.dataset.leoVisitor) return;
      btn.dataset.leoVisitor = '1';
      Array.from(btn.childNodes).forEach(n => { if(n.nodeType === 3 && n.textContent.trim()) n.textContent = ' Entrar '; });
      btn.setAttribute('aria-label', 'Iniciar sesión o crear cuenta');
    });
  }catch(e){}
}

try{ initMobileNavToggle(); }catch(e){}
function run(){ try{ leoSessionAwarePublicNav(); }catch(e){} try{ leoVisitorPublicNav(); }catch(e){} try{ personalizeNav(); }catch(e){} }
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
window.__icl_navBase = true;
if(typeof window.personalizeNav !== 'function') window.personalizeNav = personalizeNav;
})();
