#!/usr/bin/env node
/* Curso 14 COMPARATIVOS Y SUPERLATIVOS (Etapa 4, miembros, APAGADO hasta que Leo lo apruebe): contenido, gramatica, audio, guion,
   apagado y servidor. Corre con:  node tools/tests/academia-comparativos.test.js
   (PGlite para la parte del servidor: NODE_PATH=... o LEO_PGLITE_DIR=<carpeta con node_modules/@electric-sql/pglite>)
   Antes de encender el curso: LEO_AUDIO_COMPLETO=1 node tools/tests/academia-comparativos.test.js (exige los 125 mp3). */
const assert = require('assert');
const E4 = require('./academia-etapa4-comun.js');
const K = E4.cargar('comparativos');
if(!K){ require('./omitir.js')('omitida: falta private/contenido/comparativos.json (contenido privado, no esta en git)'); process.exit(0); }
let passed = 0, failed = 0;
async function test(n, f){ try{ await f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.error('FALLA ' + n + '\n  ' + String(e.stack || e.message).split('\n').slice(0, 9).join('\n  ')); } }

/* ---- Oraculo de gramatica: diccionario cerrado escrito a mano, independiente del contenido ----
   Cada adjetivo tiene su comparativo y su superlativo correctos. Toda palabra que termine en -er o -est tiene que estar
   registrada (comparativo, superlativo o palabra normal como teacher o interest): asi biger, easyer o expensiver fallan solos. */
const CORTAS = { tall: ['taller', 'tallest'], old: ['older', 'oldest'], cheap: ['cheaper', 'cheapest'], cold: ['colder', 'coldest'], fast: ['faster', 'fastest'],
  nice: ['nicer', 'nicest'], big: ['bigger', 'biggest'], easy: ['easier', 'easiest'], young: ['younger', 'youngest'], hot: ['hotter', 'hottest'], slow: ['slower', 'slowest'],
  strong: ['stronger', 'strongest'], clean: ['cleaner', 'cleanest'], safe: ['safer', 'safest'], long: ['longer', 'longest'], small: ['smaller', 'smallest'],
  heavy: ['heavier', 'heaviest'], happy: ['happier', 'happiest'], busy: ['busier', 'busiest'], noisy: ['noisier', 'noisiest'], funny: ['funnier', 'funniest'],
  pretty: ['prettier', 'prettiest'], dirty: ['dirtier', 'dirtiest'], lazy: ['lazier', 'laziest'], early: ['earlier', 'earliest'], high: ['higher', 'highest'],
  smart: ['smarter', 'smartest'], short: ['shorter', 'shortest'], thin: ['thinner', 'thinnest'], soft: ['softer', 'softest'], warm: ['warmer', 'warmest'],
  new: ['newer', 'newest'], light: ['lighter', 'lightest'], large: ['larger', 'largest'], sad: ['sadder', 'saddest'], sweet: ['sweeter', 'sweetest'],
  hard: ['harder', 'hardest'], rich: ['richer', 'richest'], good: ['better', 'best'], bad: ['worse', 'worst'], well: ['better', 'best'] };
const LARGAS = new Set('expensive interesting beautiful difficult popular dangerous famous comfortable important useful creative valuable modern crowded delicious boring exciting relaxing intelligent'.split(' '));
const COMP = new Set(), SUP = new Set(); Object.keys(CORTAS).forEach(k => { COMP.add(CORTAS[k][0]); SUP.add(CORTAS[k][1]); });
/* Palabras normales que terminan en -er / -est (no son comparativos). Registrar aqui cualquier palabra nueva del curso. */
const NORMALES = new Set('brother mother father sister daughter teacher dancer player singer water summer winter after other weather sweater never ever over together computer number paper river silver dinner corner answer hamburger sooner later grandpa grandma interest guest best rest test west forest chest soccer everest september october november december'.split(' ').filter(w => w !== 'best'));
const DET = new Set('a an the my your his her our their its this that'.split(' '));
const POS = new Set('my your his her our their its'.split(' '));
const NOUNS = new Set('month shirt dancer idea player person test road mountain book city restaurant movie game day trip student building car room way phone hotel church ticket man river beach part sport meal place option house bag box bed hair jacket museum park watch tacos singer song pizza soup traffic day plan job coffee question'.split(' '));
function errors(text){
  const errs = [];
  String(text).replace(/[‘’]/g, "'").trim().split(/(?<=[.?!])\s+/).forEach(sn => {
    const E = m => errs.push(sn + ' -> ' + m);
    const t = sn.toLowerCase().replace(/[.,!?]/g, ' ').split(/\s+/).filter(Boolean);
    t.forEach((x, i) => {
      const prev = t[i - 1], next = t[i + 1];
      if(/(er|est)$/.test(x) && x.length > 3 && !COMP.has(x) && !SUP.has(x) && !NORMALES.has(x)) E('palabra desconocida o mal escrita: ' + x);
      if(x === 'then' && t.slice(0, i).some(w => COMP.has(w) || LARGAS.has(w))) E('then en vez de than');
      if(x === 'than'){
        const before = t.slice(0, i); const okc = before.some((w, j) => COMP.has(w) || (w === 'more' && LARGAS.has(before[j + 1])));
        if(!okc) E('than sin comparativo antes');
      }
      if((x === 'more' || x === 'most') && next !== undefined){
        if(COMP.has(next) || SUP.has(next)) E(x + ' con ' + next);
        else if(CORTAS[next]) E(x + ' con palabra corta ' + next + ' (usa -er / -est)');
        else if(!LARGAS.has(next)) E(x + ' con palabra no registrada: ' + next);
      }
      if(x === 'the' && COMP.has(next)) E('the con comparativo ' + next);
      if(x === 'the' && next === 'more') E('the more');
      if(SUP.has(x) && !(prev === 'the' || POS.has(prev))) E('superlativo sin the: ' + x);
      if(x === 'most' && LARGAS.has(next) && !(prev === 'the' || POS.has(prev))) E('most sin the');
      if(COMP.has(x) && NOUNS.has(next) && !DET.has(prev)) E('comparativo + ' + next + ' sin a / the');
      if(x === 'more' && LARGAS.has(next) && NOUNS.has(t[i + 2]) && !DET.has(prev)) E('more ' + next + ' + ' + t[i + 2] + ' sin a / the');
    });
  });
  return errs;
}
const ok = s => errors(s).length === 0;
const WORD_ONLY = s => !/\s/.test(s.trim());

