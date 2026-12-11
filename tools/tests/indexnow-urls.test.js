#!/usr/bin/env node
/* IndexNow: solo URLs públicas con cambios reales (tools/indexnow/urls.js). Repositorio git temporal, sin red. */
'use strict';
const assert = require('assert');
const cp = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const script = path.join(__dirname, '..', 'indexnow', 'urls.js');

let ok = 0, fallos = 0;
function test(nombre, fn) {
  try { fn(); ok++; console.log('  ok  ' + nombre); } catch (e) { fallos++; console.log('FALLA ' + nombre + '\n  ' + e.message); }
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'indexnow-'));
const g = (...a) => cp.execFileSync('git', a, { cwd: dir, encoding: 'utf8' }).trim();
const w = (f, s) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), s); };
const sitemap = (urls) => '<?xml version="1.0"?><urlset>' + urls.map(u => '<url><loc>https://inglesconleo.com/' + u + '</loc></url>').join('') + '</urlset>';
const pag = (cuerpo, extra) => '<!doctype html><html><head>' + (extra || '') + '<script src="data.js?v=1a"></script></head><body>' + cuerpo + '</body></html>';
const urls = (a, b) => { const s = cp.execFileSync('node', [script, a, b], { cwd: dir, encoding: 'utf8' }).trim(); return s ? s.split('\n') : []; };

g('init', '-q'); g('config', 'user.email', 't@t'); g('config', 'user.name', 't');
w('index.html', pag('Portada'));
w('articulo-a.html', pag('Artículo A'));
w('articulo-b.html', pag('Artículo B'));
w('progreso.html', pag('Progreso', '<meta name="robots" content="noindex, nofollow">'));
w('privada.html', pag('Sin sitemap'));
w('glosario/viejo/index.html', '<meta http-equiv="refresh" content="0; url=https://inglesconleo.com/glosario/nuevo/">');
w('borrar.html', pag('Se va a borrar'));
w('oculta.html', pag('Página que luego se hace pública'));
w('sitemap.xml', sitemap(['', 'articulo-a.html', 'articulo-b.html', 'borrar.html', 'glosario/viejo/']));
g('add', '.'); g('commit', '-qm', 'base');
const base = g('rev-parse', 'HEAD');

// Solo números de versión en todas las páginas
for (const f of ['index.html', 'articulo-a.html', 'articulo-b.html', 'progreso.html', 'privada.html', 'borrar.html'])
  w(f, fs.readFileSync(path.join(dir, f), 'utf8').replace('?v=1a', '?v=2b'));
g('commit', '-qam', 'versiones');
const versiones = g('rev-parse', 'HEAD');

test('un cambio que solo sube versiones (?v=) no avisa ninguna página', () => assert.deepStrictEqual(urls(base, versiones), []));

w('articulo-a.html', pag('Artículo A con una sección nueva').replace('?v=1a', '?v=3c'));
w('progreso.html', pag('Progreso cambiado', '<meta name="robots" content="noindex, nofollow">'));
w('privada.html', pag('Sin sitemap cambiada'));
w('glosario/viejo/index.html', '<meta http-equiv="refresh" content="0; url=https://inglesconleo.com/glosario/otro/">');
fs.unlinkSync(path.join(dir, 'borrar.html'));
w('articulo-c.html', pag('Artículo nuevo'));
w('borrador.html', pag('Página nueva fuera del sitemap'));
w('sitemap.xml', sitemap(['', 'articulo-a.html', 'articulo-b.html', 'articulo-c.html', 'glosario/viejo/', 'oculta.html']));
g('add', '-A'); g('commit', '-qm', 'contenido');
const res = urls(versiones, g('rev-parse', 'HEAD'));

