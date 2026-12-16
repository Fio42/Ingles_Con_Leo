#!/usr/bin/env node
/* Curso 16 SHOULD, MUST y HAVE TO (Etapa 5, miembros, APAGADO hasta que Leo lo apruebe): contenido, gramatica, audio, guion,
   apagado y servidor.  Corre con:  node tools/tests/academia-should-must.test.js
   (PGlite para la parte del servidor: NODE_PATH=... o LEO_PGLITE_DIR=<carpeta con node_modules/@electric-sql/pglite>)
   Antes de encender el curso: LEO_AUDIO_COMPLETO=1 node tools/tests/academia-should-must.test.js (exige todos los mp3). */
const assert = require('assert');
const E = require('./academia-etapa5-comun.js');
const K = E.cargar('should-must');
if(!K){ require('./omitir.js')('omitida: falta private/contenido/should-must.json (contenido privado, no esta en git)'); process.exit(0); }
let passed = 0, failed = 0;
async function test(n, f){ try{ await f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.error('FALLA ' + n + '\n  ' + String(e.stack || e.message).split('\n').slice(0, 9).join('\n  ')); } }

/* ---- Oraculo de forma: diccionario cerrado escrito a mano, independiente del contenido ----
   Despues de should / shouldn't / must / mustn't y despues del to de have to / has to / had to va un verbo BASE registrado aqui.
   Should y must no llevan -s, ni to, ni do. Have to cambia con la persona (has to con he / she / it); en preguntas y negaciones
   va con do / does (does + have to, nunca does + has to; nunca hasn't to). */
