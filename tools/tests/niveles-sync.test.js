#!/usr/bin/env node
/* niveles.js (copia mínima para miembros.html, que carga data.js en diferido) debe declarar LEVELS y LEVEL_META idénticos a data.js. 16 dic 2026 */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
function leer(f){ const c = {}; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8') + ';this.__n = JSON.stringify({ LEVELS, LEVEL_META });', c); return c.__n; }
let ok = 0;
assert.strictEqual(leer('niveles.js'), leer('data.js'), 'niveles.js y data.js tienen LEVELS/LEVEL_META distintos'); ok++;
// Juntos en la misma página (miembros.html carga niveles.js y luego data.js): sin error de redeclaración.
const c = {}; vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(root, 'niveles.js'), 'utf8'), c);
vm.runInContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8'), c); ok++;
console.log('niveles-sync: ' + ok + ' ok');
