#!/usr/bin/env node
/* «Dilo tú» (riso/riso-pronunciar.js): comparación honesta por palabras, consejos solo de sonidos conocidos y textos
   sin guion largo. Además: el interruptor de chatbot.js está APAGADO (no se publica encendido por accidente).
   Uso: node tools/tests/riso-pronunciar.test.js */
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const P = require(path.join(root, 'riso', 'riso-pronunciar.js'));
let ok = 0, fail = 0;
const t = (n, f) => { try { f(); ok++; } catch (e) { fail++; console.log('  FAIL ' + n + ': ' + e.message); } };
t('coincide: «te entendí bien», nunca «perfecto»', () => { const r = P.evaluar('I think so', 'I think so.'); assert.strictEqual(r.estado, 'bien'); assert.ok(!/perfect/i.test(r.texto) && /no revisa cada sonido/.test(r.texto)); });
t('th: nombra la palabra y da el consejo de la th', () => { const r = P.evaluar('I sink so', 'I think so'); assert.deepStrictEqual(r.faltan, ['think']); assert.ok(/entre los dientes/.test(r.texto)); });
t('-ed: consejo de las tres terminaciones', () => assert.ok(/\/t\/.*\/d\/.*\/ɪd\//.test(P.evaluar('I work', 'I worked').texto)));
t('apóstrofo: «dont» = «don\'t»', () => assert.strictEqual(P.evaluar('I dont know', "I don't know.").estado, 'bien'));
t('sin audio: pide revisar el micrófono', () => assert.strictEqual(P.evaluar(null, 'hello').estado, 'nada'));
t('palabra sin sonido difícil conocido: sin consejo inventado', () => { const r = P.evaluar('I like cats', 'I like dogs'); assert.ok(!/lengua|labio|vocal/.test(r.texto), r.texto); });
t('sin guion largo en ningún texto', () => { const src = fs.readFileSync(path.join(root, 'riso', 'riso-pronunciar.js'), 'utf8'); assert.ok(!/—/.test(src)); });
t('el interruptor de chatbot.js está apagado', () => { const bot = fs.readFileSync(path.join(root, 'chatbot.js'), 'utf8'); assert.ok(/var RISO_PRONUNCIAR = false;/.test(bot)); });
console.log(ok + ' ok, ' + fail + ' fallan'); process.exit(fail ? 1 : 0);
