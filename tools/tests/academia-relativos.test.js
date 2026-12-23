#!/usr/bin/env node
/* Curso WHO, WHICH Y THAT (Etapa 8, miembros, APAGADO hasta que Leo lo apruebe): contenido, gramática, audio, guion,
   apagado y servidor.  Corre con:  node tools/tests/academia-relativos.test.js
   (PGlite para la parte del servidor: NODE_PATH=... o LEO_PGLITE_DIR=<carpeta con node_modules/@electric-sql/pglite>)
   Solo el control del oráculo (sin contenido): LEO_SOLO_ORACULO=1 node tools/tests/academia-relativos.test.js
   Antes de encender el curso: LEO_AUDIO_COMPLETO=1 node tools/tests/academia-relativos.test.js (exige todos los mp3). */
const assert = require('assert');
const E = require('./academia-etapa5-comun.js');
let passed = 0, failed = 0;
async function test(n, f){ try{ await f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.error('FALLA ' + n + '\n  ' + String(e.stack || e.message).split('\n').slice(0, 60).join('\n  ')); } }

/* ---- Oráculo de las CLÁUSULAS RELATIVAS: gramática y diccionario escritos a mano, independientes del contenido ----
   Es un analizador: una frase es correcta solo si se puede armar completa con estas reglas.
   1. who con personas (o animales), which con cosas y animales, that con todo, where solo con lugares, whose + sustantivo sin artículo.
   2. who/which/that tienen un HUECO: son el sujeto (the man who lives here) o el objeto (the man who I met, the bus I waited for).
      El hueco no se llena otra vez: the man who he lives here, the movie that I saw it.
   3. where y whose + sustantivo llevan una idea completa: the house where I live; no the house where has a garden ni the house which I live.
   4. Sin pronombre solo si después viene otra persona o cosa que hace la acción: the movie I saw; no the man lives here is my uncle.
   5. Concordancia del verbo con la persona o cosa a la que se refiere; what nunca va después de un sustantivo.
   Una palabra que el oráculo no conoce da «VOCABULARIO: ...» (agregarla a su lista). */
const W = s => s.trim().split(/\s+/), SET = s => new Set(W(s));
const irregularP = { child: 'children', man: 'men', woman: 'women', person: 'people', wife: 'wives', tooth: 'teeth', foot: 'feet', policeman: 'policemen' };
const plural = n => irregularP[n] || (/(s|x|z|ch|sh)$/.test(n) ? n + 'es' : /[^aeiou]y$/.test(n) ? n.slice(0, -1) + 'ies' : n + 's');
const NOUN = {};   // palabra -> [{ n: 's'|'p', c: clase, m: sin artículo permitido }]
const pon = (w, n, c, m) => (NOUN[w] = NOUN[w] || []).push({ n, c, m });
const PERSONAS = W(`friend doctor chef pilot nurse cousin neighbor boy girl plumber woman man aunt uncle student lady child person baker singer teacher engineer dentist guy grandma grandpa mom dad brother sister son daughter
  actor actress astronaut judge vet coworker classmate twin farmer clerk player lawyer guest waiter writer boss babysitter cook firefighter tourist kid guide passenger artist husband wife senator model mother father parent
  couple kitten hero driver customer worker police singer`);
const ANIMALES = W('parrot whale elephant dog cat bird bear horse chicken insect dinosaur panda');
const COSAS = W(`language truth kite sink flower violin prize bus bread phone photo song word bag pocket machine window bridge cake shoe printer train jacket key table picture lamp color chair soup stove river app plane box movie pizza
  car book letter shirt panel mural name bike tire job watch taco gift desk sandwich hat project contest pant drum ring guitar bicycle goal truck clock plant backpack wheel storm medicine email heater van seat jean coffee check
  novel ferry game egg basket salad mango cucumber wallet sweater story laptop program mistake map menu website trail dessert surprise suitcase painting leg computer earring picture taxi phone letter ladder crop vegetable line
  bed bench house door computer question class ship coin sandwich cup tent chess pen passport boat`);
