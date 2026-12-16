// ============================================================
// Inglés con Leo — Seguimiento educativo en los correos (3 dic 2026)
// Lógica PURA (sin red): recibe el perfil de aprendizaje del servidor (public.learning_profile, la misma
// fuente que usarán la pantalla Hoy, Mi ruta y Riso) y decide qué bloque personalizado agregar a un correo
// que YA existe. No crea correos nuevos ni cambia frecuencias.
// Reglas (en orden; se usa la primera que se cumple):
//   1. Dificultad real (el servidor ya exige 2+ fallos, 40%+ y que no la haya corregido) CON práctica que su
//      cuenta puede abrir: "Notamos que X te costó un poquito..." + botón a ESA práctica.
//   2. Curso empezado y sin terminar que su cuenta puede abrir: "Te falta poco para terminar..." + botón al curso.
//   3. Fortaleza (5+ respuestas, 85%+): reconocimiento.
//   4. Tema reciente: "La última vez practicaste X".
//   Sin datos suficientes: no se agrega nada (el correo general de siempre, honesto).
// Si el alumno ya practicó hoy, los recordatorios de volver se cancelan (shouldSkipReminder).
// ============================================================
export const SITE = 'https://inglesconleo.com'
// Correos de cuenta gratis que pueden llevar el bloque personalizado.
export const PERSONAL_KEYS = new Set(['day1', 'day3', 'reactivation_3d', 'limit_reached', 'reactivation_day14', 'final_onboarding', 'long_term'])
// Correos cuyo propósito es que vuelva a practicar: si ya practicó hoy, no se mandan.
export const RETURN_REMINDER_KEYS = new Set(['day1', 'reactivation_3d', 'reactivation_day14', 'limit_reached'])
const COURSE_LESSONS = 5

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

export function shouldSkipReminder(key, profile) {
  return !!(profile && profile.practiced_today === true && RETURN_REMINDER_KEYS.has(key))
}

// Gramática (las prácticas gratis por tema que existen hoy). practica.html elige solo el nivel con ejercicios de ese tema;
// a un miembro lo lleva a su Plan enfocado en el mismo tema. Si no tiene sesión iniciada, la práctica funciona igual y
// al entrar o registrarse vuelve a ESTE mismo tema (?volver=).
export function practiceUrl(tema) {
  return /^[a-z0-9-]{1,60}$/.test(tema || '') ? `${SITE}/practica.html?skill=grammar&tema=${tema}` : null
}
export function courseUrl(course) {
  return /^[a-z0-9-]{1,40}$/.test(course || '') ? `${SITE}/academia.html?curso=${course}&empezar=1` : null
}

// «Tus ejercicios de hoy ya están» (limit_reset) con EL MISMO repaso que el alumno vio en «Para mañana» y que Inicio le
// ofrece como «Te lo preparé ayer» (public.repaso_preparado, agenda del medidor; el servidor ya filtró temas con práctica
// gratis en su nivel). 8 dic 2026: preparado y APAGADO en index.ts (LIMIT_RESET_PREPARADO) hasta evaluar el experimento 3
// (segundo día, 18 dic). No crea correos ni cambia cuándo salen: solo el texto y el botón del correo que ya existe.
// Sin repaso preparado para hoy, devuelve null y el correo sale como siempre.
export function preparadoBlock(profile, P) {
  const r = profile && profile.repaso_preparado
  if (!r || typeof r !== 'object' || r.cuando !== 'hoy' || !r.label || !/^[a-z0-9-]{1,60}$/.test(r.tema || '')) return null
  if (profile.member !== true && r.free_practice === false) return null
  const p = (txt) => `<p class="icl-text" style="${P}">${txt}</p>`
  const cuando = r.de_ayer === true ? 'Ayer' : 'La última vez'
  const why = r.estado === 'repasar' ? cuando + ' te costó un poco: con unos minutos hoy se queda contigo.'
    : r.estado === 'por_confirmar' ? cuando + ' tuviste un error: con unas preguntas sabremos si fue un despiste.'
    : r.estado === 'empezando' ? 'Con unas preguntas más sabremos cómo vas en este tema.'
    : 'Un repaso a tiempo hace que no se te olvide.'
  return {
    kind: 'preparado:' + r.tema,
    html: p(`Te dejé listo un repaso corto de <strong>${esc(r.label)}</strong>. ${why}`),
    ctaText: 'Empezar mi repaso',
    ctaUrl: practiceUrl(r.tema),
  }
}

