/* Riso sin IA: descifrar y corregir (riso/riso-gramatica.js, 22 dic 2026). Lo principal: NO inventar errores en
   frases correctas (todas las del sitio) y no tocar mensajes bien escritos. */
const assert = require('assert'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..');
global.window = global;
['tutor/conocimiento', 'tutor/diccionario', 'tutor/errores', 'tutor/ejemplos', 'tutor/riso-tutor', 'riso-saber', 'riso-tiempos', 'riso-traductor', 'riso-gramatica'].forEach(f => require(path.join(root, 'riso', f + '.js')));
const G = global.RisoGramatica, plano = a => a.toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
let n = 0; const si = (c, m) => { n++; assert(c, m); };
const bien = new Set(global.RISO_EJEMPLOS.map(e => e[0]));
for (const f of ['data.js', 'academia-data.js']) for (const m of fs.readFileSync(path.join(root, f), 'utf8').matchAll(/\ben["']?\s*:\s*(?:"((?:[^"\\]){6,110})"|'((?:[^'\\]|\\'){6,110})')/g)) bien.add((m[1] || m[2]).replace(/\\'/g, "'").replace(/<[^>]*>/g, ''));
si(bien.size > 2500, 'hay frases del sitio para comprobar: ' + bien.size);
const falsos = [...bien].filter(e => { const c = G._int.corregirFrase(e); return c && plano(c.correcta) !== plano(e); });
si(falsos.length === 0, 'corrige frases que están bien: ' + falsos.slice(0, 5).join(' | '));
[['she no work here', "She doesn't work here."], ['I have hungry', 'I am hungry.'], ['do you can help me', 'Can you help me?'], ['where you live', 'Where do you live?'], ['he gave me many advices', 'He gave me a lot of advice.'],
 ['I said him the truth', 'I told him the truth.'], ['a car red', 'A red car.'], ['I have went there', 'I have gone there.'], ['if I was rich I will travel', 'If I was rich I would travel.'], ['nobody didn\'t come', 'Nobody came.'], ['a hour', 'An hour.']]
  .forEach(([m, b]) => { const r = G.corregir('corrige "' + m + '"'); si(r && r.correcta === b, m + ' -> ' + (r && r.correcta)); });
[['ke kiere desir breakfast', 'que quiere decir breakfast'], ['comosedice agua', 'como se dice agua'], ['cual s el pasado d go', 'cual es el pasado de go'], ['plural d niño en ingles', 'plural de child'], ['cuadno uso do i does', 'cuando uso do y does']]
  .forEach(([a, b]) => si(G.descifrar(a) === b, a + ' -> ' + G.descifrar(a)));
['¿Cuánto cuesta la membresía?', 'pasado de go', 'como se dice ola', 'corrige "ke kiere desir"', 'corrige: she can to swim'].forEach(q => si(/ke kiere|she can to swim/.test(q) ? G.descifrar(q).includes(q.match(/ke kiere|she can to swim/)[0]) : G.descifrar(q) === q, 'no debía cambiar: ' + q + ' -> ' + G.descifrar(q)));
console.log('riso-gramatica: ' + n + ' ok (' + bien.size + ' frases correctas del sitio, 0 marcadas como error)');
