// Personalización detrás de escena (4 dic 2026): felicitación con evidencia y UN repaso/confirmación al día.
const assert = require('assert');
const SP = require('../../siguiente-paso.js');
let ok = 0, falla = 0;
const t = (n, f) => { try { f(); ok++; console.log('  ok  ' + n); } catch (e) { falla++; console.log('FALLA ' + n + '\n' + e.message); } };
const base = { member: true, courses: [], badges: [], hasPractice: true, awayDays: 0, today: '2026-12-05' };
const temas = [
  { tema: 'much-many', label: 'Much y many', estado: 'por_confirmar', ultimo: '2026-12-04' },
  { tema: 'to-be-presente', label: 'Verbo to be', estado: 'repasar_pronto', proximo_repaso: '2026-12-01' },
  { tema: 'past-perfect', label: 'Pasado perfecto', estado: 'repasar_pronto', proximo_repaso: '2026-11-20' },
  { tema: 'a-an', label: 'A y an', estado: 'dominado' },
];
t('miembro: un solo extra, el repaso vencido más antiguo primero', () => {
  const s = SP.decide(Object.assign({}, base, { profile: { temas } }));
  assert.ok(s.extra); assert.strictEqual(s.extra.tema, 'past-perfect'); assert.strictEqual(s.extra.kind, 'repaso');
  assert.match(s.extra.href, /^plan-estudio\.html\?tema=past-perfect&empezar=1&duracion=rapida$/);
});
t('sin repasos vencidos: confirmación de lo que quedó por confirmar', () => {
  const s = SP.decide(Object.assign({}, base, { profile: { temas: [temas[0], temas[3]] } }));
  assert.strictEqual(s.extra.kind, 'confirmar'); assert.match(s.extra.text, /afianzar Much y many/);
});
t('cuenta gratis sin práctica gratis del tema: sin extra', () => {
  const s = SP.decide(Object.assign({}, base, { member: false, freeLeft: 6, profile: { temas } }));
  assert.strictEqual(s.extra, undefined);
});
t('cuenta gratis con ejercicios hoy y tema con práctica gratis: extra a practica.html (dentro de sus 6)', () => {
  const tg = [{ tema: 'much-many', label: 'Much y many', estado: 'por_confirmar', free_practice: true }];
  const s = SP.decide(Object.assign({}, base, { member: false, freeLeft: 3, profile: { temas: tg } }));
  assert.strictEqual(s.extra.href, 'practica.html?tema=much-many');
  const s0 = SP.decide(Object.assign({}, base, { member: false, freeLeft: 0, profile: { temas: tg } }));
  assert.strictEqual(s0.extra, undefined);
});
t('felicitación solo con mejora registrada; dominado vs vas bien con textos distintos', () => {
  const a = SP.decide(Object.assign({}, base, { profile: { temas: [], mejoras: [{ tema: 'question-tags', label: 'Question tags', estado: 'vas_bien' }] } }));
  assert.match(a.cheer.text, /Vas mejorando/); assert.doesNotMatch(a.cheer.text, /dominas|ya no te cuesta/);
  const b = SP.decide(Object.assign({}, base, { profile: { temas: [], mejoras: [{ tema: 'question-tags', label: 'Question tags', estado: 'dominado' }] } }));
  assert.match(b.cheer.text, /ya no te cuesta/);
});
t('sin datos del medidor: sale exactamente como antes', () => {
  const s = SP.decide(Object.assign({}, base, { profile: null }));
  assert.strictEqual(s.extra, undefined); assert.strictEqual(s.cheer, undefined);
});
t('el extra nunca repite el tema de la acción principal ni usa ids raros', () => {
  const s = SP.decide(Object.assign({}, base, { profile: { temas: [{ tema: 'x"><script', label: 'X', estado: 'por_confirmar' }] } }));
  assert.strictEqual(s.extra, undefined);
});
t('alumno nuevo (first): sin extras', () => {
  const s = SP.decide({ member: true, courses: [], hasPractice: false, today: '2026-12-05', profile: { temas } });
  assert.strictEqual(s.kind, 'first'); assert.strictEqual(s.extra, undefined);
});
t('saltar: solo con el tema del curso «dominado», y como recomendación', () => {
  const c = { id: 'much-many', title: 'Much / Many', total: 5, done: 0, started: false, finished: false };
  const dom = SP.decide(Object.assign({}, base, { courses: [c], profile: { temas: [{ tema: 'much-many', course: 'much-many', label: 'Much', estado: 'dominado' }] } }));
  assert.strictEqual(dom.kind, 'next'); assert.match(dom.skip.href, /#\/curso\/much-many\/evaluacion$/);
  const vb = SP.decide(Object.assign({}, base, { courses: [c], profile: { temas: [{ tema: 'much-many', course: 'much-many', label: 'Much', estado: 'vas_bien' }] } }));
  assert.strictEqual(vb.skip, undefined);
});
console.log(`\n${ok} ok, ${falla} fallan`); process.exit(falla ? 1 : 0);
