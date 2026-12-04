/* Riso AI guía al alumno (riso/riso-guia.js): recomendación según el perfil real (gratis vs miembro, sin datos, con
   dificultad, con curso pendiente), «¿cómo voy?», «¿en qué estoy fallando?», acompañamiento y conversaciones guiadas.
   Sin navegador. Uso: node tools/tests/riso-guia.test.js */
const assert = require('assert'), path = require('path');
const root = path.join(__dirname, '..', '..');
global.window = global;
require(path.join(root, 'riso', 'riso-saber.js'));
const G = require(path.join(root, 'riso', 'riso-guia.js'));
const SP = require(path.join(root, 'siguiente-paso.js'));
global.SiguientePaso = SP;
const CAT = { 'to-be': { title: 'Domina el verbo TO BE', lessons: 5 }, pronombres: { title: 'Pronombres personales', lessons: 5 }, can: { title: "CAN / CAN'T", lessons: 5 }, 'pasado-simple': { title: 'Pasado simple: cuenta lo que pasó', lessons: 5 } };
const O = { catalogo: CAT, hoy: '2026-12-03' };
let ok = 0, fail = 0;
function test(n, fn) { try { fn(); ok++; console.log('  ok   ' + n); } catch (e) { fail++; console.log('  FAIL ' + n + '\n       ' + e.message); } }
const BASE = { member: false, level: 'facil', last_practice_at: '2026-12-02T10:00:00Z', days_since_practice: 1, practiced_today: false, active_days_30: 6, answers_30: 40, badges: 1,
  difficulties: [{ tema: 'do-does', label: 'Do y does', fails: 5, answers: 8, free_practice: true, article: 'articulo-do-vs-does.html' }],
  strengths: [{ tema: 'to-be-presente', label: 'To be', pct: 92 }], recent: [], courses: [{ course: 'to-be', title: 'Domina el verbo TO BE', lessons_done: 2, updated_at: '2026-12-01T10:00:00Z' }], mastered_7d: ['A y an'] };
const P = (x) => Object.assign({}, BASE, x);
const MIEMBRO_RE = /plan-estudio|practica-miembros|gramatica\.html|vocabulario\.html|listening\.html|speaking\.html|writing\.html|lectura\.html|mixto\.html|errores\.html|progreso\.html/;
function sinRaya(t) { assert.ok(!/—/.test(t), 'raya larga: ' + t); }
function hrefGratis(r) { if (r.boton && r.boton.href) assert.ok(!MIEMBRO_RE.test(r.boton.href), 'enlace de miembros a cuenta gratis: ' + r.boton.href); }

test('intenciones: variantes naturales y con faltas de ortografía', () => {
  const casos = { recomendar: ['¿Qué practico hoy?', 'q praktico oy', 'ke me recomiendas', 'qué me recomiendas hoy?', 'que debo practicar hoy', 'recomiendame un ejercicio', 'cual es mi siguiente paso', 'mi practica de hoy', 'que hago hoy', 'que me recomendas'],
    avance: ['¿cómo voy?', 'komo boy', 'como voy en ingles', 'cuanto he avanzado', 'he mejorado?', 'mi progreso', 'como me va'],
    fallas: ['en que estoy fallando?', 'en q estoi fallando', 'que tema debo repasar'],
    conversacion: ['practicar conversación', 'quiero practicar una conversacion', 'conversacion guiada', 'practicar entrevista', 'practicar combersacion'] };
  Object.keys(casos).forEach(k => casos[k].forEach(q => assert.strictEqual((G.intencion(q) || {}).tipo, k, q + ' -> ' + JSON.stringify(G.intencion(q)))));
  assert.strictEqual(G.intencion('practicar entrevista').guion, 'entrevista');
  assert.strictEqual(G.intencion('simular una conversacion en el aeropuerto').guion, 'aeropuerto');
  // lo que ya responde la ayuda oficial no se toca
  ['que curso me recomiendas', 'quiero practicar', 'donde veo mi progreso', 'perdi mi avance', 'que hago', 'soy nuevo que hago', 'me recomiendas una guia de verbos irregulares', 'como estas', 'practicar gramatica', 'donde practico', 'que es la practica gratis', 'cuanto cuesta']
    .forEach(q => assert.strictEqual(G.intencion(q), null, q + ' -> ' + JSON.stringify(G.intencion(q))));
});

