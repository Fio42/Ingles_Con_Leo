#!/usr/bin/env node
/* Índice palabra -> id del banco de vocabulario (VOCAB_BANK de data.js), para que Riso ofrezca «Guardar en Mis palabras»
   cuando explica una palabra (9 dic 2026). Mis palabras guarda solo ids del banco (v-...), así que Riso solo ofrece el
   botón si la palabra existe en el banco. Se elige el id del nivel más bajo. Uso: node tools/tutor/generar_vocab_ids.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..', '..');
const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8') + '\n;this.__V = typeof VOCAB_BANK !== "undefined" ? VOCAB_BANK : window.VOCAB_BANK;', ctx);
const V = ctx.__V; if (!V) throw new Error('sin VOCAB_BANK');
const ORDEN = ['principiante', 'facil', 'medio', 'avanzado'];
const niveles = Object.keys(V).sort((a, b) => (ORDEN.indexOf(a) < 0 ? 9 : ORDEN.indexOf(a)) - (ORDEN.indexOf(b) < 0 ? 9 : ORDEN.indexOf(b)));
const idx = {};
niveles.forEach(lv => (V[lv] || []).forEach(vr => (vr || []).forEach(it => {
  if (!it || !/^v-[a-z0-9-]{2,40}$/.test(it.id || '') || !it.word) return;
  const k = String(it.word).toLowerCase().replace(/[’]/g, "'").trim();
  if (!idx[k]) idx[k] = it.id;
})));
const out = '/* Generado por tools/tutor/generar_vocab_ids.js: palabra del banco de vocabulario -> id (Mis palabras). No editar a mano. */\n' +
  '(function(r){ r.RISO_VOCAB_IDS = ' + JSON.stringify(idx) + '; })(typeof window !== "undefined" ? window : globalThis);\n';
fs.writeFileSync(path.join(root, 'riso', 'tutor', 'vocab-ids.js'), out);
console.log('palabras: ' + Object.keys(idx).length + ', bytes: ' + out.length);
