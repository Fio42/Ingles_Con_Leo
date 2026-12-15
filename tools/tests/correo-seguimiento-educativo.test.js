#!/usr/bin/env node
/* Seguimiento educativo en los correos (learning-email-core.mjs): reglas, honestidad y seguridad del HTML. */
const assert = require('assert'), path = require('path');
(async () => {
  const L = await import(path.join(__dirname, '..', '..', 'supabase', 'functions', 'upgrade-nudge-emails', 'learning-email-core.mjs'));
  const P = 'margin:0';
  let ok = 0, bad = 0;
  const t = (n, f) => { try{ f(); ok++; console.log('  ok  ' + n); }catch(e){ bad++; console.log('FALLA ' + n + '\n  ' + e.message); } };
  const base = { member: false, level: 'facil', practiced_today: false, difficulties: [], strengths: [], recent: [], courses: [] };
  const dif = { tema: 'do-does', label: 'DO y DOES', fails: 3, answers: 5, free_practice: true };
  t('dificultad con práctica gratis: mensaje y botón a ESA práctica', () => {
    const b = L.learningBlock(Object.assign({}, base, { difficulties: [dif] }), P);
    assert.ok(/DO y DOES<\/strong> te costó un poquito/.test(b.html));
    assert.strictEqual(b.ctaUrl, 'https://inglesconleo.com/practica.html?skill=grammar&tema=do-does');
  });
  t('cuenta gratis: NO promete una práctica que su cuenta no puede abrir', () => {
    const b = L.learningBlock(Object.assign({}, base, { difficulties: [Object.assign({}, dif, { free_practice: false })] }), P);
    assert.ok(!b || !/te costó/.test(b.html));
  });
  t('miembro: la dificultad vale aunque no haya práctica gratis', () => {
    const b = L.learningBlock(Object.assign({}, base, { member: true, difficulties: [Object.assign({}, dif, { free_practice: false })] }), P);
    assert.ok(/te costó/.test(b.html));
  });
  t('curso a medias: cuántas lecciones faltan y enlace al curso; gratis solo si el curso es gratis', () => {
    const c = { course: 'to-be', title: 'Domina el verbo TO BE', free: true, lessons_done: 3 };
    const b = L.learningBlock(Object.assign({}, base, { courses: [c] }), P);
    assert.ok(/llevas 3 de 5/.test(b.html) && /Te faltan 2/.test(b.html));
    assert.strictEqual(b.ctaUrl, 'https://inglesconleo.com/academia.html?curso=to-be&empezar=1');
    assert.strictEqual(L.learningBlock(Object.assign({}, base, { courses: [Object.assign({}, c, { free: false, course: 'can' })] }), P), null);
    assert.strictEqual(L.learningBlock(Object.assign({}, base, { courses: [Object.assign({}, c, { lessons_done: 5 })] }), P), null, 'curso terminado: nada');
  });
  t('reconocimiento de una fortaleza, sin cambiar el botón', () => {
    const b = L.learningBlock(Object.assign({}, base, { strengths: [{ tema: 'to-be-presente', label: 'Verbo to be', pct: 92 }] }), P);
    assert.ok(/Felicidades/.test(b.html) && /92%/.test(b.html)); assert.ok(!b.ctaUrl);
  });
  t('errores de la Academia (15 dic): apagado por defecto; encendido solo miembros con 3+ errores', () => {
    const ac = { academia_dificultades: [{ tema: 'pasado-regulares', label: 'Pasado simple', errores: 5 }] };
    assert.strictEqual(L.learningBlock(Object.assign({}, base, { member: true }, ac), P), null, 'sin la opción no cambia nada');
    const b = L.learningBlock(Object.assign({}, base, { member: true }, ac), P, { academia: true });
    assert.ok(b && /^academia:/.test(b.kind) && /Academia/.test(b.html));
    assert.strictEqual(L.learningBlock(Object.assign({}, base, ac), P, { academia: true }), null, 'cuenta gratis: no');
  });
  t('poca información: nada (se queda el correo general)', () => { assert.strictEqual(L.learningBlock(base, P), null); assert.strictEqual(L.learningBlock(null, P), null); });
  t('si ya practicó hoy, los recordatorios de volver se cancelan (el resto no)', () => {
    assert.ok(L.shouldSkipReminder('day1', Object.assign({}, base, { practiced_today: true })));
    assert.ok(L.shouldSkipReminder('reactivation_3d', Object.assign({}, base, { practiced_today: true })));
    assert.ok(!L.shouldSkipReminder('membership_intro', Object.assign({}, base, { practiced_today: true })));
    assert.ok(!L.shouldSkipReminder('day1', base));
  });
  t('seguridad: el nombre del tema se escapa y un tema raro no genera enlace', () => {
    const b = L.learningBlock(Object.assign({}, base, { difficulties: [{ tema: 'x"><script>', label: '<img src=x onerror=1>', free_practice: true }, dif] }), P);
    assert.ok(!/<img/.test(b.html) && /do-does/.test(b.ctaUrl));
    const s = L.learningBlock(Object.assign({}, base, { strengths: [{ tema: 'a', label: '<b>x</b>', pct: 90 }] }), P);
    assert.ok(/&lt;b&gt;/.test(s.html));
  });
  t('applyLearning: agrega el bloque arriba y cambia el botón solo si trae uno', () => {
    const c = { subject: 'S', bodyHtml: '<p>B</p>', ctaText: 'Seguir', ctaUrl: 'u' };
    const o = L.applyLearning(c, { html: '<p>X</p>', ctaText: 'Reforzar', ctaUrl: 'v' });
    assert.strictEqual(o.bodyHtml, '<p>X</p><p>B</p>'); assert.strictEqual(o.ctaUrl, 'v'); assert.strictEqual(o.subject, 'S');
    assert.strictEqual(L.applyLearning(c, null), c);
  });
  console.log(bad ? bad + ' FALLAN, ' + ok + ' ok' : ok + ' pruebas ok'); process.exitCode = bad ? 1 : 0;
})();
