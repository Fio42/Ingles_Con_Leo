#!/usr/bin/env node
/* Curso 19 CONDICIONALES 0, 1 y 2 (Etapa 7, miembros, APAGADO hasta que Leo lo apruebe): contenido, gramática, audio, guion,
   apagado y servidor.  Corre con:  node tools/tests/academia-condicionales.test.js
   (PGlite para la parte del servidor: NODE_PATH=... o LEO_PGLITE_DIR=<carpeta con node_modules/@electric-sql/pglite>)
   Antes de encender el curso: LEO_AUDIO_COMPLETO=1 node tools/tests/academia-condicionales.test.js (exige todos los mp3). */
const assert = require('assert');
const E = require('./academia-etapa5-comun.js');
const K = E.cargar('condicionales');
if(!K){ require('./omitir.js')('omitida: falta private/contenido/condicionales.json (contenido privado, no esta en git)'); process.exit(0); }
let passed = 0, failed = 0;
async function test(n, f){ try{ await f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.error('FALLA ' + n + '\n  ' + String(e.stack || e.message).split('\n').slice(0, 9).join('\n  ')); } }

/* ---- Oráculo de condicionales: diccionario cerrado escrito a mano, independiente del contenido ----
   1. Después de if o unless (en su propia parte de la frase) no va will ni would.
   2. If + presente pide en la otra parte presente, una orden o un modal de presente/futuro (will, can, may...), nunca would ni pasado.
   3. If + pasado (imaginario) pide would / could / might en la otra parte, nunca will ni presente solo.
   4. Unless va con el verbo en afirmativo.
   5. Concordancia en presente: he/she/it y un sujeto singular llevan -s; I/you/we/they y un sujeto plural no.
   6. Con tomorrow, tonight o next... en la condición, el resultado necesita un modal (will, can...) o una orden. */
