#!/usr/bin/env node
/* Curso 15 FUTURO: will y going to (Etapa 5, miembros, APAGADO hasta que Leo lo apruebe): contenido, gramatica, audio, guion,
   apagado y servidor.  Corre con:  node tools/tests/academia-futuro.test.js
   (PGlite para la parte del servidor: NODE_PATH=... o LEO_PGLITE_DIR=<carpeta con node_modules/@electric-sql/pglite>)
   Antes de encender el curso: LEO_AUDIO_COMPLETO=1 node tools/tests/academia-futuro.test.js (exige todos los mp3). */
const assert = require('assert');
const E = require('./academia-etapa5-comun.js');
const K = E.cargar('futuro');
if(!K){ require('./omitir.js')('omitida: falta private/contenido/futuro.json (contenido privado, no esta en git)'); process.exit(0); }
let passed = 0, failed = 0;
async function test(n, f){ try{ await f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.error('FALLA ' + n + '\n  ' + String(e.stack || e.message).split('\n').slice(0, 9).join('\n  ')); } }

/* ---- Oraculo de forma: diccionario cerrado escrito a mano, independiente del contenido ----
   Despues de will / won't / 'll y despues de going to tiene que venir un verbo BASE registrado aqui.
   Un verbo con -s, en pasado, con -ing, la palabra to o una palabra desconocida en ese lugar es un error.
   Going to necesita am / is / are (o su forma corta) delante; will y going to no van juntos; will no va con do. */