test('cuenta gratis con dificultad: reforzar ese tema con práctica GRATIS de ese tema (nunca enlaces de miembros)', () => {
  const r = G.recomendacion(P(), 'gratis', O);
  assert.strictEqual(r.kind, 'reinforce'); assert.ok(/5 de tus 8/.test(r.texto), r.texto);
  assert.deepStrictEqual(r.boton, { label: 'Practicar Do y does gratis', href: 'practica.html?tema=do-does' });
  hrefGratis(r); sinRaya(r.texto);
  // «cuenta» (la página no sabe si es miembro) y sin perfil de miembro: igual que gratis
  assert.strictEqual(G.recomendacion(P(), 'cuenta', O).boton.href, 'practica.html?tema=do-does');
});
test('miembro con dificultad: sesión de ese tema en su Plan', () => {
  const r = G.recomendacion(P({ member: true }), 'miembro', O);
  assert.deepStrictEqual(r.boton, { label: 'Practicar Do y does', href: 'plan-estudio.html?tema=do-does&empezar=1' });
  // «cuenta» con perfil de miembro (el servidor lo confirma): enlaces de miembro
  assert.strictEqual(G.recomendacion(P({ member: true }), 'cuenta', O).boton.href, 'plan-estudio.html?tema=do-does&empezar=1');
});
test('gratis: un tema SIN práctica gratis en su nivel no recibe practica.html?tema= (pasa al siguiente caso válido)', () => {
  const r = G.recomendacion(P({ difficulties: [{ tema: 'past-perfect', label: 'Past perfect', fails: 4, answers: 6, free_practice: false }] }), 'gratis', O);
  assert.notStrictEqual(r.kind, 'reinforce'); assert.ok(!/tema=past-perfect/.test(r.boton.href), r.boton.href); hrefGratis(r);
});
test('sin datos: lo dice con honestidad y propone la primera práctica (según la cuenta)', () => {
  const vacio = { member: false, last_practice_at: null, answers_30: 0, difficulties: [], courses: [] };
  const g = G.recomendacion(vacio, 'gratis', O), m = G.recomendacion(Object.assign({}, vacio, { member: true }), 'miembro', O);
  assert.ok(/no te voy a inventar/.test(g.texto) && g.kind === 'first', g.texto);
  assert.strictEqual(g.boton.href, 'practica.html?empezar=1'); assert.strictEqual(m.boton.href, 'plan-estudio.html?empezar=1&duracion=rapida');
  // gratis sin ejercicios hoy y sin datos: el curso gratis (no gasta ejercicios)
  const l = G.recomendacion(vacio, 'gratis', Object.assign({ limite: true }, O));
  assert.strictEqual(l.boton.href, 'academia.html?curso=to-be&empezar=1', JSON.stringify(l));
  // perfil que no se pudo leer: tampoco inventa
  const n = G.recomendacion(null, 'miembro', O); assert.ok(/no pude revisar/.test(n.texto) && n.boton.href === 'plan-estudio.html?empezar=1');
  const ng = G.recomendacion(null, 'gratis', O); hrefGratis(ng); assert.strictEqual(ng.boton.href, 'practica.html?empezar=1');
});
test('curso pendiente: terminar (le falta 1) gana a la dificultad; seguir el curso cuando va bien', () => {
  const m = G.recomendacion(P({ member: true, courses: [{ course: 'can', lessons_done: 4 }] }), 'miembro', O);
  assert.strictEqual(m.kind, 'finish'); assert.strictEqual(m.boton.href, 'academia.html?curso=can&empezar=1'); assert.ok(/falta 1/.test(m.texto), m.texto);
  const g = G.recomendacion(P({ difficulties: [] }), 'gratis', O);
  assert.strictEqual(g.kind, 'next'); assert.strictEqual(g.boton.href, 'academia.html?curso=to-be&empezar=1'); assert.ok(/2 de 5/.test(g.texto), g.texto);
  // un curso de miembros nunca se recomienda a una cuenta gratis
  const g2 = G.recomendacion(P({ difficulties: [], courses: [{ course: 'can', lessons_done: 4 }] }), 'gratis', O);
  assert.ok(!/curso=can/.test(g2.boton.href), g2.boton.href);
});
test('coherente con SiguientePaso (misma decisión que el Inicio) en 8 perfiles', () => {
  const perfiles = [P(), P({ difficulties: [] }), P({ difficulties: [], days_since_practice: 6, courses: [] }), P({ difficulties: [], courses: [] }), P({ courses: [{ course: 'can', lessons_done: 4 }] }),
    { member: false, last_practice_at: null, difficulties: [], courses: [] }, P({ difficulties: [{ tema: 'a-an', label: 'A y an', fails: 2, answers: 2, free_practice: true }] }), P({ courses: [{ course: 'to-be', lessons_done: 5 }] })];
  perfiles.forEach((pf, i) => ['gratis', 'miembro'].forEach(plan => {
    const r = G.recomendacion(pf, plan, O);
    const s = SP.decide({ member: plan === 'miembro', courses: G._int.cursosDesde(pf, CAT), freeCourses: SP.FREE_COURSES, badges: null, profile: pf, hasPractice: !!pf.last_practice_at, today: O.hoy, freeLeft: plan === 'miembro' ? 99 : 1 });
    assert.strictEqual(r.kind, s.kind, 'perfil ' + i + ' ' + plan);
    if (plan === 'gratis') hrefGratis(r);
    sinRaya(r.texto);
  }));
});
test('retomar tras días sin practicar, y cuenta gratis sin ejercicios ni curso gratis pendiente', () => {
  const r = G.recomendacion(P({ difficulties: [], days_since_practice: 5, courses: [] }), 'gratis', O);
  assert.strictEqual(r.kind, 'retomar'); assert.ok(/5 días/.test(r.texto)); assert.strictEqual(r.boton.href, 'practica.html?empezar=1');
  const rm = G.recomendacion(P({ member: true, difficulties: [], days_since_practice: 5, courses: [] }), 'miembro', O); assert.strictEqual(rm.boton.href, 'plan-estudio.html?empezar=1&duracion=rapida');
  const d = G.recomendacion(P({ courses: [{ course: 'to-be', lessons_done: 5 }, { course: 'pasado-simple', lessons_done: 5 }] }), 'gratis', Object.assign({ limite: true }, O));
  assert.strictEqual(d.kind, 'done'); assert.strictEqual(d.boton.href, 'articulo-do-vs-does.html');
});
test('visitante: práctica gratis sin cuenta (o crear cuenta si ya usó las de hoy)', () => {
  assert.strictEqual(G.recomendacion(null, 'visitante', O).boton.href, 'practica.html?empezar=1');
  assert.strictEqual(G.recomendacion(null, 'visitante', Object.assign({ limite: true }, O)).boton.href, 'miembros.html');
});
test('«¿en qué estoy fallando?»: con evidencia; sin práctica gratis del tema, la clase', () => {
  const r = G.fallas(P(), 'gratis', O); assert.ok(/«Do y does»: 5 de tus 8/.test(r.texto)); assert.strictEqual(r.boton.label, 'Practicar Do y does gratis');
  const s = G.fallas(P({ difficulties: [{ tema: 'past-perfect', label: 'Past perfect', fails: 3, answers: 5, free_practice: false, article: 'articulo-pasado-simple.html' }] }), 'gratis', O);
  assert.strictEqual(s.boton.href, 'articulo-pasado-simple.html'); hrefGratis(s);
  const sm = G.fallas(P({ difficulties: [{ tema: 'past-perfect', label: 'Past perfect', fails: 3, answers: 5, free_practice: false }] }), 'miembro', O);
  assert.strictEqual(sm.boton.href, 'plan-estudio.html?tema=past-perfect&empezar=1');
  const n = G.fallas(P({ difficulties: [{ tema: 'a-an', label: 'A y an', fails: 1, answers: 9 }] }), 'gratis', O); assert.ok(/no veo un tema/.test(n.texto)); hrefGratis(n);
});
test('«¿cómo voy?»: 2 o 3 frases con datos reales; sin datos, honesto', () => {
  const r = G.avance(P(), 'gratis', O);
  ['6 días', '«To be»', '«A y an»', '1 insignia', 'lección 3 de 5', 'reforzar «Do y does»'].forEach(x => assert.ok(r.texto.indexOf(x) >= 0, x + ' en ' + r.texto));
  assert.ok(r.texto.split(/[.!?](\s|$)/).filter(x => x && x.trim()).length <= 5, r.texto);
  assert.strictEqual(r.boton.href, 'practica.html?tema=do-does'); sinRaya(r.texto);
  const v = G.avance({ member: false, last_practice_at: null, difficulties: [], courses: [] }, 'gratis', O); assert.ok(/no te voy a inventar/.test(v.texto), v.texto);
  assert.ok(/Sin cuenta/.test(G.avance(null, 'visitante', O).texto));
  assert.ok(/no pude revisar/.test(G.avance(null, 'miembro', O).texto));
});
test('acompañamiento: al terminar una sesión o en una práctica; nada a visitantes ni si ya está ahí', () => {
  const a = G.acompanar(P(), 'gratis', Object.assign({ contexto: 'termino', pagina: 'practica.html' }, O));
  assert.ok(/Buen trabajo/.test(a.texto) && a.boton.href === 'practica.html?tema=do-does', JSON.stringify(a));
  assert.strictEqual(G.acompanar(null, 'visitante', { contexto: 'practica' }), null);
  assert.strictEqual(G.acompanar(P({ difficulties: [], courses: [] }), 'gratis', { contexto: 'practica', pagina: 'practica.html', catalogo: {}, hoy: O.hoy }), null, 'ya está en su práctica');
  assert.ok(G.esPaginaPractica('plan-estudio.html') && G.esPaginaPractica('academia.html') && !G.esPaginaPractica('index.html') && !G.esPaginaPractica('articulo-verbo-to-be.html'));
});

