#!/usr/bin/env node
/* Sonidos del inglés (piloto, Fase 8) en el navegador. Corre con:  NODE_PATH=$(npm root -g) node tools/tests/sonidos.e2e.js
   Cubre: 10 pares; explicación con transcripción y modelos en dos voces; nada se puede elegir antes de escuchar; sin traducciones;
   límite diario EXISTENTE (visitante 3, cuenta gratis 6, miembro sin límite) y sesión ajustada a lo que queda; retomar a medias;
   micrófono opcional que no califica; página sin indexar y fuera del sitemap; 320/390/1280 sin desborde. */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
let chromium; try{ chromium = require('playwright').chromium; }catch(e){ require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const root = path.join(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
let passed = 0, failed = 0;
async function test(n, f){ try{ await f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.log('  FAIL ' + n + '\n       ' + String(e.stack || e.message).split('\n').slice(0, 4).join('\n       ')); } }
const BACKEND = p => `var LeoBackend = { isConfigured: function(){ return true; }, getClient: function(){ return null; },
  getSession: function(){ return Promise.resolve(${p ? '{ user: { id: "u1" } }' : 'null'}); },
  getMemberProfile: function(){ return Promise.resolve(${p ? JSON.stringify(p) : 'null'}); },
  bumpFreeDailyCount: function(n){ return Promise.resolve(n); },
  applyMistakeResults: function(items){ (window.__mist = window.__mist || []).push(items); return Promise.resolve({ ok: true }); },
  pushSession: function(s){ (window.__push = window.__push || []).push(s); return Promise.resolve('ok'); },
  pushFreeSession: function(s){ (window.__free = window.__free || []).push(s); return Promise.resolve('ok'); } };`;
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if(!p.startsWith(root) || /\/private\//.test(p) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
srv.listen(0, '127.0.0.1', async () => {
  console.log('Sonidos del inglés (piloto)');
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const errors = [];
  async function open(who, hash, opts){
    opts = opts || {};
    const c = await browser.newContext({ viewport: opts.vp || { width: 390, height: 844 } });
    await c.route('**/supabase.js', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await c.route('**/backend.js*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: BACKEND(who === 'm' ? { id: 'u1', is_member: true } : who === 'g' ? { id: 'u1', is_member: false, free_daily_count: 0, free_daily_date: null } : null) }));
    await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    if(opts.used) await c.addInitScript(n => { const d = new Date(); const k = 'leoLocalDailyCount:' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); localStorage.setItem(k, String(n)); }, opts.used);
    if(opts.state) await c.addInitScript(s => { Object.keys(s).forEach(k => localStorage.setItem(k, s[k])); }, opts.state);
    const p = await c.newPage(); const mp3 = [];
    p.on('pageerror', e => errors.push(who + ' ' + e.message)); p.on('response', r => { if(/\.mp3/.test(r.url())) mp3.push(r.status()); });
    await p.goto(base + '/sonidos.html' + (opts.cerrado ? '' : '?piloto=1') + (hash || '')); await p.waitForTimeout(1200);
    return { p, c, mp3 };
  }
  const txt = p => p.innerText('#sndRoot');
  const ov = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  async function answerOne(p, right){
    await p.click('.js-listen'); await p.waitForTimeout(150);
    const ok = await p.evaluate(() => [...document.querySelectorAll('.snd-opts .option')].map(b => b.disabled));
    assert(ok.every(d => d === false), 'las opciones se activan después de escuchar');
    /* la respuesta correcta sale del estado guardado de la sesión (no del DOM, que no la muestra) */
    const want = await p.evaluate(ok => { const k = Object.keys(localStorage).find(x => /leo_inflight_sonidos_/.test(x)); const st = JSON.parse(localStorage.getItem(k)); const it = st.items[st.idx];
      const good = it.k === 'igual' ? (it.same ? 'Igual' : 'Diferente') : it.w; const btns = [...document.querySelectorAll('.snd-opts .option')];
      return btns.findIndex(b => (b.innerText.trim() === good) === ok); }, right);
    await p.click('.snd-opts .option >> nth=' + want);
    await p.waitForSelector('.snd-fb .snd-verdict');
    await p.click('.next-row .btn');
  }

  await test('la página es un piloto: noindex, fuera del sitemap y sin enlaces desde otras páginas', async () => {
    const h = fs.readFileSync(path.join(root, 'sonidos.html'), 'utf8');
    assert(/<meta name="robots" content="noindex, nofollow">/.test(h));
    assert(!/sonidos\.html/.test(fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8')));
    const links = fs.readdirSync(root).filter(f => /\.html$/.test(f) && f !== 'sonidos.html').filter(f => /href="sonidos\.html/.test(fs.readFileSync(path.join(root, f), 'utf8')));
    assert.deepStrictEqual(links, []);
  });
  await test('apagado de verdad: sin el permiso de piloto no hay ejercicios, ni conteo, ni progreso (no depende solo de noindex)', async () => {
    const { p, c } = await open('m', '#ship-sheep', { cerrado: true });
    assert(/todavía no está disponible/.test(await txt(p)));
    assert.strictEqual(await p.$('.snd-start, .snd-pair'), null);
    assert(/var PUBLICO = false;/.test(fs.readFileSync(path.join(root, 'sonidos.js'), 'utf8')));
    await c.close();
  });
  await test('los 10 pares aprobados, con transcripción de EE. UU. y explicación de calidad de la vocal (no solo duración)', async () => {
    const { p, c } = await open('v', '');
    const t = await txt(p);
    ['ship / sheep', 'sit / seat', 'cat / cut', 'bed / bad', 'pull / pool', 'walk / work', 'very / berry', 'think / sink', 'shoes / choose', 'yet / jet'].forEach(x => assert(t.indexOf(x) !== -1, x));
    assert(!/live/.test(t), 'live/leave fue reemplazado');
    await p.goto(base + '/sonidos.html#ship-sheep'); await p.waitForTimeout(400);
    const e = await txt(p);
    assert(/\/ʃɪp\// .test(e) && /\/ʃip\//.test(e) && !/ː/.test(e), 'transcripción sin marcas de duración');
    assert(/forma de la boca/.test(e) && /No es solo más corta o más larga/.test(e));
    assert(/no son la voz del Profe Leo/.test(e));
    await c.close();
  });
  await test('visitante: 3 ejercicios gratis (el límite de siempre), nada que adivinar sin escuchar y el muro al terminar', async () => {
    const { p, c, mp3 } = await open('v', '#ship-sheep');
    assert(/Hoy te quedan 3 ejercicios gratis/.test(await txt(p)));
    await p.click('.snd-start'); await p.waitForSelector('.snd-card');
    assert(/Ejercicio 1 de 3/.test(await txt(p)));
    const card = await p.innerText('.snd-card');
    assert(!/barco|oveja|traduc/i.test(card), 'sin traducciones');
    assert.strictEqual(await p.$('.snd-card img, .snd-card svg[role="img"], .lv-fig'), null, 'sin imágenes antes de responder');
    assert((await p.evaluate(() => [...document.querySelectorAll('.snd-opts .option')].every(b => b.disabled))), 'no se puede elegir antes de escuchar');
    for(let i = 0; i < 3; i++) await answerOne(p, i !== 1);
    await p.waitForTimeout(300);
    const fin = await txt(p);
    assert(/de 3 bien escuchados/.test(fin), fin.slice(0, 200));
    assert(/Ya completaste tus ejercicios|Completaste tus \d+ ejercicios/.test(await p.innerText("body")), 'muro del límite');
    const n = await p.evaluate(() => getLocalDailyCount()); assert.strictEqual(n, 3, 'cuenta en el MISMO contador diario');
    assert(mp3.length >= 3 && mp3.every(s => s === 200 || s === 206), 'audios: ' + JSON.stringify(mp3));
    await c.close();
  });
  await test('visitante que ya gastó su límite en otra práctica: no puede empezar y ve el aviso de siempre', async () => {
    const { p, c } = await open('v', '#cat-cut', { used: 3 });
    assert.strictEqual(await p.$('.snd-start'), null);
    assert(/Ya completaste tus ejercicios|Completaste tus \d+ ejercicios/.test(await p.innerText("body")));
    await c.close();
  });
  await test('visitante con 2 usados: la sesión trae solo 1 ejercicio', async () => {
    const { p, c } = await open('v', '#bed-bad', { used: 2 });
    await p.click('.snd-start'); await p.waitForSelector('.snd-card');
    assert(/Ejercicio 1 de 1/.test(await txt(p)));
    await c.close();
  });
  await test('cuenta gratis: 6 ejercicios al día (no se aumenta ni se duplica el límite)', async () => {
    const { p, c } = await open('g', '#pull-pool');
    assert(/Hoy te quedan 6 ejercicios gratis/.test(await txt(p)), (await txt(p)).slice(0, 400));
    await p.click('.snd-start'); await p.waitForSelector('.snd-card');
    assert(/Ejercicio 1 de 6/.test(await txt(p)));
    await c.close();
  });
  await test('miembro: sesión de 10, sin contador ni muro, y retoma donde lo dejó', async () => {
    const { p, c } = await open('m', '#think-sink');
    assert(!/Hoy te quedan/.test(await txt(p)));
    await p.click('.snd-start'); await p.waitForSelector('.snd-card');
    assert(/Ejercicio 1 de 10/.test(await txt(p)));
    await answerOne(p, true); await answerOne(p, false);
    assert.strictEqual(await p.evaluate(() => getLocalDailyCount()), 0, 'el miembro no gasta límite');
    assert.strictEqual(await p.evaluate(() => (loadProgress().sessions || []).length), 0, 'a medias todavía no se guarda ninguna sesión');
    await p.reload(); await p.waitForTimeout(1200);
    assert(/Seguir donde lo dejé/.test(await txt(p)));
    await p.click('.snd-start'); await p.waitForSelector('.snd-card');
    assert(/Ejercicio 3 de 10/.test(await txt(p)), 'retoma en el ejercicio 3');
    await c.close();
  });
  await test('miembro: al terminar, UNA sesión de Listening con el contraste, sus errores van a «Repasar mis errores» y la recomendación sale de sus resultados reales', async () => {
    const { p, c } = await open('m', '#cat-cut');
    await p.click('.snd-start'); await p.waitForSelector('.snd-card');
    for(let i = 0; i < 10; i++) await answerOne(p, i % 2 === 0);
    await p.waitForTimeout(400);
    const r = await p.evaluate(() => { const ss = loadProgress().sessions; return { n: ss.length, s: ss[0], push: (window.__push || []).length, mist: [].concat.apply([], window.__mist || []) }; });
    assert.strictEqual(r.n, 1, 'una sola sesión'); assert.strictEqual(r.push, 1, 'una sola subida');
    assert.strictEqual(r.s.skill, 'listening'); assert.deepStrictEqual(r.s.topics, ['Sonidos: cat / cut']);
    assert.strictEqual(r.s.results.length, 10); assert(r.s.results.every(x => /^snd-cat-cut-(cat|cut)$/.test(x.itemId)));
    assert(r.mist.length === 10 && r.mist.every(m => m.kind === 'listening' && m.topic === 'Sonidos: cat / cut'), JSON.stringify(r.mist.slice(0, 2)));
    const it = await p.evaluate(() => getMistakesItemIndex().get('snd-cat-cut-cut'));
    assert(it && it.kind === 'listening' && it.item.question === '¿Qué palabra escuchaste?' && it.item.options.join() === 'cat,cut' && /audio\/sonidos\/cut-f\.mp3/.test(it.item.audioFile), JSON.stringify(it));
    assert(/Repasar mis errores/.test(await txt(p)));
    await p.goto(base + '/sonidos.html?piloto=1#'); await p.reload(); await p.waitForTimeout(1200);
    assert(/Te conviene practicar cat \/ cut/.test(await txt(p)) && /5 de 10 bien/.test(await txt(p)), (await txt(p)).slice(0, 300));
    assert.strictEqual(await p.evaluate(() => (loadProgress().sessions || []).length), 1, 'volver a la página no duplica la sesión');
    await c.close();
  });
  await test('cuenta gratis: cada respuesta va a SU sesión de Listening (sin duplicar) y el límite es el compartido', async () => {
    const { p, c } = await open('g', '#yet-jet');
    await p.click('.snd-start'); await p.waitForSelector('.snd-card');
    for(let i = 0; i < 2; i++) await answerOne(p, true);
    const d = await p.evaluate(() => readFreePending().map(x => ({ skill: x.skill, n: x.results.length, ids: x.results.map(r => r.itemId) })));
    assert.strictEqual(d.length, 1); assert.strictEqual(d[0].skill, 'listening'); assert.strictEqual(d[0].n, 2); assert(d[0].ids.every(x => /^snd-yet-jet-/.test(x)));
    assert.strictEqual(await p.evaluate(() => getFreeAcctExerciseCount()), 2, 'mismo contador de cuenta gratis');
    await c.close();
  });
  await test('escuchar y repetir: el micrófono es opcional, no califica y avisa cuando no se puede grabar', async () => {
    const { p, c } = await open('v', '#very-berry');
    const t = await txt(p);
    assert(/Escucha y repite/.test(t) && /Esto no se califica/.test(t));
    assert(!/porcentaje|puntaje de pronunciación|acento correcto/i.test(t));
    const rec = await p.$('.js-rec');
    assert(rec || /no permite grabar/.test(t), 'graba o explica la alternativa');
    await c.close();
    const c2 = await browser.newContext(); await c2.addInitScript(() => { try{ delete window.MediaRecorder; }catch(e){} window.MediaRecorder = undefined; });
    await c2.route('**/supabase.js', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await c2.route('**/backend.js*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: BACKEND(null) }));
    const p2 = await c2.newPage(); await p2.goto(base + '/sonidos.html?piloto=1#very-berry'); await p2.waitForTimeout(1200);
    assert(/Este navegador no permite grabar aquí/.test(await txt(p2)) && !(await p2.$('.js-rec')));
    await c2.close();
  });
  await test('320, 390 y 1280 px sin desborde, en claro y oscuro', async () => {
    for(const w of [320, 390, 1280]) for(const th of ['light', 'dark']){
      const { p, c } = await open('v', '#shoes-choose', { vp: { width: w, height: 800 }, state: { 'icl.theme': th } });
      assert(await ov(p) <= 0, 'explicación ' + w + ' ' + th);
      if(process.env.SHOTS){ await p.screenshot({ path: path.join(process.env.SHOTS, 'sonidos-' + w + '-' + th + '.png'), fullPage: true }); }
      await p.click('.snd-start'); await p.waitForSelector('.snd-card'); assert(await ov(p) <= 0, 'ejercicio ' + w + ' ' + th);
      if(process.env.SHOTS && w === 390){ await p.screenshot({ path: path.join(process.env.SHOTS, 'sonidos-ejercicio-' + th + '.png'), fullPage: true }); await answerOne(p, true); }
      await c.close();
    }
  });
  await test('los 80 audios existen (palabras en dos voces y frases neutras)', async () => {
    const vm = require('vm'); const ctx = {}; vm.runInNewContext(fs.readFileSync(path.join(root, 'sonidos-data.js'), 'utf8'), ctx);
    let n = 0; ctx.SONIDOS.pairs.forEach(pr => [pr.a.w, pr.b.w].forEach(w => { ['f', 'm'].forEach(v => { assert(fs.existsSync(path.join(root, 'audio/sonidos', w + '-' + v + '.mp3')), w + v); n++; }); [1, 2].forEach(k => { assert(fs.existsSync(path.join(root, 'audio/sonidos', 'frase-' + w + '-' + k + '.mp3'))); n++; }); }));
    assert.strictEqual(n, 80);
  });
  await test('sin errores de JavaScript', async () => { assert.deepStrictEqual(errors, []); });
  await browser.close(); srv.close();
  console.log(passed + ' ok, ' + failed + ' fallan'); if(failed) process.exit(1);
});
