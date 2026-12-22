#!/usr/bin/env node
/* Pone al día lo que Riso sabe del sitio, en un solo paso (22 dic 2026). Se usa después de publicar o cambiar un artículo, una entrada
   del glosario, una práctica o un curso. Sin IA, sin red y sin tocar Supabase.
   1. Regenera los índices desde las fuentes publicadas (clases, glosario, ejemplos, mapa e índice de búsqueda).
   2. Dice qué secciones y entradas son nuevas o cambiaron.
   3. Corre las pruebas rápidas. Si algo falla, sale con error y NO se debe publicar.
   Solo entra lo que ya está publicado. Una explicación nueva escrita para Riso necesita la aprobación de Leo (RISO_MOTOR.md).
   Uso: node tools/riso/actualizar.js [--sin-pruebas]     Después: subir RISO_V en chatbot.js y los ?v= de las páginas. */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), raiz = path.join(__dirname, '..', '..');
const ruta = f => path.join(raiz, f), leer = f => fs.existsSync(ruta(f)) ? fs.readFileSync(ruta(f), 'utf8') : '';
const cargar = (txt, k) => { const g = {}; try { new Function('window', 'globalThis', txt)(g, g); } catch (e) {} return g[k] || {}; };
const SALIDAS = ['riso/tutor/clases.js', 'riso/tutor/ejemplos.js', 'riso/tutor/conocimiento.js', 'riso/riso-sitio-indice.js', 'riso/riso-mapa.js'];
const antes = Object.fromEntries(SALIDAS.map(f => [f, leer(f)]));
let mal = 0; const node = (f, a) => execFileSync(process.execPath, [ruta(f)].concat(a || []), { cwd: raiz, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'pipe'] });
for (const g of ['generar_clases', 'generar_conocimiento', 'generar_ejemplos', 'generar_mapa', 'generar_indice_sitio']) { try { console.log('ok   ' + g + ': ' + node('tools/tutor/' + g + '.js').trim().split('\n').pop().slice(0, 160)); } catch (e) { mal++; console.log('FALLA ' + g + ': ' + String(e.stderr || e.message).slice(0, 300)); } }
// conocimiento.js lleva una fecha: si no cambió nada más, se deja como estaba para no publicar de más.
const sinFecha = t => { const k = cargar(t, 'RISO_CONOCIMIENTO'); delete k.version; delete k.fecha; return JSON.stringify(k); };
if (antes[SALIDAS[2]] && sinFecha(antes[SALIDAS[2]]) === sinFecha(leer(SALIDAS[2]))) fs.writeFileSync(ruta(SALIDAS[2]), antes[SALIDAS[2]]);
const a = cargar(antes[SALIDAS[0]], 'RISO_CLASES'), b = cargar(leer(SALIDAS[0]), 'RISO_CLASES'), previo = new Map((a.sec || []).concat(a.faq || []).map(x => [x[2] + '|' + x[0], x[1]]));
const nuevas = (b.sec || []).concat(b.faq || []).filter(x => !previo.has(x[2] + '|' + x[0])), cambiadas = (b.sec || []).concat(b.faq || []).filter(x => previo.has(x[2] + '|' + x[0]) && previo.get(x[2] + '|' + x[0]) !== x[1]);
console.log('\nSecciones y preguntas nuevas: ' + nuevas.length + ' · con otro texto: ' + cambiadas.length); nuevas.slice(0, 20).forEach(x => console.log('  + ' + x[0] + ' (' + x[2] + ')'));
console.log('Archivos que cambian: ' + (SALIDAS.filter(f => antes[f] !== leer(f)).join(', ') || 'ninguno'));
if (!process.argv.includes('--sin-pruebas')) for (const t of ['riso-comprende.test.js', 'riso-charla.test.js', 'riso-gramatica.test.js', 'riso-saber.test.js', 'riso-traductor.test.js']) { try { console.log('ok   ' + node('tools/tests/' + t).trim().split('\n').pop().slice(0, 160)); } catch (e) { mal++; console.log('FALLA ' + t + ': ' + String(e.stderr || e.stdout || e.message).slice(0, 400)); } }
console.log(mal ? '\nHay ' + mal + ' fallas: no publicar.' : '\nListo. Falta subir RISO_V y los ?v= antes de publicar.'); process.exit(mal ? 1 : 0);
