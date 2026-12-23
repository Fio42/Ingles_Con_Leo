#!/usr/bin/env node
/* Genera riso/tutor/diccionario.js: «¿Cómo se dice X en inglés?» sin IA, con palabras que el sitio ya enseña:
   - VOCAB_BANK de data.js (el vocabulario de la práctica): una palabra en español de 4 letras o más con UNA traducción;
   - el glosario (tools/glosario/terminos.js, fichas de tipo «palabra»): la traducción corta del inicio de la ficha,
     solo si es una o dos palabras claras (nada de «Conseguir, recibir, llegar o ponerse»).
   Si dos fuentes dan palabras distintas para lo mismo (aunque: although / though), se guardan las dos (máximo 2).
   Formato: [clave normalizada, inglés (1 o 2 separados por |), español como se muestra, [[ej_en, ej_es], ...]]
   Uso (desde la carpeta inglesconLeo): node tools/tutor/generar_diccionario.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..', '..');
const ctx = { console, document: { addEventListener() {}, querySelector() { return null; } } }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8') + ';this.__V = VOCAB_BANK;', ctx);
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/_/g, '').replace(/\s+/g, ' ').trim();
const mapa = new Map(), malas = new Set();
function poner(es, en, ejemplos, verbo) {
  const w = en.toLowerCase(); ejemplos = ejemplos.filter(x => (' ' + x[0].toLowerCase() + ' ').replace(/[^a-z' ]/g, ' ').indexOf(' ' + w) >= 0);   // el ejemplo debe usar la palabra
  const k = norm(es); if (k.length < 2 || k.split(' ').length > 4 || norm(en) === k) return;
  const e = mapa.get(k);
  if (!e) { mapa.set(k, { k, en: [en], es: es.charAt(0).toUpperCase() + es.slice(1), ej: ejemplos.slice(0, 2), v: verbo ? 1 : 0 }); return; }
  if (verbo) e.v = 1;
  if (e.en.some(x => x.toLowerCase() === en.toLowerCase())) { if (e.ej.length < 2) e.ej = e.ej.concat(ejemplos).slice(0, 2); return; }
  if (e.en.length >= 2) { malas.add(k); return; }
  e.en.push(en); if (e.ej.length < 2 && ejemplos[0]) e.ej.push(ejemplos[0]);
}
for (const lv of Object.keys(ctx.__V)) for (const variante of ctx.__V[lv]) for (const it of variante) {
  const es = String(it.translation || '').split('·')[0].trim();
  if (!es || /[\/,;()]/.test(es) || norm(es).length < 4) continue;
  poner(es, String(it.word || '').trim(), (it.examples || []).filter(x => x && x.en).map(x => [x.en, x.es || '']));
}
for (const t of require(path.join(root, 'tools', 'glosario', 'terminos.js'))) {
  if (t.tipo !== 'palabra') continue;
  const cabeza = strip(t.resp).split('.')[0];
  if (!cabeza || /\(| o |"|:/.test(cabeza)) continue;
  const partes = cabeza.split(', ').map(x => x.trim()).filter(Boolean);
  if (partes.length > 2 || partes.some(p => p.split(' ').length > 3)) continue;
  const ej = (t.ej || []).map(x => [strip(x[0]), strip(x[1])]);
  partes.forEach(p => poner(p.toLowerCase(), t.t, ej));
}
// Vocabulario base (tools/tutor/vocabulario-base.js): completa lo que el sitio todavía no enseña. Nunca pisa lo anterior.
for (const linea of ['vocabulario-base.js', 'vocabulario-ampliado.js', 'vocabulario-ampliado2.js', 'vocabulario-ampliado3.js', 'vocabulario-ampliado4.js', 'vocabulario-frases.js', 'vocabulario-az.js'].filter(f => fs.existsSync(path.join(__dirname, f))).map(f => require('./' + f)).join('\n').split('\n')) {   // base primero; el ampliado (dic 2026) completa
  const l = linea.trim(); if (!l || l[0] === '#') continue;
  const m = /^(v:\s*)?(.+?)\s*=\s*(.+)$/.exec(l); if (!m) continue;
  const es = m[2].trim(), ens = m[3].split('/').map(x => x.trim()).filter(Boolean).slice(0, 2), k = norm(es);
  if (mapa.has(k) || malas.has(k)) { if (m[1] && mapa.has(k)) mapa.get(k).v = 1; continue; }
  mapa.set(k, { k, en: ens, es: es.charAt(0).toUpperCase() + es.slice(1), ej: [], v: m[1] ? 1 : 0 });
}
const lista = [...mapa.values()].filter(x => !malas.has(x.k)).map(x => { const r = [x.k, x.en.join('|'), x.es, x.ej]; if (x.v) r.push(1); return r; }).sort((a, b) => a[0] < b[0] ? -1 : 1);
// Formato compacto (23 dic 2026): las palabras con ejemplos van completas; las demás, una por línea «Español=inglés|otra» (con «!» si es verbo)
const conEj = lista.filter(r => r[3].length || norm(r[2]) !== r[0] || /[=\n!]/.test(r[1] + r[2])), sinEj = lista.filter(r => conEj.indexOf(r) < 0);
const out = '/* Generado por tools/tutor/generar_diccionario.js desde VOCAB_BANK (data.js), el glosario y vocabulario-*.js. No editar a mano. */\n' +
  '(function(r){ var L = ' + JSON.stringify(conEj) + ';\n' + JSON.stringify(sinEj.map(r => (r[4] ? '!' : '') + r[2] + '=' + r[1]).join('\n')) +
  ".split('\\n').forEach(function(l){ var v = l[0] === '!', i = l.indexOf('='), e = l.slice(v ? 1 : 0, i), k = e.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/[^a-z ]/g, ' ').replace(/ +/g, ' ').trim(), x = [k, l.slice(i + 1), e, []]; if (v) x.push(1); L.push(x); });\n" +
  '  L.sort(function(a, b){ return a[0] < b[0] ? -1 : 1; }); r.RISO_DICCIONARIO = L; })(typeof window !== \'undefined\' ? window : globalThis);\n';
fs.writeFileSync(path.join(root, 'riso', 'tutor', 'diccionario.js'), out);
console.log('diccionario.js: ' + lista.length + ' palabras, ' + Math.round(out.length / 1024) + ' KB');
