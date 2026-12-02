#!/usr/bin/env node
/* Riso gratis (dic 2026): el mapa del sitio, las respuestas del Profe Leo y el diccionario están al día con sus fuentes,
   y nunca muestran a quien no es miembro una página solo de miembros.
   Uso: node tools/tests/riso-mapa.test.js */
const fs = require('fs'), path = require('path'), assert = require('assert'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', '..');
let ok = 0, mal = 0;
function t(nombre, fn) { try { fn(); ok++; console.log('  ok   ' + nombre); } catch (e) { mal++; console.log('  FALLA ' + nombre + '\n' + e.message); } }
function alDia(gen, archivo) {
  const f = path.join(root, archivo), antes = fs.readFileSync(f, 'utf8');
  execFileSync(process.execPath, [path.join(root, 'tools', 'tutor', gen)], { stdio: 'pipe' });
  const despues = fs.readFileSync(f, 'utf8');
  if (antes !== despues) { fs.writeFileSync(f, antes); throw new Error(archivo + ' estaba desactualizado: corre node tools/tutor/' + gen); }
}
t('riso-mapa.js al día con articulos.html, sitemap.xml y academia-data.js', () => alDia('generar_mapa.js', 'riso/riso-mapa.js'));
t('riso-leo.js al día con respuestas-leo.txt (y sus botones existen)', () => alDia('generar_respuestas_leo.js', 'riso/riso-leo.js'));
t('diccionario.js al día con data.js, el glosario y el vocabulario', () => alDia('generar_diccionario.js', 'riso/tutor/diccionario.js'));
global.window = global;
require(path.join(root, 'riso', 'riso-mapa.js')); require(path.join(root, 'riso', 'riso-leo.js')); require(path.join(root, 'riso', 'tutor', 'diccionario.js'));
const S = require(path.join(root, 'riso', 'riso-saber.js'));
const SOLO_MIEMBROS = /(^|\/)(gramatica|vocabulario|listening|writing|speaking|mixto|practica-miembros|lectura|plan-estudio|errores|progreso|clases|examenes|toefl|ielts|toeic|cambridge)\.html/;
t('visitante y cuenta gratis: el mapa no muestra páginas de miembros', () => {
  ['visitante', 'gratis'].forEach(p => { const h = S.mapaHtml(p); assert.ok(!SOLO_MIEMBROS.test(h.replace(/href="\/academia\.html#[^"]*"/g, '')), p + ' ve una página de miembros'); });
});
t('miembro: el mapa incluye su práctica y sus exámenes', () => { const h = S.mapaHtml('miembro'); assert.ok(/gramatica\.html/.test(h) && /toefl\.html/.test(h)); });
t('todos los enlaces del mapa existen', () => {
  const h = S.mapaHtml('miembro') + S.mapaHtml('visitante');
  [...h.matchAll(/href="\/([^"#?]+)/g)].forEach(m => assert.ok(fs.existsSync(path.join(root, m[1])), 'no existe ' + m[1]));
});
[['dame todos los links', 'mapa'], ['donde esta el glosario', /glosario/], ['pasame el link del libro', /libro-100/], ['donde estan las guias de entrevistas', 'mapa'],
 ['llevame al test de nivel', /test-de-nivel/], ['donde esta la guia del aeropuerto', /aeropuerto/]].forEach(([q, esp]) => t('«' + q + '»', () => {
  const r = S.mapa(q, 'visitante'); assert.ok(r, 'sin respuesta');
  if (esp === 'mapa') assert.strictEqual(r.tipo, 'mapa'); else assert.ok(r.links.some(l => esp.test(l.href)), JSON.stringify(r.links));
}));
t('«llévame a...» nunca da a un visitante una página de miembros', () => {
  ['donde veo mi progreso', 'llevame a la practica de listening', 'link de toefl', 'donde esta writing'].forEach(q => { const r = S.mapa(q, 'visitante'); (r && r.links || []).forEach(l => assert.ok(!SOLO_MIEMBROS.test(l.href), q + ' -> ' + l.href)); });
});
t('respuestas del Profe Leo: coinciden con la pregunta y no roban dudas de inglés', () => {
  assert.ok(/PayPal/.test(S.respuestaLeo('se puede pagar con paypal', 'visitante').texto));
  assert.strictEqual(S.respuestaLeo('como se dice entrevista', 'visitante'), null);
  assert.strictEqual(S.respuestaLeo('pasado de go', 'visitante'), null);
  assert.strictEqual(S.respuestaLeo('cuanto cuesta', 'visitante'), null);
});
t('frase por partes: pista honesta, y nada cuando falta una palabra', () => {
  assert.ok(/dog/.test(S.porPartes('como se dice perro negro').texto));
  assert.strictEqual(S.porPartes('como se dice perro desfibrilador'), null);
});
console.log('\n' + ok + ' ok, ' + mal + ' fallos'); if (mal) process.exit(1);
