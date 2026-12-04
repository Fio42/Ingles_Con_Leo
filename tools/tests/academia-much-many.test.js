#!/usr/bin/env node
/* Curso 13 MUCH / MANY (Etapa 4, miembros, APAGADO hasta que Leo lo apruebe): contenido, gramatica, audio, guion, apagado y servidor.
   Corre con:  node tools/tests/academia-much-many.test.js
   (PGlite para la parte del servidor: NODE_PATH=... o LEO_PGLITE_DIR=<carpeta con node_modules/@electric-sql/pglite>)
   Antes de encender el curso: LEO_AUDIO_COMPLETO=1 node tools/tests/academia-much-many.test.js (exige los 131 mp3). */
const assert = require('assert');
const E4 = require('./academia-etapa4-comun.js');
const K = E4.cargar('much-many');
if(!K){ require('./omitir.js')('omitida: falta private/contenido/much-many.json (contenido privado, no esta en git)'); process.exit(0); }
let passed = 0, failed = 0;
async function test(n, f){ try{ await f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.error('FALLA ' + n + '\n  ' + String(e.stack || e.message).split('\n').slice(0, 9).join('\n  ')); } }

/* ---- Oraculo de gramatica: diccionario cerrado escrito a mano, independiente del contenido ----
   Cada sustantivo que va despues de much, many, a lot of, a/an o un numero tiene que estar registrado aqui como
   incontable (U), contable en plural (P) o contable en singular (S). Una palabra desconocida en ese lugar es un error. */
