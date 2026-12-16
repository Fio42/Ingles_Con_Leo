#!/usr/bin/env node
/* Curso 18 PRESENTE PERFECTO (Etapa 6, miembros, APAGADO hasta que Leo lo apruebe): contenido, gramatica, audio, guion,
   apagado y servidor.  Corre con:  node tools/tests/academia-presente-perfecto.test.js
   (PGlite para la parte del servidor: NODE_PATH=... o LEO_PGLITE_DIR=<carpeta con node_modules/@electric-sql/pglite>)
   Antes de encender el curso: LEO_AUDIO_COMPLETO=1 node tools/tests/academia-presente-perfecto.test.js (exige todos los mp3). */
const assert = require('assert');
const E = require('./academia-etapa5-comun.js');
const K = E.cargar('presente-perfecto');
if(!K){ require('./omitir.js')('omitida: falta private/contenido/presente-perfecto.json (contenido privado, no esta en git)'); process.exit(0); }
let passed = 0, failed = 0;
async function test(n, f){ try{ await f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.error('FALLA ' + n + '\n  ' + String(e.stack || e.message).split('\n').slice(0, 9).join('\n  ')); } }

/* ---- Oraculo de forma: diccionario cerrado escrito a mano, independiente del contenido ----
   Have va con I, you, we, they y un sujeto plural; has con he, she, it y un sujeto singular.
   Despues de have / has auxiliar (y de not, never, ever, just, already o del sujeto en la pregunta) va un participio:
   un pasado que no es participio (went, ate, saw), un verbo base o con -s es un error.
   El presente perfecto no va con un momento terminado (yesterday, ago, last, in 2019, when I was...).
   Since va con un punto de partida (since 2019) y for con una duracion (for two years), no al reves. Did no va con participio. */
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
const PART = new Set(W('been gone seen eaten done taken written spoken broken driven drunk forgotten known ridden stolen sung swum woken worn won lost met heard had made found bought sold sent paid built fed left read fought got come run put cut hurt given begun flown fallen chosen'));
const PASTONLY = new Set(W('went ate saw did took wrote spoke broke drove drank forgot knew rode stole sang swam woke wore was were began ran came gave flew fell chose'));
const BASE = new Set(W('end rain arrive try start finish be go eat see do take write speak break drive drink forget know ride steal sing swim wake wear begin give fly fall choose lose meet hear make find buy sell send pay build feed leave fight get visit live work finish travel play watch cook clean call move start arrive open close change study try climb order pack book fix paint decide marry'));
const S3 = new Set(W('works lives knows teaches goes eats sees does takes writes speaks breaks drives drinks knows has gets lives works visits plays watches finishes travels'));
const ADV = new Set(W('not never ever just already always still recently'));
const SING = new Set(W('he she it someone everyone nobody brother sister dad mom boss team neighbor friend cousin teacher plumber baby dog cat price flight train bus store package ana pedro singer bridge city'));
const PLUR = new Set(W('i you we they parents friends cousins kids grandparents guests people prices neighbors'));
const MONTHS = new Set(W('january february march april may june july august september october november december monday tuesday wednesday thursday friday saturday sunday'));
const NUM = new Set(W('a an one two three four five six seven eight nine ten twenty many few several'));
const UNIT = new Set(W('year years month months week weeks day days hour hours minute minutes time'));
const IRR = new Set(W('read buy eat go see do take write speak break drive drink forget know ride steal sing swim wake wear begin give fly fall choose lose meet hear make find sell send pay build feed leave fight get run come put cut'));
const BEADJ = new Set(W('tired married bored interested closed finished excited worried broken lost gone done open retired located born called named'));
const isPart = w => PART.has(w) || (/ed$/.test(w) && !PASTONLY.has(w));
function subjAfter(t, j){ if(DET.has(t[j])){ let k = j + 1; while(k < t.length && k <= j + 2 && !isPart(t[k]) && !ADV.has(t[k]) && !BASE.has(t[k]) && !PASTONLY.has(t[k])) k++; return [t[k - 1], k]; } return [t[j], j + 1]; }
function clauseErrors(c, E1){
  if(c.indexOf('already') !== -1 && c.indexOf('not') !== -1 && c.indexOf('not') < c.indexOf('already')) E1('already en negativo (va yet)');
  const aux = c.some((w, k) => (w === 'have' || w === 'has' || w === "'s") && (isPart(c[k + 1] || '') || (ADV.has(c[k + 1] || '') && isPart(c[k + 2] || ''))));
  if(c.indexOf('since') !== -1 && !aux && c.slice(0, c.indexOf('since')).some((w, k, a) => S3.has(w) || w === 'am' || w === 'is' || w === 'are' || (['i', 'you', 'we', 'they'].indexOf(a[k - 1]) !== -1 && (BASE.has(w) || w === 'have'))))
    E1('since con presente simple o continuo (va el presente perfecto)');
  const si = c.indexOf('since'); const t = si === -1 ? c : c.slice(0, si); let pp = false;   // since last summer: punto de partida, no un momento terminado
  t.forEach((x, i) => { if((x === 'have' || x === 'has' || x === "'s") && t[i + 1] && (isPart(t[i + 1]) || (ADV.has(t[i + 1]) && t[i + 2] && isPart(t[i + 2])) || (WH.has(t[0]) && t.length > i + 2))) pp = true; });
  if(!pp) return;
  if(t.indexOf('yesterday') !== -1 || t.indexOf('ago') !== -1 || (t.indexOf('last') !== -1 && UNIT.has(t[t.indexOf('last') + 1]) || /\blast (night|summer|monday|friday|sunday|weekend|month|year|week)\b/.test(t.join(' '))) || /\bin (19|20)\d\d\b/.test(t.join(' ')) || /\bwhen (i|you|he|she|we|they) (was|were)\b/.test(t.join(' ')) || /\bon (monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/.test(t.join(' ')))
    E1('presente perfecto con un momento terminado');
}
function errors1(sentence, errs){
  const E1 = m => errs.push(sentence + ' -> ' + m);
  const t = expand(sentence); const q0 = WH.has(t[0]) ? 1 : (t[0] === 'how' && t[1] === 'long' ? 2 : 0); const pregunta = /\?\s*$/.test(sentence);
  const q = (t[0] === 'how' && (t[1] === 'long' || t[1] === 'many' || t[1] === 'much')) ? (t[1] === 'long' ? 2 : 3) : q0;
  t.forEach((x, i) => {
    const prev = t[i - 1];
    if(x === 'have' || x === 'has' || x === "'s"){
      if(x !== "'s" && t[i + 1] === 'no' && t[i + 2] && isPart(t[i + 2])) E1('have no + participio (va not o never)');
      if(t[i + 1] === 'to') return;
      let subj, j;
      if(i === q && pregunta){ [subj, j] = subjAfter(t, i + 1); } else { subj = prev; j = i + 1; }
      const j0 = j; while(j < t.length && ADV.has(t[j])) j++;
      if(j > j0 && x !== "'s" && t[j] && !isPart(t[j]) && t[j] !== 'to' && t[j] !== 'got') E1(x + ' + ' + t[j - 1] + ' + ' + t[j] + ': falta el participio');
      const v = t[j]; const verbo = v && (isPart(v) || PASTONLY.has(v) || BASE.has(v) || S3.has(v) || /ing$/.test(v));
      if(!verbo) return;   // have como verbo principal (have a car, have lunch)
      if(x === "'s" && !isPart(v)) return;   // he's = he is
      if(x !== "'s"){ const want = PLUR.has(subj) ? 'have' : SING.has(subj) ? 'has' : null; if(want && want !== x) E1(subj + ' con ' + x); }
      if(PASTONLY.has(v)) E1(x + ' + pasado que no es participio: ' + v);
      else if(!isPart(v) && BASE.has(v)) E1(x + ' + verbo base ' + v);
      else if(S3.has(v)) E1(x + ' + verbo con -s ' + v);
      else if(/ing$/.test(v) && v !== 'working') E1(x + ' + -ing ' + v);
    }
    if(x === 'did'){
      let j = i + 1; if(i === q && pregunta) j = subjAfter(t, j)[1]; else if(t[j] === 'not') j++; while(j < t.length && ADV.has(t[j])) j++;
      const v = t[j]; if(v && (PASTONLY.has(v) || (PART.has(v) && !BASE.has(v)) || (/ed$/.test(v)))) E1('did + ' + v);
    }
    if((x === 'am' || x === 'is' || x === 'are') && t[i + 1] && isPart(t[i + 1]) && t[i + 2] && !/^(with|of|in|at|about|to|by|from|for|now|today|since|already|yet)$/.test(t[i + 2])) E1(x + ' + participio ' + t[i + 1] + ' (va have / has)');
    if(x === 'ever' && t.length > 2 && !pregunta && t.indexOf('not') === -1 && t.indexOf('never') === -1 && t.indexOf('if') === -1 && !t.some(w => w === 'best' || w === 'first' || w === 'only' || /est$/.test(w))) E1('ever en una afirmación (va never o una pregunta)');
    if(i === 0 && pregunta && WH.has(x) && ['i', 'you', 'he', 'she', 'it', 'we', 'they'].indexOf(t[q]) !== -1) E1('orden de la pregunta: have / has va antes de la persona');
    if(x === 'when' && i === 0 && pregunta && (t[1] === 'have' || t[1] === 'has')) E1('when pide un momento: va el pasado simple');
    if(/[^aeiou]yed$/.test(x)) E1('participio mal escrito ' + x);
    if(x === 'for' && (t[i + 1] === 'this' || t[i + 1] === 'yesterday' || t[i + 1] === 'last')) E1('for con un punto de partida (va since)');
    if(x === 'ago' && !UNIT.has(prev)) E1('ago va después de una cantidad de tiempo');
    if(x === 'from' && NUM.has(t[i + 1]) && UNIT.has(t[i + 2])) E1('from con una duración (va for)');
    if(x === 'not' && t.indexOf('never') !== -1) E1('doble negación: not y never');
    if(x === 'just' && i === t.length - 1) E1('just va antes del participio');
    if(x === 'yet' && (t[i - 1] === 'have' || t[i - 1] === 'has')) E1('yet va al final');
    if(x === 'yet' && !pregunta && t.indexOf('not') === -1) E1('yet en una afirmación (va already)');
    if(/ed$/.test(x) && IRR.has(x.slice(0, -2)) || /ed$/.test(x) && IRR.has(x.slice(0, -1))) E1('participio inventado ' + x);
    if(x === 'since' && NUM.has(t[i + 1]) && UNIT.has(t[i + 2])) E1('since con una duración (va for)');
    if(x === 'since' && UNIT.has(t[i + 1])) E1('since con una duración (va for)');
    if(x === 'for' && (/^(19|20)\d\d$/.test(t[i + 1] || '') || MONTHS.has(t[i + 1]) || (t[i + 1] === 'last' && false))) E1('for con un punto de partida (va since)');
  });
  String(sentence).replace(/[‘’]/g, "'").split(/,|;|\bbut\b|\band\b|\bbecause\b/i).forEach(c => clauseErrors(expand(c), E1));
}
const ok = s => errors(s).length === 0;

/* Been o gone: la gramatica permite las dos; decide el contexto (si la persona volvio o no), revisado a mano. */
const CONTEXTO = { 'e-e5': null, 'x-e4': null };

(async () => {
  console.log('Curso PRESENTE PERFECTO (Etapa 6)');
  E.pruebas(K, test, {
    tema: 'present-perfect-vs-past',
    topics: ['form', 'ever', 'just', 'since', 'past'],
    writeOk: ['I have never seen the ocean.', 'She has visited Mexico twice.', "I haven't eaten sushi."],
    writeBad: ['I saw the ocean.', 'have', 'I have a car.', 'seen']
  });
  await test('el oráculo detecta los errores típicos (control del propio oráculo)', () => {
    ['I have went to Cusco.', 'She have finished her homework.', 'They has lived here for years.', 'I have saw that movie.', 'He has eat sushi.', 'I have seen him yesterday.',
     'We have visited Lima in 2019.', 'She has arrived two days ago.', 'I have lived here since two years.', 'I have worked here for 2020.', 'Did you seen the news?', 'Have she ever been to Japan?',
     'Has you finished?', 'I have lost my keys last night.', 'He has wrote the report.', 'My sister have finished college.', 'She is traveled a lot.', 'I have ever been to Europe.', 'I have no been to Europe.', 'My sister is finished college.', "I haven't never tried it.", 'We have yet ordered the food.', "I haven't read the message already.", "I haven't read the message just.", 'I have known him from ten years.', 'She works here since October.', 'She is working here since October.', 'I know her since we were kids.', 'They have just buyed a new sofa.', 'How long you have studied English?', 'When has your flight arrive?', 'When has your flight arrived?', 'I have never tryed Colombian coffee.', 'The meeting has just end.', 'It has rained for this morning.', 'It has rained ago this morning.', 'He is my neighbor since 2010.', 'I have this car since 2019.', 'I have never miss a flight.', "I haven't readed your message yet."]
      .forEach(s => assert(!ok(s), 'debio fallar: ' + s));
    ['I have been to Cusco.', 'She has finished her homework.', 'They have lived here since 2019.', "I've never seen the ocean.", 'Have you ever ridden a horse?', 'I saw him yesterday.',
     'We visited Lima in 2019.', 'How long have you lived here?', "He hasn't arrived yet.", 'I have a car.', 'I have to work.', 'Did you see the news?', "She's a nurse.", "He's just left.", 'They have lived in that apartment since last summer.', 'The store is closed.', 'It is the best movie I have ever seen.', 'My sister has finished college.', "I haven't read the message yet.", 'We have already ordered the food.', "He's been sick since Friday.", "Don't worry, I have already fed the dog.", 'How long have you studied English?', 'When did your flight arrive?', 'It has rained since this morning.']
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
  await test('una sola respuesta correcta: en cada pregunta de elegir, solo una opción cumple la gramática (been o gone, revisado a mano)', () => {
    const bad = [];
    const items = K.acts.concat(K.practice).filter(a => a.type === 'choice').map(a => ({ id: a.id, q: a.q, options: a.options, correct: a.options[a.answer] }))
      .concat(K.EXAM.filter(b => b.type === 'choice').map(b => ({ id: b.id, q: b.public.q, options: b.public.options, correct: b.answer.correct })));
    assert.strictEqual(items.length, 20 + 15 + 30);
    items.forEach(it => {
      if(it.id in CONTEXTO){ if(!/\b(been|gone)\b/.test(it.correct + ' ' + it.q)) bad.push(it.id + ' contexto'); return; }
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
  await test('honestidad: ninguna pregunta pide elegir entre el pasado simple y el presente perfecto cuando en inglés de EE. UU. sirven los dos (already, yet, ever, just sin un momento terminado)', () => {
    const bad = [];
    K.acts.concat(K.practice).filter(a => a.type === 'choice').map(a => ({ id: a.id, q: a.q, o: a.options })).concat(K.EXAM.filter(b => b.type === 'choice').map(b => ({ id: b.id, q: b.public.q, o: b.public.options })))
      .forEach(it => { const ts = it.o.map(o => E.isEnglishLine(o) ? o : E.holeSentence(it.q, o)).filter(Boolean);
        const pp = ts.filter(x => ok(x) && /\b(have|has|'ve)\b/i.test(x)), ps = ts.filter(x => ok(x) && !/\b(have|has|'ve)\b/i.test(x));
        if(pp.length && ps.length && ts.some(x => /\b(already|yet|ever|just)\b/i.test(x))) bad.push(it.id); });
    assert.deepStrictEqual(bad, []);
    const txt = K.lessons.map(l => l.screens.map(s => JSON.stringify(s)).join(' ')).join(' ');
    assert(/Estados Unidos|EE\. ?UU\./.test(txt), 'el curso avisa que en EE. UU. el pasado simple también se usa con already / yet');
  });
  await E.servidor('presente-perfecto', test);
  console.log('\n' + passed + ' pruebas ok' + (failed ? ', ' + failed + ' FALLARON' : '')); process.exit(failed ? 1 : 0);
})();
