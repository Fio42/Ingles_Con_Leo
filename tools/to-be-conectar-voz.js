#!/usr/bin/env node
/* Conecta las grabaciones del Profe Leo (exp-05.mp3 a exp-18.mp3) a sus pantallas del curso TO BE.
   Solo agrega el campo `audio` a cada pantalla cuyo mp3 YA existe en audio/aprender/to-be/. No toca textos, ejemplos,
   actividades, respuestas ni las 4 grabaciones originales (exp-01 a exp-04). No genera voces: si falta un archivo, lo avisa.
   Uso:  node tools/to-be-conectar-voz.js            (solo revisa y muestra qué haría)
         node tools/to-be-conectar-voz.js --aplicar  (escribe academia-data.js) */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..');
const DATA = path.join(root, 'academia-data.js');
const DIR = 'audio/aprender/to-be/';
// pantalla -> archivo (titulos exactos de academia-data.js, curso to-be)
const MAPA = [
  ['2.1', 'Una frase afirmativa', 'exp-05.mp3'],
  ['2.2', 'Con nombres y cosas', 'exp-06.mp3'],
  ['2.3', 'Las formas cortas', 'exp-07.mp3'],
  ['2.4', 'Con hambre, frío o años: usa to be', 'exp-08.mp3'],
  ['3.1', 'Para decir que no, agrega not', 'exp-09.mp3'],
  ['3.2', 'Las formas cortas de la negación', 'exp-10.mp3'],
  ['3.3', 'Cuidado con el español', 'exp-11.mp3'],
  ['4.1', 'Para preguntar, cambia el orden', 'exp-12.mp3'],
  ['4.2', 'Respuestas cortas', 'exp-13.mp3'],
  ['4.3', 'Preguntas con what, where, who y how', 'exp-14.mp3'],
  ['4.4', 'El verbo va con el sujeto', 'exp-15.mp3'],
  ['5.1', 'Una presentación completa', 'exp-16.mp3'],
  ['5.2', 'Frases que usarás cada día', 'exp-17.mp3'],
  ['5.3', 'Resumen del curso', 'exp-18.mp3']
];
const aplicar = process.argv.includes('--aplicar');
let src = fs.readFileSync(DATA, 'utf8');
const MARCA = "\n    'pronombres': {", fin = src.indexOf(MARCA) > 0 ? src.indexOf(MARCA) : src.length;   // solo el bloque de TO BE
let tobe = src.slice(0, fin), resto = src.slice(fin);
let hayFfprobe = true; try{ execFileSync('ffprobe', ['-version'], { stdio: 'ignore' }); }catch(e){ hayFfprobe = false; }
const dur = f => { if(!hayFfprobe) return null; try{ const v = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { stdio: ['ignore', 'pipe', 'ignore'] }).toString()); return isNaN(v) ? -1 : v; }catch(e){ return -1; } };
let cambios = 0, faltan = [];
for(const [pant, titulo, archivo] of MAPA){
  const f = path.join(root, DIR, archivo);
  const linea = "title: '" + titulo.replace(/'/g, "\\'") + "',";
  const i = tobe.indexOf(linea);
  if(i < 0){ console.log(`${pant}  ${archivo}  ERROR: no encuentro la pantalla «${titulo}»`); process.exitCode = 1; continue; }
  const bloque = tobe.slice(i, tobe.indexOf('}', i) > 0 ? tobe.indexOf('\n            }', i) : i + 2000);
  if(/audio:\s*'audio\/aprender\/to-be\//.test(bloque)){ console.log(`${pant}  ${archivo}  ya conectado`); continue; }
  if(!fs.existsSync(f)){ faltan.push(archivo); console.log(`${pant}  ${archivo}  falta el archivo (pendiente de grabar)`); continue; }
  const bytes = fs.statSync(f).size, d = dur(f);
  if(bytes < 10000 || (d !== null && (d < 2 || d > 120))){ console.log(`${pant}  ${archivo}  REVISAR: ${bytes} bytes, ${d === -1 ? 'no se puede leer como mp3' : d + ' s'} (vacío, dañado o demasiado largo)`); process.exitCode = 1; continue; }
  const sangria = (tobe.slice(tobe.lastIndexOf('\n', i) + 1, i).match(/^\s*/) || [''])[0];
  tobe = tobe.slice(0, i + linea.length) + '\n' + sangria + "audio: '" + DIR + archivo + "'," + tobe.slice(i + linea.length);
  cambios++;
  console.log(`${pant}  ${archivo}  listo para conectar (${(bytes / 1024).toFixed(0)} KB${d ? ', ' + d.toFixed(1) + ' s' : ''})`);
}
console.log(`\n${cambios} por conectar, ${faltan.length} pendientes de grabar.`);
if(aplicar && cambios){ fs.writeFileSync(DATA, tobe + resto); console.log('academia-data.js actualizado. Corre: node tools/tests/academia-piloto.test.js'); }
else if(cambios) console.log('Para escribir los cambios: node tools/to-be-conectar-voz.js --aplicar');
