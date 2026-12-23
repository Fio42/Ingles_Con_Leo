#!/usr/bin/env node
/* Curso VOZ PASIVA (Etapa 8, miembros, APAGADO hasta que Leo lo apruebe): contenido, gramática, audio, guion,
   apagado y servidor.  Corre con:  node tools/tests/academia-voz-pasiva.test.js
   (PGlite para la parte del servidor: NODE_PATH=... o LEO_PGLITE_DIR=<carpeta con node_modules/@electric-sql/pglite>)
   Solo el control del oráculo (sin contenido): LEO_SOLO_ORACULO=1 node tools/tests/academia-voz-pasiva.test.js
   Antes de encender el curso: LEO_AUDIO_COMPLETO=1 node tools/tests/academia-voz-pasiva.test.js (exige todos los mp3). */
const assert = require('assert');
const E = require('./academia-etapa5-comun.js');
let passed = 0, failed = 0;
async function test(n, f){ try{ await f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.error('FALLA ' + n + '\n  ' + String(e.stack || e.message).split('\n').slice(0, 60).join('\n  ')); } }

/* ---- Oráculo de la VOZ PASIVA: diccionario y reglas escritos a mano, independientes del contenido ----
   1. be + participio: ni pasado (was wrote), ni verbo base, ni participio inventado (was writed), ni verbo sin pasiva (was happened).
   2. am/is/are/was/were, have/has y do/does concuerdan con el sujeto.
   3. Sin be no hay pasiva: The house built in 1990; The letter written by Ana; The car has repaired; The bridge will build.
   4. Preguntas y negativas con be, nunca con do/does/did (Did it was made?, It doesn't made).
   5. El agente va con by (no con for, from ni of) y con pronombre de objeto (by him).
   6. will/can/must... + be + participio; have/has/had + been + participio.
   7. Marcas de tiempo: is/are, will be y has been no van con yesterday, ago, last week, in 1990; was/were no va con tomorrow.
   Una palabra que el oráculo necesita y no conoce da «VOCABULARIO: ...» con la lista donde hay que agregarla. */
const W = s => s.trim().split(/\s+/), SET = s => new Set(W(s));
/* Irregulares: base/pasado/participio (con | si hay dos formas válidas en Estados Unidos). */
const IRREG = W(`be/was/been bear/bore/born|borne beat/beat/beaten become/became/become begin/began/begun bend/bent/bent bite/bit/bitten blow/blew/blown
  break/broke/broken bring/brought/brought build/built/built burn/burned|burnt/burned|burnt buy/bought/bought catch/caught/caught choose/chose/chosen come/came/come
  cost/cost/cost cut/cut/cut dig/dug/dug do/did/done draw/drew/drawn dream/dreamed/dreamed drink/drank/drunk drive/drove/driven eat/ate/eaten fall/fell/fallen
  feed/fed/fed feel/felt/felt fight/fought/fought find/found/found fly/flew/flown forbid/forbade/forbidden forget/forgot/forgotten forgive/forgave/forgiven
  freeze/froze/frozen get/got/gotten|got give/gave/given go/went/gone grow/grew/grown hang/hung/hung have/had/had hear/heard/heard hide/hid/hidden hit/hit/hit
  hold/held/held hurt/hurt/hurt keep/kept/kept know/knew/known lay/laid/laid lead/led/led leave/left/left lend/lent/lent let/let/let light/lit/lit lose/lost/lost
  make/made/made mean/meant/meant meet/met/met overcome/overcame/overcome pay/paid/paid prove/proved/proven|proved put/put/put quit/quit/quit read/read/read
  rebuild/rebuilt/rebuilt rewrite/rewrote/rewritten ride/rode/ridden ring/rang/rung rise/rose/risen run/ran/run say/said/said see/saw/seen seek/sought/sought sell/sold/sold
  send/sent/sent set/set/set sew/sewed/sewn|sewed shake/shook/shaken shine/shone/shone shoot/shot/shot show/showed/shown|showed shut/shut/shut sing/sang/sung sink/sank/sunk
  sit/sat/sat sleep/slept/slept speak/spoke/spoken spend/spent/spent spill/spilled/spilled spread/spread/spread stand/stood/stood steal/stole/stolen stick/stuck/stuck
  sting/stung/stung strike/struck/struck sweep/swept/swept swim/swam/swum take/took/taken teach/taught/taught tear/tore/torn tell/told/told think/thought/thought
  throw/threw/thrown understand/understood/understood wake/woke/woken wear/wore/worn weave/wove/woven win/won/won write/wrote/written`);
const REG = W(`accept add admire allow announce answer appear approve arrange arrest arrive ask attack attend award bake base bless boil book borrow brush call cancel capture carry
  celebrate change charge check clean clear climb close collect complete compose connect consider construct control cook copy correct cover create cross cry damage dance decide decorate
  deliver describe design destroy develop die direct disappear discover discuss display divide download drop dry earn edit elect employ end enjoy exist expect explain explore export
  export express fill film finish fire fix fold follow force fry grill guide happen harvest hate help hire host hug identify import improve include increase influence inform injure
  inspect inspire install interview introduce invent invite iron issue join kick kill kiss land last laugh launch learn lift like listen live load locate lock look love mail manage mark marry
  measure mention milk miss mix move name need notice obey occur offer open order organize own pack paint park pass perform persuade pick plan plant play polish post pour practice
  prefer prepare present press print produce promise promote protect publish pull punish push question raise reach receive recommend record recycle reduce refuse release remain remember
  remodel remove rent repair repeat replace reply report request require rescue reserve respect restore return review rob save scare schedule search seem separate serve share ship shout sign smell
  smile solve stay start stop store study surprise surround talk taste test thank tie touch tow translate transport travel trap treat try turn type update upload use vaccinate visit wait
  walk want warn wash waste watch water wrap work worry yell cause compare confirm contain count deserve donate email enter grate injure interrupt invade slice squeeze supply support
  text translate chop peel roast assemble manufacture renovate demolish found trim feature adopt attach apply assign ban broadcast honor heal illustrate knock melt mow narrate operate owe
  photograph preserve program recognize renew scan select stamp stitch sponsor sort steam toast unlock vote weigh witness view adore depend belong agree rain snow admit inherit rate spell score heat cool chill season mash stir reserve invest charge deposit withdraw sponsor frame dust vacuum mop rinse fold hammer drill rescue ruin crash scratch label seal shred sculpt knit embroider compile test ignore invoice process review evaluate grade punish praise reward award accuse blame`.replace('withdraw ', ''))
  .filter(v => !['broadcast', 'milk'].includes(v)).concat('milk');