const W = s => s.split(/\s+/);
const BASE = new Set(W('be work help arrive leave call send start meet rain wait come go finish study cook drive bring love take snow win get close carry open tell pay pass hold turn make explain forget agree visit travel paint move buy play stay watch sell quit plant eat rest swim drop fall clear clean cry share marry change see wear learn save talk need return lend like burn miss adopt repair repeat rent fix answer feed jump break stop check think dance sleep end try know read write give have hurt melt grow sing do drink build wake keep lose run sit stand happen remember text bake wash land believe begin cost last pass hit catch spend sign enjoy show stay'));
const NOTVERB_AFTER_BE = new Set(W('open close clear clean free ready late'));   // is open / is clean: adjetivos validos despues de be
const S3 = new Set(W('goes comes helps works calls cooks fixes fixe tells loves plays wants needs says has does leaves rains starts makes takes visits buys travels finishes knows'));
const ADV = new Set(W('not never probably definitely also still just really always soon'));
const WH = new Set(W('what where when who how why which'));
const DET = new Set(W('the a an my your his her our their this that these those'));
const SING = new Set(W('i he she it that this pedro carlos ana mom dad brother sister boss team museum baby printer dog cake ice concert train store movie bus bank meeting test shot sky road manager pizza cast doctor water phone glass neighbor aunt uncle cousin son daughter friend kitchen car plane house window door wife husband grandmother'));
const PLUR = new Set(W('you we they friends kids cousins neighbors parents prices children people students'));
const PLACE = new Set(W('school work bed church class'));
function expand(sentence){
  const t0 = String(sentence).replace(/[‘’]/g, "'").toLowerCase().replace(/[.,!?¿¡]/g, ' ').split(/\s+/).filter(Boolean); const t = [];
  t0.forEach(x => {
    let m;
    if((m = /^([a-z]+)'ll$/.exec(x))){ t.push(m[1], 'will'); }
    else if(x === "won't"){ t.push('will', 'not'); }
    else if(x === "i'm"){ t.push('i', 'am'); }
    else if((m = /^([a-z]+)'re$/.exec(x))){ t.push(m[1], 'are'); }
    else if((m = /^([a-z]+)'s$/.exec(x)) && ['he', 'she', 'it', 'that', 'there', 'what', 'who', 'here'].indexOf(m[1]) !== -1){ t.push(m[1], 'is'); }
    else if(x === "isn't"){ t.push('is', 'not'); } else if(x === "aren't"){ t.push('are', 'not'); }
    else if(x === "don't"){ t.push('do', 'not'); } else if(x === "doesn't"){ t.push('does', 'not'); } else if(x === "can't"){ t.push('can', 'not'); }
    else t.push(x);
  });
  return t;
}
function errors(text){ const errs = []; String(text).replace(/[‘’]/g, "'").trim().split(/(?<=[.?!])\s+/).forEach(sn => errors1(sn, errs)); return errs; }
function skipAdv(t, j){ while(j < t.length && ADV.has(t[j])) j++; return j; }
function subjectEnd(t, j){   // fin del sujeto en una pregunta (pronombre, nombre, o determinante + hasta 2 palabras)
  if(DET.has(t[j])){ let k = j + 1; while(k < t.length && k <= j + 2 && !BASE.has(t[k]) && t[k] !== 'going' && !S3.has(t[k]) && t[k] !== 'to') k++; return k; }
  return j + 1;
}
function errors1(sentence, errs){
  const E1 = m => errs.push(sentence + ' -> ' + m);
  if(/\bwilln't\b/i.test(sentence)) E1("willn't no existe");
  const t = expand(String(sentence).replace(/\([a-z]+\)\s*/gi, ''));
  const q0 = WH.has(t[0]) ? 1 : 0;   // pregunta con palabra wh
  t.forEach((x, i) => {
    const prev = t[i - 1], next = t[i + 1];
    if(x === 'will'){
      let j = skipAdv(t, i + 1);
      if(i === q0 && j < t.length && !BASE.has(t[j])) j = skipAdv(t, subjectEnd(t, j));   // Will you... / What will they...
      const v = t[j];
      if(v === undefined){ if(BASE.has(prev) && prev !== 'be') E1('orden: el verbo va despues de will'); return; }   // respuesta corta: Yes, I will.
      if(i === q0 && /\?\s*$/.test(sentence) && BASE.has(t[i + 1])) E1('falta el sujeto despues de will');
      if(i > 0 && BASE.has(prev) && prev !== 'be' && (i !== q0)) E1('falta el sujeto antes de will');
      if(v === 'to') E1('will to'); else if(v === 'going') E1('will y going to juntos'); else if(!BASE.has(v)) E1('despues de will va un verbo base, no ' + v);
      if((t[q0] === 'do' || t[q0] === 'does') && /\?\s*$/.test(sentence)) E1('will con do');
      if(prev === 'not' && t[i - 2] !== 'do' && t[i - 2] !== 'does') E1('not va despues de will');
      if(prev === 'do' || prev === 'does' || ((t[i - 2] === 'do' || t[i - 2] === 'does') && (SING.has(prev) || PLUR.has(prev) || prev === 'not'))) E1('will con do');
    }
    if(x === 'going'){
      if(next !== 'to'){ if(BASE.has(next) || S3.has(next)) E1('going sin to'); return; }
      const v = t[i + 2]; const lugar = v === undefined || DET.has(v) || PLACE.has(v);
      if(t.slice(0, i).some(w => w === 'do' || w === 'does' || w === 'did')) E1('going to con do');
      if(lugar) return;
      if(!BASE.has(v)) E1('despues de going to va un verbo base, no ' + v);
      let k = i - 1; while(k >= 0 && ADV.has(t[k])) k--;
      const beAntes = k >= 0 && (t[k] === 'am' || t[k] === 'is' || t[k] === 'are');
      const pregunta = (t[q0] === 'am' || t[q0] === 'is' || t[q0] === 'are');
      if(!beAntes && !pregunta) E1('going to sin am / is / are');
      if(t.slice(0, i).indexOf('will') !== -1) E1('will y going to juntos');
    }
    if(x === 'am' || x === 'is' || x === 'are'){
      // concordancia: sujeto antes (afirmativa) o despues (pregunta)
      const subj = (i === q0) ? (DET.has(next) ? t[i + 2] : next) : prev;
      const want = subj === 'i' ? 'am' : SING.has(subj) ? 'is' : PLUR.has(subj) ? 'are' : null;
      if(want && want !== x) E1(subj + ' con ' + x);
      let j = skipAdv(t, i + 1); if(i === q0) j = skipAdv(t, subjectEnd(t, j));
      if(t[j] === 'be') E1(x + ' be');
      else if(BASE.has(t[j]) && !NOTVERB_AFTER_BE.has(t[j]) && t[j] !== 'going') E1(x + ' + verbo base ' + t[j]);
      else if(S3.has(t[j])) E1(x + ' + verbo con -s ' + t[j]);
    }
    if((x === 'do' || x === 'does') && (t[skipAdv(t, i + 1)] === 'be' || (i === q0 && t[skipAdv(t, subjectEnd(t, i + 1))] === 'be'))) E1(x + ' be');
    if((x === 'do' || x === 'does') && i === q0){ const s2 = next; if(x === 'does' && PLUR.has(s2)) E1('does con ' + s2); if(x === 'do' && ['he', 'she', 'it'].indexOf(s2) !== -1) E1('do con ' + s2); }
    // sujeto + verbo en -ing o + going sin be
    if(x === 'to' && ['i', 'you', 'he', 'she', 'it', 'we', 'they'].indexOf(prev) !== -1 && BASE.has(next)) E1(prev + ' to');
    const ingVerb = w => /ing$/.test(w) && w !== 'going' && (BASE.has(w.slice(0, -3)) || BASE.has(w.slice(0, -3) + 'e') || BASE.has(w.slice(0, -4)));
    if((SING.has(x) || PLUR.has(x)) && x !== 'that' && x !== 'this' && next && (next === 'going' || ingVerb(next))) {
      const preguntaBe = (t[q0] === 'am' || t[q0] === 'is' || t[q0] === 'are');
      if(!(prev === 'am' || prev === 'is' || prev === 'are') && !preguntaBe) E1(x + ' ' + next + ' sin be');
    }
  });
}
const ok = s => errors(s).length === 0;

/* Preguntas donde la gramatica deja dos opciones posibles y decide el CONTEXTO (pista en español): se revisan a mano.
   Ninguna pide elegir entre will y going to solo por significado: la otra forma siempre esta mal escrita. */
const CONTEXTO = { 'e-w5': 'Yes, I will.', 'e-r6': "No, they won't." };

(async () => {
  console.log('Curso FUTURO (Etapa 5)');
  E.pruebas(K, test, {
    tema: 'will-going-to',
    topics: ['will', 'dec', 'go', 'comp', 'rep'],
    writeOk: ['I am going to visit my aunt in May.', "I'll call you tomorrow morning.", "We're going to travel to Cusco next year."],
    writeBad: ['I like pizza.', 'going to', 'I visited my aunt.', 'will']
  });
  await test('el oráculo detecta los errores típicos (control del propio oráculo)', () => {
    ['She will goes to the bank.', 'I will to study tonight.', 'Will he comes with us?', 'I going to buy some shoes.', 'She is going to visits her aunt.', 'They are going cook pasta.',
     'I will going to call him.', "It's going rain.", 'Do you will come?', 'He will travels next month.', 'We going to eat out tonight.', 'You is going to love it.',
     'They will calling you later.', "I don't think it will rains.", 'Are you going to watched the game?', 'Does she going to call?', "My boss won't is in the office tomorrow.",
     'Will be hot tomorrow?', "I don't think will rain.", 'Will it is hot tomorrow?', "It won't works.", 'It not will work.', "I'm going share mine."]
      .forEach(s => assert(!ok(s), 'debio fallar: ' + s));
    ['She will go to the bank.', "I'll call you later.", 'Will he come with us?', "I'm going to buy some shoes.", 'Are you going to watch the game?', 'Is your brother going to drive?',
     "I don't think it will snow.", 'Yes, I will.', "No, it won't.", "We aren't going to take the car.", "I'm going to the park.", 'What are you going to do?']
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
  await test('una sola respuesta correcta: en cada pregunta de elegir, solo una opción cumple la gramática (los 2 casos de respuesta corta, revisados a mano)', () => {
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
  await test('honestidad: el curso dice que en muchas predicciones sirven los dos y no pide elegir entre will y going to solo por significado', () => {
    const s4 = K.lessons[3].screens.map(s => JSON.stringify(s)).join(' ');
    assert(/los dos/.test(s4) && /casos claros/.test(s4), 'aviso de que a veces los dos sirven');
    const both = K.acts.concat(K.practice).filter(a => a.type === 'choice').map(a => a.options).concat(K.EXAM.filter(b => b.type === 'choice').map(b => b.public.options))
      .filter(o => o.some(x => /^(will|'ll|I'll)$/i.test(x.trim())) && o.some(x => /^(am|is|are) going to$/.test(x.trim())));
    assert.deepStrictEqual(both, [], 'ninguna pregunta ofrece will y am/is/are going to bien escritos a la vez');
  });
  await E.servidor('futuro', test);
  console.log('\n' + passed + ' pruebas ok' + (failed ? ', ' + failed + ' FALLARON' : '')); process.exit(failed ? 1 : 0);
})();
