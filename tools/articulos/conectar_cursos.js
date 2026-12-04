#!/usr/bin/env node
/* Conecta artículos con su práctica gratis y su curso de la academia (recuadro arriba, antes del índice).
   - Curso gratis (TO BE, Pasado simple): «Empezar curso gratis» (cuenta gratis; vuelve directo al curso).
   - Curso de miembros: primero «Practicar gratis» el tema (sin registro) y, como opción, «Ver el curso».
   Nada es obligatorio: el artículo, sus enlaces y sus ejercicios siguen igual. Idempotente: reemplaza su propio bloque
   (marcado con <!-- curso-articulo:auto -->) y no toca artículos que ya tienen un recuadro de curso hecho a mano.
   Comprueba que cada práctica tenga 3+ ejercicios gratis y que el curso corresponda al tema.
   Uso: node tools/articulos/conectar_cursos.js   ·  --comprobar  solo valida */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..', '..');
// artículo → curso (y tema de práctica para cursos de miembros). Para agregar uno: una línea más.
const LISTA = [
  { art: 'articulo-did-was-were.html', curso: 'pasado-simple' },
  { art: 'articulo-verbos-irregulares.html', curso: 'pasado-simple' },
  { art: 'articulo-be-do-have.html', curso: 'to-be' },
  { art: 'articulo-como-aprender-ingles-desde-cero.html', curso: 'to-be' },
  { art: 'articulo-pronombres-personales-ingles.html', curso: 'pronombres', tema: 'pronombres' },
  { art: 'articulo-articulos-a-an-the.html', curso: 'articulos', tema: 'a-an' },
  { art: 'articulo-adjetivos-posesivos-ingles.html', curso: 'posesivos', tema: 'posesivos' },
  { art: 'articulo-there-is-there-are.html', curso: 'there-is-are', tema: 'there-is-are' },
  { art: 'articulo-verbos-modales.html', curso: 'can', tema: 'can-cant' },
  { art: 'articulo-presente-simple.html', curso: 'presente-simple', tema: 'presente-simple' },
  { art: 'articulo-adverbios-de-frecuencia-ingles.html', curso: 'presente-simple', tema: 'presente-simple' },
  { art: 'articulo-do-vs-does.html', curso: 'do-does', tema: 'do-does' },
  { art: 'articulo-in-on-at.html', curso: 'in-on-at', tema: 'in-on-at' },
  { art: 'articulo-como-hacer-preguntas-en-ingles.html', curso: 'wh', tema: 'question-words' },
  { art: 'articulo-presente-continuo.html', curso: 'presente-continuo', tema: 'presente-continuo' },
  { art: 'articulo-comparativos-y-superlativos.html', curso: 'comparativos', tema: 'comparativos' }
];
// Artículos para quien empieza o duda de su nivel: un recuadro opcional al test rápido (con «practicar ya» al lado).
const LISTA_TEST = ['articulo-niveles-de-ingles.html', 'articulo-cuanto-tiempo-aprender-ingles.html', 'articulo-clases-de-ingles-online.html'];
const NOMBRE = { 'to-be': 'TO BE', 'pasado-simple': 'Pasado simple', pronombres: 'Pronombres personales', articulos: 'Artículos y plurales',
  posesivos: 'Posesivos y demostrativos', 'there-is-are': 'THERE IS / THERE ARE', can: "CAN / CAN'T", 'presente-simple': 'Presente simple',
  'do-does': 'DO / DOES', 'in-on-at': 'IN / ON / AT', wh: 'WH-QUESTIONS', 'presente-continuo': 'Presente continuo',
  'much-many': 'MUCH / MANY', comparativos: 'Comparativos y superlativos' };
const MARCA = '<!-- curso-articulo:auto -->';

