/* Voz (VozICL): estados y errores en los ejercicios de speaking. El reconocimiento es SIMULADO; la captura de
   audio usa el micrófono falso de Chromium (tono o silencio). No sustituye una prueba con micrófono real.
   node tools/tests/voz.e2e.js */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const RAIZ = path.join(__dirname, '..', '..'), TIPOS = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let mal = 0, n = 0; const ok = (c, t) => { n++; if (!c) { mal++; console.log('FALLA', t); } };
function wav(nombre, amp) { const f = path.join(require('os').tmpdir(), nombre), N = 48000 * 3, b = Buffer.alloc(44 + N * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + N * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(48000, 24); b.writeUInt32LE(96000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 2, 40); for (let i = 0; i < N; i++) b.writeInt16LE(Math.round(amp * 32000 * Math.sin(i / 20)), 44 + i * 2); fs.writeFileSync(f, b); return f; }
const MOCK = modo => { window.__modo = modo; if (modo === 'sin-soporte') { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; return; }
  class R { start() { const m = window.__modo; this.t = []; const en = (ms, f) => this.t.push(setTimeout(f, ms)); if (m === 'mudo') return; en(50, () => this.onaudiostart && this.onaudiostart());
      if (m === 'ok') { en(300, () => this.onspeechstart()); en(500, () => this.onresult({ results: [Object.assign([{ transcript: 'hello' }], { isFinal: false })] })); en(1500, () => { this.onresult({ results: [Object.assign([{ transcript: 'I am coming from Dallas' }], { isFinal: true })] }); this.onend(); }); }
      else if (m === 'voz') en(300, () => this.onspeechstart());
      else if (m === 'callado') en(1500, () => { this.onerror({ error: 'no-speech' }); this.onend && this.onend(); });
      else en(1200, () => { this.onerror({ error: m }); this.onend && this.onend(); }); }
    stop() { this.t.forEach(clearTimeout); setTimeout(() => this.onend && this.onend(), 50); } abort() { this.t.forEach(clearTimeout); } }
  window.SpeechRecognition = window.webkitSpeechRecognition = R; };
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/';
  const lanzar = f => chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + f] });
  const tono = await lanzar(wav('tono.wav', 0.5)), silencio = await lanzar(wav('silencio.wav', 0));
  async function probar(br, modo, grabar, extra = {}, antes) {
    const ctx = await br.newContext(Object.assign({ viewport: { width: 320, height: 700 } }, extra)); await ctx.route(/^(?!http:\/\/localhost)/, r => r.abort());
    if (modo !== 'real') await ctx.addInitScript(MOCK, modo);
    if (antes) await ctx.addInitScript(antes);
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(base + 'practica.html'); await p.waitForFunction(() => window.VozICL || typeof VozICL !== 'undefined');
    await p.evaluate(g => { const c = document.createElement('div'); c.id = 'zz'; c.style.padding = '8px'; document.body.prepend(c); window.__r = null; VozICL.escuchar(c, { grabar: g, maxMs: 6000, alTerminar: r => window.__r = { ok: r.ok, codigo: r.codigo, texto: r.texto, blob: r.blob ? r.blob.size : 0 } }); }, grabar);
    const estados = new Set(); let nivel = 0, tiempo = '', parcial = false;
    for (let i = 0; i < 130; i++) { const s = await p.evaluate(() => { const u = document.querySelector('#zz .voz'); return u && { e: u.querySelector('.voz__estado').textContent, w: u.querySelector('.voz__nivel').hidden ? -1 : parseFloat(u.querySelector('.voz__nivel i').style.width) || 0, t: (u.querySelector('.voz__t') || {}).textContent, x: u.querySelector('.voz__txt').textContent, r: window.__r, over: document.documentElement.scrollWidth - innerWidth }; });
      estados.add(s.e); nivel = Math.max(nivel, s.w); if (s.t) tiempo = s.t; if (s.x === 'hello') parcial = true; if (s.r) { await p.close(); await ctx.close(); return Object.assign(s.r, { estados: [...estados], nivel, tiempo, parcial, errs, over: s.over, msg: s.e }); } await new Promise(r => setTimeout(r, 100)); }
    await ctx.close(); return { estados: [...estados], errs, codigo: 'NO-TERMINA' };
  }
  let r = await probar(tono, 'ok', true); ok(r.ok && r.texto === 'I am coming from Dallas' && r.blob > 0, 'reconoce y graba ' + JSON.stringify(r)); ok(r.nivel > 10 && r.tiempo && r.parcial, 'nivel, tiempo y transcripción parcial'); ok(r.estados.some(e => /Escuchando: habla/.test(e)) && r.estados.some(e => /te oigo/.test(e)), 'estados ' + r.estados); ok(!r.errs.length && r.over <= 0, 'sin errores ni desborde ' + r.errs + r.over);
  r = await probar(silencio, 'callado', false); ok(!r.ok && r.codigo === 'sin-sonido' && r.nivel < 3 && !r.estados.some(e => /te oigo/.test(e)), 'silencio no finge voz ' + r.codigo + ' ' + r.nivel);
  r = await probar(tono, 'callado', false); ok(r.codigo === 'sin-texto', 'hay sonido sin palabras ' + r.codigo);
  r = await probar(tono, 'network', true); ok(r.codigo === 'red' && r.blob > 0, 'red, conserva grabación ' + r.codigo);
  r = await probar(tono, 'not-allowed', false); ok(r.codigo === 'permiso', r.codigo);
  r = await probar(tono, 'service-not-allowed', false); ok(r.codigo === 'servicio', r.codigo);
  r = await probar(tono, 'audio-capture', false); ok(r.codigo === 'captura', r.codigo);
  r = await probar(tono, 'mudo', false); ok(!r.ok && r.codigo === 'no-arranca', 'motor que no arranca ' + r.codigo);
  r = await probar(tono, 'voz', false); ok(r.codigo === 'sin-texto', 'se corta por tiempo máximo ' + r.codigo);
  r = await probar(tono, 'sin-soporte', true); ok(r.codigo === 'sin-soporte' && r.blob > 0, 'sin reconocimiento igual graba ' + r.codigo + r.blob);
  r = await probar(silencio, 'callado', false, { userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36', isMobile: true, hasTouch: true }); ok(r.codigo === 'sin-voz' && r.nivel <= 0, 'celular sin medidor ' + r.codigo + ' ' + r.nivel);
  // Permiso denegado: el navegador de pruebas no lo reproduce, así que getUserMedia rechaza como Chrome (NotAllowedError).
  r = await probar(tono, 'ok', false, {}, () => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')); }); ok(r.codigo === 'permiso', 'permiso denegado ' + r.codigo);
  r = await probar(tono, 'ok', false, {}, () => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotFoundError')); }); ok(r.codigo === 'sin-microfono', 'sin micrófono ' + r.codigo);
  // Reconocimiento del propio Chromium, sin simular (en servidores no tiene servicio de Google)
  r = await probar(tono, 'real', false); console.log('reconocimiento real de Chromium de pruebas ->', r.codigo, r.nivel > 10 ? 'con sonido medido' : 'sin sonido');
  await tono.close(); await silencio.close(); srv.close(); console.log(mal ? mal + ' fallos de ' + n : 'voz: ' + n + ' ok'); process.exit(mal ? 1 : 0);
})();
