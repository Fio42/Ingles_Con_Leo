/* Etapa 5 de la Academia (cursos futuro y should-must, 15 dic 2026): pruebas COMUNES a los dos cursos. No es una prueba por si sola:
   la usan tools/tests/academia-futuro.test.js y tools/tests/academia-should-must.test.js, que agregan su oraculo de gramatica.
   Copia de academia-etapa4-comun.js con tres cambios: el guion del Profe Leo es de 5 partes (una por leccion, Leo pidio grabar poco),
   los cursos estan APAGADOS (no lanzados) y el SQL vive en private/despliegue/etapa5/.
   Revisa: estructura, sin rayas largas ni variantes de Espana o del Reino Unido, respuestas en posiciones variadas, una sola
   respuesta en escribir y ordenar, ninguna frase en ingles repetida (dentro del curso ni con los otros cursos y bancos del sitio),
   audio de cada frase (mapa, lote Kokoro y mp3 si Leo ya los genero), guion de grabacion por partes, curso de MIEMBROS y APAGADO
   (ruta, motor, lista de cursos, temas, SQL) y el servidor (PGlite): apagado no entrega nada; encendido, solo a miembros. */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), crypto = require('crypto');
const root = path.join(__dirname, '..', '..');
const priv = f => path.join(root, 'private', f);
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const norm = s => String(s).replace(/[‘’]/g, "'").toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
const NORM_HAY = s => ' ' + norm(s) + ' ';
const isEnglishLine = s => /^[A-Z][A-Za-z0-9 ,.'’?!-]*[.?!]$/.test(s);
const fill = (src, x) => src.replace('___', x);
const holeSentence = (q, o) => { const i = q.lastIndexOf(': '); const t = i >= 0 ? q.slice(i + 2) : q; return t.indexOf('___') !== -1 ? fill(t, o) : null; };

function cargar(id){
  const need = [priv('contenido/' + id + '.json'), priv('academia-examen-' + id + '.json')];
  if(need.some(f => !fs.existsSync(f))) return null;
  const CONT = JSON.parse(fs.readFileSync(need[0], 'utf8')), EXAM = JSON.parse(fs.readFileSync(need[1], 'utf8')).items;
  const acts = []; CONT.lessons.forEach(l => l.activities.forEach(a => acts.push(a)));
  return { id, CONT, EXAM, lessons: CONT.lessons, practice: CONT.practice, acts };
}
/* La frase en ingles que ensena cada ejercicio (su respuesta correcta completa). */
function answerSentences(K){
  const o = [];
  K.acts.concat(K.practice).forEach(a => {
    if(a.type === 'choice'){ const r = a.options[a.answer]; o.push([a.id, isEnglishLine(r) ? r : (holeSentence(a.q, r) || r)]); }
    else if(a.type === 'match') a.pairs.forEach(p => o.push([a.id, p[1]]));
    else if(a.type === 'type') o.push([a.id, fill(a.source, a.accepted[0])]);
    else if(a.type === 'error') o.push([a.id, a.fix]);
    else if(a.type === 'order') o.push([a.id, a.tokens.join(' ')]);
    else if(a.type === 'write') o.push([a.id, a.example]);
  });
  K.EXAM.forEach(b => {
    if(b.type === 'choice'){ const r = b.answer.correct; o.push([b.id, isEnglishLine(r) ? r : (holeSentence(b.public.q, r) || r)]); }
    else if(b.type === 'type') o.push([b.id, fill(b.public.source, b.answer.accepted[0])]);
    else if(b.type === 'error') o.push([b.id, b.answer.fix]);
    else if(b.type === 'order') o.push([b.id, b.answer.order.join(' ')]);
  });
  return o;
}
/* Todas las frases en ingles CORRECTAS que el curso muestra (pantallas, canSay, ejercicios y opciones correctas de los errores). */
function allCorrectSentences(K){
  const o = [];
  K.lessons.forEach(l => {
    l.canSay.forEach(x => o.push([l.id + ':canSay', x]));
    l.screens.forEach((s, i) => { const k = l.id + ':p' + (i + 1);
      (s.items || []).forEach(it => o.push([k, it.en]));
      (s.listen || []).forEach(x => o.push([k + ':listen', typeof x === 'string' ? x : x.t]));
      if(s.compare) o.push([k + ':listen', s.compare.right]);
      if(s.table){ const wc = s.table.head[0] === 'Incorrecto' ? 0 : -1; s.table.rows.forEach(r => r.forEach((c, ci) => { if(ci !== wc && isEnglishLine(c)) o.push([k + ':listen', c]); })); }
    });
  });
  answerSentences(K).forEach(x => o.push(x));
  K.acts.concat(K.practice).forEach(a => { if(a.type === 'error') a.options.forEach((x, i) => { if(i !== a.wrong) o.push([a.id + ':opcion', x]); }); });
  K.EXAM.forEach(b => { if(b.type === 'error') b.public.options.forEach(x => { if(x !== b.answer.correct) o.push([b.id + ':opcion', x]); }); });
  return o;
}
/* Frases de los otros cursos y bancos del sitio (para que ninguna se repita). */
function existingSentences(exclude){
  const EX = new Map(); EX.hay = [];
  const add = (t, src) => String(t).split(/(?<=[.?!])\s+/).forEach(x => { const n = norm(x); if(n.split(' ').length >= 3 && !EX.has(n)) EX.set(n, src); });
  ['data.js', 'academia-data.js', 'toefl-data.js', 'ielts-data.js', 'cambridge-data.js', 'cambridge-b1-data.js', 'cambridge-c1-data.js', 'toeic-data.js', 'juego-data.js', 'aprender-data.js', 'mini-lecciones.js', 'frase-dia.js', 'sonidos-data.js'].forEach(f => {
    if(!fs.existsSync(path.join(root, f))) return; let s = read(f);
    if(f === 'academia-data.js'){ const i = s.indexOf('/* Etapa 5: curso de MIEMBROS'); if(i > 0) s = s.slice(0, i); }
    s.replace(/(["'`])((?:\\.|(?!\1).){6,400})\1/g, (m, q, t) => add(t.replace(/\\'/g, "'").replace(/\\n/g, ' '), f));
    EX.hay.push([f, NORM_HAY(s.replace(/\\'/g, "'"))]);   // tambien frases partidas en palabras (sentence:["We","don't",...]) o dentro de textos largos
  });
  // articulos del sitio (sus ejemplos y quizzes): solo para frases completas de 4 palabras o mas
  fs.readdirSync(root).filter(f => /^articulo-.*\.html$/.test(f)).forEach(f => EX.hay.push([f, NORM_HAY(read(f).replace(/<[^>]+>/g, ' '))]));
  const cdir = priv('contenido');
  if(fs.existsSync(cdir)) fs.readdirSync(cdir).filter(f => /^[a-z-]+(\.audio)?\.json$/.test(f) && !exclude.some(n => f === n + '.json' || f === n + '.audio.json'))
    .forEach(f => { const s = fs.readFileSync(path.join(cdir, f), 'utf8'); EX.hay.push(['contenido/' + f, NORM_HAY(s)]); s.replace(/"((?:\\.|[^"\\]){6,400})"/g, (m, t) => add(t, 'contenido/' + f)); });
  fs.readdirSync(priv('')).filter(f => /^academia-examen-.*\.json$/.test(f) && !exclude.some(n => f === 'academia-examen-' + n + '.json')).forEach(f => {
    const s = fs.readFileSync(priv(f), 'utf8'); EX.hay.push([f, NORM_HAY(s)]); s.replace(/"((?:\\.|[^"\\]){6,400})"/g, (m, t) => add(t, f));
    JSON.parse(s).items.forEach(b => { if(b.answer && b.answer.order) add(b.answer.order.join(' '), f); });
  });
  return EX;
}

/* ---------------- Pruebas comunes ---------------- */
const etapaDe = id => (['voz-pasiva', 'gerundio-infinitivo', 'phrasal-verbs', 'relativos'].indexOf(id) !== -1 ? '8' : ['condicionales', 'used-to'].indexOf(id) !== -1 ? '7' : ['pasado-continuo', 'presente-perfecto'].indexOf(id) !== -1 ? '6' : '5');   // carpeta private/despliegue/etapa<N>/
function pruebas(K, test, opts){
  const id = K.id, TOPICS = opts.topics, ET = etapaDe(id);
  const ETAPA4 = ['futuro', 'should-must', 'pasado-continuo', 'presente-perfecto', 'condicionales', 'used-to', 'voz-pasiva', 'gerundio-infinitivo', 'phrasal-verbs', 'relativos'];   // Etapas 5 a 8

  test('estructura: 5 lecciones de 5 pantallas y 8 ejercicios (4 elegir, relacionar, escribir, error y ordenar; en la 5, escritura libre), 3 frases «vas a poder decir», 30 de práctica y 50 de examen', () => {
    assert.strictEqual(K.lessons.length, 5); assert.deepStrictEqual(K.lessons.map(l => l.activities[0].topic), TOPICS);
    K.lessons.forEach((l, i) => {
      assert.strictEqual(l.screens.length, 5, 'pantallas ' + l.id); assert.strictEqual(l.canSay.length, 3, 'canSay ' + l.id); assert.strictEqual(l.activities.length, 8, l.id);
      assert.deepStrictEqual(l.activities.map(a => a.type), ['choice', 'choice', 'choice', 'choice', 'match', 'type', 'error', i === 4 ? 'write' : 'order']);
      l.activities.forEach((a, j) => { assert.strictEqual(a.topic, TOPICS[i]); assert.strictEqual(a.id, 'l' + (i + 1) + '-a' + (j + 1)); });
      l.screens.forEach(s => { assert(s.title && (s.text || s.items), 'pantalla sin texto'); assert(!s.audio || /^leo:/.test(s.audio), 'audio de pantalla solo del Profe Leo'); assert(!s.leo, 'el guion no viaja en el contenido'); });
    });
    assert.strictEqual(K.practice.length, 30); assert.strictEqual(K.EXAM.length, 50);
    TOPICS.forEach(t => {
      assert.deepStrictEqual(K.practice.filter(b => b.topic === t).map(b => b.type).sort(), ['choice', 'choice', 'choice', 'error', 'order', 'type'], 'practica ' + t);
      assert.deepStrictEqual(K.EXAM.filter(b => b.topic === t).map(b => b.type).sort(), ['choice', 'choice', 'choice', 'choice', 'choice', 'choice', 'error', 'order', 'type', 'type'], 'examen ' + t);
      assert(K.EXAM.filter(b => b.topic === t).every(b => b.id.indexOf('e-' + t[0]) === 0)); assert(K.practice.filter(b => b.topic === t).every(b => b.id.indexOf('x-' + t[0]) === 0));
    });
    assert.strictEqual(new Set(TOPICS.map(t => t[0])).size, 5, 'iniciales de tema unicas (ids del examen e-<letra>)');
    const ids = K.acts.map(a => a.id).concat(K.practice.map(b => b.id), K.EXAM.map(b => b.id)); assert.strictEqual(new Set(ids).size, ids.length, 'ids unicos');
  });
  test('preguntas con hueco: la pista en español va antes de dos puntos y la frase en inglés después (así el audio y la corrección leen solo el inglés)', () => {
    const qs = K.acts.concat(K.practice).filter(a => a.type === 'choice').map(a => [a.id, a.q]).concat(K.EXAM.filter(b => b.type === 'choice').map(b => [b.id, b.public.q]));
    const bad = qs.filter(([k, q]) => q.indexOf('___') !== -1 && !isEnglishLine(holeSentence(q, 'x') || '')).map(x => x[0]); assert.deepStrictEqual(bad, []);
  });
  test('banco del examen valido para la semilla (tools/academia_seed_examen.js): sin respuesta en el enunciado, opciones unicas, fichas correctas', () => {
    const SEED = require('../academia_seed_examen.js'); assert.deepStrictEqual(SEED.validate({ course: id, items: K.EXAM }, { perTopic: 10 }), []);
  });
  test('textos visibles: sin rayas largas, español latinoamericano, inglés de Estados Unidos y lenguaje neutro al hablarle al alumno', () => {
    const all = JSON.stringify([K.CONT, K.EXAM]);
    assert(!/[—–]/.test(all), 'raya larga');
    assert(!/\b(?:coche|conducir|vosotros|ordenador|zumo|móvil|gafas|patatas|colour|favourite|centre|football|mum|holiday|flat|lift|biscuit|trousers|autumn|maths|cinema)\b/i.test(all), 'variante de España o del Reino Unido');
    assert(!/\b(?:bienvenidos?|bienvenidas?|cansado|cansada|listo para|lista para|seguro de que|segura de que)\b/i.test(all), 'trato con genero al alumno');
    K.lessons.forEach(l => l.screens.forEach(s => { const t = JSON.stringify(s); assert(((t.match(/<strong>|\*\*/g) || []).length) === 0, 'sin negritas en pantallas'); }));
  });
  test('respuestas correctas en posiciones variadas (y la pagina las vuelve a mezclar al mostrarlas)', () => {
    const pos = K.acts.concat(K.practice).filter(a => a.type === 'choice').map(a => a.answer).concat(K.EXAM.filter(b => b.type === 'choice').map(b => b.public.options.indexOf(b.answer.correct)));
    const cnt = [0, 1, 2].map(i => pos.filter(p => p === i).length);
    assert(cnt.every(c => c >= 0.15 * pos.length) && cnt.every(c => c <= 0.6 * pos.length), 'reparto de la opcion correcta: ' + cnt.join('/'));
    const errPos = K.acts.concat(K.practice).filter(a => a.type === 'error').map(a => a.wrong).concat(K.EXAM.filter(b => b.type === 'error').map(b => b.public.options.indexOf(b.answer.correct)));
    assert(new Set(errPos).size >= 2, 'la frase con error no siempre en el mismo lugar');
    assert(/function shuffle\(a\)/.test(read('academia.js')) && /var order = shuffle\(item\.options/.test(read('academia.js')), 'academia.js mezcla las opciones');
  });
  test('escribir: una sola respuesta aceptada; ordenar: palabras sin repetir y empieza en mayúscula; relacionar: parejas únicas', () => {
    const bad = [];
    K.acts.concat(K.practice).filter(a => a.type === 'type').forEach(a => { if(new Set(a.accepted.map(norm)).size !== 1) bad.push(a.id + ' varias respuestas'); if(a.source.split('___').length !== 2) bad.push(a.id + ' hueco'); if(!a.ex) bad.push(a.id + ' sin ejemplo'); });
    K.EXAM.filter(b => b.type === 'type').forEach(b => { if(new Set(b.answer.accepted.map(norm)).size !== 1) bad.push(b.id + ' varias respuestas'); });
    K.acts.concat(K.practice).filter(a => a.type === 'order').map(a => [a.id, a.tokens]).concat(K.EXAM.filter(b => b.type === 'order').map(b => [b.id, b.answer.order])).forEach(([k, t]) => {
      if(new Set(t).size !== t.length) bad.push(k + ' palabras repetidas'); if(!/^[A-Z]/.test(t[0])) bad.push(k + ' minuscula'); if(!/[.?!]$/.test(t[t.length - 1])) bad.push(k + ' sin punto final'); if(t.length < 4) bad.push(k + ' muy corta'); });
    K.acts.filter(a => a.type === 'match').forEach(a => { if(new Set(a.pairs.map(p => p[0])).size !== a.pairs.length || new Set(a.pairs.map(p => norm(p[1]))).size !== a.pairs.length) bad.push(a.id + ' parejas repetidas'); });
    assert.deepStrictEqual(bad, []);
  });
  test('escritura libre: el ejemplo cumple las revisiones y una frase sin el tema no', () => {
    const w = K.acts.find(a => a.type === 'write'); const res = w.checks.map(c => new RegExp(c.re, c.flags));
    assert(res.every(r => r.test(w.example)), 'el ejemplo pasa');
    opts.writeOk.forEach(t => assert(res.every(r => r.test(t)), 'debe pasar: ' + t));
    opts.writeBad.forEach(t => assert(!res.every(r => r.test(t)), 'no debe pasar: ' + t));
  });
  test('sin frases repetidas DENTRO del curso: ninguna frase en inglés es la respuesta de dos ejercicios, ni se repite entre pantallas, «vas a poder decir» y ejercicios', () => {
    const S = {}; answerSentences(K).forEach(([k, t]) => { const n = norm(t); (S[n] = S[n] || []).push(k); });
    const dupA = Object.keys(S).filter(t => S[t].length > 1).map(t => t + ' -> ' + S[t].join(', '));
    const T = {}; allCorrectSentences(K).filter(([k, t]) => isEnglishLine(t) && t.split(' ').length >= 2).forEach(([k, t]) => { const n = norm(t); const kk = k.replace(/:listen$/, ''); (T[n] = T[n] || new Set()).add(kk); });
    const dupB = Object.keys(T).filter(t => T[t].size > 1).map(t => t + ' -> ' + Array.from(T[t]).join(', '));
    assert.deepStrictEqual(dupA.concat(dupB), []);
  });
  test('sin frases repetidas con los OTROS cursos y bancos del sitio (data.js, academia, exámenes privados, TOEFL, IELTS, Cambridge, TOEIC, juego...)', () => {
    const EX = existingSentences(ETAPA4); assert(EX.size > 5000, 'se leyeron ' + EX.size + ' frases existentes');
    const rep = []; allCorrectSentences(K).forEach(([k, t]) => { const n = norm(t); if(n.split(' ').length < 3) return;
      if(EX.has(n)) rep.push(t + ' (' + k + ') ya está en ' + EX.get(n));
      else if(n.split(' ').length >= 4 && /[.?!]$/.test(t)){ const h = EX.hay.find(x => x[1].indexOf(' ' + n + ' ') !== -1); if(h) rep.push(t + ' (' + k + ') ya está dentro de ' + h[0]); } });
    assert.deepStrictEqual(Array.from(new Set(rep)), []);
  });
  test('los cursos nuevos (Etapas 5 y 6) no comparten frases entre sí', () => {
    const mine = new Set(allCorrectSentences(K).map(x => norm(x[1])).filter(n => n.split(' ').length >= 3)); const rep = [];
    ETAPA4.filter(x => x !== id).forEach(otro => { const O = cargar(otro); if(!O) return; allCorrectSentences(O).map(x => x[1]).filter(t => mine.has(norm(t))).forEach(t => rep.push(otro + ': ' + t)); });
    assert.deepStrictEqual(rep, []);
  });

  /* ---- Audio ---- */
  const F = require('../academia_fuente.js').load(); const C = F.A.courses[id];
  test('esqueleto publico + contenido privado = curso completo (academia_fuente) y cada pregunta de elegir con hueco lleva say (la voz inglesa no lee español)', () => {
    assert(C && C.protected === true && C.hydrated === true, 'curso protegido e hidratado');
    K.acts.concat(K.practice).filter(a => a.type === 'choice' && a.q.indexOf('___') !== -1).forEach(a => { assert(a.say && isEnglishLine(a.say), 'falta say en inglés en ' + a.id); assert.strictEqual(a.say, holeSentence(a.q, a.options[a.answer]), 'say = frase completa ' + a.id); });
  });
  const TX = C && C.hydrated ? F.TX(C) : [];
  const MAP = fs.existsSync(priv('contenido/' + id + '.audio.json')) ? JSON.parse(fs.readFileSync(priv('contenido/' + id + '.audio.json'), 'utf8')) : {};
  const LOTE = fs.existsSync(priv('audio-lotes/academia-' + id + '.json')) ? JSON.parse(fs.readFileSync(priv('audio-lotes/academia-' + id + '.json'), 'utf8')) : { items: [] };
  test('audio de cada frase: todo texto en inglés con botón de escuchar está en el mapa privado y en el lote Kokoro (af_heart / am_michael, 0,9), con el nombre de archivo de siempre, y no sobra nada', () => {
    assert(TX.length >= 100, 'textos con audio: ' + TX.length);
    const want = {}; TX.forEach(x => { want[x.t] = crypto.createHash('sha1').update({ f: 'af_heart', m: 'am_michael' }[x.v] + '|' + x.t, 'utf8').digest('hex').slice(0, 10) + '.mp3'; });
    const keysK = Object.keys(MAP).filter(k => !/^leo:/.test(k));
    assert.deepStrictEqual(keysK.slice().sort(), Object.keys(want).sort(), 'mapa = textos');
    keysK.forEach(t => assert.strictEqual(MAP[t], id + '/' + want[t], 'archivo de ' + t));
    assert.strictEqual(LOTE.lote, 'academia-' + id); assert.strictEqual(LOTE.items.length, TX.length);
    const vz = {}; TX.forEach(x => { vz[x.t] = x.v === 'm' ? 'academia-m' : 'academia-f'; });
    LOTE.items.forEach(it => { assert.strictEqual(it.destino, 'private/audio/' + MAP[it.texto], 'destino de ' + it.texto); assert.strictEqual(it.voz, vz[it.texto]); assert.strictEqual(it.velocidad, 0.9); assert.strictEqual(it.formato, 'academia'); assert(!/riso/.test(it.voz), 'nunca la voz de Riso'); });
    // textos que el sistema de audio mandaria a revision humana (numeros, siglas, palabras con dos pronunciaciones) sin significado
    const HET = /\b(read|live|lead|close|tear|wind|record|present|use|object|bow|row|desert|minute|wound|produce|project|subject|content|permit|increase|decrease|refuse|resume|separate|graduate|estimate|excuse|contract|conduct|progress|rebel|abuse|house)\b/i;
    LOTE.items.forEach(it => { assert(!/\d/.test(it.texto), 'sin cifras: ' + it.texto); assert(!/\b[A-Z]{2,}\b/.test(it.texto), 'sin siglas: ' + it.texto); if(HET.test(it.texto)) assert(it.significado, 'significado para ' + it.texto); });
  });
  test('mp3: los que Leo ya generó existen, no están vacíos y no sobran; los que faltan se avisan (el curso no se enciende sin ellos)', () => {
    const dir = priv('audio/' + id); const have = fs.existsSync(dir) ? fs.readdirSync(dir).filter(n => n.endsWith('.mp3')) : [];
    const used = new Set(Object.values(MAP).filter(v => !/\/leo\//.test(v)).map(v => path.basename(v)));
    have.forEach(n => assert(used.has(n), 'sobra ' + n));
    const faltan = Array.from(used).filter(n => have.indexOf(n) === -1);
    have.forEach(n => assert(fs.statSync(path.join(dir, n)).size > 3000, 'vacio ' + n));
    if(process.env.LEO_AUDIO_COMPLETO === '1') assert.deepStrictEqual(faltan, [], 'antes de encender: faltan mp3');
    else if(faltan.length) console.log('      aviso: faltan ' + faltan.length + ' de ' + used.size + ' mp3 de ' + id + ' (se generan con private\\despliegue\\GENERAR_AUDIOS_ETAPA5.bat)');
  });

  /* ---- Guion del Profe Leo ---- */
  test('guion de grabación por partes: una parte por lección (5, la primera pantalla de cada una), de 15 a 25 segundos (regla de Leo del 16 dic), con su archivo exacto, y el curso funciona sin las grabaciones', () => {
    const G = JSON.parse(fs.readFileSync(priv('grabaciones/' + id + '/guion-' + id + '.json'), 'utf8'));
    assert.strictEqual(G.curso, id); assert.strictEqual(G.items.length, 5); G.items.forEach((it, i) => { assert.strictEqual(it.leccion, K.lessons[i].id); assert.strictEqual(it.pantalla, 1); });
    const md = fs.readFileSync(priv('despliegue/GUION_GRABACION_' + id.toUpperCase().replace(/-/g, '_') + '.md'), 'utf8');
    assert(!/[—–]/.test(md), 'sin rayas largas en el guion');
    G.items.forEach((it, i) => {
      const L = K.lessons.find(l => l.id === it.leccion); assert(L && L.screens[it.pantalla - 1], it.id + ' pantalla');
      assert.strictEqual(it.id, 'exp-' + String(i + 1).padStart(2, '0')); assert.strictEqual(it.clave, 'leo:' + id + ':' + it.id); assert.strictEqual(it.archivo, id + '/leo/' + it.id + '.mp3');
      assert.strictEqual(L.screens[it.pantalla - 1].title, it.titulo);
      const seg = it.palabras / 2.0; assert(seg >= 15 && seg <= 25, it.id + ': ' + seg + ' s (deben ser 15-25 s)');
      assert(!/[—–]/.test(it.texto), 'raya larga ' + it.id);
      assert(md.indexOf(it.id + '.mp3') !== -1, 'el guion nombra ' + it.id + '.mp3');
      // sin grabacion la pantalla no tiene audio (no aparece «Escuchar al Profe Leo»); con grabacion, el mapa la trae
      const sc = L.screens[it.pantalla - 1]; if(sc.audio){ assert.strictEqual(sc.audio, it.clave); assert(MAP[it.clave], 'grabacion en el mapa ' + it.id); }
    });
    assert(/si todavía no grabas/i.test(md), 'el guion explica qué pasa si falta una parte');
    const js = read('academia.js'); assert(/\(sc\.audio && \(!PROT \|\| audioFor\(sc\.audio\)\)\) \? profeCard\(sc\.audio\) : null/.test(js), 'la tarjeta del Profe Leo solo sale si existe su grabación');
  });

  /* ---- Miembros y apagado ---- */
  test('curso de MIEMBROS: APAGADO (preparado) o, después de abrir_en_el_sitio.js, LANZADO; nunca a medias', () => {
    const A = vm.runInNewContext(read('academia-data.js') + ';ACADEMIA');
    const r = A.route.courses.find(x => x.id === id); assert(r, 'en la ruta');
    const c = A.courses[id]; assert(!c.gratis && !c.demo, 'solo miembros, sin demo');
    const leoDir = priv('audio/' + id + '/leo'); const nLeo = fs.existsSync(leoDir) ? fs.readdirSync(leoDir).filter(f => /^exp-\d+\.mp3$/.test(f)).length : 0;
    assert.strictEqual(c.vocesLeo || 0, nLeo, 'vocesLeo cuenta exactamente las grabaciones de Leo que existen (' + nLeo + ')');
    assert(!/"correct"|"answer"|"accepted"|"options"|"screens"|"activities"/.test(JSON.stringify(c)), 'el esqueleto publico no trae contenido ni respuestas');
    c.lessons.forEach(l => assert.strictEqual(l.activityIds.length, 8)); assert.strictEqual(c.exam.practiceIds.length, 30);
    const M = vm.runInNewContext(read('academia-motor.js') + ';ACADEMIA_MOTOR'), CU = vm.runInNewContext(read('academia-cursos.js') + ';ACADEMIA_CURSOS');
    assert(new RegExp("'" + id + "'").test(read('academia.js').match(/\[[^\]]*'comparativos'[^\]]*\]\.forEach/)[0]), 'academia.js lo conoce');
    assert(read('siguiente-paso.js').indexOf("'" + id + "'") === -1, 'siguiente-paso: no es curso gratis');
    const lanzado = !r.soon && !r.oculto;
    if(!lanzado){
      assert(r.soon === true && r.oculto === true, 'ruta oculta');
      assert(M.courses[id] && M.courses[id].open === false, 'motor open:false');
      assert(!CU.courses[id], 'fuera de academia-cursos.js (Inicio, Riso AI, Progreso no lo recomiendan)');
      assert(!new RegExp("course:'" + id + "'").test(read('temas.js')), 'temas.js todavia no enlaza el curso');
      assert(read('academia-de-ingles.html').indexOf('academia.html#/curso/' + id) === -1, 'sin tarjeta en la página de la academia');
      assert(read('riso/riso-mapa.js').indexOf('#/curso/' + id) === -1, 'Riso AI no lo anuncia');
    } else {
      assert(M.courses[id] && M.courses[id].open === true, 'motor open:true');
      assert(CU.courses[id], 'en academia-cursos.js (Inicio, Riso AI, Progreso)');
      assert(new RegExp("course:'" + id + "'").test(read('temas.js')), 'temas.js enlaza el tema con el curso');
      assert(read('academia-de-ingles.html').indexOf('academia.html#/curso/' + id) !== -1, 'tarjeta en la página de la academia');
    }
  });
  test('SQL de despliegue: fila APAGADA y solo miembros; encender solo comentado; nada privado en git', () => {
    const sql = fs.readFileSync(priv('despliegue/etapa' + ET + '/01_cursos_etapa' + ET + '_apagados.sql'), 'utf8'); const code = sql.replace(/^--.*$/mg, '');
    assert(new RegExp("values \\('" + id + "', '[^']+', false, true, 80, 15, 3, 3, '[^']+', '\\{\\}'\\)").test(code), 'enabled=false, members_only=true');
    assert(!/enabled\s*=\s*true|drop |delete |truncate |update /i.test(code), 'solo inserta');
    const on = fs.readFileSync(priv('despliegue/etapa' + ET + '/03_encender_SOLO_CON_APROBACION_DE_LEO.sql'), 'utf8'); assert.strictEqual(on.replace(/^--.*$/mg, '').trim(), '', 'encender: todo comentado');
    assert(fs.existsSync(priv('seed-academia-examen-' + id + '.sql')) && fs.existsSync(priv('seed-academia-contenido-' + id + '.sql')), 'semillas');
    assert(/^private\/$/m.test(read('.gitignore')), 'private/ fuera de git');
    assert(!fs.readdirSync(path.join(root, 'supabase', 'migrations')).some(f => f.indexOf(id.replace(/-/g, '_')) !== -1), 'sin migracion publica nueva (va en private/despliegue)');
  });
  test('Riso AI (sin IA) no marca como error ninguna frase correcta del curso y conoce el tema', () => {
    const habiaWindow = 'window' in global; global.window = global.window || global;
    try{
    ['riso/tutor/conocimiento.js', 'riso/tutor/errores.js', 'riso/tutor/riso-tutor.js', 'riso/tutor/diccionario.js', 'riso/riso-saber.js', 'riso/riso-tiempos.js'].forEach(f => require(path.join(root, f)));
    const T = global.window.RisoTiempos, S = global.window.RisoSaber; const bad = [];
    allCorrectSentences(K).forEach(([k, t0]) => { const t = t0.replace(/\([a-z]+\)\s*/gi, '');   // la pista «(have)» del ejercicio no es parte de la frase del alumno
      if(!/[.?!]$/.test(t)) return; const q = 'esta bien "' + t + '"?';
      const r = T.responder(q, {}), r2 = S.errorLibro(q);
      if((r && /^Casi/.test(r.texto)) || (r2 && /^(Casi|Tu frase)/.test(r2.texto))) bad.push(t + ' -> ' + ((r && /^Casi/.test(r.texto)) ? r.texto : r2.texto).slice(0, 90)); });
    assert.deepStrictEqual(bad, []);
    const tema = global.window.RISO_CONOCIMIENTO.temas.find(x => x.id === opts.tema); assert(tema, 'Riso conoce el tema ' + opts.tema);
    assert((global.window.RISO_REGLAS || require(path.join(root, 'riso/tutor/reglas.js')) && global.window.RISO_REGLAS)[opts.tema].length >= 2, 'reglas rápidas del tema');
    } finally { if(!habiaWindow) delete global.window; }   // PGlite (servidor) no corre si cree que esta en un navegador
  });
  test('nada del contenido privado aparece en los archivos públicos del sitio (frases de respuesta)', () => {
    // donde se filtraria el contenido: los archivos de la Academia y los scripts del sitio que viajan al navegador
    const pub = fs.readdirSync(root).filter(f => /^(academia.*\.(js|html)|app\.js|temas\.js|data\.js|siguiente-paso\.js|inicio-alumno\.js|chatbot\.js)$/.test(f)).map(f => read(f)).join('\n') + fs.readdirSync(path.join(root, 'v2')).filter(f => /\.js$/.test(f)).map(f => read('v2/' + f)).join('\n');
    const leaks = answerSentences(K).map(x => x[1]).filter(t => t.split(' ').length >= 4 && pub.indexOf(t) !== -1);
    assert.deepStrictEqual(leaks, []);
  });
}

/* Servidor (PGlite): apagado no entrega nada; encendido, contenido solo para miembros; examen de 15 de 50 */
async function servidor(id, test){
  const ET = etapaDe(id);
  const H = require('./academia-pg-helpers.js'); const PGlite = await H.loadPglite();
  if(!PGlite){ require('./omitir.js')('omitida: falta @electric-sql/pglite (NODE_PATH o LEO_PGLITE_DIR)'); return; }
  const db = await H.freshDb(PGlite, []);
  for(const m of ['20261028180000_academia_contenido_protegido.sql', '20261129120000_academia_to_be_gratis.sql', '20261130120000_academia_curso_pasado_simple.sql', '20261130130000_academia_pasado_simple_gratis.sql']) await db.exec(H.read('supabase/migrations/' + m));
  await db.exec(fs.readFileSync(priv('despliegue/etapa' + ET + '/01_cursos_etapa' + ET + '_apagados.sql'), 'utf8'));
  await db.exec(fs.readFileSync(priv('despliegue/etapa' + ET + '/01_cursos_etapa' + ET + '_apagados.sql'), 'utf8'));   // repetible
  await db.exec(fs.readFileSync(priv('seed-academia-examen-' + id + '.sql'), 'utf8'));
  await db.exec(fs.readFileSync(priv('seed-academia-contenido-' + id + '.sql'), 'utf8'));
  const call = (uid, sql) => H.asUser(db, uid, () => db.query(sql)).then(r => r.rows[0].r);
  await test('servidor: la fila nace APAGADA y solo para miembros; repetir el SQL no cambia nada', async () => {
    const r = (await db.query("select enabled, members_only, exam_size, per_topic, pass_pct from public.academia_courses where course_id = $1", [id])).rows;
    assert.deepStrictEqual(r, [{ enabled: false, members_only: true, exam_size: 15, per_topic: 3, pass_pct: 80 }]);
    assert.strictEqual((await db.query('select count(*)::int n from public.academia_exam_items where course_id = $1', [id])).rows[0].n, 50);
  });
  await test('servidor: APAGADO no entrega contenido ni examen a nadie (ni a un miembro)', async () => {
    const c = await call(H.U.a, `select public.academia_get_content('${id}') as r`); assert(!c || c.ok === false, JSON.stringify(c).slice(0, 120));
    const e = await call(H.U.a, `select public.academia_exam_start('${id}') as r`).catch(err => ({ ok: false, error: String(err.message) })); assert(!e || e.ok === false, JSON.stringify(e).slice(0, 120));
  });
  await db.exec(`update public.academia_courses set enabled = true where course_id = '${id}'`);
  await test('servidor ENCENDIDO (solo en la prueba): el miembro recibe el contenido y un examen de 15 sin respuestas; la cuenta gratis no recibe nada', async () => {
    const c = await call(H.U.a, `select public.academia_get_content('${id}') as r`); assert(c && c.ok !== false, 'miembro: ' + JSON.stringify(c).slice(0, 160));
    const content = c.content || c; assert.strictEqual((content.lessons || []).length, 5); assert(content.audio && Object.keys(content.audio).length >= 100, 'mapa de audio');
    const e = await call(H.U.a, `select public.academia_exam_start('${id}') as r`); assert(e.ok, JSON.stringify(e)); assert.strictEqual(e.items.length, 15);
    assert(!/"(correct|accepted|fix|why|order|answer)"\s*:/.test(JSON.stringify(e.items)), 'sin respuestas al navegador');
    const g = await call(H.U.free, `select public.academia_get_content('${id}') as r`); assert(!g || g.ok === false, 'gratis: ' + JSON.stringify(g).slice(0, 120));
    const ge = await call(H.U.free, `select public.academia_exam_start('${id}') as r`); assert(ge.ok === false && ge.error === 'members', JSON.stringify(ge));
  });
}
module.exports = { cargar, pruebas, servidor, answerSentences, allCorrectSentences, holeSentence, isEnglishLine, norm, fill };