const W = s => s.split(/\s+/);
const U = new Set(W('water rice money time coffee music information advice homework furniture milk bread soup sugar traffic news meat rain noise fun food patience pasta work tea space flour juice salt cheese gas tv dust chicken soda energy fruit snow experience cash butter'));
const P = new Set(W('books eggs chairs sons cars plates songs friends cities people children men women shirts hours plants cousins dogs shops games brothers sisters students tomatoes apples languages days oranges bottles ideas cups tickets movies shoes glasses cats jobs towels photos questions trees windows kids rooms buses birds jeans pieces customers taxis stores hotels floors bananas potatoes things bedrooms onions dollars times keys dishes boxes pets'));
const S = new Set(W('book egg chair person child woman man bus box dish glass baby dollar song hour cup apple bottle window pen onion son cat car plate shirt hat backpack ticket bike piece language city key cousin'));
const ADJ = new Set(W('good new red free big small nice hot cold video useful'));
const NUM = new Set(W('two three four five six seven eight nine ten'));
const VBASE = new Set(W('cost need want have drink speak buy know take spend eat watch see read'));
const VS = new Set(W('lives works plays has wants needs'));
const cls = w => U.has(w) ? 'u' : P.has(w) ? 'p' : S.has(w) ? 's' : null;
function nounAfter(t, j){ while(j < t.length && ADJ.has(t[j])) j++; return { w: t[j], j }; }
function errors(text){
  const errs = [];
  String(text).replace(/[‘’]/g, "'").trim().split(/(?<=[.?!])\s+/).forEach(sn => errors1(sn, errs));
  return errs;
}
function errors1(sentence, errs){
  const E = m => errs.push(sentence + ' -> ' + m);
  const raw = sentence; const question = /\?$/.test(raw), full = /[.?!]$/.test(raw);
  const t = raw.toLowerCase().replace(/[.,!?]/g, ' ').split(/\s+/).filter(Boolean);
  const negative = t.some(x => x === 'not' || /n't$/.test(x) || x === 'never');
  const flex = ['very', 'too', 'so'];
  t.forEach((x, i) => {
    const prev = t[i - 1], next = t[i + 1];
    if(x === 'many'){
      if(next === undefined){ if(prev !== 'not' && prev !== 'how') E('many sin la cosa'); return; }
      const n = nounAfter(t, i + 1); if(cls(n.w) !== 'p') E('many va con un plural que se cuenta, no con ' + n.w);
    }
    if(prev === 'how' && x === 'much' && (next === 'is' || next === 'are')){
      const d = t[i + 2], n = nounAfter(t, i + 3).w, c = cls(n);
      if(next === 'are' && (d === 'this' || d === 'that' || c === 's' || c === 'u')) E('how much are con una sola cosa');
      if(next === 'is' && (d === 'these' || d === 'those' || c === 'p')) E('how much is con varias cosas');
    }
    if(x === 'much'){
      if(flex.indexOf(prev) !== -1) return;
      if(next === undefined){ if(prev !== 'not' && prev !== 'how') E('much sin la cosa'); return; }
      if(prev === 'how' && ['is', 'are', 'does', 'do'].indexOf(next) !== -1) return;   // precio o pregunta con do
      const n = nounAfter(t, i + 1); if(cls(n.w) !== 'u') E('much va con algo que no se cuenta, no con ' + n.w);
      if(prev !== 'how' && !negative && !question && full) E('much en una frase afirmativa (se usa a lot of)');
    }
    if(x === 'lot'){
      if(prev !== 'a') E('lot sin a');
      if(next === 'of'){ const n = nounAfter(t, i + 2); const c = cls(n.w); if(c !== 'u' && c !== 'p') E('a lot of va con incontable o plural, no con ' + n.w); }
      else if(next !== undefined && cls(nounAfter(t, i + 1).w)) E('a lot antes de la cosa: falta of');
    }
    if(x === 'a' || x === 'an'){ const n = nounAfter(t, i + 1); const c = cls(n.w); if(c === 'u' || c === 'p') E(x + ' con ' + n.w); }
    if(NUM.has(x) && next !== undefined && next !== 'or'){ const n = nounAfter(t, i + 1); if(cls(n.w) !== 'p') E(x + ' necesita un plural registrado, no ' + n.w); }
    if(/s$/.test(x) && (U.has(x.replace(/e?s$/, '')) || U.has(x.slice(0, -1))) && !P.has(x) && !U.has(x) && (NUM.has(prev) || ['many', 'much', 'of', 'the', 'my', 'an', 'a', 'some', 'have', 'need', 'buy'].indexOf(prev) !== -1)) E('incontable con -s: ' + x);
    // concordancia: (det | a lot of) N verbo
    if(['is', 'are', 'was', 'were', 'am', 'be'].indexOf(x) !== -1 && i >= 2){
      const n = t[i - 1], d = t[i - 2], c = cls(n);
      const subj = ['the', 'my', 'your', 'this', 'that', 'these', 'those'].indexOf(d) !== -1 || (d === 'of' && t[i - 3] === 'lot');
      if(subj && c){
        if(x === 'am' || x === 'be') E(n + ' ' + x);
        else if((c === 'u' || c === 's') && (x === 'are' || x === 'were')) E(n + ' va con is, no ' + x);
        else if(c === 'p' && (x === 'is' || x === 'was')) E(n + ' va con are, no ' + x);
      }
    }
    if(x === 'be' && i > 0 && ['will', 'can', 'to', 'must', 'should'].indexOf(prev) === -1) E('be sin modal');
    // there is / there are (y en pregunta: is there / are there)
    const thereVerb = (x === 'there' && ['is', "isn't", 'are', "aren't", 'was', 'were'].indexOf(next) !== -1) ? next : (x === 'there' && ['is', "isn't", 'are', "aren't"].indexOf(prev) !== -1 ? prev : null);
    if(thereVerb){
      let j = thereVerb === next ? i + 2 : i + 1; if(t[j] === 'a' && t[j + 1] === 'lot' && t[j + 2] === 'of') j += 3; else if(t[j] === 'much' || t[j] === 'many') j += 1;
      const n = nounAfter(t, j), c = cls(n.w);
      if(/^(is|isn't|was)$/.test(thereVerb) && c === 'p') E('there is con plural ' + n.w);
      if(/^(are|aren't|were)$/.test(thereVerb) && (c === 'u' || c === 's')) E('there are con ' + n.w);
    }
    if(x === 'there' && (next === "don't" || next === "doesn't")) E('there no va con do');
    if((x === 'does' && ['we', 'they', 'you', 'i'].indexOf(next) !== -1) || (x === 'do' && ['he', 'she', 'it'].indexOf(next) !== -1)) E(x + ' ' + next);
    if((x === 'are' || x === 'is') && ['we', 'you', 'they', 'i'].indexOf(next) !== -1 && VBASE.has(t[i + 2])) E(x + ' ' + next + ' ' + t[i + 2]);
    if(P.has(x) && VS.has(next) && t[0] !== 'the' && cls(x) === 'p') E(x + ' ' + next);
    if(x === 'living' && ['am', 'is', 'are'].indexOf(prev) === -1) E('living sin am/is/are');
    if(x === 'lot' && prev === 'how') E('how lot');
  });
  if(/^how (much|many)( \w+)? (do|does)\b/.test(t.join(' ')) && !t.slice(t.indexOf('do') >= 0 ? t.indexOf('do') : t.indexOf('does')).some(w => VBASE.has(w))) E('pregunta con do sin verbo');
}
const ok = s => errors(s).length === 0;

(async () => {
  console.log('Curso MUCH / MANY (Etapa 4)');
  E4.pruebas(K, test, {
    topics: ['cont', 'mm', 'lot', 'how', 'rep'],
    writeOk: ['I drink a lot of coffee every day.', "I don't have many shoes at home.", 'We eat a lot of rice here.'],
    writeBad: ['I like pizza.', 'a lot of', 'I have a lot.', 'much water']
  });
  await test('el oráculo detecta los errores típicos (control del propio oráculo)', () => {
    ["We don't have much chairs.", 'I have much work.', 'She has many money.', 'How much books do you have?', 'I need an information.', 'I need informations.', 'There is many people.', 'There are much milk.',
     'They have a lot dogs.', 'I have three homeworks.', 'The water are cold.', 'The apples is fresh.', 'How many peoples are coming?', 'I have two moneys.', 'How much are this hat?', 'How much is the shoes?',
     'How many people lives here?', 'How much pasta does we need?', 'She studies a lot of.', 'There aren\'t much stores open.', 'I have three son.', 'Is there many milk?', 'We have a advice.', 'How lot chairs?']
      .forEach(s => assert(!ok(s), 'debio fallar: ' + s));
    ["We don't have many chairs.", 'I have a lot of work.', 'She has a lot of money.', 'How many books do you have?', 'I need information.', 'There are a lot of people.', 'Is there much milk?', 'They have a lot of dogs.',
     'How much are the shoes?', 'How much is this hat?', 'How many people live here?', 'How much pasta do we need?', 'She studies a lot.', 'I like it a lot.', 'Thank you very much.', 'I need a piece of advice.', 'Not many.']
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
  const CLASIF = { 'l1-a1': 'u', 'x-c1': 's', 'e-c1': 'u', 'e-c2': 's' };
  const CONTEXTO = { 'l5-a4': 'Not many.', 'e-h5': 'Not much.', 'e-r5': 'A lot.' };
  await test('una sola respuesta correcta: en cada pregunta de elegir, solo una opción cumple la gramática (o la clasificación contable / incontable)', () => {
    const bad = [];
    const items = K.acts.concat(K.practice).filter(a => a.type === 'choice').map(a => ({ id: a.id, q: a.q, options: a.options, correct: a.options[a.answer] }))
      .concat(K.EXAM.filter(b => b.type === 'choice').map(b => ({ id: b.id, q: b.public.q, options: b.public.options, correct: b.answer.correct })));
    assert.strictEqual(items.length, 20 + 15 + 30);
    items.forEach(it => {
      if(CLASIF[it.id]){ const good = it.options.filter(o => cls(o) === CLASIF[it.id] || (CLASIF[it.id] === 's' && cls(o) === 's')); if(good.length !== 1 || good[0] !== it.correct) bad.push(it.id + ' clasificacion'); if(!it.options.every(o => cls(o))) bad.push(it.id + ' palabra sin registrar'); return; }
      if(CONTEXTO[it.id]){ if(it.correct !== CONTEXTO[it.id]) bad.push(it.id + ' contexto'); return; }
      const texts = it.options.map(o => E4.isEnglishLine(o) ? o : E4.holeSentence(it.q, o));
      if(texts.some(x => !x)) { bad.push(it.id + ' sin frase'); return; }
      const good = texts.filter(ok); if(good.length !== 1) bad.push(it.id + ' correctas=' + good.length + ' ' + JSON.stringify(texts));
      else if(it.options[texts.indexOf(good[0])] !== it.correct) bad.push(it.id + ' la correcta no coincide');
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
    assert.deepStrictEqual(bad, []);
  });
  await test('sustantivos de los ejemplos bien clasificados: lo incontable nunca aparece con número, a/an ni -s en las frases correctas', () => {
    const all = E4.allCorrectSentences(K).map(x => x[1].toLowerCase());
    U.forEach(u => all.forEach(t => { assert(!new RegExp('\\b(an?|two|three|four|five|six|many)\\s+' + u + '\\b').test(t), u + ' en: ' + t); }));
  });
  await E4.servidor('much-many', test);
  console.log('\n' + passed + ' pruebas ok' + (failed ? ', ' + failed + ' FALLARON' : '')); process.exit(failed ? 1 : 0);
})();
