// Segundo día de práctica (4 dic 2026): el repaso que el resumen promete «para mañana» aparece como tarjeta al volver.
const assert = require('assert');
const SP = require('../../siguiente-paso.js');
let ok = 0, falla = 0;
const t = (n, f) => { try { f(); ok++; console.log('  ok  ' + n); } catch (e) { falla++; console.log('FALLA ' + n + '\n' + e.message); } };
const base = { member: true, courses: [], badges: [], hasPractice: true, awayDays: 1, today: '2026-12-05' };
const rp = { tema: 'much-many', label: 'Much y many', estado: 'repasar', cuando: 'hoy', de_ayer: true, de_hoy: false };
const temas = [{ tema: 'past-perfect', label: 'Pasado perfecto', estado: 'repasar_pronto', proximo_repaso: '2026-11-20' }];
t('miembro: tarjeta con el tema de ayer y sin enlace extra (un repaso a la vez)', () => {
  const s = SP.decide(Object.assign({}, base, { profile: { temas, repaso_preparado: rp } }));
  assert.ok(s.preparado); assert.strictEqual(s.preparado.tema, 'much-many'); assert.strictEqual(s.extra, undefined);
  assert.strictEqual(s.preparado.eyebrow, 'Te lo preparé ayer'); assert.match(s.preparado.why, /^Ayer te costó un poco/);
  assert.strictEqual(s.preparado.href, 'plan-estudio.html?tema=much-many&empezar=1&duracion=rapida');
});
t('gratis con ejercicios hoy: va a practica.html; sin ejercicios: no aparece y tampoco extra', () => {
  const s = SP.decide(Object.assign({}, base, { member: false, freeLeft: 4, profile: { temas: [], repaso_preparado: rp } }));
  assert.strictEqual(s.preparado.href, 'practica.html?tema=much-many');
  const s0 = SP.decide(Object.assign({}, base, { member: false, freeLeft: 0, profile: { temas: [], repaso_preparado: rp } }));
  assert.strictEqual(s0.preparado, undefined); assert.strictEqual(s0.extra, undefined);
});
t('vence mañana (cuando=manana): todavía no aparece; vuelve el extra de siempre', () => {
  const s = SP.decide(Object.assign({}, base, { profile: { temas, repaso_preparado: Object.assign({}, rp, { cuando: 'manana' }) } }));
  assert.strictEqual(s.preparado, undefined); assert.strictEqual(s.extra.tema, 'past-perfect');
});
t('por confirmar: no dice que le cuesta; tema antiguo: «La última vez»', () => {
  const p = SP.preparadoFor({ repaso_preparado: Object.assign({}, rp, { estado: 'por_confirmar', de_ayer: false }) }, true, Infinity);
  assert.match(p.why, /^La última vez tuviste un error/); assert.match(p.why, /despiste/); assert.strictEqual(p.eyebrow, 'Te lo preparé para hoy');
});
t('tema inseguro o sin nombre: nada', () => {
  assert.strictEqual(SP.preparadoFor({ repaso_preparado: Object.assign({}, rp, { tema: 'x"><script>' }) }, true, 9), null);
  assert.strictEqual(SP.preparadoFor({ repaso_preparado: Object.assign({}, rp, { label: '' }) }, true, 9), null);
  assert.strictEqual(SP.preparadoFor({}, true, 9), null);
});
t('si el paso principal ya es ese tema, no se repite', () => {
  const s = SP.decide(Object.assign({}, base, { profile: { temas: [], repaso_preparado: rp } }));
  if(s.tema === 'much-many') assert.strictEqual(s.preparado, undefined); else assert.ok(s.preparado);
});
t('meta cumplida o primera vez: sin tarjeta', () => {
  const f = SP.decide(Object.assign({}, base, { hasPractice: false, profile: { temas: [], repaso_preparado: rp } }));
  if(f.kind === 'first') assert.strictEqual(f.preparado, undefined);
});
console.log(`\n${ok} ok, ${falla} fallas`); if(falla) process.exit(1);
