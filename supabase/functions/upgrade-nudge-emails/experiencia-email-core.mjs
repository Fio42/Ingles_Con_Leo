// =====================================================================================================
// Experiencia en los correos existentes (fase 3). Módulo puro: sin red ni base, se prueba con Node.
// - No crea correos ni cambia su frecuencia: solo agrega UN bloque corto dentro de correos que ya salen.
// - Usa el resumen real del servidor (xp_resumenes) leído en el momento de enviar. Sin dato, no agrega nada.
// - Siempre lleva a una actividad concreta para seguir avanzando.
// - Sin presión, culpa ni urgencia; nunca menciona la membresía ni precios.
// - Rota 3 redacciones (contador xp_frase en lifecycle_emails) para no repetir la misma frase.
// =====================================================================================================

export const XP_KEYS = new Set(['welcome', 'limit_reached', 'limit_reset', 'reactivation_3d', 'reactivation_day14', 'member_activation'])

function fmt(n) { try { return Number(n).toLocaleString('es') } catch (_) { return String(n) } }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) }

// XP seguro de un día completo de práctica: practicar 10 + volver 10 + ejercicios + meta 15.
function diaCompleto(miembro) { return 20 + (miembro ? 20 : 6) + 15 }

/**
 * @param {string} key  clave del correo (welcome, limit_reached, ...)
 * @param {object} r    resumen de xp_resumenes (total, nivel, faltan, hoy, ...)
 * @param {object} o    { site, miembro, frase (0..), xpUltimoCorreo (número o null), estiloP }
 * @returns {{ html: string, total: number } | null}
 */
export function bloqueExperiencia(key, r, o) {
  if (!XP_KEYS.has(key) || !r || typeof r.total !== 'number' || typeof r.nivel !== 'number') return null
  const site = o.site, P = o.estiloP || '', miembro = !!o.miembro, f = Math.abs(o.frase || 0) % 3
  const sig = r.nivel + 1, faltan = Math.max(0, r.faltan || 0), hoy = r.hoy || {}
  const avance = (typeof o.xpUltimoCorreo === 'number' && r.total > o.xpUltimoCorreo) ? r.total - o.xpUltimoCorreo : 0
  const practica = miembro ? `${site}/plan-estudio.html?empezar=1&utm_source=correo&utm_medium=email&utm_campaign=xp_${key}`
                           : `${site}/practica.html?utm_source=correo&utm_medium=email&utm_campaign=xp_${key}`
  const academia = `${site}/academia.html?utm_source=correo&utm_medium=email&utm_campaign=xp_${key}`
  let texto = '', enlace = practica, accion = 'Continuar donde lo dejé'

  if (key === 'welcome') {
    if (r.total <= 0) return null                               // sin experiencia previa (invitado) no hay nada que contar
    texto = `Ya tienes <strong>${fmt(r.total)} XP</strong> y estás en el nivel de práctica ${r.nivel}. ` +
      (faltan <= diaCompleto(false) ? `Con tus primeros ejercicios de hoy llegas al nivel ${sig}.` : `Te faltan ${fmt(faltan)} XP para el nivel ${sig}.`)
    accion = 'Seguir practicando'
  } else if (key === 'limit_reached') {
    if (!hoy.xp) return null
    const subio = r.nivel > 1 && (r.total - hoy.xp) < r.umbral_nivel
    texto = [
      `Hoy ganaste <strong>${fmt(hoy.xp)} XP</strong>${subio ? ` y llegaste al nivel ${r.nivel}` : ''}. `,
      `Sumaste <strong>${fmt(hoy.xp)} XP</strong> hoy${subio ? ` y subiste al nivel ${r.nivel}` : ''}. `,
      `Tu práctica de hoy te dio <strong>${fmt(hoy.xp)} XP</strong>${subio ? ` y el nivel ${r.nivel}` : ''}. `][f] +
      (faltan <= diaCompleto(false) ? `Mañana, con tus 6 ejercicios, llegas al nivel ${sig}.` : `Mañana, solo por volver, sumas 10 XP más.`) +
      ` Si quieres seguir hoy, una lección de tus cursos gratis no gasta tus ejercicios.`
    enlace = academia; accion = 'Hacer una lección ahora'
  } else if (key === 'limit_reset') {
    texto = (faltan <= diaCompleto(false) - (r.ultimo_dia ? 0 : 10)
      ? [`Con ellos llegas hoy al nivel de práctica ${sig}.`, `Hoy te alcanzan para subir al nivel ${sig}.`, `Son justo lo que necesitas para el nivel ${sig}.`][f]
      : `Te faltan ${fmt(faltan)} XP para el nivel ${sig}, y hoy puedes sumar hasta ${diaCompleto(false)}.`) +
      ` Llevas <strong>${fmt(r.total)} XP</strong>.`
    accion = 'Empezar mis 6 ejercicios'
  } else if (key === 'reactivation_3d' || key === 'reactivation_day14') {
    if (r.total <= 0) return null
    texto = [`Tu progreso sigue aquí: nivel de práctica ${r.nivel} y <strong>${fmt(r.total)} XP</strong>.`,
             `Nada de lo que avanzaste se perdió: estás en el nivel ${r.nivel}, con <strong>${fmt(r.total)} XP</strong>.`,
             `Todo tu esfuerzo sigue sumando: nivel ${r.nivel} y <strong>${fmt(r.total)} XP</strong>.`][f] +
      ` Volver hoy ya suma 20 XP` + (faltan <= diaCompleto(miembro) ? ` y te alcanza para el nivel ${sig}.` : `; te faltan ${fmt(faltan)} XP para el nivel ${sig}.`) +
      (avance ? ` Desde mi último correo sumaste ${fmt(avance)} XP.` : '')
  } else if (key === 'member_activation') {
    if (r.total <= 0) return null
    texto = `Ya traes el nivel de práctica ${r.nivel} (${fmt(r.total)} XP) de tu cuenta gratis: no se pierde nada. Cada lección nueva de la academia suma 10 XP más sus ejercicios.`
    enlace = academia; accion = 'Empezar mi primera lección'
  }
  if (!texto) return null
  const html = `<p class="icl-text" style="${P}">${texto} <a href="${esc(enlace)}" style="color:#2F4FE8;font-weight:600;">${esc(accion)} →</a></p>`
  return { html, total: r.total }
}

// Inserta el bloque al principio del cuerpo, sin tocar asunto, botón principal ni el resto del texto.
export function aplicarExperiencia(content, bloque) {
  if (!bloque || !content) return content
  return Object.assign({}, content, { bodyHtml: bloque.html + String(content.bodyHtml || '') })
}