const LUGARES = W(`bank gym hotel pool museum factory restaurant park office town beach hospital cabin street bakery lake corner city river place farm room library island village store building clinic plaza station zoo house market kitchen
  company bedroom school country floor wall garden airport island field desk ocean tent bench livingroom`);
const MASA = W('gas food music electricity help work ice cream mail rain cheese math fruit news tennis soccer chess noon bread coffee korean japanese portuguese spanish english color line sushi mango cucumber');
W('saturdays mondays').forEach(n => pon(n, 'p', 't', true)); pon('others', 'p', 'p', true);
PERSONAS.forEach(n => { pon(n, 's', 'p'); pon(plural(n), 'p', 'p', true); });
ANIMALES.forEach(n => { pon(n, 's', 'a'); pon(plural(n), 'p', 'a', true); });
COSAS.forEach(n => { pon(n, 's', 't'); pon(plural(n), 'p', 't', true); });
LUGARES.forEach(n => { pon(n, 's', 'l'); pon(plural(n), 'p', 'l', true); });
MASA.forEach(n => pon(n, 's', 't', true));
const PERSONAS_NOMBRE = SET('ana laura milo angel mozart mercado'), SITIOS = SET('alaska chile boston chicago canada lima panama texas france ecuador cartagena mexico colombia peru spain');
const GENTILICIO = SET('thai brazilian cuban indian peruvian mexican american italian');
const DET = { a: 's', an: 's', the: '*', my: '*', your: '*', his: '*', her: '*', our: '*', their: '*', this: 's', that: 's', these: 'p', those: 'p', some: '*', any: '*', many: 'p', two: 'p', three: 'p', four: 'p', six: 'p', eight: 'p', ten: 'p', one: 's', every: 's' };
const SUJ = { i: 'I', you: 'p', he: 's', she: 's', it: 's', we: 'p', they: 'p' }, OBJ = { me: 'p', you: 'p', him: 'p', her: 'p', it: 't', us: 'p', them: 't' };
const INDEF = SET('someone anyone everyone nobody'), DEMO = { this: 's', that: 's', these: 'p', those: 'p' };
const ADJ = SET(`kind quiet fast friendly nice retired small late free full hot old long funny great best delicious broken polite boring sorry honest sad big perfect huge closed new flat famous beautiful amazing red black expensive dark loud
  warm cold clean cheap very_x safe spicy yellow clear strong awful solar slow comfortable excellent tired fresh useful helpful empty heavy fishing_x noisy worried deep crying_x angry wet tiny embarrassed still_x exciting hungry happy pretty good bad ready open
  stuck lost locked less sweet next_x`);
const ADV = SET(`here there upstairs downtown today yesterday tonight never always still very too well fast early first really often outside inside again home now loudly late down up nextdoor`);
const PREP = SET('at of from in on to with for by near next_to behind about');
/* Verbos: base/3a/pasado/participio/-ing + valencia. i: sin objeto; t: con objeto; b: con o sin objeto; d: también a alguien algo; c: enlace + adjetivo; k: keep/make algo + adjetivo o verbo. */
const VERBO = {};
const ing = v => /ie$/.test(v) ? v.slice(0, -2) + 'ying' : /[^eo]e$/.test(v) ? v.slice(0, -1) + 'ing' : v + 'ing', s3 = v => /(s|x|z|ch|sh|o)$/.test(v) ? v + 'es' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ies' : v + 's', ed = v => /e$/.test(v) ? v + 'd' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ied' : v + 'ed';
const vb = (b, val, p, q, g, s) => [[b, 'base'], [s || s3(b), 's3'], [p || ed(b), 'past'], [q || p || ed(b), 'pp'], [g || ing(b), 'ing']].forEach(([w, k]) => (VERBO[w] = VERBO[w] || []).push({ b, k, val }));
W(`call:b fix:t help:b work:i study:b like:t dance:i sell:td:sold hire:t design:t clean:t order:t bake:b use:t paint:t change:t keep:tk:kept close:i open:ti bark:i cross:t need:t love:t admire:t want:t watch:t listen:i wait:i look:i visit:t camp:i:camped serve:t park:i:parked:parked:parking
  live:i stay:i exercise:i grow:t:grew:grown wear:t:wore:worn belong:i find:t:found walk:i borrow:t treat:t burn:i fly:ti:flew:flown go:i:went:gone:going:goes know:t:knew:known have:t:had:had:having:has meet:tm:met:met:meeting see:t:saw:seen:seeing speak:t:spoke:spoken tell:td:told say:t:said play:bt
  sing:b:sang:sung win:t:won:won:winning get:x:got:gotten:getting make:tk:made buy:td:bought take:t:took:taken sleep:i:slept break:ti:broke:broken lose:t:lost read:t:read:read write:t:wrote:written bite:t:bit:bitten:biting run:i:ran:run:running drive:bt:drove:driven give:td:gave:given leave:b:left ride:t:rode:ridden
  come:i:came:come score:t collect:t travel:i hang:i:hung eat:b:ate:eaten hit:t:hit:hit:hitting send:td:sent sit:i:sat:sat:sitting escape:i bring:td:brought raise:t save:t listen:i invent:t teach:td:taught connect:t lend:td:lent scare:t fall:i:fell:fallen deliver:t draw:t:drew:drawn download:t correct:t talk:i receive:t
  translate:t hear:t:heard burn_down:i disappear:i swim:i:swam:swum:swimming stop:i:stopped:stopped:stopping rent:t ring:i:rang:rung arrive:i ask:b cook:b steal:t:stole:stolen name:t bear:t:bore:born taste:c fish:i cry:i try:t`).forEach(x => { const [b, v, p, q, g, s] = x.split(':'); vb(b, v, p, q, g, s); });
