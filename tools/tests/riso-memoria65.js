#!/usr/bin/env node
/* Riso AI: 42 conversaciones de 2 a 4 turnos (23 dic 2026). Mide si el último turno conserva el hilo, si usa el objetivo y el nivel
   que la persona dijo, y si contesta con los datos reales de my_learning_profile sin inventar. Sin IA.
   Cada caso: [grupo, [turnos], esperado, perfil, prohibido]. Perfil: v (visitante), m (miembro con datos), n (miembro sin práctica), a (miembro con errores solo en las lecciones).
   Uso: node tools/tests/riso-memoria65.js [--ver]   Termina con error si alguna conversación falla o si se llama a la IA. */
const PERFIL = {
  goal: 'trabajo', last_practice_at: '2026-12-22T15:00:00Z', answers_30d: 60, mastered_7d: [],
  difficulties: [{ tema: 'pasado-regulares', label: 'Pasado simple', fails: 9, answers: 15 }, { tema: 'in-on-at', label: 'In, on, at', fails: 5, answers: 12 }],
  strengths: [{ tema: 'a-an', label: 'A y an', answers: 14, fails: 0 }], recent: [{ tema: 'pasado-regulares', label: 'Pasado simple', answers: 15, fails: 9 }],
  courses: [{ course: 'to-be', lessons_done: 3, last_day: '2026-12-21' }], badge_courses: [], academia_dificultades: []
};
const VACIO = { difficulties: [], strengths: [], recent: [], courses: [], mastered_7d: [], badge_courses: [], academia_dificultades: [], answers_30d: 0, last_practice_at: null };
const ACADEMIA = Object.assign({}, VACIO, { last_practice_at: '2026-12-20T10:00:00Z', academia_dificultades: [{ tema: 'pasado-regulares', label: 'Pasado simple', course: 'pasado-simple', errores: 12 }] });
const CASOS = [
  // Seguir con la misma frase
  ['frase', ['como se dice ella trabaja en un banco', 'y en pasado'], /worked/i],
  ['frase', ['como se dice ella trabaja en un banco', 'y en pasado', 'y en pregunta'], /Did she work/i],
  ['frase', ['como se dice ella trabaja en un banco', 'con they'], /They work/i],
  ['frase', ['corrige: I go to school yesterday', 'por qué'], /pasado|went|yesterday/i],
  ['frase', ['pon en pasado: I work here', 'con she'], /She worked/i],
  ['frase', ['pon en pasado: I work here', 'con she', 'y en negativo'], /She didn't work/i],
  ['frase', ['pon en negativo: she likes coffee', 'y en pregunta', 'por qué'], /does/i],
  ['frase', ['corrige: She have a car', 'y en pregunta'], /Does she have/i],
  ['frase', ['pon en pasado: I work here', 'gracias', 'y con she'], /She worked/i],
  // Seguir con el mismo tema
  ['tema', ['cuando se usa do y does', 'otro ejemplo'], /\b(do|does)\b/i],
  ['tema', ['cuando se usa do y does', 'otro ejemplo', 'con she'], /\bshe\b/i],
  ['tema', ['cuando se usa do y does', 'no entendí'], /\b(do|does)\b/i],
  ['tema', ['presente perfecto', 'más fácil'], /have|has/i],
  ['tema', ['diferencia entre much y many', 'otro ejemplo'], /much|many/i],
  ['tema', ['diferencia entre make y do', 'no entendí'], /make/i],
  ['tema', ['cuando uso in on at', 'otro ejemplo', 'y otro'], /\b(in|on|at)\b/i],
  ['tema', ['diferencia entre say y tell', 'y la otra'], /tell/i],
  ['tema', ['diferencia entre much y many', 'y la otra'], /many/i],
  // Cambiar de tema y volver
  ['volver', ['cuando se usa do y does', 'que significa apple', 'volvamos a lo de antes'], /\b(do|does)\b/i],
  ['volver', ['cuando se usa do y does', 'cuando uso a y an', 'volvamos a do y does'], /\b(does)\b/i],
  ['volver', ['cuando se usa do y does', 'cuanto cuesta la membresia', 'volvamos al tema anterior'], /\b(does)\b/i],
  ['volver', ['presente perfecto', 'cuando uso a y an', 'regresemos al tema anterior', 'otro ejemplo'], /have|has|'ve/i],
  // Respuestas cortas a lo que Riso preguntó
  ['corta', ['dame un ejemplo con mi trabajo', 'ventas'], /ventas/i],
  ['corta', ['dame un ejemplo con mi trabajo', 'en un call center', 'y en pasado'], /answered|helped|contest|ayud/i],
  ['corta', ['cuando se usa do y does', 'no entendí', 'no entendí', 'cómo se escribe'], /do|does/i],
  // Objetivo y nivel
  ['meta', ['es para un call center', 'dame un ejemplo'], /calls|customers/i],
  ['meta', ['es para un call center', 'que me recomiendas'], /call center/i],
  ['meta', ['soy principiante', 'que curso me recomiendas'], /to be|to-be/i],
  ['meta', ['soy principiante', 'qué hago hoy'], /to be|to-be/i],
  ['meta', ['trabajo en un hotel', 'cuando se usa do y does', 'dame ejemplos con mi trabajo'], /guests|rooms/i],
  ['meta', ['quiero ingles para viajar', 'soy principiante', 'por donde empiezo'], /viaj/i],
  // Datos reales
  ['perfil', ['en qué debo mejorar', 'por qué'], /9 de|15/, 'm'],
  ['perfil', ['qué hago hoy', 'y después'], /to be|in, on|pasado/i, 'm', /visitante|cuenta gratis/i],
  ['perfil', ['cómo voy', 'en qué debo mejorar'], /pasado/i, 'm'],
  ['perfil', ['cómo voy', 'qué curso sigue'], /3 de/, 'm'],
  ['perfil', ['hola', 'en qué voy bien'], /A y an|a, an|a \/ an/i, 'm'],
  ['perfil', ['es para un call center', 'qué hago hoy'], /to be[\s\S]*call center/i, 'm'],
  ['perfil', ['en qué debo mejorar', 'qué curso sigue'], /todavía|aún|no (?:veo|tengo|tienes)/i, 'n', /\d+ de \d+/],
  ['perfil', ['cómo voy', 'en qué debo mejorar'], /todavía|aún|no (?:veo|tengo|hay)|empez/i, 'n', /\d+ de \d+|fallaste/i],
  ['perfil', ['en qué debo mejorar', 'por qué'], /pasado/i, 'a', /9 de/],
  ['perfil', ['en qué debo mejorar', 'y la otra'], /in, on|5 de tus 12/i, 'm'],
  ['perfil', ['hola', 'qué hago hoy'], /cuenta|empez|pr[aá]ctica/i, 'v', /tus últim|fallaste/i]
];
module.exports = CASOS;
if (require.main === module) (async () => {
  let chromium; try { chromium = require('playwright').chromium; } catch (e) { require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
  const fs = require('fs'), path = require('path'), http = require('http'), root = path.join(__dirname, '..', '..'), ver = process.argv.includes('--ver');
  const pag = p => `<!doctype html><meta charset="utf-8"><body><main></main><script>const SUPABASE_URL='https://x.supabase.co',SUPABASE_ANON_KEY='k';window.gtag=function(){};window.__rpc={};
const PF=${JSON.stringify(p === 'm' ? PERFIL : p === 'n' ? VACIO : p === 'a' ? ACADEMIA : null)};const LeoBackend={isConfigured:()=>true,getSession:()=>Promise.resolve(${p === 'v' ? 'null' : "{access_token:'t',user:{id:'u'}}"}),getMemberProfile:()=>Promise.resolve({is_member:${p !== 'v'}}),getClient:()=>({rpc:n=>{window.__rpc[n]=(window.__rpc[n]||0)+1;return Promise.resolve({data:n==='my_learning_profile'?PF:null,error:null})}}),askLeoAI:()=>{window.__ia=(window.__ia||0)+1;return Promise.resolve({ok:false})}};window.LeoBackend=LeoBackend;</script><script src="/chatbot.js"></script>`;
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (/^\/__[vmna]$/.test(u)) { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(pag(u[3])); } const f = path.join(root, u); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.js': 'application/javascript', '.css': 'text/css' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, '127.0.0.1');
  await new Promise(ok => srv.on('listening', ok));
  const nav = await chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox'] });
  let ia = 0, bien = 0, panel = 0, panelT = 0; const errores = [], grupos = {};
  for (const p of ['v', 'm', 'n', 'a']) {
    const ctx = await nav.newContext(); await ctx.route('https://x.supabase.co/**', r => { if (/leo-ai/.test(r.request().url()) && !/chat_status/.test(r.request().postData() || '')) ia++; r.fulfill({ status: 200, contentType: 'application/json', body: 'null' }); }); await ctx.route(/googletagmanager|facebook|jsdelivr|unpkg|gstatic|googleapis/, r => r.abort());
    const pg = await ctx.newPage(); pg.on('pageerror', e => errores.push(e.message)); await pg.goto('http://127.0.0.1:' + srv.address().port + '/__' + p); await pg.waitForFunction(() => window.LeoBotAPI && LeoBotAPI.consultar); await pg.waitForTimeout(400);
    const cs = CASOS.filter(c => (c[3] || 'v') === p);
    const rs = await pg.evaluate(async qs => { const o = []; for (const q of qs) { LeoBotAPI.olvidar(); try { sessionStorage.clear(); } catch (e) {} const t = []; for (const x of q) { const r = await LeoBotAPI.consultar(x); const nodo = r.tipo === 'nodo' && LeoBotAPI.textoNodo ? LeoBotAPI.textoNodo(r.nodo) : ''; t.push(r.tipo + ':' + (r.intencion || r.nodo || '') + '| ' + [(r.r && r.r.texto) || r.texto || '', ((r.r && r.r.ej) || []).map(e => [].concat(e).join(' = ')).join(' / '), nodo, r.html ? r.html.replace(/<[^>]+>/g, ' ') : '', (r.links || r.opciones || []).map(l => '[' + (l.label || '') + ' ' + (l.href || l.to || '') + ']').join(' ')].join(' ').replace(/\s+/g, ' ').trim()); } o.push(t); } return o; }, cs.map(c => c[1]));
    if (p !== 'v') { const aIA = await pg.evaluate(async qs => { const o = []; for (const q of qs) { LeoBotAPI.olvidar(); sessionStorage.clear(); let r; for (const x of q) r = await LeoBotAPI.resolver(x); if (!r || r.ia) o.push(q.join(' > ')); } return o; }, cs.map(c => c[1])); panel += cs.length - aIA.length; panelT += cs.length; aIA.forEach(x => console.log('panel de miembros, sin respuesta local: ' + x)); }
    ia += await pg.evaluate(() => window.__ia || 0);
    rs.forEach((t, i) => { const c = cs[i], u = t[t.length - 1], x = u.replace(/^[^|]*\|/, ''), ok = !/^nose/.test(u) && !/undefined|No tengo (?:más|otro) ejemplo/.test(t.join(' ')) && c[2].test(x) && !(c[4] && c[4].test(x)), g = grupos[c[0]] = grupos[c[0]] || [0, 0]; g[1]++; if (ok) { g[0]++; bien++; } if (!ok || ver) console.log((ok ? 'ok   ' : 'FALLA') + ' [' + c[0] + ' ' + p + '] ' + c[1].map((q, k) => '\n      > ' + q + '\n        ' + t[k].slice(0, 330)).join('')); });
    await ctx.close();
  }
  await nav.close(); srv.close();
  console.log(Object.keys(grupos).map(g => g + ' ' + grupos[g].join('/')).join(' · ') + '\nTotal: ' + bien + '/' + CASOS.length + ' · panel de miembros sin IA: ' + panel + '/' + panelT + ' · Llamadas a IA: ' + ia + ' · errores de página: ' + errores.length); errores.slice(0, 5).forEach(e => console.log('  ' + e));
  process.exit(bien === CASOS.length && panel === panelT && !ia && !errores.length ? 0 : 1);
})();
