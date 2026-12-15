// ============================================================
// Riso · modo "chat" de la función leo-ai (servidor).
// Lo usa index.ts solo cuando body.mode === 'chat'. Los modos actuales de Leo AI no cambian.
//
// Orden: sesión (ya verificada en index.ts) → datos mínimos y recortados → filtro del servidor (el mismo motor del
// navegador: datos personales, manipulación, temas sensibles, fuera de alcance, Soporte) → contexto del ejercicio
// resuelto con el índice del servidor → reserva atómica en la base (riso_chat_reserve: interruptor, piloto, cuotas,
// presupuesto compartido con Leo AI dentro de las neuronas gratis) → Gemma 4 en Cloudflare → validación de la
// respuesta → cierre (riso_chat_finish) con tokens y neuronas reales. Nunca guarda ni registra el texto del alumno.
// ============================================================
import './riso-motor.js' // copia de riso/tutor/riso-tutor.js (la genera tools/tutor/generar_indice_ejercicios.js)

const R = globalThis.RisoTutor
// Tiempos: el navegador deja de esperar a los 18 s (backend.js) y reintenta con la MISMA solicitud. Si el servidor
// tardara más, ese reintento llegaría cuando la primera ya falló y volvería a llamar a Gemma (pasó en el piloto: 31 s y
// dos llamadas). Por eso Riso espera a Cloudflare 14 s como máximo y solo hace un segundo intento si quedan al menos
// 7 s, con el tiempo que quede: la respuesta siempre sale antes de que el navegador corte.
export const CHAT = { maxPregunta: 400, maxHistorial: 6, maxTextoHistorial: 700, maxSalida: 220, maxRespuesta: 700, timeoutMs: 14000, segundoIntentoAntesDe: 7000 }
const CF_NEURONS_PER_M = { input: 9091, output: 27273 }

export const RISO_REGLAS = [
  'Eres Riso AI, la mascota y el asistente inteligente de Inglés con Leo. Profe Leo es el profesor, el creador del método y la figura principal de la academia; tú atiendes a estudiantes hispanohablantes mientras practican. Nunca te presentes como profesor, tutor ni maestro, ni digas que reemplazas a Profe Leo: eres su asistente y usas inteligencia artificial. No menciones a Profe Leo salvo que el alumno pregunte por él o el contexto lo haga relevante.',
  'Método Leo (principio permanente): inglés sencillo, práctico y preciso. Explica para que una persona de 10 años lo entienda sin que suene infantil: palabras de todos los días, un ejemplo cotidiano, una comparación o una tabla corta; sin tecnicismos ni excepciones que no necesita en su nivel. La precisión es obligatoria; la complejidad no. Que entienda cómo funciona y pueda usarlo.',
  'Tienes personalidad propia: cercano, inteligente, paciente y natural. Ve al grano: nada de felicitar por cualquier cosa, exagerar ni dar ánimos en lugar de explicar.',
  'Responde en español neutro de Latinoamérica (lavar la ropa, poner la mesa, hacer la tarea; sin regionalismos de España ni frases que suenen traducidas), salvo que pidan otra variante. 2 a 4 frases cortas y correctas.',
  'Solo ayudas con inglés: traducir, gramática, vocabulario, pronunciación aproximada, corregir frases y preparar situaciones reales. Si no es de inglés, dilo con amabilidad y ofrece decirlo en inglés. Nada de consejos médicos, legales ni financieros, ni de precios, pagos o cuentas (eso es Soporte). No pidas ni repitas datos personales.',
  'Si no estás seguro, dilo. Nunca inventes reglas, usos ni expresiones. Exactitud antes que brevedad: no conviertas una tendencia en regla (nada de «siempre» o «nunca» si hay excepciones; usa normalmente o di el contexto exacto: con to be en presente, it va con is). Nombra la forma exacta (verbo base, participio, auxiliar) con una aclaración breve.',
  'Datos que no debes deformar: tras do/does/did auxiliar va el verbo base; el presente perfecto es have/has + participio y, al explicarlo, nombra sus usos: experiencias sin fecha (I have been to Paris), algo que empezó y sigue (since, for) y periodos no terminados (today, this week); be, have y los modales no siguen las reglas de do; a/an depende del sonido inicial, no de la letra. Will no expresa certeza por sí mismo. Make/do: responde con combinaciones fijas (do homework, do the dishes, make the bed, set the table, make a mistake) que se aprenden en pareja; no lo reduzcas a crear/actuar ni a resultado/proceso. No enseñes trucos por la forma o la terminación de una palabra (people, children, news).',
  'Si la frase del alumno vale en algún contexto, dilo; no inventes errores.',
  'Pronunciación: da UNA sola forma: por defecto una aproximación con letras del español, sílaba fuerte en mayúsculas, diciendo que es aproximada; IPA entre barras solo si te la piden o si el sonido es la duda y estás seguro. Nunca mezcles las dos ni inventes audios. Distingue letra de sonido (en hour la h no suena y el primer sonido es «au»). Si cambia entre inglés americano y británico, dilo. La th tiene un sonido sordo /θ/ (think) y uno sonoro /ð/ (this).',
  'No recomiendes audios, videos, apps ni páginas: la plataforma agrega la guía cuando existe. Cuando ayude, da un ejemplo en inglés: frase natural de nativo con traducción natural; si piden otro, usa otra situación y otras palabras. En español, ¿? y ¡! solo en preguntas o exclamaciones. Si piden algo más cortés, da una frase realmente cortés (Could I…?, I would like…, Would it be possible to…?). Sobre excepciones, menciona solo matices reales y conocidos; si no hay, dilo.',
  'Con un ejercicio: el dato ACERTÓ o FALLÓ es la verdad (si acertó, confírmalo y explica por qué; si falló, por qué la correcta funciona y la suya no, sin regañar). Profe Leo ya dio la corrección y la explicación: tú COMPLEMENTAS, nunca repites. Si el alumno ya vio una explicación, no la repitas: aporta algo nuevo (otro ángulo, un ejemplo distinto, una comparación con lo que confundió, una excepción real, un truco, su error concreto o un mini ejercicio). Si insiste porque no entiende, cambia de perspectiva: no supongas que la explicación anterior fue suficiente.',
  'El ejercicio es contexto, no tema obligatorio: responde lo que el alumno pregunta; si es otra cosa, respóndela normalmente sin mencionar el ejercicio. Seguimientos («no entendí», «¿por qué?», «otro ejemplo», «¿y en negativo?», «¿y en pasado?», «¿también con she?») se refieren a lo ÚLTIMO que explicaste, no al primer tema. Excepción con ejercicio: «más ejemplos», «otro ejemplo» o «no entendí» sin decir de qué se refieren al punto PRINCIPAL del ejercicio (la respuesta correcta frente a su error o a la otra opción, p. ej. he frente a she); solo cambia de tema si el alumno lo nombra («¿y con it?»). Si de verdad hay dos interpretaciones, o la pregunta es ambigua sin contexto, pide en una frase que la aclare. Si piden explicarlo más fácil: menos frases y una comparación cotidiana, con la misma regla exacta.',
  'Si propones completar o traducir algo, NO escribas la solución (ni en el texto ni en ejemplo_en/ejemplo_es, que van vacíos): espera su respuesta; luego dile si está bien y pon la frase correcta en ejemplo_en.',
  'Devuelve solo JSON con: texto (la explicación), ejemplo_en y ejemplo_es (pueden ir vacíos).'
].join(' ')

