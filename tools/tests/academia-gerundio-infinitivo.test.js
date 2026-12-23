#!/usr/bin/env node
/* Curso GERUNDIO E INFINITIVO (Etapa 8, miembros, APAGADO hasta que Leo lo apruebe): contenido, gramática, audio, guion,
   apagado y servidor.  Corre con:  node tools/tests/academia-gerundio-infinitivo.test.js
   Solo el control del oráculo (sin leer el contenido):  node tools/tests/academia-gerundio-infinitivo.test.js --autocontrol
   (PGlite para la parte del servidor: NODE_PATH=... o LEO_PGLITE_DIR=<carpeta con node_modules/@electric-sql/pglite>)
   Antes de encender el curso: LEO_AUDIO_COMPLETO=1 node tools/tests/academia-gerundio-infinitivo.test.js (exige todos los mp3). */
const assert = require('assert');
const E = require('./academia-etapa5-comun.js');
let passed = 0, failed = 0;
async function test(n, f){ try{ await f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.error('FALLA ' + n + '\n  ' + String(e.stack || e.message).split('\n').slice(0, 40).join('\n  ')); } }

/* ---- Oráculo de GERUNDIO E INFINITIVO: diccionario cerrado escrito a mano, independiente del contenido ----
   1. enjoy, finish, avoid, mind, keep, practice, suggest... + -ing.
   2. want, need, decide, hope, plan, learn, promise, would like... + to + verbo base.
   3. Preposición + -ing (también tras «to» preposición: look forward to, be used to); -ing como sujeto, en singular.
   4. to + verbo base para finalidad (nunca «for»), adjetivo + to, verbo + persona + to (nunca «want that he...»).
   5. like, love, hate, start, begin, continue, prefer aceptan las dos formas; stop, remember, forget y try también, con otro sentido.
   6. Ortografía del -ing (swimming, writing, studying, lying).
   Si una palabra ocupa el lugar de un verbo y no está en el diccionario, se avisa con su nombre: ver «desconocidas». */
const W = s => s.trim().split(/\s+/), SET = s => new Set(W(s));
/* Verbos regulares. Para agregar uno: escribe aquí su forma base (y en DOBLE si duplica la consonante: stop, stopping). */
const REGULARES = W(`accept achieve add admit adopt advise agree allow annoy answer apologize apply argue arrange arrive ask attend avoid bake behave
 believe belong book borrow boil brush call camp cancel carry celebrate change chat check choose clean climb close collect compare complain complete
 concentrate consider contact continue control cook copy correct cough count cover cross cry dance deliver decide decorate deny depend describe design
 die disagree discuss dislike download dream dress drop earn email encourage end enjoy enter exercise expect explain explore express fail finish fish fix
 focus fold follow gain gossip graduate greet guess happen hate help hike hope hug hurry imagine improve include interrupt introduce invite iron jog join joke jump
 knock mind rain snow laugh learn lie like listen live lock look lose love manage marry mention miss mix move need notice object offer open order organize pack
 paint park pass pay pick plan plant play post practice pray prefer prepare print promise pronounce protect provide pull push raise reach realize receive
 recommend record recycle reduce refuse relax remember remind remove rent repair repeat reply rescue rest return review risk save scream search seem serve share
 shop shout sign skate skip smile smoke snore solve spell start stay stop stress stretch study succeed suggest surf surprise switch talk taste thank text tidy touch
 bark blend board bother burn chase cheer clear commute cycle dry fear fill knit melt perform plug rinse search sew solve spill stir tip trust unpack update water whistle zip
 bake charge hire renew reserve retire schedule deserve press print
 train translate travel try turn type understand upload use visit volunteer vote wait walk want warn wash waste watch water whisper wish work worry yell`);
const IRREGULARES = W(`be:was:been be:were:been become:became:become begin:began:begun bite:bit:bitten break:broke:broken bring:brought:brought build:built:built
 buy:bought:bought catch:caught:caught choose:chose:chosen come:came:come cost:cost:cost cut:cut:cut do:did:done draw:drew:drawn drink:drank:drunk drive:drove:driven
 eat:ate:eaten fall:fell:fallen feed:fed:fed feel:felt:felt fight:fought:fought find:found:found fly:flew:flown forget:forgot:forgotten get:got:gotten give:gave:given
 go:went:gone grow:grew:grown have:had:had hear:heard:heard hide:hid:hidden hit:hit:hit hold:held:held hurt:hurt:hurt keep:kept:kept know:knew:known
 leave:left:left lend:lent:lent let:let:let lose:lost:lost make:made:made mean:meant:meant meet:met:met pay:paid:paid put:put:put quit:quit:quit read:read:read
 ride:rode:ridden rise:rose:risen shine:shone:shone blow:blew:blown lead:led:led ring:rang:rung run:ran:run say:said:said see:saw:seen sell:sold:sold send:sent:sent set:set:set shake:shook:shaken sing:sang:sung sit:sat:sat
 sleep:slept:slept speak:spoke:spoken spend:spent:spent stand:stood:stood steal:stole:stolen sweep:swept:swept swim:swam:swum take:took:taken teach:taught:taught
 tell:told:told think:thought:thought throw:threw:thrown understand:understood:understood wake:woke:woken wear:wore:worn win:won:won write:wrote:written`);
