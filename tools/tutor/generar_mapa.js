#!/usr/bin/env node
/* Genera riso/riso-mapa.js: el MAPA COMPLETO de Inglés con Leo para Riso (todos los enlaces juntos, sin IA).
   Fuentes (nada se escribe a mano dos veces):
   - articulos.html: cada tarjeta de artículo (título, descripción, etiqueta y palabras de búsqueda);
   - el <title> y la meta description de cualquier página del sitemap que no tenga tarjeta;
   - academia-data.js: los 20 cursos de la academia (y cuáles son gratis con cuenta);
   - la lista SECCIONES de abajo: las páginas principales (práctica, cuenta, app, exámenes de miembros...).
   Cada página lleva «s» (quién la puede abrir): todos | miembro. A quien no es miembro, Riso nunca le muestra
   una página «miembro» (chatbot.js además la cambia por su versión gratis con destinoPara).
   Uso (desde la carpeta inglesconLeo): node tools/tutor/generar_mapa.js   (lo hace Claude) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..', '..');
const leer = f => fs.readFileSync(path.join(root, f), 'utf8');
const limpio = s => String(s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/\s+/g, ' ').trim();
const sinMarca = t => limpio(t).replace(/\s*[|·-]\s*Ingl[eé]s con Leo\s*$/i, '').replace(/\s*-\s*Miembros\s*$/i, '').trim();

// Grupos, en el orden en que se muestran.
const GRUPOS = [
  ['empezar', '🚀', 'Empieza aquí'],
  ['academia', '🎓', 'Cursos de la academia'],
  ['practicar', '✍️', 'Practicar'],
  ['gramatica', '📘', 'Gramática'],
  ['vocabulario', '💬', 'Vocabulario, pronunciación y conversación'],
  ['trabajo', '💼', 'Inglés para el trabajo y entrevistas'],
  ['viajar', '✈️', 'Inglés para viajar'],
  ['examenes', '📝', 'Exámenes internacionales'],
  ['recursos', '📚', 'Más recursos'],
  ['cuenta', '👤', 'Tu cuenta, la app y ayuda']
];

// Páginas principales (las que no son artículos). k = palabras con las que la gente las busca.
const SECCIONES = [
  { u: 'articulo-como-aprender-ingles-desde-cero.html', g: 'empezar', t: 'Cómo aprender inglés desde cero', k: 'empezar desde cero principiante por donde empiezo no se nada ruta paso a paso' },
  { u: 'test-de-nivel-de-ingles.html', g: 'empezar', t: 'Test de nivel de inglés', k: 'test nivel examen prueba de nivel saber mi nivel a1 a2 b1 b2 c1' },
  { u: 'test-rapido.html', g: 'empezar', t: 'Test rápido de 5 preguntas', k: 'test rapido 5 preguntas por donde empezar' },
  { u: 'articulo-niveles-de-ingles.html', g: 'empezar', t: 'Niveles de inglés A1 a C1', k: 'niveles a1 a2 b1 b2 c1 c2 marco europeo' },
  { u: 'academia-de-ingles.html', g: 'academia', t: 'La academia: todos los cursos', d: 'Ruta «Fundamentos del inglés», de TO BE a Comparativos y superlativos.', k: 'academia cursos curso ruta temario lecciones insignia' },
  { u: 'practica.html', g: 'practicar', t: 'Práctica gratis (sin cuenta)', k: 'practicar gratis ejercicios practica sin cuenta gramatica vocabulario listening speaking writing' },
  { u: 'practica-miembros.html', g: 'practicar', t: 'Práctica de miembros (todas las habilidades)', k: 'practica miembros ejercicios sin limite', s: 'miembro' },
  { u: 'gramatica.html', g: 'practicar', t: 'Practicar gramática', k: 'gramatica grammar ejercicios', s: 'miembro' },
  { u: 'vocabulario.html', g: 'practicar', t: 'Practicar vocabulario', k: 'vocabulario vocabulary palabras ejercicios', s: 'miembro' },
  { u: 'listening.html', g: 'practicar', t: 'Practicar listening', k: 'listening escuchar audio comprension auditiva', s: 'miembro' },
  { u: 'speaking.html', g: 'practicar', t: 'Practicar speaking', k: 'speaking hablar pronunciar grabarme', s: 'miembro' },
  { u: 'writing.html', g: 'practicar', t: 'Practicar writing', k: 'writing escribir redaccion escritura', s: 'miembro' },
  { u: 'lectura.html', g: 'practicar', t: 'Practicar lectura', k: 'lectura reading leer textos', s: 'miembro' },
  { u: 'mixto.html', g: 'practicar', t: 'Práctica mixta', k: 'mixto mezcla todas las habilidades repaso', s: 'miembro' },
  { u: 'plan-estudio.html', g: 'practicar', t: 'Tu plan de estudio', k: 'plan de estudio plan hoy que hago hoy', s: 'miembro' },
  { u: 'errores.html', g: 'practicar', t: 'Tus errores para repasar', k: 'mis errores repasar fallos', s: 'miembro' },
  { u: 'progreso.html', g: 'practicar', t: 'Tu progreso', k: 'progreso estadisticas avance racha', s: 'miembro' },
  { u: 'palabras.html', g: 'practicar', t: 'Mis palabras', k: 'mis palabras guardadas tarjetas repaso vocabulario personal', s: 'miembro' },
  { u: 'juego.html', g: 'practicar', t: 'Juego English Rush', k: 'juego jugar english rush divertido' },
  { u: 'ejercicios-ingles-a1.html', g: 'practicar', t: 'Ejercicios de inglés A1 con respuestas', k: 'ejercicios a1 principiantes respuestas' },
  { u: 'ejercicios-presente-simple-ingles.html', g: 'practicar', t: 'Ejercicios de presente simple', k: 'ejercicios presente simple respuestas' },
  { u: 'examenes.html', g: 'examenes', t: 'Preparación de exámenes (miembros)', k: 'examenes preparacion toefl ielts toeic cambridge', s: 'miembro' },
  { u: 'toefl.html', g: 'examenes', t: 'Práctica TOEFL', k: 'toefl practica', s: 'miembro' },
  { u: 'ielts.html', g: 'examenes', t: 'Práctica IELTS', k: 'ielts practica', s: 'miembro' },
  { u: 'toeic.html', g: 'examenes', t: 'Práctica TOEIC', k: 'toeic practica', s: 'miembro' },
  { u: 'cambridge.html', g: 'examenes', t: 'Práctica Cambridge (B1, B2, C1)', k: 'cambridge first preliminary advanced b2 first', s: 'miembro' },
  { u: 'glosario-ingles/', g: 'recursos', t: 'Glosario de inglés', k: 'glosario significado palabras diferencias diccionario' },
  { u: 'libro-100-errores-comunes-ingles.html', g: 'recursos', t: 'Libro: 100 errores comunes en inglés', k: 'libro pdf 100 errores comunes ebook' },
  { u: 'articulos.html', g: 'recursos', t: 'Todas las guías de Aprende inglés', k: 'articulos guias blog aprende ingles clases todas' },
  { u: 'clases-particulares.html', g: 'recursos', t: 'Clases particulares con Leo', k: 'clases particulares profesor privado en vivo videollamada tutor' },
  { u: 'sobre-leo.html', g: 'recursos', t: 'Conoce al Profe Leo', k: 'profe leo quien es leo sobre leo metodo leo' },
  { u: 'miembros.html', g: 'cuenta', t: 'Crear tu cuenta o entrar', k: 'cuenta registrarme crear cuenta entrar login iniciar sesion panel miembros membresia precio' },
  { u: 'app.html', g: 'cuenta', t: 'Instalar la app', k: 'app aplicacion instalar descargar celular android iphone' },
  { u: 'terminos.html', g: 'cuenta', t: 'Términos, cancelación y reembolsos', k: 'terminos condiciones cancelacion reembolso politica' },
  { u: 'privacidad.html', g: 'cuenta', t: 'Privacidad', k: 'privacidad datos personales' },
  { u: 'eliminar-cuenta.html', g: 'cuenta', t: 'Eliminar tu cuenta', k: 'eliminar borrar cuenta mis datos' }
];
// Etiqueta de la tarjeta en articulos.html → grupo.
const POR_ETIQUETA = { 'Gramática': 'gramatica', 'Vocabulario': 'vocabulario', 'Conversación': 'vocabulario', 'Pronunciación': 'vocabulario', 'Listening A1': 'vocabulario',
  'Inglés A1': 'vocabulario', 'Hábitos': 'empezar', 'Guía': 'empezar', 'Niveles': 'empezar', 'Test gratis': 'empezar', 'Práctica A1': 'practicar', 'Clases': 'recursos',
  'Inglés para el trabajo': 'trabajo', 'Entrevistas': 'trabajo', 'Inglés para viajar': 'viajar', 'Exámenes': 'examenes' };

const paginas = new Map();
function poner(p) { if (!paginas.has(p.u)) paginas.set(p.u, p); else Object.assign(paginas.get(p.u), Object.fromEntries(Object.entries(p).filter(([k, v]) => v && !paginas.get(p.u)[k]))); }
SECCIONES.forEach(s => poner(Object.assign({ s: 'todos', d: '' }, s)));

// Tarjetas de articulos.html.
const html = leer('articulos.html');
const re = /<a href="([^"]+)" class="article-card[^"]*"([^>]*)>([\s\S]*?)<\/a>/g;
let m;
while ((m = re.exec(html))) {
  const u = m[1], attrs = m[2], cuerpo = m[3];
  if (/^https?:/.test(u) || !fs.existsSync(path.join(root, u.split('#')[0]))) continue;
  const tag = limpio((/<span class="tag">([\s\S]*?)<\/span>/.exec(cuerpo) || [])[1]);
  const t = limpio((/<h3>([\s\S]*?)<\/h3>/.exec(cuerpo) || [])[1]);
  const d = limpio((/<p>([\s\S]*?)<\/p>/.exec(cuerpo) || [])[1]);
  const k = limpio((/data-search-keywords="([^"]*)"/.exec(attrs) || [])[1]);
  if (!t) continue;
  const g = POR_ETIQUETA[tag] || (/entrevista|trabajo|correo|reunion|llamada|cliente|call center|ventas/i.test(t) ? 'trabajo' : /toefl|ielts|toeic/i.test(t) ? 'examenes' : 'gramatica');
  poner({ u, g, t, d, k, s: 'todos', tag });
}
// Páginas del sitemap sin tarjeta: su <title> y su meta description.
const sitemap = leer('sitemap.xml').match(/<loc>[^<]+<\/loc>/g).map(x => x.replace(/<\/?loc>/g, '').replace('https://inglesconleo.com/', '')).filter(u => u && !/^glosario\//.test(u));
for (const u of sitemap) {
  if (paginas.has(u) || u === '' || u === 'index.html') continue;
  const f = path.join(root, u); if (!fs.existsSync(f)) continue;
  const src = fs.readFileSync(f, 'utf8');
  const t = sinMarca((/<title>([\s\S]*?)<\/title>/.exec(src) || [])[1]);
  const d = limpio((/<meta name="description" content="([^"]*)"/.exec(src) || [])[1]);
  const g = /entrevista|trabajo|correo|reunion|llamada|cliente|call-center|ventas|meseros|cajeros|recepcion/.test(u) ? 'trabajo' : /aeropuerto|hotel|restaurante|migracion/.test(u) ? 'viajar' : /toefl|ielts|toeic/.test(u) ? 'examenes' : /vocabulario|numeros|abecedario|dias|hora|pronunciacion|conversar|listening|rutina/.test(u) ? 'vocabulario' : /^articulo-/.test(u) ? 'gramatica' : 'recursos';
  poner({ u, g, t, d, k: '', s: 'todos' });
}
// Cursos de la academia (academia-data.js).
const ctx = { console, document: { addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; } }, location: { hash: '' } }; ctx.window = ctx; vm.createContext(ctx);
let cursos = [];
try {
  vm.runInContext(leer('academia-data.js'), ctx);
  const src = leer('academia-data.js');
  const ruta = /title:\s*'Fundamentos del inglés'[\s\S]*?\]/.exec(src)[0];
  const re2 = /\{\s*id:\s*'([^']+)',\s*title:\s*("[^"]*"|'[^']*')(?:[^}]*blurb:\s*'([^']*)')?/g; let c;
  const gratis = new Set(['to-be', 'pasado-simple']);   // completos con cuenta gratis (lo decide el servidor: academia_courses.members_only=false)
  // un curso oculto hasta su lanzamiento (soon: true, como los de la Etapa 4) no se anuncia
  while ((c = re2.exec(ruta))) if (!/soon:\s*true/.test(ruta.slice(c.index, ruta.indexOf('}', c.index)))) cursos.push({ id: c[1], t: c[2].slice(1, -1), d: c[3] || (c[1] === 'to-be' ? 'Am, is y are: ser y estar.' : ''), gratis: gratis.has(c[1]) });
} catch (e) { console.error('No pude leer los cursos de academia-data.js: ' + e.message); process.exit(1); }
if (cursos.length !== 20) { console.error('Esperaba 20 cursos y encontré ' + cursos.length); process.exit(1); }

const lista = [...paginas.values()].map(p => [p.u, p.g, p.t, p.d || '', (p.k || '').toLowerCase(), p.s === 'miembro' ? 1 : 0]);
const orden = GRUPOS.map(g => g[0]);
lista.sort((a, b) => orden.indexOf(a[1]) - orden.indexOf(b[1]));
const malos = lista.filter(p => orden.indexOf(p[1]) < 0); if (malos.length) { console.error('Grupo desconocido: ' + malos.map(x => x[0])); process.exit(1); }
const faltan = lista.filter(p => !/\/$/.test(p[0]) && !fs.existsSync(path.join(root, p[0].split(/[?#]/)[0]))); if (faltan.length) { console.error('No existen: ' + faltan.map(x => x[0])); process.exit(1); }

const datos = { grupos: GRUPOS, paginas: lista, cursos: cursos.map(c => [c.id, c.t, c.d, c.gratis ? 1 : 0]) };
const out = '/* Generado por tools/tutor/generar_mapa.js (articulos.html, sitemap.xml, academia-data.js). No editar a mano.\n' +
  '   paginas: [url, grupo, título, descripción, palabras de búsqueda, 1 = solo miembros]; cursos: [id, título, descripción, 1 = gratis con cuenta] */\n' +
  '(function(r){ r.RISO_MAPA = ' + JSON.stringify(datos) + '; })(typeof window !== \'undefined\' ? window : globalThis);\n';
fs.writeFileSync(path.join(root, 'riso', 'riso-mapa.js'), out);
console.log('riso-mapa.js: ' + lista.length + ' páginas, ' + cursos.length + ' cursos, ' + Math.round(out.length / 1024) + ' KB');