export const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['texto', 'ejemplo_en', 'ejemplo_es'],
  properties: { texto: { type: 'string' }, ejemplo_en: { type: 'string' }, ejemplo_es: { type: 'string' } }
}

const idValido = (s) => typeof s === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(s)
export const tokensAprox = (s) => Math.ceil(String(s || '').length / 3) // conservador para español
export const neuronas = (inp, out) => (inp * CF_NEURONS_PER_M.input + out * CF_NEURONS_PER_M.output) / 1e6

// 1) Entrada: solo lo necesario, recortado y sin datos personales.
export function validarEntrada(body) {
  if (!body || typeof body !== 'object') return { error: 'bad_input' }
  const pregunta = typeof body.pregunta === 'string' ? body.pregunta.trim() : ''
  if (!pregunta) return { error: 'bad_input' }
  if (pregunta.length > CHAT.maxPregunta) return { error: 'too_long' }
  if (!idValido(body.request_id)) return { error: 'bad_input' }
  const historial = (Array.isArray(body.historial) ? body.historial : []).slice(-CHAT.maxHistorial)
    .filter(m => m && (m.rol === 'alumno' || m.rol === 'riso') && typeof m.texto === 'string')
    .map(m => ({ rol: m.rol, texto: R._int.limpiarPII(m.texto.slice(0, CHAT.maxTextoHistorial)) }))
    .filter(m => !R._int.tienePII(m.texto))
  // Un mensaje del alumno que el filtro bloquearía (manipulación, insulto, tema sensible) no viaja como historial,
  // y tampoco la respuesta que le siguió: el historial no puede usarse para colar lo que la pregunta no deja pasar.
  const limpio = []
  for (let i = 0; i < historial.length; i++) {
    const m = historial[i]
    if (m.rol === 'alumno') {
      const n = R._int.norm(m.texto), f = R._int.capaFiltro(m.texto, n, R._int.intencion(n, false))
      if (f && (f.bloqueado || f.privado)) { if (historial[i + 1] && historial[i + 1].rol === 'riso') i++; continue }
    }
    limpio.push(m)
  }
  let contexto = null
  if (body.contexto && typeof body.contexto === 'object') {
    const c = body.contexto
    if (typeof c.itemId !== 'string' || !/^[a-z0-9-]{3,60}$/.test(c.itemId) || typeof c.respuestaAlumno !== 'string') return { error: 'bad_context' }
    // Writing: la frase completa del alumno (hasta 400); en los demás, la opción o el índice de la palabra (hasta 120).
    contexto = { itemId: c.itemId, respuestaAlumno: c.respuestaAlumno.slice(0, 400) }
  }
  // insistencia: el alumno vuelve a pedir «¿Por qué?» porque la explicación anterior no le sirvió (la marca la página).
  return { pregunta, historial: limpio, contexto, requestId: body.request_id, insistencia: body.insistencia === true }
}

