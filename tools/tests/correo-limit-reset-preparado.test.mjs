// «Tus ejercicios de hoy ya están» con el repaso preparado (8 dic 2026). Lógica pura: node tools/tests/correo-limit-reset-preparado.test.mjs
import assert from 'node:assert'
import fs from 'node:fs'
import * as LC from '../../supabase/functions/upgrade-nudge-emails/learning-email-core.mjs'
let ok = 0, mal = 0
const t = (n, f) => { try { f(); ok++; console.log('  ok   ' + n) } catch (e) { mal++; console.log('  FAIL ' + n + '\n       ' + e.message) } }
const P = 'margin:0'
const base = { subject: 's', title: 't', bodyHtml: '<p>base</p>', ctaText: 'Practicar mis ejercicios de hoy', ctaUrl: 'https://inglesconleo.com/practica.html' }
const rp = (o) => ({ member: false, repaso_preparado: Object.assign({ tema: 'verb-to-be', label: 'Verbo to be', estado: 'repasar', cuando: 'hoy', de_ayer: true }, o) })
t('repaso de hoy: bloque al inicio y botón a ESE tema', () => {
  const c = LC.applyLearning(base, LC.preparadoBlock(rp(), P))
  assert.ok(c.bodyHtml.startsWith('<p class="icl-text"'))
  assert.ok(c.bodyHtml.includes('<strong>Verbo to be</strong>') && c.bodyHtml.includes('Ayer te costó un poco'))
  assert.ok(c.bodyHtml.endsWith('<p>base</p>'))
  assert.strictEqual(c.ctaUrl, 'https://inglesconleo.com/practica.html?skill=grammar&tema=verb-to-be')
  assert.strictEqual(c.ctaText, 'Empezar mi repaso')
})
t('no fue ayer: «La última vez»', () => { assert.ok(LC.preparadoBlock(rp({ de_ayer: false, estado: 'por_confirmar' }), P).html.includes('La última vez tuviste un error')) })
t('repaso para mañana: correo de siempre', () => { assert.strictEqual(LC.applyLearning(base, LC.preparadoBlock(rp({ cuando: 'manana' }), P)), base) })
t('sin perfil o sin repaso: correo de siempre', () => {
  assert.strictEqual(LC.preparadoBlock(null, P), null); assert.strictEqual(LC.preparadoBlock({ member: false, repaso_preparado: null }, P), null)
})
t('tema con caracteres raros o etiqueta con HTML: seguro', () => {
  assert.strictEqual(LC.preparadoBlock(rp({ tema: 'x"><script>' }), P), null)
  assert.ok(LC.preparadoBlock(rp({ label: '<b>x</b>' }), P).html.includes('&lt;b&gt;x&lt;/b&gt;'))
})
t('index.ts: interruptor APAGADO, solo para limit_reset y cuentas gratis', () => {
  const src = fs.readFileSync(new URL('../../supabase/functions/upgrade-nudge-emails/index.ts', import.meta.url), 'utf8')
  assert.ok(/const LIMIT_RESET_PREPARADO = false/.test(src))
  assert.ok(/LIMIT_RESET_PREPARADO && !expectedIsMember && key === 'limit_reset'/.test(src))
})
console.log(`\n${ok} ok, ${mal} fallos`); process.exit(mal ? 1 : 0)
