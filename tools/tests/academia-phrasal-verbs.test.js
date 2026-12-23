#!/usr/bin/env node
/* Curso PHRASAL VERBS (Etapa 8, miembros, APAGADO hasta que Leo lo apruebe): contenido, gramática, audio, guion,
   apagado y servidor.  Corre con:  node tools/tests/academia-phrasal-verbs.test.js
   (PGlite para la parte del servidor: NODE_PATH=... o LEO_PGLITE_DIR=<carpeta con node_modules/@electric-sql/pglite>)
   Solo el control del oráculo (sin contenido): LEO_SOLO_ORACULO=1 node tools/tests/academia-phrasal-verbs.test.js
   Antes de encender el curso: LEO_AUDIO_COMPLETO=1 node tools/tests/academia-phrasal-verbs.test.js (exige todos los mp3). */
const assert = require('assert');
const E = require('./academia-etapa5-comun.js');
let passed = 0, failed = 0;
async function test(n, f){ try{ await f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.error('FALLA ' + n + '\n  ' + String(e.stack || e.message).split('\n').slice(0, 60).join('\n  ')); } }

/* ---- Oráculo de PHRASAL VERBS: listas cerradas escritas a mano, independientes del contenido ----
   1. Separables: el pronombre va en medio (turn it off), nunca al final (turn off it), ni doble objeto.
   2. Inseparables: nada entra en medio (look for it, no look it for).
   3. Sin objeto: las dos palabras juntas y sin objeto directo (come late back, get up me).
   4. Cada verbo va con su partícula: ni otra (fill off), ni ninguna (threw the shoes, look my keys, run out milk).
   5. La partícula no cambia y va después del verbo (fill outed, back came).
   6. Forma del verbo: después de did/to/will..., con he/she/it, con am/is/are, con yesterday/ago/last, y -ing tras look forward to.
   7. Sentido: cada phrasal verb tiene su traducción en una lista cerrada; decide entre opciones gramaticales (turn on o turn off). */
const SET = s => new Set(s.trim().split(/\s+/));
/* verbo: [base, tercera persona, pasado, participio, -ing] */
const FORMAS = {}; `wake wakes woke woken waking|get gets got gotten getting|sit sits sat sat sitting|stand stands stood stood standing|come comes came come coming|go goes went gone going
  |grow grows grew grown growing|turn turns turned turned turning|pick picks picked picked picking|put puts put put putting|take takes took taken taking|fill fills filled filled filling
  |throw throws threw thrown throwing|look looks looked looked looking|run runs ran run running|call calls called called calling|find finds found found finding|check checks checked checked checking`
  .split('|').forEach(l => { const f = l.trim().split(/\s+/); ['base', 's3', 'pas', 'pp', 'ing'].forEach((k, i) => { (FORMAS[f[i]] = FORMAS[f[i]] || { v: f[0], k: [] }).k.push(k); }); });
const INVENTADAS = SET('waked getted sitted standed comed goed growed putted taked throwed runned finded outed upped offed awayed');
const SEPARABLES = SET('turn_on turn_off turn_up turn_down pick_up put_on put_away take_off fill_out throw_away call_back wake_up');
const INSEPARABLES = SET('look_for look_after look_at get_on get_off get_over run_into');
const SIN_OBJETO = SET('get_up sit_down stand_up come_back come_in go_out grow_up go_back');
const OTROS = SET('find_out check_in check_out look_forward run_out go_to');   // con complemento propio: of, at, to o una pregunta
const EXIGEN = SET('turn pick put fill throw');                      // en este curso nunca van sin partícula
const PART = SET('on off up down out away back in into over for after forward');
const OBJ = SET('it them me him us you'), DET = SET('the a an my your his its our their this that these those some'), SUJ = SET('i you we they he she it');
const AUX = SET("did didn't do don't does doesn't can can't will won't could should must would may might"), BE = SET("am is are was were be been i'm you're we're they're he's she's it's isn't aren't wasn't weren't"), HAVE = SET("have has had haven't hasn't hadn't");
const ADV = SET('always usually often never sometimes still not finally just all someone everyone');
const PREP = SET('of at in on from for with by before after near during because until to and but so when');
const fin = w => w === undefined || PREP.has(w) || SET('now today tomorrow yesterday tonight please again soon early late yet already quickly outside all').has(w);

