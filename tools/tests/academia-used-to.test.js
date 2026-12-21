#!/usr/bin/env node
/* Curso 20 USED TO (Etapa 7, miembros, APAGADO hasta que Leo lo apruebe): contenido, gramática, audio, guion,
   apagado y servidor.  Corre con:  node tools/tests/academia-used-to.test.js
   (PGlite para la parte del servidor: NODE_PATH=... o LEO_PGLITE_DIR=<carpeta con node_modules/@electric-sql/pglite>)
   Antes de encender el curso: LEO_AUDIO_COMPLETO=1 node tools/tests/academia-used-to.test.js (exige todos los mp3). */
const assert = require('assert');
const E = require('./academia-etapa5-comun.js');
const K = E.cargar('used-to');
if(!K){ require('./omitir.js')('omitida: falta private/contenido/used-to.json (contenido privado, no esta en git)'); process.exit(0); }
let passed = 0, failed = 0;
async function test(n, f){ try{ await f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.error('FALLA ' + n + '\n  ' + String(e.stack || e.message).split('\n').slice(0, 9).join('\n  ')); } }

/* ---- Oráculo de USED TO: diccionario cerrado escrito a mano, independiente del contenido ----
   1. used to (sin be/get delante) + verbo sin cambios: nunca -ing, -s ni pasado.
   2. be / get used to + algo o verbo con -ing: nunca un verbo base.
   3. Después de did / didn't va use (sin d); en afirmativo va used (con d). Do / does / don't no van con use to.
   4. Used to no va con un momento exacto (yesterday, last..., ago, this morning, once).
   5. Concordancia mínima: she/he/it + don't, I + is, they + is, etc. */