const f = (w, k) => (VERBO[w] || []).filter(x => k.split(' ').includes(x.k));
const BE = { am: 'I', is: 's', are: 'p', was: 'sI', were: 'p' }, HAVE = { have: 'pI', has: 's', had: 'spI' }, DO = { do: 'pI', does: 's', did: 'spI' }, MODAL = SET('can will could must should');

function tokens(s){ const o = []; String(s).replace(/[‘’]/g, "'").replace(/\([^)]*\)\s*/g, '').replace(/n't\b/g, ' not').replace(/\bliving room\b/g, 'livingroom').replace(/\bnext door\b/g, 'nextdoor').replace(/\b(who|she|he|it|that|what|i|you|we|they)'(s|m|re|ve)\b/ig, (m, a, b) => a + ' ' + ({ s: 'is', m: 'am', re: 'are', ve: 've_x' })[b])
  .split(/[^A-Za-z'_]+/).filter(Boolean).forEach(x => o.push({ w: x.toLowerCase(), cap: /^[A-Z]/.test(x) })); return o; }

/* Cada función devuelve una lista de finales posibles. h = hueco pendiente (true) o no; al terminar una relativa tiene que estar usado. */
function analizar(T){
  const w = i => (T[i] || { w: '' }).w, N = T.length;
  const uniq = a => { const m = new Map(); a.forEach(x => m.set(JSON.stringify(x), x)); return Array.from(m.values()); };
  const acuerda = (perm, n) => n === '*' || perm.indexOf(n) !== -1;
  // Núcleo: (adjetivos) + sustantivo(s)
  function nucleo(i, num, sinArt){ const o = []; let j = i;
    for(;;){ (NOUN[w(j)] || []).forEach(x => { if((num === '*' || x.n === num) && (!sinArt || x.m)) o.push({ i: j + 1, n: x.n, c: x.c }); });
      if(w(j) === 'very' && ADJ.has(w(j + 1))){ j++; continue; }
      if(ADJ.has(w(j)) || GENTILICIO.has(w(j)) || ((NOUN[w(j)] || []).some(x => x.n === 's') && NOUN[w(j + 1)])){ j++; continue; } break; }
    return o; }
  function np(i, rel){   // grupo nominal; rel: si puede llevar relativa
    let o = []; const d = w(i);
    if(d in DET) o = o.concat(nucleo(i + (['two', 'three', 'four'].includes(w(i + 1)) && DET[d] === '*' ? 2 : 1), DET[d], false)); o = o.concat(nucleo(i, '*', true));
    if(d === 'your' || d === 'my') { /* posesivo: ya cubierto por DET */ }
    if(INDEF.has(d)) o.push({ i: i + 1, n: 's', c: 'p' });
    if(PERSONAS_NOMBRE.has(d)) o.push({ i: i + 1, n: 's', c: 'P' });
    if(SITIOS.has(d)) o.push({ i: i + 1, n: 's', c: 'L' });
    if(d in DEMO) o.push({ i: i + 1, n: DEMO[d], c: 'D' });
    o.slice().forEach(x => { if(w(x.i) === 'of') np(x.i + 1, false).forEach(y => o.push({ i: y.i, n: x.n, c: x.c })); });
    if(rel) o.slice().forEach(x => { if(w(x.i) === 'and') np(x.i + 1, false).forEach(y => o.push({ i: y.i, n: 'p', c: 'D' })); });
    if(rel) o.slice().forEach(x => { if(!'PLD'.includes(x.c)) relativa(x.i, x).forEach(e => o.push({ i: e, n: x.n, c: x.c })); });
    return uniq(o); }
  const sujeto = (i, rel) => (w(i) in SUJ ? [{ i: i + 1, n: SUJ[w(i)], c: w(i) === 'it' ? 't' : 'p' }] : []).concat(np(i, rel).filter(x => !(w(i) in SUJ)));
  const objeto = i => (w(i) in OBJ ? [{ i: i + 1, c: OBJ[w(i)] }] : []).concat(['mine', 'ours'].includes(w(i)) ? [{ i: i + 1, c: 't' }] : [], np(i, true));
  function relativa(i, ant){
    const r = w(i), cosa = ant.c === 't' || ant.c === 'l' || ant.c === 'a', per = ant.c === 'p' || ant.c === 'a', o = [];
    const conHueco = j => sujeto(j, false).forEach(s => predicado(s.i, s.n, true).forEach(x => { if(!x.h) o.push(x.i); }));
    if((r === 'who' && per) || (r === 'which' && cosa) || r === 'that'){ predicado(i + 1, ant.n, false).forEach(x => o.push(x.i)); conHueco(i + 1); }
    if(r === 'where' && ant.c === 'l') sujeto(i + 1, false).forEach(s => predicado(s.i, s.n, false).forEach(x => o.push(x.i)));
    if(r === 'whose') nucleo(i + 1, '*', false).forEach(s => { predicado(s.i, s.n, false).forEach(x => o.push(x.i)); conHueco(s.i); });
    conHueco(i);   // sin pronombre: solo si viene otro sujeto
    return uniq(o); }
  // Complementos libres después del verbo: preposición + algo (o hueco), adverbios, tiempo
  function resto(i, h){ const o = [{ i, h }]; const z = [{ i, h }]; const vistos = new Set();
    while(z.length){ const x = z.pop(), key = x.i + '|' + x.h; if(vistos.has(key)) continue; vistos.add(key); o.push(x); const a = w(x.i);
      if(ADV.has(a) && !(h === null && a === 'there')) z.push({ i: x.i + 1, h: x.h });
      const p = PREP.has(a) ? x.i + 1 : (a === 'next' && w(x.i + 1) === 'to') ? x.i + 2 : 0;
      if(p){ if(x.h) z.push({ i: p, h: false }); objeto(p).forEach(y => z.push({ i: y.i, h: x.h })); if(/^(four|six|five|seven|nine|ten|night|noon|work)$/.test(w(p))) z.push({ i: p + 1, h: x.h }); }
      if((a === 'every' || a === 'last' || a === 'all') && /^(day|month|morning|night|week|year)$/.test(w(x.i + 1))) z.push({ i: x.i + 2, h: x.h }); }
    return uniq(o); }
  function atributo(i, h){ let o = []; let j = i; while(['very', 'too', 'still', 'always', 'not', 'really'].includes(w(j))) j++;
    if(ADJ.has(w(j)) || GENTILICIO.has(w(j))) o = o.concat(resto(j + 1, h));
    if(ADV.has(w(j)) || PREP.has(w(j)) || w(j) === 'next') o = o.concat(resto(j, h).filter(x => x.i > j));
    if(j === i || w(j - 1) === 'not' || w(j - 1) === 'still') objeto(j).forEach(y => { o = o.concat(resto(y.i, h)); });
    f(w(j), 'ing').forEach(v => { o = o.concat(complementos(j + 1, v, h)); });
    f(w(j), 'pp').forEach(v => { if(/t|b/.test(v.val)){ o = o.concat(resto(j + 1, h)); if(v.b === 'name') np(j + 1, false).forEach(y => o.push({ i: y.i, h })); } });
    return o; }
  function complementos(i, v, h){ let o = []; const t = v.val;
    if(/i|b/.test(t)) o = o.concat(resto(i, h));
    if(/t|b/.test(t)){ if(h) o = o.concat(resto(i, false)); objeto(i).forEach(y => { o = o.concat(resto(y.i, h)); }); }
    if(/m/.test(t) && !h) o = o.concat(resto(i, h));                                   // my parents met
    if(/d/.test(t)) objeto(i).filter(y => 'pP*'.includes(y.c)).forEach(y => { if(h) o = o.concat(resto(y.i, false)); objeto(y.i).forEach(z => { o = o.concat(resto(z.i, h)); }); });
    if(/k/.test(t)) objeto(i).forEach(y => { if(ADJ.has(w(y.i))) o = o.concat(resto(y.i + 1, h)); if(v.b === 'make') f(w(y.i), 'base').concat(w(y.i) === 'laugh' ? [{ val: 'i' }] : []).forEach(z => { o = o.concat(complementos(y.i + 1, z, h)); }); });
    if(/c/.test(t) && ADJ.has(w(i))) o = o.concat(resto(i + 1, h));
    if(/x/.test(t) && w(i) === 'up') o = o.concat(resto(i + 1, h));
    if(v.b === 'give' && w(i) === 'up') o = o.concat(resto(i + 1, h));
    return o; }
  function predicado(i, n, h){ let o = [];
    let j = i; while(['never', 'always', 'still', 'often', 'really'].includes(w(j))) j++;
    const a = w(j); let k = j + 1; while(['not', 'never', 'ever', 'already'].includes(w(k))) k++;
    if(a in BE && acuerda(BE[a], n)) o = o.concat(atributo(j + 1, h));
    if(a in HAVE && acuerda(HAVE[a], n)) f(w(k), 'pp').forEach(v => { o = o.concat(complementos(k + 1, v, h)); });
    if(a in DO && w(j + 1) === 'not' && acuerda(DO[a], n)) f(w(k), 'base').forEach(v => { o = o.concat(complementos(k + 1, v, h)); });
    if(MODAL.has(a)){ f(w(k), 'base').forEach(v => { o = o.concat(complementos(k + 1, v, h)); }); if(w(k) === 'be') o = o.concat(atributo(k + 1, h)); }
    f(a, 'past').forEach(v => { o = o.concat(complementos(j + 1, v, h)); });
    if(acuerda('s', n) && n !== '*') f(a, 's3').forEach(v => { o = o.concat(complementos(j + 1, v, h)); });
    if(acuerda('pI', n)) f(a, 'base').forEach(v => { o = o.concat(complementos(j + 1, v, h)); });
    return uniq(o); }
  const fin = l => l.some(x => x.i === N && !x.h);
  function frase(i){
    if(sujeto(i, true).some(s => fin(predicado(s.i, s.n, false)))) return true;
    if(w(i) === 'there' && w(i + 1) in BE) return np(i + 2, true).some(y => acuerda(BE[w(i + 1)], y.n) && fin(resto(y.i, false)));
    const q = w(i) === 'who' || w(i) === 'what' ? i + 1 : i;
    if(w(q) in BE) return sujeto(q + 1, true).some(s => acuerda(BE[w(q)], s.n) && ((q > i && s.i === N) || fin(atributo(s.i, false))));
    if(w(q) in DO) return sujeto(q + 1, false).some(s => acuerda(DO[w(q)], s.n) && f(w(s.i), 'base').some(v => fin(complementos(s.i + 1, v, q > i))));
    return false; }
  return frase(0) || np(0, true).some(x => x.i === N && x.c !== 'D');   // frase completa o grupo nominal (the boy who sings)
}
const SUELTAS = SET('next to last all ever already not of noon night day month morning week year four six five seven nine there and laugh mine ours who which that where whose what born up be');
const conocida = t => { const x = t.w; return !!(NOUN[x] || VERBO[x]) || x in DET || x in SUJ || x in OBJ || x in BE || x in HAVE || x in DO || MODAL.has(x) || INDEF.has(x) || ADJ.has(x) || ADV.has(x) || PREP.has(x) || GENTILICIO.has(x) || SITIOS.has(x) || PERSONAS_NOMBRE.has(x) || SUELTAS.has(x); };
function errors(s){ const e = [];
  String(s).split(/(?<=[.?!])\s+/).forEach(p => { const T = tokens(p); if(!T.length) return;
    const no = T.filter(t => !conocida(t)); if(no.length) return no.forEach(t => e.push('VOCABULARIO: no conozco «' + t.w + '»'));
    if(!analizar(T)) e.push('gramática: no se puede armar «' + p + '»'); });
  return e; }
const esVoc = e => /^VOCABULARIO/.test(e), ok = s => errors(s).length === 0, mal = s => errors(s).some(e => !esVoc(e));
const esEspanol = s => /[áéíóúñ¿¡]/i.test(s);

/* Preguntas donde otra opción es gramatical pero no va con la pista en español (revisadas a mano): id -> opción correcta. */
const CONTEXTO = {};

const W2 = s => s.split('|').map(x => x.trim()).filter(Boolean);
const MAL = W2(`The man which lives here is my uncle. | The car who I bought is red. | The man who he lives here is my uncle. | The movie that I saw it was great. | The movie I saw it was great. | The man lives here is my uncle. | I have a friend lives in Texas. | The house where has a garden is old.
  | The house which I live is old. | The town that I live is small. | I know a man who wife is a doctor. | I know a man whose his wife is a doctor. | I know a man whose the wife is a doctor. | The people who lives here are friendly. | The boy who play the guitar is my brother. | The book what I read was boring.
  | The woman what sells flowers is my aunt. | The restaurant where I visited is new. | The girl who she called me is here. | The keys which was on the table are mine. | The dog which it barks is old. | The boy whose bike it was stolen is sad. | The shoes that I bought them are black. | The house saw we is big.
  | The photos took you are beautiful. | The teacher where helped me is kind. | The friend whose helped me is kind. | The bus who goes to Boston is late. | The lady I talked to her was kind. | The hotel we stayed was cheap. | The students which study here are friendly.`);
const BIEN = W2(`The man who lives here is my uncle. | The man that lives here is my uncle. | The car which I bought is red. | The car that I bought is red. | The car I bought is red. | The movie I saw was great. | The house where I live is old. | The house which I live in is old. | The house I live in is old. | The town that I visited is small.
  | I know a man whose wife is a doctor. | The people who live here are friendly. | The man who I met is a pilot. | The man I met is a pilot. | The dog which barks is old. | The dog that barks is old. | The hotel where we stayed was cheap. | The hotel we stayed at was cheap. | The doctor whose son I met is kind.
  | She is the neighbor who's always singing. | My uncle is a farmer who grows coffee. | The boy whose bike was stolen is sad. | The lady I talked to was kind. | Do you know anyone who speaks Portuguese? | Is this the station where the train stops? | We visited the town where my mother was born. | The keys which were on the table are mine.`);

(async () => {
  console.log('Curso WHO, WHICH Y THAT (Etapa 8)');
  await test('el oráculo detecta los errores típicos (control del propio oráculo: ' + MAL.length + ' mal, ' + BIEN.length + ' bien)', () => {
    assert.deepStrictEqual(MAL.concat(BIEN).filter(s => errors(s).some(esVoc)), [], 'el control solo usa palabras conocidas');
    assert.deepStrictEqual(MAL.filter(s => !mal(s)), [], 'incorrectas que el oráculo acepta'); assert.deepStrictEqual(BIEN.filter(s => !ok(s)), [], 'correctas que el oráculo rechaza');
  });
  await test('una palabra desconocida da un mensaje claro de vocabulario, no un fallo opaco', () => {
    const e = errors('The zorb that I bought is red.'); assert(e.length === 1 && esVoc(e[0]) && e[0].indexOf('«zorb»') !== -1, e.join('; '));
  });
  if(process.env.LEO_SOLO_ORACULO === '1'){ console.log('\n' + passed + ' pruebas ok' + (failed ? ', ' + failed + ' FALLARON' : '') + ' (solo el oráculo)'); process.exit(failed ? 1 : 0); }
  const K = E.cargar('relativos');
  if(!K){ require('./omitir.js')('omitida: falta private/contenido/relativos.json (contenido privado, no esta en git)'); process.exit(process.exitCode || (failed ? 1 : 0)); }
  E.pruebas(K, test, {
    tema: 'relativas',
    topics: ['people', 'things', 'omit', 'where', 'rep'],
    writeOk: ['I have a friend who plays the guitar.', 'My dog is an animal that sleeps all day.', 'This is the school where I study.', 'I have a neighbor whose dog is big.', 'The girl who he likes is my cousin.', 'She has a job which she loves.'],
    writeBad: ['I have a friend who he plays.', 'My uncle is a man who he works in a bank.', 'I like my house very much.', 'I have a dog that it is brown.', 'I think that it is good.', 'who plays the guitar']
  });
  const ELEGIR = K.acts.concat(K.practice).filter(a => a.type === 'choice').map(a => ({ id: a.id, q: a.q, options: a.options, correct: a.options[a.answer] }))
    .concat(K.EXAM.filter(b => b.type === 'choice').map(b => ({ id: b.id, q: b.public.q, options: b.public.options, correct: b.answer.correct })));
  const ERRORES = K.acts.concat(K.practice).filter(a => a.type === 'error').map(a => ({ id: a.id, o: a.options, w: a.wrong, fix: a.fix })).concat(K.EXAM.filter(b => b.type === 'error').map(b => ({ id: b.id, o: b.public.options, w: b.public.options.indexOf(b.answer.correct), fix: b.answer.fix })));
  const frases = it => it.options.map(o => E.isEnglishLine(o) ? o : E.holeSentence(it.q, o));
  await test('vocabulario: el oráculo conoce todas las palabras que necesita (si falla, agregar la palabra a su lista; no es un error del curso)', () => {
    const v = new Set(); E.allCorrectSentences(K).map(x => x[1]).concat(...ELEGIR.map(frases)).filter(t => t && /[a-z]/.test(t) && !esEspanol(t)).forEach(t => errors(t).filter(esVoc).forEach(e => v.add(e + ' en: ' + t))); assert.deepStrictEqual(Array.from(v), []);
  });
  await test('nunca se enseña una estructura incorrecta: toda frase correcta del curso (pantallas, ejercicios, práctica y examen) pasa el oráculo', () => {
    const bad = []; const all = E.allCorrectSentences(K).map(x => x[1]).filter(t => /[a-z]/.test(t) && !esEspanol(t));
    assert(all.length > 200, 'frases analizadas: ' + all.length);
    all.forEach(t => errors(t).filter(e => !esVoc(e)).forEach(e => bad.push(e))); assert.deepStrictEqual(Array.from(new Set(bad)), []);
    let filas = 0; K.lessons.forEach(l => l.screens.forEach(s => {
      if(s.table && s.table.head[0] === 'Incorrecto') s.table.rows.forEach(r => { filas++; assert(/^Mal: /.test(r[0])); assert(mal(r[0].replace(/^Mal: /, '')), 'incorrecta parece correcta: ' + r[0]); });
    })); assert.strictEqual(filas, 15);
  });
  await test('una sola respuesta correcta: en cada pregunta de elegir, solo una opción cumple la gramática (o el sentido, revisado a mano)', () => {
    const bad = []; assert.strictEqual(ELEGIR.length, 20 + 15 + 30);
    ELEGIR.forEach(it => {
      if(CONTEXTO[it.id]){ if(it.correct !== CONTEXTO[it.id]) bad.push(it.id + ' contexto'); return; }
      const texts = frases(it); if(texts.some(x => !x)){ bad.push(it.id + ' sin frase'); return; }
      const good = texts.filter(ok); if(good.length !== 1) bad.push(it.id + ' correctas=' + good.length + ' ' + JSON.stringify(good.length ? good : texts));
      else if(it.options[texts.indexOf(good[0])] !== it.correct) bad.push(it.id + ' la correcta no coincide');
    });
    assert.deepStrictEqual(bad, []);
  });
  await test('who/that y which/that son intercambiables: nunca aparecen juntas como opciones, ni una frase marcada como error se vuelve la corrección con solo ese cambio', () => {
    const bad = [], igual = s => ' ' + E.norm(s).replace(/\b(who|which)\b/g, 'that') + ' ', tiene = (s, w) => (' ' + E.norm(s) + ' ').indexOf(' ' + w + ' ') !== -1;
    ELEGIR.forEach(it => { const o = it.options; if(o.some(x => tiene(x, 'that')) && o.some(x => tiene(x, 'who') || tiene(x, 'which'))) bad.push(it.id + ' ' + JSON.stringify(o)); });
    ERRORES.forEach(e => { const x = e.o[e.w]; if(igual(x) === igual(e.fix) && (tiene(x, 'that') || tiene(e.fix, 'that'))) bad.push(e.id + ' ' + x); });
    K.lessons.forEach(l => l.screens.forEach(s => { if(s.table && s.table.head[0] === 'Incorrecto') s.table.rows.forEach(r => { const x = r[0].replace(/^Mal: /, ''); if(igual(x) === igual(r[1]) && (tiene(x, 'that') || tiene(r[1], 'that'))) bad.push(r[0]); }); }));
    // con un animal, who no es una opción incorrecta (de las mascotas mucha gente dice who)
    ELEGIR.forEach(it => { if(it.options.indexOf('who') !== -1 && new RegExp('\\b(' + ANIMALES.join('|') + ') ___').test(it.q)) bad.push(it.id + ' who con animal'); });
    assert(!JSON.stringify([ELEGIR, ERRORES]).match(/\bwhom\b/i), 'whom no se evalúa');
    // escribir: la instrucción deja una sola palabra posible
    const TP = K.acts.concat(K.practice).filter(a => a.type === 'type').map(a => [a.id, a.q, a.accepted]).concat(K.EXAM.filter(b => b.type === 'type').map(b => [b.id, b.public.q, b.answer.accepted]));
    TP.forEach(([id, q, a]) => { if(/^that$/.test(a[0]) ? !/cuatro letras/.test(q) : /^(who|which)$/.test(a[0]) ? q !== 'Escribe who o which.' : /^(where|whose)$/.test(a[0]) ? q !== 'Escribe where o whose.' : !/paréntesis/.test(q)) bad.push(id + ' instrucción'); });
    assert.deepStrictEqual(bad, []);
  });
  await test('errores: solo la frase marcada tiene error y la corrección es correcta; escribir (solo la respuesta aceptada) y ordenar dan frases correctas', () => {
    const bad = []; assert.strictEqual(ERRORES.length, 15);
    ERRORES.forEach(e => { e.o.forEach((o, i) => { if(i === e.w ? !mal(o) : !ok(o)) bad.push(e.id + ' opcion ' + i + ' ' + o + ' ' + errors(o).join('; ')); }); if(!ok(e.fix)) bad.push(e.id + ' fix'); });
    const OTRA = { who: 'which', which: 'who', where: 'whose', whose: 'where' };
    K.acts.concat(K.practice).filter(a => a.type === 'type').map(a => [a.id, a.source, a.accepted[0]]).concat(K.EXAM.filter(b => b.type === 'type').map(b => [b.id, b.public.source, b.answer.accepted[0]])).forEach(([id, s, r]) => {
      if(!ok(E.fill(s, r))) bad.push(id + ' ' + E.fill(s, r)); if(OTRA[r] && !mal(E.fill(s, OTRA[r]))) bad.push(id + ' también acepta ' + OTRA[r]); });
    assert.deepStrictEqual(bad, []);
  });
  await E.servidor('relativos', test);
  console.log('\n' + passed + ' pruebas ok' + (failed ? ', ' + failed + ' FALLARON' : '')); process.exit(failed ? 1 : 0);
})();
