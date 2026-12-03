#!/usr/bin/env node
/* Verifica un respaldo de la Academia hecho con private/despliegue/RESPALDAR_ACADEMIA.bat y COMPLETA lo que falte en
   private/contenido, private/academia-examen-*.json y private/audio sin sobrescribir nada que ya exista.
   Uso: node tools/respaldo/verificar_respaldo.js private/respaldo-academia/<fecha>
   Comprobaciones:
   - contenido de cada curso: la huella del servidor (md5 de content::text) coincide con lo guardado;
   - evaluaciones: misma huella por curso que en el servidor;
   - audios: cada mp3 del bucket existe en el respaldo con el mismo tamaño, y cada frase con audio del curso tiene su archivo;
   - lo que ya había en private/ se compara: igual, distinto (se informa, NO se toca) o faltaba (se copia). (3 dic 2026) */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..', '..');
const dest = path.resolve(process.argv[2] || '');
if (!process.argv[2] || !fs.existsSync(path.join(dest, 'db'))) { console.error('Uso: node tools/respaldo/verificar_respaldo.js <carpeta del respaldo>'); process.exit(2); }
const priv = path.join(root, 'private');
const md5 = s => crypto.createHash('md5').update(s, 'utf8').digest('hex');
// Mismo texto que produce Postgres para jsonb::text: claves por largo y luego por bytes, «, » y «: » como separadores.
function jsonb(v){
  if (v === null) return 'null';
  if (Array.isArray(v)) return '[' + v.map(jsonb).join(', ') + ']';
  if (typeof v === 'object') {
    const ks = Object.keys(v).sort((a, b) => Buffer.byteLength(a) - Buffer.byteLength(b) || Buffer.compare(Buffer.from(a), Buffer.from(b)));
    return '{' + ks.map(k => JSON.stringify(k) + ': ' + jsonb(v[k])).join(', ') + '}';
  }
  return JSON.stringify(v);
}
const leer = n => JSON.parse(fs.readFileSync(path.join(dest, 'db', n + '.json'), 'utf8'));
let errores = 0, avisos = 0;
const mal = m => { errores++; console.log('  FALLA ' + m); };
const aviso = m => { avisos++; console.log('  AVISO ' + m); };
const bien = m => console.log('  ok    ' + m);
// Guarda un archivo en private/ SOLO si no existe; si existe, compara.
function completar(rel, texto, igualA){
  const f = path.join(priv, rel);
  if (!fs.existsSync(f)) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, texto); bien(rel + ': faltaba, copiado desde el respaldo'); return; }
  if (igualA(JSON.parse(fs.readFileSync(f, 'utf8')))) bien(rel + ': igual al servidor');
  else aviso(rel + ': tu copia local es DISTINTA a la del servidor (no se tocó; la del servidor quedó en el respaldo)');
}

console.log('\nRespaldo: ' + dest);
// 1) Cursos
const cursos = leer('academia_courses');
if (!Array.isArray(cursos) || !cursos.length) mal('academia_courses vacío'); else bien('cursos: ' + cursos.length);

// 2) Contenido de las lecciones
console.log('\nContenido de las lecciones');
const contenido = leer('academia_content');
for (const r of contenido) {
  const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
  if (md5(jsonb(c)) !== r.huella) { mal(r.course_id + ': la huella no coincide con el servidor'); continue; }
  const lecciones = (c.lessons || []).length, practica = (c.practice || []).length, audios = Object.keys(c.audio || {}).length;
  if (!lecciones || !practica) { mal(r.course_id + ': sin lecciones o sin práctica'); continue; }
  bien(r.course_id + ': huella exacta · ' + lecciones + ' lecciones · ' + practica + ' ejercicios de práctica · ' + audios + ' frases con audio');
  const sinAudio = Object.assign({}, c); delete sinAudio.audio;
  const orden = o => JSON.stringify({ course: o.course, version: o.version, lessons: o.lessons, practice: o.practice });
  completar('contenido/' + r.course_id + '.json', JSON.stringify({ course: c.course, version: c.version, lessons: c.lessons, practice: c.practice }, null, 1) + '\n', loc => md5(jsonb(Object.assign({}, loc, { audio: c.audio }))) === r.huella || orden(loc) === orden(sinAudio));
  completar('contenido/' + r.course_id + '.audio.json', JSON.stringify(c.audio || {}, null, 1) + '\n', loc => jsonb(loc) === jsonb(c.audio || {}));
  fs.mkdirSync(path.join(dest, 'contenido'), { recursive: true });
  fs.writeFileSync(path.join(dest, 'contenido', r.course_id + '.json'), JSON.stringify(c, null, 1) + '\n');
}