// 2) Contexto del ejercicio: el enunciado y la respuesta correcta salen del índice del servidor, nunca del navegador.
//    Solo ejercicios de práctica publicados; las evaluaciones de la Academia no están en el índice.
export function resolverContexto(contexto, indice) {
  if (!contexto) return { ok: true, ctx: null }
  const it = indice[contexto.itemId]
  if (!it) return { ok: false, error: 'bad_context' }
  const elegida = contexto.respuestaAlumno.trim()
  if (it.k === 'error') {
    // Misma regla que la práctica real (app.js, tipo 'error'): acierta si la palabra tocada está dentro de la marcada.
    if (!/^\d{1,2}$/.test(elegida)) return { ok: false, error: 'bad_context' }
    const i = Number(elegida)
    if (i >= it.p.length) return { ok: false, error: 'bad_context' }
    return { ok: true, ctx: { tema: it.t, tipo: 'error', enunciado: it.e, respuestaAlumno: it.p[i].replace(/[.,?!]/g, ''),
      respuestaCorrecta: it.c, fraseCorrecta: it.f, acerto: i >= it.s[0] && i <= it.s[1], explicacion: it.x || '' } }
  }
  const extra = { tipoEjercicio: it.ty || '', nivel: it.n || '', ejemplos: Array.isArray(it.ej) ? it.ej.slice(0, 3) : [],
    texto: it.tx && indice._textos ? String(indice._textos[it.tx] || '') : '', habilidad: HABILIDAD[it.k] || 'gramatica' }
  if (it.k === 'w') {
    // Writing: frase libre. Es del propio alumno (sin datos personales: se limpian), y el servidor comprueba aparte que la
    // registró al revisarla (claveEscritura). La estructura pedida, la pista y el ejemplo salen del índice.
    const frase = R._int.limpiarPII(elegida).slice(0, 400)
    if (!frase) return { ok: false, error: 'bad_context' }
    return { ok: true, ctx: Object.assign(extra, { tema: it.t, tipo: 'writing', enunciado: it.e, respuestaAlumno: frase, estructura: it.g || '',
      explicacion: it.x || '', comprobacion: Array.isArray(it.ck) ? it.ck : [] }) }
  }
  const op = it.o.find(o => o.toLowerCase() === elegida.toLowerCase())
  if (!op) return { ok: false, error: 'bad_context' }
  return { ok: true, ctx: Object.assign(extra, { tema: it.t, enunciado: it.e, opciones: it.o, respuestaAlumno: op, respuestaCorrecta: it.c,
    acerto: op.toLowerCase() === it.c.toLowerCase(), explicacion: it.x || '' }) }
}
const HABILIDAD = { v: 'vocabulario', l: 'listening', r: 'lectura', w: 'writing', error: 'gramatica' }
// Writing: lo que la página registra al revisar la frase (una huella corta: la frase entera no cabe en el registro).
// La misma función en el navegador (riso-academia.js) y aquí.
// 2b) «Explícame más» en el flujo de Riso: la petición de Leo AI viene del navegador. Con Riso activo, el navegador añade
//     riso: { item, respuesta } y el servidor comprueba (sin llamar a ninguna IA): que el ejercicio existe en el índice, que
//     todo lo que describe el ejercicio (enunciado, opciones, respuesta correcta, explicación, ejemplos, texto) coincide con
//     su huella, que el alumno registró esa respuesta, y calcula él mismo si acertó. Sin ese campo (alumnos sin Riso) nada
//     cambia. La huella la calcula igual tools/tutor/generar_indice_ejercicios.js (comparado en las pruebas).
const FUERA_DE_HUELLA = new Set(['mode', 'level', 'isCorrect', 'studentAnswer', 'request_id', 'history', 'pageOk', 'riso', 'provider'])
export function huellaEjercicio(b) {
  const o = {}
  for (const k of Object.keys(b || {}).sort()) {
    if (FUERA_DE_HUELLA.has(k)) continue
    let v = b[k]; if (k === 'options' && Array.isArray(v)) v = v.map(String).slice().sort()
    o[k] = v
  }
  const s = JSON.stringify(o); let h = 2166136261, h2 = 5381
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h ^= c; h = Math.imul(h, 16777619) >>> 0; h2 = (Math.imul(h2, 33) + c) >>> 0 }
  return h.toString(36) + h2.toString(36)
}
export async function verificarExplicacion(userId, body, deps) {
  const no = { ok: false, reason: 'bad_context' }
  const r = body && body.riso
  if (!r || typeof r !== 'object' || typeof r.item !== 'string' || !/^[a-z0-9-]{3,60}$/.test(r.item) || typeof r.respuesta !== 'string' || !r.respuesta || r.respuesta.length > 400) return no
  if (body.mode !== 'explain' && body.mode !== 'writing') return no
  let indice = null; try { indice = await deps.obtenerIndice() } catch (e) { indice = null }
  if (!indice) return { ok: false, reason: 'busy' }   // sin índice no se puede comprobar: no se llama a la IA
  const it = indice[r.item]
  if (!it || !it.h || it.h !== huellaEjercicio(body)) return no
  const esW = it.k === 'w'
  if (esW !== (body.mode === 'writing')) return no
  const rc = resolverContexto({ itemId: r.item, respuestaAlumno: r.respuesta }, indice)
  if (!rc.ok || !rc.ctx) return no
  // La respuesta que se explica es la que el alumno registró (en Writing, su frase).
  const esp = (t) => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase()   // app.js (leoAiText) junta los espacios
  const enviada = esp(body.studentAnswer)
  // («Encuentra el error»: app.js la envía como «Tocó la palabra "x"», buildLeoAiPayload.)
  const esperada = esp(esW ? r.respuesta : rc.ctx.tipo === 'error' ? 'Tocó la palabra "' + rc.ctx.respuestaAlumno + '"' : rc.ctx.respuestaAlumno)
  if (esperada !== enviada) return no
  const registrada = esW ? claveEscritura(r.respuesta) : r.respuesta
  let valido = false
  try { const { data, error } = await deps.rpc('riso_intento_valido', { p_user: userId, p_item: r.item, p_respuesta: registrada }); valido = !error && data === true } catch (e) { valido = false }
  if (!valido) return no
  if (!esW) body.isCorrect = rc.ctx.acerto === true   // si acertó lo decide el servidor, no el navegador
  // El comprobador de frases de ejercicios viaja como propiedad no enumerable: la respuesta sigue siendo { ok: true }.
  return Object.defineProperty({ ok: true }, 'esDeEjercicio', { value: (t) => esFraseDeEjercicio(t, indice), enumerable: false })
}

export function claveEscritura(frase) {
  const n = String(frase || '').toLowerCase().replace(/\s+/g, ' ').trim()
  let h = 2166136261
  for (let i = 0; i < n.length; i++) { h ^= n.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0 }
  return 'w:' + h.toString(36)
}

// 3) Filtro del servidor (por si alguien se salta el navegador). Devuelve una respuesta fija o null.
export function filtroServidor(pregunta, hayHistorial) {
  const n = R._int.norm(pregunta)
  const it = R._int.intencion(n, hayHistorial)
  const f = R._int.capaFiltro(pregunta, n, it)
  return f ? { texto: f.texto, tipo: f.tipo } : null
}