function errors(s0){
  const errs = [], add = x => errs.push(x), S = String(s0).replace(/[‘’]/g, "'").replace(/\([^)]*\)/g, ' ');
  const pasado = /\b(yesterday|ago|last (night|week|month|year|summer|monday))\b/i;
  S.split(/(?<=[.?!;])\s+/).forEach(or => {
    const c = or.toLowerCase().replace(/,/g, ' , ').replace(/[^a-z', -]/g, ' ').split(/\s+/).filter(Boolean);
    c.forEach((w, i) => {
      if(INVENTADAS.has(w)) add('forma inventada: ' + w);
      const F = FORMAS[w]; if(!F) return;
      const v = F.v, a = c[i + 1], b = c[i + 2];
      if(i && ['the', 'a', 'my', 'your', 'his', 'our'].includes(c[i - 1])) return;   // sustantivo (a look, my call)
      // --- partícula ---
      const par = PART.has(a) ? v + '_' + a : null, lista = par && (SEPARABLES.has(par) ? 'S' : INSEPARABLES.has(par) ? 'I' : SIN_OBJETO.has(par) ? 'N' : OTROS.has(par) ? 'O' : null);
      if(par && !lista) add('partícula equivocada: ' + w + ' ' + a);
      if(i && /^(back|up|off|away|down)$/.test(c[i - 1]) && !(FORMAS[c[i - 2]] || (OBJ.has(c[i - 2])))) add('partícula antes del verbo: ' + c[i - 1] + ' ' + w);
      if(par && PART.has(b) && b !== 'in' && b !== 'on' && b !== 'for' && b !== 'after' && !(b === 'off' && v === 'pick' && a === 'up')) add('dos partículas: ' + w + ' ' + a + ' ' + b);
      const pronFinal = OBJ.has(b) || (b === 'her' && fin(c[i + 3]));
      if(lista === 'S' && pronFinal) add('separable: el pronombre va en medio (' + w + ' ' + a + ' ' + b + ')');
      if(lista === 'N' && (pronFinal || DET.has(b))) add('sin objeto: ' + w + ' ' + a + ' ' + b);
      if(lista === 'I' && (b === undefined || b === ',' || (b === 'at' && v !== 'get')) && !['what', 'who'].includes(c[0])) add('inseparable sin su objeto: ' + w + ' ' + a);
      if(lista === 'I' && a !== 'for' && (OBJ.has(b) || b === 'the' || b === 'my') && PART.has(c[i + 3]) && !fin(c[i + 3])) add('doble partícula');
      if(par === 'run_out' && b !== undefined && b !== 'of') add('run out of: falta of');
      if(v === 'run' && a === 'into' && b === 'of') add('run into of no existe');
      if(v === 'run' && a === 'of') add('run out of: orden');
      if((par === 'check_in' || par === 'check_out') && (DET.has(b) || OBJ.has(b))) add('check in at / check out of: falta la preposición');
      if(par === 'look_forward'){ if(b !== 'to') add('look forward to: falta to');
        else { const d = c[i + 3]; if(!d || !(DET.has(d) || /ing$/.test(d))) add('look forward to + -ing o sustantivo, no «' + d + '»'); } }
      if(!par){
        // objeto (pronombre o sustantivo) en medio
        let j = -1; for(let k = i + 1; k <= i + 6 && k < c.length; k++){ if(c[k] === ',' || FORMAS[c[k]] || ['and', 'but', 'so', 'when', 'or'].includes(c[k])) break; if(PART.has(c[k])){ j = k; break; } }
        const p = j > 0 ? v + '_' + c[j] : null, obj = OBJ.has(a) || a === 'her' || DET.has(a);
        if(EXIGEN.has(v) && !(p && SEPARABLES.has(p))) add('falta la partícula: ' + w + ' ' + (a || ''));
        if(EXIGEN.has(v) && p && SEPARABLES.has(p) && OBJ.has(a) && DET.has(b)) add('doble objeto: ' + a + ' ' + b);
        if(v === 'look' && obj) add('look sin for/after: ' + w + ' ' + a);
        if(['run', 'sit', 'stand', 'grow'].includes(v) && obj) add(v + ' con objeto en medio: ' + a);
        if(v === 'get' && obj && p && /_(on|off|over|up)$/.test(p)) add('get no se separa: ' + w + ' ' + a + ' ... ' + c[j]);
        if(['come', 'go'].includes(v) && p && SIN_OBJETO.has(p)) add('las dos palabras van juntas: ' + p.replace('_', ' '));
        if(['wake', 'call'].includes(v) && obj && j < 0 && v === 'wake') add('falta up: ' + w + ' ' + a);
      }
      // --- objeto pronombre antes del verbo (it turn off, me wake up) ---
      if(i && ['me', 'him', 'them', 'us', 'her'].includes(c[i - 1]) && !['let', 'help', 'make', 'saw', 'see'].includes(c[i - 2])) add('pronombre de objeto antes del verbo: ' + c[i - 1] + ' ' + w);
      if(i > 1 && c[i - 1] === 'it' && (SUJ.has(c[i - 2]) || (AUX.has(c[i - 2]) && i > 2))) add('it antes del verbo: it ' + w);
      if(lista === 'S' && b === undefined && ['put', 'pick', 'fill', 'throw'].includes(v) && c[0] !== 'what') add('falta el objeto: ' + w + ' ' + a);
      // --- forma del verbo ---
      let k = i - 1; while(k >= 0 && ADV.has(c[k]) && !(c[k] === 'not')) k--;
      const cuant = c[i - 1] === 'someone' || c[i - 1] === 'everyone', pr = c[k], es = x => F.k.includes(x);
      let aux = null; for(let q = i - 1; q >= 0 && q >= i - 5; q--){ if(c[q] === ',' || ['and', 'but', 'so', 'when', 'before'].includes(c[q])) break; if(FORMAS[c[q]] && !AUX.has(c[q])) break; if(AUX.has(c[q])) { aux = c[q]; break; } }
      if(aux){ if(!es('base')) add('después de ' + aux + ' va el verbo sin cambios: ' + w); return; }
      if(pr === 'to' && c[k - 1] !== 'forward'){ if(!es('base')) add('después de to: ' + w); return; }
      if(BE.has(pr) || (k > 0 && BE.has(c[k - 1]) && SUJ.has(pr))){ if(!es('ing')) add('después de be: ' + w); return; }
      if(HAVE.has(pr) || HAVE.has(c[k - 1])){ return; }
      if(es('ing')) return;
      const tercera = ['he', 'she', 'it'].includes(pr) || cuant, plural = ['i', 'we', 'they', 'you'].includes(pr);
      if(tercera && !es('s3') && !es('pas')) add('con ' + (cuant ? c[i - 1] : pr) + ': ' + w);
      if(plural && !es('base') && !es('pas')) add('con ' + pr + ': ' + w);
      if(pasado.test(or) && (tercera || plural) && !es('pas')) add('marca de pasado con ' + w);
    });
  });
  return errs;
}
/* Sentido: phrasal verb -> cómo se dice en español (lista cerrada). */
const SENTIDO = { turn_on: /encien|encend|prend/i, turn_off: /apag|apágu/i, pick_up: /recog|recoj|pasa por|recíb/i, put_on: /\b(te|se) pon(es|e)|póntel|ponerse/i, take_off: /quit/i, fill_out: /llen/i, throw_away: /\btir[aéóa]/i,
  call_back: /devolv|devuelv/i, find_out: /averigu|enter/i, wake_up: /despert|despiert/i, get_up: /levant/i, sit_down: /sient|sentar/i, stand_up: /de pie/i, come_back: /volv|vuelv/i, go_out: /\bsal(e|ir|imos)/i, grow_up: /cri[óa]/i,
  look_for: /busc/i, look_after: /cuid/i, get_on: /\bsub|súb/i, get_off: /baj/i, get_over: /super/i, run_into: /encontraste/i, check_in: /registr/i, check_out: /dejas el hotel/i, look_forward: /ganas/i, run_out: /quedar?on sin|quedamos sin/i };
function phrasal(s){ const o = []; String(s).toLowerCase().split(/(?<=[.?!;])\s+/).forEach(or => { const c = or.replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(Boolean);
  c.forEach((w, i) => { const F = FORMAS[w]; if(!F) return; for(let k = i + 1; k <= i + 5 && k < c.length; k++){ if(FORMAS[c[k]]) break; if(SENTIDO[F.v + '_' + c[k]]){ o.push(F.v + '_' + c[k]); break; } if(PART.has(c[k])) break; } }); }); return o; }
const sentido = (s, pista) => phrasal(s).some(p => SENTIDO[p].test(pista));
const esEspanol = s => /[áéíóúñ¿¡]/i.test(s) || (String(s).toLowerCase().match(/\b(el|la|las|los|un|una|se|es|son|por|para|con|que)\b/g) || []).length > 1;
const ok = s => errors(s).length === 0, mal = s => errors(s).length > 0;

const MAL = W2(`Turn off it. | Please turn on it now. | She picked up me at school. | Fill out them today. | Do not throw away it. | He called back her. | Wake up me at six. | Take off them.
  | I am looking it for. | I look my keys. | She looks the baby after. | We ran him into yesterday. | He got the bus off. | She never got it over. | Come late back. | Get up me. | Sit down the chair.
  | He filled off the form. | She grew on in Lima. | Turn the light. | I threw the old papers. | Pick the kids at three. | We ran out milk. | They ran of milk out. | She fill out the form. | Did you went out?
  | He get up early. | I look forward to see you. | I look forward meeting you. | Yesterday I wake up late. | We back came at ten. | I throwed away the box. | He fill outed the form. | Put them the shoes on. | Can you it turn off?
  | I like it. It put on. | She is put on a hat. | We check in the hotel.`);
const BIEN = W2(`Turn it off. | Turn off the TV. | Turn the TV off. | She picked me up at school. | Fill them out today. | Do not throw it away. | He called her back. | Wake me up at six. | I am looking for it.
  | I look for my keys. | She looks after the baby. | We ran into him yesterday. | He got off the bus. | She never got over it. | Come back late. | Get up now. | Sit down on the chair. | He filled out the form.
  | She grew up in Lima. | I threw away the old papers. | Pick up the kids at three. | We ran out of milk. | She fills out the form. | Did you go out? | He gets up early. | I look forward to seeing you. | I look forward to the party.
  | Yesterday I woke up late. | We came back at ten. | He threw the box away. | Put the shoes on. | Can you turn it off? | She is putting on a hat. | We check in at the hotel. | We check out of the hotel at noon. | Pick up her bag. | What are you looking for?`);

function W2(s){ return s.split('|').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean); }