const DOBLE = SET('knit tip stir zip unplug admit begin chat control cut drop forget get hit hug jog let plan prefer put quit run set shop sit skip stop swim win');
const BASE = new Set(), ING = new Map(), ES = new Map(), PAST = new Map(), MALING = new Map();
const VOCAL = /[aeiou]/;
function ing(b){ return b === 'be' ? 'being' : DOBLE.has(b) ? b + b.slice(-1) + 'ing' : /ie$/.test(b) ? b.slice(0, -2) + 'ying' : /[^aeiouy]e$|ue$/.test(b) ? b.slice(0, -1) + 'ing' : b + 'ing'; }
function ese(b){ return b === 'have' ? 'has' : b === 'be' ? 'is' : /(s|sh|ch|x|z|o)$/.test(b) ? b + 'es' : /[^aeiou]y$/.test(b) ? b.slice(0, -1) + 'ies' : b + 's'; }
function pas(b){ return DOBLE.has(b) ? b + b.slice(-1) + 'ed' : /e$/.test(b) ? b + 'd' : /[^aeiou]y$/.test(b) ? b.slice(0, -1) + 'ied' : b + 'ed'; }
const IRR = new Set(IRREGULARES.map(x => x.split(':')[0]));
REGULARES.concat(Array.from(IRR)).forEach(b => { BASE.add(b); ING.set(ing(b), b); ES.set(ese(b), b); if(!IRR.has(b)) PAST.set(pas(b), b); });
IRREGULARES.forEach(x => { const [b, p, q] = x.split(':'); PAST.set(p, b); PAST.set(q, b); });
/* Faltas típicas de cada verbo: swiming, writeing, writting, studing, lieing, playying... */
BASE.forEach(b => { const u = b.slice(-1), sin = b.slice(0, -1);
  [b + 'ing', b + u + 'ing'].concat(u === 'e' ? [sin + sin.slice(-1) + 'ing', b + 'ying'] : u === 'y' ? [sin + 'ing', sin + 'iing'] : []).forEach(m => { if(!ING.has(m) && !BASE.has(m)) MALING.set(m, ing(b)); }); });
/* Palabras en -ing que no son la forma -ing de un verbo del tema. */
const NO_ING = SET(`thing something nothing anything everything morning evening during spring string king ring building buildings meeting wedding ceiling interesting boring
 exciting amazing relaxing tiring surprising annoying dining clothing pudding sibling feeling outstanding charming willing darling`);
NO_ING.forEach(w => { ING.delete(w); MALING.delete(w); });
/* Palabras que pueden ir detrás de «to» (o de un verbo del tema) sin ser verbos: «to school», «want pizza». */
const NO_VERBO = SET(`the a an my your his her our their its this that these those me you him us them it i he she we they who what which where when how why one
 some any no every each all both many much more most less another other others two strangers podcasts japanese chinese german italian portuguese french own yet summer winter weekend work's three four five six seven eight nine ten
 school bed class college church lunch dinner breakfast town downtown home soccer music english spanish french math people everyone everybody someone anyone nobody
 pizza coffee tea water milk juice food money time new old good bad big small fresh hot cold healthy better next last same first second different other
 mexico colombia peru argentina canada miami bogota lima york paris texas california chicago madrid chile ecuador florida london brazil
 leo ana maria carlos luis sofia diego laura pedro marta juan camila andres daniel lucia mateo valentina
 mom dad grandma grandpa friends parents students kids children family dogs cats movies games songs books stories parties concerts restaurants museums
 noise loud spicy sad late early if that not at in on for with from about by of up out down over and or but because so until before after without again there here
 too very really just always never also still tomorrow today tonight now later soon yesterday together alone calm quiet busy warm awake safe
 mistakes traffic sugar problems questions chess guitar piano tennis basketball volleyball baseball yoga pronunciation vocabulary vegetables fruit homework chores
 can can't cannot must should will would won't could is are am was were do does did don't doesn't didn't has have had 's 'm 're`);
/* Verbos que también son sustantivos muy comunes: «before work», «need help». */
const NOMBRE = SET('work help love fish water rest book train park change practice exercise mind rain snow');
const SOLO_ING = SET('enjoy finish avoid mind keep practice suggest consider miss quit imagine recommend dislike deny risk');
const SOLO_TO = SET('want need decide hope plan learn promise agree offer refuse expect choose manage seem wish prepare arrange');
const DOS = SET('like love hate start begin continue prefer'), SENTIDO = SET('stop remember forget try');
const PERSONA_TO = SET('want need ask tell invite advise allow encourage remind teach expect warn like');
const DET = SET('the a an my your his her our their this that no some any every each'), OBJ = SET('me you him us them her'), SUJ = SET('i he she we they');
const GENTE = SET('mom dad mother father sister brother friend friends son daughter boss teacher students student kids children parents neighbor neighbors cousin wife husband doctor team class');
const ADV = SET('not never always really just also still even only usually often probably actually');
const PREP = SET('at before after without about by for in of from on with'), SER = SET("am is are was were be been being 's 'm 're isn't aren't wasn't weren't get gets got getting gotten");
const MODAL = SET("can can't cannot could couldn't must mustn't should shouldn't will won't would wouldn't might may let's don't doesn't didn't");
const ADJ = SET(`easy easier hard harder difficult important necessary possible impossible ready happy glad able nice great good fun dangerous sad safe healthy expensive cheap
 interesting boring sorry surprised lucky proud free careful useful helpful strange excited afraid wonderful`);
