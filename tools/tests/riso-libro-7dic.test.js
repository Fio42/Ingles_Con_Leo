#!/usr/bin/env node
/* Riso sin IA (7 dic 2026): correcciones del libro con varias opciones entre comillas, fragmentos cortos, did + pasado,
   falsos amigos, y «cómo se pronuncia the» (no es «té»). Uso: node tools/tests/riso-libro-7dic.test.js */
const path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
global.window = global;
require(path.join(root, 'riso', 'tutor', 'errores.js'));
require(path.join(root, 'riso', 'tutor', 'diccionario.js'));
const S = require(path.join(root, 'riso', 'riso-saber.js'));
let ok = 0, mal = 0;
function t(n, f) { try { f(); ok++; } catch (e) { mal++; console.log('✗ ' + n + ': ' + e.message); } }
const L = q => S.errorLibro(q), txt = q => (L(q) || {}).texto || '';
t('he go o he goes', () => assert.match(txt('se dice "he go" o "he goes"'), /he goes/));
t('more better', () => assert.match(txt('es correcto "more better"'), /This is better/));
t('didn\'t went', () => assert.match(txt('esta bien "I didn\'t went"'), /didn't go/));
t('did you saw', () => assert.match(txt('did you saw the movie esta bien?'), /did you see/));
t('two childs', () => assert.match(txt('two childs esta bien?'), /children/));
t('embarrassed', () => assert.match(txt('embarrassed es embarazada?'), /falso amigo.*pregnant/));
t('library', () => assert.match(txt('library es libreria?'), /biblioteca/));
t('is more expensive (correcta) no se marca', () => assert.strictEqual(L('is more expensive esta bien?'), null));
t('I didn\'t go (correcta) no se marca', () => assert.strictEqual(L('esta bien "I didn\'t go"'), null));
t('he goes (correcta) no se marca como error', () => assert.ok(!/^Casi/.test(txt('esta bien "he goes to school"'))));
t('I have 30 years sigue', () => assert.match(txt('is it correct: I have 30 years'), /I'm 30/));
t('pronuncia the no es té', () => assert.strictEqual(S.traducir('como se pronuncia the'), null));
t('como se dice te = tea', () => assert.match(S.traducir('como se dice té').texto, /tea/));
t('como se dice vaso = glass', () => assert.match(S.traducir('como se dice vaso').texto, /glass/));
console.log(ok + ' ok, ' + mal + ' fallos'); process.exit(mal ? 1 : 0);
