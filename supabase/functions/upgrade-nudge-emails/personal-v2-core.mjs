// ============================================================
// Inglés con Leo - Correos personalizados v2 (3 dic 2026)
// Lógica PURA (sin red, sin base de datos, sin Date.now): la usa la Edge Function upgrade-nudge-emails y la
// prueba tools/tests/correos-personal-v2.test.js. APAGADO salvo que el secreto EMAILS_PERSONAL_V2 valga 'on'.
// Apagado, todos los correos salen exactamente como antes.
//
// Grupos (ver la propuesta "Correos personalizados", aprobada por Leo el 3 dic 2026):
//   A  Se registró y nunca practicó     -> texto nuevo en abandoned_signup (24-72 h)
//   B  Practicó un solo día             -> texto nuevo en reactivation_3d (3 días sin practicar, 1 cada 10 días)
//   C  Curso empezado / D Tema difícil  -> bloques de learning-email-core.mjs (ya activos)
//   E  Va progresando (3+ días en 7)    -> correo nuevo progress_week, máx. 1 cada 21 días, sin otro correo en 7 días
//   F  Miembro sin practicar            -> member_react_1 a los 7 días (antes 14) con su lección pendiente
// Reglas: solo datos reales; si un dato no existe, la frase no aparece. Un solo botón que lleva directo a la
// actividad. Grupo de control: 1 de cada 10 (hash fijo por persona y correo) no recibe el correo.
// ============================================================

export const SITE = 'https://inglesconleo.com'
export const V2 = Object.freeze({
  CONTROL_PCT: 10,
  PROGRESS_MIN_DAYS: 3, // días distintos con práctica en los últimos 7
  PROGRESS_GAP_DAYS: 21, // entre dos correos E
  PROGRESS_QUIET_DAYS: 7, // sin ningún otro correo de marketing en estos días
  PROGRESS_RECENT_HOURS: 48, // practicó hace poco (va en racha)
  MEMBER_FIRST_INACTIVE_DAYS: 7,
})
const COURSE_LESSONS = 5
const SIGNOFF = 'Un abrazo,'

export function isOn(v) {
  return String(v || '').trim().toLowerCase() === 'on'
}

// FNV-1a de 32 bits: estable entre ejecuciones y entre Deno y Node.
function fnv(s) {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h >>> 0
}
// Grupo de control: la misma persona cae siempre en el mismo grupo para el mismo correo.
export function isControl(userId, campaign) {
  if (!userId) return false
  return fnv(String(userId) + ':' + String(campaign)) % 100 < V2.CONTROL_PCT
}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}
const SAFE_ID = /^[a-z0-9-]{1,60}$/

// ---------------- Enlaces (comprobados el 3 dic 2026; al pedir inicio de sesión vuelven al mismo destino) ----------------
export const LINKS = Object.freeze({
  firstMember: `${SITE}/plan-estudio.html?empezar=1&duracion=rapida`,
  firstFree: `${SITE}/practica.html?empezar=1`,
  todayMember: `${SITE}/plan-estudio.html?empezar=1`,
  todayFree: `${SITE}/practica.html?empezar=1`,
  academy: `${SITE}/miembros.html`,
})
export function courseResumeUrl(course) {
  return SAFE_ID.test(course || '') ? `${SITE}/academia.html?curso=${course}&empezar=1` : null
}

