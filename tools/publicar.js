#!/usr/bin/env node
/* Publicar el sitio con controles (23 dic 2026). Sin argumentos peligrosos por defecto: SIEMPRE simula salvo que se escriba «publicar».
   node tools/publicar.js                               revisa y simula: no cambia ni publica nada (trabaja en una copia temporal)
   node tools/publicar.js publicar "mensaje"            hace lo mismo sobre la copia real, confirma y publica en main
   node tools/publicar.js revertir <commit>             simula deshacer un commit · añadir «publicar» al final para publicarlo
   node tools/publicar.js estado [commit]               ¿GitHub Pages ya lo desplegó? ¿se ve en el sitio?
   Opciones: --nuevos a.js,b.html   archivos sin seguimiento que sí van (los demás solo se avisan)
             --misma-version   no sube la versión de Riso en todas las páginas (solo índices de datos: el caché se renueva en unos 10 minutos)
             --pruebas academia,riso   áreas extra · --sin-pruebas NO existe a propósito
             --autorizado seo,borrar,servidor,interruptor --motivo "lo pidió Leo el ..."   solo con autorización escrita de Leo para ese cambio
             --acepto-fallos-previos --motivo "..."   si fallan pruebas que ya fallaban antes (en la nube faltan los bancos privados)
   NUNCA se puede saltar: archivos de pagos, private/, claves o contraseñas, precios, node_modules, push forzado.
   Este programa solo publica archivos del sitio en GitHub. No despliega funciones, no aplica migraciones y no toca Stripe.
   No se corre en la carpeta de Leo: solo en la copia de la nube. */
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
let raiz = path.join(__dirname, '..'); const A = process.argv.slice(2), op = n => { const i = A.indexOf('--' + n); return i < 0 ? '' : A[i + 1] || ''; };
const sh = (c, a, o) => { const r = cp.spawnSync(c, a, Object.assign({ cwd: raiz, encoding: 'utf8', maxBuffer: 1 << 28 }, o)); return { ok: r.status === 0, out: (r.stdout || ''), err: (r.stderr || '') }; }, git = (...a) => sh('git', ['-c', 'core.quotepath=off', '-c', 'user.name=Leo', '-c', 'user.email=hola@inglesconleo.com'].concat(a));
if (fs.existsSync('/tmp/pw/node_modules/playwright')) process.env.NODE_PATH = '/tmp/pw/node_modules' + path.delimiter + (process.env.NODE_PATH || '');
const di = t => console.log(t), alto = t => { di('\nALTO: ' + t + '\nNo se publicó nada.'); if (!temporal) git('reset', '-q'); limpiar(); process.exit(1); };
let temporal = null; function limpiar() { if (temporal) { cp.spawnSync('git', ['worktree', 'remove', '--force', temporal], { cwd: path.join(__dirname, '..') }); temporal = null; } }
const espera = s => cp.spawnSync('sleep', [String(s)]), REPO = 'Fio42/Ingles_Con_Leo', SITIO = 'https://inglesconleo.com/';
const PAGOS = /(stripe|paypal|checkout|mp-webhook|libro-download|payment|pagos?[-_]|compras)/i, SERVIDOR = /^(supabase|supabase_functions)\//;
const EXPERIMENTO = /^(glosario\/|articulo-(condicionales|dias-meses|question-tags|this-that|will-(vs|going)|vocabulario-.*mesero|.*meseros))/;

