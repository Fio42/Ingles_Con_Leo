// Clasifica ejercicios por contexto (trabajo | viajes | estudios) con palabras clave en inglés, de forma CONSERVADORA:
// solo si aparece una palabra fuerte de UN solo contexto. Si hay duda (ninguna o varias), queda como contenido general.
// Uso: node tools/personalizacion/clasificar_items.js [--muestra N] [--sql]
const fs = require('fs'); const vm = require('vm'); const path = require('path');
const root = path.resolve(__dirname, '../..');
const ctx = { window: {}, console }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['data.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8') + '\n;this.__B={GRAMMAR_BANK:typeof GRAMMAR_BANK!=="undefined"?GRAMMAR_BANK:null,VOCAB_BANK:typeof VOCAB_BANK!=="undefined"?VOCAB_BANK:null,LISTENING_BANK:typeof LISTENING_BANK!=="undefined"?LISTENING_BANK:null,WRITING_BANK:typeof WRITING_BANK!=="undefined"?WRITING_BANK:null,SPEAKING_BANK:typeof SPEAKING_BANK!=="undefined"?SPEAKING_BANK:null};', ctx);
const KW = {
  trabajo: ['boss','office','meeting','meetings','manager','colleague','colleagues','coworker','coworkers','client','clients','customer','customers','interview','job','salary','deadline','company','resume','hired','promotion','employee','employees'],
  viajes: ['airport','flight','flights','hotel','passport','luggage','suitcase','boarding','tourist','tourists','trip','vacation','reservation','check-in','gate','sightseeing','travel','traveling','travelling'],
  estudios: ['exam','exams','homework','university','teacher','teachers','classmate','classmates','school','student','students','grade','grades','lesson','lessons'],
};
const textOf = (it) => [it.sentence, it.prompt, it.word, it.transcript, it.target, it.question, it.text,
  ...(it.examples || []).map((e) => e && e.en), it.example && it.example.en, it.quiz && it.quiz.prompt].filter(Boolean).join(' ').toLowerCase();
const out = []; const seen = new Set();
function walk(x) {
  if (!x) return;
  if (Array.isArray(x)) return x.forEach(walk);
  if (typeof x === 'object') {
    if (typeof x.id === 'string' && !seen.has(x.id)) {
      seen.add(x.id);
      const t = textOf(x).replace(/post office/g, 'post-office'); const words = new Set(t.match(/[a-z][a-z'-]*/g) || []);
      const hit = Object.keys(KW).filter((k) => KW[k].some((w) => words.has(w)));
      out.push({ id: x.id, ctx: hit.length === 1 ? hit[0] : null, hits: hit, t: t.slice(0, 140) });
    }
    for (const v of Object.values(x)) if (v && typeof v === 'object') walk(v);
  }
}
walk(ctx.__B);
const n = out.length, by = {}; out.forEach((o) => { by[o.ctx || 'general'] = (by[o.ctx || 'general'] || 0) + 1; });
const amb = out.filter((o) => o.hits.length > 1).length;
console.log(JSON.stringify({ items: n, por_contexto: by, ambiguos_quedan_general: amb }));
const mi = process.argv.indexOf('--muestra');
if (mi > 0) { const k = +process.argv[mi + 1] || 10; for (const c of Object.keys(KW)) { console.log('\n== ' + c); out.filter((o) => o.ctx === c).sort(() => Math.random() - 0.5).slice(0, k).forEach((o) => console.log(' ' + o.id + ' | ' + o.t)); } }
if (process.argv.includes('--sql')) {
  const rows = out.filter((o) => o.ctx).map((o) => `('${o.id.replace(/'/g, "''")}','${o.ctx}')`);
  fs.writeFileSync(path.join(root, 'tools/personalizacion/contextos.sql'), `-- generado por clasificar_items.js\nupdate public.learning_items li set contexto = v.c from (values\n${rows.join(',\n')}\n) v(i, c) where li.item_id = v.i;\n`);
  console.log('SQL: tools/personalizacion/contextos.sql (' + rows.length + ' filas)');
}

if (process.argv.includes('--data')) {
  // Bloque entre marcadores al final de data.js: mapa id -> contexto (solo los clasificados con certeza).
  const map = {}; out.filter((o) => o.ctx).forEach((o) => { map[o.id] = o.ctx; });
  const file = path.join(root, 'data.js'); let d = fs.readFileSync(file, 'utf8');
  const A = '/* ICL_CONTEXTOS:inicio (generado por tools/personalizacion/clasificar_items.js; no editar a mano) */';
  const Z = '/* ICL_CONTEXTOS:fin */';
  const nl = d.includes('\r\n') ? '\r\n' : '\n';
  const block = A + nl + 'var ICL_CONTEXTOS = ' + JSON.stringify(map) + ';' + nl + Z;
  const i = d.indexOf(A), j = d.indexOf(Z);
  d = i >= 0 && j > i ? d.slice(0, i) + block + d.slice(j + Z.length) : d.replace(/\s*$/, '') + nl + nl + block + nl;
  fs.writeFileSync(file, d); console.log('data.js: ICL_CONTEXTOS con ' + Object.keys(map).length + ' ejercicios');
}
