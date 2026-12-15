#!/usr/bin/env node
/* PRUEBA (5 dic 2026, aprobado por Leo): la cuenta recién creada va a su primer ejercicio, puede omitirlo y explorar la Academia,
   y si venía practicando como visitante sigue donde estaba. jsdom con el app.js REAL y el script REAL de miembros.html
   (backend simulado; la navegación "window.location.href = X" se anota en window.__nav).
   Comprueba:
     - Registro SIN ?volver= de un visitante que practicó en las últimas 24 h -> su misma práctica (skill, tema, level) con ?cuenta=nueva.
     - Sin práctica respondida, práctica de hace más de 24 h o dirección manipulada -> no se redirige (bienvenida normal).
     - ?volver= y ?pagar=1 siguen mandando; entrar (no registrarse) no cambia.
     - La bienvenida ofrece «Prefiero explorar la Academia» solo cuando miembros.html lo pide, y cuenta como saltar (nivel provisional). */
'use strict';
let JSDOM; try{ ({ JSDOM } = require('jsdom')); }catch(e){ require('./omitir.js')('registro-continuar.e2e: OMITIDA (falta jsdom: npm i jsdom)'); process.exit(0); }
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const fails = []; let checks = 0; const ok = (c, m) => { checks++; if(!c) fails.push(m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function page(html, url){
  const dom = new JSDOM(html, { url, runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  w.HTMLElement.prototype.scrollIntoView = function(){};
  w.matchMedia = () => ({ matches: false, addEventListener(){}, removeEventListener(){} });
  w.IntersectionObserver = function(){ return { observe(){}, disconnect(){} }; };
  w.Audio = function(){ return { play: () => Promise.resolve(), pause(){}, addEventListener(){} }; };
  const ctx = dom.getInternalVMContext(); w.run = c => new vm.Script(c).runInContext(ctx);
  return w;
}
const load = (w, files) => files.forEach(f => w.run(read(f)));

const miembros = read('miembros.html');
const inline = (miembros.split('<script>').find(c => c.indexOf('async function afterAuthSuccess') !== -1) || '').split('</script>')[0];
ok(!!inline, 'se encontró el script de miembros.html');
{ const vm = (miembros.match(/app\.js\?v=(\w+)/) || [])[1], vp = (read('practica.html').match(/app\.js\?v=(\w+)/) || [])[1];   // 15 dic: sin versión fija (cambia con cada publicación)
  ok(vm && vm === vp && vm >= '20261221a', 'miembros.html y practica.html cargan la misma versión (actual) de app.js'); }

async function registro({ url, profile, fromSignup, practica, primerDia }){
  const w = page(miembros.replace(/<script[\s\S]*?<\/script>/g, ''), url);
  load(w, ['data.js', 'temas.js', 'app.js']);
  w.__nav = null; w.__eventos = [];
  if(primerDia !== false) w.localStorage.setItem('leo_first_practice_day', '2026-12-05');
  if(practica) w.localStorage.setItem('leo_ultima_practica', JSON.stringify(practica));
  w.run(`var LeoBackend = new Proxy({ isConfigured: () => true, getMemberProfile: async () => (${JSON.stringify(profile || null)}), syncProgressFromCloud: async () => {},
    onPasswordRecovery(){}, onAuthChange(){}, getSession: async () => null }, { get: (t, k) => (k in t ? t[k] : (async () => ({ ok: false }))) });`);
  w.run('var GOOGLE_LOGIN_ENABLED = true; trackLeoEvent = function(n, p){ __eventos.push(n); };');
  const src = inline.replace(/window\.location\.href\s*=\s*/g, 'window.__nav = ');
  try{ w.run(src); }catch(e){ fails.push('miembros.html no se pudo ejecutar: ' + e.message); return w; }
  await sleep(50);
  await w.run('afterAuthSuccess(' + fromSignup + ')'); await sleep(900);
  return w;
}

(async function(){
  const free = { is_member: false, created_at: new Date().toISOString() };
  const ahora = Date.now();
  const P = 'practica.html?skill=vocabulary&tema=vocab-viajes&level=medio';
  let w;

  w = await registro({ url: 'https://inglesconleo.com/miembros.html?modo=registro', profile: free, fromSignup: true, practica: { u: P, t: ahora - 3600e3 } });
  ok(w.__nav === P + '&cuenta=nueva', 'visitante que practicó hace 1 h -> sigue en su práctica: ' + w.__nav);
  ok(w.__eventos.includes('signup_continua_practica') && w.__eventos.includes('free_signup_completed'), 'mide el registro y la continuación: ' + w.__eventos.join(','));

  w = await registro({ url: 'https://inglesconleo.com/miembros.html?modo=registro', profile: free, fromSignup: true, practica: { u: P, t: ahora - 3600e3 }, primerDia: false });
  ok(w.__nav === null, 'abrió la práctica pero no respondió nada -> bienvenida normal: ' + w.__nav);

  w = await registro({ url: 'https://inglesconleo.com/miembros.html?modo=registro', profile: free, fromSignup: true, practica: { u: P, t: ahora - 30 * 3600e3 } });
  ok(w.__nav === null, 'práctica de hace 30 h -> bienvenida normal: ' + w.__nav);

  w = await registro({ url: 'https://inglesconleo.com/miembros.html?modo=registro', profile: free, fromSignup: true });
  ok(w.__nav === null, 'cuenta nueva sin práctica -> bienvenida normal (su primer ejercicio desde ahí): ' + w.__nav);

  for(const malo of ['https://evil.com/x.html', 'javascript:alert(1)', 'miembros.html?pagar=1', 'academia.html', 'practica.html?tema=<script>']){
    w = await registro({ url: 'https://inglesconleo.com/miembros.html?modo=registro', profile: free, fromSignup: true, practica: { u: malo, t: ahora } });
    ok(w.__nav === null || (w.__nav.indexOf('practica.html') === 0 && w.__nav.indexOf('<') === -1 && w.__nav.indexOf('evil') === -1), 'dirección manipulada ' + malo + ' -> ' + w.__nav);
  }
  w = await registro({ url: 'https://inglesconleo.com/miembros.html?modo=registro', profile: free, fromSignup: true, practica: 'no es json' });
  ok(w.__nav === null, 'dato roto -> bienvenida normal: ' + w.__nav);

  w = await registro({ url: 'https://inglesconleo.com/miembros.html?modo=registro&volver=practica.html%3Fskill%3Dgrammar%26tema%3Dcausativos', profile: free, fromSignup: true, practica: { u: P, t: ahora } });
  ok(w.__nav === 'practica.html?skill=grammar&tema=causativos&cuenta=nueva', '?volver= sigue mandando: ' + w.__nav);

  w = await registro({ url: 'https://inglesconleo.com/miembros.html?modo=registro&pagar=1', profile: free, fromSignup: true, practica: { u: P, t: ahora } });
  ok(!w.__nav || w.__nav.indexOf('practica.html') !== 0, '?pagar=1 sigue yendo al pago: ' + w.__nav);

  w = await registro({ url: 'https://inglesconleo.com/miembros.html', profile: free, fromSignup: false, practica: { u: P, t: ahora } });
  ok(w.__nav === null, 'entrar (no registrarse) no redirige: ' + w.__nav);

  // Bienvenida: opción de explorar la Academia
  {
    const b = page('<!doctype html><body></body>', 'https://inglesconleo.com/miembros.html');
    load(b, ['data.js', 'temas.js', 'app.js']);
    b.run('localStorage.clear(); window.__ev = []; trackLeoEvent = function(n){ __ev.push(n); }; pushProfileToCloud = function(){ return Promise.resolve(); }; saveNameToCloud = function(){};');
    b.run("initOnboarding(function(p, eligio){ window.__onb = { eligio: eligio, src: p.src }; }, { cta: 'Empezar mi primera práctica', academia: true });");
    const link = b.document.getElementById('onbAcademia');
    ok(!!link && link.textContent === 'Prefiero explorar la Academia' && link.getAttribute('href') === 'academia.html', 'la bienvenida ofrece explorar la Academia');
    ok(!!b.document.getElementById('onbSkip'), 'sigue la opción «Saltar por ahora»');
    ok(/Empezar mi primera práctica/.test(b.document.body.textContent), 'el botón principal sigue siendo su primer ejercicio');
    if(link){ link.click(); await sleep(20); }
    ok(b.__onb && b.__onb.eligio === false && b.__onb.src === 'skipped', 'explorar la Academia cuenta como saltar (nivel provisional): ' + JSON.stringify(b.__onb));
    ok(b.__ev.includes('onboarding_academia'), 'mide la elección de la Academia');
    ok(!b.document.querySelector('.onb-overlay'), 'la bienvenida se cierra');

    const c = page('<!doctype html><body></body>', 'https://inglesconleo.com/practica.html');
    load(c, ['data.js', 'temas.js', 'app.js']);
    c.run('localStorage.clear(); pushProfileToCloud = function(){ return Promise.resolve(); }; saveNameToCloud = function(){};');
    c.run("initOnboarding(function(){}, { cta: 'Empezar' });");
    ok(!c.document.getElementById('onbAcademia') && !!c.document.getElementById('onbSkip'), 'otras páginas: la bienvenida no cambia');
  }

  if(fails.length){ console.log('registro-continuar.e2e: ' + fails.length + ' de ' + checks + ' fallan'); fails.forEach(f => console.log('  FAIL ' + f)); console.log('FALLA: registro-continuar'); process.exit(1); }
  console.log('registro-continuar.e2e: ' + checks + ' comprobaciones, todas bien');
})();
