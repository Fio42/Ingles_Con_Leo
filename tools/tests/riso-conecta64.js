#!/usr/bin/env node
/* Batería 64 (23 dic 2026): cada respuesta lleva al recurso EXACTO de la plataforma. Sin IA.
   Formato: [categoría, pregunta, enlace esperado (expresión sobre los href/ref de la respuesta), enlace esperado para un miembro si cambia].
   También comprueba que todo enlace que Riso puede dar exista en el repositorio, abierto desde la raíz y desde /glosario/x/.
   Uso: NODE_PATH=... node tools/tests/riso-conecta64.js [--perfil visitante|miembro] [--detalle] [--enlaces (solo la comprobación, sin Chrome)] */
const CASOS = [
  // Qué estudio después / por dónde sigo
  ['ruta', 'que estudio despues de to be', /academia|articulo-(articulos|pronombres|adjetivos-posesivos)/, /curso\/articulos/], ['ruta', 'termine presente simple que sigue', /academia|articulo-do-vs-does/, /curso\/do-does/], ['ruta', 'que curso hago despues de pasado simple', /academia/, /curso\/much-many/], ['ruta', 'ya acabe el curso de can, que sigue', /academia/, /curso\/presente-simple/], ['ruta', 'no se nada de ingles por donde empiezo', /desde-cero|academia|test-/],
  // Cursos
  ['curso', 'tienen curso de condicionales', /academia|condicionales/, /curso\/condicionales/], ['curso', 'quiero el curso de used to', /academia|used-to/, /curso\/used-to/], ['curso', 'donde esta el curso de presente perfecto', /academia/, /curso\/presente-perfecto/], ['curso', 'curso de comparativos', /academia|comparativos/, /curso\/comparativos/], ['curso', 'que cursos tienen', /academia/],
  // Práctica por habilidad y por tema
  ['practica', 'donde practico listening', /skill=listening|listening/], ['practica', 'quiero practicar writing', /skill=writing|writing\.html/], ['practica', 'donde practico speaking', /skill=speaking|speaking\.html/], ['practica', 'donde puedo leer textos en ingles', /practica|lectura/], ['practica', 'ejercicios de condicionales', /tema=condicionales/], ['practica', 'ejercicios de voz pasiva', /tema=voz-pasiva/], ['practica', 'quiero practicar since y for', /tema=since-for/], ['practica', 'ejercicios de verbo to be', /tema=to-be|ejercicios-verbo-to-be/], ['practica', 'practicar vocabulario de viajes', /tema=vocab-viajes/], ['practica', 'ejercicios de used to', /tema=used-to/], ['practica', 'ejercicios de preposiciones in on at', /tema=in-on-at/], ['practica', 'ejercicios para principiantes', /ejercicios-ingles-a1|practica/], ['practica', 'ejercicios de reported speech', /tema=estilo-indirecto/], ['practica', 'ejercicios de verbos irregulares', /tema=verbos-irregulares/],
  // Metas
  ['meta', 'tengo entrevista manana', /entrevista|tell-me-about/], ['meta', 'tengo una entrevista en un call center', /call-center/], ['meta', 'entrevista de programador en ingles', /entrevista-programador/], ['meta', 'entrevista de ventas en ingles', /entrevista-ventas/], ['meta', 'quiero viajar', /aeropuerto|articulos\.html|migracion|restaurante/], ['meta', 'trabajo en un hotel', /recepcionistas-hotel/], ['meta', 'soy mesero', /meseros/], ['meta', 'trabajo en una cocina', /ingles-para-cocina/], ['meta', 'quiero trabajar en un crucero', /cruceros/], ['meta', 'soy cajera en una tienda', /cajeros/], ['meta', 'que me preguntan en migracion', /migracion/], ['meta', 'como escribo un correo formal', /correo-formal/], ['meta', 'tengo una reunion en ingles', /reuniones/], ['meta', 'atiendo llamadas en ingles en mi trabajo', /llamadas|atencion-cliente/], ['meta', 'tuve un problema en el hotel, no sirve el aire', /problemas-hotel/],
  // Nivel y exámenes
  ['nivel', 'como se mi nivel', /test-de-nivel|test-rapido/], ['nivel', 'hay un test rapido', /test-rapido/], ['nivel', 'que significa b1', /niveles|b1/], ['examen', 'como es el toefl', /examen-toefl|toefl\.html/], ['examen', 'quiero preparar el ielts', /examen-ielts|ielts\.html/], ['examen', 'practica para el toeic', /examen-toeic|toeic\.html/], ['examen', 'examen de ingles b1 de practica', /examen-ingles-b1|cambridge/], ['examen', 'prueba de ingles para call center', /simulacro-prueba|examen-ingles-call-center/], ['examen', 'que es la prueba versant', /versant/], ['examen', 'examen de ingles para trabajo', /examen-ingles-para-trabajo/],
  // Mis cosas
  ['cuenta', 'donde veo mis errores', /practica\.html|miembros\.html/, /errores\.html/], ['cuenta', 'como descargo mi constancia', /academia|constancia|miembros/], ['cuenta', 'donde estan mis palabras guardadas', /skill=vocabulary/, /palabras\.html/], ['cuenta', 'donde veo mi progreso', /progreso\.html|miembros\.html/, /progreso\.html/], ['cuenta', 'como instalo la app', /app\.html/],
  // Juego, sonidos, libro, recursos
  ['recurso', 'hay un juego para aprender', /juego\.html/], ['recurso', 'quiero jugar', /juego\.html/], ['recurso', 'donde practico los sonidos del ingles', /pronunciacion/], ['recurso', 'tabla de sonidos fonetica', /pronunciacion/], ['recurso', 'donde compro el libro', /libro-100/], ['recurso', 'tienen materiales para imprimir', /materiales\.html/], ['recurso', 'donde esta el glosario', /glosario-ingles/],
  // Glosario y artículos
  ['glosario', 'diferencia entre borrow y lend', /borrow-vs-lend|lend-vs-borrow/], ['glosario', 'diferencia entre job y work', /job-vs-work|work-vs-job/], ['glosario', 'diferencia entre lose y miss', /lose-vs-miss|miss-vs-lose/], ['glosario', 'diferencia entre wake up y get up', /wake-up|get-up/], ['glosario', 'diferencia entre hope y wish', /hope-vs-wish/], ['glosario', 'diferencia entre luggage y baggage', /luggage-vs-baggage/], ['glosario', 'diferencia entre sensible y sensitive', /sensible-vs-sensitive/], ['glosario', 'diferencia entre rob y steal', /rob-vs-steal|steal-vs-rob/], ['glosario', 'diferencia entre some time y sometimes', /sometime-vs/], ['glosario', 'diferencia entre class y lesson', /class-vs-lesson/],
  ['articulo', 'como se pronuncia la letra e en ingles', /abecedario/], ['articulo', 'como se dice la hora en ingles', /hora-en-ingles/], ['articulo', 'que son los falsos amigos', /falsos-amigos/], ['articulo', 'letras mudas en ingles', /letras-mudas/], ['articulo', 'como se pronuncian las palabras con ough', /ough/], ['articulo', 'cuanto tiempo toma aprender ingles', /cuanto-tiempo/]
];
module.exports = CASOS;
const fs = require('fs'), path = require('path'), http = require('http'), root = process.env.RISO_RAIZ || path.join(__dirname, '..', '..');

