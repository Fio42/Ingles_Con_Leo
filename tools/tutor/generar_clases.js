#!/usr/bin/env node
/* Genera riso/tutor/clases.js: lo que ya está escrito en las clases del Profe Leo (articulo-*.html), para que Riso
   responda y enlace la parte exacta, sin IA y sin duplicar contenido a mano:
   - faq: las preguntas frecuentes de cada clase (datos estructurados FAQPage): [pregunta, respuesta, url]
   - sec: cada sección (h2 con id): [título, primer párrafo (recortado), url#id, ejemplo en inglés, ejemplo en español]
   Se regenera cada vez que cambian las clases. Uso (desde la carpeta inglesconLeo): node tools/tutor/generar_clases.js */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const strip = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').replace(/ ([,;:)?!]|\.(?!\.))(?=\s|$|[,.;:)?!])/g, '$1').replace(/\( /g, '(').trim();
const corta = (s, n) => { s = strip(s); if (s.length <= n) return s; const c = s.slice(0, n); const p = Math.max(c.lastIndexOf('. '), c.lastIndexOf(': ')); return (p > n * 0.5 ? c.slice(0, p + 1) : c.replace(/\s+\S*$/, '') + '…'); };
const OMITIR = /^(practica|ejercicios|preguntas frecuentes|videos?|sigue aprendiendo|art[ií]culos relacionados|resumen|conclusi[oó]n|tu turno|respuestas|comparte|m[aá]s recursos|pon a prueba)/i;
const faq = [], sec = [];
for (const f of fs.readdirSync(root).filter(x => /^articulo-.*\.html$/.test(x)).sort()) {
  const h = fs.readFileSync(path.join(root, f), 'utf8');
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let j; try { j = JSON.parse(m[1]); } catch (e) { continue; }
    const nodos = [].concat(j['@graph'] || j);
    nodos.filter(n => n && n['@type'] === 'FAQPage').forEach(n => (n.mainEntity || []).forEach(q => {
      const a = q.acceptedAnswer && q.acceptedAnswer.text;
      if (q.name && a) faq.push([strip(q.name), corta(a, 420), f]);
    }));
  }
  const partes = h.split(/<h2\b/).slice(1);
  for (const p of partes) {
    const id = (/^[^>]*id="([^"]+)"/.exec(p) || [])[1];
    const titulo = strip((/^[^>]*>([\s\S]*?)<\/h2>/.exec(p) || [])[1]);
    if (!titulo || OMITIR.test(titulo)) continue;
    const cuerpo = p.split(/<\/h2>/)[1] || '';
    const par = (/<p[^>]*>([\s\S]*?)<\/p>/.exec(cuerpo) || [])[1];
    if (!par || strip(par).length < 30) continue;
    const ej = /<div class="en">([\s\S]*?)<\/div>\s*<div class="es">([\s\S]*?)<\/div>/.exec(cuerpo);
    const ejOk = ej && strip(ej[1]).length <= 120 && !/^[A-Z][a-z]+:/.test(strip(ej[1]));   // nada de diálogos largos
    if (/^escucha/i.test(titulo)) continue;
    // Un párrafo que solo anuncia («sigues tres pasos», «estos son los casos:») se completa con su lista: sin ella la respuesta queda coja.
    let texto = corta(par, 260); const tras = cuerpo.slice(cuerpo.indexOf(par) + par.length), l = /^\s*<\/p>\s*<(ol|ul)\b[^>]*>([\s\S]*?)<\/\1>/.exec(tras);
    if (l && strip(par).length <= 260 && (/:$/.test(strip(par)) || /\b(pasos|casos|formas|maneras|reglas|razones|cosas|usos|partes)\b[^.]*\.$/i.test(strip(par)))) {
      const it = [...l[2].matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(x => strip(x[1]).replace(/[.;]$/, '')).filter(Boolean); let s = '';
      for (let i = 0; i < it.length; i++) { const a = ' ' + (l[1] === 'ol' ? (i + 1) + ') ' : '') + it[i] + (l[1] === 'ol' ? '.' : i < it.length - 1 ? ';' : '.'); if ((s + a).length > 420) { s = null; break; } s += a; }
      if (s) texto = strip(par).replace(/\.$/, ':') + s;
    }
    else if (/:$/.test(texto)) { const q = texto.replace(/[^.?!]*:$/, '').trim(); if (q.length >= 60) texto = q; }
    sec.push([titulo, texto, f + (id ? '#' + id : ''), ejOk ? strip(ej[1]) : '', ejOk ? strip(ej[2]) : '']);
  }
}
const out = '/* Generado por tools/tutor/generar_clases.js desde las clases del Profe Leo (articulo-*.html). No editar a mano. */\n' +
  '(function(r){ r.RISO_CLASES = ' + JSON.stringify({ faq, sec }) + '; })(typeof window !== \'undefined\' ? window : globalThis);\n';
fs.writeFileSync(path.join(root, 'riso', 'tutor', 'clases.js'), out);
console.log('clases.js: ' + faq.length + ' preguntas frecuentes, ' + sec.length + ' secciones, ' + Math.round(out.length / 1024) + ' KB');
