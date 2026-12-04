#!/usr/bin/env node
/* Genera riso/riso-sitio-indice.js: el ÍNDICE DEL SITIO de Riso AI («sabe todo el sitio», dic 2026). Sin IA y sin costo:
   - sec: cada sección (h2) de las clases del Profe Leo (articulo-*.html): sus primeras frases y sus ejemplos;
   - faq: las preguntas frecuentes de cada clase (datos estructurados FAQPage);
   - glo: cada entrada del glosario (glosario/<slug>/index.html): respuesta rápida, cómo se usa, ejemplos.
   Cada documento ya trae la respuesta lista (2 a 5 frases y 1 o 2 ejemplos copiados tal cual del sitio, nunca inventados)
   y las palabras para buscarlo. La búsqueda vive en riso/riso-sitio.js. El navegador lo descarga SOLO cuando una pregunta
   llega hasta aquí (después de todo lo que Riso ya responde).
   Se regenera cada vez que cambian las clases o el glosario. Uso (desde la carpeta inglesconLeo):
     node tools/tutor/generar_indice_sitio.js */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const ENT = { nbsp: ' ', amp: '&', quot: '"', '#39': "'", lt: '<', gt: '>', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', mdash: '-', ndash: '-', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', iquest: '¿', iexcl: '¡' };