// ---------- Conversaciones guiadas ----------
test('guiones: 3 situaciones de 5 turnos, A1-A2, sin oraciones inglesas repetidas y sin rayas largas', () => {
  assert.deepStrictEqual(G.GUIONES.map(g => g.id), ['cafeteria', 'entrevista', 'aeropuerto']);
  const vistos = {};
  const add = (s) => { const k = G._int.normEn(s); assert.ok(!vistos[k], 'repetida: ' + s); vistos[k] = 1; };
  G.GUIONES.forEach(g => {
    assert.strictEqual(g.turnos.length, 5); assert.ok(/^A[12]/.test(g.nivel));
    [g.intro, g.titulo, g.fin[1]].concat(g.frases).forEach(sinRaya);
    add(g.fin[0]);
    g.turnos.forEach(t => {
      add(t.en); sinRaya(t.es); sinRaya(t.bien);
      if (t.tipo === 'elegir') { assert.strictEqual(t.opciones.length, 3); assert.strictEqual(t.opciones.filter(o => o.ok).length, 1); t.opciones.forEach(o => { add(o.en); if (!o.ok) sinRaya(o.por); }); }
      else { add(t.modelo[0]); [t.pide, t.pista, t.modelo[1]].forEach(sinRaya); assert.ok(t.acepta.some(re => re.test(G._int.normEn(t.modelo[0]))), 'el modelo se acepta: ' + t.modelo[0]); }
      if (t.tipo === 'elegir') assert.ok(t.acepta.some(re => re.test(G._int.normEn(t.opciones.find(o => o.ok).en))), 'la correcta escrita se acepta: ' + t.en);
    });
  });
  // lenguaje neutro en lo visible (sin «bienvenido», «listo», «seguro de»...)
  const todo = JSON.stringify(G.GUIONES, (k, v) => v instanceof RegExp ? '' : v);
  assert.ok(!/\b(bienvenid[oa]s?(?! a)|bienvenido|list[oa] para|segur[oa] de|cansad[oa]|nuevo alumno|el alumno)\b/i.test(todo));
});
test('opciones en orden aleatorio (la correcta no queda siempre en el mismo lugar)', () => {
  const t = G.GUIONES[0].turnos[0], pos = [0, 0, 0];
  for (let i = 0; i < 300; i++) pos[G.mezclar(t.opciones).findIndex(o => o.ok)]++;
  assert.ok(pos.every(n => n > 50), JSON.stringify(pos));
});
test('corrección amable: aciertos escritos, errores típicos con explicación en español', () => {
  const caf = G.GUIONES[0];
  assert.ok(G.evaluar(caf.turnos[1], 'Medium please').ok);
  const e = G.evaluar(caf.turnos[1], 'a median please'); assert.ok(!e.ok && /medium/.test(e.texto), e.texto);
  assert.ok(G.evaluar(caf.turnos[3], "No thanks, that's all").ok);
  assert.ok(/thanks you/.test(G.evaluar(caf.turnos[3], 'no thanks you').texto));
  assert.ok(G.evaluar(caf.turnos[0], "I'd like a latte, please").ok, 'otra forma correcta escrita');
  const ent = G.GUIONES[1];
  assert.ok(/«to»/.test(G.evaluar(ent.turnos[1], 'I want learn more').texto));
  assert.ok(/worked/.test(G.evaluar(ent.turnos[3], 'I work at a store').texto));
  assert.ok(G.evaluar(ent.turnos[3], 'I worked at a supermarket').ok);
  const aer = G.GUIONES[2];
  assert.ok(G.evaluar(aer.turnos[1], "I'm here on vacation").ok);
  assert.ok(/singular/.test(G.evaluar(aer.turnos[1], 'vacations').texto));
  assert.ok(G.evaluar(aer.turnos[3], "I'm staying at my cousin's house").ok);
  const op = aer.turnos[2].opciones.find(o => !o.ok), ev = G.evaluar(aer.turnos[2], op);
  assert.ok(!ev.ok && /Casi\./.test(ev.texto) && /For two weeks/.test(ev.texto));
});
test('permisos: miembros las 3; cuenta gratis y visitantes solo la cafetería', () => {
  assert.deepStrictEqual(G.guionesPara('miembro').map(g => g.id), ['cafeteria', 'entrevista', 'aeropuerto']);
  assert.deepStrictEqual(G.guionesPara('gratis').map(g => g.id), ['cafeteria']);
  assert.deepStrictEqual(G.guionesPara('visitante').map(g => g.id), ['cafeteria']);
  assert.deepStrictEqual(G.guionesPara('cuenta', { member: true }).map(g => g.id).length, 3);
});
function uiFalsa() {
  const log = { dichos: [], alumno: [], ops: [], escribir: null, fin: null };
  return { log, ui: { decir: r => log.dichos.push(r.texto + (r.ej ? ' | ' + r.ej.map(e => e[0]).join(' / ') : '')), alumno: t => log.alumno.push(t), opciones: o => { log.ops = o; }, escribir: f => { log.escribir = f; }, fin: rs => { log.fin = rs; } } };
}
test('guion completo (cuenta gratis): elegir y escribir, resumen y UNA práctica según la cuenta', () => {
  const { log, ui } = uiFalsa();
  const ctx = { plan: 'gratis', perfil: P(), catalogo: CAT, hoy: O.hoy };
  G.correr(ui, G.GUIONES[0], ctx);
  // turno 1: elige una incorrecta
  log.ops.find(o => o.label === 'Give me one coffee.').fn();
  assert.ok(/Casi\./.test(log.dichos[log.dichos.length - 2]) || log.dichos.some(d => /suena a orden/.test(d)));
  log.escribir('A medium, please.');
  log.ops.find(o => o.label === 'To go, please.').fn();
  log.escribir('no thank you');
  log.ops.find(o => o.label === 'By card, please.').fn();
  assert.ok(log.fin && log.fin.bien === 4 && log.fin.total === 5, JSON.stringify(log.fin));
  const res = log.dichos[log.dichos.length - 1];
  assert.ok(/4 de 5/.test(res) && /«Can I have/.test(res), res);
  assert.strictEqual(log.ops[0].href, 'practica.html?empezar=1', 'gratis sin práctica gratis conocida de can-cant: su práctica gratis de hoy');
  assert.ok(log.ops.some(o => o.to === 'members'), 'gratis: la membresía para las otras conversaciones');
  assert.strictEqual(log.escribir, null);
  log.dichos.concat(log.ops.map(o => o.label)).forEach(sinRaya);
});
test('guion completo (miembro): todo bien -> el siguiente paso de hoy; con fallo -> práctica del tema en su Plan; salir', () => {
  let { log, ui } = uiFalsa();
  const ctx = { plan: 'miembro', perfil: P({ member: true }), catalogo: CAT, hoy: O.hoy };
  G.correr(ui, G.GUIONES[2], ctx);
  log.ops.find(o => /Here you are/.test(o.label)).fn(); log.escribir('I am here on vacation'); log.ops.find(o => o.label === 'For two weeks.').fn(); log.escribir("I'm staying at a hotel downtown"); log.ops.find(o => /nothing to declare/.test(o.label)).fn();
  assert.strictEqual(log.fin.bien, 5); assert.strictEqual(log.ops[0].href, 'plan-estudio.html?tema=do-does&empezar=1');
  assert.ok(log.ops.some(o => o.label === 'Otra conversación'));
  ({ log, ui } = uiFalsa());
  G.correr(ui, G.GUIONES[1], ctx);
  log.ops.find(o => /Me is/.test(o.label)).fn();
  log.escribir('salir');
  assert.ok(/dejamos la conversación/.test(log.dichos[log.dichos.length - 1]) && log.escribir === null);
  ({ log, ui } = uiFalsa());
  G.correr(ui, G.GUIONES[1], ctx);
  log.ops.find(o => /Me is/.test(o.label)).fn(); log.ops.find(o => /No sé/.test(o.label)).fn();
  log.ops.find(o => /work well in a team and/.test(o.label)).fn(); log.escribir('I worked at a clothing store'); log.ops.find(o => /working hours/.test(o.label)).fn();
  assert.strictEqual(log.fin.bien, 3); assert.strictEqual(log.ops[0].href, 'plan-estudio.html?tema=to-be-presente&empezar=1');
});
test('pedir una conversación de miembros con cuenta gratis: lo explica y ofrece la de muestra', () => {
  const { log, ui } = uiFalsa();
  G.elegirGuion(ui, { plan: 'gratis', perfil: P() }, null, 'entrevista');
  assert.ok(/parte de la membresía/.test(log.dichos[0]));
  log.ops[0].fn(); assert.ok(/En la cafetería/.test(log.dichos.join(' ')));
});

console.log('\n' + ok + ' ok, ' + fail + ' fallan');
process.exit(fail ? 1 : 0);
