#!/usr/bin/env node
/* IndexNow: qué URLs avisar en un push (11 dic 2026).
   Uso: node tools/indexnow/urls.js <sha_antes> <sha_despues>   -> una URL por línea (puede no imprimir nada)
        node tools/indexnow/urls.js --sitemap                    -> todas las URLs del sitemap.xml (envío manual)
   Reglas:
   - Solo páginas públicas: la URL tiene que estar en sitemap.xml (el sitemap ya excluye noindex, privadas y redirecciones)
     y la página no puede tener <meta name="robots" content="noindex"> ni ser una redirección (meta refresh).
   - Solo cambios reales: si lo único que cambió es el número de versión de los scripts o estilos (?v=...),
     la página no se avisa.
   - Páginas nuevas en el sitemap (aunque su HTML no cambie en este push) también se avisan.
   - Páginas eliminadas o renombradas: se avisa la URL vieja si estaba en el sitemap anterior
     (el buscador la vuelve a pedir, recibe 404 y la saca).
   No toca el sitio: solo lee git y el sitemap. */
'use strict';
const cp = require('child_process');
const fs = require('fs');

const HOST = 'https://inglesconleo.com/';

function git(args) {
  return cp.execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}
function show(sha, file) {
  try { return git(['show', sha + ':' + file]); } catch (e) { return null; }
}
function urlDe(file) {
  return HOST + file.replace(/(^|\/)index\.html$/, '$1');
}
function locs(xml) {
  return new Set([...String(xml || '').matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(m => m[1]));
}
function noindex(html) {
  const metas = String(html).match(/<meta\b[^>]*>/gi) || [];
  return metas.some(m => /name\s*=\s*["']robots["']/i.test(m) && /content\s*=\s*["'][^"']*noindex/i.test(m));
}
function redireccion(html) {
  return /<meta\b[^>]*http-equiv\s*=\s*["']refresh["']/i.test(String(html));
}
// Quita los números de versión de recursos (data.js?v=20261224c, style.css?v=3) para comparar solo el contenido.
function normalizar(html) {
  return String(html).replace(/\?v=[A-Za-z0-9._-]+/g, '').replace(/\r\n/g, '\n');
}

function calcular(antes, despues) {
  const smAntes = locs(show(antes, 'sitemap.xml'));
  const smDespues = locs(show(despues, 'sitemap.xml'));
  const salida = [];
  const lineas = git(['diff', '--name-status', '-M', antes, despues, '--', '*.html']).split('\n').filter(Boolean);
  for (const linea of lineas) {
    const partes = linea.split('\t');
    const estado = partes[0][0];
    if (estado === 'D' || estado === 'R') {
      const viejo = partes[1];
      if (smAntes.has(urlDe(viejo))) salida.push(urlDe(viejo));
      if (estado === 'D') continue;
    }
    const archivo = estado === 'R' ? partes[2] : partes[1];
    const u = urlDe(archivo);
    if (!smDespues.has(u)) continue;
    const nuevo = show(despues, archivo);
    if (nuevo === null || noindex(nuevo) || redireccion(nuevo)) continue;
    if (estado === 'M') {
      const viejo = show(antes, archivo);
      if (viejo !== null && normalizar(viejo) === normalizar(nuevo)) continue;
    }
    salida.push(u);
  }
  // Páginas que ya existían y entran por primera vez al sitemap (se hicieron públicas sin cambiar su HTML).
  for (const u of smDespues) if (!smAntes.has(u) && smAntes.size) salida.push(u);
  return [...new Set(salida)];
}

if (require.main === module) {
  const a = process.argv.slice(2);
  let urls;
  if (a[0] === '--sitemap') urls = [...locs(fs.readFileSync('sitemap.xml', 'utf8'))];
  else if (a.length === 2) urls = calcular(a[0], a[1]);
  else { console.error('uso: urls.js <sha_antes> <sha_despues> | --sitemap'); process.exit(2); }
  if (urls.length) process.stdout.write(urls.join('\n') + '\n');
}

module.exports = { calcular, normalizar, noindex, redireccion, urlDe, locs };
