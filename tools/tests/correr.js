#!/usr/bin/env node
/* Corre un grupo de pruebas y muestra SOLO el resumen y los fallos (para gastar poco contexto).
   Uso (desde la raíz):  node tools/tests/correr.js <área o patrón> [...]
     Áreas: academia, riso, articulos, pagos, seguridad, practica, correos, todo
     Patrón: cualquier texto del nombre de archivo, por ejemplo  node tools/tests/correr.js academia-condicionales
   Opciones: LEO_TIMEOUT=segundos por prueba (120 por defecto). Solo corre *.test.js (las e2e van aparte, con navegador).
   Una prueba «omitida» (le falta un archivo privado o una dependencia) se cuenta aparte: no es un fallo del sitio. */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const dir = __dirname;
const AREAS = {
  academia: /^academia-/,
  riso: /^riso-/,
  articulos: /(articul|enlaces|glosario|sitemap|seo|indexnow)/,
  pagos: /(stripe|checkout|pago|membres|libro)/,
  seguridad: /(segur|aislamiento|acceso|rls|privacidad|eliminar)/,
  practica: /(practica|ruta|niveles|temas|refuerzo|micros|experiencia|primera-semana)/,
  correos: /(correo|email|seguimiento|reactivation|nudge)/,
  todo: /./
};
const args = process.argv.slice(2);
if(!args.length){ console.log('Uso: node tools/tests/correr.js <' + Object.keys(AREAS).join('|') + '|patrón> [...]'); process.exit(1); }
const files = fs.readdirSync(dir).filter(f => /\.test\.js$/.test(f)).filter(f => args.some(a => (AREAS[a] || new RegExp(a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).test(f))).sort();
if(!files.length){ console.log('Ninguna prueba coincide con: ' + args.join(' ')); process.exit(1); }
const T = (parseInt(process.env.LEO_TIMEOUT, 10) || 120) * 1000;
let ok = 0, omitidas = [], fallas = [];
for(const f of files){
  const r = cp.spawnSync(process.execPath, [path.join(dir, f)], { cwd: path.join(dir, '..', '..'), encoding: 'utf8', timeout: T, maxBuffer: 64 * 1024 * 1024 });
  const out = (r.stdout || '') + (r.stderr || '');
  if(r.status === 0 && !/OMITIDA|omitida/.test(out)){ ok++; continue; }
  if(/OMITIDA|omitida/.test(out) && !/FALLA/.test(out)){ omitidas.push(f + ': ' + (out.match(/(OMITIDA|omitida)[^\n]*/) || [''])[0].slice(0, 140)); continue; }
  const lineas = out.split('\n').filter(l => /FALLA|AssertionError|Error:|fallos?[: ]|failed/i.test(l)).slice(0, 6);
  fallas.push({ f, estado: r.error ? 'tiempo agotado o error al correr' : 'salida ' + r.status, lineas });
}
console.log('Pruebas: ' + files.length + ' · bien: ' + ok + ' · omitidas: ' + omitidas.length + ' · con fallos: ' + fallas.length);
omitidas.forEach(o => console.log('  omitida  ' + o));
fallas.forEach(x => { console.log('  FALLA    ' + x.f + ' (' + x.estado + ')'); x.lineas.forEach(l => console.log('           ' + l.trim().slice(0, 200))); });
process.exit(fallas.length ? 1 : 0);