test('avisa la página pública con cambio real de contenido', () => assert.ok(res.includes('https://inglesconleo.com/articulo-a.html')));
test('avisa la página pública nueva que está en el sitemap', () => assert.ok(res.includes('https://inglesconleo.com/articulo-c.html')));
test('avisa la página eliminada que estaba en el sitemap (para que la saquen)', () => assert.ok(res.includes('https://inglesconleo.com/borrar.html')));
test('avisa una página existente que entra por primera vez al sitemap', () => assert.ok(res.includes('https://inglesconleo.com/oculta.html')));
test('nunca avisa páginas noindex (progreso, perfil, miembros)', () => assert.ok(!res.some(u => /progreso/.test(u))));
test('nunca avisa páginas que no están en el sitemap', () => assert.ok(!res.some(u => /privada|borrador/.test(u))));
test('nunca avisa redirecciones', () => assert.ok(!res.some(u => /glosario/.test(u))));
test('no avisa páginas que no cambiaron', () => assert.ok(!res.includes('https://inglesconleo.com/articulo-b.html') && !res.includes('https://inglesconleo.com/')));
test('exactamente 4 URLs, sin repetidas', () => assert.strictEqual(res.length, 4, res.join(' ')));
// Tercer push: borrar páginas que YA NO están en el sitemap y sacar una del sitemap sin borrarla
const antesDeBorrar = g('rev-parse', 'HEAD');
fs.unlinkSync(path.join(dir, 'privada.html'));     // pública (sin noindex) aunque nunca estuvo en el sitemap
fs.unlinkSync(path.join(dir, 'progreso.html'));    // privada (noindex)
w('sitemap.xml', sitemap(['', 'articulo-a.html', 'articulo-c.html', 'glosario/viejo/', 'oculta.html'])); // sale articulo-b
g('add', '-A'); g('commit', '-qm', 'borrar');
const res3 = urls(antesDeBorrar, g('rev-parse', 'HEAD'));
test('avisa una página pública eliminada aunque no esté en el sitemap actual ni en el anterior', () => assert.ok(res3.includes('https://inglesconleo.com/privada.html')));
test('no avisa una página privada (noindex) eliminada', () => assert.ok(!res3.includes('https://inglesconleo.com/progreso.html')));
test('avisa una página que sale del sitemap (para que el buscador vuelva a pasar)', () => assert.ok(res3.includes('https://inglesconleo.com/articulo-b.html')));
test('en ese push solo avisa esas 2 URLs', () => assert.strictEqual(res3.length, 2, res3.join(' ')));

// Envío manual
const man = (...a) => cp.spawnSync('node', [script, '--manual', ...a], { cwd: dir, encoding: 'utf8' });
test('manual: acepta una sola URL del sitio', () => { const r = man('https://inglesconleo.com/app.html'); assert.strictEqual(r.status, 0); assert.strictEqual(r.stdout.trim(), 'https://inglesconleo.com/app.html'); });
test('manual: acepta varias separadas por espacios o comas y quita repetidas', () => { const r = man('https://inglesconleo.com/ https://inglesconleo.com/a.html,https://inglesconleo.com/a.html'); assert.strictEqual(r.stdout.trim().split('\n').length, 2); });
test('manual: rechaza URLs de otros sitios, sin https o con parámetros', () => {
  for (const u of ['https://otro.com/', 'http://inglesconleo.com/', 'https://inglesconleo.com/practica.html?skill=grammar']) assert.strictEqual(man(u).status, 3, u);
});
test('manual: rechaza más de 20 URLs (para el sitio completo está la otra opción)', () => {
  assert.strictEqual(man(...Array.from({ length: 21 }, (_, i) => 'https://inglesconleo.com/p' + i + '.html')).status, 3);
});
test('manual: vacío da error en lugar de enviar todo', () => assert.strictEqual(man('').status, 3));

test('--sitemap (envío manual) lista todo el sitemap', () => {
  const s = cp.execFileSync('node', [script, '--sitemap'], { cwd: dir, encoding: 'utf8' }).trim().split('\n');
  assert.strictEqual(s.length, 5);
});

// Sitio real: el sitemap no tiene páginas noindex, redirecciones ni archivos inexistentes
const raiz = path.join(__dirname, '..', '..');
const { locs, noindex, redireccion } = require(script);
const loc = [...locs(fs.readFileSync(path.join(raiz, 'sitemap.xml'), 'utf8'))];
const archivo = (u) => { const p = u.replace('https://inglesconleo.com/', ''); return path.join(raiz, p === '' || p.endsWith('/') ? p + 'index.html' : p); };
test('sitio real: cada URL del sitemap existe, es indexable y no es redirección', () => {
  const malas = loc.filter(u => { const f = archivo(u); if (!fs.existsSync(f)) return true; const h = fs.readFileSync(f, 'utf8'); return noindex(h) || redireccion(h); });
  assert.deepStrictEqual(malas, []);
});
test('sitio real: las páginas privadas de alumnos no están en el sitemap', () => {
  const privadas = ['progreso.html', 'practica-miembros.html', 'plan-estudio.html', 'errores.html', 'palabras.html', 'academia.html', 'eliminar-cuenta.html', 'baja.html', 'libro-gracias.html', 'encuesta.html'];
  assert.deepStrictEqual(privadas.filter(p => loc.includes('https://inglesconleo.com/' + p)), []);
});
test('sitio real: robots.txt no bloquea el sitio y declara el sitemap', () => {
  const r = fs.readFileSync(path.join(raiz, 'robots.txt'), 'utf8');
  assert.ok(!/^Disallow:\s*\/\s*$/m.test(r) && /Sitemap:\s*https:\/\/inglesconleo\.com\/sitemap\.xml/.test(r));
});

fs.rmSync(dir, { recursive: true, force: true });
console.log('\n' + ok + ' pruebas correctas' + (fallos ? ', ' + fallos + ' FALLAS' : ''));
process.exit(fallos ? 1 : 0);