function app(){
  const noop = () => {}, el = () => ({ style:{}, classList:{ add:noop, remove:noop, toggle:noop, contains:() => false }, setAttribute:noop, appendChild:noop, addEventListener:noop, querySelector:() => null, querySelectorAll:() => [] });
  const st = {}; const ctx = { console, Math, Date, JSON, Map, Set, Array, Object, String, Number, Promise, setTimeout, clearTimeout, URLSearchParams,
    localStorage:{ getItem:k => k in st ? st[k] : null, setItem:(k, v) => { st[k] = String(v); }, removeItem:noop }, sessionStorage:{ getItem:() => null, setItem:noop, removeItem:noop },
    document:{ addEventListener:noop, querySelector:() => null, querySelectorAll:() => [], getElementById:() => null, readyState:'complete', body:el(), documentElement:el(), createElement:el, head:el() },
    location:{ hash:'', search:'', pathname:'/' }, navigator:{ userAgent:'node' }, addEventListener:noop,
    MutationObserver:function(){ return { observe:noop }; }, IntersectionObserver:function(){ return { observe:noop }; }, matchMedia:() => ({ matches:false, addEventListener:noop }) };
  ctx.window = ctx; vm.createContext(ctx);
  ['data.js', 'temas.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx));
  vm.runInContext(fs.readFileSync(path.join(root, 'app.js'), 'utf8') + ';this.__v = { freeGrammarItemsOfTema, LEVELS, academiaCourseForTema, ACADEMIA_COURSE_BY_TEMA, TEMA_BY_ID };', ctx);
  return ctx.__v;
}
function bloque(x, V){
  const slug = x.art.replace(/\.html$/, ''), n = NOMBRE[x.curso];
  const curso = 'academia.html?curso=' + x.curso + '&amp;desde=' + slug;
  if(!x.tema) return `    <div class="ap-callout ap-course ac-live-only" data-art-curso="${x.curso}">${MARCA}
      <p class="ap-course-t">Sigue con el curso gratis de ${n}</p>
      <p>Lecciones cortas con el Profe Leo, ejercicios para practicar, evaluación final e insignia.</p>
      <p class="ap-course-note">Gratis con tu cuenta: la creas en un minuto y vuelves directo al curso.</p>
      <a href="${curso}" class="btn btn-primary ap-course-btn">Empezar curso gratis</a>
    </div>
`;
  const label = V.TEMA_BY_ID[x.tema].label;
  return `    <div class="ap-callout ap-course ac-live-only" data-art-curso="${x.curso}">${MARCA}
      <p class="ap-course-t">Practica ${label} ahora, gratis</p>
      <p>Ejercicios cortos con explicación, sin registrarte. Si prefieres ir paso a paso, el curso ${n} de la academia tiene lecciones, evaluación e insignia.</p>
      <a href="practica.html?skill=grammar&amp;tema=${x.tema}" class="btn btn-primary ap-course-btn">Practicar gratis</a>
      <p class="ap-course-note" style="margin:12px 0 0;"><a href="${curso}">Ver el curso ${n}</a> (incluido en la membresía)</p>
    </div>
`;
}

const V = app(), errores = [], cambios = [];
const MARCA_T = '<!-- test-rapido:auto -->';
function insertar(s, b){
  let i = s.indexOf('<div class="article-toc" id="indice">');
  if(i < 0){ const body = s.indexOf('class="article-body'); i = body < 0 ? -1 : s.indexOf('<h2', body); }
  if(i < 0) return null;
  const ini = s.lastIndexOf('\n', i) + 1; return s.slice(0, ini) + b + s.slice(ini);
}
LISTA_TEST.forEach(a => {
  const f = path.join(root, a); if(!fs.existsSync(f)) return errores.push(a + ': no existe');
  let s = fs.readFileSync(f, 'utf8').replace(/    <div class="ap-callout" data-art-test><!-- test-rapido:auto -->[\s\S]*?\n    <\/div>\n/, '');
  const b = `    <div class="ap-callout" data-art-test>${MARCA_T}
      <p>¿No sabes por dónde empezar? Responde 5 preguntas y te recomendamos un curso o una práctica. Es opcional.</p>
      <p><a href="test-rapido.html">Hacer el test rápido</a> · <a href="practica.html?empezar=1">Practicar ya</a></p>
    </div>
`;
  const n = insertar(s, b); if(!n) return errores.push(a + ': no encontré dónde ponerlo'); cambios.push([f, n]);
});
const gratisAc = new Set(Object.values(V.ACADEMIA_COURSE_BY_TEMA).filter(c => c.gratis).map(c => c.course));
LISTA.forEach(x => {
  const f = path.join(root, x.art);
  if(!fs.existsSync(f)) return errores.push(x.art + ': no existe');
  if(!NOMBRE[x.curso]) return errores.push(x.art + ': curso desconocido ' + x.curso);
  if(!x.tema && !gratisAc.has(x.curso)) errores.push(x.art + ': ' + x.curso + ' no es gratis: necesita «tema» de práctica');
  if(x.tema){
    const max = Math.max(0, ...V.LEVELS.map(l => V.freeGrammarItemsOfTema(l, x.tema).length));
    if(max < 3) errores.push(x.art + ': ' + x.tema + ' tiene ' + max + ' ejercicios gratis');
    const c = V.academiaCourseForTema(x.tema); if(!c || c.course !== x.curso) errores.push(x.art + ': ' + x.tema + ' no es del curso ' + x.curso);
  }
  let s = fs.readFileSync(f, 'utf8');
  if(s.includes('ap-course') && !s.includes(MARCA)) return errores.push(x.art + ': ya tiene un recuadro de curso hecho a mano');
  s = s.replace(/    <div class="ap-callout ap-course ac-live-only" data-art-curso="[a-z-]+"><!-- curso-articulo:auto -->[\s\S]*?\n    <\/div>\n/, '');
  const b = bloque(x, V);
  let i = s.indexOf('<div class="article-toc" id="indice">');
  if(i < 0){ const body = s.indexOf('class="article-body'); i = body < 0 ? -1 : s.indexOf('<h2', body); }
  if(i < 0) return errores.push(x.art + ': no encontré dónde ponerlo (índice o primer h2)');
  const ini = s.lastIndexOf('\n', i) + 1;
  cambios.push([f, s.slice(0, ini) + b + s.slice(ini)]);
});
if(errores.length){ console.error('No se cambió nada:\n- ' + errores.join('\n- ')); process.exit(1); }
if(!process.argv.includes('--comprobar')) cambios.forEach(([f, s]) => fs.writeFileSync(f, s));
console.log((process.argv.includes('--comprobar') ? 'ok, ' : 'Listo: ') + cambios.length + ' artículos conectados');
