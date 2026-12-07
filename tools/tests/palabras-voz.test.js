/* Mis palabras (palabras.js): la voz del navegador solo se usa si hay una voz inglesa adecuada. Uso: node tools/tests/palabras-voz.test.js */
const assert = require('assert'), path = require('path');
function con(voces) {
  delete require.cache[require.resolve(path.join(__dirname, '..', '..', 'palabras.js'))];
  global.window = global;
  global.speechSynthesis = { getVoices: () => voces, addEventListener() {} };
  return require(path.join(__dirname, '..', '..', 'palabras.js'));
}
const v = (name, lang, localService) => ({ name, lang, localService: !!localService });
let ok = 0;
function t(n, f) { f(); ok++; console.log('  ok ', n); }
t('Chrome escritorio: elige Google US English', () => assert.strictEqual(con([v('Google español', 'es-ES'), v('Google UK English Female', 'en-GB'), v('Google US English', 'en-US')]).vozIngles().name, 'Google US English'));
t('iPhone: Samantha (en-US local)', () => assert.strictEqual(con([v('Mónica', 'es-ES', 1), v('Samantha', 'en-US', 1), v('Fred', 'en-US', 1)]).vozIngles().name, 'Samantha'));
t('Windows/Edge: voz natural en línea', () => assert.ok(/Natural/.test(con([v('Microsoft David - English (United States)', 'en-US', 1), v('Microsoft Ava Online (Natural) - English (United States)', 'en-US')]).vozIngles().name)));
t('Android: voz inglesa del sistema (local) se acepta', () => assert.strictEqual(con([v('English United States', 'en-US', 1)]).vozIngles().name, 'English United States'));
t('solo voces robóticas o de efectos: no hay audio', () => assert.strictEqual(con([v('Fred', 'en-US', 1), v('Zarvox', 'en-US', 1), v('eSpeak English', 'en-US', 1)]).vozIngles(), null));
t('sin voces inglesas: no hay audio', () => assert.strictEqual(con([v('Paulina', 'es-MX', 1)]).vozIngles(), null));
t('voz remota desconocida: no se fuerza', () => assert.strictEqual(con([v('Voz Rara', 'en-US', 0)]).vozIngles(), null));
t('sin speechSynthesis: no hay audio', () => { delete require.cache[require.resolve(path.join(__dirname, '..', '..', 'palabras.js'))]; global.speechSynthesis = undefined; assert.strictEqual(require(path.join(__dirname, '..', '..', 'palabras.js')).vozIngles(), null); });
console.log('\n' + ok + ' pruebas ok');
