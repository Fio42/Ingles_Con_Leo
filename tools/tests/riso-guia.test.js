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
const PENDIENTES = [];   // se corren en orden al final (algunas pruebas esperan al audio simulado)
function test(n, fn) { PENDIENTES.push([n, fn]); }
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
test('miembro con un curso terminado sin insignia: propone la evaluación, igual que el Inicio (badge_courses, 15 dic)', () => {
  const base = { member: true, difficulties: [], academia_dificultades: [], days_since_practice: 0, courses: [{ course: 'wh', title: 'WH-QUESTIONS', lessons_done: 5, updated_at: '2026-12-15T10:00:00Z' }] };
  const r = G.recomendacion(P(Object.assign({}, base, { badge_courses: [] })), 'miembro', O);
  assert.strictEqual(r.kind, 'eval', JSON.stringify(r)); assert.ok(/evaluación/.test(r.texto)); assert.ok(/evaluacion/.test(r.boton.href)); sinRaya(r.texto);
  assert.notStrictEqual(G.recomendacion(P(Object.assign({}, base, { badge_courses: ['wh'] })), 'miembro', O).kind, 'eval');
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
const fs = require('fs');
const IDS = ['cafeteria', 'entrevista', 'aeropuerto', 'compras', 'hotel', 'restaurante', 'direcciones', 'farmacia', 'conocer', 'llamada'];
// Todas las oraciones en inglés de los guiones (líneas de Riso, opciones, respuestas modelo y cierre).
function oraciones(g) { const a = [g.fin[0]]; g.turnos.forEach(t => { a.push(t.en); (t.opciones || []).forEach(o => a.push(o.en)); if (t.modelo) a.push(t.modelo[0]); }); return a; }
test('guiones: 10 situaciones de 5 turnos, A1 a B1, sin oraciones inglesas repetidas y sin rayas largas', () => {
  assert.deepStrictEqual(G.GUIONES.map(g => g.id), IDS);
  const vistos = {};
  const add = (s) => { const k = G._int.normEn(s); assert.ok(!vistos[k], 'repetida: ' + s); vistos[k] = 1; };
  // tampoco se repite una oración de 3 palabras o más DENTRO de una línea (p. ej. «Here you go.» en dos lugares)
  const partes = {};
  G.GUIONES.forEach(g => oraciones(g).forEach(o => o.split(/(?<=[.!?])\s+/).forEach(p => { const k = G._int.normEn(p); if (k.split(' ').length < 3) return; assert.ok(!partes[k], 'oración repetida: «' + p + '» (' + g.id + ' y ' + partes[k] + ')'); partes[k] = g.id; })));
  G.GUIONES.forEach(g => {
    assert.strictEqual(g.turnos.length, 5); assert.ok(/^(A1|A2|B1|A1-A2|A2-B1)$/.test(g.nivel), g.nivel);
    assert.strictEqual(g.turnos.filter(t => t.tipo === 'escribir').length, 2, g.id + ': 2 turnos para escribir');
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
test('permisos: miembros las 10; cuenta gratis y visitantes solo la cafetería', () => {
  assert.deepStrictEqual(G.guionesPara('miembro').map(g => g.id), IDS);
  assert.deepStrictEqual(G.guionesPara('gratis').map(g => g.id), ['cafeteria']);
  assert.deepStrictEqual(G.guionesPara('visitante').map(g => g.id), ['cafeteria']);
  assert.deepStrictEqual(G.guionesPara('cuenta', { member: true }).map(g => g.id).length, 10);
  assert.deepStrictEqual(G.guionesPara('cuenta').map(g => g.id), ['cafeteria'], 'cuenta sin perfil de miembro: como gratis');
  assert.deepStrictEqual(G.GUIONES.filter(g => g.gratis).map(g => g.id), ['cafeteria'], 'la cafetería sigue siendo la única gratis');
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

test('conversaciones nuevas: se piden por su nombre (también con faltas de ortografía)', () => {
  const casos = { 'practicar conversacion en el hotel': 'hotel', 'practicar check in': 'hotel', 'simular una llamada': 'llamada', 'quiero practicar small talk': 'conocer',
    'conversacion en la farmacia': 'farmacia', 'practicar compras': 'compras', 'conversacion de restaurante': 'restaurante', 'practicar direcciones': 'direcciones',
    'practicar una combersacion en el restaurante': 'restaurante', 'conversacion para conocer gente': 'conocer', 'practicar conversacion': null };
  Object.keys(casos).forEach(q => { const r = G.intencion(q); assert.ok(r && r.tipo === 'conversacion' && r.guion === casos[q], q + ' -> ' + JSON.stringify(r)); });
});
test('cada guion: artículo que EXISTE en el sitio, temas de práctica reales y textos completos', () => {
  const vm = require('vm'), c = {}; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(root, 'temas.js'), 'utf8') + ';this.T = TEMAS', c);
  G.GUIONES.forEach(g => {
    assert.ok(fs.existsSync(path.join(root, g.articulo)), g.id + ': no existe ' + g.articulo);
    const h1 = (/<h1[^>]*>([^<]*)/.exec(fs.readFileSync(path.join(root, g.articulo), 'utf8')) || [])[1] || '';
    assert.ok(h1.toLowerCase().indexOf(g.articuloTitulo.toLowerCase().split(':')[0].slice(0, 12)) >= 0, g.id + ': el título «' + g.articuloTitulo + '» no corresponde a «' + h1 + '»');
    assert.strictEqual(g.frases.length, 3); assert.ok(g.intro && g.rol && /^Riso AI/.test(g.rol) && g.fin[1]);
    g.turnos.forEach((t, i) => {
      assert.ok(t.en && t.es && t.bien && t.acepta && t.acepta.length, g.id + ' turno ' + (i + 1));
      if (t.tema) { const tm = c.T.find(x => x.id === t.tema[0]); assert.ok(tm, g.id + ': tema inexistente ' + t.tema[0]); }
      if (t.tipo === 'escribir') assert.ok(t.pide && t.pista && t.modelo && t.modelo.length === 2, g.id + ' turno ' + (i + 1));
    });
    assert.ok(g.turnos.some(t => t.tema), g.id + ': al menos un turno con tema para recomendar práctica');
  });
});
test('ninguna oración de los guiones se repite en los ejercicios de data.js', () => {
  const vm = require('vm'), c = { window: {}, console }; vm.createContext(c);
  vm.runInContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8') + ';this.__b = [GRAMMAR_BANK, VOCAB_BANK, LISTENING_BANK, SPEAKING_BANK, WRITING_BANK]', c);
  const data = new Set();
  (function w(x) { if (typeof x === 'string') x.split(/(?<=[.!?])\s+|\n/).forEach(p => { const k = G._int.normEn(p.replace(/^—\s*/, '')); if (k) data.add(k); }); else if (x && typeof x === 'object') Object.values(x).forEach(w); })(c.__b);
  assert.ok(data.size > 5000, 'data.js leído: ' + data.size);
  G.GUIONES.forEach(g => oraciones(g).forEach(o => {
    assert.ok(!data.has(G._int.normEn(o)), g.id + ': ya está en data.js: ' + o);
    o.split(/(?<=[.!?])\s+/).forEach(p => { const k = G._int.normEn(p); if (k.split(' ').length >= 3) assert.ok(!data.has(k), g.id + ': oración ya usada en data.js: ' + p); });
  }));
});
test('respuestas: la correcta y el modelo se aceptan escritos; ningún error típico marca la respuesta modelo; las opciones malas no pasan', () => {
  G.GUIONES.forEach(g => g.turnos.forEach((t, i) => {
    const mod = G.modeloDe(t), n = G._int.normEn(mod), donde = g.id + ' turno ' + (i + 1);
    assert.ok(G.evaluar(t, mod).ok, donde + ': el modelo no se acepta: ' + mod);
    (t.errores || []).forEach(e => assert.ok(!e[0].test(n), donde + ': un error típico marca el modelo: ' + e[0]));
    if (t.tipo === 'elegir') t.opciones.filter(o => !o.ok).forEach(o => {
      assert.ok(o.por && !G.evaluar(t, o).ok, donde + ': ' + o.en);
      assert.ok(!G.evaluar(t, o.en).ok, donde + ': la opción mala escrita pasa: ' + o.en);
      sinRaya(o.por);
    });
  }));
});
test('corrección de las nuevas: explica el porqué en español', () => {
  const g = id => G.guion(id);
  assert.ok(/plural/.test(G.evaluar(g('hotel').turnos[1], 'three night').texto));
  assert.ok(/What time/.test(G.evaluar(g('hotel').turnos[3], 'what hour is breakfast').texto));
  assert.ok(G.evaluar(g('hotel').turnos[3], 'When is breakfast?').ok);
  assert.ok(/very/.test(G.evaluar(g('restaurante').turnos[3], 'it is very delicious').texto));
  assert.ok(/«to»/.test(G.evaluar(g('restaurante').turnos[1], 'I will to have the fish').texto));
  assert.ok(/since/.test(G.evaluar(g('farmacia').turnos[1], 'from yesterday').texto));
  assert.ok(/«for»/.test(G.evaluar(g('farmacia').turnos[1], 'since two days').texto));
  assert.ok(/should/.test(G.evaluar(g('farmacia').turnos[3], 'how often i should take it').texto));
  assert.ok(/smaller/.test(G.evaluar(g('compras').turnos[3], 'it is more small').texto));
  assert.ok(G.evaluar(g('compras').turnos[3], "It's too big, do you have a smaller one?").ok);
  assert.ok(/does/.test(G.evaluar(g('direcciones').turnos[3], 'how long it takes').texto));
  assert.ok(/left/.test(G.evaluar(g('direcciones').turnos[1], 'two blocks and then right').texto));
  assert.ok(/-ing/.test(G.evaluar(g('conocer').turnos[3], 'I like cook').texto));
  assert.ok(/«a»/.test(G.evaluar(g('conocer').turnos[1], "I'm nurse").texto));
  assert.ok(/This is/.test(G.evaluar(g('llamada').turnos[1], 'Here is Laura').texto));
  assert.ok(G.evaluar(g('llamada').turnos[3], 'G-O-M-E-Z').ok);
  assert.ok(/letra/.test(G.evaluar(g('llamada').turnos[3], 'Gomez').texto));
});
test('audio: cada línea de Riso, cada respuesta modelo y cada cierre tienen su mp3 con ruta estable, sin repetir', () => {
  const rutas = {};
  const ver = (r, re) => { assert.ok(re.test(r), r); assert.ok(!rutas[r], 'ruta repetida ' + r); rutas[r] = 1; };
  G.GUIONES.forEach(g => {
    ver(g.audioFin, new RegExp('^audio/riso/conv/' + g.id + '-fin-riso\\.mp3$'));
    g.turnos.forEach((t, i) => {
      ver(t.audio, new RegExp('^audio/riso/conv/' + g.id + '-' + (i + 1) + '-riso\\.mp3$'));
      ver(t.audioModelo, new RegExp('^audio/riso/conv/' + g.id + '-' + (i + 1) + '-modelo\\.mp3$'));
      assert.ok(/^academia-[fm]$/.test(t.vozModelo));
    });
  });
  assert.strictEqual(Object.keys(rutas).length, 110);
});
test('lote de audios para tools/audio: voz correcta por frase, textos que pasan los controles y archivo al día', () => {
  const L = G.loteAudios();
  assert.strictEqual(L.lote, 'conversaciones-riso'); assert.strictEqual(L.items.length, 110);
  const voces = {}; L.items.forEach(i => { voces[i.voz] = (voces[i.voz] || 0) + 1; });
  assert.deepStrictEqual(voces, { 'ejercicios-m1': 30, 'ejercicios-f1': 30, 'academia-f': 25, 'academia-m': 25 });
  // la voz de Riso solo para Riso; las respuestas modelo, con las voces del sitio
  L.items.forEach(i => assert.ok(i.voz !== 'riso' && /-riso\.mp3$/.test(i.destino) === /^ejercicios-/.test(i.voz), i.destino + ' ' + i.voz));
  // las voces existen en tools/audio/audios.py con el estilo acordado
  const py = fs.readFileSync(path.join(root, 'tools', 'audio', 'audios.py'), 'utf8');
  assert.ok(/'ejercicios-m1':\s*\{'motor': 'kokoro', 'estilo': 'am_fenrir'/.test(py) && /'ejercicios-f1':\s*\{'motor': 'kokoro', 'estilo': 'af_bella'/.test(py) && /'academia-f':\s*\{'motor': 'kokoro', 'estilo': 'af_heart'/.test(py) && /'academia-m':\s*\{'motor': 'kokoro', 'estilo': 'am_michael'/.test(py));
  // controles de texto de tools/audio/calidad.py: sin números, siglas, símbolos ni palabras con dos pronunciaciones (pasarían a «revisar»)
  const cal = fs.readFileSync(path.join(root, 'tools', 'audio', 'calidad.py'), 'utf8');
  const het = new Set(/HETERONIMOS = \{([^}]*)\}/.exec(cal)[1].match(/'([a-z]+)'/g).map(x => x.replace(/'/g, '')));
  assert.ok(het.size > 20);
  L.items.forEach(i => {
    assert.ok(!/\d/.test(i.texto) && !/[$%&@#/]/.test(i.texto) && !/\b[A-Z]{2,}\b/.test(i.texto), 'pasaría a revisión: ' + i.texto);
    (i.texto.match(/[A-Za-z']+/g) || []).forEach(w => assert.ok(!het.has(w.toLowerCase()), 'palabra con dos pronunciaciones «' + w + '»: ' + i.texto));
  });
  // textos únicos: el registro de tools/audio usa voz+texto como clave
  assert.strictEqual(new Set(L.items.map(i => i.voz + '|' + i.texto)).size, 110);
  const f = path.join(root, 'private', 'audio-lotes', 'conversaciones-riso.json');
  if (fs.existsSync(f)) assert.deepStrictEqual(JSON.parse(fs.readFileSync(f, 'utf8')), L, 'lote desactualizado: correr node tools/generar_lote_conversaciones_riso.js');
});
test('«Escuchar»: reproduce el mp3 al tocar; si falta o falla, la voz del navegador (una sola vez y sin errores)', async () => {
  const dichos = [], creados = [];
  global.SpeechSynthesisUtterance = function (t) { this.text = t; };
  global.speechSynthesis = { getVoices: () => [{ lang: 'en-US', name: 'x' }], cancel: () => {}, speak: u => dichos.push(u.text) };
  function FakeAudio(modo) { return function (src) { const ls = {}; creados.push(src); this.addEventListener = (e, f) => { ls[e] = f; }; this.pause = () => {};
    this.play = () => { if (modo === 'ok') return Promise.resolve(); if (modo === 'error') { setTimeout(() => ls.error && ls.error(), 0); return Promise.reject(Object.assign(new Error('x'), { name: 'NotSupportedError' })); } if (modo === 'abort') return Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' })); throw new Error('no'); }; }; }
  const espera = () => new Promise(r => setTimeout(r, 5));
  const a = { src: 'audio/riso/conv/hotel-1-riso.mp3', texto: 'Good evening! How can I help you tonight?' };
  global.Audio = FakeAudio('ok');
  assert.strictEqual(G.escuchar(a, '/'), 'archivo'); await espera();
  assert.deepStrictEqual(creados, ['/audio/riso/conv/hotel-1-riso.mp3']); assert.deepStrictEqual(dichos, [], 'con el archivo no habla el navegador');
  global.Audio = FakeAudio('abort'); G.escuchar(a, ''); await espera(); assert.deepStrictEqual(dichos, [], 'interrumpido por otro botón: sin respaldo');
  global.Audio = FakeAudio('error'); const b = { src: 'audio/riso/conv/no-existe.mp3', texto: 'For three nights, please.' };
  G.escuchar(b, ''); await espera(); await espera();
  assert.deepStrictEqual(dichos, ['For three nights, please.'], 'archivo que falla: voz del navegador UNA vez (error + promesa rechazada)');
  const n = creados.length; assert.strictEqual(G.escuchar(b, ''), 'navegador'); assert.strictEqual(creados.length, n, 'ya sabe que falta: no lo vuelve a pedir');
  assert.strictEqual(dichos.length, 2);
  global.Audio = FakeAudio('lanza'); G.escuchar({ src: 'audio/riso/conv/x.mp3', texto: 'Hola' }, ''); await espera(); assert.strictEqual(dichos[2], 'Hola');
  delete global.Audio; assert.strictEqual(G.escuchar({ src: 'audio/riso/conv/y.mp3', texto: 'Sin Audio' }, ''), 'navegador'); assert.strictEqual(dichos[3], 'Sin Audio');
  delete global.speechSynthesis; delete global.SpeechSynthesisUtterance;
  G.escuchar({ src: 'audio/riso/conv/z.mp3', texto: 'nada' }, ''); G.escuchar(null);   // sin Audio ni voz del navegador: no lanza
});
test('el guion entrega el audio: línea de Riso, respuesta modelo (también con «No sé») y cierre', () => {
  const audios = [], log = { ops: [], escribir: null };
  const ui = { decir: r => { if (r.audio) audios.push(r.audio); }, alumno: () => {}, opciones: o => { log.ops = o; }, escribir: f => { log.escribir = f; }, fin: () => {} };
  const g = G.guion('farmacia');
  G.correr(ui, g, { plan: 'miembro', perfil: P({ member: true }) });
  assert.deepStrictEqual(audios[0], { src: 'audio/riso/conv/farmacia-1-riso.mp3', texto: g.turnos[0].en, label: 'Escuchar', quien: 'riso' });
  log.ops.find(o => /pain of head/.test(o.label)).fn();
  assert.deepStrictEqual(audios[1], { src: 'audio/riso/conv/farmacia-1-modelo.mp3', texto: 'I have a bad headache.', label: 'Escuchar la respuesta', quien: 'modelo' });
  log.ops.find(o => /No sé/.test(o.label)).fn();
  assert.strictEqual(audios[3].src, 'audio/riso/conv/farmacia-2-modelo.mp3'); assert.strictEqual(audios[3].texto, 'Since yesterday morning.');
  log.ops.find(o => /not allergic to anything/.test(o.label)).fn(); log.escribir('How often should I take it?'); log.ops.find(o => /that is clear/.test(o.label)).fn();
  assert.deepStrictEqual(audios[audios.length - 1], { src: 'audio/riso/conv/farmacia-fin-riso.mp3', texto: g.fin[0], label: 'Escuchar', quien: 'riso' });
  assert.strictEqual(audios.filter(a => a.quien === 'riso').length, 6); assert.strictEqual(audios.filter(a => a.quien === 'modelo').length, 5);
});
test('menú de conversaciones (ui.lista): ordenado por nivel; gratis ve 1 libre y 9 con candado; miembro, las 10', () => {
  let l = null, ops = null, dichos = [], alumno = [];
  const ui = { lista: x => { l = x; }, opciones: o => { ops = o; }, decir: r => dichos.push(r.texto), alumno: t => alumno.push(t), escribir: () => {}, fin: () => {} };
  G.elegirGuion(ui, { plan: 'gratis', perfil: P() });
  assert.strictEqual(l.items.length, 10); assert.ok(/otras 9 son parte de la membresía/.test(l.texto), l.texto);
  assert.deepStrictEqual(l.items.filter(i => !i.bloqueado).map(i => i.id), ['cafeteria']);
  assert.strictEqual(l.items[0].etiqueta, 'A1 · Gratis'); assert.ok(l.items.slice(1).every(i => / · Membresía$/.test(i.etiqueta)));
  const niv = ['A1', 'A1-A2', 'A2', 'A2-B1', 'B1']; l.items.reduce((a, i) => { assert.ok(niv.indexOf(i.nivel) >= a, 'orden por nivel'); return niv.indexOf(i.nivel); }, 0);
  assert.deepStrictEqual(ops.map(o => o.to), ['members']);
  l.items.find(i => i.id === 'hotel').fn();
  assert.ok(/«Check-in en el hotel» es parte de la membresía/.test(dichos[dichos.length - 1]) && alumno[0] === 'Check-in en el hotel');
  G.elegirGuion(ui, { plan: 'miembro', perfil: P({ member: true }) }, 'cafeteria');
  assert.strictEqual(l.items.length, 9); assert.ok(l.items.every(i => !i.bloqueado && i.etiqueta === i.nivel)); assert.deepStrictEqual(ops, []);
  [l, dichos].forEach(x => sinRaya(JSON.stringify(x)));
});
test('las 7 nuevas completas (miembro): todo bien -> 5 de 5; con un fallo -> práctica del tema en su Plan', () => {
  ['compras', 'hotel', 'restaurante', 'direcciones', 'farmacia', 'conocer', 'llamada'].forEach(id => {
    const g = G.guion(id);
    let { log, ui } = uiFalsa();
    const ctx = { plan: 'miembro', perfil: P({ member: true }), catalogo: CAT, hoy: O.hoy };
    G.correr(ui, g, ctx);
    g.turnos.forEach(t => { if (t.tipo === 'elegir') log.ops.find(o => o.label === G.modeloDe(t)).fn(); else log.escribir(t.modelo[0]); });
    assert.ok(log.fin && log.fin.bien === 5, id + ' ' + JSON.stringify(log.fin));
    assert.ok(/Frases para recordar/.test(log.dichos[log.dichos.length - 1]));
    ({ log, ui } = uiFalsa());
    G.correr(ui, g, ctx);
    const k = g.turnos.findIndex(t => t.tema);
    g.turnos.forEach((t, i) => {
      if (i === k) { if (t.tipo === 'elegir') log.ops.find(o => o.label === t.opciones.find(x => !x.ok).en).fn(); else log.ops.find(o => /No sé/.test(o.label)).fn(); }
      else if (t.tipo === 'elegir') { const op = log.ops.find(o => o.label === G.modeloDe(t)); assert.ok(op, id + ' turno ' + (i + 1) + ': ' + log.ops.map(o => o.label).join(' / ')); op.fn(); } else log.escribir(t.modelo[0]);
    });
    assert.strictEqual(log.fin.bien, 4, id);
    assert.strictEqual(log.ops[0].href, 'plan-estudio.html?tema=' + g.turnos[k].tema[0] + '&empezar=1', id);
    log.dichos.concat(log.ops.map(o => o.label)).forEach(sinRaya);
  });
});

(async () => {
  for (const [n, fn] of PENDIENTES) { try { await fn(); ok++; console.log('  ok   ' + n); } catch (e) { fail++; console.log('  FAIL ' + n + '\n       ' + e.message); } }
  console.log('\n' + ok + ' ok, ' + fail + ' fallan');
  process.exit(fail ? 1 : 0);
})();
