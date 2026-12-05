// Pago a medias personalizado (grupo C, 4 dic 2026): textos con datos reales, oferta real y sin mencionar la cancelación.
const assert = require('assert');
const path = require('path');
(async () => {
  const PV = await import('file://' + path.resolve(__dirname, '../../supabase/functions/upgrade-nudge-emails/personal-v2-core.mjs'));
  const P = 'margin:0';
  const oferta = { cursos: 14, mensual: 2, anual: 20, moneda: 'USD', titulos: { 'much-many': 'MUCH / MANY: cuánto y cuántos' } };
  let ok = 0, falla = 0;
  const t = (n, f) => { try { f(); ok++; console.log('  ok  ' + n); } catch (e) { falla++; console.log('FALLA ' + n + '\n' + e.message); } };
  const sinCancelar = (c) => assert.doesNotMatch(JSON.stringify(c), /cancel/i);
  t('sin práctica: invita a la clase gratis de TO BE y usa la oferta real', () => {
    const c = PV.contentC1({ answers_30: 0 }, oferta, P);
    assert.match(c.bodyHtml, /clase gratis/); assert.match(c.bodyHtml, /todos los cursos de la Academia/); assert.doesNotMatch(c.bodyHtml, /\d+ cursos/); assert.match(c.bodyHtml, /\$2 USD al mes o \$20 USD al año/);
    assert.strictEqual(c.ctaUrl, PV.PAGAR_URL); sinCancelar(c);
  });
  t('tema difícil con curso: nombra el tema, el punto fuerte y el curso real', () => {
    const c = PV.contentC1({ answers_30: 12, difficulties: [{ label: 'Much y many', course: 'much-many' }], strengths: [{ label: 'A y an', pct: 90 }] }, oferta, P);
    assert.match(c.bodyHtml, /Much y many/); assert.match(c.bodyHtml, /A y an/); assert.match(c.bodyHtml, /MUCH \/ MANY: cuánto y cuántos/); sinCancelar(c);
  });
  t('tema difícil sin curso: no inventa un curso', () => {
    const c = PV.contentC1({ answers_30: 12, difficulties: [{ label: 'Question tags', course: null }] }, oferta, P);
    assert.match(c.bodyHtml, /Question tags/); assert.doesNotMatch(c.bodyHtml, /tendrías el curso/);
  });
  t('le fue bien: menciona su nivel, sin dificultades inventadas', () => {
    const c = PV.contentC1({ answers_30: 8, level: 'medio', strengths: [], recent: [{ label: 'Verbo to be' }] }, oferta, P);
    assert.match(c.bodyHtml, /nivel intermedio/); assert.match(c.bodyHtml, /Verbo to be/); assert.doesNotMatch(c.bodyHtml, /costó/);
  });
  t('oferta incompleta o sin moneda: null (sale el correo general)', () => {
    assert.strictEqual(PV.contentC1({}, null, P), null);
    assert.strictEqual(PV.contentC1({}, { cursos: 14, mensual: 2, anual: 20 }, P), null);
  });
  t('precios con decimales se muestran bien', () => {
    assert.match(PV.contentC1({ answers_30: 0 }, Object.assign({}, oferta, { mensual: 2.5 }), P).bodyHtml, /\$2\.50 USD al mes/);
  });
  t('datos del alumno se escapan (sin HTML inyectado)', () => {
    const c = PV.contentC1({ answers_30: 3, difficulties: [{ label: '<b>x</b>' }] }, oferta, P);
    assert.match(c.bodyHtml, /&lt;b&gt;x&lt;\/b&gt;/);
  });
  t('correo 2: pregunta qué lo detuvo, Mercado Pago para México, sin cancelación', () => {
    const c = PV.contentC2(P);
    assert.match(c.subject, /detuvo/); assert.match(c.bodyHtml, /México, también tienes Mercado Pago/); sinCancelar(c);
  });
  console.log(`\n${ok} ok, ${falla} fallan`); process.exit(falla ? 1 : 0);
})();
