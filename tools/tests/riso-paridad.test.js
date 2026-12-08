/* Paridad navegador / servidor de Riso (8 dic 2026).
   Falla si: (1) el motor del navegador (riso/tutor/riso-tutor.js) y el del servidor (supabase/functions/leo-ai/riso-motor.js) difieren;
   (2) riso/riso-guia.js y su copia del servidor difieren; (3) version.ts no corresponde a los archivos actuales de leo-ai.
   Si falla (3), ejecuta: node tools/riso/sello-servidor.js. Recordatorio: tras cambiar algo de leo-ai hay que desplegarla
   (ACTUALIZAR_RISO_SERVIDOR.bat) y comprobar el sello con node tools/riso/verificar-paridad.js. */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const R = path.join(__dirname, '..', '..');
let ok = 0, fallos = 0;
function t(nombre, cond) { if (cond) ok++; else { fallos++; console.log('FALLA: ' + nombre); } }
const leer = (p) => fs.readFileSync(path.join(R, p));
t('motor navegador = motor servidor', leer('riso/tutor/riso-tutor.js').equals(leer('supabase/functions/leo-ai/riso-motor.js')));
t('guía navegador = guía servidor', leer('riso/riso-guia.js').equals(leer('supabase/functions/leo-ai/riso-guia.js')));
let selloOk = true; try { execFileSync('node', [path.join(R, 'tools/riso/sello-servidor.js'), '--check'], { stdio: 'pipe' }); } catch (e) { selloOk = false; }
t('version.ts al día', selloOk);
t('index.ts responde el sello en GET', /req\.method === 'GET'\) return json\(\{ ok: true, riso: RISO_SERVIDOR_VERSION \}\)/.test(leer('supabase/functions/leo-ai/index.ts').toString()));
console.log(ok + ' ok, ' + fallos + ' fallos');
process.exit(fallos ? 1 : 0);
