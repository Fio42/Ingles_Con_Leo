/* Sello de versión de Riso del servidor (8 dic 2026).
   Calcula un hash de los módulos que van EMPAQUETADOS en la función leo-ai y lo escribe en
   supabase/functions/leo-ai/version.ts. La función lo devuelve en GET /functions/v1/leo-ai (sin IA, sin datos).
   Así se puede comprobar desde fuera si lo publicado coincide con el repositorio.
   Uso: node tools/riso/sello-servidor.js          (escribe version.ts)
        node tools/riso/sello-servidor.js --check  (sale con código 1 si version.ts no coincide) */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const DIR = path.join(__dirname, '..', '..', 'supabase', 'functions', 'leo-ai');
const ARCHIVOS = ['index.ts', 'riso-chat.mjs', 'riso-conv.mjs', 'riso-guia.js', 'riso-motor.js'];
function sello() {
  const h = crypto.createHash('sha256');
  for (const f of ARCHIVOS) { h.update(f + '\n'); h.update(fs.readFileSync(path.join(DIR, f), 'utf8').replace(/\r\n/g, '\n')); }
  return h.digest('hex').slice(0, 12);
}
if (require.main === module) {
const v = sello();
const contenido = "// Generado por tools/riso/sello-servidor.js. No editar a mano.\nexport const RISO_SERVIDOR_VERSION = '" + v + "'\n";
const destino = path.join(DIR, 'version.ts');
if (process.argv.includes('--check')) {
  const actual = fs.existsSync(destino) ? fs.readFileSync(destino, 'utf8') : '';
  if (actual !== contenido) { console.log('version.ts desactualizado: ejecuta node tools/riso/sello-servidor.js (esperado ' + v + ')'); process.exit(1); }
  console.log('version.ts al día: ' + v);
} else { fs.writeFileSync(destino, contenido); console.log('sello ' + v); }
}
module.exports = { sello };
