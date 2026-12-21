/* Genera riso/tutor/reglas.js: reglas cortas (campo «explain» de los ejercicios de gramática de data.js) agrupadas por tema de Riso,
   para que Riso dé una regla concreta al recomendar un tema, sin duplicar contenido (8 dic 2026).
   Solo temas con coincidencia completa de nombre. No incluye evaluaciones. Uso: node tools/tutor/generar_reglas.js */
const fs = require('fs'), vm = require('vm'), path = require('path');
const raiz = path.join(__dirname, '..', '..');
const src = fs.readFileSync(path.join(raiz, 'data.js'), 'utf8') + '\n;globalThis.__G=GRAMMAR_BANK;';
const ctx = { window: {}, document: { addEventListener() {} }, console }; vm.createContext(ctx); vm.runInContext(src, ctx);
const w = {}; vm.createContext(w); w.window = w; vm.runInContext(fs.readFileSync(path.join(raiz, 'riso', 'tutor', 'conocimiento.js'), 'utf8'), w);
const K = w.RISO_CONOCIMIENTO;
const VACIAS = ['en', 'de', 'la', 'el', 'los', 'las', 'con', 'y', 'para', 'ingles', 'del'];
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(x => x.length > 1 && !VACIAS.includes(x));
const topics = {};
for (const l in ctx.__G) for (const v of ctx.__G[l]) for (const t of v) { const s = (topics[t.topic] = topics[t.topic] || []); for (const it of t.items) if (it.explain && !s.includes(it.explain) && it.explain.length <= 220) s.push(it.explain); }
const out = {};
const EXCLUIR = ['basicos-ingles', 'palabras-parecidas', 'numeros-basicos', 'presente-simple', 'used-to', 'hedging', 'matices-formales'];   // revisadas a mano el 8 dic: la regla no representa el tema   // el tema de Riso es más amplio que el tema de ejercicios con el que coincide
for (const tema of K.temas) {
  const a = new Set(norm(tema.l + ' ' + (tema.k || []).join(' ')));
  let best = null, bs = 0;
  for (const tp in topics) { const b = norm(tp); const s = b.filter(x => a.has(x)).length / Math.max(b.length, 1); if (s > bs) { bs = s; best = tp; } }
  // 16 dic 2026: temas cuyo nombre de ejercicio está fijado a mano. Con las palabras clave nuevas de conocimiento.js, «voz-pasiva»
  // empataba con «Presente simple y "to be"» y ganaba el primero (reglas de la hora y de «is»). Se fija al tema correcto.
  const FIJOS = { 'voz-pasiva': 'Voz pasiva (presente y pasado simple)', 'present-perfect-vs-past': ['Present Perfect vs Past Simple', 'Presente perfecto o pasado simple: con fecha terminada', 'Presente perfecto: experiencias sin fecha'] };   // 16 dic: curso 18 (Presente perfecto)
  if (FIJOS[tema.id] && topics[FIJOS[tema.id]]) { best = FIJOS[tema.id]; bs = 1; }
  if (Array.isArray(FIJOS[tema.id])) { best = '__' + tema.id; topics[best] = [].concat.apply([], FIJOS[tema.id].map(x => topics[x] || [])); bs = 1; }   // varios temas de ejercicios para un tema de Riso
  // Solo reglas generales (no la explicación de un ejemplo concreto como «Cats es el plural de cat»).
  const GENERAL = /^(Usamos|En |Para |Con |Cuando |Si |Se usa|Después de|Antes de|Despues de|“[^”]+” (se usa|significa|va|es para|indica)|Despite|Although)/;
  const reglas = bs >= 1 ? topics[best].filter(r => GENERAL.test(r)) : [];
  if (reglas.length && !EXCLUIR.includes(tema.id)) out[tema.id] = reglas.slice(0, 3);
}
// 21 dic 2026: «used-to» seguía excluido porque data.js no tenía una regla que lo representara. Reglas escritas a mano, iguales al curso USED TO.
out['used-to'] = ['Usamos used to + verbo para lo que hacíamos antes y ya no: I used to live in Cali.', 'Después de did o didn’t se escribe use, sin d: Did you use to play? I didn’t use to like it.', 'Be used to y get used to (estar acostumbrado, acostumbrarse) van con algo o con un verbo en -ing: I’m used to working late.'];
fs.writeFileSync(path.join(raiz, 'riso', 'tutor', 'reglas.js'), '/* Generado por tools/tutor/generar_reglas.js desde data.js. No editar a mano. */\n(function(r){ r.RISO_REGLAS = ' + JSON.stringify(out) + '; })(typeof window !== "undefined" ? window : globalThis);\n');
console.log('temas con reglas:', Object.keys(out).length);