(async () => {
  console.log('Curso COMPARATIVOS Y SUPERLATIVOS (Etapa 4)');
  E4.pruebas(K, test, {
    topics: ['er', 'more', 'sup', 'irr', 'todo'],
    writeOk: ['My city is bigger than my town.', 'Pizza is better than pasta for me.', 'My mom is the best cook in the world.', 'My job is more interesting than my old job.'],
    writeBad: ['I like pizza.', 'My city is big.', 'Pizza is better.', 'bigger than']
  });
  await test('el oráculo detecta los errores típicos (control del propio oráculo)', () => {
    ['Ana is more younger than Luis.', 'My phone is expensiver than yours.', 'My car is older then yours.', 'This is cheapest hotel in town.', 'Your plan is more better than mine.', 'She is the better student in the class.',
     'It is the most cheap option.', 'Lima is more big than Cusco.', 'This test is easyer than the other one.', 'He is the most tall player.', 'Your bag is biger than mine.', 'My English is worst than yours.',
     'This is the baddest pizza.', 'Your plan is gooder than mine.', 'It is the bigest city.', 'Everest is the higher mountain.', 'May is better month for a trip.', 'Brazil is the biggest than Chile.', 'My dog is more happy than your cat.']
      .forEach(s => assert(!ok(s), 'debio fallar: ' + s));
    ['Ana is younger than Luis.', 'My phone is more expensive than yours.', 'This is the cheapest hotel in town.', 'Your plan is better than mine.', 'She is the best student in the class.', 'Lima is bigger than Cusco.',
     'This test is easier than the other one.', 'He is the tallest player.', 'My oldest friend lives here.', 'I feel better today.', 'It is the most expensive car.', 'My dog is happier than your cat.', 'Today is better.']
      .forEach(s => assert(ok(s), 'debio pasar: ' + s + ' ' + errors(s).join('; ')));
  });
  await test('nunca se enseña una estructura incorrecta: toda frase correcta del curso (pantallas, ejercicios, práctica y examen) pasa el oráculo', () => {
    const bad = []; const all = E4.allCorrectSentences(K).map(x => x[1]).filter(t => /[a-z]/.test(t));
    assert(all.length > 250, 'frases analizadas: ' + all.length);
    all.forEach(t => errors(t).forEach(e => bad.push(e))); assert.deepStrictEqual(bad, []);
    K.lessons.forEach(l => l.screens.forEach(s => {
      if(s.compare) assert(!ok(s.compare.wrong), 'compare.wrong parece correcta: ' + s.compare.wrong);
      if(s.table && s.table.head[0] === 'Incorrecto') s.table.rows.forEach(r => { assert(/^Mal: /.test(r[0])); assert(!ok(r[0].replace(/^Mal: /, '')), 'incorrecta parece correcta: ' + r[0]); });
    }));
  });
  await test('tablas de formas: cada comparativo y superlativo de las pantallas coincide con el diccionario (tall, taller, the tallest...)', () => {
    const bad = [];
    K.lessons.forEach(l => l.screens.forEach(s => { if(!s.table || !/Comparativo/.test(s.table.head.join(' '))) return;
      s.table.rows.forEach(r => { const base = r[0]; if(!CORTAS[base] && !LARGAS.has(base)) return; const h = s.table.head;
        h.forEach((col, ci) => { const v = r[ci].replace(/ than$/, '');
          if(/^Comparativo/.test(col)){ const want = CORTAS[base] ? CORTAS[base][0] : 'more ' + base; if(v !== want) bad.push(base + ' comparativo ' + v); }
          if(/^Superlativo/.test(col)){ const want = 'the ' + (CORTAS[base] ? CORTAS[base][1] : 'most ' + base); if(v !== want) bad.push(base + ' superlativo ' + v); } }); }); }));
    assert.deepStrictEqual(bad, []);
  });
  await test('una sola respuesta correcta: en cada pregunta de elegir, solo una opción cumple la gramática', () => {
    const bad = [];
    const items = K.acts.concat(K.practice).filter(a => a.type === 'choice').map(a => ({ id: a.id, q: a.q, options: a.options, correct: a.options[a.answer] }))
      .concat(K.EXAM.filter(b => b.type === 'choice').map(b => ({ id: b.id, q: b.public.q, options: b.public.options, correct: b.answer.correct })));
    assert.strictEqual(items.length, 65);
    items.forEach(it => {
      const texts = it.options.map(o => E4.isEnglishLine(o) ? o : E4.holeSentence(it.q, o));
      if(texts.some(x => !x)){ bad.push(it.id + ' sin frase'); return; }
      const good = texts.filter(ok); if(good.length !== 1) bad.push(it.id + ' correctas=' + good.length + ' ' + JSON.stringify(texts));
      else if(it.options[texts.indexOf(good[0])] !== it.correct) bad.push(it.id + ' la correcta no coincide');
    });
    assert.deepStrictEqual(bad, []);
  });
  await test('dos o más de dos: si la pista dice «comparas dos» la respuesta es comparativo; si dice «eliges» o «de todos», superlativo', () => {
    const bad = [];
    K.acts.concat(K.practice).filter(a => a.type === 'choice').map(a => [a.id, a.q, a.options[a.answer]]).concat(K.EXAM.filter(b => b.type === 'choice').map(b => [b.id, b.public.q, b.answer.correct])).forEach(([k, q, c]) => {
      const pista = q.slice(0, q.lastIndexOf(': ') >= 0 ? q.lastIndexOf(': ') : 0).toLowerCase();
      if(/compar(as|a) dos/.test(pista) && !/(er|^more \w+|better|worse)$/.test(c)) bad.push(k + ' deberia ser comparativo');
      if(/(eliges|de todos|de todas|de un grupo)/.test(pista) && !/^the /.test(c)) bad.push(k + ' deberia ser superlativo');
    });
    assert.deepStrictEqual(bad, []);
  });
  await test('errores: solo la frase marcada tiene error y la corrección es correcta; escribir y ordenar dan frases correctas', () => {
    const bad = [];
    const errs = K.acts.concat(K.practice).filter(a => a.type === 'error').map(a => ({ id: a.id, o: a.options, w: a.wrong, fix: a.fix })).concat(K.EXAM.filter(b => b.type === 'error').map(b => ({ id: b.id, o: b.public.options, w: b.public.options.indexOf(b.answer.correct), fix: b.answer.fix })));
    assert.strictEqual(errs.length, 15);
    errs.forEach(e => { e.o.forEach((o, i) => { if(i === e.w ? ok(o) : !ok(o)) bad.push(e.id + ' opcion ' + i + ' ' + o); }); if(!ok(e.fix)) bad.push(e.id + ' fix'); });
    K.acts.concat(K.practice).filter(a => a.type === 'type').forEach(a => { if(!ok(E4.fill(a.source, a.accepted[0]))) bad.push(a.id); });
    K.EXAM.filter(b => b.type === 'type').forEach(b => { if(!ok(E4.fill(b.public.source, b.answer.accepted[0]))) bad.push(b.id); });
    // escribir la forma: la pista dice la palabra base y la respuesta es su forma correcta
    K.acts.concat(K.practice).filter(a => a.type === 'type').map(a => [a.id, a.q, a.accepted[0]]).concat(K.EXAM.filter(b => b.type === 'type').map(b => [b.id, b.public.q, b.answer.accepted[0]])).forEach(([k, q, r]) => {
      const m = /Escribe el (comparativo|superlativo) de (\w+)/.exec(q); if(!m) return; const b = m[2];
      const want = m[1] === 'comparativo' ? (CORTAS[b] ? CORTAS[b][0] : 'more ' + b) : 'the ' + (CORTAS[b] ? CORTAS[b][1] : 'most ' + b);
      if(!(CORTAS[b] || LARGAS.has(b))) bad.push(k + ' palabra sin registrar ' + b); else if(r !== want) bad.push(k + ' ' + r + ' en vez de ' + want);
    });
    assert.deepStrictEqual(bad, []);
  });
  await test('relacionar: cada pareja en inglés es la forma correcta de su pista en español', () => {
    K.acts.filter(a => a.type === 'match').forEach(a => a.pairs.forEach(p => { if(!WORD_ONLY(p[1])) assert(ok(p[1]), a.id + ' ' + p[1]); }));
  });
  await E4.servidor('comparativos', test);
  console.log('\n' + passed + ' pruebas ok' + (failed ? ', ' + failed + ' FALLARON' : '')); process.exit(failed ? 1 : 0);
})();
