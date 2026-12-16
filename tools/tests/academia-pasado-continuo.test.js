#!/usr/bin/env node
/* Curso 17 PASADO CONTINUO (Etapa 6, miembros, APAGADO hasta que Leo lo apruebe): contenido, gramatica, audio, guion,
   apagado y servidor.  Corre con:  node tools/tests/academia-pasado-continuo.test.js
   (PGlite para la parte del servidor: NODE_PATH=... o LEO_PGLITE_DIR=<carpeta con node_modules/@electric-sql/pglite>)
   Antes de encender el curso: LEO_AUDIO_COMPLETO=1 node tools/tests/academia-pasado-continuo.test.js (exige todos los mp3). */
const assert = require('assert');
const E = require('./academia-etapa5-comun.js');
const K = E.cargar('pasado-continuo');
if(!K){ require('./omitir.js')('omitida: falta private/contenido/pasado-continuo.json (contenido privado, no esta en git)'); process.exit(0); }
let passed = 0, failed = 0;
async function test(n, f){ try{ await f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.error('FALLA ' + n + '\n  ' + String(e.stack || e.message).split('\n').slice(0, 9).join('\n  ')); } }

/* ---- Oraculo de forma: diccionario cerrado escrito a mano, independiente del contenido ----
   Was va con I, he, she, it y un sujeto singular; were con you, we, they y un sujeto plural.
   Despues de was / were (y de not, de un adverbio o del sujeto en la pregunta), si viene un verbo tiene que ser -ing:
   un verbo base, en pasado o con -s es un error, y un verbo de estado (know, want, need, like...) con -ing tambien.
   Un sujeto seguido de un verbo con -ing sin was / were es un error. Did no va con -ing ni con un verbo en pasado. */
