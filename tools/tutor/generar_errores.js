#!/usr/bin/env node
/* Genera riso/tutor/errores.js desde el libro del Profe Leo «100 errores comunes en inglés» (private/libro-errores.json,
   extraído del PDF; private/ no se sube). Riso usa SOLO la corrección: frase incorrecta, correcta, traducción, el porqué
   y el truco. Los ejercicios «Tu turno», las respuestas y los diálogos se quedan exclusivos del libro.
   Uso (desde la carpeta inglesconLeo): node tools/tutor/generar_errores.js */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const src = path.join(root, 'private', 'libro-errores.json');
if (!fs.existsSync(src)) { console.log('falta private/libro-errores.json: no se regenera (riso/tutor/errores.js queda igual)'); process.exit(0); }
const E = JSON.parse(fs.readFileSync(src, 'utf8'));
const lista = E.map(e => [e.n, e.cap, e.no.replace(/\s*\([^)]*\)\s*$/, ''), e.si, e.es, e.pq, e.truco || '']);
if (lista.length !== 100) throw new Error('se esperaban 100 errores y hay ' + lista.length);
const out = '/* Generado por tools/tutor/generar_errores.js desde el libro «100 errores comunes en inglés» del Profe Leo. No editar a mano.\n' +
  '   [n, capítulo, incorrecta, correcta, en español, por qué, truco] */\n' +
  '(function(r){ r.RISO_ERRORES = ' + JSON.stringify(lista) + '; })(typeof window !== \'undefined\' ? window : globalThis);\n';
fs.writeFileSync(path.join(root, 'riso', 'tutor', 'errores.js'), out);
console.log('errores.js: ' + lista.length + ' errores, ' + Math.round(out.length / 1024) + ' KB');