// 3) Evaluaciones
console.log('\nEvaluaciones (banco del examen)');
const items = leer('academia_exam_items'), huellas = leer('huellas_examen');
for (const h of huellas) {
  const propios = items.filter(i => i.course_id === h.course_id).sort((a, b) => Buffer.compare(Buffer.from(a.id), Buffer.from(b.id)));
  const texto = propios.map(i => jsonb({ id: i.id, topic: i.topic, type: i.type, public: i.public, answer: i.answer, active: i.active })).join('|');
  if (propios.length !== Number(h.n) || md5(texto) !== h.huella) { mal(h.course_id + ': el banco no coincide con el servidor (' + propios.length + ' de ' + h.n + ')'); continue; }
  bien(h.course_id + ': ' + propios.length + ' preguntas, huella exacta');
  const banco = { course: h.course_id, items: propios.map(i => ({ id: i.id, topic: i.topic, type: i.type, public: i.public, answer: i.answer })) };
  fs.mkdirSync(path.join(dest, 'examen'), { recursive: true });
  fs.writeFileSync(path.join(dest, 'examen', 'academia-examen-' + h.course_id + '.json'), JSON.stringify(banco, null, 1) + '\n');
  completar('academia-examen-' + h.course_id + '.json', JSON.stringify(banco, null, 1) + '\n', loc => {
    const a = (loc.items || []).map(i => i.id + JSON.stringify([i.topic, i.type, i.public, i.answer].map(jsonb))).sort().join();
    const b = banco.items.map(i => i.id + JSON.stringify([i.topic, i.type, i.public, i.answer].map(jsonb))).sort().join();
    return a === b;
  });
}

// 4) Audios
console.log('\nAudios');
const servidor = leer('audios_servidor');
const todos = [];
(function walk(d){ if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : todos.push(p); } })(path.join(dest, 'audio'));
const porRuta = {};
for (const f of todos) { const rel = path.relative(path.join(dest, 'audio'), f).split(path.sep).join('/'); porRuta[rel.replace(/^academia-audio\//, '')] = f; }
let okAud = 0;
for (const o of servidor) {
  const f = porRuta[o.name];
  if (!f) { mal('falta en el respaldo: ' + o.name); continue; }
  const b = fs.statSync(f).size;
  if (b !== Number(o.bytes)) { mal('tamaño distinto: ' + o.name + ' (' + b + ' de ' + o.bytes + ')'); continue; }
  if (b < 3000) { mal('archivo sospechosamente pequeño: ' + o.name); continue; }
  okAud++;
  const local = path.join(priv, 'audio', o.name);
  if (!fs.existsSync(local)) { fs.mkdirSync(path.dirname(local), { recursive: true }); fs.copyFileSync(f, local); }
  else if (fs.statSync(local).size !== b) aviso('private/audio/' + o.name + ' es distinto al del servidor (no se tocó)');
}
bien(okAud + ' de ' + servidor.length + ' audios del servidor, con su tamaño exacto (los que faltaban en private/audio se copiaron)');
for (const r of contenido) {
  const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
  const faltan = Object.values(c.audio || {}).filter(n => !porRuta[n]);
  if (faltan.length) mal(r.course_id + ': ' + faltan.length + ' frases sin su mp3 (' + faltan.slice(0, 3).join(', ') + ')');
}

console.log('\nResumen: ' + errores + ' fallas, ' + avisos + ' avisos.');
process.exit(errores ? 1 : 0);
