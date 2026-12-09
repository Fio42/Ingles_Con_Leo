#!/usr/bin/env node
/* Enlaces cortos de los videos de Leo: inglesconleo.com/v/<slug>/ lleva directo al ejercicio del tema del video.
   Fuente única: tools/videos/enlaces.csv (slug, titulo, tema, destino). Con «tema», el destino es la práctica gratis de ese
   tema (practica.html?skill=grammar&tema=<id>) y se COMPRUEBA que tenga al menos 3 ejercicios gratis. Con «destino», se usa tal cual
   (por ejemplo el curso: academia.html?curso=to-be&empezar=1) y se comprueba que la página exista.
   Genera: v/<slug>/index.html (redirección con utm y origen guardado 30 días) y v/index.html (página para la biografía).
   La red se indica con ?r=fb|tt|ig|yt (en la biografía de cada red: inglesconleo.com/v/?r=tt). Sin servidor, costo $0.
   Uso (desde la carpeta del proyecto):  node tools/videos/generar_enlaces.js        · --comprobar  solo valida, no escribe */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..', '..');
const SOLO_COMPROBAR = process.argv.includes('--comprobar');

function leerCsv(f){
  const filas = []; const txt = fs.readFileSync(f, 'utf8').replace(/\r/g, '').trim().split('\n');
  const cab = txt.shift().split(',');
  txt.forEach(l => { const c = []; let cur = '', q = false; for(const ch of l){ if(ch === '"'){ q = !q; continue; } if(ch === ',' && !q){ c.push(cur); cur = ''; continue; } cur += ch; } c.push(cur);
    const o = {}; cab.forEach((k, i) => o[k.trim()] = (c[i] || '').trim()); if(o.slug) filas.push(o); });
  return filas;
}
// Cuántos ejercicios GRATIS tiene un tema (mismo cálculo que la práctica real, con app.js, data.js y temas.js reales).
function contadorGratis(){
  const noop = () => {}, el = () => ({ style:{}, classList:{ add:noop, remove:noop, toggle:noop, contains:() => false }, setAttribute:noop, appendChild:noop, addEventListener:noop, querySelector:() => null, querySelectorAll:() => [] });
  const store = {};
  const ctx = { console, Math, Date, JSON, Map, Set, Array, Object, String, Number, Promise, setTimeout, clearTimeout, URLSearchParams,
    localStorage:{ getItem:k => k in store ? store[k] : null, setItem:(k, v) => { store[k] = String(v); }, removeItem:k => { delete store[k]; } },
    sessionStorage:{ getItem:() => null, setItem:noop, removeItem:noop },
    document:{ addEventListener:noop, querySelector:() => null, querySelectorAll:() => [], getElementById:() => null, readyState:'complete', body:el(), documentElement:el(), createElement:el, head:el() },
    location:{ hash:'', search:'', pathname:'/' }, navigator:{ userAgent:'node' }, addEventListener:noop,
    MutationObserver:function(){ return { observe:noop }; }, IntersectionObserver:function(){ return { observe:noop }; }, matchMedia:() => ({ matches:false, addEventListener:noop }) };
  ctx.window = ctx; vm.createContext(ctx);
  ['data.js', 'temas.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx));
  vm.runInContext(fs.readFileSync(path.join(root, 'app.js'), 'utf8') + ';this.__v = { freeGrammarItemsOfTema, LEVELS, TEMA_BY_ID };', ctx);
  const V = ctx.__v;
  return id => ({ existe: !!V.TEMA_BY_ID[id], label: V.TEMA_BY_ID[id] && V.TEMA_BY_ID[id].label, max: Math.max(0, ...V.LEVELS.map(l => V.freeGrammarItemsOfTema(l, id).length)) });
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));