const DOBLA = SET('stop plan rob ship drop wrap prefer hug chop trim ban occur admit trap scan'), FORM = {}, VERBO = {};
const put = (w, v, k) => { (FORM[w] = FORM[w] || []).push({ v, k }); };
const conS = v => /(s|x|z|ch|sh|o)$/.test(v) ? v + 'es' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ies' : v + 's';
const conEd = v => DOBLA.has(v) ? v + v.slice(-1) + 'ed' : /e$/.test(v) ? v + 'd' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ied' : v + 'ed';
const conIng = v => v === 'be' ? 'being' : v === 'die' ? 'dying' : v === 'tie' ? 'tying' : (DOBLA.has(v) || /^(begin|cut|dig|forget|get|hit|let|put|quit|run|set|shut|sit|swim|win|forbid)$/.test(v)) ? v + v.slice(-1) + 'ing' : /[^eo]e$/.test(v) ? v.slice(0, -1) + 'ing' : v + 'ing';
IRREG.forEach(x => { const [b, p, q] = x.split('/'); VERBO[b] = 1; if(b === 'be') return; put(b, b, 'base'); put(b === 'have' ? 'has' : conS(b), b, 's3'); put(conIng(b), b, 'ing'); p.split('|').forEach(y => put(y, b, 'past')); q.split('|').forEach(y => put(y, b, 'pp')); });
Array.from(new Set(REG)).forEach(b => { VERBO[b] = 1; put(b, b, 'base'); put(conS(b), b, 's3'); put(conIng(b), b, 'ing'); put(conEd(b), b, 'past'); put(conEd(b), b, 'pp'); });
put('broadcast', 'broadcast', 'base'); put('broadcast', 'broadcast', 'past'); put('broadcast', 'broadcast', 'pp'); put('canceled', 'cancel', 'pp');
/* Participios inventados: speaked, wroted, spokened, maden, builded, tooken... (solo si la forma no existe). */
IRREG.forEach(x => { const [b, p, q] = x.split('/'); if(b === 'be') return; const c = [conEd(b), b + b.slice(-1) + 'ed', b + 'n', b + 'en'];
  p.split('|').concat(q.split('|')).forEach(y => c.push(/e$/.test(y) ? y + 'd' : y + 'ed', y + 'n', y + 'en', y + y.slice(-1) + 'en')); c.forEach(y => { if(!FORM[y]) put(y, b, 'inv'); }); });
W('writen/write gaved/give stoled/steal builted/build cutted/cut putted/put hitted/hit').forEach(x => { const [w, v] = x.split('/'); if(!FORM[w]) put(w, v, 'inv'); });
const SIN_PASIVA = SET('happen arrive die appear disappear come go sleep exist occur seem remain rise fall sit stay belong cry laugh smile become live travel last depend agree rain snow cost have listen wait lie work talk look shine');
/* Verbos que piden objeto: con una COSA de sujeto y sin objeto, falta be. */
const TRANS = SET(`make sell build write paint invent discover clean repair fix wash speak eat drink create design publish produce deliver send translate take steal buy bring find direct compose sing
  construct destroy use give show teach invite arrest pay sew sign hire organize plant decorate install remove replace record visit see know keep put choose throw hold hear say tell do manufacture export import collect
  rebuild renovate restore require need love cancel iron serve paint polish recycle rescue elect injure wear draw cut feed perform film protect call name lose read cover damage forget prepare rent repeat solve update
  water celebrate print announce approve complete check catch hide lock park pick order offer grow play study drive found interview introduce capture watch raise bake cook develop mail post pack reserve save wrap demolish`);
/* Con estos, una cosa nunca es quien hace la acción, aunque haya algo después (The letter wrote Ana). */
const ESTRICTO = SET('write paint build invent discover repair fix wash speak eat drink publish compose sing construct steal buy sew sign hire translate design direct rebuild plant invite arrest wear draw iron film elect teach pay rent');
/* Verbos que también se usan sin objeto con cosas (The store opens at nine; The cake baked for an hour). */
const ERGATIVO = SET('open close start stop finish change break grow burn cook bake move end sell begin increase develop play read wash');
const DOS_OBJ = SET('give show send tell offer teach pay ask call name elect lend award promise charge consider bear');
const A_ALGUIEN = SET('give show send tell offer teach pay sell bring take deliver explain read write mail email present introduce describe lend award donate promise connect compare return invite leave marry say announce throw report recommend rent know speak serve ship pass');
const DET = SET('the a an my your his her its our their this that these those some any no each every both another many much few several all most other'),
  POS = SET('my your his her its our their'), NUM = SET('one two three four five six seven eight nine ten eleven twelve twenty thirty forty fifty hundred thousand million millions thousands hundreds');
const PREP = SET('in on at from for with by to of near about into during since until under over behind between after before without around through against as than like inside outside across every last next ago per');
const ADV = SET(`always usually often sometimes never still already just also only now carefully currently recently finally first really probably rarely seldom soon today tomorrow yesterday tonight here there everywhere
  very too so quite well badly quickly slowly ever yet again once twice completely totally officially originally mostly mainly widely normally generally frequently daily weekly monthly later easily even almost immediately
  beautifully professionally freshly correctly suddenly early late outdoors online abroad together then anymore not automatically hardly nearly newly locally perfectly simply properly traditionally commonly regularly safely
  specially exactly secretly accidentally successfully definitely certainly maybe perhaps down up off out away`);
const ADJ = SET(`new old big small large tall short long high low good bad great nice beautiful ugly easy difficult hard important famous popular expensive cheap free busy happy sad angry tired hungry thirsty sick ill
  ready open clean dirty dry wet hot cold warm cool empty full safe dangerous interesting boring exciting delicious fresh sweet salty spicy healthy strong weak young modern ancient traditional different same similar
  special perfect wrong right correct true false late early fast slow quiet loud noisy dark bright heavy light rich poor kind friendly funny smart intelligent careful afraid proud sure possible impossible necessary
  available responsible married interested excited bored worried surprised closed broken lost comfortable amazing wonderful huge tiny wide narrow deep round red blue green yellow black white brown gray orange pink purple
  local national international american mexican italian japanese chinese colombian spanish french german brazilian peruvian canadian british indian swiss public private official main favorite real useful colorful best better
  worst worse more less older newer bigger smaller oldest biggest wooden fine okay alone alive dead asleep awake polite electric whole historic nervous calm crowded known located own daily electronic extra final
  little shy lazy brave honest patient quick rare round square flat sharp smooth rough elegant modest severe serious careless curious generous hungry lucky single simple active passive natural plastic golden silver organic frozen homemade handmade secret silent soft thick thin tasty typical unique usual visible wild`);