// Devuelve { kind, html, ctaText?, ctaUrl? } o null. member=false: solo lo que una cuenta gratis puede abrir.
// opts.academia (15 dic 2026, APAGADO por defecto): usa también los errores sin corregir de las lecciones de la Academia
// (learning_profile.academia_dificultades). Se enciende con el secreto EMAILS_ACADEMIA=1 solo después de las lecturas de
// correos del 18-19 dic, para no mezclar esos experimentos.
export function learningBlock(profile, P, opts) {
  if (!profile || typeof profile !== 'object') return null
  const member = profile.member === true
  const p = (txt) => `<p class="icl-text" style="${P}">${txt}</p>`
  // 1. Dificultad con práctica disponible
  for (const d of profile.difficulties || []) {
    if (!d || !d.tema || !d.label) continue
    if (!member && !d.free_practice) continue
    const url = practiceUrl(d.tema)
    if (!url) continue
    return {
      kind: 'dificultad:' + d.tema,
      html: p(`Notamos que <strong>${esc(d.label)}</strong> te costó un poquito en tus últimas prácticas. Te preparamos ejercicios para reforzar este tema. ¿Te animas?`),
      ctaText: 'Reforzar este tema',
      ctaUrl: url,
    }
  }
  // 1b. Errores sin corregir de las lecciones de la Academia (solo miembros, 3 o más del mismo curso)
  if (opts && opts.academia && member) {
    for (const a of profile.academia_dificultades || []) {
      if (!a || !a.tema || !a.label || (Number(a.errores) || 0) < 3) continue
      const url = practiceUrl(a.tema)
      if (!url) continue
      return {
        kind: 'academia:' + a.tema,
        html: p(`En tus lecciones de la Academia, <strong>${esc(a.label)}</strong> te está costando un poquito. Te preparamos un repaso corto de ese tema. ¿Te animas?`),
        ctaText: 'Repasar este tema',
        ctaUrl: url,
      }
    }
  }
  // 2. Curso empezado sin terminar
  for (const c of profile.courses || []) {
    if (!c || !c.course || !c.title) continue
    const done = Number(c.lessons_done) || 0
    if (done < 1 || done >= COURSE_LESSONS) continue
    if (!member && !c.free) continue
    const url = courseUrl(c.course)
    if (!url) continue
    const faltan = COURSE_LESSONS - done
    return {
      kind: 'curso:' + c.course,
      html: p(`Vas muy bien en <strong>${esc(c.title)}</strong>: llevas ${done} de ${COURSE_LESSONS} lecciones. ${faltan === 1 ? 'Te falta solo una' : 'Te faltan ' + faltan} para terminarlo y ganar tu insignia.`),
      ctaText: 'Continuar mi curso',
      ctaUrl: url,
    }
  }
  // 3. Fortaleza: reconocimiento (sin cambiar el botón del correo)
  const s = (profile.strengths || []).find((x) => x && x.label && Number(x.pct) >= 85)
  if (s) {
    return { kind: 'fortaleza:' + s.tema, html: p(`¡Felicidades! En <strong>${esc(s.label)}</strong> llevas ${Number(s.pct)}% de aciertos. Ese avance es tuyo.`) }
  }
  // 4. Tema reciente
  const r = (profile.recent || []).find((x) => x && x.label)
  if (r) {
    return { kind: 'reciente:' + r.tema, html: p(`La última vez practicaste <strong>${esc(r.label)}</strong>. Hoy seguimos un paso más.`) }
  }
  return null
}

// Agrega el bloque al principio del cuerpo del correo y, si trae botón propio, lo usa. Nunca toca asunto ni baja.
export function applyLearning(content, block) {
  if (!block) return content
  const out = Object.assign({}, content, { bodyHtml: block.html + (content.bodyHtml || '') })
  if (block.ctaUrl && block.ctaText) { out.ctaUrl = block.ctaUrl; out.ctaText = block.ctaText; out.ctaStyle = 'button' }
  return out
}
