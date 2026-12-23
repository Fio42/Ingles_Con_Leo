#!/usr/bin/env node
/* Comprueba los frenos de tools/publicar.js en un repositorio de mentira (clon local con su propio «GitHub»): nunca toca el real. */
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), raiz = path.join(__dirname, '..', '..');
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'pub-')), sh = (d, c, ...a) => { const r = cp.spawnSync(c, a, { cwd: d, encoding: 'utf8', maxBuffer: 1 << 28, env: Object.assign({}, process.env, { PUBLICAR_VUELTAS: '1' }) }); return { cod: r.status, t: (r.stdout || '') + (r.stderr || '') }; };
const G = T + '/github.git', C = T + '/copia'; sh(T, 'git', 'clone', '-q', '--bare', '--shared', raiz, G); sh(G, 'git', 'branch', '-f', 'main', 'HEAD'); sh(T, 'git', 'clone', '-q', '--shared', '-b', 'main', G, C);
fs.copyFileSync(raiz + '/tools/publicar.js', C + '/tools/publicar.js'); fs.mkdirSync(C + '/tools/mapa', { recursive: true }); ['mapa.js', 'MAPA_CODIGO.md'].forEach(f => { if (fs.existsSync(raiz + '/tools/mapa/' + f)) fs.copyFileSync(raiz + '/tools/mapa/' + f, C + '/tools/mapa/' + f); });
sh(C, 'git', 'add', 'tools'); sh(C, 'git', '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'base', '--allow-empty'); sh(C, 'git', 'push', '-q', 'origin', 'main');
const P = (...a) => sh(C, process.execPath, 'tools/publicar.js', ...a), limpia = () => { sh(C, 'git', 'checkout', '-q', '.'); sh(C, 'git', 'clean', '-fdq'); }, punta = () => sh(G, 'git', 'rev-parse', 'main').t.trim(), mas = (f, t) => fs.appendFileSync(path.join(C, f), t), cambia = (f, a, b) => { const x = fs.readFileSync(path.join(C, f), 'utf8'), y = x.replace(a, b); if (x === y) throw new Error('la prueba no encontró qué cambiar en ' + f); fs.writeFileSync(path.join(C, f), y); };
let ok = 0, mal = 0; const ve = (n, c, t) => { if (c) ok++; else { mal++; console.log('FALLA ' + n + '\n' + (t || '').slice(-500)); } }, frena = (n, hacer, re, ...a) => { hacer(); const antes = punta(), r = P(...(a.length ? a : ['publicar', 'prueba'])); ve(n, r.cod !== 0 && re.test(r.t) && punta() === antes, r.t); limpia(); };
frena('error de sintaxis', () => mas('juego.js', '\nfunction ('), /hay errores/);
frena('clave secreta', () => mas('juego.js', '\nvar k="sk_' + 'live_ABCDEFGHIJKLMNOP";'), /parece una clave/);
frena('página de pagos', () => { fs.mkdirSync(C + '/supabase/functions/stripe-webhook', { recursive: true }); mas('supabase/functions/stripe-webhook/index.ts', '\n// x'); }, /es de pagos/, 'publicar', 'prueba', '--nuevos', 'supabase/functions/stripe-webhook/index.ts', '--autorizado', 'servidor,seo,borrar', '--motivo', 'ni con autorización debe pasar');
frena('archivo privado', () => { fs.mkdirSync(C + '/private', { recursive: true }); mas('private/x.md', 'x'); }, /archivo privado/, 'publicar', 'prueba', '--nuevos', 'private/x.md');
frena('título de una página', () => cambia('articulos.html', /<title>/, '<title>Otro '), /título, H1/);
frena('precio', () => cambia('app.js', /$/, '\n// US$5/mes'), /cambia un precio/);
frena('borrar sin permiso', () => fs.unlinkSync(C + '/juego.js'), /borrar: juego\.js/);
frena('mensaje que menciona a Claude', () => mas('juego.js', '\n'), /no debe mencionar/, 'publicar', 'hecho por Claude');
mas('juego.js', '\n// prueba\n'); let a = punta(), r = P(); ve('simular no cambia nada', r.cod === 0 && /Simulación correcta/.test(r.t) && punta() === a && sh(C, 'git', 'status', '--porcelain').t.trim() === 'M juego.js', r.t);
r = P('publicar', 'Prueba de publicación'); const b = punta(), autor = sh(G, 'git', 'log', '-1', '--format=%an|%ae|%B', 'main').t; ve('publica con respaldo, versión nueva y autor correcto', b !== a && /^Leo\|hola@inglesconleo\.com\|Prueba de publicación\s*$/.test(autor) && /juego\.js \w+ → \w+/.test(r.t) && sh(C, 'git', 'tag', '-l', 'respaldo-*').t.trim() && !/juego\.js\?v=20260923"/.test(sh(G, 'git', 'show', 'main:juego.html').t), r.t);
r = P('revertir', b.slice(0, 8)); ve('simular la reversión no cambia nada', r.cod === 0 && punta() === b, r.t);
r = P('revertir', b.slice(0, 8), 'publicar'); ve('revierte y sube versión nueva', punta() !== b && sh(G, 'git', 'show', 'main:juego.js').t === sh(G, 'git', 'show', a + ':juego.js').t, r.t);
sh(C, 'git', 'reset', '-q', '--hard', 'HEAD~1'); mas('juego.js', '\n'); r = P('publicar', 'atrasado'); ve('se detiene si GitHub avanzó', r.cod !== 0 && /tiene cambios que esta copia no tiene/.test(r.t), r.t);
fs.rmSync(T, { recursive: true, force: true }); console.log(ok + ' ok, ' + mal + ' fallos'); process.exit(mal ? 1 : 0);
