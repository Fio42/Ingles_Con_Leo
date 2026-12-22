#!/usr/bin/env node
/* Riso en el momento de la duda, SIN IA (22 dic 2026): en practica.html, al fallar, un invitado y una cuenta gratis ven el botón
   «Pregúntale a Riso por esta pregunta»; al tocarlo Riso explica ESE ejercicio y el seguimiento funciona. Nunca se llama a leo-ai
   para explicar, no sale si se acierta y no hay desborde a 320 px.   Uso: node tools/tests/riso-error-gratis.e2e.js [--foto f.png] */
const fs = require('fs'), path = require('path'), http = require('http'), root = path.join(__dirname, '..', '..');
let chromium; try { chromium = require('playwright').chromium; } catch (e) { require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml' };
const iF = process.argv.indexOf('--foto');
(async () => {
  const srv = await new Promise(res => { const s = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0, '127.0.0.1', () => res(s)); });
  const b = await chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox'] }); let fallas = 0;
  for (const cuenta of ['invitado', 'gratis']) for (const acierta of [false, true]) {
    const ctx = await b.newContext({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }); let ia = 0; const errs = [], mal = [];
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => { if (/leo-ai/.test(r.request().url())) ia++; return r.abort(); });
    const pg = await ctx.newPage(); pg.on('pageerror', e => { if (/riso|chatbot|leoAi/i.test(e.stack || '')) errs.push(e.message); });
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/practica.html'); await pg.waitForTimeout(1500);
    // La corrección real necesita una sesión de práctica; aquí se llama a la misma función con un ejercicio y la cuenta fijada.
    const hay = await pg.evaluate(([cuenta, acierta]) => {
      _leoAccessInit = true; _leoAccessTier = cuenta === 'gratis' ? 'free' : 'guest'; document.querySelectorAll('.onb-overlay').forEach(x => x.remove());
      const item = Object.values(GRAMMAR_BANK).flat(3).flatMap(t => (t && t.items) || []).find(x => x.type === 'choice' && /_{2,}/.test(x.prompt) && x.explain && /\b(does|doesn't|is|are)\b/.test(x.options[x.correct])); window.__item = item;
      const h = document.createElement('div'); h.id = 'pruebaFb'; h.style.margin = '16px'; document.querySelector('main').prepend(h); const malaOp = item.options.find((o, k) => k !== item.correct);
      window.__dbg = [leoUx19(), typeof LEO_AI_TRIAL_PUBLIC, leoAiFreeContext(), JSON.stringify(buildLeoAiPayload({ kind:'grammar', item, isCorrect:false, userAnswer:malaOp })||null).slice(0,200)].join(' ; ');
      leoAiAttach(h, { kind: 'grammar', item, isCorrect: acierta, userAnswer: acierta ? item.options[item.correct] : malaOp }); return { n: h.querySelectorAll('button').length, t: h.innerText };
    }, [cuenta, acierta]);
    if (acierta ? hay.n !== 0 : hay.n !== 1 || !/Riso/.test(hay.t)) mal.push('botón: ' + JSON.stringify(hay));
    let dicho = '';
    if (!acierta && !mal.length) {
      if (iF > 0 && cuenta === 'gratis') await pg.screenshot({ path: process.argv[iF + 1].replace('.png', '-boton.png') });
      await pg.evaluate(() => document.querySelector('#pruebaFb button').click()); await pg.waitForSelector('#leobotInput', { state: 'visible', timeout: 9000 }).catch(() => mal.push('no abrió'));
      await pg.waitForTimeout(3500); dicho = await pg.evaluate(() => [...document.querySelectorAll('.leobot-msg.bot')].map(x => x.innerText).join(' | '));
      if (!/la correcta es|la palabra que está mal/.test(dicho)) mal.push('no explicó: ' + dicho.slice(0, 200));
      await pg.fill('#leobotInput', 'por que'); await pg.press('#leobotInput', 'Enter'); await pg.waitForTimeout(2500);
      const ult = await pg.evaluate(() => [...document.querySelectorAll('.leobot-msg.bot')].slice(-1)[0].innerText); if (/no tengo una respuesta/.test(ult)) mal.push('seguimiento: ' + ult); dicho += '\n        ¿por qué? -> ' + ult;
      if (iF > 0 && cuenta === 'gratis') await pg.screenshot({ path: process.argv[iF + 1] });
    }
    if (await pg.evaluate(() => document.documentElement.scrollWidth) > 320) mal.push('desborde'); if (errs.length) mal.push(errs.join()); if (ia) mal.push('IA ' + ia);
    if (mal.length) fallas++; console.log((mal.length ? '  FAIL ' : '  ok   ') + cuenta + (acierta ? ', acierta' : ', falla') + (mal.length ? ' ' + JSON.stringify(mal).slice(0, 700) : '') + (dicho && process.argv.includes('--ver') ? '\n        ' + dicho.slice(0, 900) : '')); await ctx.close();
  }
  await b.close(); srv.close(); process.exit(fallas ? 1 : 0);
})();