const PRON = { i: 'I', you: 'p', we: 'p', they: 'p', he: 's', she: 's', it: 's', this: 's', that: 's', these: 'p', those: 'p', everyone: 's', everybody: 's', someone: 's', somebody: 's', nobody: 's', nothing: 's', everything: 's', something: 's', anything: 's', anyone: 's', both: 'p', many: 'p', one: 's' };
const PERSONAL = SET('i you we they he she it'), OBJ = SET('me him her us them you it whom');
const WH = SET('what where when who why how which whose whom');
const BE = { am: 'I', is: 's', are: 'p', was: 'sI', were: 'p', "'m": 'I', "'re": 'p', "'s": 's' };
const MODAL = SET("will can could must should may might would 'll shall"), HAVE = { have: 'pI', has: 's', had: '*', "'ve": 'pI' }, DO = { do: 'pI', does: 's', did: '*' };
/* Sustantivos de COSA (sin -s; el plural se deduce) y de PERSONA o grupo (pueden hacer la acción). */
const COSA = SET(`letter house book car cake bread cheese pizza coffee tea milk rice food meal lunch dinner breakfast soup taco burrito tortilla sandwich chocolate sugar corn egg fruit apple banana orange vegetable potato tomato meat fish chicken
  window door room floor kitchen bathroom bedroom wall roof building bridge road street tower museum church castle temple pyramid palace hospital school office hotel restaurant store shop mall library park garden stadium airport station
  photo picture painting portrait song movie film novel poem story play article newspaper magazine email message report document contract test exam homework exercise question answer lesson class course language english spanish french portuguese german italian
  clothes shirt shoe dress jacket hat uniform jean pant sock bag wallet purse key watch ring jewel toy ball bicycle bike motorcycle bus train plane truck boat ship engine tire phone telephone cellphone computer laptop tablet television tv radio camera screen light lamp battery
  table chair desk bed sofa box bottle glass cup plate dish knife furniture package gift present flower tree plant paper wood gold money bill ticket passport game match goal party wedding meeting concert festival event trophy prize medal
  problem mistake project plan idea decision law rule house homework medicine vaccine electricity water juice wine beer oil trash garbage statue monument city town website app program video password file city product item order reservation appointment
  room thing work name flag map menu recipe cookie pie salad ice cream jean bean mirror gate fence pool lake river field farm factory apartment airplane sign card invitation snack burger lock machine part piece sandal coat blanket pillow carpet curtain guitar piano instrument
  sweater suitcase luggage umbrella pencil pen notebook textbook dictionary chapter page speech joke tradition holiday celebration ceremony cathedral invoice branch leaf goal bill visa mall mural sculpture symphony opera album video lyric ingredient noodle steak seafood cereal yogurt butter honey soda smoothie glove boot belt scarf necklace bracelet earring roof ceiling stair garage basement balcony elevator sink oven stove fridge refrigerator microwave tool nail brick stone metal glass steel concrete chart form office data record package parcel letterbox seat row score rule crop field forest beach island mountain village neighborhood avenue highway tunnel port market bakery pharmacy clinic gym lab laboratory theater gallery exhibition sentence word paragraph verb quiz grade certificate diploma degree account payment receipt check coin lightbulb bulb penicillin internet laundry sheet towel cotton leather avocado grape sushi pasta paella pupusa arepa empanada tamale mole salsa guacamole`);
const PERSONA = SET(`mom mother dad father brother sister son daughter grandmother grandfather grandma grandpa grandparent parent uncle aunt cousin wife husband baby child children boy girl man woman men women kid people person friend neighbor teacher student doctor nurse dentist engineer architect
  artist painter writer author singer actor actress director chef cook waiter waitress mechanic plumber electrician police officer thief thieves driver pilot farmer worker employee boss manager secretary lawyer judge president king queen scientist inventor explorer player team coach company bank
  government family group band class guest customer client tourist visitor owner mayor journalist photographer musician dancer soldier firefighter baker gardener cleaner tailor carpenter builder designer programmer computer machine robot dog cat bird animal storm fire hurricane earthquake
  wind rain staff crew committee university students committee everyone somebody someone nobody publisher editor librarian volunteer expert roommate classmate colleague partner patient candidate winner goalkeeper assistant guard reporter emperor roman aztec maya inca spaniard egyptian mayan mail carrier`);
const LUGAR = SET('mexico colombia peru spain brazil argentina chile ecuador japan china italy france germany canada england india cuba venezuela guatemala honduras bolivia uruguay paraguay panama portugal switzerland korea egypt greece australia africa america europe asia texas florida california paris london rome madrid bogota lima miami chicago boston york united states states city puerto rico costa el salvador dominican republic nicaragua christmas easter halloween monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december english spanish french portuguese german italian');
const NOMBRE_S = SET('carlos luis james lucas marcos nicolas andres cervantes texas honduras paris jesus thomas charles chris moises tomas mercedes dolores santos torres'), SING_S = SET('bus glass class dress address news boss business tennis kiss princess waitress actress gas mathematics physics politics lens process access success series illness campus illness crisis analysis grass mess pass guess press witness virus cactus canvas chess moss');
const PLUR = SET('people children men women police mice teeth feet geese clothes lives'), DOBLE = SET('fish sheep data staff series species team family states deer');
const SUBST_VERBO = SET(`answer book bread call change check cook copy cover cut damage dance design display download dream drink end film fire fish fight help hug influence iron kiss light like lock look love mail mark milk name need offer order paint park plan plant play post present press
  print program promise question report rent repair request rescue return review ride ring run search set ship show sign smell start stop store study support surprise talk taste test text tie touch toast try turn type update use view visit vote walk wash water watch wave work award interview email plants flies laugh
  record schedule supply waste host guide issue land lead lift load pack pass match copy break catch run win stand stamp slice sponsor steam roast grill peel mix kick force export import increase estimate last clean dry open clear empty found left close close separate correct complete live own calls orders`);
