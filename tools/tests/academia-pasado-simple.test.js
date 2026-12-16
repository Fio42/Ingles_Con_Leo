#!/usr/bin/env node
/* Curso 12 Pasado simple (Fase 8): contenido, evaluación, audio y que siga OCULTO.
   Corre con:  node tools/tests/academia-pasado-simple.test.js
   El contenido es privado (private/contenido/pasado-simple.json y private/academia-examen-pasado-simple.json); si falta, solo se
   prueba la parte pública (esqueleto oculto, migración apagada, motor sin recomendarlo). */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
let passed = 0, failed = 0;
function test(n, f){ try{ f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.error('FALLA ' + n + '\n  ' + String(e.stack || e.message).split('\n').slice(0, 6).join('\n  ')); } }
const ctx = {}; vm.createContext(ctx); vm.runInContext(read('academia-data.js') + ';this.A=ACADEMIA;this.TX=academiaAudioTexts;', ctx);
const SK = ctx.A.courses['pasado-simple'];
console.log('Curso Pasado simple');

test('público: esqueleto protegido, LANZADO (30-nov) y con 5 lecciones de 8 ejercicios', () => {
  assert(SK && SK.protected === true);
  const r = ctx.A.route.courses.find(c => c.id === 'pasado-simple');
  assert(r && !r.soon && !r.oculto, 'lanzado: sin soon ni oculto'); assert(SK.gratis === true, 'gratis con cuenta');
  assert.strictEqual(SK.lessons.length, 5); SK.lessons.forEach(l => { assert.strictEqual(l.activityIds.length, 8, l.id); assert(!l.screens && !l.activities, 'sin contenido en el repo'); });
  assert.strictEqual(SK.exam.practiceIds.length, 30); assert.strictEqual(SK.exam.bank.length, 0);
});
test('público: la migración crea el curso APAGADO con la evaluación de los demás (15 preguntas, 3 por tema, 80 %, 3 intentos)', () => {
  const sql = read('supabase/migrations/20261130120000_academia_curso_pasado_simple.sql');
  assert(/values \('pasado-simple', 'Pasado simple: cuenta lo que pasó', false, false, 80, 15, 3, 3,/.test(sql))   // apagado y, por decisión de Leo (30-nov), gratis para cuentas registradas;
  assert(!/enabled\s*=\s*true/.test(sql.split('\n').filter(l => !/^--/.test(l)).join('\n')), 'nada lo enciende');
});
test('público: lanzado, el motor lo recomienda (open=true) y el catálogo tiene 18 cursos abiertos (Etapas 5 y 6 lanzadas el 16 dic 2026)', () => {
  const m = {}; vm.createContext(m); vm.runInContext(read('academia-cursos.js') + ';this.C=ACADEMIA_CURSOS;', m);
  assert.strictEqual(m.C.courses['pasado-simple'].open, true);
  assert.strictEqual(Object.keys(m.C.courses).filter(k => m.C.courses[k].open).length, 18, '18 cursos abiertos');
});
test('público: la etapa 3 admite 6 cursos y el contenido protegido no está en el repositorio', () => {
  assert(/n: 'Etapa 3'[^\n]*from: 8, to: 14/.test(read('v2/v2-kit.js')));
  assert(!fs.readdirSync(root).some(f => /pasado-simple.*\.json$/.test(f)));
  assert(/^private\/$/m.test(read('.gitignore')));
});

const P = path.join(root, 'private');
if(!fs.existsSync(path.join(P, 'contenido', 'pasado-simple.json')) || !fs.existsSync(path.join(P, 'academia-examen-pasado-simple.json'))){
  require('./omitir.js')('  (contenido privado ausente: se omiten las pruebas de contenido)');
} else {
  const C = JSON.parse(fs.readFileSync(path.join(P, 'contenido', 'pasado-simple.json'), 'utf8'));
  const E = JSON.parse(fs.readFileSync(path.join(P, 'academia-examen-pasado-simple.json'), 'utf8')).items;
  const acts = [].concat.apply([], C.lessons.map(l => l.activities));
  test('estructura aprobada: 25 pantallas, 40 ejercicios, 30 de práctica y 50 de evaluación (10 por tema)', () => {
    assert.strictEqual(C.lessons.reduce((n, l) => n + l.screens.length, 0), 25);
    assert.strictEqual(acts.length, 40); assert.strictEqual(C.practice.length, 30); assert.strictEqual(E.length, 50);
    ['ww', 'ed', 'irr', 'did', 'vida'].forEach(t => assert.strictEqual(E.filter(e => e.topic === t).length, 10, t));
    C.lessons.forEach((l, i) => assert.strictEqual(JSON.stringify(l.activities.map(a => a.id)), JSON.stringify(SK.lessons[i].activityIds), 'ids de ' + l.id));
  });
  test('pedagogía: was/were frente a did, los tres sonidos de -ed con worked, played y wanted, e irregulares en situaciones', () => {
    const txt = JSON.stringify(C.lessons.map(l => l.screens));
    assert(/¿Was\/were o did\?/.test(txt) && /Did you were at home\?/.test(txt));
    assert(/\/t\//.test(txt) && /\/d\//.test(txt) && /\/ɪd\//.test(txt) && /worked/.test(txt) && /played/.test(txt) && /wanted/.test(txt));
    assert(/Un sábado cualquiera/.test(txt) && /En situaciones reales/.test(txt));
  });
  test('sin pistas ni ambigüedad: ninguna frase se repite, cada respuesta está entre las opciones y las opciones no se repiten', () => {
    const seen = {};
    const add = (s, id) => { const k = s.toLowerCase().trim(); if(seen[k] && seen[k] !== id) throw new Error('repetida: ' + s + ' (' + seen[k] + ', ' + id + ')'); seen[k] = id; };
    acts.concat(C.practice).forEach(a => {
      if(a.type === 'choice'){ assert(a.answer >= 0 && a.answer < a.options.length, a.id); assert.strictEqual(new Set(a.options).size, a.options.length, a.id); if(a.say) add(a.say, a.id); }
      if(a.type === 'error'){ assert(a.options[a.wrong] !== a.fix); a.options.forEach(o => add(o, a.id)); }
      if(a.type === 'order') add(a.tokens.join(' '), a.id);
    });
    E.forEach(e => { if(e.type === 'choice' || e.type === 'error') assert(e.public.options.indexOf(e.answer.correct) !== -1, e.id); if(e.type === 'error') e.public.options.forEach(o => add(o, e.id)); });
    const pos = {}; acts.concat(C.practice).filter(a => a.type === 'choice').forEach(a => { pos[a.answer] = (pos[a.answer] || 0) + 1; });
    assert(Object.keys(pos).length === 3 && Object.values(pos).every(n => n >= 8), 'la respuesta cambia de posición: ' + JSON.stringify(pos));
  });
  test('producción libre: la frase personal no se califica (el sistema no puede verificar su gramática) y se invita a decirla en voz alta', () => {
    assert(!acts.concat(C.practice).some(a => a.type === 'write'), 'ningún ejercicio abierto calificado');
    assert(/no se califica/.test(C.lessons[4].screens[4].text));
  });
  test('reglas precisas y sencillas: I was en pasado simple, doble consonante en verbos cortos y no con w/x/y, -ed por cómo termina el verbo, did delimitado y to be frente a los demás verbos', () => {
    const t = JSON.stringify(C.lessons.map(l => l.screens));
    assert(/En el pasado simple, I va con was/.test(t) && !/Con I siempre es was/.test(t));
    assert(/es corto y termina en consonante, vocal, consonante/.test(t) && /w o x/.test(t))
    // la y con reglas visuales: consonante + y → ied (study → studied); vocal + y → ed (play → played); nunca «y y griega» ni «la y por i y»
    assert(/consonante \+ y[^]*y → ied[^]*study → studied/.test(t) && /vocal \+ y[^]*agregas ed[^]*play → played/.test(t));
    assert(!/y y griega|y por i y|i y y/.test(t), 'sin combinaciones confusas de i e y');
    assert(/worked suena con \/t\//.test(t) && /played suena con \/d\//.test(t) && /\/ɪd\//.test(t) && /needed/.test(t));
    assert(/sin negar ni preguntar/.test(t));
    assert(/Para preguntar sí o no con verbos como go, work o like/.test(t) && /dónde, qué o cuándo/.test(t));
    assert(/como go, like, know o want, usas did/.test(t) && !/un estado: tired/.test(t));
    assert(!/sílaba tónica|sonido sordo|sonoro|indicativo/.test(t), 'sin tecnicismos');
  });
  test('respuestas escritas alternativas válidas: mayúsculas, formas cortas y largas', () => {
    const e8 = E.find(e => e.id === 'e-w8'); assert(e8.answer.accepted.indexOf("wasn't") !== -1 && e8.answer.accepted.indexOf('was not') !== -1);
    const x4 = C.practice.find(a => a.id === 'x-w4'); assert(x4.accepted.some(a => a === 'was') || x4.accepted.some(a => a === 'Was'));
  });
  test('sin rayas largas en el texto visible', () => { assert(!/—/.test(JSON.stringify(C) + JSON.stringify(E))); });
  test('audio: cada frase en inglés que se puede escuchar tiene su mp3, ninguna consigna en español va a la voz', () => {
    const full = JSON.parse(JSON.stringify(SK)); const byId = {}; C.lessons.forEach(l => byId[l.id] = l);
    full.lessons.forEach(l => { l.screens = byId[l.id].screens; l.activities = byId[l.id].activities; l.canSay = byId[l.id].canSay; }); full.exam.bank = C.practice;
    const tx = ctx.TX(full); const map = JSON.parse(fs.readFileSync(path.join(P, 'contenido', 'pasado-simple.audio.json'), 'utf8'));
    tx.forEach(x => { assert(!/[áéíóúñ¿¡]/.test(x.t), 'español en el audio: ' + x.t); assert(map[x.t], 'sin audio: ' + x.t); });
    const dir = path.join(P, 'audio', 'pasado-simple');
    if(fs.existsSync(dir)) Object.values(map).forEach(f => assert(fs.existsSync(path.join(P, 'audio', f)), 'falta el archivo ' + f));
  });
}
console.log(passed + ' ok, ' + failed + ' fallan'); if(failed) process.exit(1);