function estadoPages(sha) {
  const r = sh('curl', ['-s', '-m', '25', 'https://api.github.com/repos/' + REPO + '/actions/runs?per_page=10']); try { const x = JSON.parse(r.out).workflow_runs.filter(w => /pages/i.test(w.name) && w.head_sha.startsWith(sha.slice(0, 8)))[0]; return x ? (x.status === 'completed' ? x.conclusion : x.status) : 'sin empezar'; } catch (e) { return 'desconocido'; }
}
function verificar(sha, muestras) {
  let e = ''; for (let i = 0; i < +(process.env.PUBLICAR_VUELTAS || 16); i++) { e = estadoPages(sha); if (/success|failure|cancelled/.test(e)) break; if (!process.env.PUBLICAR_VUELTAS) espera(15); }
  di('Despliegue de GitHub Pages: ' + e); if (e === 'failure') di('Falló el despliegue: el sitio sigue con la versión anterior. Mira la pestaña Actions.');
  let vivos = 0, vistos = 0; muestras.slice(0, 5).forEach(f => { const r = sh('curl', ['-s', '-m', '20', '-w', '\n%{http_code}', SITIO + f + '?verificar=' + sha.slice(0, 8)]), l = r.out.lastIndexOf('\n'), cod = r.out.slice(l + 1); if (cod === '000' || cod === '403') return; vistos++; const loc = git('show', sha + ':' + f).out; if (cod === '200' && r.out.slice(0, l) === loc) vivos++; else di('  distinto en el sitio: ' + f + ' (' + cod + ')'); });
  di(vistos ? 'En el sitio publicado: ' + vivos + ' de ' + vistos + ' archivos iguales a lo publicado.' : 'Sitio publicado: esta nube no puede abrir inglesconleo.com, así que NO se comprobó en vivo (hay que mirarlo con el navegador).');
  return e === 'success' && vivos === vistos;
}
if (A[0] === 'estado') { const s = git('rev-parse', A[1] || 'origin/main').out.trim(); const f = git('show', '--name-only', '--format=', s).out.trim().split('\n').filter(x => /^[^/]+\.(html|js|css)$|^(riso|v2)\//.test(x)); process.exit(verificar(s, f) ? 0 : 1); }

// ---------- 1. Punto de partida ----------
const real = A.includes('publicar'), revierte = A[0] === 'revertir' ? A[1] : '', msg = A[0] === 'publicar' ? A[1] || '' : '';
if (A[0] && !/^(publicar|revertir|--)/.test(A[0])) { di(fs.readFileSync(__filename, 'utf8').split('*/')[0].slice(22)); process.exit(1); }
if (/OneDrive|\/mnt\/inglesconLeo/i.test(raiz)) { di('Esta es la carpeta de Leo: aquí no se corre git. Usa la copia de la nube.'); process.exit(1); }
if (real && !revierte && (!msg || msg.startsWith('--'))) { di('Falta el mensaje: node tools/publicar.js publicar "qué cambia"'); process.exit(1); }
if (/claude|anthropic|co-authored|\bIA generó/i.test(msg)) { di('El mensaje no debe mencionar a Claude.'); process.exit(1); }
if (!git('fetch', '-q', 'origin', 'main').ok) { di('No pude leer GitHub.'); process.exit(1); }
if (+git('rev-list', '--count', 'HEAD..origin/main').out > 0) { di('GitHub tiene cambios que esta copia no tiene. Primero: guarda lo tuyo y «git rebase origin/main».'); process.exit(1); }
const base = git('rev-parse', 'origin/main').out.trim();
if (revierte) { if (git('status', '--porcelain', '-uno').out.trim()) { di('Hay cambios sin publicar: guárdalos antes de revertir.'); process.exit(1); } }
const nuevos = op('nuevos').split(',').filter(Boolean), sinSeguir = git('ls-files', '--others', '--exclude-standard').out.trim().split('\n').filter(Boolean);
if (!real) { // simulación: todo ocurre en una copia temporal que se borra al final
  const parche = git('diff', '--binary', 'HEAD').out, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'publicar-')) + '/copia'; if (!git('worktree', 'add', '-q', '--detach', dir, 'HEAD').ok) alto('no pude crear la copia temporal');
  const orig = raiz; temporal = dir; raiz = dir; if (parche.trim()) { const r = sh('git', ['apply', '--binary', '-'], { input: parche }); if (!r.ok) alto('no pude copiar los cambios: ' + r.err.slice(0, 200)); }
  nuevos.forEach(f => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.copyFileSync(path.join(orig, f), path.join(dir, f)); });
}
di((real ? 'PUBLICAR' : 'SIMULACIÓN (no cambia ni publica nada)') + ' · sobre ' + base.slice(0, 8));
if (revierte) { const r = git('revert', '--no-commit', revierte); if (!r.ok) { git('revert', '--abort'); alto('ese commit no se puede deshacer solo (choca con cambios posteriores): ' + r.err.slice(0, 200)); } git('reset', '-q'); }
nuevos.forEach(f => { if (/^private\/|node_modules|(^|\/)\.env/.test(f)) alto(f + ': archivo privado, nunca se publica'); });
if (nuevos.length) { const r = git('add', '-N', '--', ...nuevos); if (!r.ok) alto('no se pueden incluir los archivos nuevos: ' + r.err.slice(0, 200)); }