(async () => {
  console.log('Curso PHRASAL VERBS (Etapa 8)');
  await test('el oráculo detecta los errores típicos (control del propio oráculo: ' + MAL.length + ' mal, ' + BIEN.length + ' bien)', () => {
    assert(MAL.length >= 25 && BIEN.length >= 25); const bad = [];
    MAL.forEach(s => { if(!mal(s)) bad.push('debió fallar: ' + s); });
    BIEN.forEach(s => { if(!ok(s)) bad.push('debió pasar: ' + s + ' -> ' + errors(s).join('; ')); });
    assert.deepStrictEqual(bad, []);
  });
  if(process.env.LEO_SOLO_ORACULO === '1'){ console.log('\n' + passed + ' pruebas ok' + (failed ? ', ' + failed + ' FALLARON' : '') + ' (solo el oráculo)'); process.exit(failed ? 1 : 0); }
  const K = E.cargar('phrasal-verbs');
  if(!K){ require('./omitir.js')('omitida: falta private/contenido/phrasal-verbs.json (contenido privado, no esta en git)'); process.exit(process.exitCode || (failed ? 1 : 0)); }
  E.pruebas(K, test, {
    tema: 'phrasal-verbs',
    topics: K.lessons.map(l => l.activities[0].topic),   // los nombres los pone el contenido; la prueba común exige 5, coherentes y con inicial distinta
    writeOk: ['I wake up at six every day.', 'I turned the lights off last night.', 'Please pick me up at noon.', 'We ran out of rice yesterday.', 'She looks after my cat.'],
    writeBad: ['I like my new job a lot.', 'Please turn off it now.', 'My dad picked up me yesterday.', 'get up', 'I look my keys every day.']
  });
  await test('nunca se enseña una estructura incorrecta: toda frase correcta del curso (pantallas, ejercicios, práctica y examen) pasa el oráculo', () => {
    const bad = []; const all = E.allCorrectSentences(K).map(x => x[1]).filter(t => /[a-z]/.test(t) && !esEspanol(t));
    assert(all.length > 200, 'frases analizadas: ' + all.length);
    all.forEach(t => errors(t).forEach(e => bad.push(t + ' -> ' + e))); assert.deepStrictEqual(bad, []);
    K.lessons.forEach(l => l.screens.forEach(s => {
      if(s.table && s.table.head[0] === 'Incorrecto') s.table.rows.forEach(r => { assert(/^Mal: /.test(r[0])); assert(mal(r[0].replace(/^Mal: /, '')), 'incorrecta parece correcta: ' + r[0]); });
    }));
  });
  await test('una sola respuesta correcta: en cada pregunta de elegir, solo una opción cumple la gramática y el sentido de la pista en español', () => {
    const bad = [];
    const items = K.acts.concat(K.practice).filter(a => a.type === 'choice').map(a => ({ id: a.id, q: a.q, options: a.options, correct: a.options[a.answer] }))
      .concat(K.EXAM.filter(b => b.type === 'choice').map(b => ({ id: b.id, q: b.public.q, options: b.public.options, correct: b.answer.correct })));
    assert.strictEqual(items.length, 20 + 15 + 30);
    items.forEach(it => {
      if(it.options.some(esEspanol)){ bad.push(it.id + ' opciones en español ' + JSON.stringify(it.options) + ' correcta: ' + it.correct); return; }
      const texts = it.options.map(o => E.isEnglishLine(o) ? o : E.holeSentence(it.q, o));
      if(texts.some(x => !x)) { bad.push(it.id + ' sin frase'); return; }
      // La gramática descarta primero; si queda más de una, decide el sentido: el phrasal verb debe corresponder a la pista en español.
      const pista = it.q.split(/: (?=[^:]*$)/)[0].replace(/^Quieres decir$/, '') + ' ' + (/^Quieres decir: /.test(it.q) ? it.q.slice(15) : '');
      const good = texts.filter(ok), fin = good.length > 1 ? good.filter(t => sentido(t, pista)) : good;
      if(fin.length !== 1) bad.push(it.id + ' correctas=' + fin.length + ' ' + JSON.stringify(texts.map(x => x + ' [' + (errors(x).join('; ') || 'ok') + ']')));
      else if(it.options[texts.indexOf(fin[0])] !== it.correct) bad.push(it.id + ' la correcta no coincide');
      else if(!sentido(fin[0], pista)) bad.push(it.id + ' el sentido no corresponde a la pista: ' + it.q);
    });
    assert.deepStrictEqual(bad, []);
  });
  await test('errores: solo la frase marcada tiene error y la corrección es correcta; escribir y ordenar dan frases correctas', () => {
    const bad = [];
    const errs = K.acts.concat(K.practice).filter(a => a.type === 'error').map(a => ({ id: a.id, o: a.options, w: a.wrong, fix: a.fix })).concat(K.EXAM.filter(b => b.type === 'error').map(b => ({ id: b.id, o: b.public.options, w: b.public.options.indexOf(b.answer.correct), fix: b.answer.fix })));
    assert.strictEqual(errs.length, 15);
    errs.forEach(e => { e.o.forEach((o, i) => { if(i === e.w ? !mal(o) : !ok(o)) bad.push(e.id + ' opcion ' + i + ' ' + o + ' ' + errors(o).join('; ')); }); if(!ok(e.fix)) bad.push(e.id + ' fix'); });
    K.acts.concat(K.practice).filter(a => a.type === 'type').forEach(a => { const f = E.fill(a.source, a.accepted[0]); if(!ok(f)) bad.push(a.id + ' ' + f + ' ' + errors(f).join('; ')); });
    K.EXAM.filter(b => b.type === 'type').forEach(b => { const f = E.fill(b.public.source, b.answer.accepted[0]); if(!ok(f)) bad.push(b.id + ' ' + f + ' ' + errors(f).join('; ')); });
    assert.deepStrictEqual(bad, []);
  });
  await E.servidor('phrasal-verbs', test);
  console.log('\n' + passed + ' pruebas ok' + (failed ? ', ' + failed + ' FALLARON' : '')); process.exit(failed ? 1 : 0);
})();