const FIN_PAS = /\b(yesterday|ago|last (night|week|weekend|month|year|summer|winter|spring|fall|century|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|in (the )?(1[0-9]{3}|200\d|201\d|(ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen) [a-z]+|(twenties|thirties|forties|fifties|sixties|seventies|eighties|nineties)))\b/;
const TIEMPO = SET('morning afternoon evening night day week weekend month year century hour minute time moment ago summer winter spring season'), QUANT = SET('lot lots most some all half plenty many none any both few several much part majority');

function tokens(s){
  return String(s).replace(/[‘’]/g, "'").replace(/\([^)]*\)/g, ' ').replace(/\b(w)on't\b/ig, 'will not').replace(/\bcan't\b/ig, 'can not').replace(/\bcannot\b/ig, 'can not').replace(/n't\b/ig, ' not')
    .replace(/\b(i|you|we|they|he|she|it|that|this|what|who|where|when|how|there|here|everything|everyone)'(m|re|s|ve|ll|d)\b/ig, "$1 '$2").replace(/["«»:;]/g, ' , ').replace(/,/g, ' , ').replace(/[^A-Za-z0-9ÁÉÍÓÚÑÜáéíóúñü', -]/g, ' ')
    .split(/\s+/).filter(Boolean).map(x => ({ w: x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), cap: /^[A-ZÁÉÍÓÚÑ]/.test(x) }));
}
const f = (w, k) => (FORM[w] || []).find(x => k.split(' ').includes(x.k));
const esAux = w => w in BE || MODAL.has(w) || w in HAVE || w in DO;
const sing = w => PLUR.has(w) ? w : [w, w.replace(/s$/, ''), w.replace(/es$/, ''), w.replace(/ies$/, 'y'), w.replace(/ves$/, 'fe')].find(x => COSA.has(x) || PERSONA.has(x)) || w;
const esPoses = w => /[a-z]'s$/.test(w) || /s'$/.test(w);
const esDet = w => DET.has(w) || NUM.has(w) || /^\d+$/.test(w) || esPoses(w);
/* ¿La palabra k de la lista es aquí un verbo? (paint/work/visit pueden ser sustantivos; the broken window no es verbo) */
function verboEn(c, k){
  const w = c[k].w, p = k ? c[k - 1].w : ''; if(!FORM[w]) return false;
  if(c[k].cap && k > 0) return false;
  if(['i', 'you', 'we', 'they', 'he', 'she', 'it'].includes(p) || (k === 1 && ['this', 'these', 'those', 'that'].includes(p) && (!c[2] || PREP.has(c[2].w)))) return true;
  if(esDet(p) || PREP.has(p) || (ADJ.has(p) && !f(p, 'pp') && !(k === 1 && LUGAR.has(p) && !SUBST_VERBO.has(w))) || p === 'very') return false;
  if((PREP.has(w) || ADJ.has(w)) && !f(w, 'pp past')) return false;
  if(k === 0) return !SUBST_VERBO.has(w) || (!!c[1] && esDet(c[1].w));
  if(f(w, 'ing') && !f(w, 'base')) return false;
  if(COSA.has(sing(w)) && !(c[k + 1] && (esDet(c[k + 1].w) || c[k + 1].w === 'by' || OBJ.has(c[k + 1].w)))) return !!(FORM[w] && f(w, 'pp past') && !f(w, 'base'));
  return true;
}
/* Sujeto: número ('s', 'p', 'I' o '*' si no se puede saber) y clase ('cosa', 'persona', '?'). */
function sujeto(r){
  r = r.filter(x => !ADV.has(x.w)); while(r.length && r[0].w === 'and') r = r.slice(1);
  if(!r.length) return { n: '*', k: '*' };
  if(r[0].w === 'how' && r[1] && ['many', 'much'].includes(r[1].w)) r = r.slice(1);
  if(WH.has(r[0].w)) { if(r.length === 1) return { n: '*', k: '*' }; r = r.slice(1); }
  if(PREP.has(r[0].w)){ const j = r.findIndex((x, i) => i > 1 && (x.w in PRON || esDet(x.w))); if(j > 0) r = r.slice(j); else return { n: '*', k: '*' }; }
  const u = r[r.length - 1].w; if(PERSONAL.has(u)) { const y = r.some(x => x.w === 'and'); return { n: y ? 'p' : PRON[u], k: u === 'it' ? 'cosa' : u === 'they' && r.length === 1 ? '*' : 'persona' }; }
  if(r.length === 1 && r[0].w in PRON) return { n: PRON[r[0].w], k: ['this', 'these', 'that', 'those', 'everything'].includes(r[0].w) ? 'cosa' : '*' };
  if(QUANT.has(r[0].w) || (r[1] && r[0].w === 'a' && QUANT.has(r[1].w))){ const j = r.findIndex(x => x.w === 'of'); if(j > 0 && r[j + 1]) return sujeto(r.slice(j + 1)); }
  if(r[0].w === 'one' && r[1] && r[1].w === 'of'){ const z = sujeto(r.slice(2)); return { n: 's', k: z.k }; }
  if(r[0].w === 'hundreds' || r[0].w === 'thousands' || r[0].w === 'millions') return Object.assign(sujeto(r.slice(r[1] && r[1].w === 'of' ? 2 : 1)), { n: 'p' });
  let e = r.length; for(let i = 1; i < r.length; i++) if(PREP.has(r[i].w) || (!esDet(r[i - 1].w) && !ADJ.has(r[i - 1].w) && i < r.length && f(r[i].w, 'pp') && !f(r[i].w, 'base'))) { e = i; break; }
  const np = r.slice(0, e), h = np[np.length - 1], w = h.w, b = sing(w), d = np[0].w;
  const nombre = (h.cap && !COSA.has(b) && !PERSONA.has(b) && !LUGAR.has(w) && np.length <= 3 && !esDet(d) && !/[^s]s$/.test(w)) || NOMBRE_S.has(w);
  const k = nombre || PERSONA.has(b) ? 'persona' : COSA.has(b) || LUGAR.has(w) ? 'cosa' : '?';
  let n; if(np.some(x => x.w === 'and')) n = 'p'; else if(DOBLE.has(w)) n = '*'; else if(['a', 'an', 'this', 'each', 'every', 'another', 'one'].includes(d)) n = 's'; else if(['these', 'those', 'many', 'few', 'several', 'both'].includes(d) || (NUM.has(d) && d !== 'one')) n = 'p';
  else n = PLUR.has(w) || (/s$/.test(w) && !SING_S.has(w) && !nombre) ? 'p' : 's';
  return { n, k, w };
}
/* Fin del grupo nominal que empieza en j (sujeto después del auxiliar en las preguntas). */
function finNP(c, j){
  if(j >= c.length) return j; if(PERSONAL.has(c[j].w)) return j + 1;
  let k = j, nucleo = false;
  while(k < c.length){ const w = c[k].w;
    if(k > j && w === 'and' && c[k + 1]){ k++; nucleo = false; continue; }
    if(w === 'of' && nucleo){ k++; nucleo = false; continue; }
    if(esDet(w) && !nucleo){ k++; if(['this', 'these', 'those', 'that'].includes(w) && c[k] && (PREP.has(c[k].w) || f(c[k].w, 'pp inv'))) return k; continue; }
    if(PREP.has(w) || ADV.has(w) || esDet(w) || w in BE || w === 'be' || w === 'been' || w === 'being') break;
    if(nucleo && (ADJ.has(w) || (FORM[w] && verboEn(c, k)) || f(w, 'ing') || (SUBST_VERBO.has(w) && !COSA.has(w)))) break;
    if(!ADJ.has(w)) nucleo = !(f(w, 'pp') && !f(w, 'base') && k > j); k++; }
  return k;
}
const saltaAdv = (c, j) => { while(j < c.length && ADV.has(c[j].w) && !(['here', 'there'].includes(c[j].w))) j++; return j; };
const esAgente = (c, j) => { let k = j; while(c[k] && (esDet(c[k].w) || ADJ.has(c[k].w))) k++; const x = c[k]; if(!x || TIEMPO.has(x.w)) return false;
  return OBJ.has(x.w) && x.w !== 'it' || PERSONAL.has(x.w) && x.w !== 'it' || PERSONA.has(sing(x.w)) || (x.cap && !LUGAR.has(x.w) && !COSA.has(sing(x.w))); };
const conObjeto = (c, j) => { const x = c[j]; if(!x) return false; if(['every', 'last', 'next', 'by', 'this', 'that', 'a', 'an', 'the', 'several', 'many', 'some', 'few', 'one', 'two', 'three', 'all'].includes(x.w) && c.slice(j + 1, j + 4).some(y => TIEMPO.has(y.w) || y.w === 'ago')) return false; return !PREP.has(x.w) && !ADV.has(x.w) && x.w !== 'and' && !(ADJ.has(x.w) && !c[j + 1]); };

function clausula(c, ctx, errs, est){
  const add = x => errs.push(x), n = c.length; let grupos = 0;
  const concuerda = (perm, s, w) => { if(perm === '*' || s.n === '*' || perm.indexOf(s.n) !== -1) return; add('concordancia: ' + w + ' con sujeto ' + ({ s: 'singular', p: 'plural', I: 'I' })[s.n]); };
  const activaSinObjeto = (j, v, s, forma) => {   // verbo activo v en j con sujeto s
    if(ctx.rel || (WH.has(c[0].w) && c[0].w !== 'when' && c[0].w !== 'where' && c[0].w !== 'how' && c[0].w !== 'why')) return; const o = conObjeto(c, j + 1), by = !o && c.some((y, z) => z > j && y.w === 'by' && esAgente(c, z + 1));
    if(TRANS.has(v) && by) return add('agente con by pero falta be: ' + forma);
    if(s.k === 'cosa' && ESTRICTO.has(v) && !(ERGATIVO.has(v) && !o)) return add('una cosa no hace la acción, falta be (pasiva): ' + forma);
    if(s.k === 'cosa' && TRANS.has(v) && !ERGATIVO.has(v) && !o) return add('falta be (pasiva sin be): ' + forma);
    if(s.k === 'persona' && ['invite', 'arrest', 'hire', 'rescue', 'elect', 'injure'].includes(v) && !o) return add('falta be (pasiva sin be): ' + forma);
    if(s.k === '?' && TRANS.has(v) && !ERGATIVO.has(v) && !o) add('VOCABULARIO: no sé si «' + s.w + '» es cosa o persona (agregar a COSA o PERSONA)');
  };
  const pasiva = (j, tipo, x) => {   // participio en j
    const v = x.v, a = c[j + 1], resto = c.map(y => y.w).join(' ') + ' ' + ctx.cola;
    if(SIN_PASIVA.has(v) && !(v === 'go' || (v === 'look' && a && ['for', 'after'].includes(a.w)) || (v === 'talk' && a && a.w === 'about') || (v === 'listen' && a && a.w === 'to'))) return add('verbo sin pasiva: ' + c[j].w);
    if(FIN_PAS.test(resto) && ['pres', 'perf', 'modal'].includes(tipo) && !(tipo === 'perf' && /\bsince\b/.test(resto))) add('tiempo: marca de pasado con ' + tipo);
    if(tipo === 'pas' && /\b(tomorrow|next (week|month|year|monday|friday|summer))\b/.test(resto)) add('tiempo: was/were con futuro');
    if(tipo === 'pas' && /\bsince\b/.test(resto)) add('tiempo: since pide have/has been');
    const hayBy = c.slice(j).some(y => y.w === 'by');
    for(let k = j + 1; k < n; k++){ const w = c[k].w;
      if(w === 'for' && !hayBy && esAgente(c, k + 1) && !['know', 'reserve', 'look'].includes(v)) add('for en lugar de by para el agente (si es el beneficiario, revisar la frase y agregarla a PARA_OK)');
      if((w === 'of' || (w === 'from' && !['steal', 'take', 'borrow', 'receive', 'buy', 'bring', 'send', 'hide'].includes(v))) && k === j + 1 && !hayBy && esAgente(c, k + 1)) add(w + ' en lugar de by para el agente');
      if(w === 'to' && k === j + 1 && !hayBy && esAgente(c, k + 1) && !A_ALGUIEN.has(v)) add('to en lugar de by para el agente');
      if(w === 'by' && c[k + 1] && ['i', 'he', 'she', 'we', 'they', 'my', 'your', 'our', 'their'].includes(c[k + 1].w) && (!POS.has(c[k + 1].w) || !c[k + 2])) add('by + pronombre de sujeto'); }
    if(a && !DOS_OBJ.has(v)){
      if(a.cap && esAgente(c, j + 1)) add('falta by antes del agente');
      else if((POS.has(a.w) || ['the', 'a', 'an', 'this', 'that', 'these', 'those', 'me', 'him', 'us', 'them'].includes(a.w)) && conObjeto(c, j + 1)) add('pasiva con objeto: ' + c[j].w + ' ' + a.w); }
  };
  const hueco = (j, tipo, s) => {   // lo que sigue a be; devuelve el índice revisado
    if(c[j] && c[j].w === 'no' && c[j + 1] && f(c[j + 1].w, 'pp')){ add('negación con no en lugar de not'); return j + 1; }
    j = saltaAdv(c, j); const x = c[j]; if(!x) return n; const w = x.w;
    if(w === 'being'){ if(tipo === 'perf' || tipo === 'modal') { add('being mal usado'); return j; } return hueco(j + 1, tipo + '-cont', s); }
    if(w === 'been' || w === 'be' || w in BE || w in HAVE || w in DO && w !== 'do' || MODAL.has(w)){ if(w === "'s") return j; add('be + ' + w); return hueco(j + 1, 'mal', s); }
    if(esDet(w) || w in PRON || PREP.has(w) || WH.has(w) || w === 'here' || w === 'there' || w === 'and' || w === 'or') return j;
    const pp = f(w, 'pp'); if(pp){ if(c[j + 1] && ADJ.has(w) && !['by', 'for'].includes(c[j + 1].w)){ if(tipo === 'pres' && FIN_PAS.test(c.map(y => y.w).join(' '))) add('tiempo: marca de pasado con is/are'); return j; } est.pasiva = true; pasiva(j, tipo, pp); return j; }
    if(ADJ.has(w)){ if(tipo === 'pres' && FIN_PAS.test(c.map(y => y.w).join(' '))) add('tiempo: marca de pasado con is/are'); if(f(w, 'base') && c.some((y, z) => z > j && y.w === 'by')) add('be + verbo sin participio: ' + w); return j; }
    const inv = f(w, 'inv'); if(inv){ add('participio inventado: ' + w); return j; }
    const past = f(w, 'past'); if(past){ add('pasado en lugar de participio: ' + w); return j; }
    const ing = f(w, 'ing'); if(ing){ if(s.k === 'cosa' && TRANS.has(ing.v) && !(ERGATIVO.has(ing.v) && !['sell', 'read', 'wash', 'bake'].includes(ing.v)) && !conObjeto(c, j + 1) || (tipo === 'modal' && s.k === 'cosa' && !conObjeto(c, j + 1)) || (c[j + 1] && c[j + 1].w === 'by' && TRANS.has(ing.v) && esAgente(c, j + 2))) add('-ing en lugar de participio: ' + w); return j; }
    if(x.cap) return j;
    const act = f(w, 'base s3'); if(act && !(COSA.has(sing(w)) && c[j + 1] && FORM[c[j + 1].w])){ add('be + verbo sin participio: ' + w); return j; }
    if(COSA.has(sing(w)) || PERSONA.has(sing(w))) return j;
    if(c[j + 1] && !PREP.has(c[j + 1].w) && !ADV.has(c[j + 1].w) && (COSA.has(sing(c[j + 1].w)) || PERSONA.has(sing(c[j + 1].w)))) return j;
    add('VOCABULARIO: no conozco «' + w + '» después de be (agregar a IRREG o REG si es verbo, a ADJ si es adjetivo, o a COSA/PERSONA)'); return j;
  };
  const invertido = i => { const r = c.slice(0, i), a = c[saltaAdv(c, i + 1)]; if(!a) return false;
    if(r.length === 0) return !ctx.cont; const wh = WH.has(r[0].w) || (r[1] && PREP.has(r[0].w) && WH.has(r[1].w));
    if(!wh || (r[r.length - 1].w in PRON && !WH.has(r[r.length - 1].w))) return false; if(ctx.cont && !ctx.q) return false;
    return PERSONAL.has(a.w) || esDet(a.w) || a.cap || (!FORM[a.w] && !ADJ.has(a.w) && !PREP.has(a.w) && a.w !== 'being' && a.w !== 'been' && a.w !== 'be') || (SUBST_VERBO.has(a.w) && COSA.has(a.w) && !f(a.w, 'pp')); };
  const aux = c.findIndex((x, i) => esAux(x.w) && !(i && esDet(c[i - 1].w) && ['can', 'will'].includes(x.w)));
  for(let i = 0; i < n; i++){
    const w = c[i].w; if(!esAux(w) && w !== 'be' && w !== 'been') continue; if(['can', 'will', 'may'].includes(w) && i && (esDet(c[i - 1].w) || (w === 'may' && PREP.has(c[i - 1].w)))) continue;
    est.verbo = true;
    if(w === 'be'){ if(i === 0) { i = hueco(1, 'inf', { k: '*' }); continue; } const p = c[i - 1].w; if(p !== 'to' && p !== 'let') add('be sin conjugar'); i = hueco(i + 1, 'inf', { k: '*' }); continue; }
    if(w === 'been'){ add('been sin have/has'); i = hueco(i + 1, 'mal', { k: '*' }); continue; }
    if(i && (c[i - 1].w === 'not' || c[i - 1].w === 'no')) add('not va después de ' + w);
    const inv = invertido(i); let j = i + 1, s;
    if(inv){ const a = saltaAdv(c, i + 1); if(i === 0 && f(c[a].w, 'pp inv') && !['do', 'does', 'did'].includes(w) && !COSA.has(c[a].w) && !c[a].cap) { add('orden: el sujeto va después de ' + w); s = { n: '*', k: '*' }; j = a; }
      else { j = finNP(c, a); s = sujeto(c.slice(a, j)); } }
    else { s = grupos ? { n: '*', k: '*' } : ctx.rel && i <= 1 ? sujeto(ctx.rel) : sujeto(c.slice(0, i)); if(c.slice(0, i).some(x => x.w === 'there' || x.w === 'here')) s = { n: '*', k: '*' }; if(ctx.rel && i > 1) s = { n: s.n, k: s.k };
      if(!grupos && !ctx.cont && ctx.q && !ctx.indirecta){ const r = c.slice(0, i), a = r[1] && r[1].w;
        if(!WH.has(r[0] ? r[0].w : '') && !(r[1] && PREP.has(r[0].w) && WH.has(a))) add('pregunta sin invertir el orden');
        else if(['when', 'where', 'why', 'how'].includes(r[0].w) && r.length > 1 && (a in PRON && a !== 'many' || esDet(a) && !['many', 'much'].includes(a) || COSA.has(sing(a)))) add('pregunta sin invertir el orden'); } }
    grupos++;
    if(w in BE){ const has = w === "'s" && c[saltaAdv(c, j)] && c[saltaAdv(c, j)].w === 'been'; if(!has){ concuerda(BE[w], s, w); i = Math.max(i, hueco(j, ['was', 'were'].includes(w) ? 'pas' : 'pres', s)); continue; } i = Math.max(i, hueco(saltaAdv(c, j) + 1, 'perf', s)); continue; }
    j = saltaAdv(c, j); const x = c[j];
    if(MODAL.has(w)){ if(!x) continue;
      if(x.w === 'be'){ i = hueco(j + 1, 'modal', s); continue; }
      if(x.w === 'have' && c[j + 1] && c[j + 1].w === 'been'){ i = hueco(j + 2, 'modal-perf', s); continue; }
      if(x.w === 'been' || x.w === 'being' || x.w in BE || x.w === 'has' || x.w in DO && x.w !== 'do' || MODAL.has(x.w)){ add(w + ' + ' + x.w); i = j; continue; }
      const b = f(x.w, 'base'); if(b){ activaSinObjeto(j, b.v, s, x.w); i = j; continue; }
      if(FORM[x.w]){ add(w + ' + ' + x.w + ' (falta be o el verbo base)'); i = j; continue; }
      if(!PREP.has(x.w) && x.w !== 'and' && x.w !== 'or') add('VOCABULARIO: no conozco el verbo «' + x.w + '» después de ' + w + ' (agregar a REG o IRREG)'); i = j; continue; }
    if(w in HAVE){ if(!x) { concuerda(HAVE[w], s, w); continue; } concuerda(HAVE[w], s, w);
      if(x.w === 'been'){ i = hueco(j + 1, w === 'had' ? 'plus' : 'perf', s); continue; }
      if(x.w === 'to'){ if(c[j + 1] && c[j + 1].w === 'be') i = hueco(j + 2, 'modal', s); continue; }
      if(x.w === 'be' || x.w === 'being' || x.w in BE){ add(w + ' + ' + x.w + ' (es been)'); i = hueco(j + 1, 'mal', s); continue; }
      if(COSA.has(sing(x.w)) || ADJ.has(x.w) && !f(x.w, 'pp') || esDet(x.w)) continue;
      const pp = f(x.w, 'pp'); if(pp){ activaSinObjeto(j, pp.v, s, w + ' ' + x.w); if(FIN_PAS.test(c.map(y => y.w).join(' ')) && w !== 'had') add('tiempo: marca de pasado con have/has'); i = j; continue; }
      if(FORM[x.w]) add(w + ' + ' + x.w + ' (no es participio)'); i = j; continue; }
    if(w in DO){ if(!x){ concuerda(DO[w], s, w); continue; }
      const neg = c.slice(i + 1, j).some(y => y.w === 'not'); if(!inv && !neg && !(x.w in BE) && !['be', 'been', 'being'].includes(x.w)) { concuerda(DO[w], s, w); continue; }   // do como verbo principal
      if(i === 0 && !ctx.q && !neg) continue; if(!(i === 0 && !ctx.q)) concuerda(DO[w], s, w);
      if(x.w in BE || ['be', 'been', 'being'].includes(x.w)){ if(!(i === 0 && !ctx.q && x.w === 'be')) add(w + ' + ' + x.w + ' (la pasiva no lleva do/does/did)'); i = hueco(j + 1, 'mal', s); continue; }
      const b = f(x.w, 'base'); if(b){ activaSinObjeto(j, b.v, s, x.w); i = j; continue; }
      if(FORM[x.w]) add(w + ' + ' + x.w + ' (la pasiva no lleva do/does/did; la activa lleva verbo base)'); else if(!PREP.has(x.w)) add('VOCABULARIO: no conozco el verbo «' + x.w + '» después de ' + w + ' (agregar a REG o IRREG)'); i = j; }
  }
  if(aux !== -1) { if(!ctx.cont && aux > 0 && c.slice(0, aux).every((x, k) => !verboEn(c, k)) === false) est.verbo = true; return; }
  let k = 0; while(k < n && !verboEn(c, k)) k++; if(k === n) return; est.verbo = true; if(k === 0) return;
  const x = c[k].w, s = ctx.rel && k <= 1 ? { n: sujeto(ctx.rel).n, k: '*' } : sujeto(c.slice(0, k));
  if(f(x, 'inv')) return add('forma inventada: ' + x);
  if(!f(x, 'past base s3')) return add('participio sin be ni have: ' + x);
  if(!f(x, 'past') && f(x, 's3') && !f(x, 'base')) concuerda('s', s, x); else if(!f(x, 'past') && f(x, 'base') && s.n === 's') add('concordancia: ' + x + ' con sujeto singular');
  activaSinObjeto(k, f(x, 'past base s3').v, s, x);
}
const esEspanol = s => /[áéíóúñ¿¡]/i.test(s) || (String(s).toLowerCase().match(/\b(el|la|las|los|un|una|se|fue|fueron|es|son|está|por|para|en|que|del|con|su|sus|mi|nunca|antes|ya|lo|al)\b/g) || []).length >= 1 && !/\b(the|is|are|was|were|be|been|by|has|have|will|can)\b/i.test(s);
const PARA_OK = new Set([]);   // frases del curso donde for + persona es de verdad el beneficiario (revisadas a mano, texto exacto)
function errors(s0){
  const errs = [], est = {}; let previa = null; const partes = String(s0).replace(/\b(Mr|Mrs|Ms|Dr|St)\./g, '$1').match(/[^.?!]+[.?!]*/g) || [];
  partes.forEach(p => { const q = /\?/.test(p), t = tokens(p); if(!t.length) return;
    // respuesta corta: el auxiliar de la respuesta es el de la pregunta (Was it made here? Yes, it did.)
    const w0 = t[0].w, sc = t.filter(x => x.w !== ',' && x.w !== 'not'); if(previa && ['yes', 'no'].includes(w0) && sc.length === 3 && esAux(sc[2].w)){ const fam = w => w in BE ? 'be' : w in DO ? 'do' : w in HAVE ? 'have' : w; if(fam(sc[2].w) !== fam(previa)) errs.push('respuesta corta con ' + sc[2].w + ' a una pregunta con ' + previa); }
    previa = q ? (t.find(x => esAux(x.w)) || {}).w || null : null;
    const segs = []; let cur = [], rel = null, cont = false, ind = false;
    const cierra = (r, co) => { if(cur.length) segs.push({ c: cur, rel, cont, ind }); cur = []; rel = r; cont = co; };
    const hayVerbo = c => c.some((x, k) => esAux(x.w) || x.w === 'be' || verboEn(c, k));
    t.forEach((x, i) => { const w = x.w, prox = t[i + 1];
      if(w === ','){ const v = hayVerbo(cur), solo = cur.length; cierra(null, v || (segs.length > 0 && solo > 0 && segs.some(z => hayVerbo(z.c)))); return; }
      if(cur.length && ['but', 'because', 'if', 'although', 'while', 'so'].includes(w) && prox && (w !== 'so' || prox.w in PRON || esDet(prox.w))){ cierra(null, true); return; }
      if(cur.length && ['before', 'after', 'until'].includes(w) && t.slice(i + 1).some(y => esAux(y.w)) && hayVerbo(cur)){ cierra(null, true); return; }
      if(cur.length && WH.has(w) && !PREP.has(cur[cur.length - 1].w) && hayVerbo(cur.concat(t.slice(i + 1)))){ const r = ['who', 'which'].includes(w) && !verboEn(cur, cur.length - 1) ? cur.slice(-3) : null; const j = r ? Math.max(0, r.findIndex(y => esDet(y.w))) : 0; cierra(r ? r.slice(j) : null, true); if(!r) cur.push(x); return; }
      if(cur.length && w === 'that' && prox && !PREP.has(cur[cur.length - 1].w) && !esAux(cur[cur.length - 1].w) && (esAux(prox.w) || prox.w in PRON || esDet(prox.w))){ const r = esAux(prox.w) ? cur.slice(-3) : null; const j = r ? Math.max(0, r.findIndex(y => esDet(y.w))) : 0; cierra(r ? r.slice(j) : null, true); return; }
      if(['and', 'or'].includes(w) && hayVerbo(cur) && prox && (prox.w in PRON || esDet(prox.w) || prox.cap || esAux(prox.w) || FORM[prox.w]) && (!q || t.slice(i + 1).some(y => esAux(y.w)))
        && (esAux(prox.w) || FORM[prox.w] && !esDet(prox.w) || t.slice(i + 1).some((y, k, a) => esAux(y.w) || (k > 0 && verboEn(a, k))))){ cierra(null, true); return; }
      cur.push(x); }); cierra(null, false);
    const cola = t.map(x => x.w).join(' ');
    segs.forEach((g, i) => clausula(g.c, { q, rel: g.rel, cont: g.cont, indirecta: segs.length > 1 && i > 0, cola: segs.filter(z => hayVerbo(z.c)).length > 1 ? '' : cola }, errs, est));
  });
  if(!est.verbo && /[.?!]\s*$/.test(s0) && tokens(s0).length >= 4) errs.push('VOCABULARIO: no encuentro un verbo conocido en «' + s0 + '» (falta el verbo, o hay que agregarlo a REG o IRREG)');
  return Array.from(new Set(errs)).filter(e => !(PARA_OK.has(String(s0)) && /^for en lugar/.test(e)));
}
const esVoc = e => /^VOCABULARIO/.test(e), ok = s => errors(s).length === 0, mal = s => errors(s).some(e => !esVoc(e));

/* Respuestas que dependen del sentido o del momento (revisadas a mano): id de la pregunta -> opción correcta.
   Si una pregunta de elegir falla con «correctas=2» y la segunda opción es gramatical pero no va con la pista en español, se agrega aquí. */
const CONTEXTO = {};

const MAL = W2(`The house built in 1990. | This bridge built last year. | The letter written by Ana. | English spoken here. | These shoes made in Italy. | The windows is cleaned every day. | The car were stolen last night. | The letters was sent yesterday.
  | Coffee are grown in Colombia. | The letter was wrote by Ana. | French is spoke in Canada. | The window was broke by the boys. | The cake was ate by the children. | The song was sang by my sister. | The book was writed in Spain. | The house was builded by my uncle.
  | The money was stealed. | The accident was happened yesterday. | The train is arrived at noon. | My dog was died last year. | This song was written for Shakira. | The photo was taken by he. | The mail delivers at noon by Ana. | My uncle was built this boat. | French speaks here. | The door can be opening with this key. | The tree was damaged to a storm. | The cars are selling by my uncle. | The shop is closed last Sunday. | Why did the branches cut down? | Has your visa approved? | The book was written for Cervantes. | The picture was painted for my brother. | The novel was written from Isabel Allende.
  | Did it was made in Japan? | Did the house built in 1990? | It doesn't made in China. | The car didn't repaired by the mechanic. | Does English is spoken here? | The room doesn't cleaned every day. | Do the cars are washed here? | Was the letter wrote by Ana? | Was built the house in 1990? | When the house was built?
  | When was built the bridge? | Where these shoes are made? | Were the car repaired? | The work will finished tomorrow. | The bridge will be build next year. | The tickets can bought online. | The tickets can be buy online. | The package has delivered. | The package has be delivered. | The package have been delivered.
  | The rooms has been cleaned. | The email will been sent soon. | The house is built last year. | The report has been finished yesterday. | The house was no painted. | The cake was made by she. | The letter wrote by Ana. | The letter wrote Ana. | The cake was made my mom. | The house is painting by my father.
  | The door was close by the teacher. | It is make in Peru. | The dinner is been cooked. | She write the letter. | Was it made in Peru? Yes, it did. | The telephone invented by Bell. | My brother invited to the party. | The homework must done today.`);
const BIEN = W2(`The house was built in 1990. | English is spoken here. | These shoes are made in Italy. | The windows are cleaned every day. | The car was stolen last night. | The letters were sent yesterday. | Coffee is grown in Colombia. | She wrote the letter. | Ana wrote this letter. | My uncle built the house.
  | The letter was written by Ana. | The letter wasn't written by her. | It isn't made in China. | The rooms aren't cleaned on Sundays. | Was the letter written by Ana? | Were the photos taken by your sister? | When was the house built? | Where are these shoes made? | What language is spoken in Brazil? | How is this cheese made?
  | Who was the telephone invented by? | How many houses were destroyed? | Is the bread baked every morning? No, it isn't. | Was it made in Peru? Yes, it was. | The bridge will be finished next year. | Tickets can be bought online. | The package has been delivered. | The rooms have already been cleaned. | Has the car been repaired yet?
  | The work must be done today. | It can't be repaired. | Will the party be canceled? | The house is old. | The kitchen is clean and the floor is dry. | The museum is open today. | My parents are teachers. | She is tired. | I was born in Mexico. | The accident happened yesterday. | The train arrived at noon. | The store opens at nine.
  | The mechanic didn't repair the car. | Did your brother build this house? | They speak English in Canada. | The house built in 1990 was sold last month. | The book that was written by Ana is famous. | The cake was made by my mom and it was eaten by the children. | Rice and beans are eaten in many countries. | Someone stole my wallet.
  | My wallet was stolen, so I called the police. | The old theater was painted and sold. | A lot of coffee is produced in Brazil. | The doors of the school are locked at night. | We were invited to the wedding. | In Japan, sushi is eaten every day. | The dog is sleeping. | My father is painting the house. | He was given a prize.
  | The museum was built a long time ago. | The bus left an hour ago. | The gift was sent an hour ago. | The soup is served hot. | The email was sent to my boss. | Why were the branches cut down? | The shop is closed on Sundays. | Yes, they were. | The company has hired ten people. | Does Leo teach English? | I don't know when it was made. | This room is used for meetings. | The road is being repaired. | The report was finished before the meeting started.`);
function W2(s){ return s.split('|').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean); }