const W = s => s.split(/\s+/);
const BASE = new Set(W('mix bark dry melt heat get go sleep drink feel press turn rain snow close cry sing hear run work take forget call walk add taste grow open melt boil wear hurry miss cancel answer visit win celebrate catch leave lose stay pick buy help move need swim fly learn drive speak live know talk travel walk tell plant scream say see order use send hang wash complain read stop rest behave build eat sail fish clean improve hurt put play play close fail wait expand flood relax die burn plays freeze become break sell paint arrive come bring cook invite make like change pass study find lend start stay meet ride return grow wake care touch boils jog'));
const S3 = new Set(W('mixes barks dries melts heats gets goes sleeps drinks feels presses turns rains snows closes cries sings hears runs works takes forgets calls walks adds tastes grows opens boils wears hurries misses cancels answers visits wins celebrates catches leaves loses stays picks buys helps moves needs swims flies learns drives speaks lives knows talks travels tells plants screams says sees orders uses sends hangs washes complains reads stops rests behaves builds eats sails cleans improves hurts puts plays fails waits expands floods relaxes dies burns freezes becomes breaks sells paints arrives comes brings cooks invites makes likes changes passes studies finds lends starts meets rides returns wakes touches does has'));
const PAST = new Set(W('had were was knew spoke won lost found saw could understood broke went came ate bought got made took told sent hung swam flew drove wrote heard felt grew sold built rode woke'));
const ADJ_ED = new Set(W('need speed feed bed tired closed bored interested excited married worried scared red'));
const esPasado = w => PAST.has(w) || (/[a-z]{2,}ed$/.test(w) && !ADJ_ED.has(w));
const PL_N = new Set(W('teeth plants kids babies friends parents students dogs cats birds shops stores lights we they you i people children'));
const SG_N = new Set(W('he she it mom dad baby dog cat phone sister brother neighbor boss bus store shop train milk water ice butter metal paper chocolate glass cactus egg weather package movie team client bakery grandma cousin son sam tom sara mia ana teacher alarm video game'));
const MODAL_FUT = /\b(will|won't|'ll|can|can't|may|might|should|must|need|have to)\b/;
const COND = /\b(would|wouldn't|'d|could|might)\b/;
function norm(s){ return String(s).replace(/[‘’]/g, "'").toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[.!?¿¡]/g, ' ').replace(/\s+/g, ' ').trim(); }
/* Divide en condición y resultado: «If A, B», «B if A», «B unless A», «What would you do if A?» */
function partes(s){
  const n = norm(s); const m = /(^|\s)(if|unless)\s/.exec(n); if(!m) return null;
  const tipo = m[2]; const i = m.index + m[1].length;
  if(i === 0){ const c = n.indexOf(','); if(c === -1) return { tipo, cond: n.slice(tipo.length + 1), res: '' }; return { tipo, cond: n.slice(tipo.length + 1, c), res: n.slice(c + 1).trim() }; }
  return { tipo, res: n.slice(0, i).replace(/,\s*$/, '').trim(), cond: n.slice(i + tipo.length + 1).trim() };
}
function pasado(c){ return c.split(' ').some(esPasado) || /\bdidn't\b/.test(c); }
function concord(parte, errs){
  const t = parte.split(' ');
  t.forEach((x, i) => { const v = t[i + 1]; if(!v) return;
    const sg = SG_N.has(x) && x !== 'i' && x !== 'you', pl = PL_N.has(x);
    if(sg && BASE.has(v) && !S3.has(v) && !['will', 'would', 'can'].includes(t[i - 1])) errs.push('falta -s: ' + x + ' ' + v);
    if(pl && S3.has(v) && v !== 'does' && v !== 'has') errs.push('-s de más: ' + x + ' ' + v);
    if(pl && v === 'has') errs.push('has con plural: ' + x);
    const suj = sg || pl || ['i', 'you', 'we', 'they'].includes(x);
    if(suj && /[a-z]{3,}ing$/.test(v) && !BASE.has(v) && !['bring', 'sing', 'ring', 'thing', 'morning', 'evening', 'something', 'nothing', 'everything', 'king'].includes(v)) errs.push('-ing sin be: ' + x + ' ' + v);
    if(['you', 'we', 'they'].includes(x) && v === 'was') errs.push(x + ' was');
    if(suj && v === 'be' && !['will', 'would', 'can', 'could', 'might', 'may', 'to'].includes(t[i - 1])) errs.push(x + ' be');
    if(['he', 'she', 'it'].includes(x) && ['are', 'am', 'were'].includes(v) && !/\bif\b/.test(t.slice(0, i).join(' ')) ) { if(v !== 'were') errs.push(x + ' ' + v); }
    if(['i'].includes(x) && v === 'is') errs.push('i is');
  });
}
function errors(s){
  const errs = []; const p = partes(s);
  if(!p) { concord(norm(s), errs); return errs; }
  const { tipo, cond, res } = p;
  if(/\b(will|won't|would|wouldn't)\b|'ll\b|'d\b/.test(cond)) errs.push('will/would después de ' + tipo);
  if(tipo === 'unless' && /\b(don't|doesn't|didn't|not)\b/.test(cond)) errs.push('unless con negativo');
  if(/\bif i am you\b/.test(norm(s))) errs.push('if I am you');
  const condPast = pasado(cond);
  if(res){
    const resCond = COND.test(res), resFut = MODAL_FUT.test(res);
    if(condPast){ if(!resCond) errs.push('if + pasado sin would'); if(/\b(will|won't)\b|'ll\b/.test(res)) errs.push('if + pasado con will'); }
    else {
      if(/\b(would|wouldn't)\b|'d\b/.test(res)) errs.push('if + presente con would');
      if(res.split(' ').some(w => esPasado(w) && w !== 'could')) errs.push('if + presente con resultado en pasado');
      if(/\b(tomorrow|tonight|next|later)\b/.test(cond + ' ' + res) && !resFut && !/^(call|bring|take|come|let|go|tell)\b/.test(res)) errs.push('futuro sin will');
    }
  }
  concord(cond, errs); if(res) concord(res, errs);
  return errs;
}
const ok = s => errors(s).length === 0;

/* Respuestas que dependen del sentido (unless frente a if, posible frente a imaginario según la pista): revisadas a mano. */
const CONTEXTO = { 'l4-a3': 'unless', 'x-c3': 'unless', 'e-c3': 'unless', 'e-c5': "I won't go unless you invite me.", 'l1-a3': 'dry up', 'x-z1': 'hurt', 'x-z2': 'put',
  'e-z6': 'is', 'e-f6': 'can', 'x-r1': 'wake up', 'e-r1': 'stay', 'e-c6': 'could', 'x-c1': 'will meet', 'l4-a1': 'will order', 'e-c1': 'will hang' };

(async () => {
  console.log('Curso CONDICIONALES 0, 1 y 2 (Etapa 7)');
  E.pruebas(K, test, {
    tema: 'condicionales',
    topics: ['zero', 'first', 'second', 'choose', 'rep'],
    writeOk: ['If I had a free day, I would sleep all morning.', "If I had more money, I'd travel to Brazil.", 'I would visit my aunt if I had a day off.'],
    writeBad: ['I would go to the beach.', 'If I have time.', 'if', 'I go to the beach on Sundays.']
  });
  await test('el oráculo detecta los errores típicos (control del propio oráculo)', () => {
    ['If it will rain, we will stay home.', 'If I would have money, I would travel.', 'If I had a car, I will drive to work.', 'If she knows the answer, she would tell us.',
     'If you heat butter, it melt.', 'If I am you, I would rest.', "Unless you don't hurry, we'll be late.", 'If you mixes blue and red, you get purple.', 'If I have time tomorrow, I visit you.',
     'If I lived alone, I get a cat.', 'If we win, we would celebrate.']
      .forEach(s => assert(!ok(s), 'debio fallar: ' + s));
    ['If it rains, we will stay home.', 'If I had money, I would travel.', "If I were you, I'd rest.", 'What would you do if you won?', "We'll be late unless you hurry.",
     'If you heat butter, it melts.', 'If you need help, call me.', 'If the store is open, we can buy bread.', 'There is soup if you are hungry.']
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
  await E.servidor('condicionales', test);
  console.log('\n' + passed + ' pruebas ok' + (failed ? ', ' + failed + ' FALLARON' : '')); process.exit(failed ? 1 : 0);
})();
