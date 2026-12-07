// Calidad educativa de Riso (fase 4, tras la batería v35): reglas del chat y de «Explícame más», y el control
// determinista de los mini ejercicios. Sin IA.
import fs from 'fs'; import path from 'path'; import assert from 'assert'; import { fileURLToPath } from 'url'
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const m = await import(path.join(R, 'supabase/functions/leo-ai/riso-chat.mjs'))
const idx = fs.readFileSync(path.join(R, 'supabase/functions/leo-ai/index.ts'), 'utf8')
let ok = 0, fail = 0
const t = (n, fn) => { try { fn(); ok++; console.log('  ok   ' + n) } catch (e) { fail++; console.log('  FAIL ' + n + '\n       ' + e.message) } }
const BASE = idx.slice(idx.indexOf('const BASE_RULES'), idx.indexOf('const EXPLAIN_RULES')), EXP = idx.slice(idx.indexOf('const EXPLAIN_RULES'), idx.indexOf('const WRITING_RULES'))
t('español neutro de Latinoamérica en el chat y en todas las explicaciones (también Writing)', () => {
  assert.ok(/español neutro de Latinoamérica/.test(m.RISO_REGLAS) && /lavar la ropa/.test(m.RISO_REGLAS))
  assert.ok(/español neutro de Latinoamérica/i.test(BASE), 'BASE_RULES lo comparten explain, writing, diagnosis e insight')
})
t('exactitud: sin convertir tendencias en reglas, con el contexto exacto (it + is con to be en presente)', () => {
  for (const s of [m.RISO_REGLAS, BASE]) assert.ok(/tendencia en regla/.test(s) && /to be en presente/.test(s))
})
t('auxiliares, presente perfecto, a/an y make/do con datos exactos (sin «make the table»)', () => {
  for (const s of [m.RISO_REGLAS, EXP]) {
    assert.ok(/verbo base/.test(s) && /have\/has \+ participio/.test(s) && /los modales no siguen las reglas de do/.test(s), 'auxiliares')
    assert.ok(/sonido inicial/i.test(s) && /set the table/.test(s) && /make the bed/.test(s), 'a/an y make/do')
  }
  assert.ok(!/Sin términos gramaticales difíciles/.test(EXP), 'ya no empuja a descripciones vagas («cambia al final de la frase»)')
  assert.ok(/participio/.test(EXP))
})
t('pronunciación: letra vs. sonido, aproximación marcada, IPA solo si es fiable, americano/británico', () => {
  assert.ok(/Distingue letra de sonido/.test(m.RISO_REGLAS) && /aproximada/.test(m.RISO_REGLAS) && /americano y británico/.test(m.RISO_REGLAS) && /estás seguro/.test(m.RISO_REGLAS))
})
t('seguimientos: se refieren a lo ÚLTIMO explicado; el ejercicio es contexto, no tema obligatorio', () => {
  assert.ok(/lo ÚLTIMO que explicaste/.test(m.RISO_REGLAS) && /no tema obligatorio/.test(m.RISO_REGLAS) && /¿y en negativo\?/.test(m.RISO_REGLAS))
})
t('personalidad: cercano y natural, sin felicitaciones constantes ni ánimo en lugar de explicación', () => {
  assert.ok(/cercano, inteligente, paciente y natural/.test(m.RISO_REGLAS) && /nada de felicitar por cualquier cosa/.test(m.RISO_REGLAS))
  assert.ok(!/broma/.test(m.RISO_REGLAS) && !/animado/.test(m.RISO_REGLAS))
})
t('lectura, listening y vocabulario: la pista del texto, las palabras de la transcripción, qué significa la opción elegida', () => {
  assert.ok(/Lectura: señala la frase del texto/.test(EXP) && /Listening: las palabras de la transcripción/.test(EXP) && /Vocabulario: qué significa la opción que eligió/.test(EXP))
})
t('mini ejercicio: si Riso propone completar o traducir, la respuesta NO llega en el ejemplo (determinista)', () => {
  const s = m.validarSalida(JSON.stringify({ texto: '¿Te animas a intentar completar esta frase?: "She wants to ___ a delicious cake."', ejemplo_en: 'She wants to make a delicious cake.', ejemplo_es: 'Ella quiere hacer un pastel delicioso.' }))
  assert.deepStrictEqual([s.ejemplo_en, s.ejemplo_es], ['', ''])
  const p = m.validarSalida(JSON.stringify({ texto: 'Para practicar, ¿cómo dirías en inglés "¿Ellos comen pizza?" usando do?', ejemplo_en: 'Do they eat pizza?', ejemplo_es: '¿Comen pizza?' }))
  assert.strictEqual(p.ejemplo_en, '')
  const e = m.validarSalida(JSON.stringify({ texto: 'Con you usamos do: do es el auxiliar para I, you, we y they.', ejemplo_en: 'Do you like tea?', ejemplo_es: '¿Te gusta el té?' }))
  assert.strictEqual(e.ejemplo_en, 'Do you like tea?', 'un ejemplo resuelto para enseñar se conserva')
})
t('las reglas siguen siendo cortas (costo por llamada)', () => {
  // Alarma de costo, no de calidad. 3 dic 2026: Leo pidió no recortar a Riso AI solo por ahorrar. Las reglas pasaron de
  // 4575 (producción, v40) a 4936 por la línea del Método Leo (explicar sencillo y exacto), aprobada en la Fase 8:
  // unos 90 tokens más por pregunta (de ~13 neuronas reales a ~14). El tope sube a 5100 para dejar ese principio y
  // seguir avisando si las reglas vuelven a crecer sin querer.
  assert.ok(m.RISO_REGLAS.length < 5300, 'reglas del chat: ' + m.RISO_REGLAS.length)   // 7 dic 2026: +make/do y usos del presente perfecto (pedido de Leo), tras quitar repeticiones
  assert.ok(/Método Leo \(principio permanente\)/.test(m.RISO_REGLAS), 'el principio del Método Leo sigue en las reglas')
  assert.ok(EXP.length < 6200, 'reglas de explicación: ' + EXP.length)
})
// Batería v36 en producción: la consulta 8 empezó con «FALLÓ.» (etiqueta interna del contexto) y la 15 (Lectura) habló de
// plurales en vez de la frase del texto.
t('las etiquetas internas ACERTÓ/FALLÓ nunca llegan al alumno', () => {
  assert.strictEqual(m.validarSalida({ texto: 'FALLÓ. El error está en «works»: con does va la forma base.', ejemplo_en: '', ejemplo_es: '' }).texto, 'El error está en «works»: con does va la forma base.')
  assert.strictEqual(m.validarSalida({ texto: 'ACERTÓ: muy bien, es la forma correcta.', ejemplo_en: '', ejemplo_es: '' }).texto, 'muy bien, es la forma correcta.')
})
t('Lectura y Listening: solo cómo hallar la respuesta (la frase que la da y por qué su opción no coincide), sin gramática ajena', () => {
  assert.ok(/por qué su opción no coincide/.test(EXP) && /nada de gramática que no la decide/.test(EXP))
  assert.ok(/pon la frase correcta en ejemplo_en/.test(m.RISO_REGLAS), 'al responder un mini ejercicio')
  assert.strictEqual(m.validarSalida({ texto: 'Fallaste en esta ocasión. Con your friend va does.', ejemplo_en: '', ejemplo_es: '' }).texto, 'Casi. Con your friend va does.')
})
t('el error concreto: las palabras que cambian entre su respuesta y la correcta (chat y «Explícame más»)', () => {
  assert.strictEqual(m.diferenciaExacta('Do she like coffee?', 'Does she like coffee?'), 'puso «Do» donde va «Does»')
  assert.strictEqual(m.diferenciaExacta('Does he plays soccer?', 'Does he play soccer?'), 'puso «plays» donde va «play»')
  assert.strictEqual(m.diferenciaExacta('Does she like coffee?', 'Does she like coffee?'), '')
  assert.ok(/Su error concreto: \$\{dif\}/.test(idx) && /nómbralo en la primera frase/.test(EXP), 'explicar lo recibe y lo nombra')
  assert.ok(/skill === 'Lectura' \|\| skill === 'Listening' \? ''/.test(idx), 'en Lectura y Listening no (la pista es el texto)')
})
t('un ejemplo «nuevo» nunca es la frase de otro ejercicio (chat y «Explícame más»)', () => {
  const ind = JSON.parse(fs.readFileSync(path.join(R, 'supabase/functions/leo-ai/riso-ejercicios.json'), 'utf8'))
  const frase = Object.values(ind).find(it => it && it.c && it.c.split(' ').length >= 3).c
  assert.strictEqual(m.esFraseDeEjercicio(frase, ind), true)
  assert.strictEqual(m.quitarEjemploDeEjercicio({ texto: 'x', ejemplo_en: frase, ejemplo_es: 'y' }, ind).ejemplo_en, '')
  assert.strictEqual(m.esFraseDeEjercicio('My grandmother collects antique teapots from Peru.', ind), false)
  assert.ok(/check\.esDeEjercicio && check\.esDeEjercicio\(out\.example_en\)/.test(idx))
})
console.log('\n' + ok + ' ok, ' + fail + ' fallos'); process.exit(fail ? 1 : 0)