// ---------- 2. Qué cambia y qué está prohibido ----------
const cambios = () => git('diff', '--name-status', '--no-renames', base).out.trim().split('\n').filter(Boolean).map(l => { const p = l.split('\t'); return { t: p[0], f: p[1] }; });
let C = cambios(); if (!C.length) { di('No hay cambios.'); limpiar(); process.exit(0); }
const auto = op('autorizado').split(',').filter(Boolean), motivo = op('motivo'), graves = [], permiso = {}; if (auto.length && motivo.length < 12) alto('--autorizado necesita --motivo con la autorización de Leo (qué pidió y cuándo).');
const pide = (k, t) => { (permiso[k] = permiso[k] || []).push(t); };
C.forEach(({ t, f }) => {
  if (/^private\/|(^|\/)node_modules\/|(^|\/)\.env|\.(pem|key)$|CUENTAS_PRUEBA|seed-academia-examen|academia-examen-/i.test(f)) return graves.push(f + ': archivo privado, nunca se publica');
  if (PAGOS.test(f) && !/^tools\/(tests|publicar|disputas)/.test(f)) return graves.push(f + ': es de pagos; lo publica Leo con su propio procedimiento');
  if (t === 'D') pide('borrar', f); if (SERVIDOR.test(f)) pide('servidor', f + ' (solo guarda la copia; no despliega)'); if (/^(robots\.txt|CNAME|_config\.yml|\.github\/)/.test(f)) pide('seo', f); if (/^academia-(lanzamiento|boot)\.js$/.test(f)) pide('interruptor', f);
  const d = git('diff', '-U0', base, '--', f).out.split('\n').filter(l => /^[-+](?![-+])/.test(l)), mas = d.filter(l => l[0] === '+').join('\n'), solo = x => x.replace(/\?v=[\w]+/g, '');
  if (/(sk|rk)_(live|test)_[A-Za-z0-9]{10}|whsec_[A-Za-z0-9]{10}|re_[A-Za-z0-9]{8,}_[A-Za-z0-9]{8,}|service_rol[e]["' ]*[:=]\s*["']ey|-----BEGI[N] [A-Z ]*PRIVATE KEY|xkeysib-[a-z0-9]{10}|sk-an[t]-/.test(mas)) graves.push(f + ': contiene algo que parece una clave');
  if (/^(?!tools\/).*\.(html|js|md|txt)$/.test(f) && t === 'M') { const pr = l => (l.match(/(?:US)?\$\s?\d+(?:[.,]\d+)?(?:\s?(?:USD|\/mes|\/año| al mes| al año))|\b\d+\s?USD\b/gi) || []).join('|'), q = pr(d.filter(l => l[0] === '-').join('\n')), p = pr(mas); if (q !== p && !/riso-sitio-indice|clases\.js|conocimiento\.js/.test(f)) graves.push(f + ': cambia un precio («' + (q || 'ninguno') + '» → «' + (p || 'ninguno') + '»)'); }
  if (/\.html$/.test(f) && t === 'M') { const s = d.map(l => [l[0], solo(l.slice(1))]), neto = s.filter(x => !s.some(y => y[0] !== x[0] && y[1] === x[1])).map(x => x[1]).join('\n');
    if (/<title|<h1|rel="canonical"|name="(?:robots|description)"|noindex|hreflang/i.test(neto)) pide('seo', f + ': cambia título, H1, descripción, canonical o indexación'); else if (neto.trim() && EXPERIMENTO.test(f)) pide('seo', f + ': página en experimento, solo admite ?v='); }
  if (f === 'sitemap.xml' && /^-.*<loc>/m.test(d.join('\n')) && !/^\+.*<loc>/m.test(mas)) pide('seo', 'sitemap.xml pierde direcciones');
});
const falta = Object.keys(permiso).filter(k => !auto.includes(k));
if (graves.length) alto('\n- ' + graves.join('\n- ')); if (falta.length) alto('hace falta autorización de Leo:\n' + falta.map(k => '- ' + k + ': ' + permiso[k].slice(0, 6).join('; ') + (permiso[k].length > 6 ? ' … y ' + (permiso[k].length - 6) + ' más' : '')).join('\n'));
if (auto.length) di('Autorizado: ' + auto.join(', ') + ' · ' + motivo);
const fuera = sinSeguir.filter(f => !nuevos.includes(f)); if (fuera.length) di('Archivos nuevos que NO van (usa --nuevos si deben ir): ' + fuera.slice(0, 8).join(', ') + (fuera.length > 8 ? '…' : ''));

// ---------- 3. Derivados y versiones ----------
const cambia = re => C.some(c => re.test(c.f) && c.t !== 'D'); const leer = f => fs.readFileSync(path.join(raiz, f), 'utf8'), corre = (f, ...a) => sh(process.execPath, [path.join(raiz, f)].concat(a));
if (cambia(/^data\.js$/)) { const r = corre('tools/generar_mini_lecciones.js'); if (!r.ok) alto('generar_mini_lecciones falló'); }
corre('tools/mapa/mapa.js');
const hoy = new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10).replace(/-/g, ''), cargan = git('ls-files', '--', '*.html', '*.js').out.trim().split('\n').filter(f => /\.html$|^[^/]+\.js$|^(riso|v2|glosario)\/[^/]+\.js$/.test(f));
const usada = v => git('grep', '-lF', v).ok || git('log', '--oneline', '-1', '-S' + v, base).out.trim(); let nueva = ''; for (const s of 'abcdefghijklmnopqrstuvwxyz') if (!usada(hoy + s)) { nueva = hoy + s; break; } if (!nueva) alto('sin versiones libres para hoy');
const texto = {}, abrir = f => texto[f] === undefined ? (texto[f] = leer(f)) : texto[f], tocados = new Set(), hechos = new Set(), subidas = [];
const GRUPO = /^(chatbot\.js|riso\/|v2\/)/; let cola = cambios().filter(c => c.t !== 'D' && /\.(js|css)$/.test(c.f) && !/^(tools|supabase)/.test(c.f)).map(c => c.f), vGrupo = (/RISO_V = '(\w+)'/.exec(leer('chatbot.js')) || [])[1];
while (cola.length) { const f = cola.shift(); if (hechos.has(f)) continue; hechos.add(f); const cambia1 = (g, a, b) => { const x = abrir(g).split(a).join(b); if (x !== texto[g]) { texto[g] = x; if (!tocados.has(g)) { tocados.add(g); if (/\.js$/.test(g)) cola.push(g); } } };
  if (GRUPO.test(f) && vGrupo && !hechos.has('#grupo') && !A.includes('--misma-version')) { if (git('show', base + ':chatbot.js').out.includes("RISO_V = '" + vGrupo + "'")) { cargan.forEach(g => { if (abrir(g).includes(vGrupo)) cambia1(g, vGrupo, nueva); }); subidas.push('Riso y panel ' + vGrupo + ' → ' + nueva); } hechos.add('#grupo'); }
  const nom = f.replace(/[.\\]/g, '\\$&'), re = new RegExp('(?<![\\w/-])((?:https://inglesconleo\\.com/|\\.\\./|/)?' + nom + '\\?v=)(\\w+)', 'g'), cu = {}; cargan.forEach(g => { let m; while ((m = re.exec(abrir(g)))) cu[m[2]] = (cu[m[2]] || 0) + 1; }); const act = Object.keys(cu).sort((x, y) => cu[y] - cu[x])[0];
  if (act && act !== nueva && git('grep', '-lF', f + '?v=' + act, base).ok) { cargan.forEach(g => { if (abrir(g).includes(f + '?v=' + act)) cambia1(g, f + '?v=' + act, f + '?v=' + nueva); }); subidas.push(f + ' ' + act + ' → ' + nueva); } }
tocados.forEach(g => fs.writeFileSync(path.join(raiz, g), texto[g])); di(subidas.length ? 'Versiones: ' + subidas.slice(0, 8).join(' · ') + ' (' + tocados.size + ' archivos)' : 'Versiones: ninguna que subir.');

// ---------- 4. Errores y pruebas ----------
C = cambios(); const malos = []; C.filter(c => c.t !== 'D').forEach(({ f }) => { if (/\.(js|mjs)$/.test(f) && !/^supabase/.test(f)) { const r = sh(process.execPath, ['--check', path.join(raiz, f)]); if (!r.ok) malos.push(f + ': ' + (r.err.split('\n').find(l => /Error/.test(l)) || 'no se puede leer')); } else if (/\.json$/.test(f)) { try { JSON.parse(leer(f)); } catch (e) { malos.push(f + ': JSON roto'); } } else if (/\.py$/.test(f) && !sh('python3', ['-m', 'py_compile', path.join(raiz, f)]).ok) malos.push(f + ': Python con error'); else if (/\.html$/.test(f)) { const h = leer(f); if (!/<\/html>\s*$/i.test(h)) malos.push(f + ': falta </html>'); if (/^<<<<<<<|^>>>>>>>/m.test(h)) malos.push(f + ': quedó un conflicto de git'); } });
if (malos.length) alto('hay errores:\n- ' + malos.slice(0, 10).join('\n- '));
const areas = new Set(op('pruebas').split(',').filter(Boolean)), sinV = l => l.slice(1).replace(/\?v=\w+/g, '').replace(/(V = ')\w+'/g, '$1'),
  cod = C.filter(c => { const d = git('diff', '-U0', base, '--', c.f).out.split('\n').filter(l => /^[-+](?![-+])/.test(l)), l = k => d.filter(x => x[0] === k).map(sinV).join('\n'); return !d.length || l('-') !== l('+'); }).map(c => c.f);
cod.forEach(f => { if (/^(chatbot\.js|riso\/)/.test(f)) areas.add('riso'); if (/^academia/.test(f)) areas.add('academia'); if (/^(articulo|sitemap|articulos|llms)/.test(f)) areas.add('articulos'); if (/^(app|data|temas|niveles|siguiente-paso|experiencia|primera-semana|constancia)/.test(f)) areas.add('practica'); if (/^(app|backend)\.js$/.test(f)) areas.add('seguridad'); if (/^miembros|^app\.js$/.test(f)) areas.add('pagos'); });
if (areas.size) { const r = corre('tools/tests/correr.js', ...areas); di('Pruebas (' + [...areas].join(', ') + '): ' + r.out.trim().split('\n').slice(0, 14).join('\n')); 
  if (!r.ok) { // ¿el fallo lo trae este cambio o ya estaba (por ejemplo, faltan aquí los archivos privados)?
    const fallan = t => [...t.matchAll(/FALLA\s+(\S+\.test\.js)/g)].map(m => m[1]), f = [...new Set(fallan(r.out))], d0 = fs.mkdtempSync(path.join(os.tmpdir(), 'base-')) + '/copia'; if (!f.length) alto('las pruebas no terminaron.');
    git('worktree', 'add', '-q', '--detach', d0, base); const b = sh(process.execPath, [d0 + '/tools/tests/correr.js'].concat(f), { cwd: d0 }), antes = fallan(b.out), nuevas = f.filter(x => !antes.includes(x)); git('worktree', 'remove', '--force', d0);
    if (nuevas.length) alto('este cambio rompe pruebas que antes pasaban: ' + nuevas.join(', '));
    di('OJO: ' + f.length + ' pruebas ya fallaban antes de este cambio, así que aquí NO comprueban nada: ' + f.slice(0, 40).join(', ')); if (!A.includes('--acepto-fallos-previos') || motivo.length < 12) alto('para seguir hay que revisar esa lista y añadir --acepto-fallos-previos con --motivo.'); } } else di('Pruebas: el cambio no toca código del sitio.');
if (areas.has('riso')) { const r = corre('tools/tests/riso-rapido.js', 'obligatoria53', '--breve'); const l = r.out.trim().split('\n').pop(); di('Riso: ' + l.slice(0, 200)); if (!/Llamadas a IA: 0/.test(l)) alto('Riso no confirmó 0 llamadas a la IA sin membresía' + (r.err ? ': ' + r.err.slice(0, 160) : '') + '. ¿Falta NODE_PATH con Playwright?'); }
const vis = C.map(c => c.f), soloV = vis.filter(f => !cod.includes(f)); di('Archivos: ' + vis.length + ' (' + soloV.length + ' solo por versión)'); cod.slice(0, 25).forEach(f => di('  ' + C.find(c => c.f === f).t + ' ' + f)); if (cod.length > 25) di('  … y ' + (cod.length - 25) + ' más');
if (!real) { di('\nSimulación correcta. Para publicar: node tools/publicar.js ' + (revierte ? 'revertir ' + revierte + ' publicar' : 'publicar "mensaje"') + (A.filter(x => x.startsWith('--')).length ? ' (con las mismas opciones)' : '')); limpiar(); process.exit(0); }

// ---------- 5. Respaldo, publicación y comprobación ----------
const marca = 'respaldo-' + new Date().toISOString().slice(0, 16).replace(/[-:T]/g, ''); git('tag', marca, base);
git('add', '--', ...vis.filter(f => C.find(c => c.f === f).t !== 'D')); vis.filter(f => C.find(c => c.f === f).t === 'D').forEach(f => git('rm', '-q', '--cached', '--ignore-unmatch', '--', f));
const c1 = git('commit', '-q', '-m', revierte ? 'Se deshace ' + revierte.slice(0, 8) + (msg ? ': ' + msg : '') : msg); if (!c1.ok) alto('no se pudo confirmar: ' + c1.err.slice(0, 200)); const sha = git('rev-parse', 'HEAD').out.trim(), p = git('push', 'origin', 'HEAD:main');
if (!p.ok) { di('\nEl envío a GitHub fue rechazado: ' + p.err.trim().split('\n').slice(-3).join(' ').slice(0, 300) + '\nNo se publicó nada. El trabajo quedó en el commit local ' + sha.slice(0, 8) + '. Si lo bloqueó un control, no buscar otro camino: pedir la autorización a Leo.'); process.exit(1); }
di('\nPublicado: ' + sha.slice(0, 8) + ' · versión anterior: ' + base.slice(0, 8) + ' (' + marca + ')\nPara deshacer: node tools/publicar.js revertir ' + sha.slice(0, 8) + ' publicar'); verificar(sha, cod.filter(f => /^[^/]+\.(html|js|css)$|^(riso|v2)\//.test(f)));
