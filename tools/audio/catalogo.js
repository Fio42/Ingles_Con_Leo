#!/usr/bin/env node
/* Catálogo central de audios de Inglés con Leo (2 dic 2026). Un solo lugar para saber, de cada audio publicado:
   quién habla (personaje), con qué motor y voz se hizo, su licencia, cuánto pesa y si alguna página lo usa.
   Personajes (identidades separadas, nunca se mezclan):
     - profe-leo  · grabaciones reales del Profe Leo (audio/leo, audio/sonidos/leo; las del curso viven en private/audio). NUNCA se regeneran.
     - riso       · voz oficial de Riso (Kokoro «Alex + Liam»), solo para el chat de Riso (audio/riso).
     - academia   · voces educativas (Kokoro af_heart / am_michael y otras), lecciones y Sonidos.
     - ejercicios · voces variadas para Listening, diálogos, artículos y exámenes (hombres y mujeres distintos, a propósito).
   Uso: node tools/audio/catalogo.js   → tools/audio/catalogo.json y un resumen en consola (lo corre Claude). */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const rel = p => path.relative(root, p).split(path.sep).join('/');
function caminar(d, out) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) caminar(p, out); else if (/\.(mp3|wav|ogg|m4a)$/i.test(f.name)) out.push(p); } return out; }
const archivos = caminar(path.join(root, 'audio'), []);

// Voz de cada fila de la lista de Edge (tools/lista_audios.csv: archivo,texto,voz).
const vozLista = {};
try {
  const csv = fs.readFileSync(path.join(root, 'tools', 'lista_audios.csv'), 'utf8').split(/\r?\n/).slice(1);
  for (const l of csv) { const m = /^([^,]+),/.exec(l); if (!m) continue; const voz = (l.match(/,(en-[A-Z]{2}-[A-Za-z|-]+)\s*$/) || [])[1] || 'en-US-JennyNeural'; vozLista[m[1].replace(/^audio\//, '').replace(/\.mp3$/, '')] = voz; }
} catch (e) {}

// 16 dic 2026: audios de ejercicios hechos con Kokoro (tools/lista_audios_kokoro.csv: archivo,texto,voz). Antes el catálogo los
// marcaba como Edge sin licencia clara aunque son Kokoro (Apache-2.0).
const vozKokoro = {};
try {
  const csvK = fs.readFileSync(path.join(root, 'tools', 'lista_audios_kokoro.csv'), 'utf8').split(/\r?\n/).slice(1);
  for (const l of csvK) { const m = /^([^,]+),/.exec(l); if (!m) continue; const v = (l.match(/,([a-z]{2}_[a-z]+)\s*$/) || [])[1] || ''; vozKokoro[m[1]] = v; }
} catch (e) {}

// Texto de todas las páginas y scripts públicos, para saber qué audios se usan.
const corpus = [];
for (const f of fs.readdirSync(root)) if (/\.(html|js)$/.test(f)) corpus.push(fs.readFileSync(path.join(root, f), 'utf8'));
for (const d of ['v2', 'riso', 'glosario', 'glosario-ingles', 'v']) { const p = path.join(root, d); if (fs.existsSync(p)) caminar2(p); }
function caminar2(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) caminar2(p); else if (/\.(html|js|json)$/.test(f.name)) corpus.push(fs.readFileSync(p, 'utf8')); } }
const todo = corpus.join('\n');

const KOKORO = [/^audio\/academia\//, /^audio\/aprender\//, /^audio\/sonidos\/(?!leo\/)/, /^audio\/articulos\/contracciones-ingles\//, /^audio\/articulos\/ingles-reuniones-trabajo\/dialogo-reunion/, /^audio\/medio-std\// /* 19 dic 2026: piloto Medio, Kokoro af_bella, am_fenrir, am_puck */];
const lista = archivos.map(p => {
  const r = rel(p), sinExt = r.replace(/^audio\//, '').replace(/\.\w+$/, '');
  let personaje, motor, voz = '', licencia;
  if (/\/leo\//.test(r) || /^audio\/leo\//.test(r)) { personaje = 'profe-leo'; motor = 'grabacion'; voz = 'Profe Leo'; licencia = 'propia'; }
  else if (/^audio\/riso\//.test(r)) { personaje = 'riso'; motor = 'kokoro'; voz = 'riso-alex-liam-v1'; licencia = 'Apache-2.0'; }
  else if (vozKokoro[r] !== undefined) { personaje = /sonidos|academia|aprender/.test(r) ? 'academia' : 'ejercicios'; motor = 'kokoro'; voz = vozKokoro[r]; licencia = 'Apache-2.0'; }
  else if (KOKORO.some(re => re.test(r))) { personaje = /sonidos|academia|aprender/.test(r) ? 'academia' : 'ejercicios'; motor = 'kokoro'; licencia = 'Apache-2.0'; }
  else { personaje = 'ejercicios'; motor = 'edge-tts'; voz = vozLista[sinExt] || ''; licencia = 'sin licencia comercial clara (servicio de lectura en voz alta de Microsoft Edge)'; }
  const base = path.basename(r).replace(/\.\w+$/, '');
  const usado = todo.includes(r) || todo.includes(sinExt) || todo.includes(base);
  return { archivo: r, personaje, motor, voz, licencia, kb: Math.round(fs.statSync(p).size / 1024), usado };
});
fs.mkdirSync(__dirname, { recursive: true });
fs.writeFileSync(path.join(__dirname, 'catalogo.json'), JSON.stringify(lista, null, 1));
const res = {}; lista.forEach(x => { const k = x.motor; res[k] = res[k] || { audios: 0, mb: 0, usados: 0 }; res[k].audios++; res[k].mb += x.kb / 1024; if (x.usado) res[k].usados++; });
Object.values(res).forEach(v => v.mb = Math.round(v.mb * 10) / 10);
console.log(JSON.stringify(res));
const carpetas = {}; lista.filter(x => x.motor === 'edge-tts').forEach(x => { const c = x.archivo.split('/').slice(0, 2).join('/'); carpetas[c] = (carpetas[c] || 0) + 1; });
console.log('Edge por carpeta:', JSON.stringify(carpetas));
const voces = {}; lista.filter(x => x.motor === 'edge-tts').forEach(x => { voces[x.voz || '(sin dato)'] = (voces[x.voz || '(sin dato)'] || 0) + 1; });
console.log('Edge por voz:', JSON.stringify(voces));