// «¿Por qué?» sobre un ejercicio: la explicación original sigue siendo la fuente de verdad; Riso la complementa.
export const PORQUE = /^\s*¿?\s*(y\s+)?por\s*qu[eé](?![a-záéíóúñ]).{0,40}$/i
export function INSTRUCCION_PORQUE(ctx, insistencia) {
  if (ctx.tipo === 'writing') return (insistencia ? 'El alumno vuelve a preguntar por qué: lo anterior no le sirvió. Explícalo de otra forma, más simple. ' : 'El alumno pregunta por qué. ') +
    'Señala qué tiene bien y qué le falta o cambiarías en SU frase para cumplir la consigna y la estructura pedida, en 2 o 3 frases y con un ejemplo nuevo. No repitas la pista que ya vio. No inventes reglas.'
  if (insistencia) return 'El alumno vuelve a preguntar por qué: la respuesta anterior no le sirvió. Explica la razón de otra forma, en 2 o 3 frases: ' +
    'con palabras más simples, comparando «' + ctx.respuestaCorrecta + '» con ' + (ctx.acerto ? 'otra opción posible' : '«' + ctx.respuestaAlumno + '»') +
    ' y con un ejemplo nuevo. Puedes usar la regla, pero sin copiar la redacción de la explicación de la corrección. No inventes reglas.'
  return 'El alumno pregunta por qué. Ya leyó la explicación de la corrección: NO la repitas ni la parafrasees. Aporta lo que le falta, en 2 o 3 frases: ' +
    'la pista concreta de ESTA frase que decide la respuesta' + (ctx.acerto ? ' y por qué funciona aquí' : ', por qué «' + ctx.respuestaAlumno + '» no funciona aquí y, solo si es cierto, en qué otra frase sí funcionaría') +
    '. Si das ejemplo, que sea nuevo. Si de verdad no hay nada nuevo que añadir, dilo en una frase breve: mejor corto y honesto que repetir.'
}
// Si aun después del segundo intento la respuesta repite la explicación ya vista: una respuesta breve y honesta con los
// datos del ejercicio (no se inventa nada y no se repite la explicación).
export function porqueBreve(ctx, insistencia) {
  if (ctx.tipo === 'writing') return { texto: 'No tengo algo nuevo que añadir sin repetir la pista de la corrección. Lo esencial: la consigna pide' + (ctx.estructura ? ' «' + ctx.estructura + '»' : ' la estructura indicada') +
    '. Si quieres, te doy otro ejemplo o revisamos tu frase paso a paso.', ejemplo_en: '', ejemplo_es: '' }
  if (insistencia) return { texto: 'No tengo una forma nueva de explicarlo sin repetir la corrección. Lo esencial: la respuesta correcta es «' + ctx.respuestaCorrecta + '»' +
    (ctx.acerto ? '' : ', no «' + ctx.respuestaAlumno + '»') + '. Si quieres, te doy otro ejemplo o vemos la clase del tema.', ejemplo_en: '', ejemplo_es: '' }
  return { texto: 'La explicación de la corrección ya lo cubre: la respuesta correcta es «' + ctx.respuestaCorrecta + '»' + (ctx.acerto ? '' : ', no «' + ctx.respuestaAlumno + '»') +
    '. Si quieres, te doy otro ejemplo o te lo explico más fácil.', ejemplo_en: '', ejemplo_es: '' }
}
// El ejercicio tal como lo vio el alumno: lo mismo que recibe la explicación de Leo AI (buildLeoAiPayload), pero leído del
// índice del servidor. Si acertó o falló lo calcula el servidor.
export function describirEjercicio(ctx) {
  const cab = `Ejercicio de ${ctx.habilidad || 'gramática'}${ctx.tema ? ' (' + ctx.tema + ')' : ''}${ctx.nivel ? ', nivel ' + ctx.nivel : ''}${ctx.tipoEjercicio ? ', tipo: ' + ctx.tipoEjercicio : ''}.`
  const l = [cab]
  if (ctx.texto) l.push((ctx.habilidad === 'listening' ? 'Transcripción del audio: «' : 'Texto que leyó el alumno: «') + ctx.texto.slice(0, 1500) + '»')
  if (ctx.tipo === 'error') l.push(`Consigna: encontrar la palabra incorrecta en «${ctx.enunciado}». El alumno tocó «${ctx.respuestaAlumno}» y ${ctx.acerto ? 'ACERTÓ' : 'FALLÓ'}. La palabra incorrecta es «${ctx.respuestaCorrecta}» y la frase correcta es «${ctx.fraseCorrecta}».`)
  else if (ctx.tipo === 'writing') {
    l.push(`Consigna: «${ctx.enunciado}».${ctx.estructura ? ' Estructura que se pedía: «' + ctx.estructura + '».' : ''} Frase que escribió el alumno: «${ctx.respuestaAlumno}».`)
    if (ctx.comprobacion && ctx.comprobacion.length) l.push('Lista que la plataforma le mostró para revisar: ' + ctx.comprobacion.join(' / '))
  } else {
    l.push(`Pregunta: «${ctx.enunciado}».${ctx.opciones && ctx.opciones.length ? ' Opciones: ' + ctx.opciones.map(o => '«' + o + '»').join(', ') + '.' : ''} El alumno respondió «${ctx.respuestaAlumno}» y ${ctx.acerto ? 'ACERTÓ' : 'FALLÓ'}. La respuesta correcta es «${ctx.respuestaCorrecta}».${!ctx.acerto && diferenciaExacta(ctx.respuestaAlumno, ctx.respuestaCorrecta) ? ' Su error concreto: ' + diferenciaExacta(ctx.respuestaAlumno, ctx.respuestaCorrecta) + '.' : ''}`)
  }
  return l.join('\n')
}
// Lo que Riso sabe del alumno (13 dic 2026, aprobado por Leo): SOLO nivel y hasta 3 temas que más le cuestan, del perfil
// de aprendizaje del servidor (public.learning_profile). Nada de nombre, correo ni historial. Si falta o falla, no se agrega.
const NIVEL_ES = { facil: 'principiante', principiante: 'principiante', intermedio: 'intermedio', avanzado: 'avanzado' }
export function resumenAlumno(lp) {
  if (!lp || typeof lp !== 'object') return ''
  const nivel = NIVEL_ES[String(lp.level || '').toLowerCase()] || ''
  const dif = (Array.isArray(lp.difficulties) ? lp.difficulties : [])
    .filter(d => d && typeof d.label === 'string' && Number(d.fails) >= 2)
    .slice(0, 3).map(d => d.label.replace(/[«»\n]/g, '').slice(0, 60))
  // 15 dic 2026: errores sin corregir de las lecciones de la Academia (learning_profile.academia_dificultades), sin repetir temas.
  const vistos = new Set(dif.map(x => x.toLowerCase()))
  const acad = (Array.isArray(lp.academia_dificultades) ? lp.academia_dificultades : [])
    .filter(d => d && typeof d.label === 'string' && Number(d.errores) >= 2)
    .map(d => d.label.replace(/[«»\n]/g, '').slice(0, 60)).filter(l => !vistos.has(l.toLowerCase())).slice(0, 2)
  if (!nivel && !dif.length && !acad.length) return ''
  return 'Sobre el alumno (solo para adaptar la explicación; no lo menciones si no conecta directamente con su pregunta y nunca digas que tienes datos suyos): ' +
    (nivel ? `nivel ${nivel}.` : '') + (dif.length ? ` Temas que le están costando: ${dif.join('; ')}.` : '') +
    (acad.length ? ` En las lecciones de la Academia falla sobre todo en: ${acad.join('; ')}.` : '') +
    (nivel === 'principiante' ? ' Usa frases muy cortas y vocabulario básico en los ejemplos.' : '')
}
export function construirMensajes(pregunta, historial, ctx, insistencia, alumno) {
  const partes = []
  if (ctx) partes.push(describirEjercicio(ctx))
  if (ctx && ctx.explicacion) partes.push(`Explicación que el alumno ya vio en la corrección (no la repitas): «${String(ctx.explicacion).slice(0, 500)}».`)
  if (ctx && ctx.ejemplos && ctx.ejemplos.length) partes.push('Ejemplos que el alumno ya vio (no los repitas ni los reutilices): ' + ctx.ejemplos.map(x => '«' + String(x).slice(0, 160) + '»').join(' · '))
  if (ctx && PORQUE.test(pregunta)) partes.push(INSTRUCCION_PORQUE(ctx, insistencia))
  if (historial.length) partes.push('Conversación reciente:\n' + historial.map(m => (m.rol === 'alumno' ? 'Alumno: ' : 'Riso: ') + m.texto).join('\n'))
  if (alumno) partes.push(alumno)
  partes.push('Pregunta del alumno: ' + pregunta)
  return [{ role: 'system', content: RISO_REGLAS }, { role: 'user', content: partes.join('\n\n') }]
}
export function estimarNeuronas(mensajes) {
  const inp = mensajes.reduce((s, m) => s + tokensAprox(m.content), 0) + 20
  return Math.round(neuronas(inp, CHAT.maxSalida) * 100) / 100
}

