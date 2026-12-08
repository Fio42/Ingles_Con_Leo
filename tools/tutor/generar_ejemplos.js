/* Genera riso/tutor/ejemplos.js: ejemplos (inglés + español) que YA existen en data.js (vocabulario, explicaciones de gramática y speaking),
   para que Riso dé más ejemplos naturales sin duplicar contenido (8 dic 2026).
   No incluye evaluaciones (academia-examen-*), ni opciones de respuesta, ni frases con huecos.
   Uso: node tools/tutor/generar_ejemplos.js */
const fs = require('fs'), vm = require('vm'), path = require('path');
const raiz = path.join(__dirname, '..', '..');
const src = fs.readFileSync(path.join(raiz, 'data.js'), 'utf8') + '\n;globalThis.__D={GRAMMAR_BANK,VOCAB_BANK,SPEAKING_BANK};';
const ctx = { window: {}, document: { addEventListener() {} }, console }; vm.createContext(ctx); vm.runInContext(src, ctx);
const D = ctx.__D, ex = new Map();
function add(en, es) {
  if (!en || !es) return; en = String(en).trim(); es = String(es).trim();
  if (en.length > 90 || es.length > 120 || /_{2,}|\[|\(|\n|—/.test(en)) return;
  if (!/^[A-Z"']/.test(en) || !/[.!?]$/.test(en)) return;
  if (!ex.has(en)) ex.set(en, es);
}
const walk = o => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (typeof o.en === 'string' && typeof o.es === 'string') add(o.en, o.es); for (const k in o) if (k !== 'quiz' && k !== 'options' && k !== 'answer' && k !== 'correct') walk(o[k]); } };
walk(D.VOCAB_BANK); walk(D.GRAMMAR_BANK);
for (const lvl in D.SPEAKING_BANK) for (const v of D.SPEAKING_BANK[lvl]) for (const it of v) add(it.sentence, it.translation);
const arr = [...ex];
fs.writeFileSync(path.join(raiz, 'riso', 'tutor', 'ejemplos.js'), '/* Generado por tools/tutor/generar_ejemplos.js desde data.js. No editar a mano. */\n(function(r){ r.RISO_EJEMPLOS = ' + JSON.stringify(arr) + '; })(typeof window !== "undefined" ? window : globalThis);\n');
console.log('ejemplos:', arr.length);
