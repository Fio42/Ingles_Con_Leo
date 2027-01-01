#!/usr/bin/env node
/* Simulacro de prueba de inglés para call center (simulacro-prueba-ingles-call-center.html), en Chromium a 360 px.
   El reconocimiento de voz se simula con un SpeechRecognition falso que "entiende" lo que la prueba le indique.
   Recorre las 6 partes: lectura (coincidencia exacta y parcial), repetir (sin audio: la frase se ve 4 s y se oculta),
   ordenar, conversaciones, frase correcta y llamada (pistas + respuesta modelo); progreso guardado al recargar;
   resumen orientativo sin prometer nota oficial; y el modo sin reconocimiento de voz (marcar uno mismo).
   Correr: PLAYWRIGHT_BROWSERS_PATH=... NODE_PATH=<carpeta con playwright>/node_modules node tools/tests/simulacro-call-center.e2e.js */
'use strict';
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { require('./omitir.js')('simulacro-call-center: OMITIDA (falta playwright)'); process.exit(0); }
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..', '..');
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.mp3': 'audio/mpeg' };
let pass = 0; const fails = [];
const ok = (c, m) => { if (c) pass++; else fails.push(m); };

// 1) Contenido: sin rayas largas, una sola respuesta por pregunta, frases sin repetir.
const js = fs.readFileSync(path.join(root, 'simulacro-call-center.js'), 'utf8');
ok(!/—/.test(js), 'sin rayas largas en el simulacro');
const html = fs.readFileSync(path.join(root, 'simulacro-prueba-ingles-call-center.html'), 'utf8');
ok(!/—/.test(html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'sin rayas largas en la página');
ok(/No es la prueba oficial/.test(html) && /no da una nota equivalente/.test(html), 'aviso honesto visible');
const ctx = { window: {}, document: { getElementById: () => null }, localStorage: { getItem: () => null, setItem() {} } };
const P = (() => { const m = /var PARTES = (\[[\s\S]*?\n  \]);/.exec(js); return vm.runInNewContext(m[1]); })();
const frases = [];
P.forEach(p => p.items.forEach(it => { [it.en, it.w && it.w.join(' '), it.cliente, it.modelo].concat(it.o || []).filter(Boolean).forEach(f => frases.push(f.toLowerCase())); if (it.o) ok(it.c >= 0 && it.c < it.o.length, p.id + ': respuesta en rango'); }));
ok(new Set(frases).size === frases.length, 'ninguna frase repetida entre ejercicios');
// Audios: voces de la academia (Kokoro, sistema central tools/audio). Cada archivo que usa la página existe una vez aprobado.
const carpeta = path.join(root, 'audio', 'simulacro-call-center');
const usados = []; P.forEach(p => p.items.forEach(it => { if (it.a) [].concat(it.a).forEach(a => usados.push(a)); }));
ok(usados.length === 18, '18 audios: ' + usados.length);
if (fs.existsSync(carpeta)) usados.forEach(a => ok(fs.existsSync(path.join(carpeta, a)) && fs.statSync(path.join(carpeta, a)).size > 2000, a + ' existe'));

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('no'); }
  res.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const FALSO = `window.__dir = ''; navigator.mediaDevices.getUserMedia = function(){ return Promise.resolve({ getTracks:function(){ return []; }, getAudioTracks:function(){ return []; } }); }; window.SpeechRecognition = function(){ var r = this; r.start = function(){ setTimeout(function(){ r.onaudiostart && r.onaudiostart(); if(window.__dir){ r.onresult && r.onresult({ results:[[{ transcript: window.__dir }]] }); } r.onend && r.onend(); }, 30); }; r.stop = function(){}; r.abort = function(){}; };`;

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port + '/simulacro-prueba-ingles-call-center.html';
  const browser = await chromium.launch();
  const c = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  await c.route('**/*', r => r.request().url().startsWith('http://127.0.0.1') ? r.continue() : r.abort());
  await c.route('**/*.mp3', r => r.fulfill({ status: 404, body: '' }));   // se prueba el caso «audio no disponible»; la existencia se revisa arriba
  await c.addInitScript(FALSO);
  const page = await c.newPage(); const errores = []; page.on('pageerror', e => errores.push(e.message));
  await page.goto(base); await page.waitForSelector('[data-parte="leer"] .sim-mic');
  ok(await page.locator('.sim-parte').count() === 6, '6 partes');

  // Parte 1: lectura exacta, parcial y vacía
  const leer = page.locator('[data-parte="leer"]');
  await page.evaluate(() => { window.__dir = 'Thank you for calling customer support my name is Alex and I\'ll be helping you today'; });
  await leer.locator('.sim-mic').click(); await leer.locator('.sim-medida').waitFor();
  ok(/17 de 17/.test(await leer.locator('.sim-medida').textContent()), 'lectura: contracción I\'ll cuenta como I will (17 de 17)');
  await leer.locator('.sim-sig').click();
  await page.evaluate(() => { window.__dir = 'I understand how frustrating this is'; });
  await leer.locator('.sim-mic').click(); await leer.locator('.sim-medida.no').waitFor();
  ok(/de 19 palabras/.test(await leer.locator('.sim-medida').textContent()), 'lectura parcial: muestra cuántas faltaron');
  await leer.locator('.sim-sig').click();
  await page.evaluate(() => { window.__dir = ''; });
  await leer.locator('.sim-mic').click(); await leer.locator('.voz--error').waitFor();
  ok(/No se califica/.test(await leer.locator('.voz').textContent()) && await leer.locator('.sim-fb, .sim-sig, .sim-medida').count() === 0 && await leer.locator('.sim-en:visible').count() === 1, 'fallo técnico: se explica, sin nota ni avance');
  await leer.locator('.sim-seguir').click(); await leer.locator('button', { hasText: 'Lo dije completo' }).click();
  await leer.locator('.sim-sig').click();
  ok(/Parte terminada/.test(await leer.locator('.sim-hecho').textContent()), 'lectura terminada');

  // Parte 2: repetir sin audio publicado aún
  const rep = page.locator('[data-parte="repetir"]');
  ok(await rep.locator('.sim-en:visible').count() === 0, 'repetir: la frase empieza oculta');
  await rep.locator('.sim-play').click(); await page.waitForTimeout(300);
  ok(await rep.locator('.sim-play').isDisabled(), 'repetir: sin audio, el botón lo avisa');
  ok(await rep.locator('.sim-en:visible').count() === 1, 'repetir: sin audio, la frase se ve un momento');
  await page.evaluate(() => { window.__dir = 'could you spell your last name for me'; });
  await rep.locator('.sim-mic').click(); await rep.locator('.sim-medida.ok').waitFor();
  ok(true, 'repetir: coincidencia completa');
  await rep.locator('.sim-sig').click();

  // Recargar: el avance se conserva
  await page.reload(); await page.waitForSelector('[data-parte="repetir"] .sim-n');
  ok(/Parte terminada/.test(await page.locator('[data-parte="leer"] .sim-hecho').textContent()), 'recarga: la parte 1 sigue terminada');
  ok(/Pregunta 2 de 6/.test(await page.locator('[data-parte="repetir"] .sim-n').textContent()), 'recarga: repetir sigue en la 2');

  // Parte 3: ordenar (correcto)
  const ord = page.locator('[data-parte="ordenar"]');
  for (const w of ['I can help you', 'with that', 'right away']) await ord.locator('.sim-banco .sim-ficha', { hasText: w }).first().click();
  await ord.locator('button', { hasText: 'Comprobar' }).click();
  ok(await ord.locator('.sim-linea.ok').count() === 1, 'ordenar: correcto');

  // Parte 4: conversación sin audio: la transcripción aparece
  const con = page.locator('[data-parte="conversar"]');
  await con.locator('.sim-play').click(); await page.waitForTimeout(300);
  ok(await con.locator('.sim-tr:visible').count() === 1, 'conversación: sin audio, se puede leer la transcripción');
  await con.locator('.sim-opt', { hasText: 'The laptop is broken.' }).click();
  ok(await con.locator('.sim-opt.correct').count() === 1 && await con.locator('.sim-opt.wrong').count() === 1, 'conversación: marca error y correcta');

  // Parte 6: llamada con pistas
  const ll = page.locator('[data-parte="llamada"]');
  await page.evaluate(() => { window.__dir = "I'm so sorry about that could you give me your order number I'll fix it now thank you"; });
  await ll.locator('.sim-mic').click(); await ll.locator('.sim-check').waitFor();
  ok(await ll.locator('.sim-check li.ok').count() === 4, 'llamada: las 4 pistas detectadas');
  ok(await ll.locator('.sim-modelo').count() === 1, 'llamada: respuesta modelo');
  ok(/no es una calificación/.test(await ll.locator('.sim-fb').textContent()), 'llamada: aclara que no es calificación');

  // Completar todo con datos guardados y ver el resumen
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('icl_simulacro_cc_v1')); const full = (n, p) => ({ r: Array.from({ length: n }, () => ({ p })), i: n }); Object.assign(s, { leer: full(3, 1), repetir: full(6, .5), ordenar: full(5, 1), conversar: full(4, 1), correcta: full(5, .4), llamada: full(2, 1) }); localStorage.setItem('icl_simulacro_cc_v1', JSON.stringify(s)); });
  await page.reload(); await page.waitForSelector('#sim-resumen:not([hidden])');
  const resumen = await page.textContent('#sim-resumen');
  ok(/No es una nota de Versant ni de SVAR/.test(resumen), 'resumen: aviso honesto');
  ok(/Practica primero/.test(resumen) && /Escuchar y repetir/.test(resumen) && /Gramática de atención al cliente/.test(resumen), 'resumen: recomienda lo más flojo');
  ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 360, 'sin desborde a 360 px');

  // Sin reconocimiento de voz: marcar uno mismo
  const c2 = await browser.newContext({ viewport: { width: 360, height: 740 } });
  await c2.route('**/*', r => r.request().url().startsWith('http://127.0.0.1') ? r.continue() : r.abort());
  await c2.addInitScript('delete window.SpeechRecognition; delete window.webkitSpeechRecognition; Object.defineProperty(window, "webkitSpeechRecognition", { value: undefined }); Object.defineProperty(window, "SpeechRecognition", { value: undefined });');
  const p2 = await c2.newPage(); p2.on('pageerror', e => errores.push(e.message));
  await p2.goto(base); await p2.waitForSelector('[data-parte="leer"] .sim-nota');
  ok(/no reconoce voz/.test(await p2.locator('[data-parte="leer"] .sim-voz').textContent()), 'sin reconocimiento: lo explica');
  await p2.locator('[data-parte="leer"] button', { hasText: 'Lo dije completo' }).click();
  ok(await p2.locator('[data-parte="leer"] .sim-sig').count() === 1, 'sin reconocimiento: puede seguir');

  ok(errores.length === 0, 'errores: ' + errores.join(' | '));
  await browser.close(); server.close();
  console.log(`simulacro-call-center: ${pass} ok, ${fails.length} fallos`); fails.forEach(f => console.log('  FALLA: ' + f));
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
