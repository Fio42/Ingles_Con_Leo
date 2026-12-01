#!/usr/bin/env node
/* Artículos conectados con su práctica gratis y su curso (tools/articulos/conectar_cursos.js): la lista es válida,
   cada artículo tiene UN recuadro, los cursos de miembros ofrecen primero practicar gratis y nada se vuelve obligatorio. */
const fs = require('fs'), path = require('path'), cp = require('child_process'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
let ok = 0; const test = (n, f) => { try{ f(); ok++; console.log('  ok  ' + n); }catch(e){ console.error('FALLA ' + n + '\n  ' + e.message); process.exitCode = 1; } };
test('la lista pasa la comprobación (cursos, temas con 3+ ejercicios gratis, lugar en el artículo)', () => {
  cp.execFileSync('node', [path.join(root, 'tools/articulos/conectar_cursos.js'), '--comprobar'], { stdio: 'pipe' });
});
const arts = fs.readdirSync(root).filter(f => /^articulo-.*\.html$/.test(f) && fs.readFileSync(path.join(root, f), 'utf8').includes('curso-articulo:auto'));
test('cada artículo conectado tiene un solo recuadro y conserva su llamada final a practicar', () => {
  assert(arts.length >= 10, arts.length);
  arts.forEach(f => { const s = fs.readFileSync(path.join(root, f), 'utf8');
    assert.strictEqual(s.split('curso-articulo:auto').length - 1, 1, f); assert(s.includes('class="article-cta"'), f); });
});
test('curso de miembros: primero «Practicar gratis» sin registro; curso gratis: «Empezar curso gratis»', () => {
  arts.forEach(f => { const s = fs.readFileSync(path.join(root, f), 'utf8'); const b = s.slice(s.indexOf('curso-articulo:auto'), s.indexOf('</div>', s.indexOf('curso-articulo:auto')));
    if(/curso=(to-be|pasado-simple)&/.test(b)) assert(b.includes('Empezar curso gratis'), f);
    else { assert(b.indexOf('practica.html?skill=grammar&amp;tema=') !== -1 && b.indexOf('practica.html') < b.indexOf('academia.html'), f); assert(b.includes('incluido en la membresía'), f); } });
});
console.log(ok + ' pruebas ok');
