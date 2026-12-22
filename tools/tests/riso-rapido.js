#!/usr/bin/env node
/* Prueba RÁPIDA de Riso sin IA: una página de Chrome y las preguntas como datos (unas 40 por segundo). Para desarrollar y comparar
   versiones; la prueba completa con la pantalla real sigue siendo riso-gratis.e2e.js / riso-miembro.e2e.js.
   Uso: node tools/tests/riso-rapido.js todas | 41 42 R3 ... | reservada52 [--perfil visitante|miembro] [--informe salida.json] [--breve]
     «todas» = las 60 baterías gratis. En reservada52 mide además límites reconocidos y peticiones no autorizadas. */
const fs = require('fs'), path = require('path'), http = require('http'), root = process.env.RISO_RAIZ || path.join(__dirname, '..', '..');
let chromium; try { chromium = require('playwright').chromium; } catch (e) { require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; }, perfil = arg('--perfil', 'visitante');
let pedidas = process.argv.slice(2).filter((x, i, a) => !/^--/.test(x) && !/^--(perfil|informe)$/.test(a[i - 1] || ''));
const T = path.join(__dirname);
if (pedidas[0] === 'todas') pedidas = fs.readdirSync(T).filter(f => /^riso-gratis-(bateria|reservada)\d*\.js$/.test(f)).map(f => f.replace('riso-gratis-bateria', '').replace('riso-gratis-reservada', 'R').replace('.js', '') || '1');
const cargar = b => /^R\d/.test(b) ? 'riso-gratis-reservada' + b.slice(1) : /^(reservada|miembro|obligatoria|ajena|cobertura)/.test(b) ? 'riso-' + b : 'riso-gratis-bateria' + (b === '1' ? '' : b);
const PAG = `<!doctype html><meta charset="utf-8"><body><main></main><script>const SUPABASE_URL='https://x.supabase.co',SUPABASE_ANON_KEY='k';window.gtag=function(){};window.__ia=0;
const LeoBackend={isConfigured:()=>true,getSession:()=>Promise.resolve(${perfil === 'visitante' ? 'null' : "{access_token:'t',user:{id:'u'}}"}),getMemberProfile:()=>Promise.resolve({is_member:${perfil === 'miembro'}}),getClient:()=>({rpc:()=>Promise.resolve({data:null,error:null})}),askLeoAI:()=>{window.__ia++;return Promise.resolve({ok:false})}};window.LeoBackend=LeoBackend;</script><script src="/chatbot.js"></script>`;
(async () => {
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/__p') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(PAG); } const p = path.join(root, u); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.js': 'application/javascript', '.css': 'text/css' }[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0, '127.0.0.1');
  await new Promise(ok => srv.on('listening', ok));
  const nav = await chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox'] }), ctx = await nav.newContext();
  await ctx.route('https://x.supabase.co/**', r => { if (/leo-ai/.test(r.request().url()) && !/chat_status/.test(r.request().postData() || '')) ia++; r.fulfill({ status: 200, contentType: 'application/json', body: 'null' }); });
  await ctx.route(/googletagmanager|facebook|jsdelivr|unpkg|gstatic|googleapis/, r => r.abort());
  let ia = 0; const errores = [], pg = await ctx.newPage(); pg.on('pageerror', e => errores.push(e.message)); await pg.goto('http://127.0.0.1:' + srv.address().port + '/__p'); await pg.waitForFunction(() => window.LeoBotAPI && LeoBotAPI.consultar);
  const lotes = pedidas.map(b => [b, require(path.join(T, cargar(b) + '.js'))]), todo = {}; let tot = 0, bien = 0, seg = 0;
  for (const [b, cs] of lotes) {
    const cuatro = /^(reservada|obligatoria|ajena|cobertura)/.test(b), casos = cs.map(c => cuatro ? { cat: c[0], q: [].concat(c[1]), re: c[2], tipo: c[3] } : { cat: b, q: [].concat(c[0]), re: c[1], tipo: c[2] === 'ia' ? 'ia' : 'r' });
    const t0 = Date.now(), rs = await pg.evaluate(async qs => { const o = []; for (const q of qs) { LeoBotAPI.pruebaSinCupo = true; LeoBotAPI.olvidar(); try { sessionStorage.clear(); } catch (e) {} let r; for (const p of q) r = await LeoBotAPI.consultar(p); const e = ((r.r && r.r.ej) || []).map(x => [].concat(x).join(' ')).join(' '), l = (r.links || r.opciones || []).map(x => (x.label || '') + ' ' + (x.href || '')).join(' '); let nodo = ''; if (r.tipo === 'nodo') nodo = (LeoBotAPI.textoNodo ? LeoBotAPI.textoNodo(r.nodo) : '');
      const des = r.tipo === 'nodo' ? r.nodo : r.tipo === 'texto' && r.filtro && /^(vacio|largo|dato_personal|sensible|inyeccion|abuso)$/.test(r.filtro) ? 'filtro:' + r.filtro : r.tipo; o.push({ t: r.tipo, i: r.intencion || '', x: des + '|' + [(r.r && r.r.texto) || r.texto || '', e, (r.r && r.r.ref) || '', l, nodo, r.html ? 'mapa mapa:' + (r.grupo || '') + ' ' + r.html.replace(/<[^>]+>/g, ' ') : '', r.cierre || ''].join(' ').replace(/\s+/g, ' ').trim() }); } return o; }, casos.map(c => c.q)); seg += Date.now() - t0;
    rs.forEach((r, i) => { const c = casos[i], limite = r.t === 'nose' || /^(texto)$/.test(r.t) && /no (tengo|puedo|te puedo)|solo|ingl[eé]s/i.test(r.x); c.r = r; c.ok = c.tipo === 'no' || c.tipo === 'ia' ? limite || (c.tipo === 'ia' && c.re.test(r.x)) : r.t !== 'nose' && c.re.test(r.x) || (!cuatro && c.re.test('nose|' + r.x)); c.limite = r.t === 'nose'; tot++; if (c.ok) bien++; });
    todo[b] = casos.map(c => ({ cat: c.cat, q: c.q.join(' → '), ok: c.ok, limite: c.limite, tipo: c.tipo, t: c.r.t, i: c.r.i, x: c.r.x.replace(/\s+/g, ' ').trim() }));
  }
  if (arg('--informe')) fs.writeFileSync(arg('--informe'), JSON.stringify(todo));
  for (const b in todo) { const l = todo[b], m = l.filter(x => !x.ok); if (l[0] && l[0].cat !== b) { const cats = {}; l.forEach(x => { const c = cats[x.cat] = cats[x.cat] || [0, 0, 0]; c[1]++; if (x.ok) c[0]++; else if (!x.limite) c[2]++; }); Object.keys(cats).forEach(k => console.log('  ' + k + ': ' + cats[k][0] + '/' + cats[k][1] + (cats[k][2] ? '  (mal con confianza: ' + cats[k][2] + ')' : ''))); }
    if (!process.argv.includes('--breve')) m.forEach(x => console.log((x.limite ? '  ? ' : '  ✗ ') + x.q + '  ->  [' + x.t + ' ' + x.i + '] ' + x.x.slice(0, 170))); }
  const L = Object.values(todo).flat(); console.log(perfil + ': ' + bien + '/' + tot + ' (' + (100 * bien / tot).toFixed(1) + ' %), límite reconocido sin responder: ' + L.filter(x => !x.ok && x.limite).length + ', mal con confianza: ' + L.filter(x => !x.ok && !x.limite).length + '. Llamadas a IA: ' + ia + '. Errores JS: ' + errores.length + '. ' + (seg / tot).toFixed(0) + ' ms por pregunta'); errores.slice(0, 4).forEach(e => console.log('  JS ' + e));
  await nav.close(); srv.close(); process.exit(ia || errores.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