(async () => {
  console.log('Curso VOZ PASIVA (Etapa 8)');
  await test('el oráculo detecta los errores típicos (control del propio oráculo: ' + MAL.length + ' mal, ' + BIEN.length + ' bien)', () => {
    assert(MAL.length >= 25 && BIEN.length >= 25); const bad = [];
    MAL.forEach(s => { const e = errors(s); if(!e.filter(x => !esVoc(x)).length) bad.push('debió fallar: ' + s + (e.length ? ' (' + e.join('; ') + ')' : '')); });
    BIEN.forEach(s => { if(!ok(s)) bad.push('debió pasar: ' + s + ' -> ' + errors(s).join('; ')); });
    assert.deepStrictEqual(bad, []);
  });
  await test('una palabra desconocida da un mensaje claro de vocabulario, no un fallo opaco', () => {
    [['The door was zorbed by Ana.', 'zorbed'], ['The wall is flumpy.', 'flumpy'], ['It will zorb soon.', 'zorb'], ['The flump cleaned every day.', 'flump']].forEach(([s, w]) => {
      const e = errors(s); assert(e.length === 1 && esVoc(e[0]) && e[0].indexOf('«' + w + '»') !== -1, s + ' -> ' + e.join('; ')); });
  });
  if(process.env.LEO_SOLO_ORACULO === '1'){ console.log('\n' + passed + ' pruebas ok' + (failed ? ', ' + failed + ' FALLARON' : '') + ' (solo el oráculo)'); process.exit(failed ? 1 : 0); }
  const K = E.cargar('voz-pasiva');
  if(!K){ require('./omitir.js')('omitida: falta private/contenido/voz-pasiva.json (contenido privado, no esta en git)'); process.exit(process.exitCode || (failed ? 1 : 0)); }
  E.pruebas(K, test, {
    tema: 'voz-pasiva',
    topics: K.lessons.map(l => l.activities[0].topic),   // los nombres los pone el contenido; la prueba común exige 5, coherentes y con inicial distinta
    writeOk: ['My house was built in 1995 and it was painted last year.', 'The windows were cleaned by my brother.', 'This cake was made by my mom.'],
    writeBad: ['My uncle built this house.', 'I like my house.', 'was made', 'The cake is good.']
  });
  await test('vocabulario: el oráculo conoce todas las palabras que necesita (si falla, agregar la palabra a la lista que indica; no es un error del curso)', () => {
    const v = new Set(); const opc = K.acts.concat(K.practice).filter(a => a.type === 'choice').reduce((o, a) => o.concat(a.options.map(x => E.isEnglishLine(x) ? x : E.holeSentence(a.q, x))), [])
      .concat(K.EXAM.filter(b => b.type === 'choice').reduce((o, b) => o.concat(b.public.options.map(x => E.isEnglishLine(x) ? x : E.holeSentence(b.public.q, x))), []));
    E.allCorrectSentences(K).map(x => x[1]).concat(opc.filter(Boolean)).filter(t => /[a-z]/.test(t) && !esEspanol(t)).forEach(t => errors(t).filter(esVoc).forEach(e => v.add(e + ' en: ' + t))); assert.deepStrictEqual(Array.from(v), []);
  });
  await test('nunca se enseña una estructura incorrecta: toda frase correcta del curso (pantallas, ejercicios, práctica y examen) pasa el oráculo', () => {
    const bad = []; const all = E.allCorrectSentences(K).map(x => x[1]).filter(t => /[a-z]/.test(t) && !esEspanol(t));
    assert(all.length > 200, 'frases analizadas: ' + all.length);
    all.forEach(t => errors(t).filter(e => !esVoc(e)).forEach(e => bad.push(t + ' -> ' + e))); assert.deepStrictEqual(bad, []);
    K.lessons.forEach(l => l.screens.forEach(s => {
      if(s.table && s.table.head[0] === 'Incorrecto') s.table.rows.forEach(r => { assert(/^Mal: /.test(r[0])); assert(mal(r[0].replace(/^Mal: /, '')), 'incorrecta parece correcta: ' + r[0]); });
    }));
  });
  await test('una sola respuesta correcta: en cada pregunta de elegir, solo una opción cumple la gramática (o el sentido, revisado a mano)', () => {
    const bad = [];
    const items = K.acts.concat(K.practice).filter(a => a.type === 'choice').map(a => ({ id: a.id, q: a.q, options: a.options, correct: a.options[a.answer] }))
      .concat(K.EXAM.filter(b => b.type === 'choice').map(b => ({ id: b.id, q: b.public.q, options: b.public.options, correct: b.answer.correct })));
    assert.strictEqual(items.length, 20 + 15 + 30);
    items.forEach(it => {
      if(CONTEXTO[it.id]){ if(it.correct !== CONTEXTO[it.id]) bad.push(it.id + ' contexto'); return; }
      if(it.options.some(esEspanol)){ bad.push(it.id + ' opciones en español: revisar a mano y agregar a CONTEXTO ' + JSON.stringify(it.options) + ' correcta: ' + it.correct); return; }
      const texts = it.options.map(o => E.isEnglishLine(o) ? o : E.holeSentence(it.q, o));
      if(texts.some(x => !x)) { bad.push(it.id + ' sin frase'); return; }
      const good = texts.filter(ok); if(good.length !== 1) bad.push(it.id + ' correctas=' + good.length + ' ' + JSON.stringify(texts.map(x => x + ' [' + (errors(x).join('; ') || 'ok') + ']')));
      else if(it.options[texts.indexOf(good[0])] !== it.correct) bad.push(it.id + ' la correcta no coincide');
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
  await E.servidor('voz-pasiva', test);
  console.log('\n' + passed + ' pruebas ok' + (failed ? ', ' + failed + ' FALLARON' : '')); process.exit(failed ? 1 : 0);
})();