const W = s => s.split(/\s+/);
const BASE = new Set(W('tip carry travel get be rest go eat drink sleep see call try talk buy take bring wear wait leave study work pay use run swim smoke touch park feed open close show sign check fill tell lift say ask cook clean change come stay hurry finish arrive fasten follow register write keep help apologize spend print lose shout enter answer cross walk read move grade repeat sell exercise save skip get hold make thank remember forget pick drive stop give send put do have wash find learn lie stand turn enter respect visit fix need be play look think tell let'));
const S3 = new Set(W('rests goes eats drinks sleeps sees calls tries studies works pays uses wears takes washes stays apologizes'));
const ADV = new Set(W('not never really always also just probably still'));
const WH = new Set(W('what where when who how why which'));
const DET = new Set(W('the a an my your his her our their this that these those every each all'));
const SING = new Set(W('he she it dad mom father mother brother sister son daughter aunt uncle cousin boss teacher doctor nurse driver pilot student worker employee member baby company office nobody everyone everybody someone grandpa grandma grandfather grandmother'));
const PLUR = new Set(W('i you we they parents students kids children workers employees guests passengers visitors drivers members patients dogs people friends'));
function expand(sentence){
  const t0 = String(sentence).replace(/[‘’]/g, "'").toLowerCase().replace(/[.,!?¿¡:]/g, ' ').split(/\s+/).filter(Boolean); const t = [];
  t0.forEach(x => {
    let m;
    if(x === "shouldn't"){ t.push('should', 'not'); } else if(x === "mustn't"){ t.push('must', 'not'); }
    else if(x === "don't"){ t.push('do', 'not'); } else if(x === "doesn't"){ t.push('does', 'not'); } else if(x === "didn't"){ t.push('did', 'not'); }
    else if(x === "hasn't"){ t.push('has', 'not'); } else if(x === "haven't"){ t.push('have', 'not'); }
    else if(x === "i'm"){ t.push('i', 'am'); } else if((m = /^([a-z]+)'re$/.exec(x))){ t.push(m[1], 'are'); }
    else if((m = /^([a-z]+)'s$/.exec(x)) && ['he', 'she', 'it', 'that', 'what'].indexOf(m[1]) !== -1){ t.push(m[1], 'is'); }
    else t.push(x);
  });
  return t;
}
function errors(text){ const errs = []; String(text).replace(/[‘’]/g, "'").trim().split(/(?<=[.?!])\s+/).forEach(sn => errors1(sn, errs)); return errs; }
function skipAdv(t, j){ while(j < t.length && ADV.has(t[j])) j++; return j; }
function subjectEnd(t, j){ if(DET.has(t[j])){ let k = j + 1; while(k < t.length && k <= j + 2 && !BASE.has(t[k]) && t[k] !== 'have' && t[k] !== 'to') k++; return k; } return j + 1; }
function subjOf(t, i, q0){   // sujeto del verbo en la posicion i (antes en afirmativa; despues de do / does en pregunta)
  let k = i - 1; while(k >= 0 && (ADV.has(t[k]) || t[k] === 'not' || t[k] === 'do' || t[k] === 'does')) k--; return t[k];
}
function errors1(sentence, errs){
  const E1 = m => errs.push(sentence + ' -> ' + m);
  const t = expand(String(sentence).replace(/\([a-z]+\)\s*/gi, ''));
  const q0 = WH.has(t[0]) ? 1 : 0;
  const isQ = /\?\s*$/.test(sentence);
  if(/\b(shoulds|musts|musn't|mustnt)\b/i.test(sentence)) E1('should y must no llevan -s');
  t.forEach((x, i) => {
    const prev = t[i - 1], next = t[i + 1];
    if(x === 'should' || x === 'must'){
      let j = skipAdv(t, i + 1);
      if(i === q0 && isQ && j < t.length && !BASE.has(t[j])) j = skipAdv(t, subjectEnd(t, j));   // Should I...? / What should we...?
      const v = t[j];
      if(v === undefined) return;   // la palabra sola (tabla de repaso)
      if(v === 'to') E1(x + ' to'); else if(!BASE.has(v)) E1('despues de ' + x + ' va un verbo base, no ' + v);
      if(prev === 'do' || prev === 'does' || prev === 'did' || (prev === 'not' && (t[i - 2] === 'do' || t[i - 2] === 'does')) || ((t[q0] === 'do' || t[q0] === 'does') && isQ)) E1(x + ' con do');
      if(prev === 'not') E1('not va despues de ' + x);
      if(['am', 'is', 'are', 'was', 'were', 'has', 'have', 'had'].indexOf(prev) !== -1) E1(prev + ' ' + x + ' (el modal va solo)');
    }
    if((x === 'have' || x === 'has' || x === 'had') && next === 'to'){
      const v = t[i + 2];
      if(v !== undefined && !BASE.has(v)) E1('despues de ' + x + ' to va un verbo base, no ' + v);
      if(prev === 'not' && (t[i - 2] === 'has' || t[i - 2] === 'have')) E1(t[i - 2] + "n't to");
      const doAux = t.slice(0, i).some(w => w === 'do' || w === 'does' || w === 'did');
      if(doAux && x !== 'have') E1('con do / does va have to, no ' + x + ' to');
      if(!doAux && x !== 'had'){
        const s = subjOf(t, i, q0);
        if(SING.has(s) && x === 'have') E1(s + ' have to');
        if(PLUR.has(s) && x === 'has') E1(s + ' has to');
      }
      if(t[i - 1] === 'must' || t[i - 1] === 'should') E1(t[i - 1] + ' have to');
    }
    if((x === 'has' || x === 'have') && i === q0 && isQ && t.indexOf('to') > i) E1(x + ' al principio de la pregunta (se usa do / does)');
    if((x === 'has' || x === 'have') && next === 'not' && t[i + 2] === 'to') E1(x + "n't to");
    if((x === 'has' || x === 'have') && BASE.has(next) && next !== 'to') E1(x + ' + verbo base sin to');
    if((x === 'am' || x === 'is' || x === 'are') && i === q0 && isQ){ const j = skipAdv(t, subjectEnd(t, i + 1)); if(BASE.has(t[j])) E1(x + ' + sujeto + verbo base'); }
    const ingVerb = w => /ing$/.test(w || '') && (BASE.has(w.slice(0, -3)) || BASE.has(w.slice(0, -3) + 'e') || BASE.has(w.slice(0, -4)) || w === 'having');
    if((SING.has(x) || PLUR.has(x)) && ingVerb(next) && ['am', 'is', 'are', 'was', 'were'].indexOf(prev) === -1) E1(x + ' ' + next + ' sin be');
    if(x === 'does' || x === 'do'){
      const s = (i === q0) ? (DET.has(next) ? t[i + 2] : next) : subjOf(t, i, q0);
      if(x === 'does' && PLUR.has(s)) E1('does con ' + s);
      if(x === 'do' && SING.has(s)) E1('do con ' + s);
      if(i === q0 && isQ){ const j = skipAdv(t, subjectEnd(t, i + 1)); if(t[j] === 'should' || t[j] === 'must') E1('do + ' + t[j]); }
    }
    if((x === 'am' || x === 'is' || x === 'are') && BASE.has(t[skipAdv(t, i + 1)]) && ['open', 'close', 'free', 'clean'].indexOf(t[skipAdv(t, i + 1)]) === -1) E1(x + ' + verbo base');
    if((x === 'are' || x === 'is') && t[i - 1] && SING.has(t[i - 1]) && x === 'are') E1(t[i - 1] + ' are');
    if(x === 'yes' && next === 'i' && t[i + 2] === 'does') E1('I does');
  });
}

/* Preguntas donde la gramatica deja dos opciones posibles y decide el SIGNIFICADO que da la pista en español
   (prohibido / no es necesario / consejo). Se revisan a mano: la pista dice exactamente lo que significa la respuesta. */
const CONTEXTO = {
  'l4-a1': "don't have to", 'l4-a2': "mustn't", 'l5-a3': "don't have to", 'x-n1': "don't have to", 'x-n2': "mustn't", 'x-r3': "don't have to",
  'e-n1': "don't have to", 'e-n2': "mustn't", 'e-n5': "mustn't", 'e-r4': "don't have to"
};
const PISTA = { "don't have to": /no (es necesario|hace falta|le hace falta)/i, "mustn't": /prohibido/i };
const ok = s => errors(s).length === 0;


(async () => {
  console.log('Curso SHOULD, MUST y HAVE TO (Etapa 5)');
  E.pruebas(K, test, {
    tema: 'modales-obligacion',
    topics: ['should', 'must', 'have', 'neg', 'rep'],
    writeOk: ['I have to clean my room on Saturday.', 'You should drink more water.', "We mustn't forget the tickets."],
    writeBad: ['I like pizza.', 'have to', 'I cleaned my room.', 'should']
  });
  await test('el oráculo detecta los errores típicos (control del propio oráculo)', () => {
    ['You should to sleep more.', 'She shoulds see a dentist.', 'Do I should wait here?', 'You must to show your ID.', 'He musts wear a helmet.', 'She must takes the pill.',
     'She have to leave early.', 'Does he has to pay?', 'We have to cleaning the house.', "He don't have to work today.", "She hasn't to pay.", "You don't must touch it.",
     'I has to go.', 'They has to wait.', 'Do she have to work?', 'Does they have to pay?', 'Have I to bring my passport?', 'You should calls her.', "She doesn't should go.", 'Yes, I does.',
     'Every worker has must wear gloves.', 'Every student is must wear the uniform.', 'You are should ask for help.', "She doesn't has to pay.", 'Do we must wait?', 'Do we have bring anything?', "You don't have wait for me.", 'Do I have to brings my passport?', 'Should I to call the doctor?']
      .forEach(s => assert(!ok(s), 'debio fallar: ' + s));
    ['You should sleep more.', 'Should I wait here?', 'You must show your ID.', 'She has to leave early.', 'Does he have to pay?', "He doesn't have to work today.", "You mustn't touch it.",
     'I had to wait for an hour.', 'What should I do?', 'Do you have to work on Saturdays?', 'Yes, he does.', 'should', "don't have to", 'Everyone must leave the building now.']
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
  await test('una sola respuesta correcta: en cada pregunta de elegir, solo una opción cumple la gramática; en las de significado, la pista en español dice prohibido o no es necesario', () => {
    const bad = [];
    const items = K.acts.concat(K.practice).filter(a => a.type === 'choice').map(a => ({ id: a.id, q: a.q, options: a.options, correct: a.options[a.answer] }))
      .concat(K.EXAM.filter(b => b.type === 'choice').map(b => ({ id: b.id, q: b.public.q, options: b.public.options, correct: b.answer.correct })));
    assert.strictEqual(items.length, 20 + 15 + 30);
    items.forEach(it => {
      if(CONTEXTO[it.id]){
        if(it.correct !== CONTEXTO[it.id]) bad.push(it.id + ' contexto');
        if(PISTA[it.correct] && !PISTA[it.correct].test(it.q.split(': ')[0])) bad.push(it.id + ' la pista no dice el significado');
        const texts = it.options.map(o => E.isEnglishLine(o) ? o : E.holeSentence(it.q, o)).filter(Boolean);
        const good = texts.filter(ok); if(good.length > 2) bad.push(it.id + ' mas de dos opciones bien escritas');
        return;
      }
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
  await test('honestidad: nunca se pide elegir entre must y have to (casi siempre significan lo mismo) y el curso lo dice', () => {
    const both = K.acts.concat(K.practice).filter(a => a.type === 'choice').map(a => [a.id, a.options]).concat(K.EXAM.filter(b => b.type === 'choice').map(b => [b.id, b.public.options]))
      .filter(([k, o]) => o.some(x => /^must$/.test(x.trim())) && o.some(x => /^(have|has) to$/.test(x.trim())));
    assert.deepStrictEqual(both.map(x => x[0]), []);
    assert(/se parecen mucho/.test(JSON.stringify(K.lessons[1].screens)), 'la lección 2 explica que must y have to se parecen');
  });
  await E.servidor('should-must', test);
  console.log('\n' + passed + ' pruebas ok' + (failed ? ', ' + failed + ' FALLARON' : '')); process.exit(failed ? 1 : 0);
})();