// Curso empezado y sin terminar que la cuenta puede abrir (el más reciente). null si no hay.
export function pendingCourse(profile) {
  const member = !!(profile && profile.member === true)
  for (const c of (profile && profile.courses) || []) {
    if (!c || !c.course || !c.title) continue
    const done = Number(c.lessons_done) || 0
    if (done < 1 || done >= COURSE_LESSONS) continue
    if (!member && !c.free) continue
    const url = courseResumeUrl(c.course)
    if (!url) continue
    return { course: c.course, title: String(c.title), done, next: done + 1, url }
  }
  return null
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
// Día de la semana en hora de Bogotá/Cancún (UTC-5), igual que el perfil de aprendizaje.
export function weekdayEs(iso) {
  const t = Date.parse(iso || '')
  if (!Number.isFinite(t)) return null
  return DIAS[new Date(t - 5 * 3600000).getUTCDay()]
}

// Días distintos (hora UTC-5) con práctica, a partir de una lista de fechas ISO.
export function distinctDays(isoList) {
  const s = new Set()
  for (const iso of isoList || []) {
    const t = Date.parse(iso || '')
    if (Number.isFinite(t)) s.add(new Date(t - 5 * 3600000).toISOString().slice(0, 10))
  }
  return s.size
}

function base(P, extra) {
  return Object.assign(
    {
      greeting: '¡Hola!',
      footerNote: 'Si tienes alguna duda, responde este correo. Leeré personalmente tu mensaje.',
      signoff: SIGNOFF,
      slogan: true,
      ctaStyle: 'button',
    },
    extra
  )
}
const p = (P, txt) => `<p class="icl-text" style="${P}">${txt}</p>`

// ---------------- A. Se registró y nunca practicó ----------------
export function contentA(member, P) {
  return base(P, {
    subject: 'Tu primera práctica dura 3 minutos',
    preheader: 'Una práctica corta para empezar, sin exámenes y sin presión.',
    title: 'Empezar es más fácil de lo que parece',
    titleWithName: '{name}, empezar es más fácil de lo que parece',
    bodyHtml:
      p(P, 'Ya tienes tu cuenta en Inglés con Leo. Te preparé una práctica corta para empezar, de unos 3 minutos.') +
      p(P, 'Sin exámenes y sin presión: si te equivocas, te explico por qué. Y si te queda muy fácil o muy difícil, cambias el nivel con un toque.'),
    ctaText: 'Empezar mi primera práctica',
    ctaUrl: member ? LINKS.firstMember : LINKS.firstFree,
  })
}

// ---------------- B. Practicó un solo día ----------------
// Solo aplica si el perfil muestra exactamente 1 día con práctica en 30 días. Si no, null (sale el correo de siempre).
export function contentB(profile, P) {
  if (!profile || Number(profile.active_days_30) !== 1) return null
  const day = weekdayEs(profile.last_practice_at)
  const r = (profile.recent || []).find((x) => x && x.label)
  const course = pendingCourse(profile)
  const what = r ? `<strong>${esc(r.label)}</strong>` : 'tu primera sesión'
  const first = day ? `El ${day} practicaste ${what}.` : `Ya hiciste ${what}.`
  const body =
    p(P, `${first} Lo más difícil ya lo hiciste: empezar.`) +
    (course
      ? p(P, `En <strong>${esc(course.title)}</strong> vas en la lección ${course.next} de ${COURSE_LESSONS}. Retomas justo donde te quedaste.`)
      : p(P, 'Hoy te toca un repaso corto para que lo que aprendiste no se olvide.'))
  return base(P, {
    subject: 'Ya diste el primer paso',
    preheader: 'Lo más difícil ya lo hiciste. Hoy, un repaso corto.',
    title: 'Ya diste el primer paso',
    titleWithName: '{name}, ya diste el primer paso',
    bodyHtml: body,
    ctaText: 'Continuar donde me quedé',
    ctaUrl: course ? course.url : LINKS.todayFree,
    kind: course ? 'B:curso:' + course.course : 'B:practica',
  })
}

// ---------------- E. Va progresando ----------------
// days7: días distintos con práctica en los últimos 7. null si no cumple.
export function contentE(profile, days7, P) {
  if (!(Number(days7) >= V2.PROGRESS_MIN_DAYS)) return null
  const member = !!(profile && profile.member === true)
  const s = ((profile && profile.strengths) || []).find((x) => x && x.label && Number(x.pct) >= 85)
  const course = pendingCourse(profile)
  let txt = `Esta semana practicaste ${Number(days7)} días`
  txt += s ? ` y en <strong>${esc(s.label)}</strong> llevas ${Number(s.pct)} % de aciertos.` : '.'
  // Medidor (4 dic 2026): reconoce una mejora real (tema que le costaba y ahora va bien), sin exagerar.
  const mej = ((profile && profile.mejoras) || []).find((m) => m && m.label)
  if (mej) txt += ` Y en <strong>${esc(mej.label)}</strong>, que antes te costaba, ${mej.estado === 'dominado' ? 'ya lo aciertas con preguntas distintas y en varios días' : 'tus últimas respuestas van bien'}.`
  txt += ' Ese avance es tuyo. ¿Seguimos con lo siguiente?'
  return base(P, {
    subject: 'Se nota tu avance',
    titleWithName: 'Se nota tu avance, {name}',
    preheader: `Esta semana practicaste ${Number(days7)} días.`,
    title: 'Se nota tu avance',
    bodyHtml:
      p(P, txt) +
      (course ? p(P, `Tu siguiente paso: la lección ${course.next} de <strong>${esc(course.title)}</strong>.`) : ''),
    ctaText: 'Seguir aprendiendo',
    ctaUrl: course ? course.url : member ? LINKS.todayMember : LINKS.todayFree,
    kind: course ? 'E:curso:' + course.course : 'E:sesion',
  })
}

// ---------------- F. Miembro que dejó de practicar (paso 1 de la reactivación) ----------------
// never_started: pagó y aún no practica (no se le dice que su avance está guardado).
export function contentF(profile, never, P, risoOn) {
  if (never) {
    const c = contentA(true, P)
    return Object.assign(c, {
      subject: 'Tu academia te espera',
      bodyHtml:
        p(P, 'Tu membresía está activa y solo falta la parte más fácil: tu primera práctica, de unos 3 minutos.') +
        p(P, 'Sin exámenes y sin presión: si te equivocas, te explico por qué.'),
      kind: 'F:primera',
    })
  }
  const course = pendingCourse(profile)
  let txt = 'Tu membresía sigue activa y todo tu avance está guardado'
  txt += course ? `: vas en la lección ${course.next} de <strong>${esc(course.title)}</strong>.` : '.'
  txt += ' Una sesión corta hoy ya cuenta.'
  return base(P, {
    subject: 'Tu academia te espera',
    preheader: 'Tu avance está guardado. Una sesión corta hoy ya cuenta.',
    title: 'Tu academia te espera',
    titleWithName: '{name}, tu academia te espera',
    bodyHtml: p(P, txt) + (risoOn ? p(P, 'Si te surge una duda, Riso AI está listo para ayudarte.') : ''),
    ctaText: course ? 'Continuar mi lección' : 'Volver a mi academia',
    ctaUrl: course ? course.url : LINKS.academy,
    kind: course ? 'F:curso:' + course.course : 'F:academia',
  })
}

// ---------------- G. Recordatorio del día siguiente («ayer practicaste, hoy sigue») ----------------
// Cuentas gratis y miembros. Interruptor propio: EMAILS_DAY_AFTER='on'. Reglas:
//   - practicó AYER (día de Bogotá/Cancún, UTC-5) y todavía no hoy;
//   - sale entre las 18:00 y las 20:59 (UTC-5), para darle el día para entrar por su cuenta;
//   - máximo 2 en 7 días y nunca dos días seguidos; además el freno general de 1 correo cada 24 h.
export const G = Object.freeze({ HOUR_START: 18, HOUR_END: 21, MIN_GAP_DAYS: 2, WINDOW_DAYS: 7 })
const DAYMS = 86400000
export function localDay(ms) {
  return new Date(ms - 5 * 3600000).toISOString().slice(0, 10)
}
export function inDayAfterHour(nowMs) {
  const h = new Date(nowMs - 5 * 3600000).getUTCHours()
  return h >= G.HOUR_START && h < G.HOUR_END
}
// lastPracticeIso: última práctica real. lifecycle: lifecycle_emails (usa day_after y day_after_prev).
export function dayAfterDue(lastPracticeIso, lifecycle, nowMs) {
  const t = Date.parse(lastPracticeIso || '')
  if (!Number.isFinite(t)) return false
  if (localDay(t) !== localDay(nowMs - DAYMS)) return false // practicó ayer (y por lo tanto aún no hoy)
  if (!inDayAfterHour(nowMs)) return false
  const lc = lifecycle || {}
  const last = Date.parse(lc.day_after || '')
  if (Number.isFinite(last) && nowMs - last < G.MIN_GAP_DAYS * DAYMS - 3 * 3600000) return false // nunca dos días seguidos
  const prev = Date.parse(lc.day_after_prev || '')
  if (Number.isFinite(prev) && nowMs - prev < G.WINDOW_DAYS * DAYMS) return false // máx. 2 en 7 días
  return true
}
export function contentG(profile, P) {
  const lp = profile || {}
  const member = lp.member === true
  const r = (lp.recent || []).find((x) => x && x.label)
  const d = (lp.difficulties || []).find((x) => x && x.label && (member || x.free_practice))
  const course = pendingCourse(lp)
  const first = r ? `Ayer practicaste <strong>${esc(r.label)}</strong>. ¡Bien hecho!` : 'Ayer diste un paso más con tu inglés. ¡Bien hecho!'
  let second, ctaText, ctaUrl, kind
  if (d) {
    second = `Hoy te preparé un repaso corto, con un poco de <strong>${esc(d.label)}</strong>, para que lo que te costó se quede contigo.`
    ctaText = 'Hacer mi repaso de hoy'
    ctaUrl = member ? `${SITE}/plan-estudio.html?foco=${encodeURIComponent(d.tema)}&empezar=1&duracion=rapida` : `${SITE}/practica.html?tema=${encodeURIComponent(d.tema)}`
    kind = 'G:refuerzo:' + d.tema
  } else if (course) {
    second = `Hoy te toca la lección ${course.next} de <strong>${esc(course.title)}</strong>. Son unos minutos y retomas justo donde te quedaste.`
    ctaText = 'Continuar mi lección'
    ctaUrl = course.url
    kind = 'G:curso:' + course.course
  } else {
    second = 'Hoy te espera una sesión corta, de unos 5 minutos, para seguir con el ritmo.'
    ctaText = 'Hacer mi práctica de hoy'
    ctaUrl = member ? `${SITE}/plan-estudio.html?empezar=1&duracion=rapida` : LINKS.todayFree
    kind = 'G:sesion'
  }
  if (d && !SAFE_ID.test(d.tema || '')) return null
  return base(P, {
    subject: 'Tu práctica de hoy te espera',
    preheader: 'Unos minutos hoy y lo de ayer se queda contigo.',
    title: 'Hoy sigue con unos minutos',
    titleWithName: '{name}, hoy sigue con unos minutos',
    bodyHtml: p(P, first) + p(P, second),
    ctaText,
    ctaUrl,
    kind,
  })
}

// ---------------- C. Pago a medias (checkout abandonado), aprobado por Leo el 4 dic 2026 ----------------
// oferta = la oferta REAL leída al momento de enviar: { cursos, mensual, anual, moneda, titulos: {course_id: título} }.
// Si falta algo de la oferta, devuelve null y sale el correo general (que no menciona cifras que puedan quedar viejas).
// Regla de Leo: nunca se menciona ni se sugiere la cancelación. Sin descuentos ni cuentas regresivas.
const NIVEL = { principiante: 'principiante', facil: 'fácil', medio: 'intermedio', avanzado: 'avanzado' }
export const PAGAR_URL = `${SITE}/miembros.html?pagar=1`
export const CLASE_GRATIS_URL = `${SITE}/academia.html#/curso/to-be/leccion/1`
function ofertaOk(o) {
  return !!(o && Number(o.cursos) > 0 && Number(o.mensual) > 0 && Number(o.anual) > 0 && /^[A-Z]{3}$/.test(String(o.moneda || '')))
}
function precio(n) { const x = Number(n); return Number.isInteger(x) ? String(x) : x.toFixed(2) }
export function contentC1(profile, oferta, P) {
  if (!ofertaOk(oferta)) return null
  const lp = profile || {}
  const answers = Number(lp.answers_30) || 0
  const titulos = oferta.titulos || {}
  // «Le costó» solo con evidencia: learning_profile ya exige 2+ fallos y 40 % o más en ese tema.
  const dif = (lp.difficulties || []).find((d) => d && d.label)
  const fuerte = (lp.strengths || []).find((s) => s && s.label)
  const reciente = (lp.recent || []).find((r) => r && r.label)
  const curso = dif && dif.course && titulos[dif.course] ? titulos[dif.course] : null
  let parrafo
  let kind
  if (answers < 1) {
    parrafo = `Antes de decidir, te recomiendo probar la primera clase gratis del curso de TO BE: dura unos minutos y te muestra cómo es aprender con la Academia. <a href="${CLASE_GRATIS_URL}" style="color:#3554F0; font-weight:bold;">Probar la clase gratis</a>`
    kind = 'C1:sin_practica'
  } else if (dif) {
    const bien = fuerte ? `te fue bien con <strong>${esc(fuerte.label)}</strong>, y ` : ''
    parrafo = `En tu práctica ${bien}vi que <strong>${esc(dif.label)}</strong> te costó un poco más. ` +
      (curso ? `Con la membresía tendrías el curso <strong>${esc(curso)}</strong>, que lo explica paso a paso, y un plan que te hace repasar justo eso.`
             : 'Con la membresía tendrías un plan que te hace repasar justo eso, con tus propios errores.')
    kind = curso ? 'C1:tema_curso' : 'C1:tema'
  } else {
    const nivel = NIVEL[lp.level] ? ` de nivel ${NIVEL[lp.level]}` : ''
    const que = fuerte ? ` con <strong>${esc(fuerte.label)}</strong>` : reciente ? ` con <strong>${esc(reciente.label)}</strong>` : ''
    parrafo = `En tu práctica${nivel} te fue muy bien${que}. Con la membresía podrías avanzar a tu ritmo por la ruta de cursos, paso a paso.`
    kind = 'C1:bien'
  }
  return base(P, {
    subject: 'Tu membresía quedó a un paso',
    preheader: 'Te cuento qué tendrías, pensando en lo que ya hiciste.',
    title: 'Tu membresía quedó a un paso',
    titleWithName: '{name}, tu membresía quedó a un paso',
    bodyHtml:
      p(P, 'Vi que empezaste a activar tu membresía y no se completó. Te cuento qué tendrías, pensando en lo que ya hiciste:') +
      p(P, parrafo) +
      p(P, `Además tendrías los ${Number(oferta.cursos)} cursos de la Academia, práctica sin límite diario y el repaso de tus propios errores. Cuesta $${precio(oferta.mensual)} ${esc(oferta.moneda)} al mes o $${precio(oferta.anual)} ${esc(oferta.moneda)} al año.`),
    ctaText: 'Completar mi membresía',
    ctaUrl: PAGAR_URL,
    footerNote: 'Si tienes alguna duda, responde este correo y te ayudo. Y si prefieres seguir con tu cuenta gratis, también está bien: ahí sigue tu progreso.',
    kind,
  })
}
export function contentC2(P) {
  return base(P, {
    subject: '¿Hubo algo que te detuvo?',
    preheader: 'A veces es una duda, a veces el pago. Puedo ayudarte.',
    title: '¿Hubo algo que te detuvo?',
    bodyHtml:
      p(P, 'Tu membresía sigue pendiente y quería preguntarte si hubo algo que te detuvo. A veces es una duda, a veces el pago, a veces simplemente no era el momento, y las tres cosas están bien.') +
      p(P, 'Si fue el pago: puedes usar otra tarjeta o PayPal, donde puedes pagar con tu saldo de PayPal o una tarjeta. Si estás en México, también tienes Mercado Pago. Todo está en la misma página.') +
      p(P, 'Si fue una duda, respóndeme este correo con una línea y te contesto yo. Mientras tanto, tu cuenta gratis sigue activa para que practiques cada día.'),
    ctaText: 'Completar mi membresía',
    ctaUrl: PAGAR_URL,
    footerNote: 'Si tienes alguna duda, responde este correo. Leeré personalmente tu mensaje.',
    kind: 'C2',
  })
}