const W = s => s.split(/\s+/);
const WH = new Set(W('what where when who how why which'));
const DET = new Set(W('the a an my your his her our their this that these those'));
function expand(sentence){
  const t0 = String(sentence).replace(/[‘’]/g, "'").toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[.,!?¿¡]/g, ' ').split(/\s+/).filter(Boolean); const t = [];
  t0.forEach(x => {
    let m;
    if(x === "won't"){ t.push('will', 'not'); } else if(x === "can't"){ t.push('can', 'not'); } else if(x === "i'm"){ t.push('i', 'am'); }
    else if((m = /^([a-z]+)n't$/.exec(x))){ t.push(m[1], 'not'); }
    else if((m = /^([a-z]+)'ve$/.exec(x))){ t.push(m[1], 'have'); }
    else if((m = /^([a-z]+)'re$/.exec(x))){ t.push(m[1], 'are'); }
    else if((m = /^([a-z]+)'ll$/.exec(x))){ t.push(m[1], 'will'); }
    else if((m = /^([a-z]+)'s$/.exec(x)) && ['he', 'she', 'it', 'that', 'there', 'what', 'who', 'where', 'here'].indexOf(m[1]) !== -1){ t.push(m[1], "'s"); }
    else t.push(x);
  });
  return t;
}
function errors(text){ const errs = []; String(text).replace(/[‘’]/g, "'").trim().split(/(?<=[.?!])\s+/).forEach(sn => errors1(sn, errs)); return errs; }
const BASE = new Set(W('ring exercise water bark blow shine sing dance knit draw cross jog paint chase rise begin happen shout be go come eat play cook sleep work study read watch run walk drive talk wait write rain snow call see do make take have get listen dance swim sit fix help cry laugh wash paint clean leave open close start stop arrive buy sell use look carry wear move visit shop skate jog smile chase rise answer knock text drop trip burn break fall cut hurt know want need like love believe understand own prefer'));
const PAST = new Set(W('went came ate played cooked slept worked studied watched ran walked drove talked waited wrote rained snowed called saw did made took had got listened danced swam sat fixed helped cried laughed washed painted cleaned left opened closed started stopped arrived bought sold used looked carried wore moved visited knocked texted dropped tripped burned broke fell knew wanted needed liked loved rang woke began met missed turned ended'));
const S3 = new Set(W('goes comes eats plays cooks sleeps works studies reads watches runs walks drives talks waits writes rains snows calls sees does makes takes has gets'));
const STATIVE = new Set(W('know want need like love believe understand own prefer'));
const ADV = new Set(W('not never still just really always also already'));
const NOT_ING = new Set(W('morning evening building nothing something anything everything ceiling king ring thing spring'));
const SING = new Set(W('i he she it that this someone everyone everybody nobody sister brother dad mom baby dog cat teacher manager sun wind phone uncle cousin daughter roommate grandmother friend clown bell doorbell alarm printer power girl client'));
const PLUR = new Set(W('you we they friends kids birds parents neighbors people students dogs brothers cousins grandparents guests girls children lights streets doors shops'));
const ing = w => /ing$/.test(w) && w.length > 4 && !NOT_ING.has(w);
function subjAfter(t, j){ if(DET.has(t[j])){ let k = j + 1; while(k < t.length && k <= j + 2 && !ing(t[k]) && !ADV.has(t[k])) k++; return [t[k - 1], k]; } return [t[j], j + 1]; }
function errors1(sentence, errs){
  const E1 = m => errs.push(sentence + ' -> ' + m);
  const t = expand(sentence); const q0 = WH.has(t[0]) ? 1 : 0; const pregunta = /\?\s*$/.test(sentence);
  if(pregunta && WH.has(t[0]) && (t[1] === 'i' || t[1] === 'you' || t[1] === 'he' || t[1] === 'she' || t[1] === 'it' || t[1] === 'we' || t[1] === 'they' || DET.has(t[1]))) E1('orden de la pregunta: was / were va antes de la persona');
  t.forEach((x, i) => {
    const prev = t[i - 1], next = t[i + 1];
    if(x === 'was' || x === 'were'){
      let subj, j;
      if(i === q0 && pregunta && i + 1 < t.length){ [subj, j] = subjAfter(t, i + 1); }
      else { subj = prev; j = i + 1; if(t[i - 2] === 'and' && prev === 'i') subj = 'they'; }   // My brother and I were: sujeto plural
      const want = (subj === 'i' || SING.has(subj)) ? 'was' : PLUR.has(subj) ? 'were' : null;
      if(want && want !== x && !(subj === 'you' && x === 'were')) E1(subj + ' con ' + x);
      while(j < t.length && ADV.has(t[j])) j++;
      const v = t[j];
      if(v === undefined) return;
      if(BASE.has(v) && v !== 'be') E1(x + ' + verbo base ' + v);
      else if(PAST.has(v)) E1(x + ' + verbo en pasado ' + v);
      else if(S3.has(v)) E1(x + ' + verbo con -s ' + v);
      else if(ing(v) && (STATIVE.has(v.slice(0, -3)) || STATIVE.has(v.slice(0, -3) + 'e'))) E1('verbo de estado en continuo: ' + v);
    }
    // nombre con determinante + verbo con -ing sin was / were, o + verbo base en singular (the alarm going off, the alarm go off)
    if(DET.has(prev) && next && ing(next) && !(t[q0] === 'was' || t[q0] === 'were') && ['the', 'a', 'an', 'my', 'your', 'his', 'her', 'our', 'their'].indexOf(prev) !== -1 && !/s$/.test(x)) E1(x + ' ' + next + ' sin was / were');
    if(DET.has(prev) && next && BASE.has(next) && !/s$/.test(x) && !PLUR.has(x) && ['the', 'a', 'an', 'my', 'your', 'his', 'her'].indexOf(prev) !== -1 && t.some(w => w === 'was' || w === 'were')) E1(x + ' + verbo base ' + next);
    // he / she / it + verbo base sin did, to o un modal: falta -s o el pasado (he arrive, it start)
    if(['he', 'she', 'it'].indexOf(x) !== -1 && next && BASE.has(next) && next !== 'be' && ['did', 'not', 'to', 'will', 'can', 'could', 'would', 'should', 'must', 'might', 'does'].indexOf(prev) === -1 && !(t[q0] === 'did' && pregunta)) E1(x + ' + verbo base ' + next);
    if(x === 'did'){
      let j = i + 1; if(i === q0 && pregunta) j = subjAfter(t, j)[1]; while(j < t.length && ADV.has(t[j])) j++;
      if(t[j] && ing(t[j])) E1('did con -ing'); else if(t[j] && PAST.has(t[j])) E1('did con verbo en pasado ' + t[j]); else if(t[j] === 'was' || t[j] === 'were') E1('did con ' + t[j]);
    }
    if((SING.has(x) || PLUR.has(x)) && x !== 'that' && x !== 'this' && next && ing(next) && BASE.has(next.replace(/ing$/, '')) !== undefined){
      const okBe = ['was', 'were', 'am', 'is', 'are', 'be', 'been'].indexOf(prev) !== -1 || ((t[q0] === 'was' || t[q0] === 'were' || t[q0] === 'is' || t[q0] === 'are') && pregunta);
      const verbo = true;   // cualquier palabra con -ing despues del sujeto es un verbo aqui (NOT_ING quita morning, building...)
      if(verbo && !okBe) E1(x + ' ' + next + ' sin was / were');
    }
  });
}
const ok = s => errors(s).length === 0;

/* Respuestas cortas: la opcion correcta depende de la pregunta (were -> weren't), revisado a mano. */
const CONTEXTO = { 'e-n5': "No, they weren't.", 'e-r4': 'Yes, he was.' };

(async () => {
  console.log('Curso PASADO CONTINUO (Etapa 6)');
  E.pruebas(K, test, {
    tema: 'pasado-continuo',
    topics: ['form', 'neg', 'mom', 'wh', 'rep'],
    writeOk: ['Yesterday at six, I was cooking dinner.', 'At nine my brothers were playing soccer.', "I wasn't sleeping at midnight, I was reading."],
    writeBad: ['I cooked dinner.', 'was', 'I am cooking dinner.', 'cooking']
  });
  await test('el oráculo detecta los errores típicos (control del propio oráculo)', () => {
    ['I were studying in my room.', 'They was playing in the yard.', 'She was cook pasta.', 'We were watched a movie.', 'He was works at night.', 'I studying when you called.', 'My brother and I was playing.', 'What they were eating?', 'Where she was going?', 'Did she was crying?', "I didn't was listening.", 'I was reading when he arrive.', 'It start to rain.', 'While I watering the plants, it began to rain.', 'Yesterday at six I was exercise.', 'I was sleeping when the alarm going off.', 'I was sleeping when the alarm go off.',
     'Was you sleeping?', 'Were she crying?', 'They was not working.', 'What was they doing?', 'Did you sleeping?', 'I was knowing her name.', 'She was wanting a new bike.', 'My friends was dancing.']
      .forEach(s => assert(!ok(s), 'debio fallar: ' + s));
    ['I was studying in my room.', 'They were playing in the yard.', "We weren't expecting you!", 'Was it raining when you left?', 'Yes, I was.', "No, it wasn't.", 'What were you doing at ten?',
     'I knew her name.', 'While I was cooking, the doorbell rang.', 'The streets were empty and it was getting dark.', 'Were you driving at that time?', 'My brother and I were building a sandcastle.']
      .forEach(s => assert(ok(s), 'debio pasar: ' + s + ' ' + errors(s).join('; ')));
  });
  await test('nunca se enseña una estructura incorrecta: toda frase correcta del curso (pantallas, ejercicios, práctica y examen) pasa el oráculo', () => {
    const bad = []; const all = E.allCorrectSentences(K).map(x => x[1]).filter(t => /[a-z]/.test(t));
    assert(all.length > 200, 'frases analizadas: ' + all.length);
    all.forEach(t => errors(t).forEach(e => bad.push(e))); assert.deepStrictEqual(bad, []);
    K.lessons.forEach(l => l.screens.forEach(s => {
      if(s.compare) assert(!ok(s.compare.wrong), 'compare.wrong parece correcta: ' + s.compare.wrong);
      if(s.table && s.table.head[0] === 'Incorrecto') s.table.rows.forEach(r => { assert(/^Mal: /.test(r[0])); assert(!ok(r[0].replace(/^Mal: /, '')), 'incorrecta parece correcta: ' + r[0]); });
    }));
  });
  await test('una sola respuesta correcta: en cada pregunta de elegir, solo una opción cumple la gramática ', () => {
    const bad = [];
    const items = K.acts.concat(K.practice).filter(a => a.type === 'choice').map(a => ({ id: a.id, q: a.q, options: a.options, correct: a.options[a.answer] }))
      .concat(K.EXAM.filter(b => b.type === 'choice').map(b => ({ id: b.id, q: b.public.q, options: b.public.options, correct: b.answer.correct })));
    assert.strictEqual(items.length, 20 + 15 + 30);
    items.forEach(it => {
      if(CONTEXTO[it.id]){ if(it.correct !== CONTEXTO[it.id]) bad.push(it.id + ' contexto'); return; }
      const texts = it.options.map(o => E.isEnglishLine(o) ? o : E.holeSentence(it.q, o));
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
    K.acts.concat(K.practice).filter(a => a.type === 'type').forEach(a => { if(!ok(E.fill(a.source, a.accepted[0]))) bad.push(a.id); });
    K.EXAM.filter(b => b.type === 'type').forEach(b => { if(!ok(E.fill(b.public.source, b.answer.accepted[0]))) bad.push(b.id); });
    assert.deepStrictEqual(bad, []);
  });
  await E.servidor('pasado-continuo', test);
  console.log('\n' + passed + ' pruebas ok' + (failed ? ', ' + failed + ' FALLARON' : '')); process.exit(failed ? 1 : 0);
})();
