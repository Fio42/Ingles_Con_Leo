#!/usr/bin/env node
/* Riso en la academia: el chat SIEMPRE usa el ejercicio que corresponde (regresión de la consulta 11 de la batería v35:
   el chat respondió con el ejercicio anterior) y el cupo guardado en el navegador no bloquea por error (pregunta una vez
   al servidor). Navegador real (Playwright) con los archivos reales de riso/; el servidor se simula: 0 llamadas a Gemma.
   Corre con:  node tools/tests/riso-contexto.e2e.js     Necesita playwright (y Chrome). */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
let chromium; try { chromium = require('playwright').chromium; } catch (e) { require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.json': 'application/json' };
const PAGINA = `<!doctype html><html><head><meta charset="utf-8"></head><body><main id="m"></main>
<script>
window.SUPABASE_URL = 'https://x.supabase.co';
window.__pedidos = []; window.__estado = []; window.__demora = 0; window.__uid = 'u-a';
window.LeoBackend = {
  getSession: () => Promise.resolve({ access_token: 't', user: { id: window.__uid } }),
  getClient: () => ({ rpc: () => Promise.resolve({ data: true, error: null }) }),
  askLeoAI: (b) => { window.__pedidos.push(JSON.parse(JSON.stringify(b))); const n = window.__pedidos.length;
    return new Promise(ok => setTimeout(() => ok({ ok: true, answer: { texto: 'respuesta ' + n, ejemplo_en: '', ejemplo_es: '' } }), window.__demora)); }
};
window.buildLeoAiPayload = (ctx) => ({ mode: 'explain', question: ctx.item.q, studentAnswer: ctx.userAnswer, correctAnswer: ctx.item.c, topic: ctx.item.t || 'Tema', baseExplanation: 'Explicación de Profe Leo' });
</script></body></html>`;
function serve() {
  return new Promise(res => { const srv = http.createServer((req, rsp) => {
    const u = decodeURIComponent(req.url.split('?')[0]);
    if (u === '/prueba.html') { rsp.writeHead(200, { 'content-type': 'text/html' }); return rsp.end(PAGINA); }
    const p = path.join(root, u); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
    rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(rsp);
  }).listen(0, '127.0.0.1', () => res(srv)); });
}
let ok = 0, fail = 0;
async function test(n, fn) { try { await fn(); ok++; console.log('  ok   ' + n); } catch (e) { fail++; console.log('  FAIL ' + n + '\n       ' + String(e.message).split('\n')[0]); } }

(async () => {
  const srv = await serve(); const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox'] });
  const errores = [];
  // Estado del servidor (modo chat_status): lo decide cada prueba.
  let ST = { enabled: true, pilot: true, member: true, usadas: 0, cupo: 60 }, pedidosEstado = 0;
  async function pagina(opts) {
    opts = opts || {};
    const ctx = await browser.newContext({ viewport: { width: opts.ancho || 1280, height: 860 } });
    await ctx.route('https://x.supabase.co/**', async r => { pedidosEstado++; await new Promise(z => setTimeout(z, 150)); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, riso: ST }) }); });
    const page = await ctx.newPage(); page.on('pageerror', e => errores.push(e.message));
    if (opts.cache) await page.addInitScript(c => sessionStorage.setItem('riso_estado_v1', JSON.stringify(c)), opts.cache);
    await page.goto(base + '/prueba.html');
    await page.evaluate(() => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = '/riso/riso-academia.js'; s.onload = ok; s.onerror = mal; document.body.appendChild(s); }));
    await page.waitForFunction(() => window.__risoActivo === true, null, { timeout: 5000 });
    await page.evaluate(() => {
      // Una corrección de la academia: host = bloque del ejercicio; box = bloque de Leo AI con «Explícame más».
      window.corregir = (id, q, elegida, correcta) => {
        const host = document.createElement('section'); host.className = 'ejercicio'; host.dataset.id = id;
        document.getElementById('m').appendChild(host);
        const ctx = { kind: 'grammar', item: { id, type: 'choice', q, c: correcta }, userAnswer: elegida, isCorrect: false };
        const marca = RisoAcademia.decorar(host, ctx);
        const box = document.createElement('div'); host.appendChild(box);
        RisoAcademia.trasExplicar(box, window.buildLeoAiPayload(ctx), { ok: true, answer: { explanation: 'Riso explicó ' + id } }, ctx);
        return !!marca;
      };
      window.seguir = (id) => document.querySelector('section[data-id="' + id + '"] .rsa-sigue__btn').click();
      window.preguntar = (t) => { const q = document.querySelector('.rsa textarea'); q.value = t; q.dispatchEvent(new Event('input')); document.querySelector('.rsa form').requestSubmit(); };
      window.cerrarPanel = () => document.querySelector('.rsa__cerrar').click();
      window.ultimoCtx = () => { const p = window.__pedidos[window.__pedidos.length - 1]; if (!p) return 'SIN_PEDIDO';
        if (p.mode === 'explain') return 'EXPLAIN:' + p.question;   // «¿Por qué?» pide la explicación de Leo AI del ejercicio
        return p.contexto ? p.contexto.itemId : (p.pregunta.indexOf('Sobre el ejercicio') === 0 ? 'PREFIJO:' + p.pregunta.slice(0, 60) : null); };
      window.barra = () => { const c = document.querySelector('.rsa__ctx'); return c && !c.hidden ? document.querySelector('.rsa__ctx-t').textContent : ''; };
      window.mensajes = () => [...document.querySelectorAll('.rsa__msgs .rsa-m')].map(m => m.textContent).join(' || ');
    });
    return { page, ctx };
  }
  // Espera la petición n y luego el ritmo mínimo entre preguntas de Riso (1,5 s, compartido por toda la página).
  const esperar = async (page, n) => { await page.waitForFunction(k => window.__pedidos.length >= k, n, { timeout: 5000 }); await new Promise(r => setTimeout(r, 1600)); };
  const quieto = (ms) => new Promise(r => setTimeout(r, ms || 300));

  await test('CONSULTA 11: con el panel abierto llega la corrección de otro ejercicio; la pregunta usa el ejercicio NUEVO', async () => {
    const { page, ctx } = await pagina();
    await page.evaluate(() => corregir('g-tea', '___ you like tea?', 'Does', 'Do')); await page.evaluate(() => seguir('g-tea')); await quieto();
    await page.evaluate(() => preguntar('¿Y en negativo cómo queda?')); await esperar(page, 1);
    assert.strictEqual(await page.evaluate(() => ultimoCtx()), 'g-tea');
    // el alumno sigue practicando (sin cerrar el panel) y aparece la corrección del ejercicio siguiente
    await page.evaluate(() => corregir('g-plays', 'Which is correct for he?', 'Does he plays soccer?', 'Does he play soccer?')); await quieto();
    await page.evaluate(() => preguntar('¿Por qué no se dice doesnt likes?')); await esperar(page, 2);
    assert.strictEqual(await page.evaluate(() => ultimoCtx()), 'g-plays', 'antes del arreglo viajaba g-tea');
    assert.ok(/Which is correct for he/.test(await page.evaluate(() => barra())), 'la barra muestra el ejercicio nuevo');
    assert.ok(!/negativo/.test(await page.evaluate(() => mensajes())), 'no se mezclan los mensajes del ejercicio anterior');
    await ctx.close();
  });
  await test('flujo normal: cerrar, siguiente ejercicio, «Seguir conversando»: contexto nuevo y conversación limpia', async () => {
    const { page, ctx } = await pagina();
    await page.evaluate(() => corregir('g-1', 'She ___ a teacher.', 'are', 'is')); await page.evaluate(() => seguir('g-1')); await quieto();
    await page.evaluate(() => preguntar('Dame otro ejemplo')); await esperar(page, 1);
    await page.evaluate(() => { cerrarPanel(); document.querySelector('section[data-id="g-1"]').remove(); corregir('g-2', 'I ___ a mistake.', 'did', 'made'); seguir('g-2'); }); await quieto();
    await page.evaluate(() => preguntar('Dame otro ejemplo')); await esperar(page, 2);
    assert.strictEqual(await page.evaluate(() => ultimoCtx()), 'g-2');
    const m = await page.evaluate(() => mensajes());
    assert.ok(/Riso explicó g-2/.test(m) && !/Riso explicó g-1/.test(m), m.slice(0, 200));
    await ctx.close();
  });
  await test('volver a un ejercicio recupera SU conversación (mensajes y contexto)', async () => {
    const { page, ctx } = await pagina();
    await page.evaluate(() => { corregir('g-a', 'A?', 'x', 'y'); corregir('g-b', 'B?', 'x', 'y'); seguir('g-a'); }); await quieto();
    await page.evaluate(() => preguntar('pregunta sobre A')); await esperar(page, 1);
    await page.evaluate(() => { cerrarPanel(); seguir('g-b'); }); await quieto();
    await page.evaluate(() => preguntar('pregunta sobre B')); await esperar(page, 2);
    await page.evaluate(() => { cerrarPanel(); seguir('g-a'); }); await quieto(3200);   // el alumno lee; Riso pide unos segundos entre preguntas
    const m = await page.evaluate(() => mensajes());
    assert.ok(/pregunta sobre A/.test(m) && !/pregunta sobre B/.test(m), m.slice(0, 200));
    await page.evaluate(() => preguntar('otra sobre A')); await esperar(page, 3);
    assert.strictEqual(await page.evaluate(() => ultimoCtx()), 'g-a');
    const hist = await page.evaluate(() => window.__pedidos[2].historial.map(h => h.texto).join(' | '));
    assert.ok(!/sobre B/.test(hist), 'el historial que viaja es solo el de A: ' + hist);
    await ctx.close();
  });
  await test('chat general (sin corrección en pantalla): sin contexto de ningún ejercicio', async () => {
    const { page, ctx } = await pagina();
    await page.evaluate(() => { corregir('g-v', 'V?', 'x', 'y'); seguir('g-v'); }); await quieto();
    await page.evaluate(() => { cerrarPanel(); document.querySelector('section[data-id="g-v"]').remove(); RisoAcademia.abrir(); }); await quieto();
    await page.evaluate(() => preguntar('¿Cómo le digo a mi jefe que llegaré tarde?')); await esperar(page, 1);
    assert.strictEqual(await page.evaluate(() => ultimoCtx()), null);
    assert.strictEqual(await page.evaluate(() => barra()), '');
    await ctx.close();
  });
  await test('respuesta tardía: la de un ejercicio no aparece en la conversación del siguiente', async () => {
    const { page, ctx } = await pagina();
    await page.evaluate(() => { window.__demora = 1200; corregir('g-l1', 'L1?', 'x', 'y'); seguir('g-l1'); }); await quieto();
    await page.evaluate(() => preguntar('lenta')); await esperar(page, 1);
    await page.evaluate(() => { cerrarPanel(); corregir('g-l2', 'L2?', 'x', 'y'); seguir('g-l2'); window.__demora = 0; });
    await quieto(1600);
    assert.ok(!/respuesta 1/.test(await page.evaluate(() => mensajes())), 'la respuesta de L1 no se muestra en L2');
    await page.evaluate(() => preguntar('rápida')); await esperar(page, 2);
    assert.strictEqual(await page.evaluate(() => ultimoCtx()), 'g-l2');
    await ctx.close();
  });
  await test('doble envío seguido: una sola petición', async () => {
    const { page, ctx } = await pagina();
    await page.evaluate(() => { window.__demora = 500; corregir('g-d', 'D?', 'x', 'y'); seguir('g-d'); }); await quieto();
    await page.evaluate(() => { preguntar('uno'); preguntar('uno'); }); await quieto(900);
    assert.strictEqual(await page.evaluate(() => window.__pedidos.length), 1);
    await ctx.close();
  });
  await test('CUPO viejo en el navegador (60 de 60) y el servidor ya da más: pregunta UNA vez y responde (sin «límite»)', async () => {
    ST = { enabled: true, pilot: true, member: true, usadas: 60, cupo: 100 }; pedidosEstado = 0;
    const cache = { uid: 'u-a', t: Date.now(), st: { enabled: true, pilot: true, member: true, usadas: 60, cupo: 60, __uid: 'u-a' } };
    const { page, ctx } = await pagina({ cache });
    assert.strictEqual(pedidosEstado, 0, 'al cargar usa el estado guardado');
    await page.evaluate(() => { corregir('g-q', 'Q?', 'x', 'y'); seguir('g-q'); }); await quieto();
    await page.evaluate(() => preguntar('¿Y en pasado?')); await esperar(page, 1);
    assert.strictEqual(pedidosEstado, 1, 'una consulta de estado (sin IA)');
    assert.ok(!/límite/.test(await page.evaluate(() => mensajes())));
    await ctx.close();
  });
  await test('CUPO realmente agotado: avisa el límite, consulta al servidor una sola vez (no en cada pregunta)', async () => {
    ST = { enabled: true, pilot: true, member: true, usadas: 60, cupo: 60 }; pedidosEstado = 0;
    const cache = { uid: 'u-a', t: Date.now(), st: Object.assign({ __uid: 'u-a' }, ST) };
    const { page, ctx } = await pagina({ cache });
    await page.evaluate(() => { corregir('g-z', 'Z?', 'x', 'y'); seguir('g-z'); }); await quieto();
    await page.evaluate(() => preguntar('¿Y en pasado?')); await quieto(700);
    await page.evaluate(() => preguntar('¿Eso también se usa con she?')); await quieto(700);
    assert.strictEqual(pedidosEstado, 1);
    assert.strictEqual(await page.evaluate(() => window.__pedidos.length), 0, '0 llamadas a la IA');
    assert.ok(/límite/.test(await page.evaluate(() => mensajes())));
    await ctx.close();
  });
  await test('estado guardado de AYER (otro día UTC) o de OTRA cuenta: se consulta el servidor al cargar', async () => {
    ST = { enabled: true, pilot: true, member: true, usadas: 0, cupo: 60 };
    pedidosEstado = 0; let r = await pagina({ cache: { uid: 'u-a', t: Date.now() - 26 * 3600e3, st: { enabled: true, cupo: 60, usadas: 60 } } });
    assert.strictEqual(pedidosEstado, 1, 'ayer'); await r.ctx.close();
    pedidosEstado = 0; r = await pagina({ cache: { uid: 'otra', t: Date.now(), st: { enabled: true, cupo: 60, usadas: 60 } } });
    assert.strictEqual(pedidosEstado, 1, 'otra cuenta'); await r.ctx.close();
  });
  await test('móvil: el panel ocupa la pantalla y el mismo flujo usa el ejercicio correcto', async () => {
    ST = { enabled: true, pilot: true, member: true, usadas: 0, cupo: 60 };
    const { page, ctx } = await pagina({ ancho: 390 });
    await page.evaluate(() => { corregir('g-m1', 'M1?', 'x', 'y'); seguir('g-m1'); }); await quieto();
    await page.evaluate(() => { cerrarPanel(); corregir('g-m2', 'M2?', 'x', 'y'); seguir('g-m2'); }); await quieto();
    await page.evaluate(() => preguntar('¿Por qué?')); await esperar(page, 1);
    const p = await page.evaluate(() => window.__pedidos[0]);
    assert.ok(p.mode === 'explain' ? /M2/.test(p.question) : (p.contexto && p.contexto.itemId === 'g-m2'), JSON.stringify(p).slice(0, 160));
    await ctx.close();
  });
  await test('sin errores de JavaScript', async () => { assert.deepStrictEqual(errores, []); });
  await browser.close(); srv.close();
  console.log('\n' + ok + ' ok, ' + fail + ' fallos'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
