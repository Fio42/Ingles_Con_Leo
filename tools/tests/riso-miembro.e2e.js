#!/usr/bin/env node
/* Riso AI de MIEMBROS (panel riso/riso-academia.js): cuántas preguntas se resuelven sin gastar IA y si esas respuestas son
   correctas. Navegador real; Supabase simulado; la IA simulada solo cuenta la llamada. Sin ejercicio en pantalla.
   Uso: node tools/tests/riso-miembro.e2e.js --bateria 45 [--informe salida.json] [--max-ia N] [--min-precision N]
     --bateria 45 a 51: baterías de miembro (46 y 51, a ciegas). --fichas: como si Leo ya hubiera aprobado las explicaciones nuevas.
      --bateria g42 (o cualquier g<número>): una batería gratis, corrida como miembro.
   Resultado: correcta sin IA / incorrecta sin IA (lo grave) / IA evitable (el sitio lo sabía) / IA necesaria. */
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..', '..');
let chromium; try { chromium = require('playwright').chromium; } catch (e) { require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const cual = arg('--bateria', '45');
const CASOS = /^g/.test(cual) ? require('./riso-gratis-bateria' + cual.slice(1) + '.js').map(c => [c[0], c[1], 'local']) : require('./riso-miembro-bateria' + cual + '.js');
const PAG = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/chatbot.css"></head><body><header><button type="button" id="v2Help">?</button></header><main><h1>Prueba</h1></main><script>
const SUPABASE_URL='https://x.supabase.co', SUPABASE_ANON_KEY='sb_publishable_prueba'; window.gtag=function(){}; window.__ia=[]; window.__sin=0;
const LeoBackend={isConfigured:()=>true,getSession:()=>Promise.resolve({access_token:'t',user:{id:'u-ia'}}),getMemberProfile:()=>Promise.resolve({is_member:true}),
getClient:()=>({rpc:(f)=>{ if(f==='riso_registrar_sin_respuesta') window.__sin++; return Promise.resolve({data:null,error:null}); }}),submitLeobotReport:()=>Promise.resolve({ok:true}),
askLeoAI:(b)=>{ window.__ia.push(b); return Promise.resolve({ok:true,answer:{texto:'Respuesta de IA simulada.',ejemplo_en:'',ejemplo_es:''}}); }}; window.LeoBackend=LeoBackend;
</script>${process.argv.includes('--fichas') ? '<script src="/riso/riso-gramatica.js"></script><script>RisoGramatica.aprobarParaPruebas(["*"])</script>' : ''}<script src="/chatbot.js"></script><script src="/riso/riso-academia.js"></script></body></html>`;
(async () => {
  const srv = await new Promise(ok => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/__p') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(PAG); }
    const p = path.join(root, u); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0, '127.0.0.1', () => ok(s)); });
  const nav = await chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox'] });
  const ctx = await nav.newContext({ viewport: { width: 360, height: 780 } });
  await ctx.route('https://x.supabase.co/**', r => { let b = {}; try { b = JSON.parse(r.request().postData() || '{}'); } catch (e) {}
    r.fulfill({ status: 200, contentType: 'application/json', body: b.mode === 'chat_status' ? JSON.stringify({ ok: true, riso: { enabled: true, member: true, usadas: 0, cupo: 100000 } }) : 'null' }); });
  await ctx.route(/googletagmanager|connect\.facebook|jsdelivr|unpkg|accounts\.google|gstatic|fonts\.googleapis/, r => r.abort());
  const res = [], errores = [];
  // Cada conversación en una página limpia: ninguna pregunta hereda el contexto de la anterior.
  for (const [q, re, destino] of CASOS) {
    const pg = await ctx.newPage(); pg.on('pageerror', e => errores.push(e.message));
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/__p');
    await pg.waitForFunction(() => window.__risoActivo === true);
    await pg.evaluate(() => { try { localStorage.clear(); } catch (e) {} window.RisoAcademia.abrir(); });
    await pg.waitForFunction(() => document.querySelector('.rsa textarea') && document.querySelectorAll('.rsa-m--ri').length > 0 && window.RisoTutor && window.RISO_CONOCIMIENTO);
    await pg.waitForTimeout(150);
    let r = null; const pasos = Array.isArray(q) ? q : [q];
    for (const paso of pasos) {
      const a = await pg.evaluate(() => [document.querySelectorAll('.rsa-m--ri').length, window.__ia.length]);
      await pg.fill('.rsa textarea', paso); await pg.press('.rsa textarea', 'Enter');
      try { await pg.waitForFunction(n => document.querySelectorAll('.rsa-m--ri').length > n && !document.querySelector('.rsa-pensando'), a[0], { timeout: 9000 }); } catch (e) {}
      await pg.waitForTimeout(140);
      r = await pg.evaluate(([n, i]) => ({ texto: Array.from(document.querySelectorAll('.rsa-m--ri')).slice(n).map(x => x.innerText.trim()).join(' | '), ia: window.__ia.length - i }), a);
    }
    const ok = re.test(r.texto) || re.test('nose|' + r.texto) && !r.ia;
    res.push({ q: pasos.join(' → '), destino, ia: r.ia, texto: r.texto, estado: r.ia ? (destino === 'ia' ? 'ia-necesaria' : 'ia-evitable') : ok ? 'local-ok' : 'local-mal' });
    await pg.close();
  }
  const n = e => res.filter(x => x.estado === e).length, loc = n('local-ok') + n('local-mal');
  const prec = loc ? Math.round(1000 * n('local-ok') / loc) / 10 : 100, pIA = Math.round(1000 * (n('ia-necesaria') + n('ia-evitable')) / res.length) / 10;
  console.log('Batería ' + cual + ' (' + res.length + '): sin IA bien ' + n('local-ok') + ', sin IA mal ' + n('local-mal') + ' (precisión ' + prec + ' %), IA evitable ' + n('ia-evitable') + ', IA necesaria ' + n('ia-necesaria') + '. Gastan IA: ' + pIA + ' %. Errores JS: ' + errores.length);
  errores.slice(0, 3).forEach(e => console.log('  JS ' + e));
  res.filter(x => x.estado === 'local-mal').forEach(x => console.log('  ✗ ' + x.q + '  ->  ' + x.texto.slice(0, 260).replace(/\n+/g, ' ')));
  if (!process.argv.includes('--breve')) res.filter(x => x.estado === 'ia-evitable').forEach(x => console.log('  $ ' + x.q));
  if (arg('--informe', null)) fs.writeFileSync(arg('--informe'), JSON.stringify(res, null, 1));
  await nav.close(); srv.close();
  if (errores.length || pIA > +arg('--max-ia', 100) || prec < +arg('--min-precision', 0)) { console.log('FALLA'); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
