#!/usr/bin/env node
/* «Guardar en Mis palabras» en ejercicios de vocabulario (palabras.js), 9 dic 2026: si la palabra se falló, el botón
   invita a repasarla y se guarda con origen «error»; si se acertó, «guardada». Solo miembros verificados.
   Uso: node tools/tests/palabras-guardar.e2e.js */
const fs = require('fs'), path = require('path'), assert = require('assert');
let chromium; try { chromium = require('playwright').chromium; } catch (e) { require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'palabras.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox'] });
  const page = await browser.newPage(); const errores = []; page.on('pageerror', e => errores.push(e.message));
  await page.setContent('<div id="a"><div id="fb"></div></div><div id="b"><div id="fb"></div></div><div id="c"><div id="fb"></div></div>');
  await page.addScriptTag({ content: src });
  const r = await page.evaluate(async () => {
    window.__llamadas = [];
    window.LeoBackend = { getClient: () => ({ rpc: (f, a) => { window.__llamadas.push([f, a]); return Promise.resolve({ data: { ok: true } }); } }) };
    const out = {};
    // Sin membresía verificada: nada
    window.LeoPalabras.botonGuardar(document.getElementById('c'), { id: 'v-facil-8' }, false);
    out.sinMiembro = document.querySelectorAll('#c .pal-save').length;
    window.__leoMemberVerified = true;
    window.LeoPalabras.botonGuardar(document.getElementById('a'), { id: 'v-facil-8' }, false);
    window.LeoPalabras.botonGuardar(document.getElementById('b'), { id: 'v-medio-2' }, true);
    out.fallada = document.querySelector('#a .pal-save').textContent; out.acertada = document.querySelector('#b .pal-save').textContent;
    document.querySelector('#a .pal-save').click(); document.querySelector('#b .pal-save').click();
    await new Promise(r => setTimeout(r, 50));
    out.llamadas = window.__llamadas; out.despues = document.querySelector('#a .pal-save').textContent;
    return out;
  });
  assert.strictEqual(r.sinMiembro, 0);
  assert.strictEqual(r.fallada, '☆ Guardarla para repasarla');
  assert.strictEqual(r.acertada, '☆ Guardar en Mis palabras');
  assert.deepStrictEqual(r.llamadas, [['palabra_guardar', { p_item: 'v-facil-8', p_origen: 'error' }], ['palabra_guardar', { p_item: 'v-medio-2', p_origen: 'guardada' }]]);
  assert.strictEqual(r.despues, '✓ Guardada en Mis palabras');
  assert.deepStrictEqual(errores, []);
  await browser.close(); console.log('5 ok, 0 fallos');
})().catch(e => { console.error(e); process.exit(1); });