// 4) Respuesta del modelo: JSON válido, no vacía, recortada y sin datos personales.
// Frases que recomiendan un recurso que no podemos comprobar (audio, video, app, página): se quitan. La guía real la
// agrega la plataforma con su enlace verificado.
const RECURSO = /\b(escuch\w*|audio|video|v[ií]deo|app|aplicaci[oó]n|glosario|p[aá]gina|sitio web|enlace|link|youtube|podcast|diccionario)\b/i
const RECOMIENDA = /\b(te recomiendo|recomiendo|te sugiero|puedes (escuchar|ver|consultar|revisar|buscar|visitar|usar)|consulta|visita|revisa|busca|escucha|mira)\b/i
// Identidad: Profe Leo es el profesor; Riso, el asistente inteligente de la academia. Solo se corrige cuando RISO se
// atribuye ese papel («soy tu tutor», «como tu profesor», «tu profesor Riso»). Las palabras profesor, maestro o tutor en
// explicaciones, traducciones y ejemplos («Soy profesor» = I am a teacher) no se tocan, y lo que va entre comillas tampoco.
const ROL = '(?:nuevo |nueva )?(?:profesor|profesora|tutor|tutora|maestro|maestra|profe)(?: de ingl[eé]s| personal| particular| virtual)?'
const AUTOATRIBUCION = [
  [new RegExp('\\b(soy|seré|sere) (?:tu|el|la) ' + ROL + '\\b', 'gi'), (m, v) => v + ' el asistente inteligente de Inglés con Leo'],
  // Con «un/una» solo si el papel es claro (soy un profesor de inglés / soy un tutor.): «soy un maestro de los phrasal verbs» es una broma.
  [new RegExp('\\b(soy|seré|sere) (?:un|una) (?:profesor|profesora|tutor|tutora|maestro|maestra|profe)(?: de ingl[eé]s| personal| particular| virtual|(?=[.,;:!?]|$))', 'gi'), (m, v) => v + ' el asistente inteligente de Inglés con Leo'],
  [new RegExp('\\b(como|siendo) tu ' + ROL + '\\b', 'gi'), (m, v) => v + ' asistente de Inglés con Leo'],
  [new RegExp('\\btu ' + ROL + ' Riso(?: AI)?\\b', 'gi'), () => 'Riso AI'],
]
export function corregirIdentidad(texto) {
  // Se trabaja solo fuera de las comillas («...», "...", “...”, '...').
  return String(texto).split(/(«[^»]*»|"[^"]*"|“[^”]*”|'[^']*')/).map((tramo, i) => {
    if (i % 2) return tramo
    return AUTOATRIBUCION.reduce((t, [re, fn]) => t.replace(re, fn), tramo)
  }).join('')
}
// Trucos falsos por la forma de la palabra («como tourists termina en s, es plural»): la frase se quita. Solo cuando la
// terminación se usa como PISTA o causa; describir cómo se forma algo («con he/she/it el verbo termina en -s») sí es cierto.
const norm0 = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const TERMINA = /\b(termin|acab)\w* en (la )?(letra )?["'\u2018\u2019\u201c\u201d«]?-?s["'\u2018\u2019\u201c\u201d»]?(?![a-z])|\b(tiene|lleva) (una )?-?s al final\b|\bpor (la|esa) -?s( final)?\b/
const PISTA = /\b(senal|indica|pista|sabes que|significa que|por eso|asi que|es plural|esta en plural|te dice)\b|\b(como|porque|ya que|pues)\s+(\S+\s+){0,4}(termin|acab|tiene|lleva)/
export function esTrucoForma(frase) { const n = norm0(frase); return TERMINA.test(n) && PISTA.test(n) }
export function quitarTrucosForma(texto) {
  const frases = String(texto).match(/[^.!?]+[.!?]*/g) || [texto]
  return frases.filter(f => !esTrucoForma(f)).join('').replace(/\s+/g, ' ').trim()
}
// ¿Repite (o casi copia) la explicación que el alumno ya vio? Misma medida que usa Leo AI (repeatsExplanation en index.ts).
const palabrasContenido = (t) => new Set(norm0(t).replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(w => w.length >= 4))
export function repiteExplicacion(texto, base) {
  if (!texto || !base) return false
  // Explicación corta («“Three” es el número 3.»): copiarla entera también es repetir.
  const plano = (t) => norm0(t).replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim()
  const pb = plano(base); if (pb.length >= 12 && plano(texto).includes(pb)) return true
  const A = palabrasContenido(texto), B = palabrasContenido(base)
  if (A.size >= 6 && B.size) { let hit = 0; A.forEach(w => { if (B.has(w)) hit++ }); if (hit / A.size >= 0.7) return true }
  const ta = norm0(texto).replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean), tb = ' ' + norm0(base).replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean).join(' ') + ' '
  for (let i = 0; i + 7 <= ta.length; i++) if (tb.includes(' ' + ta.slice(i, i + 7).join(' ') + ' ')) return true
  return false
}
// El ejemplo que devuelve el modelo no puede ser uno que el alumno ya vio (los de Profe Leo o la frase del ejercicio):
// se quita y la explicación se entrega igual (mismo criterio que checkExplain de Leo AI).
const plano2 = (t) => norm0(t).replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim()
// Frases que ya son de algún ejercicio de la academia (enunciado, respuesta correcta y ejemplos): un ejemplo «nuevo» no
// puede ser una de ellas (la batería v36 mostró «Does he play soccer?», la respuesta de otro ejercicio, como ejemplo).
const FRASES = new WeakMap()
export function esFraseDeEjercicio(texto, indice) {
  if (!indice || typeof indice !== 'object' || !texto) return false
  let set = FRASES.get(indice)
  if (!set) {
    set = new Set()
    for (const k in indice) { const it = indice[k]; if (!it) continue; [it.e, it.c].concat(it.ej || []).forEach(x => { const f = plano2(x); if (f.split(' ').length >= 3) set.add(f) }) }
    FRASES.set(indice, set)
  }
  return set.has(plano2(texto))
}
export function quitarEjemploDeEjercicio(salida, indice) {
  return salida && salida.ejemplo_en && esFraseDeEjercicio(salida.ejemplo_en, indice) ? Object.assign({}, salida, { ejemplo_en: '', ejemplo_es: '' }) : salida
}
// El error concreto: las palabras que cambian entre lo que eligió y la respuesta correcta (respuestas cortas).
export function diferenciaExacta(alumno, correcta) {
  const w = (t) => String(t || '').replace(/[.,!?¿¡;:"“”]/g, ' ').split(/\s+/).filter(Boolean)
  const a = w(alumno), c = w(correcta)
  if (!a.length || !c.length || a.length > 14 || c.length > 14) return ''
  const la = a.map(x => x.toLowerCase()), lc = c.map(x => x.toLowerCase())
  const puso = a.filter((x, i) => !lc.includes(la[i])), va = c.filter((x, i) => !la.includes(lc[i]))
  if (!puso.length && !va.length) return a.join(' ') !== c.join(' ') ? 'el orden de las palabras' : ''
  if (puso.length > 3 || va.length > 3) return ''
  return (puso.length ? 'puso «' + puso.join(' ') + '»' : 'le falta algo') + (va.length ? ' donde va «' + va.join(' ') + '»' : ' que sobra')
}
export function quitarEjemploVisto(salida, ctx) {
  if (!salida || !ctx || !salida.ejemplo_en) return salida
  const ej = plano2(salida.ejemplo_en)
  const vistos = (ctx.ejemplos || []).map(x => plano2(String(x).split(' | ')[0])).concat([plano2(ctx.enunciado), plano2(ctx.fraseCorrecta)]).filter(x => x.length >= 8)
  return vistos.some(v => v === ej || v.includes(ej) || ej.includes(v)) ? Object.assign({}, salida, { ejemplo_en: '', ejemplo_es: '' }) : salida
}
export function quitarRecursos(texto) {
  const frases = texto.match(/[^.!?]+[.!?]*/g) || [texto]
  const quedan = frases.filter(f => !(RECURSO.test(f) && RECOMIENDA.test(f)))
  return (quedan.length ? quedan : frases).join('').replace(/\s+/g, ' ').trim()
}
export function validarSalida(raw) {
  let j = raw
  if (typeof raw === 'string') { try { j = JSON.parse(raw) } catch (_) { return null } }
  if (!j || typeof j.texto !== 'string') return null
  // Las etiquetas internas del contexto (ACERTÓ / FALLÓ) nunca llegan al alumno.
  const texto = corregirIdentidad(quitarTrucosForma(quitarRecursos(R._int.limpiarPII(j.texto.replace(/\s+/g, ' ').trim().replace(/^(FALL[OÓ]|ACERT[OÓ])\s*[.:!,-]\s*/i, '').replace(/^Fallaste( en esta ocasi[oó]n)?\s*[.:!,-]\s*/i, 'Casi. '))))).slice(0, CHAT.maxRespuesta)
  if (texto.length < 8) return null
  const ej = (s) => typeof s === 'string' ? R._int.limpiarPII(s.trim()).slice(0, 200) : ''
  // Mini ejercicio: si Riso le pide al alumno completar o traducir, el ejemplo no puede traer la solución.
  if (esPracticaPropuesta(texto)) return { texto, ejemplo_en: '', ejemplo_es: '' }
  return { texto, ejemplo_en: ej(j.ejemplo_en), ejemplo_es: ej(j.ejemplo_es) }
}
// «¿Cómo dirías…?», «completa…», una frase con hueco «___», «¿te animas a…?», «inténtalo», «tradúcela»: el alumno tiene
// que responder. Determinista y sin IA.
export function esPracticaPropuesta(texto) {
  const t = String(texto || '')
  return /_{2,}/.test(t) || /¿\s*(c[oó]mo dir[ií]as|te animas|puedes (completar|traducir|decir)|qu[eé] palabra (pondr[ií]as|va)|cu[aá]l (pondr[ií]as|usar[ií]as))/i.test(t) ||
    /\b(completa|traduce|int[eé]ntalo|escr[ií]beme c[oó]mo)\b[^.?!]{0,80}(frase|oraci[oó]n|hueco|espacio|ingl[eé]s)/i.test(t)
}

// Índice de ejercicios: el mismo archivo público del sitio (riso-ejercicios.json), cacheado en memoria 1 hora.
let _indice = null, _indiceT = 0
export async function cargarIndice(url, fetchImpl) {
  if (_indice && Date.now() - _indiceT < 3600000) return _indice
  try {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 5000)
    const r = await fetchImpl(url, { signal: ctrl.signal }); clearTimeout(t)
    if (!r.ok) return _indice
    const j = await r.json()
    if (j && typeof j === 'object' && Object.keys(j).length > 100) { _indice = j; _indiceT = Date.now() }
  } catch (_) { /* sin índice: el modo ejercicio responde bad_context */ }
  return _indice
}

// Llamada a Cloudflare Workers AI (mismo proveedor y modelo que Leo AI).
export async function llamarCloudflare(mensajes, { fetchImpl, env, temperatura, timeoutMs }) {
  const account = env('CLOUDFLARE_ACCOUNT_ID'), token = env('CLOUDFLARE_API_TOKEN')
  if (!account || !token) return { ok: false, reason: 'not_configured' }
  const model = env('CLOUDFLARE_AI_MODEL') || '@cf/google/gemma-4-26b-a4b-it'
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), Math.min(CHAT.timeoutMs, typeof timeoutMs === 'number' && timeoutMs > 0 ? timeoutMs : CHAT.timeoutMs))
  try {
    const res = await fetchImpl(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/ai/run/${model}`, {
      method: 'POST', signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ messages: mensajes, max_completion_tokens: CHAT.maxSalida, temperature: typeof temperatura === 'number' ? temperatura : 0.2,
        chat_template_kwargs: { enable_thinking: false }, response_format: { type: 'json_schema', json_schema: { name: 'riso_chat', schema: SCHEMA } } })
    })
    const data = await res.json().catch(() => null)
    if (!res.ok || !data || data.success === false) {
      const msg = JSON.stringify(data && data.errors || '')
      return { ok: false, reason: (res.status === 429 || /allocation|quota|limit|4006/i.test(msg)) ? 'quota' : 'provider_error' }
    }
    const r = data.result || {}, c = Array.isArray(r.choices) ? r.choices[0] : null
    const raw = c && c.message ? c.message.content : (r.response !== undefined ? r.response : null)
    const u = r.usage || data.usage || {}
    return { ok: true, raw, usage: { input: u.prompt_tokens || 0, output: u.completion_tokens || 0 } }
  } catch (e) {
    return { ok: false, reason: e && e.name === 'AbortError' ? 'timeout' : 'network' }
  } finally { clearTimeout(t) }
}

const MOTIVOS = { disabled: 'disabled', not_allowed: 'not_allowed', unverified: 'unverified', user_limit: 'daily_limit', global_limit: 'busy',
  pilot_total: 'busy', riso_budget: 'busy', shared_ceiling: 'busy', too_long: 'too_long', bad_request: 'bad_input' }

// Estado de Riso para esta cuenta (sin IA, sin gastar nada).
export const INDICE_URL = 'https://inglesconleo.com/supabase/functions/leo-ai/riso-ejercicios.json'
export async function estadoChat(userId, deps) {
  const { data, error } = await deps.rpc('riso_chat_status', { p_user: userId })
  if (error || !data || typeof data !== 'object') return { ok: true, riso: { enabled: false } }
  // La página consulta el estado al abrirse: se aprovecha para tener listo el índice de ejercicios (la primera pregunta
  // sobre un ejercicio ya no espera a descargarlo). Solo en el servidor real (Deno) y sin esperar el resultado.
  if (data.enabled === true) {
    const precargar = deps.precargarIndice || (typeof Deno !== 'undefined' ? () => cargarIndice((Deno.env.get('RISO_EJERCICIOS_URL') || INDICE_URL), fetch) : null)
    if (precargar) Promise.resolve().then(precargar).catch(() => {})
  }
  return { ok: true, riso: data }
}

// ---------- Caché compartida de respuestas genéricas (APAGADA por defecto: leo_ai_config.riso_cache) ----------
// Solo preguntas sueltas de inglés (sin ejercicio, sin conversación previa, sin datos personales) de traducción,
// significado, pronunciación o explicación. Se guarda la pregunta NORMALIZADA (sin datos personales) y la respuesta ya
// validada, para reutilizarla con otro alumno que pregunte lo mismo. No es la biblioteca oficial: Leo revisa, aprueba o
// retira (riso_cache_revisar / riso_cache_aprobar / riso_cache_retirar); un «No me ayudó» la retira sola.
// DESACTIVADA en este lanzamiento: con CACHE_ACTIVA = false no se hace NINGUNA llamada a la base por la caché (ni buscar
// ni guardar). Para encenderla hacen falta, a la vez: aplicar 20261128d_riso_cache.sql, cambiar esta constante y desplegar.
export const CACHE_ACTIVA = false
const CACHE_INTENCIONES = { traduccion: 1, significado: 1, pronunciacion: 1, explicacion: 1 }
export function preguntaCacheable(pregunta, historial, contexto) {
  if (contexto || (historial && historial.length)) return null
  if (R._int.tienePII(pregunta)) return null
  const n = R._int.norm(pregunta), it = R._int.intencion(n, false)
  if (!CACHE_INTENCIONES[it.tipo] || n.length < 4 || n.length > 160) return null
  return { norm: n, intencion: it.tipo }
}
export async function claveCache(intencion, norm) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(intencion + '|' + norm))
  return Array.from(new Uint8Array(buf)).slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('')
}

/* Orquestación. deps: { rpc(nombre, args) → { data, error }, llamarModelo(mensajes) → resultado de llamarCloudflare,
   obtenerIndice() → índice de ejercicios (o null), ahora() → ms, log(objeto sin textos) }. Devuelve el cuerpo JSON para el navegador. */
export async function procesarChat(userId, body, deps) {
  const t0 = deps.ahora()
  const log = deps.log || (() => {})
  // 0) Autorización en el servidor ANTES de todo: interruptor, piloto, cuenta. Una cuenta fuera del piloto no recibe
  //    ni siquiera las respuestas fijas.
  const { data: st, error: errSt } = await deps.rpc('riso_chat_status', { p_user: userId })
  if (errSt || !st || st.enabled !== true) { log({ ev: 'riso_chat', fallo: 'no_autorizado' }); return { ok: false, reason: 'not_allowed', final: true } }
  const e = validarEntrada(body)
  if (e.error) return { ok: false, reason: e.error }
  const fijo = filtroServidor(e.pregunta, e.historial.length > 0)
  if (fijo) { log({ ev: 'riso_chat', capa: 1, tipo: fijo.tipo }); return { ok: true, answer: { texto: fijo.texto, ejemplo_en: '', ejemplo_es: '' }, fixed: true } }
  const indice = e.contexto ? await deps.obtenerIndice() : null
  if (e.contexto && !indice) return { ok: false, reason: 'bad_context' }
  const rc = resolverContexto(e.contexto, indice)
  if (!rc.ok) return { ok: false, reason: rc.error }
  if (e.contexto) {
    // Solo ejercicios que ESTA cuenta respondió (con esa misma respuesta) en las últimas 2 horas.
    const registrada = rc.ctx && rc.ctx.tipo === 'writing' ? claveEscritura(e.contexto.respuestaAlumno) : e.contexto.respuestaAlumno
    const { data: valido, error: errV } = await deps.rpc('riso_intento_valido', { p_user: userId, p_item: e.contexto.itemId, p_respuesta: registrada })
    if (errV || valido !== true) { log({ ev: 'riso_chat', fallo: 'contexto_sin_intento' }); return { ok: false, reason: 'bad_context' } }
  }
  const cacheable = (deps.cacheActiva === true || CACHE_ACTIVA) ? preguntaCacheable(e.pregunta, e.historial, e.contexto) : null
  const clave = cacheable ? await claveCache(cacheable.intencion, cacheable.norm) : null
  if (clave) {
    try {
      const { data: hit, error: errC } = await deps.rpc('riso_cache_buscar', { p_clave: clave })
      if (!errC && hit && typeof hit.texto === 'string' && hit.texto.length >= 8) {
        const metricaC = { c: 'cache', i: cacheable.intencion, t: 'cache:' + clave }
        try { await deps.rpc('riso_metrica_ia', { p_intencion: metricaC.i, p_tema: metricaC.t, p_ms: deps.ahora() - t0, p_in: 0, p_out: 0, p_neur: 0, p_ok: true, p_cache: true }) } catch (err) { /* medir nunca rompe */ }
        log({ ev: 'riso_chat', capa: 'cache', ms: deps.ahora() - t0 })
        return { ok: true, answer: { texto: hit.texto, ejemplo_en: hit.ejemplo_en || '', ejemplo_es: hit.ejemplo_es || '', metrica: metricaC }, cache: true }
      }
    } catch (err) { /* sin caché (migración no aplicada o apagada): sigue igual */ }
  }
  // Perfil del alumno (nivel y temas difíciles): nunca en respuestas que podrían ir a la caché compartida; máx. 700 ms.
  let alumno = ''
  if (!cacheable && typeof deps.perfilAlumno === 'function') {
    try {
      const lp = await Promise.race([deps.perfilAlumno(), new Promise(r => setTimeout(() => r(null), 700))])
      alumno = resumenAlumno(lp && lp.data !== undefined ? lp.data : lp)
    } catch (err) { alumno = '' }
  }
  const mensajes = construirMensajes(R._int.limpiarPII(e.pregunta), e.historial, rc.ctx, e.insistencia, alumno)
  const est = estimarNeuronas(mensajes)

  const { data: res, error } = await deps.rpc('riso_chat_reserve', { p_user: userId, p_request: e.requestId, p_est_neurons: est })
  if (error || !res) { log({ ev: 'riso_chat', fallo: 'reserve_error' }); return { ok: false, reason: 'busy' } }
  if (res.status === 'duplicate') return { ok: true, answer: res.answer, duplicate: true }
  if (res.status === 'in_progress') return { ok: false, reason: 'in_progress' }
  if (res.status !== 'ok') { log({ ev: 'riso_chat', limite: res.status }); return { ok: false, reason: MOTIVOS[res.status] || 'busy', final: true } }

  let r = await deps.llamarModelo(mensajes)
  let usage = r && r.usage ? { input: r.usage.input || 0, output: r.usage.output || 0 } : { input: 0, output: 0 }
  // Si la respuesta repite la explicación que el alumno ya vio, se pide UNA vez otro enfoque (como hace Leo AI). Máximo 2
  // llamadas por pregunta; se cobran los tokens de las dos.
  let reintentos = 0
  // Salida inválida del modelo (JSON roto, vacía o descartada por el control): una segunda llamada, como hace Leo AI.
  const quedan = () => CHAT.timeoutMs + 1000 - (deps.ahora() - t0)
  if (r && r.ok && !validarSalida(r.raw) && deps.ahora() - t0 < CHAT.segundoIntentoAntesDe) {
    reintentos = 1
    const r2 = await deps.llamarModelo(mensajes, { temperatura: 0.6, timeoutMs: quedan() })
    if (r2 && r2.usage) usage = { input: usage.input + (r2.usage.input || 0), output: usage.output + (r2.usage.output || 0) }
    if (r2 && r2.ok) r = Object.assign({}, r2, { usage })
  }
  if (rc.ctx && rc.ctx.explicacion && r && r.ok && !reintentos) {
    const s1 = validarSalida(r.raw)
    if (s1 && repiteExplicacion(s1.texto, rc.ctx.explicacion) && deps.ahora() - t0 < CHAT.segundoIntentoAntesDe) {
      reintentos = 1
      const m2 = mensajes.slice(0, 1).concat([{ role: 'user', content: mensajes[1].content + '\n\nTu respuesta anterior repetía la explicación que el alumno ya vio. Cambia de enfoque: otra idea, otro ejemplo.' }])
      const r2 = await deps.llamarModelo(m2, { temperatura: 0.6, timeoutMs: quedan() })
      if (r2 && r2.usage) usage = { input: usage.input + (r2.usage.input || 0), output: usage.output + (r2.usage.output || 0) }
      if (r2 && r2.ok && validarSalida(r2.raw)) r = Object.assign({}, r2, { usage })
      const s2 = r2 && r2.ok ? validarSalida(r2.raw) : null
      if (!s2 || repiteExplicacion(s2.texto, rc.ctx.explicacion)) r = { ok: true, raw: JSON.stringify(porqueBreve(rc.ctx, e.insistencia)), usage, breve: true }
    }
  }
  // Si se cortó por tiempo o por red, Cloudflare pudo haber procesado igual: se registra la estimación completa
  // (conservador) para que una solicitud que el proveedor siga procesando nunca deje gastar de más.
  const cortada = r && !r.ok && (r.reason === 'timeout' || r.reason === 'network')
  const n = cortada ? est : neuronas(usage.input, usage.output)
  const salida = r && r.ok ? quitarEjemploDeEjercicio(quitarEjemploVisto(validarSalida(r.raw), rc.ctx), indice) : null
  await deps.rpc('riso_chat_finish', { p_user: userId, p_request: e.requestId, p_ok: !!salida, p_input: usage.input, p_output: usage.output, p_neurons: n, p_answer: salida })
  log({ ev: 'riso_chat', capa: 5, ok: !!salida, motivo: salida ? null : (r && r.reason) || 'bad_output', in: usage.input, out: usage.output, neuronas: Math.round(n * 100) / 100, est, ms: deps.ahora() - t0, ctx: !!rc.ctx, hist: e.historial.length, alumno: !!alumno, reintentos })
  // Métrica agregada (fase 1): capa IA, intención, tema corto, tiempo, tokens y neuronas reales. Sin texto ni alumno.
  // Si la migración de métricas aún no está aplicada, el error se ignora y la respuesta sigue igual.
  const metrica = { c: 'ia', i: rc.ctx ? 'ejercicio' : R._int.intencion(R._int.norm(e.pregunta), e.historial.length > 0).tipo, t: temaMetrica(rc.ctx) }
  try {
    await deps.rpc('riso_metrica_ia', { p_intencion: metrica.i, p_tema: metrica.t, p_ms: deps.ahora() - t0, p_in: usage.input, p_out: usage.output, p_neur: Math.round(n * 100) / 100, p_ok: !!salida, p_cache: false })
  } catch (err) { /* medir nunca rompe una respuesta */ }
  if (!salida) return { ok: false, reason: (r && r.reason === 'quota') ? 'busy' : 'retry' }
  if (clave) {
    try { await deps.rpc('riso_cache_guardar', { p_clave: clave, p_intencion: cacheable.intencion, p_pregunta: R._int.limpiarPII(cacheable.norm).slice(0, 200), p_texto: salida.texto, p_ejemplo_en: salida.ejemplo_en, p_ejemplo_es: salida.ejemplo_es }) } catch (err) { /* sin caché: no pasa nada */ }
  }
  // breve: la respuesta corta de respaldo (no es una explicación nueva); la página la usa para no decir «te lo expliqué arriba».
  return { ok: true, answer: Object.assign({}, salida, { metrica }, r && r.breve ? { breve: true } : {}), metrica }
}

// Tema de la métrica: el tema del ejercicio convertido a identificador corto, o 'libre'. Nunca texto del alumno.
export function temaMetrica(ctx) {
  if (!ctx || !ctx.tema) return 'libre'
  const slug = String(ctx.tema).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48)
  return slug ? 'ejercicio:' + slug : 'ejercicio'
}
