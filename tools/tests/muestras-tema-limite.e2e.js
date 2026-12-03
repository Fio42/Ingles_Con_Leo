/* Fase 7: las muestras gratis de Pronombres y There is / there are solo salen en la práctica de SU tema y respetan el límite diario
   del visitante (GUEST_EXERCISE_LIMIT). Corre con:  NODE_PATH=$(npm root -g) node tools/tests/muestras-tema-limite.e2e.js */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
let chromium; try{ chromium = require('playwright').chromium; }catch(e){ require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const root = path.join(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
let passed = 0, failed = 0;
async function test(n, f){ try{ await f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.log('  FAIL ' + n + '\n       ' + String(e.message).split('\n')[0]); } }
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if(!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
srv.listen(0, '127.0.0.1', async () => {
  console.log('Muestras gratis por tema y límite diario');
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox'] });
  async function open(tema, usados){
    const c = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await c.addInitScript(n => { const d = new Date(); const k = 'leoLocalDailyCount:' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); if(n) localStorage.setItem(k, String(n)); }, usados);
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(base + '/practica.html?skill=grammar&tema=' + tema); await p.waitForTimeout(2000);
    return { p, c, errs };
  }
  await test('Pronombres: la práctica del tema muestra su muestra gratis', async () => {
    const { p, c, errs } = await open('pronombres', 0);
    assert.ok(await p.$('.session-card'), 'sin tarjeta de ejercicio');
    assert.ok(/Talking about a (boy|girl|dog)/.test(await p.innerText('.session-card')));
    assert.deepStrictEqual(errs, []); await c.close();
  });
  await test('There is / there are: la práctica del tema muestra su muestra gratis', async () => {
    const { p, c, errs } = await open('there-is-are', 0);
    assert.ok(/There|there/.test(await p.innerText('.session-card')));
    assert.deepStrictEqual(errs, []); await c.close();
  });
  await test('con el límite diario agotado, la muestra no se ofrece', async () => {
    for(const tema of ['pronombres', 'there-is-are']){
      const { p, c } = await open(tema, 3);
      assert.ok(!(await p.$('.session-card')), tema + ': no debe abrir ejercicios');
      assert.ok(/Ya completaste tus ejercicios gratis de hoy/.test(await p.innerText('body')), tema + ': falta el aviso del límite');
      await c.close();
    }
  });
  await browser.close(); srv.close();
  console.log(passed + ' ok, ' + failed + ' fallan'); if(failed) process.exit(1);
});
