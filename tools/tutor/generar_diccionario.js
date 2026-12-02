#!/usr/bin/env node
/* Genera riso/tutor/diccionario.js: «¿Cómo se dice X en inglés?» sin IA, con las palabras del vocabulario del sitio
   (VOCAB_BANK de data.js, el mismo de la práctica gratis). Solo traducciones claras: una palabra en español de 4 letras
   o más con UNA traducción (las que dicen «Por / cerca de» o similares se dejan fuera para no dar respuestas a medias).
   Uso (desde la carpeta inglesconLeo): node tools/tutor/generar_diccionario.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..', '..');
const ctx = { console, document: { addEventListener() {}, querySelector() { return null; } } }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8') + ';this.__V = VOCAB_BANK;', ctx);
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
const mapa = new Map();
for (const lv of Object.keys(ctx.__V)) for (const variante of ctx.__V[lv]) for (const it of variante) {
  const es = String(it.translation || '').split('·')[0].trim();
  if (!es || /[\/,;()]/.test(es)) continue;                       // varias traducciones: fuera
  const k = norm(es); if (k.length < 4 || k.split(' ').length > 3) continue;
  const en = String(it.word || '').trim(); if (!en || norm(en) === k) continue;   // traducción en inglés por error: fuera
  const ej = (it.examples || [])[0] || {};
  const prev = mapa.get(k);
  if (prev && prev[1].toLowerCase() !== en.toLowerCase()) { prev.ambigua = true; continue; }
  if (!prev) mapa.set(k, [k, en, es, ej.en || '', ej.es || '']);
}
const lista = [...mapa.values()].filter(x => !x.ambigua).map(x => x.slice(0, 5)).sort((a, b) => a[0] < b[0] ? -1 : 1);
const out = '/* Generado por tools/tutor/generar_diccionario.js desde VOCAB_BANK (data.js). No editar a mano. */\n' +
  '(function(r){ r.RISO_DICCIONARIO = ' + JSON.stringify(lista) + '; })(typeof window !== \'undefined\' ? window : globalThis);\n';
fs.writeFileSync(path.join(root, 'riso', 'tutor', 'diccionario.js'), out);
console.log('diccionario.js: ' + lista.length + ' palabras, ' + Math.round(out.length / 1024) + ' KB');