const ADJ_TO = SET('easy easier hard harder difficult important necessary possible impossible ready happy glad able sad dangerous surprised lucky');
const LUGAR = SET(`here there home early store gym park supermarket library bank market beach kitchen city town station airport hospital office school money class english online hard
 pharmacy bakery mall downtown university restaurant cafe window door`);
const IRSE = SET('go come drive walk run save study call stop open buy travel wake get turn');
const CLAUSULA = SET(', and or but when if because that who while before after so than what where how until');
const PARA_OK = /\b(thanks?|thanked|sorry|famous|known|responsible|reason|good|bad|great|perfect|excellent|useful|used|apologi[sz]ed?|forgive|blame|love|passion|talent|award|prize|knife|tool|app|room|place|money for)\b/;

function toks(s){
  return String(s).replace(/[‘’]/g, "'").toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/(^|\s)-(ing|s|ed)\b/g, ' , ').replace(/["“”]/g, ' ').replace(/[,;:+/=]|\.{3}|…/g, ' , ').replace(/[.!?¿¡]/g, ' ')
    .replace(/\b(i|you|we|they|he|she|it)'d\b/g, '$1 would').replace(/\b(i|you|we|they|he|she|it)'ll\b/g, '$1 will').replace(/\b(i|you|we|they)'ve\b/g, '$1 have')
    .replace(/\b(i|you|we|they|she|he|it|that|what|there|who)'(m|re|s)\b/g, "$1 '$2").split(/\s+/).filter(Boolean);
}
const esBase = w => BASE.has(w), esIng = w => ING.has(w), esPas = w => PAST.has(w) && !BASE.has(w), esEse = w => ES.has(w);
const lema = w => BASE.has(w) ? w : ING.get(w) || ES.get(w) || PAST.get(w) || null;
const conocida = w => !w || w === ',' || lema(w) !== null || NO_VERBO.has(w) || NO_ING.has(w) || ADJ.has(w) || ADV.has(w) || GENTE.has(w) || LUGAR.has(w) || MODAL.has(w) || PREP.has(w) || SER.has(w) || w === 'to' || MALING.has(w);

function analizarFrase(s, pregunta){
  const errs = [], desc = new Set(), t = toks(s), err = x => errs.push(x), fin = x => x === undefined || x === ',';
  const hueco = (w, donde) => { if(w && !conocida(w)) desc.add('palabra desconocida «' + w + '» ' + donde); };
  const sig = i => { let k = i + 1; while(ADV.has(t[k])) k++; return k; };
  const nombreSuelto = (w, tras) => NOMBRE.has(w) && (fin(tras) || !(DET.has(tras) || OBJ.has(tras)) && (!SET('change practice love help exercise').has(w) || PREP.has(tras) || CLAUSULA.has(tras) || SER.has(tras) || tras === 'to' || /^(today|tomorrow|now|tonight|every)$/.test(tras)));
  t.forEach((w, i) => {
    const prev = t[i - 1], k = sig(i), n = t[k], n2 = t[k + 1], L = lema(w), sust = DET.has(prev);
    const would = t.slice(Math.max(0, i - 3), i).some(x => x === 'would' || x === "wouldn't");
    /* ortografía del -ing */
    if(MALING.has(w)) err('ortografía: ' + w + ' se escribe ' + MALING.get(w));
    else if(/ing$/.test(w) && !esIng(w) && !NO_ING.has(w) && !BASE.has(w)) desc.add('palabra desconocida «' + w + '» (termina en -ing)');

    /* 1. verbos con -ing */
    if(SOLO_ING.has(L) && !sust && !(L === 'miss' && w === 'missing')){
      const r = L === 'keep' && n === 'on' ? sig(k) : k, x = t[r];
      if(x === 'to') err(L + ' + to (va con -ing)');
      else if(esBase(x) && !(L === 'finish' && x === 'work') && !SET('help fish water rest book change').has(x)) err(L + ' + verbo base: ' + x);
      else if(esPas(x) || (esEse(x) && !SER.has(x))) err(L + ' + forma equivocada: ' + x);
      else if(x === 'of') err(L + ' + of');
      else hueco(x, 'después de ' + L);
      if((L === 'suggest' || L === 'recommend') && OBJ.has(x) && (t[r + 1] === 'to' || (x !== 'you' && esBase(t[r + 1])))) err(L + ' + persona + to');
    }
    /* 2. verbos con to */
    const conTo = SOLO_TO.has(L) || (would && (w === 'like' || w === 'love'));
    if(conTo && !sust && !(SER.has(prev) && L === 'prepare')){
      if(esIng(n)) err(L + ' + -ing (va con to): ' + n);
      else if(esBase(n) && !(nombreSuelto(n, n2) || (n === 'sleep' && fin(n2)))) err(L + ' + verbo base sin to: ' + n);
      else if(esPas(n)) err(L + ' + pasado: ' + n);
      else if(n === 'for' && (esBase(n2) || esIng(n2)) && !NOMBRE.has(n2)) err(L + ' + for');
      else hueco(n, 'después de ' + L);
      if(['want', 'need', 'like', 'love', 'expect'].includes(L)){
        if(n === 'that' && L !== 'expect' && n2 && (SUJ.has(n2) || ['you', 'it', 'the', 'my', 'your', 'his', 'her', 'our', 'their', 'everyone', 'everybody', 'people', 'leo', 'ana'].includes(n2))) err(L + ' that + frase (va persona + to)');
        if(SUJ.has(n)) err(L + ' + ' + n + ' (va him, her, them...)');
      }
      if(L === 'hope' && OBJ.has(n) && n2 === 'to') err('hope + persona + to');
    }
    /* 4. verbo + persona + to */
    if(PERSONA_TO.has(L) && !sust && (L !== 'like' || would)){
      let p = -1; if(OBJ.has(n)) p = k; else if(DET.has(n) && GENTE.has(n2)) p = k + 1; else if(['everyone', 'everybody', 'someone'].includes(n)) p = k;
      if(p >= 0){ const x = t[sig(p)], y = t[sig(p) + 1];
        if(n === 'her' && NOMBRE.has(x)) { /* her help: posesivo */ }
        else if(esBase(x) && !nombreSuelto(x, y)) err(L + ' + persona + verbo sin to: ' + x);
        else if(esIng(x) || (esEse(x) && !SER.has(x)) || esPas(x) && L !== 'tell') err(L + ' + persona + forma equivocada: ' + x);
        else if(/^(don't|doesn't|didn't)$/.test(x) && L !== 'tell' || x === "don't" && L === 'tell' && esBase(y)) err(L + ' + persona + ' + x);
        else if(x === 'for' && esBase(y) && !NOMBRE.has(y)) err(L + ' + persona + for'); }
      if(['tell', 'ask', 'want', 'invite', 'remind'].includes(L) && n === 'to' && OBJ.has(n2)) err(L + ' + to + persona');
    }
    if(['ask', 'tell', 'invite', 'remind', 'teach', 'advise', 'allow', 'encourage'].includes(L) && !sust && SUJ.has(n)) err(L + ' + ' + n + ' (va him, her, them...)');
    if(L === 'say' && OBJ.has(n) && n !== 'you') err('say + persona');
    if((w === 'let' || L === 'make') && OBJ.has(n) && n2 === 'to') err(L + ' + persona + to');
    if(L === 'help' && !sust && OBJ.has(n) && esIng(n2) || L === 'help' && !/^(can't|cannot|couldn't)$/.test(prev) && !sust && prev !== 'for' && esIng(n)) err('help + -ing');
    /* 5. verbos con las dos formas: -ing o to + base, nunca el verbo base solo ni en pasado */
    if((DOS.has(L) || SENTIDO.has(L)) && !sust && !(w === 'like' && (['look', 'looks', 'looked', 'feel', 'sound', 'sounds'].includes(prev) || SER.has(prev)))){
      if(esBase(n) && !(nombreSuelto(n, n2) && !SENTIDO.has(L))) err(L + ' + verbo base: ' + n);
      else if(esPas(n)) err(L + ' + pasado: ' + n);
      else if(n === 'of' || n === 'for' && esBase(n2) && !NOMBRE.has(n2)) err(L + ' + ' + n);
      else if(esIng(n) && !pregunta && ['remember', 'forget'].includes(L) && w === L && (i === 0 || ['please', "don't", ','].includes(prev) && !SUJ.has(t[i - 2]) && t[i - 2] !== 'you')) err('recordatorio con -ing (va ' + L + ' to)');
    }
    /* 3. preposición + -ing */
    if(PREP.has(w) && !(w === 'on' && prev === 'keep')){
      const y = t[k + 1];
      if(n === 'to' && w !== 'on' && w !== 'in') err(w + ' + to');
      else if((w === 'in' || w === 'on') && n === 'to' && /^(interested|believe|good|bad)$/.test(prev)) err(w + ' + to');
      else if(esBase(n) && !nombreSuelto(n, y)) err(w + ' + verbo base (va -ing): ' + n);
      else if(['at', 'before', 'after', 'without', 'about', 'by', 'for', 'of'].includes(w) && (esPas(n) || esEse(n) && !SER.has(n) && !NOMBRE.has(ES.get(n)))) err(w + ' + forma equivocada: ' + n);
      if(w === 'for' && esIng(n)){
        if(ADJ_TO.has(prev) && prev !== 'ready') err('adjetivo + for + -ing (va to)');
        else if(!PARA_OK.test(t.slice(0, i).join(' ')) && t.slice(0, i).some(x => IRSE.has(lema(x)) || ['work', 'exercise', 'practice', 'use'].includes(lema(x)) && lema(x) !== 'use')) err('finalidad con for (va to + verbo)');
      }
      if(w === 'for' && OBJ.has(n) && ADJ.has(prev) && (esBase(y) || esIng(y))) err('adjetivo + for + persona sin to');
      if((w === 'in' || w === 'on') && /^(good|bad|great)$/.test(prev) && esIng(n)) err(prev + ' ' + w + ' (va at)');
    }
    /* to: preposición (look forward to, be used to) o marca de infinitivo */
    if(w === 'to'){
      let j = i - 2; while(j >= 0 && (ADV.has(t[j]) || t[j] === 'already' || t[j] === 'finally')) j--;
      const esUsed = prev === 'used' && (SER.has(t[j]) || (/^(you|we|they|he|she|it|i)$/.test(t[j]) && SER.has(t[j - 1])) || (pregunta && SER.has(t[0])));
      const prepTo = prev === 'forward' || esUsed || /^(addicted|committed|opposed|close|next|due|thanks|addition|object|objects|listen|listening|listened)$/.test(prev);
      const comparado = t.slice(0, i).some(x => lema(x) === 'prefer') && t.slice(0, i).some(esIng);
      if(n === 'to') err('to to');
      else if(esIng(n)){ if(!prepTo && !comparado && !/^(class|classes|lessons|school|practice)$/.test(n2 || '')) err('to + -ing (va el verbo base): ' + n); }
      else if(prepTo && (esBase(n) && !nombreSuelto(n, n2))) err(prev + ' to + verbo base (va -ing): ' + n);
      else if(esPas(n) || n === 'is' || (esEse(n) && !SER.has(n))) err('to + forma conjugada: ' + n);
      else if(MODAL.has(n)) err('to + ' + n);
      else { const cap = new RegExp('\\bto\\s+' + String(n).replace(/[^a-z']/g, '.') , 'i').exec(s); if(!(cap && /^to\s+[A-Z]/i.test(cap[0]) && /\s[A-Z]/.test(cap[0]))) hueco(n, 'después de «to»'); }
    }
    if(w === 'forward' && L === null && lema(prev) === 'look' && n !== 'to') err('look forward sin to');
    if(w === 'order' && prev === 'in' && n !== 'to' && n !== 'that') err('in order sin to');
    /* modales y auxiliares */
    if(MODAL.has(w)){
      if(n === 'to' && w !== 'might' && w !== 'may') err(w + ' + to');
      else if(esIng(n) || esEse(n) && !SER.has(n) || esPas(n)) err(w + ' + forma equivocada: ' + n);
      if(/^(i|you|he|she|we|they)$/.test(n) && (esIng(n2) || esEse(n2))) err(w + ' + sujeto + forma equivocada: ' + n2);
    }
    /* adjetivo + to */
    if(ADJ.has(w) && !(DET.has(prev))){
      if(esIng(n) && ADJ_TO.has(w) && !(w === 'happy' && SET('living being working').has(n)) && t.slice(0, i).some(x => SER.has(x) || lema(x) === 'seem')) err(w + ' + -ing (va to): ' + n);
      else if(esBase(n) && !nombreSuelto(n, n2) && !(w === 'hard' && t[0] === 'work')) err(w + ' + verbo sin to: ' + n);
    }
    /* finalidad: «went to the store buy milk» */
    if(LUGAR.has(w) && n !== undefined && i > 1 && (esBase(n) && !NOMBRE.has(n) || esIng(n) || esPas(n) || esEse(n) && !SER.has(n))){
      let c = i - 1, irse = false; for(; c >= 0 && !CLAUSULA.has(t[c]); c--) if(IRSE.has(lema(t[c])) && t[c - 1] !== 'to') irse = true;
      if(irse && !t.slice(c + 1, i).some(x => /^(let|make|made|help|helps|helped|see|saw|spend|spent|keep|enjoy|did|does)$/.test(x))) err('finalidad sin to: ' + w + ' ' + n);
    }
    /* concordancia mínima */
    const inicio = i === 0 || CLAUSULA.has(prev);
    if((w === 'he' || w === 'she') && inicio && esBase(t[i + 1]) && !esPas(t[i + 1]) && !PAST.has(t[i + 1]) && !t.some(x => ['suggest', 'recommend'].includes(lema(x)))) err(w + ' + verbo sin -s: ' + t[i + 1]);
    if(SUJ.has(w) && w !== 'he' && w !== 'she' && inicio && ES.has(t[i + 1])) err(w + ' + verbo con -s: ' + t[i + 1]);
    if((w === 'he' || w === 'she') && t[i + 1] === "don't") err(w + " + don't");
  });
  /* 3. sujeto: Swimming is..., nunca Swim is... ni Swimming are... */
  const a = t[0] === 'not' ? 1 : 0, v = t.findIndex((x, i) => i > a && i <= a + 6 && (/^(is|isn't|are|aren't|was|were|can)$/.test(x) || ES.has(x)));
  if(v > 0 && !t.slice(a + 1, v).some(x => CLAUSULA.has(x) || SUJ.has(x) || x === 'you' || x === 'it')){
    const x = t[a];
    if(esBase(x) && !SET('think remember know hope see look say tell make imagine').has(x) && !(v === a + 1 && SET('work travel sleep practice love change help exercise water fish').has(x))) err('sujeto sin -ing: ' + x);
    if(esEse(x) && !SER.has(x) || esPas(x)) err('sujeto con forma equivocada: ' + x);
  }
  if(esIng(t[a]) && (/^(are|were|aren't|have|don't)$/.test(t[a + 1]) || (/^(are|aren't|were)$/.test(t[a + 2]) && !CLAUSULA.has(t[a + 1])))) err('-ing como sujeto va en singular');
  /* 5. contextos claros de stop y remember */
  const j = t.join(' ');
  if(/\bstop(s|ped)? to (smoke|worry|cry|complain)\b.*\b(ago|because|bad for|health)\b/.test(j)) err('dejar un hábito: stop + -ing');
  if(/\bremember to \w+.*\b(for the first time|ago|when i was|as a (kid|child))\b/.test(j)) err('recuerdo del pasado: remember + -ing');
  return { errs, desc: Array.from(desc) };
}
function analizar(s){
  const errs = [], desc = [];
  (String(s).replace(/\.{3}/g, ',').match(/[^.!?]+[.!?]*/g) || []).filter(x => /[a-z]/i.test(x)).forEach(x => { const r = analizarFrase(x, /\?\s*$/.test(x)); errs.push(...r.errs); desc.push(...r.desc); });
  return { errs, desc };
}
const errors = s => analizar(s).errs, ok = s => errors(s).length === 0;
const AYUDA = ' -> agrégala en esta prueba: REGULARES o IRREGULARES si es verbo (y DOBLE si duplica la consonante), NO_ING si termina en -ing sin ser verbo, o NO_VERBO si no es verbo';
const nota = s => { const d = analizar(s).desc; return d.length ? ' [' + d.join('; ') + ']' : ''; };
/* Verbo de dos formas presente en una frase que el curso marca como error (para explicar el fallo). */
const dosFormas = s => { const t = toks(s); for(let i = 0; i < t.length; i++){ const L = lema(t[i]); if((DOS.has(L) || SENTIDO.has(L)) && (esIng(t[i + 1]) || t[i + 1] === 'to' && esBase(t[i + 2]))) return L; } return null; };
const acusar = s => { const d = dosFormas(s); return (d ? (DOS.has(d) ? d + ' acepta -ing y to: ' : d + ' acepta las dos formas según el sentido (revisar y anotar en CONTEXTO): ') : 'el oráculo la acepta como correcta: ') + s + nota(s); };

/* Sentido: con stop, remember, forget y try las dos formas son gramaticales. Decide la pista en español; si no alcanza,
   se revisa a mano y se anota aquí: preguntas de elegir { id: 'opción correcta' }; errores { id: 'frase completa con error' }. */
const CONTEXTO = {};
function porPista(pista, frase){
  const q = pista.toLowerCase(), t = toks(frase), i = t.findIndex((x, i) => SENTIDO.has(lema(x)) && (esIng(t[i + 1]) || t[i + 1] === 'to')); if(i < 0) return null;
  const L = lema(t[i]), forma = esIng(t[i + 1]) ? 'ing' : 'to'; let I, T;
  if(L === 'stop'){ I = /\b(dej(a|ar|ó|é|aron|amos|e|en|o) de|ya no|abandon|hábito|no lo hace más|nunca más)/.test(q); T = /(pausa|se detuv|me detuv|nos detuv|detenerse|detuvieron|par(ó|é|ar|amos|aron|a|an) (un momento |un rato )?(para|a)\b|hacer otra cosa|en el camino)/.test(q); }
  else if(L === 'remember' || L === 'forget'){ I = /(recuerdo|memoria|haber|ya (pasó|lo hizo|lo hice|ocurrió|sucedió)|del pasado|en la infancia)/.test(q); T = /(tarea|pendiente|recordatorio|no (se te |te )?olvid|acuérdate|acordarse de hacer|se acordó de|me acordé de|deber|obligación|antes de hacer|falta hacer|todavía no)/.test(q); }
  else return null;
  return I === T ? null : (I ? 'ing' : 'to') === forma;
}

/* ---- Control del propio oráculo ---- */
const MAL = ['I enjoy to swim.', 'She enjoys cook at home.', 'We finished to eat at nine.', 'He avoids to drive at night.', 'Do you mind to wait?', 'Keep to try!', 'I practice to speak English every day.',
  'They suggested to go by bus.', 'She suggested me to rest.', 'I want going to the beach.', 'They decided going home.', 'I need buy some bread.', 'We hope seeing you soon.', 'I would like going with you.',
  "I'd like order a salad.", 'He promised calling me.', 'She is learning drive.', 'I want to going out.', 'She wants to plays chess.', 'He is good at cook.', 'She is good in cooking.',
  'Turn off the lights before to leave.', 'He left without to say goodbye.', 'After finish dinner, we washed the dishes.', 'Thank you for help me.', 'I came here for learn English.', 'I came here for to learn English.',
  'She went to the store for buying milk.', 'She went to the store buy milk.', 'Swim is good for your health.', 'Learn a language takes time.', 'Swimming are good for you.', 'It is easy learning English.', 'It is easy learn English.',
  'It is important for me learning English.', 'I want that he calls me.', 'I want that my sister calls me.', 'I want he to call me.', 'She told me close the door.', 'My mom asked me buying bread.', "He told me don't run.",
  'I am looking forward to see you.', "I'm used to live alone.", 'I used to living here.', 'I like swiming.', 'She loves writeing stories.', 'He is siting on the sofa.', 'I enjoy studing at night.', 'We like danceing.',
  'I love to dancing.', 'I like swim.', 'She hates get up early.', 'He started work with to train.', 'Remember calling your mom tomorrow.', 'I stopped to smoke two years ago because it was expensive.', 'You must to study.', 'Stop talk, please.',
  'Ate at home is cheaper.', 'Reads relaxes me.', 'Run every morning gives me energy.', "I'm thinking about change jobs.", 'I asked she to help me.'];
const BIEN = ['I enjoy swimming.', 'She enjoys cooking at home.', 'We finished eating at nine.', 'I finish work at six.', 'He avoids driving at night.', 'Do you mind waiting?', "I don't mind helping you.", 'Keep trying!', 'I practice speaking English every day.',
  'They suggested going by bus.', 'She suggested that he go home.', 'I want to go to the beach.', 'They decided to go home.', 'I need help with my homework.', 'We hope to see you soon.', 'I hope you like it.', 'Would you like to dance?', "I'd like to order a salad.",
  'He promised not to be late.', 'She is learning to drive.', 'He is good at cooking.', 'Turn off the lights before leaving.', 'He left without saying goodbye.', 'After finishing dinner, we washed the dishes.', 'Before she leaves, she locks the door.',
  'I drink coffee before work.', 'Thank you for helping me.', 'I came here to learn English.', 'She went to the store to buy milk.', 'We go to school by bus.', 'Swimming is good for your health.', 'Learning a language takes time.', 'It is easy to learn English.',
  'It is important for me to learn English.', 'I am happy to help.', 'I want him to call me.', 'I want that book.', 'My sister wants me to call her.', 'She told me to close the door.', 'He told me not to run.', 'She helped me carry the bags.',
  'I like swimming.', 'I like to swim.', 'She loves writing stories.', 'She loves to write stories.', 'He hates getting up early.', 'He hates to get up early.', 'It started raining.', 'It started to rain.', 'They began to laugh.', 'They began laughing.',
  'We continued working.', 'We continued to work.', 'I am looking forward to seeing you.', "I'm used to living alone.", 'I used to live here.', 'Are your kids used to eating vegetables?', 'The sun is rising.', 'He stopped smoking.', 'He stopped to buy water.', 'Remember to call your mom tomorrow.', 'I remember meeting her at a party.',
  "Don't forget to lock the door.", 'I never thought about moving to another city.', 'Something is wrong this morning.', "What's your plan for the weekend?", 'Walking in snow is hard.', 'Call me when dinner is ready.', 'He is afraid of change.'];

(async () => {
  console.log('Curso GERUNDIO E INFINITIVO (Etapa 8)');
  await test('el oráculo rechaza los errores típicos y acepta las frases correctas (' + MAL.length + ' mal, ' + BIEN.length + ' bien)', () => {
    assert(MAL.length >= 25 && BIEN.length >= 25);
    const bad = MAL.filter(ok).map(s => 'debió fallar: ' + s).concat(BIEN.filter(s => !ok(s)).map(s => 'debió pasar: ' + s + ' ' + errors(s).join('; ')));
    MAL.concat(BIEN).filter(s => ok(s) && analizar(s).desc.length).forEach(s => bad.push(s + nota(s)));
    assert.deepStrictEqual(bad, []);
  });
  await test('una palabra desconocida da un mensaje claro con su nombre, y like, love, hate, start, begin y continue marcados como error se detectan', () => {
    [['I enjoy blorping.', 'blorping'], ['I want to zorp.', 'zorp'], ['She enjoys zorp.', 'zorp']].forEach(([s, w]) => { const r = analizar(s); assert.deepStrictEqual(r.errs, []); assert(r.desc.some(d => d.indexOf('palabra desconocida «' + w + '»') === 0), s); });
    ['like', 'love', 'hate', 'start', 'begin', 'continue'].forEach(v => ['I ' + v + ' to read.', 'I ' + v + ' reading.'].forEach(s => { assert(ok(s), s); assert(acusar(s).indexOf(v + ' acepta -ing y to') === 0, s); }));
    assert.strictEqual(porPista('dejó de fumar', 'He stopped smoking.'), true); assert.strictEqual(porPista('dejó de fumar', 'He stopped to smoke.'), false);
    assert.strictEqual(porPista('hizo una pausa para comprar', 'He stopped to buy water.'), true); assert.strictEqual(porPista('no te olvides', 'Remember to call.'), true); assert.strictEqual(porPista('algo', 'He stopped smoking.'), null);
  });
  const cerrar = () => { console.log('\n' + passed + ' pruebas ok' + (failed ? ', ' + failed + ' FALLARON' : '')); process.exit(failed ? 1 : 0); };
  if(process.argv.includes('--autocontrol')) return cerrar();
  const K = E.cargar('gerundio-infinitivo');
  if(!K){ if(failed) return cerrar(); require('./omitir.js')('omitida: falta private/contenido/gerundio-infinitivo.json (contenido privado, no esta en git)'); process.exit(0); }

  E.pruebas(K, test, {
    tema: 'gerundios-infinitivos',
    topics: K.lessons.map(l => l.activities[0].topic),   // los nombres los pone el contenido; la prueba común exige 5, con iniciales distintas y en cada ejercicio
    writeOk: ['I enjoy cooking, and I want to learn to swim.', 'I enjoy reading at night, but I want to sleep more.', 'I enjoy dancing because it is fun, and I want to dance better.'],
    writeBad: ['I like pizza.', 'My house is big.', 'enjoy', 'I enjoy to cook and I want cooking.']
  });
  const choices = K.acts.concat(K.practice).filter(a => a.type === 'choice').map(a => ({ id: a.id, q: a.q, options: a.options, correct: a.options[a.answer] }))
    .concat(K.EXAM.filter(b => b.type === 'choice').map(b => ({ id: b.id, q: b.public.q, options: b.public.options, correct: b.answer.correct })));
  const fallas = K.acts.concat(K.practice).filter(a => a.type === 'error').map(a => ({ id: a.id, o: a.options, w: a.wrong, fix: a.fix }))
    .concat(K.EXAM.filter(b => b.type === 'error').map(b => ({ id: b.id, o: b.public.options, w: b.public.options.indexOf(b.answer.correct), fix: b.answer.fix })));
  const frase = (it, o) => E.isEnglishLine(o) ? o : E.holeSentence(it.q, o);

  await test('diccionario: el oráculo conoce todas las palabras que ocupan el lugar de un verbo', () => {
    const d = {}; const ver = (id, s) => { if(s) analizar(s).desc.forEach(x => { (d[x] = d[x] || []).push(id + ': ' + s); }); };
    E.allCorrectSentences(K).forEach(([id, s]) => ver(id, s)); choices.forEach(it => it.options.forEach(o => ver(it.id, frase(it, o)))); fallas.forEach(e => e.o.forEach(o => ver(e.id, o)));
    const l = Object.keys(d).map(x => x + ' en ' + d[x][0]); assert(!l.length, l.join('\n') + '\n' + AYUDA);
  });
  await test('nunca se enseña una estructura incorrecta: toda frase correcta del curso (pantallas, ejercicios, práctica y examen) pasa el oráculo', () => {
    const bad = []; const all = E.allCorrectSentences(K).filter(x => /[a-z]/.test(x[1])); assert(all.length > 200, 'frases analizadas: ' + all.length);
    all.forEach(([id, t]) => errors(t).forEach(e => bad.push(id + ': ' + t + ' -> ' + e))); assert.deepStrictEqual(bad, []);
  });
  await test('lo que se muestra como incorrecto (tablas, comparaciones y «Mal: ...») es de verdad incorrecto: nunca una de las dos formas de like, love, hate, start, begin o continue', () => {
    const bad = [], malas = [];
    K.lessons.forEach(l => l.screens.forEach((s, i) => { const id = l.id + ':p' + (i + 1);
      if(s.table && s.table.head[0] === 'Incorrecto') s.table.rows.forEach(r => { if(!/^Mal: /.test(r[0])) bad.push(id + ' falta «Mal: » en ' + r[0]); malas.push([id, r[0].replace(/^Mal: /, '')]); });
      if(s.compare && s.compare.wrong) malas.push([id, String(s.compare.wrong).replace(/^Mal: /, '')]); }));
    (function rec(x){ if(typeof x === 'string'){ (x.match(/Mal: [A-Z][^.?!«»]*[.?!]/g) || []).forEach(m => malas.push(['texto', m.slice(5)])); } else if(x && typeof x === 'object') Object.values(x).forEach(rec); })([K.CONT, K.EXAM]);
    malas.forEach(([id, s]) => { if(ok(s)) bad.push(id + ' ' + acusar(s)); });
    assert.deepStrictEqual(Array.from(new Set(bad)), []);
  });
  await test('una sola respuesta correcta: en cada pregunta de elegir, solo una opción cumple la gramática (o el sentido, por la pista o revisado a mano)', () => {
    const bad = []; assert.strictEqual(choices.length, 20 + 15 + 30);
    choices.forEach(it => {
      const texts = it.options.map(o => frase(it, o)); if(texts.some(x => !x)){ bad.push(it.id + ' sin frase'); return; }
      const iC = it.options.indexOf(it.correct); if(!ok(texts[iC])){ bad.push(it.id + ' la marcada como correcta falla: ' + texts[iC] + ' ' + errors(texts[iC]).join('; ')); return; }
      if(CONTEXTO[it.id]){ if(it.correct !== CONTEXTO[it.id]) bad.push(it.id + ' contexto'); return; }
      let good = texts.filter(ok);
      if(good.length > 1){ const p = it.q.indexOf('___') >= 0 && it.q.indexOf(': ') >= 0 ? it.q.slice(0, it.q.lastIndexOf(': ')) : it.q; const g2 = good.filter(x => porPista(p, x) !== false); if(good.some(x => porPista(p, x) === true)) good = g2; }
      if(good.length !== 1) bad.push(it.id + ' correctas=' + good.length + ' ' + JSON.stringify(good) + ' pista: ' + it.q + good.map(nota).join('') + ' (si el sentido decide, revisar y anotar en CONTEXTO)');
      else if(good[0] !== texts[iC]) bad.push(it.id + ' la correcta no coincide: ' + good[0]);
    });
    assert.deepStrictEqual(bad, []);
  });
  await test('errores: solo la frase marcada tiene error y la corrección es correcta; escribir y ordenar dan frases correctas', () => {
    const bad = []; assert.strictEqual(fallas.length, 15);
    fallas.forEach(e => { e.o.forEach((o, i) => { if(i !== e.w){ if(!ok(o)) bad.push(e.id + ' opcion ' + i + ' ' + o + ' ' + errors(o).join('; ')); } else if(ok(o) && CONTEXTO[e.id] !== o) bad.push(e.id + ' marcada como error, pero ' + acusar(o)); }); if(!ok(e.fix)) bad.push(e.id + ' fix ' + e.fix + ' ' + errors(e.fix).join('; ')); });
    K.acts.concat(K.practice).filter(a => a.type === 'type').forEach(a => { const f = E.fill(a.source, a.accepted[0]); if(!ok(f)) bad.push(a.id + ' ' + f + ' ' + errors(f).join('; ')); });
    K.EXAM.filter(b => b.type === 'type').forEach(b => { const f = E.fill(b.public.source, b.answer.accepted[0]); if(!ok(f)) bad.push(b.id + ' ' + f + ' ' + errors(f).join('; ')); });
    assert.deepStrictEqual(bad, []);
  });
  await E.servidor('gerundio-infinitivo', test);
  cerrar();
})();
