// El índice de ejercicios que usa Riso en el servidor (supabase/functions/leo-ai/riso-ejercicios.json) sale de data.js,
// temas.js y app.js. Si alguien cambia un ejercicio y no regenera el índice, Riso hablaría de una versión vieja del
// ejercicio. Esta prueba lo detecta antes de publicar.
const { spawnSync } = require('child_process'), path = require('path');
const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'tutor', 'generar_indice_ejercicios.js'), '--comprobar'], { encoding: 'utf8' });
if (r.status !== 0) { console.log('  FAIL índice de Riso desactualizado\n' + (r.stderr || r.stdout)); console.log('\n0 ok, 1 fallos'); process.exit(1); }
console.log('  ok   ' + r.stdout.trim()); console.log('\n1 ok, 0 fallos');