const strip = s => String(s || '').replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x([0-9a-f]+);/gi, (m, k) => String.fromCharCode(parseInt(k, 16))).replace(/&#(\d+);/g, (m, k) => String.fromCharCode(+k)).replace(/&([a-z0-9#]+);/gi, (m, k) => ENT[k] != null ? ENT[k] : m)
  .replace(/\s*—\s*/g, ', ').replace(/\s+/g, ' ').replace(/\s+([.,;:!?)»])/g, '$1').replace(/([(«¿¡])\s+/g, '$1').trim();
// Frases: corta en punto, signo de cierre o dos puntos seguidos de mayúscula; nunca dentro de «a.m.», «e.g.» ni números.
function frases(t) {
  const out = []; let cur = '';
  const parts = String(t).split(/(?<=[.!?])\s+(?=[¿¡A-ZÁÉÍÓÚÑ«"(])/);
  parts.forEach(p => { cur = cur ? cur + ' ' + p : p; if (!/\b(a\.m|p\.m|e\.g|etc|Mr|Ms|Mrs|Dr|vs|EE\. UU|U)\.$/i.test(cur)) { out.push(cur.trim()); cur = ''; } });
  if (cur) out.push(cur.trim());
  return out.filter(Boolean);
}
// 2 a 5 frases, sin pasar de ~430 caracteres (si la primera ya es larga, va sola con la siguiente solo si cabe).
// Frases que no se entienden fuera de la página (hablan de una tabla, un audio o «abajo») o que son de plantilla.
const FUERA = /(tabla|escucha|esc[uú]chal|toca |abajo|arriba|en esta p[aá]gina|esta gu[ií]a|este art[ií]culo|nuestro art[ií]culo|la gu[ií]a de|repasa|m[aá]s errores t[ií]picos|esta duda aparece|mira la estructura y el contexto|el ejemplo muestra una opci[oó]n|haz clic|en el video|siguiente paso|te ayudar[aá] la gu[ií]a)/i;
function resumen(pars) {
  const vistas = {};
  const fs0 = [].concat(...pars.map(frases)).filter(f => f.length > 2 && !/:$/.test(f) && !FUERA.test(f) && !vistas[f] && (vistas[f] = 1));
  const out = []; let n = 0;
  for (const f of fs0) {
    if (out.length >= 5) break;
    if (out.length >= 2 && n + f.length > 430) break;
    if (out.length === 1 && n + f.length > 560) break;
    out.push(f); n += f.length + 1;
  }
  return out;
}
const OMITIR = /^(practica|ejercicio|preguntas frecuentes|videos?|sigue aprendiendo|art[ií]culos relacionados|resumen|conclusi[oó]n|tu turno|respuestas|comparte|m[aá]s recursos|pon a prueba|ponte a prueba|siguiente paso|escucha|listening situacional|qu[eé] vas a aprender|lo que hacemos en ingl[eé]s con leo|m[aá]s pr[aá]ctica|mini simulacro|ejercicio gratis)/i;
const enOk = s => s && s.length >= 3 && s.length <= 140 && /[a-z]/i.test(s) && !/^[A-Z][a-z]+:\s/.test(s) && !/<|>/.test(s);
// Ejemplos de una parte del HTML: los bloques de ejemplo, las frases con audio, «<em>inglés</em> (español)» y las tablas.
function ejemplos(h) {
  const ej = [], visto = {};
  const add = (en, es) => { en = strip(en).replace(/^[❌✅]\s*/, ''); es = strip(es).replace(/^\((.*)\)$/, '$1').replace(/^[❌✅]\s*/, ''); if (!enOk(en) || visto[en.toLowerCase()] || /^escucha/i.test(es) || /^[a-z]+\. [a-z]+\. /.test(en)) return; visto[en.toLowerCase()] = 1; ej.push([en, es]); };
  let m;
  const reEx = /<div class="article-example"><div class="en">([\s\S]*?)<\/div>\s*<div class="es">([\s\S]*?)<\/div>/g;
  while ((m = reEx.exec(h))) if (!/<br/i.test(m[1])) add(m[1], m[2]);
  const reF = /class="phrase-en"[^>]*>([\s\S]*?)<\/[a-z]+>\s*<[a-z]+ class="phrase-es"[^>]*>([\s\S]*?)<\/[a-z]+>/g;
  while ((m = reF.exec(h))) add(m[1], m[2]);
  const reLi = /<li>\s*<em>([^<]{3,140})<\/em>\s*\(([^)]{2,140})\)/g;
  while ((m = reLi.exec(h))) add(m[1], m[2]);
  const reTd = /<td>\s*<em>([^<]{3,140})<\/em>\s*<\/td>\s*<td>([\s\S]*?)<\/td>/g;
  while ((m = reTd.exec(h))) add(m[1], m[2]);
  // «<li>I am writing to ask about... (Le escribo para preguntar sobre...)</li>»: frase en inglés con su traducción
  const reLi2 = /<li>([\s\S]*?)<\/li>/g;
  while ((m = reLi2.exec(h))) { const t = strip(m[1]); const x = /^([^()]{3,140}?)\s*\(([^()]{2,140})\)\.?$/.exec(t); if (x && esIngles(x[1].replace(/["“”]/g, ''))) add(x[1].replace(/["“”]/g, ''), x[2]); }
  const reWR = /<div class="article-wrong">([\s\S]*?)<\/div>\s*<div class="article-right">([\s\S]*?)<\/div>/g;
  // Solo es «error y corrección» si el sitio lo marca con ❌; si no, son dos ejemplos («Stop smoking = deja de fumar»).
  while ((m = reWR.exec(h))) {
    const mal = strip(m[1]), bien = strip(m[2]).replace(/^✅\s*/, '');
    const par = t => { const x = /^(.+?)\s+=\s+(.+)$/.exec(t); return x ? [x[1], x[2]] : [t, '']; };
    if (/^❌/.test(mal)) { const b = par(bien); add(b[0], b[1] || 'No se dice: ' + mal.replace(/^❌\s*/, '')); }
    else { const b = par(bien), a = par(mal); add(b[0], b[1]); add(a[0], a[1]); }
  }
  if (ej.length) return ej;
  // Respaldo (solo si la sección no tiene ejemplos marcados): una fila de tabla con una frase en inglés, o una frase en
  // inglés en cursiva dentro de un párrafo. Siempre copiadas del sitio.
  const reTr = /<tr>([\s\S]*?)<\/tr>/g;
  while ((m = reTr.exec(h)) && ej.length < 2) {
    const celdas = []; let c; const reC = /<td[^>]*>([\s\S]*?)<\/td>/g; while ((c = reC.exec(m[1]))) celdas.push(strip(c[1]));
    const k = celdas.findIndex(esIngles); if (k < 0) continue;
    const sig = celdas[k + 1];
    add(celdas[k], sig && !esIngles(sig) && /[a-záéíóúñ]{3}/i.test(sig) ? sig : '');
  }
  const reEm = /<p(?:\s[^>]*)?>[\s\S]*?<\/p>/g; let pm;
  while ((pm = reEm.exec(h.replace(/<table[\s\S]*?<\/table>/g, ' '))) && ej.length < 2) { const reI = /<em>([^<]{6,120})<\/em>(\s*\(([^()]{2,80})\))?/g; let e2; while ((e2 = reI.exec(pm[0])) && ej.length < 2) { const en = strip(e2[1]).replace(/^["“]|["”]$/g, ''); if (esIngles(en)) add(en, e2[3] || ''); } }
  return ej;
}
const INGLES = /\b(i|you|he|she|it|we|they|is|are|am|was|were|have|has|do|does|did|the|a|an|to|will|can|my|your|this|that|there|what|where|how|please|would|could|should)\b/i;
function esIngles(t) { t = String(t || ''); return t.split(' ').length >= 2 && /^[A-Za-z0-9 ,.'’?!:;$%()/-]+$/.test(t) && INGLES.test(t) && t.length <= 120; }
// Párrafos de prosa de una parte del HTML (sin cuestionarios, transcripciones, tablas ni botones).
function parrafos(h) {
  h = h.replace(/<details[\s\S]*?<\/details>/g, ' ').replace(/<div class="toeic-mini[\s\S]*$/g, ' ').replace(/<table[\s\S]*?<\/table>/g, ' ').replace(/<div class="article-cta[\s\S]*?<\/div>/g, ' ');
  const out = []; let m; const re = /<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/g;
  while ((m = re.exec(h))) { const t = strip(m[1]); if (t.length >= 25 && !/^(para practicar|si quieres practicar|lee el di[aá]logo|escucha|practica)/i.test(t)) out.push(t); }
  return out;
}
const corto = t => strip(t).split(/:\s/)[0].replace(/\s*\(.*\)\s*$/, '').trim();
const docs = [];
// ---------- clases ----------
for (const f of fs.readdirSync(root).filter(x => /^articulo-.*\.html$/.test(x)).sort()) {
  const h = fs.readFileSync(path.join(root, f), 'utf8');
  const cuerpo = (/<main[\s\S]*?<\/main>/.exec(h) || [h])[0];
  const h1 = strip((/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(cuerpo) || [])[1] || f);
  const titulo = corto(h1);
  const claveArt = f.replace(/^articulo-|\.html$/g, '').replace(/-/g, ' ');
  const secs = [];
  for (const p of cuerpo.split(/<h2\b/).slice(1)) {
    const id = (/^[^>]*id="([^"]+)"/.exec(p) || [])[1] || '';
    const st = strip((/^[^>]*>([\s\S]*?)<\/h2>/.exec(p) || [])[1]);
    if (!st || OMITIR.test(st.replace(/^\d+\.\s*/, ''))) continue;
    const parte = (p.split(/<\/h2>/)[1] || '').split(/<h2\b/)[0];
    const subt = []; let m; const reH3 = /<h3[^>]*>([\s\S]*?)<\/h3>/g; while ((m = reH3.exec(parte))) subt.push(strip(m[1]));
    const ps = parrafos(parte), ej = ejemplos(parte);
    const lis = []; const reLi = /<li>([\s\S]*?)<\/li>/g; while ((m = reLi.exec(parte))) lis.push(strip(m[1]));
    const tds = []; const reTd = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g; while ((m = reTd.exec(parte))) tds.push(strip(m[1]));
    let fr = resumen(ps.length ? ps : lis.filter(x => x.length > 30));
    if (fr.length < 2 && lis.length) fr = resumen(ps.concat(lis.filter(x => x.length > 30 && /[a-záéíóúñ]{4}/.test(x))));   // un párrafo corto y una lista: la lista completa la explicación
    secs.push({ st, id, fr, ej, cuerpo: [st].concat(subt, ps, lis, tds, ej.map(e => e[0] + ' ' + e[1])).join(' ') });
    // Sin 2 frases y un ejemplo del propio sitio, la sección NO responde, pero queda en el índice «a la sombra» (sin texto):
    // si es la que mejor coincide, Riso no contesta con otra página parecida (prefiere derivar a contestar mal).
    if (fr.length < 2 || !ej.length) { docs.push({ t: 'sombra', u: f + (id ? '#' + id : ''), tt: titulo, st, tx: '', ej: [], k: st + ' | ' + h1 + ' | ' + claveArt + (subt.length ? ' | ' + subt.join(' | ') : ''), b: secs[secs.length - 1].cuerpo }); continue; }
    docs.push({ t: 'sec', u: f + (id ? '#' + id : ''), tt: titulo, st, tx: fr.join(' '), ej: ej.slice(0, 2), k: st + ' | ' + h1 + ' | ' + claveArt + (subt.length ? ' | ' + subt.join(' | ') : ''), b: secs[secs.length - 1].cuerpo });
  }
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let j; try { j = JSON.parse(m[1]); } catch (e) { continue; }
    [].concat(j['@graph'] || j).filter(n => n && n['@type'] === 'FAQPage').forEach(n => (n.mainEntity || []).forEach(q => {
      const a = q.acceptedAnswer && q.acceptedAnswer.text; if (!q.name || !a) return;
      const fr = resumen([strip(a)]);
      // Ejemplos: los de la sección de ESTA clase que más palabras comparte con la pregunta (siempre del sitio).
      const pal = s => strip(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z']+/).filter(w => w.length > 3);
      const qp = pal(q.name + ' ' + a); let mejor = null, mb = 0;
      secs.forEach(s => { if (!s.ej.length) return; const sp = pal(s.cuerpo); const n2 = qp.filter(w => sp.indexOf(w) >= 0).length; if (n2 > mb) { mb = n2; mejor = s; } });
      if (fr.length < 2 || !mejor || mb < 2) return;
      docs.push({ t: 'faq', u: f + (mejor.id ? '#' + mejor.id : ''), tt: titulo, st: strip(q.name), tx: fr.join(' '), ej: mejor.ej.slice(0, 2), k: strip(q.name) + ' | ' + h1 + ' | ' + claveArt, b: strip(a) });
    }));
  }
}
// ---------- glosario ----------
const GL = path.join(root, 'glosario');
for (const slug of fs.readdirSync(GL).filter(x => fs.existsSync(path.join(GL, x, 'index.html'))).sort()) {
  const h = fs.readFileSync(path.join(GL, slug, 'index.html'), 'utf8');
  if (/http-equiv="refresh"/.test(h)) continue;   // ficha retirada: redirige a su par (tools/glosario/redirecciones.json)
  const cuerpo = (/<main[\s\S]*?<\/main>/.exec(h) || [h])[0];
  const h1 = strip((/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(cuerpo) || [])[1] || slug);
  const rapida = strip((/<div class="gl-answer">[\s\S]*?<p>([\s\S]*?)<\/p>/.exec(cuerpo) || [])[1] || '');
  const badge = strip((/<span class="badge[^"]*">([\s\S]*?)<\/span>/.exec(cuerpo) || [])[1] || '');
  const secc = {}; cuerpo.split(/<h2\b/).slice(1).forEach(p => { const st = strip((/^[^>]*>([\s\S]*?)<\/h2>/.exec(p) || [])[1]); secc[st.toLowerCase()] = (p.split(/<\/h2>/)[1] || '').split(/<div class="gl-tema|<div class="article-cta/)[0]; });
  const uso = parrafos(secc['cómo se usa'] || secc['como se usa'] || '');
  const ej = ejemplos(secc['ejemplos'] || cuerpo);
  const err = ejemplos(secc['error común'] || '');
  const truco = parrafos(secc['truco para recordarlo'] || '');
  const pron = /class="gl-pron"/.test(cuerpo) ? ' | pronuncia pronunciacion' : '';
  const fr = resumen([rapida].concat(uso, truco, parrafos(secc['error común'] || '')).filter(Boolean));
  if (fr.length < 2 || !ej.length) { if (!process.argv.includes('--comprobar')) console.warn('glosario sin respuesta completa (solo para buscar): ' + slug); docs.push({ t: 'sombra', u: 'glosario/' + slug + '/', tt: corto(h1), st: badge, tx: '', ej: [], k: h1 + ' | ' + slug.replace(/-/g, ' ') + pron, b: [rapida].concat(uso).join(' ') }); continue; }
  docs.push({ t: 'glo', u: 'glosario/' + slug + '/', tt: corto(h1), st: badge, tx: fr.join(' '), ej: ej.slice(0, 2), k: h1 + ' | ' + slug.replace(/-/g, ' ') + pron, b: [rapida].concat(uso, truco, ej.map(e => e[0] + ' ' + e[1]), err.map(e => e[0] + ' ' + e[1])).join(' ') });
}
// Cuerpo: solo las palabras distintas (sirve para buscar, no se muestra): pesa mucho menos que el texto completo.
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
// Cuerpo: solo las palabras que NO están ya en las claves, la respuesta o los ejemplos (la búsqueda también usa esos).
const filas = docs.map(d => { const ya = new Set(norm(d.k + ' ' + d.tx + ' ' + d.ej.map(e => e.join(' ')).join(' ')).split(' '));
  return [d.t, d.u, d.tt, d.st, d.tx, d.ej, norm(d.k), Array.from(new Set(norm(d.b).split(' ').filter(w => w.length > 2 && !ya.has(w)))).join(' ')]; });
const out = '/* Generado por tools/tutor/generar_indice_sitio.js desde las clases y el glosario del Profe Leo. No editar a mano.\n' +
  '   Cada fila: [tipo, enlace, título de la página, sección o pregunta, respuesta (2 a 5 frases del sitio), ejemplos del sitio, claves, palabras del cuerpo]. */\n' +
  '(function(r){ r.RISO_SITIO = ' + JSON.stringify({ v: 1, d: filas }) + '; })(typeof window !== \'undefined\' ? window : globalThis);\n';
const destino = path.join(root, 'riso', 'riso-sitio-indice.js');
if (process.argv.includes('--comprobar')) {   // lo usa tools/tests/riso-sitio.test.js: el índice debe estar al día con las clases y el glosario
  const ya = fs.existsSync(destino) ? fs.readFileSync(destino, 'utf8') : '';
  if (ya !== out) { console.error('riso/riso-sitio-indice.js está desactualizado: corre node tools/tutor/generar_indice_sitio.js'); process.exit(1); }
  console.log('riso-sitio-indice.js al día (' + docs.length + ' documentos, ' + Math.round(Buffer.byteLength(out) / 1024) + ' KB)');
  process.exit(0);
}
fs.writeFileSync(destino, out);
const n = t => docs.filter(d => d.t === t).length;
console.log('riso-sitio-indice.js: ' + docs.length + ' documentos (' + n('sec') + ' secciones con respuesta, ' + n('sombra') + ' secciones solo para buscar, ' + n('faq') + ' preguntas frecuentes, ' + n('glo') + ' entradas del glosario), ' + Math.round(Buffer.byteLength(out) / 1024) + ' KB');