// ---------- todo enlace que Riso puede dar existe ----------
function existe(href) {
  if (/^(https?:|mailto:|tel:|#)/.test(href)) return true;
  const u = new URL(href, 'https://x.test/'), p = decodeURIComponent(u.pathname).replace(/^\//, '');
  const f = path.join(root, p === '' ? 'index.html' : p.endsWith('/') ? p + 'index.html' : p);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return false;
  const c = /^#\/curso\/([\w-]+)/.exec(u.hash);
  if (c) return cursos().has(c[1]);
  if (u.hash && u.hash.length > 1 && !u.hash.startsWith('#/') && !/^(academia|miembros|progreso|plan-estudio)\.html$/.test(p)) { const h = fs.readFileSync(f, 'utf8'), id = decodeURIComponent(u.hash.slice(1)); if (!new RegExp('id=["\']' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '["\']').test(h)) return false; }
  const t = u.searchParams.get('tema'); if (p === 'practica.html' && t && !temas().has(t)) return false;
  return true;
}
let CU, TE;
function cursos() { if (!CU) { global.window = global; require(path.join(root, 'riso/riso-mapa.js')); CU = new Set(global.RISO_MAPA.cursos.map(c => c[0])); } return CU; }
function temas() { if (!TE) TE = new Set([...fs.readFileSync(path.join(root, 'temas.js'), 'utf8').matchAll(/\bid:\s*['"`]([\w-]+)/g)].map(m => m[1])); return TE; }
function enlaces() {
  const vistos = new Map(), poner = (h, de) => { if (h && !vistos.has(h)) vistos.set(h, de); };
  const archivos = ['chatbot.js', ...fs.readdirSync(path.join(root, 'riso')).filter(f => /\.js$/.test(f)).map(f => 'riso/' + f), ...fs.readdirSync(path.join(root, 'riso/tutor')).filter(f => /\.js$/.test(f)).map(f => 'riso/tutor/' + f)];
  archivos.forEach(a => { for (const m of fs.readFileSync(path.join(root, a), 'utf8').matchAll(/(['"`])((?:\/)?(?:[a-z0-9-]+\.html|glosario\/[a-z0-9-]+\/|glosario-ingles\/)(?:[?#][^'"`\s\\<>+]*)?)\1/gi)) poner(m[2].replace(/([?&][\w]+=)$/, ''), a); });
  return vistos;
}
function comprobarEnlaces() { const e = enlaces(), malos = []; e.forEach((de, h) => { if (!existe(h)) malos.push(h + '  (' + de + ')'); }); return { total: e.size, malos }; }
module.exports.existe = existe; module.exports.comprobarEnlaces = comprobarEnlaces;

if (require.main === module) (async () => {
  const E = comprobarEnlaces(); console.log('Enlaces escritos en Riso: ' + E.total + ', rotos: ' + E.malos.length); E.malos.forEach(x => console.log('  ROTO ' + x));
  if (process.argv.includes('--enlaces')) process.exit(E.malos.length ? 1 : 0);
  let chromium; try { chromium = require('playwright').chromium; } catch (e) { console.log('sin playwright'); process.exit(0); }
  const i = process.argv.indexOf('--perfil'), perfiles = i > 0 ? [process.argv[i + 1]] : ['visitante', 'miembro'];
  const PAG = perfil => `<!doctype html><meta charset="utf-8"><body><main></main><script>const SUPABASE_URL='https://x.supabase.co',SUPABASE_ANON_KEY='k';window.gtag=function(){};
const LeoBackend={isConfigured:()=>true,getSession:()=>Promise.resolve(${perfil === 'visitante' ? 'null' : "{access_token:'t',user:{id:'u'}}"}),getMemberProfile:()=>Promise.resolve({is_member:${perfil === 'miembro'}}),getClient:()=>({rpc:()=>Promise.resolve({data:null,error:null})}),askLeoAI:()=>Promise.resolve({ok:false})};window.LeoBackend=LeoBackend;</script><script src="/chatbot.js"></script>`;
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], m = /__p_(\w+)$/.exec(u); if (m) { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(PAG(m[1])); } const p = path.join(root, u); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.js': 'application/javascript', '.css': 'text/css' }[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0, '127.0.0.1');
  await new Promise(ok => srv.on('listening', ok));
  const nav = await chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox'] });
  let fallo = E.malos.length > 0;
  for (const perfil of perfiles) {
    const ctx = await nav.newContext(); let ia = 0;
    await ctx.route('https://x.supabase.co/**', r => { if (/leo-ai/.test(r.request().url()) && !/chat_status/.test(r.request().postData() || '')) ia++; r.fulfill({ status: 200, contentType: 'application/json', body: 'null' }); });
    await ctx.route(/googletagmanager|facebook|jsdelivr|unpkg|gstatic|googleapis/, r => r.abort());
    const pg = await ctx.newPage(); await pg.goto('http://127.0.0.1:' + srv.address().port + '/glosario/then-vs-than/__p_' + perfil); await pg.waitForFunction(() => window.LeoBotAPI && LeoBotAPI.consultar);
    const rs = await pg.evaluate(async qs => { const o = []; for (const q of qs) { LeoBotAPI.olvidar(); try { sessionStorage.clear(); } catch (e) {} const r = await LeoBotAPI.consultar(q); const h = [];
      const ver = (x, p) => { if (!x || p > 6) return; if (typeof x === 'string') return; if (Array.isArray(x)) return x.forEach(y => ver(y, p + 1)); if (typeof x === 'object') for (const k in x) { if ((k === 'href' || k === 'ref') && typeof x[k] === 'string') h.push(x[k]); else if (k !== 'temaObj') ver(x[k], p + 1); } };
      ver(r, 0); if (r.html) for (const m of r.html.matchAll(/href="([^"]+)"/g)) h.push(m[1]);
      if (r.tipo === 'nodo') { const nd = LeoBotAPI.nodo(r.nodo); if (nd) ver(nd.opciones, 0); }
      o.push({ t: r.tipo, n: r.nodo || '', i: r.intencion || '', h: [...new Set(h)], x: String((r.r && r.r.texto) || r.texto || '') }); } return o; }, CASOS.map(c => c[1]));
    let bien = 0, mal = 0, sin = 0; const rotos = new Set();
    rs.forEach((r, k) => { const c = CASOS[k], re = perfil === 'miembro' && c[3] || c[2], ok = r.h.some(x => re.test(x)); if (ok) bien++; else if (r.t === 'nose' || !r.h.length) sin++; else mal++; r.h.forEach(x => { if (!existe(x)) rotos.add(x); });
      if (!ok || process.argv.includes('--detalle')) console.log((ok ? '  ok ' : '  ✗  ') + c[1] + '  ->  [' + r.t + ' ' + r.n + ' ' + r.i + '] ' + r.h.slice(0, 4).join(' ') + ' | ' + r.x.replace(/\s+/g, ' ').slice(0, 90)); });
    console.log(perfil + ': ' + bien + '/' + CASOS.length + ' con el enlace exacto; otro enlace: ' + mal + '; sin enlace: ' + sin + '; enlaces rotos en respuestas: ' + rotos.size + (rotos.size ? ' ' + [...rotos].join(', ') : '') + '. Llamadas a IA: ' + ia);
    if (ia || rotos.size) fallo = true;
    await ctx.close();
  }
  await nav.close(); srv.close(); process.exit(fallo ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
