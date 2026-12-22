// Flujo visible de Riso bajo la corrección de Profe Leo (regla permanente: «Inglés con Leo enseña. Riso acompaña.»).
// Comprueba en el código que: la corrección no cambia; «Explícame más» es el mismo botón de Leo AI; la respuesta tardía
// nunca aparece en otro ejercicio; «Seguir conversando» no vuelve a llamar a la IA; y no hay reintentos encadenados.
const fs = require('fs'), path = require('path'), assert = require('assert');
const R = path.join(__dirname, '..', '..');
const app = fs.readFileSync(path.join(R, 'app.js'), 'utf8');
const ra = fs.readFileSync(path.join(R, 'riso', 'riso-academia.js'), 'utf8');
let ok = 0, fail = 0;
function t(n, fn) { try { fn(); ok++; console.log('  ok   ' + n); } catch (e) { fail++; console.log('  FAIL ' + n + '\n       ' + e.message); } }
const attach = app.slice(app.indexOf('function leoAiAttach(host, ctx){'), app.indexOf('function leoAiAttachFree('));

t('Riso solo cambia el texto del botón de explicación; sin Riso, el botón de siempre', () => {
  assert.ok(/const conRiso = risoActivo\(\) && \(payload\.mode === 'explain' \|\| payload\.mode === 'writing'\);/.test(attach));
  assert.ok(/\(conRiso && payload\.mode === 'explain'\) \? 'Explícame más' : \(ctx\.label \|\| leoAiDefaultLabel\(ctx\)\)/.test(attach));
});
t('la explicación usa la petición de Leo AI de siempre (una sola, con el mismo control de doble toque)', () => {
  assert.ok(/if\(busy\) return;/.test(attach));
  assert.strictEqual((attach.match(/LeoBackend\.askLeoAI\(/g) || []).length, 1, 'una sola petición a Leo AI');
  assert.ok(!/botonEjercicio/.test(attach), 'ya no hay un botón aparte que abra el chat');
});
t('una respuesta tardía no se muestra si el alumno ya pasó a otro ejercicio, y Riso solo aparece después', () => {
  const i = attach.indexOf('if(!box.isConnected) return;'), j = attach.indexOf('RisoAcademia.trasExplicar(box, payload, res, ctx)');
  assert.ok(i > 0 && j > i);
  assert.ok(attach.indexOf('renderLeoAiAnswer(out, payload, res, ctx);') < j, 'primero la explicación, después «¿Todavía tienes dudas?»');
});
t('Riso no toca la corrección: decorar no cambia nada visual', () => {
  const dec = ra.slice(ra.indexOf('function decorar(host, ctx) {'), ra.indexOf('function presentar('));
  assert.ok(!/appendChild|insertBefore|classList|innerHTML|textContent\s*=/.test(dec.replace(/ULTIMO\s*=.*?;/g, '')), 'decorar solo recuerda el ejercicio');
});
t('«Seguir conversando» siembra la explicación ya dada, sin pedirla otra vez', () => {
  assert.ok(/P\.sembrado\[k\] = 1; P\.explicados\[k\] = 1; P\.porqueDado\[k\] = 1;/.test(ra));
  assert.ok(/abrir\(\{ ejercicio: c, payload: payload, ctx: ctx, explicacion: explicacion \}\)/.test(ra));
});
t('sin reintentos encadenados: si Leo AI falla, el alumno decide reintentar (no se cae al chat por su cuenta)', () => {
  assert.ok(!/recuperar/.test(ra));
  assert.ok(/: porque \|\| conRiso\(conc\.texto, conc\.sinContexto\);/.test(ra));   // 22 dic 2026: antes va el caso «directo» (solo sin ejercicio en pantalla)
});
t('una respuesta del chat de otra conversación se descarta', () => {
  assert.ok(/if \(conv !== P\.conv\) return;/.test(ra));
  assert.ok(/P\.conv\+\+; P\.ocupado = false;/.test(ra));
});
t('si el motivo es definitivo (límite del día), no se ofrece seguir conversando', () => {
  assert.ok(/if \(res && !res\.ok && res\.final\) return;/.test(ra));
});
t('si la respuesta no se pudo registrar, la explicación se pide sin la marca de Riso (nunca se queda sin ella)', () => {
  assert.ok(/RisoAcademia\.registro\(payload\.riso\)/.test(attach));
  assert.ok(/ok === false \? Object\.assign\(\{\}, payload, \{ riso: undefined \}\) : payload/.test(attach));
  assert.ok(/var pr = llamar\(\)\.then\(function \(ok\) \{ return ok \|\| llamar\(\); \}\);/.test(ra), 'un reintento del registro');
  assert.ok(/setTimeout\(function \(\) \{ ok\(false\); \}, 8000\)/.test(ra), 'espera máxima 8 s');
});
t('textos exactos del flujo', () => {
  for (const s of ['El asistente de Inglés con Leo', '¿Todavía tienes dudas?', 'Seguir conversando con Riso']) assert.ok(ra.includes(s), s);
  assert.ok(!/—/.test(ra.match(/'[^'\n]*(?:dudas|conversando|asistente)[^'\n]*'/g).join(' ')), 'sin rayas largas en textos visibles');
});
console.log('\n' + ok + ' ok, ' + fail + ' fallos'); process.exit(fail ? 1 : 0);