const W = s => s.split(/\s+/);
const BASE = new Set(W('live play work go swim run sing eat drink have be wear walk ride make cook fish fix teach tell sleep grow paint own hate like fear collect climb bite read write stay spend take drive smoke argue complain travel visit watch study speak think build commute type use win sew dance jog share build get wake do say fight'));
const S3 = new Set(W('lives plays works goes swims runs sings eats drinks has is wears walks rides makes cooks fixes teaches tells sleeps grows paints owns hates likes fears collects climbs bites reads writes stays spends takes drives smokes argues travels visits watches studies speaks thinks builds uses wins sews dances jogs'));
const PAST = new Set(W('thought spoke went ate drank had was were wore rode made took told slept grew wrote stayed spent drove fought got woke did said broke ran sent lost bought'));
const BE = new Set(W("am is are was were be been being get got getting gets 'm 're 's isn't aren't wasn't weren't im"));
const MOMENTO = /\b(yesterday|last (night|week|weekend|month|year|summer|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|ago|this morning|once|on (monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b/;
function toks(s){ return String(s).replace(/[‘’]/g, "'").toLowerCase().replace(/[.,!?¿¡]/g, ' ').replace(/\b(i|you|we|they|she|he|it|that)'(m|re|s)\b/g, '$1 $2').split(/\s+/).filter(Boolean).map(w => w === 'm' ? "'m" : w === 're' ? "'re" : w === 's' ? "'s" : w); }
function errors(s){
  const errs = []; const t = toks(s);
  for(let i = 0; i < t.length; i++){
    const w = t[i], n1 = t[i + 1], n2 = t[i + 2];
    if((w === 'used' || w === 'use') && n1 === 'to' && n2){
      let j = i - 1; while(j >= 0 && ['not', 'never', 'still', 'already', 'really', 'just', 'getting', 'get', 'got', 'to'].includes(t[j]) && !BE.has(t[j])) j--;
      const prev = t[i - 1], be = BE.has(prev) || (BE.has(t[j]) && t[j] !== undefined) || ['get', 'got', 'getting', 'gets'].includes(prev) || (BE.has(t[i - 2]) && !['did', "didn't"].includes(t[i - 2]) && i >= 2 && /^(you|we|they|he|she|it|i|your|the|my)$/.test(prev));
      const did = t.slice(0, i).some(x => x === 'did' || x === "didn't");
      if(be){
        if(w === 'use') errs.push('be use to (falta d)');
        if(BASE.has(n2) && !['the', 'a'].includes(n2)) errs.push('be used to + verbo base: ' + n2);
        if(PAST.has(n2) || S3.has(n2)) errs.push('be used to + pasado o -s: ' + n2);
        if(/ed$/.test(n2) && n2.length > 4 && BASE.has(n2.replace(/e?d$/, '')) || BASE.has(n2.replace(/d$/, '')) && /ed$/.test(n2)) errs.push('be used to + pasado: ' + n2);
      } else {
        if(/ing$/.test(n2) && n2.length > 4) errs.push('used to + -ing');
        if(S3.has(n2)) errs.push('used to + -s');
        if(PAST.has(n2) || (/ed$/.test(n2) && n2.length > 4)) errs.push('used to + pasado');
        if(w === 'used' && did) errs.push('did + used');
        if(['the', 'a', 'an', 'my', 'this', 'it'].includes(n2)) errs.push('used to (antes) + algo: falta el verbo');
        if(w === 'use' && !did) errs.push('use sin did (falta d)');
        if(t.slice(0, i).some(x => ['do', 'does', "don't", "doesn't"].includes(x))) errs.push('do/does con use to');
        if(MOMENTO.test(t.join(' '))) errs.push('used to con un momento exacto');
      }
    }
  }
  if(t[0] === 'use' && t[2] === 'to') errs.push('use al inicio');
  for(let i = 0; i < t.length - 2; i++) if(['uses', 'using'].includes(t[i]) && t[i + 1] === 'to' && !BE.has(t[i - 1])) errs.push(t[i] + ' to');
  if(/\?\s*$/.test(s) && /^(what|where|who|when|how|why)$/.test(t[0]) && t[2] === 'used') errs.push('pregunta sin did');
  const j = t.join(' ');
  if(/\b(she|he|it|dad|mom|brother) (don't|doesn't used)\b/.test(j)) errs.push('don\'t con 3a persona');
  if(/\b(she|he|my dad|my mom) don't\b/.test(j)) errs.push('don\'t con 3a persona');
  return errs;
}
const ok = s => errors(s).length === 0;

/* Respuestas que dependen del sentido (costumbre de antes frente a una sola vez o a estar acostumbrado), revisadas a mano. */
const CONTEXTO = { 'l2-a2': 'did', 'e-n2': 'did', 'l2-a3': 'never', 'e-n3': 'never', 'l3-a2': 'used to', 'x-p2': 'used to', 'e-p2': 'used to', 'l4-a2': 'used to',
  'e-b3': 'used to', 'x-r1': 'used to', 'e-r1': 'used to', 'l3-a1': 'left', 'l3-a3': 'bought', 'x-p1': 'had', 'x-p3': 'ran', 'e-p1': 'sent', 'e-p3': 'baked', 'e-p6': 'washed',
  'l5-a3': 'visited', 'e-r3': 'got' };

(async () => {
  console.log('Curso USED TO (Etapa 7)');
  E.pruebas(K, test, {
    tema: 'used-to',
    topics: ['form', 'neg', 'past', 'be', 'rep'],
    writeOk: ['When I was a kid, I used to watch cartoons every morning.', 'I used to be afraid of the dark.', 'My brother and I used to fight a lot.'],
    writeBad: ["I'm used to climbing trees.", 'I climbed trees.', 'used to', 'I used to climbing trees.']
  });
  await test('el oráculo detecta los errores típicos (control del propio oráculo)', () => {
    ['I use to live here.', 'She used to plays tennis.', 'We used to going out.', "I'm used to wake up early.", "He don't use to call.", 'Yesterday I used to call her.',
     'Did you used to swim?', 'Use you to live here?', 'They used to went there.', "She can't get used to live here."]
      .forEach(s => assert(!ok(s), 'debio fallar: ' + s));
    ['I used to live here.', "I didn't use to like it.", 'Did you use to swim?', "I'm used to waking up early.", "She's getting used to the noise.", 'There used to be a park here.',
     'We never used to eat out.', 'You will get used to it.', "They aren't used to the heat."]
      .forEach(s => assert(ok(s), 'debio pasar: ' + s + ' ' + errors(s).join('; ')));
  });
  await test('nunca se enseña una estructura incorrecta: toda frase correcta del curso (pantallas, ejercicios, práctica y examen) pasa el oráculo', () => {
    const bad = []; const all = E.allCorrectSentences(K).map(x => x[1]).filter(t => /[a-z]/.test(t));
    assert(all.length > 200, 'frases analizadas: ' + all.length);
    all.forEach(t => errors(t).forEach(e => bad.push(t + ' -> ' + e))); assert.deepStrictEqual(bad, []);
    K.lessons.forEach(l => l.screens.forEach(s => {
      if(s.table && s.table.head[0] === 'Incorrecto') s.table.rows.forEach(r => { assert(/^Mal: /.test(r[0])); assert(!ok(r[0].replace(/^Mal: /, '')), 'incorrecta parece correcta: ' + r[0]); });
    }));
  });
  await test('una sola respuesta correcta: en cada pregunta de elegir, solo una opción cumple la gramática (o el sentido, revisado a mano)', () => {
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
    errs.forEach(e => { e.o.forEach((o, i) => { if(i === e.w ? ok(o) : !ok(o)) bad.push(e.id + ' opcion ' + i + ' ' + o + ' ' + errors(o).join('; ')); }); if(!ok(e.fix)) bad.push(e.id + ' fix'); });
    K.acts.concat(K.practice).filter(a => a.type === 'type').forEach(a => { const f = E.fill(a.source, a.accepted[0]); if(!ok(f)) bad.push(a.id + ' ' + f); });
    K.EXAM.filter(b => b.type === 'type').forEach(b => { const f = E.fill(b.public.source, b.answer.accepted[0]); if(!ok(f)) bad.push(b.id + ' ' + f); });
    assert.deepStrictEqual(bad, []);
  });
  await E.servidor('used-to', test);
  console.log('\n' + passed + ' pruebas ok' + (failed ? ', ' + failed + ' FALLARON' : '')); process.exit(failed ? 1 : 0);
})();