const filas = leerCsv(path.join(__dirname, 'enlaces.csv'));
const gratis = contadorGratis();
const errores = [], vistos = new Set();
filas.forEach(f => {
  if(!/^[a-z0-9-]{2,60}$/.test(f.slug)) errores.push(f.slug + ': el slug solo puede tener minúsculas, números y guiones');
  if(vistos.has(f.slug)) errores.push(f.slug + ': repetido'); vistos.add(f.slug);
  if(f.tema){
    const g = gratis(f.tema);
    if(!g.existe) errores.push(f.slug + ': el tema «' + f.tema + '» no existe en temas.js');
    else if(g.max < 3) errores.push(f.slug + ': «' + f.tema + '» tiene ' + g.max + ' ejercicios gratis (mínimo 3). Usa un «destino» (curso o artículo).');
    f.url = 'practica.html?skill=grammar&tema=' + encodeURIComponent(f.tema); f.detalle = g.max + ' ejercicios gratis';
  } else if(f.destino){
    const pagina = f.destino.split(/[?#]/)[0];
    if(!fs.existsSync(path.join(root, pagina))) errores.push(f.slug + ': la página «' + pagina + '» no existe');
    f.url = f.destino; f.detalle = 'destino fijo';
  } else errores.push(f.slug + ': falta «tema» o «destino»');
});
if(errores.length){ console.error('No se generó nada:\n- ' + errores.join('\n- ')); process.exit(1); }
filas.forEach(f => console.log('ok  /v/' + f.slug + '/  →  ' + f.url + '  (' + f.detalle + ')'));
if(SOLO_COMPROBAR) process.exit(0);

const REDES = "{fb:'facebook',tt:'tiktok',ig:'instagram',yt:'youtube'}";
function redireccion(f){
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(f.titulo)} · Inglés con Leo</title>
<script>
(function(){
  var destino = ${JSON.stringify(f.url)}, video = ${JSON.stringify(f.slug)};
  var r = ''; try{ r = (new URLSearchParams(location.search).get('r') || '').toLowerCase(); }catch(e){}
  var red = (${REDES})[r] || 'video';
  // Origen del primer video que trajo a esta persona (30 días). Viaja en los eventos de registro y primera actividad.
  // Solo el nombre del video y la red, nada personal. Con «No rastrear» o Global Privacy Control activado no se guarda.
  var noRastrear = false; try{ noRastrear = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1'; }catch(e){}
  if(!noRastrear) try{ var o = JSON.parse(localStorage.getItem('icl_origen_video') || 'null'); if(!o || Date.now() - o.t > 2592e6) localStorage.setItem('icl_origen_video', JSON.stringify({ s: video, r: red, t: Date.now() })); }catch(e){}
  location.replace('/' + destino + (destino.indexOf('?') < 0 ? '?' : '&') + 'utm_source=' + red + '&utm_medium=social&utm_campaign=' + video);
})();
</script></head>
<body><p><a href="/${esc(f.url)}">Ir a ${esc(f.titulo)}</a></p></body></html>
`;
}
function biografia(lista){
  const tarjetas = lista.map(f => `    <a class="v" href="/v/${f.slug}/" data-v="${f.slug}"><b>${esc(f.titulo)}</b><span>${f.tema ? 'Practica este tema gratis' : 'Curso completo gratis con tu cuenta'}</span></a>`).join('\n');
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>Practica lo que viste en el video · Inglés con Leo</title>
<link rel="icon" href="/favicon.ico">
<style>
:root{--bg:#F7F5EF;--card:#fff;--ink:#1B2030;--soft:#555C6E;--violet:#3554F0;--btn:#3554F0;--line:#E7E2D6}
@media (prefers-color-scheme:dark){:root{--bg:#0E1020;--card:#171A2C;--ink:#EEF0F7;--soft:#AAB1C4;--violet:#8E9DFF;--line:#2B2F48}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
main{max-width:520px;margin:0 auto;padding:22px 16px 40px}
.top{display:flex;align-items:center;gap:12px}.top img{width:52px;height:52px;border-radius:50%}
h1{font-size:22px;line-height:1.2;margin:16px 0 6px}p{margin:0 0 16px;color:var(--soft)}
.cta{display:block;text-align:center;background:var(--btn);color:#fff;font-weight:700;text-decoration:none;padding:14px;border-radius:14px;margin-bottom:18px}
.opc{margin:-6px 0 18px;font-size:15px;color:var(--soft)}.opc a{color:var(--violet);font-weight:600}
.v{display:block;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:13px 14px;margin-bottom:10px;color:var(--ink);text-decoration:none}
.v b{display:block;font-size:17px}.v span{color:var(--violet);font-weight:600;font-size:14px}
.v:focus-visible,.cta:focus-visible{outline:3px solid var(--violet);outline-offset:2px}
</style>
<script>
(function(){ // la red viene del enlace de cada biografía: /v/?r=tt
  var r = ''; try{ r = (new URLSearchParams(location.search).get('r') || '').toLowerCase(); }catch(e){}
  if(!r) return; document.addEventListener('DOMContentLoaded', function(){ document.querySelectorAll('a[href^="/v/"]').forEach(function(a){ a.href += '?r=' + encodeURIComponent(r); }); var c = document.querySelector('.cta'); if(c) c.href += '&utm_source=' + ({fb:'facebook',tt:'tiktok',ig:'instagram',yt:'youtube'}[r] || 'video') + '&utm_medium=social&utm_campaign=biografia'; });
})();
</script></head>
<body><main>
  <div class="top"><img src="/v2/leo/leo-profe.webp" alt="" width="52" height="52"><b>Inglés con Leo</b></div>
  <h1>Practica lo que viste en el video</h1>
  <p>Toca el tema del video y empieza a practicar en segundos. Los ejercicios son gratis y no necesitas registrarte.</p>
  <a class="cta" href="/practica.html?empezar=1">Practicar inglés gratis ahora</a>
  <p class="opc">¿No sabes por dónde empezar? <a href="/test-rapido.html">Test rápido de 1 minuto</a> (opcional)</p>
${tarjetas}
</main></body></html>
`;
}
const vdir = path.join(root, 'v');
filas.forEach(f => { fs.mkdirSync(path.join(vdir, f.slug), { recursive: true }); fs.writeFileSync(path.join(vdir, f.slug, 'index.html'), redireccion(f)); });
fs.writeFileSync(path.join(vdir, 'index.html'), biografia(filas.filter(f => f.biografia !== 'no').slice().reverse()));   // biografia=no: dirección corta extra (alias) que no se repite en la lista
console.log('Generadas ' + filas.length + ' páginas en v/ y la página de biografía v/index.html');
