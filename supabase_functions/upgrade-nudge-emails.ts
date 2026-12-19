// ============================================================
// Inglés con Leo — Edge Function: upgrade-nudge-emails
//
// OJO: el nombre del archivo/función en Supabase se dejó igual a
// propósito (para que NO haga falta crear una función nueva ni un
// Cron nuevo: se reutiliza exactamente el mismo deploy y el mismo
// Cron de cada 30 minutos que ya tenías). Pero su alcance creció:
// antes solo mandaba 3 correos de "hazte miembro" a los 30min/2d/7d.
// Ahora es el sistema completo de correos automáticos del ciclo de
// vida de una cuenta gratis (is_member = false): bienvenida,
// recordatorios de práctica, descubrir funciones, y solo AL FINAL
// la membresía. Ver el chat para la explicación completa del
// porqué del cambio (el nuevo modelo es "cuenta gratis primero",
// no "cuenta gratis = quiere pagar").
//
// ------------------------------------------------------------
// QUÉ CORREOS EXISTEN Y CUÁNDO SE DISPARAN (todo con is_member =
// false; en cuanto alguien paga, deja de calificar para CUALQUIERA
// de estos automáticamente, porque cada uno vuelve a revisar
// is_member justo antes de mandar):
//
//  Por calendario (según profiles.created_at). Cada uno es
//  "elegible DESDE" ese momento: si un correo de mayor prioridad le
//  gana el turno el día que le tocaba, no se pierde, se queda
//  pendiente y sale en cuanto pueda. PERO cada uno (menos
//  membership_intro) también tiene un plazo máximo ("caduca"): si
//  para entonces sigue sin mandarse, se marca 'skipped' en
//  lifecycle_emails (registrado como decisión, no como error) y ya
//  no se vuelve a ofrecer, para no mandarlo semanas después fuera de
//  contexto (ver la sección "Caducidad/catch-up" más abajo):
//   - welcome            En cuanto se crea la cuenta. "Tu cuenta
//                        está lista" + llevar a practicar. NO vende
//                        membresía, y NO cuenta para el freno de
//                        24h (ver más abajo), así que nunca le tapa
//                        el paso a abandoned_signup. No caduca (se
//                        manda apenas la cuenta existe, así que
//                        nunca llega tarde).
//   - day1               Elegible desde 20 horas después de crear
//                        la cuenta. Invita a volver a practicar.
//                        Caduca (se marca 'skipped') a los 4 días.
//   - day3               Elegible desde 3 días después. Muestra una
//                        función que tal vez no ha usado (English
//                        Rush). Caduca a los 7 días.
//   - membership_intro   Elegible desde 7 días después. Primera vez
//                        que se presenta la membresía de $2 USD/mes.
//                        NO caduca: hablar de la membresía sigue
//                        siendo útil sin importar cuánto pase.
//   - reactivation_day14 Elegible desde 14 días después. "¿Sigues
//                        practicando inglés?" (no es principalmente
//                        venta). Caduca a los 45 días.
//   - final_onboarding   Elegible desde 30 días después. Última
//                        función a descubrir + mención suave de
//                        membresía. Caduca a los 75 días.
//   - long_term          Después del día 30 (actualización
//                        2026-09-24, pedido de Leo): un correo cada
//                        LONG_TERM_INTERVAL_DAYS (21 días), rotando
//                        por la lista LONG_TERM_EMAILS (un tip útil +
//                        invitación a practicar; solo algunos
//                        mencionan la membresía, y siempre suave).
//                        Empieza 21 días después de final_onboarding
//                        (o desde el día 51 si final_onboarding
//                        caducó sin mandarse). Cada correo de la lista
//                        se manda una sola vez por persona (se lleva
//                        la cuenta en lifecycle_emails.long_term_count);
//                        cuando se acaba la lista, se detiene. Para
//                        seguir más tiempo basta con agregar correos
//                        nuevos al final de LONG_TERM_EMAILS: la gente
//                        que ya terminó la lista los recibe solos.
//                        Se detiene también si la persona lleva más de
//                        LONG_TERM_SUNSET_DAYS (180) días sin entrar
//                        a la página, para no insistirle a quien ya no
//                        abre nada (eso daña la reputación del
//                        remitente y manda todo a spam).
//
//  Por comportamiento (no dependen del día, dependen de lo que hace
//  cada quien):
//   - abandoned_signup   30-180 min después de crear la cuenta,
//                        SOLO si todavía no hizo ni un ejercicio
//                        (profiles.free_first_exercise_at sigue
//                        NULL). Un recordatorio suave, una sola vez.
//                        Como welcome no consume el freno de 24h,
//                        este SÍ puede mandarse el mismo día que
//                        welcome, unas horas después.
//   - reactivation_3d    Ya había practicado antes, pero lleva 3+
//                        días sin entrar (profiles.last_seen_at).
//                        Con cooldown: no se repite antes de que
//                        haya vuelto a entrar Y vuelto a estar
//                        inactivo otra vez.
//   - limit_reached      3-36 horas después de llegar a su límite
//                        diario de ejercicios (lo detecta el propio
//                        navegador y lo guarda en
//                        profiles.free_daily_limit_reached_at). Con
//                        cooldown de varios días: no le llega cada
//                        vez que toca el límite, solo de vez en
//                        cuando.
//   - checkout_abandoned Empezó un checkout (Stripe/PayPal/Mercado
//                        Pago) pero no completó el pago
//                        (profiles.checkout_started_at, que YA
//                        existía y lo pone el propio webhook del
//                        checkout, nunca el simple hecho de visitar
//                        una página: es una señal real, no
//                        inventada). Con cooldown largo.
//                        (2026-10-08) checkout_started_at ahora es el
//                        ULTIMO intento real (cada clic en un botón de
//                        pago, con antirrebote de 10 min), no el primero.
//                        Solo cuenta el intento más reciente.
//   - checkout_followup  Segundo y último correo de ese mismo intento:
//                        24 a 48 h DESPUÉS del primero, solo si sigue sin
//                        ser miembro. Pregunta qué pasó; sin presión.
//   - active_free_pitch  DESACTIVADO por ahora (ver
//                        ACTIVE_FREE_PITCH_ENABLED más abajo: la
//                        lógica queda lista en el código pero no se
//                        manda nada de este tipo todavía). La idea,
//                        cuando se active: cuenta gratis con 10+
//                        días de antigüedad que sigue entrando
//                        seguido y ya practicó alguna vez, pero
//                        sigue sin ser miembro.
//
// ------------------------------------------------------------
// PRIORIDAD Y ANTI-SPAM (muy importante, ver pedido de Leo):
//  - Nadie recibe más de UNO de estos correos por corrida (cada
//    usuario, como mucho, un correo por pasada del Cron).
//  - Nadie recibe más de un correo de este sistema en un lapso de
//    MARKETING_EMAIL_MIN_GAP_HOURS (24h por default), sin importar
//    cuántas condiciones distintas le apliquen ese día. EXCEPCIÓN:
//    "welcome" no cuenta para este freno (ni lo consume al
//    mandarse, ni se bloquea por él), porque es un correo
//    inicial/operacional, no de marketing. Esto tampoco afecta a
//    los correos transaccionales (bienvenida de pago, recuperar
//    contraseña, avisos de comentarios): esos son funciones de
//    Supabase totalmente aparte y no se tocaron.
//  - Si a alguien le aplican varias condiciones a la vez, se manda
//    solo la de mayor prioridad (ver PRIORITY_ORDER más abajo):
//      0) welcome (siempre que aplique, va primero y aparte del
//         freno de 24h)
//      1) limite gratuito alcanzado
//      2) reactivación por abandono (recién creó cuenta sin
//         practicar, o llevaba practicando y dejó de entrar)
//      3) secuencia de onboarding por calendario (day1, day3,
//         membership_intro, reactivation_day14, final_onboarding),
//         sin techo: si algo de mayor prioridad le gana el turno,
//         se queda pendiente para la siguiente pasada, nunca
//         desaparece.
//      4) promoción de membresía "porque sí" (checkout abandonado;
//         "usuario gratis muy activo" existe en el código pero está
//         apagado, ver ACTIVE_FREE_PITCH_ENABLED)
//  - Cada correo se manda UNA sola vez (o con su propio cooldown si
//    es de los que se pueden repetir), y se registra en
//    profiles.lifecycle_emails (una columna jsonb: una sola
//    columna nueva sirve para todos los tipos de correo, en vez de
//    tener que agregar una columna por cada correo nuevo que se te
//    ocurra más adelante).
//  - Ventana horaria (pedido de Leo, 2026-09-25, ajustado el mismo
//    día): 8am-9pm hora de Cancún es la ventana preferida, pero no es
//    un candado duro: un correo que quede listo a las 10-11pm sale
//    normal. Lo único que SÍ se bloquea de verdad es la madrugada
//    (1am-7:59am hora de Cancún), salvo welcome y abandoned_signup
//    que se mandan a cualquier hora (ver isGoodSendHour/
//    HOUR_GATE_EXEMPT_KEYS más abajo). No cambia NADA de a quién le
//    toca ni cuándo "empieza a contar" cada plazo (eso sigue en UTC
//    tal cual, sin tocar): solo decide si YA es buen momento para
//    mandarlo. Si cae en madrugada, se reintenta en la siguiente
//    pasada del Cron (sigue corriendo cada 30 min todo el día, sin
//    cambios), nunca se pierde.
//
// ------------------------------------------------------------
// PENDIENTE (a propósito NO implementado todavía, falta info o lo
// pediste para después):
//  - (Hecho 2026-09-24: correos después del día 30, ver long_term.)
//    Si hay una novedad puntual que avisar a todos (una sección
//    nueva, por ejemplo), eso sigue siendo un correo aparte.
//  - "Continuar donde lo dejaste" con el ejercicio exacto: hoy no
//    existe ningún registro en Supabase de qué ejercicio exacto
//    veía una cuenta gratis (el progreso de cuentas gratis vive
//    nada más como contador del día, no como sesión guardada; eso
//    solo existe para Miembros, en progress_sessions). Por eso los
//    correos de cuenta gratis invitan a "seguir practicando" en
//    general, no a un ejercicio puntual. Si más adelante quieres
//    eso, hay que guardar el progreso de cuentas gratis en Supabase
//    también (cambio más grande, no lo hice porque no se pidió).
//
// ------------------------------------------------------------
// MIEMBROS DE PAGO INACTIVOS (is_member=true) — Reemplazo 2026-10-13:
// El flujo viejo de 3 y 10 días ya NO existe. Lo reemplaza una secuencia de
// máximo 3 correos por ciclo de inactividad, cuyas reglas viven en
// member-reactivation-core.mjs (con su prueba tools/tests/member-
// reactivation.test.js):
//   - member_react_1  14 días sin practicar        "¿Practicamos inglés cinco minutos?"
//   - member_react_2  21 días después del 1        "Hay más formas de practicar tu inglés"
//   - member_react_3  21 días después del 2        "Tu próximo paso puede ser muy sencillo"
//     (días 14, 35 y 56 de inactividad; después, silencio total.)
//   - "Inactividad" = práctica real (profiles.last_practice_at y la última
//     fila de progress_sessions), nunca visitas. Quien pagó y nunca practicó
//     también cuenta, con textos distintos (no se le dice "te extrañamos").
//   - Si vuelve a practicar el ciclo se cierra solo (closeReturnedCycles) y
//     si vuelve a quedar inactivo empieza uno nuevo.
//   - REGLA ESTRICTA DE RENOVACIÓN: se consulta EN VIVO a Stripe, PayPal o
//     Mercado Pago (verifyMemberBilling) justo antes de enviar. Solo se manda
//     con suscripción activa, último cobro pagado, sin pago pendiente ni
//     cancelación programada y con renovación a MÁS de 5 días. Pasada la
//     fecha, no se manda hasta que el proveedor confirme el cobro nuevo. Sin
//     fecha fiable o sin poder consultar al proveedor: no se manda.
//   - Freno solo para miembros: 14 días desde el último correo automático no
//     transaccional de cualquier flujo (lastNonTransactionalEmailMs). Las
//     cuentas gratis siguen con su freno de 24 h, sin cambios.
//   - Ventana 8:00 a 20:59 hora de Cancún. Máximo MAX_REACTIVATION_PER_RUN
//     envíos por pasada.
//   - Bitácora: tabla member_reactivation_log (envíos, omisiones con motivo,
//     ciclos cancelados, clics). Resultados: vista member_reactivation_results.
//   - Interruptor: secreto MEMBER_REACTIVATION_V2 = 'on'. Apagado no manda.
//   - Simulación sin enviar: cuerpo {"reactivation_dry_run": true}.
//     Fechas de renovación reales: {"billing_sync": true, "apply": false|true}.
//   - member_activation (24 a 48 h después de pagar, una vez) se conserva tal
//     cual, con su freno de 24 h.
//
// ------------------------------------------------------------
// Reutiliza exactamente el mismo Resend y el mismo remitente
// (hola@inglesconleo.com) que ya usan los demás correos del sitio.
//
// Variables de entorno (Supabase -> Edge Functions -> Secrets), las
// mismas que ya tenías puestas para esta función:
//   SUPABASE_URL               (ya viene puesta sola)
//   SUPABASE_SERVICE_ROLE_KEY  la "service_role" key.
//   RESEND_API_KEY             la misma que ya usan los demás
//                              correos del sitio.
// ============================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import * as RC from './member-reactivation-core.mjs'
// Seguimiento educativo (3 dic 2026): bloque personalizado con el perfil de aprendizaje del servidor. Lógica pura y probada
// en learning-email-core.mjs (tools/tests/correo-seguimiento-educativo.test.js).
import * as LC from './learning-email-core.mjs'
// Correos personalizados v2 (grupos A, B, E y F, con grupo de control). APAGADO salvo EMAILS_PERSONAL_V2='on'.
import * as PV from './personal-v2-core.mjs'
const PERSONAL_V2 = PV.isOn(Deno.env.get('EMAILS_PERSONAL_V2'))
// Experiencia y Nivel de práctica en los correos existentes (fase 3). APAGADO hasta que Leo autorice publicarlo:
// se enciende con el secreto EMAILS_XP=1. No crea correos ni cambia la frecuencia; nunca toca correos de pago
// ni los que están en un experimento (grupos v2, controles y la versión general de medición).
import * as XP from './experiencia-email-core.mjs'
const XP_CORREOS = ['1', 'on'].includes(String(Deno.env.get('EMAILS_XP') || '').trim().toLowerCase())   // 1 u on = encendido; 0 o vacío = apagado
const LIMIT_RESET_PREPARADO = false   // 8 dic 2026: encender después del 18 dic (experimento 3). Ver learning-email-core.mjs
// Grupo G: recordatorio del día siguiente («ayer practicaste, hoy sigue»), gratis y miembros. APAGADO salvo EMAILS_DAY_AFTER='on'.
const DAY_AFTER = PV.isOn(Deno.env.get('EMAILS_DAY_AFTER'))

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')!
// Correos de marketing (no criticos): si existe el secreto MARKETING_MAIL_URL (la funcion mail-relay),
// salen por ese relevo (hoy Brevo) y NO gastan el cupo diario de Resend (100 al dia en el plan gratis),
// que queda reservado para contrasena, pagos y bienvenida de miembros. Sin el secreto, todo sigue igual.
// Revertir: borrar el secreto MARKETING_MAIL_URL en Supabase.
const MARKETING_MAIL_URL = (Deno.env.get('MARKETING_MAIL_URL') ?? '').startsWith('https://') ? Deno.env.get('MARKETING_MAIL_URL')! : 'https://api.resend.com/emails'

const FROM_EMAIL = 'Inglés con Leo <hola@inglesconleo.com>'
const REPLY_TO_EMAIL = 'inglesconleoreal@gmail.com'
const SITE = 'https://inglesconleo.com'

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

// Compara contra la llave de Vault con public.internal_secret_ok (solo
// service_role puede llamarla). Si la consulta falla, se rechaza.
async function internalSecretOk(secret: string | null): Promise<boolean> {
  if (!secret) return false
  // Reintenta si la consulta falla (p. ej. "JWT issued at future" al
  // arrancar con el reloj un poco adelantado). Una llave mala no falla:
  // devuelve false y se rechaza de inmediato.
  for (let intento = 1; intento <= 3; intento++) {
    const { data, error } = await supabase.rpc('internal_secret_ok', { p_secret: secret })
    if (!error) return data === true
    console.error(`Error revisando la llave interna (intento ${intento}):`, error)
    if (intento < 3) await new Promise((r) => setTimeout(r, 1000))
  }
  return false
}

// ---- Baja de correos (ver email-unsubscribe.ts) ----
// Misma firma que en email-unsubscribe.ts: si cambias una, cambia las
// dos (y la de streak-reminder-email.ts).
const UNSUB_PAGE = 'https://inglesconleo.com/baja.html'
async function unsubToken(userId: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(SUPABASE_SERVICE_ROLE_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode('unsub:' + userId)))
  return Array.from(sig).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32)
}
async function unsubLinks(userId: string): Promise<{ page: string; oneClick: string }> {
  const t = await unsubToken(userId)
  const qs = `u=${encodeURIComponent(userId)}&t=${t}`
  return {
    page: `${UNSUB_PAGE}?${qs}`,
    oneClick: `${SUPABASE_URL}/functions/v1/email-unsubscribe?${qs}`,
  }
}

// OJO: este número tiene que ser el mismo que FREE_USER_DAILY_LIMIT
// en app.js. Viven en dos archivos distintos (uno corre en el
// navegador, este corre en Supabase) así que si cambias el límite
// diario de ejercicios en un lado, cámbialo también aquí.
const FREE_USER_DAILY_LIMIT = 6

// ---------------- Configuración centralizada ----------------
// Todos los tiempos y cooldowns importantes están aquí. Para
// ajustar cuándo se manda cada correo, este es el único lugar que
// hace falta tocar.

// Calendario (en base a profiles.created_at). Cada uno es "elegible
// DESDE" ese momento y se queda pendiente (candidato en cada pasada
// del Cron) hasta que se manda de verdad: si un correo de mayor
// prioridad le gana el turno un día, no desaparece, simplemente se
// manda en la siguiente pasada donde nada más le gane. Una vez
// mandado, lifecycle_emails evita que se repita.
//
// PERO: para que esto no forme una cola de correos de onboarding
// viejos (que un día le lleguen todos seguidos a una cuenta de 3
// semanas como si acabara de registrarse), cada uno también tiene un
// "SKIP_AFTER_DAYS": si para entonces todavía no se mandó, se marca
// como 'skipped' en lifecycle_emails (queda registrado que se
// decidió NO mandarlo, no que se perdió) y ya no se vuelve a
// considerar. day1/day3 son los que "caducan" más rápido, porque su
// contenido habla de "acabas de crear tu cuenta" y no tiene sentido
// semanas después. membership_intro NO tiene vencimiento: hablar de
// la membresía sigue siendo útil sin importar cuánto tiempo pase.
const DAY1_MIN_HOURS = 20
const DAY1_SKIP_AFTER_DAYS = 4
const DAY3_MIN_DAYS = 3
const DAY3_SKIP_AFTER_DAYS = 7
// day5 (2026-09-29, pedido de Leo: seguimiento sin huecos): tapa el
// hueco entre day3 y membership_intro (día 7). Un tip + invitación, no
// vende nada.
const DAY5_MIN_DAYS = 5
const DAY5_SKIP_AFTER_DAYS = 9
const MEMBERSHIP_EMAIL_MIN_DAY = 7
// (sin SKIP_AFTER: membership_intro no caduca, ver nota arriba)
// Días de espera desde que tocó el límite gratis antes de ofrecerle
// membership_intro por comportamiento (ver decideEmail punto 3): para
// no encimarse con limit_reached, que ya vende la membresía por ese
// mismo golpe de límite.
const MEMBERSHIP_PITCH_BEHAVIOR_MIN_DAYS = 3
const REACTIVATION_EMAIL_MIN_DAY = 14
const REACTIVATION_EMAIL_SKIP_AFTER_DAYS = 45
// 2026-09-29: final_onboarding pasó del día 30 al día 21 (antes había
// 16 días de silencio entre reactivation_day14 y este). El texto habla
// de "un mes"; se ajustó a "unas semanas".
const FINAL_ONBOARDING_MIN_DAY = 21
const FINAL_ONBOARDING_SKIP_AFTER_DAYS = 60
// Después de final_onboarding (ver "long_term" en la nota de arriba).
// 2026-09-29: de 21 a 14 días entre correos, para no dejar huecos.
const LONG_TERM_INTERVAL_DAYS = 14
const LONG_TERM_SUNSET_DAYS = 180

// Las 4 claves de la secuencia por calendario que SÍ pueden caducar
// (con su plazo), en el mismo orden en que se revisan. Se usa para
// no repetir la misma lista dos veces en el código.
const EXPIRABLE_SCHEDULE: { key: EmailKeyScheduled; skipAfterDays: number }[] = [
  { key: 'day1', skipAfterDays: DAY1_SKIP_AFTER_DAYS },
  { key: 'day3', skipAfterDays: DAY3_SKIP_AFTER_DAYS },
  { key: 'day5', skipAfterDays: DAY5_SKIP_AFTER_DAYS },
  { key: 'reactivation_day14', skipAfterDays: REACTIVATION_EMAIL_SKIP_AFTER_DAYS },
  { key: 'final_onboarding', skipAfterDays: FINAL_ONBOARDING_SKIP_AFTER_DAYS },
]

// Comportamiento:
const ABANDONED_SIGNUP_MIN_HOURS = 24
const ABANDONED_SIGNUP_MAX_HOURS = 72
const INACTIVE_USER_DAYS = 3
const INACTIVE_REACTIVATION_COOLDOWN_DAYS = 10
const LIMIT_REACHED_MIN_HOURS = 0.5
const LIMIT_REACHED_MAX_HOURS = 1.5
const LIMIT_REACHED_COOLDOWN_DAYS = 7
const LIMIT_RESET_MIN_HOURS = 24
const LIMIT_RESET_MAX_HOURS = 28
// (2026-11-16) Se probo 30 min y se REVIRTIO a 2 h: los pagos pendientes de
// confirmacion (Mercado Pago 'pending', PayPal, Stripe 3DS 'incomplete') aun
// no se guardan, asi que no se pueden excluir. Retomar 0.5 cuando se omitan.
const CHECKOUT_ABANDONED_MIN_HOURS = 2
// El correo 1 sale normalmente a las 2 a 4 h. El tope de 30 h solo existe
// para que NO se pierda si justo cae de madrugada (horas sin envío) o si
// otro correo (p. ej. limit_reached) ocupó el lugar de las 24 h: queda
// pendiente y sale en la primera oportunidad permitida.
const CHECKOUT_ABANDONED_MAX_HOURS = 30
// Ventana especial de alta intención: desde el último intento hasta el
// correo 2 (máximo ~72 h). Ver checkoutWindowActive().
const CHECKOUT_WINDOW_MAX_HOURS = 72
// Segundo correo del mismo intento: 24 a 48 h después del primero.
const CHECKOUT_FOLLOWUP_MIN_HOURS = 24
const CHECKOUT_FOLLOWUP_MAX_HOURS = 48
// Tolerancia al reservar el lugar del freno global de 24h: un Cron diario
// (racha, 13:00) puede arrancar unos segundos ANTES que el día anterior y,
// sin tolerancia, se bloquearía un día sí y otro no.
const MARKETING_SLOT_TOLERANCE_MINUTES = 15
const REACTIVATION_DAY14_INACTIVE_DAYS = 10
const ACTIVE_FREE_USER_MIN_DAYS_SINCE_SIGNUP = 10
const ACTIVE_FREE_USER_LAST_SEEN_MAX_DAYS = 2
const ACTIVE_FREE_USER_COOLDOWN_DAYS = 14

// "active_free_pitch" (correo de venta recurrente a cuentas gratis
// muy activas) queda con la lógica lista pero APAGADO por ahora: no
// se manda nada de este tipo hasta que se ponga en true. Primero se
// quiere medir cómo funcionan onboarding, reactivación, límite
// gratuito, checkout abandonado y el correo de membresía del día 7.
const ACTIVE_FREE_PITCH_ENABLED = false

// Anti-spam global: como mucho un correo de este sistema por
// usuario en este lapso, sin importar qué tipo sea. EXCEPCIÓN:
// "welcome" es un correo inicial/operacional (confirma que la
// cuenta está lista) y no cuenta para este freno, ni al mandarse ni
// al revisarlo: así no le tapa el paso a abandoned_signup unas
// horas después si de verdad no practicó. Los correos
// transaccionales del sitio (recuperar contraseña, bienvenida de
// pago, avisos de comentarios) tampoco cuentan, pero eso es porque
// viven en funciones de Supabase totalmente aparte, ni pasan por
// aquí.
const MARKETING_EMAIL_MIN_GAP_HOURS = 24
const NO_COOLDOWN_KEYS = new Set(['welcome'])
// La bienvenida sale al instante por el trigger profiles_send_welcome;
// el Cron solo la toma como respaldo pasados estos minutos.
const WELCOME_CRON_DELAY_MINUTES = 10
// Si el proceso muere con la bienvenida reservada, otro la puede tomar
// pasado este tiempo (mismo criterio que member_welcome_claimed_at).
const WELCOME_CLAIM_LEASE_MINUTES = 15

// ---------------- Miembros (is_member=true) ----------------
// La reactivación por inactividad (14/35/56) está en member-reactivation-core.mjs
// y en el bloque "Reactivación de miembros de pago v2" al final de este archivo.

// Ventana de "member_activation" (miembro nuevo que no ha practicado
// ni una vez desde que pagó): 24-48h después de member_since. Fuera de
// esta ventana ya no se ofrece por member_activation (si sigue sin
// practicar, lo toma la secuencia de reactivación 14/35/56).
const MEMBER_ACTIVATION_MIN_HOURS = 24
const MEMBER_ACTIVATION_MAX_HOURS = 48

// Ventana horaria (ajustado 2026-09-25 por pedido de Leo): 8am-9pm
// hora de Cancún es la ventana PREFERIDA (mejor probabilidad de
// apertura), pero NO es un candado duro: un correo que quede listo a
// las 10 u 11pm sale normal, sin razón para posponerlo. Lo único que
// sí se bloquea de verdad es la madrugada (1:00am-7:59am hora de
// Cancún): ahí sí se espera a la siguiente pasada del Cron dentro de
// zona segura. Todo el resto de esta función sigue trabajando en UTC
// tal cual (created_at, last_seen_at, etc.), esto SOLO decide si es
// buen momento para MANDAR el correo que ya se decidió que le toca a
// alguien. América/Cancún (Quintana Roo) es UTC-5 todo el año (no
// tiene horario de verano), así que no hace falta ninguna librería
// de zonas horarias: basta con restar 5 horas a la hora UTC actual.
// Como ninguna de las ventanas de elegibilidad de estos correos es
// más angosta que unas horas (salvo abandoned_signup, ver abajo), y
// la madrugada bloqueada dura como mucho 7 horas, nadie se queda sin
// su correo por esto, solo puede salir un poco después de lo ideal.
// Dos claves quedan exentas a propósito, sin importar la hora (ni
// siquiera en la madrugada):
//  - abandoned_signup: ventana dura de 30-180 minutos, sin "caduca"
//    (ver arriba). Esperar a que amanezca lo perdería de verdad, no
//    solo lo atrasaría.
//  - welcome: confirmación de que la cuenta ya está lista, no
//    "caduca" nunca y no es un correo de venta, así que no hay razón
//    para atrasarlo (además así nunca le tapa el paso a
//    abandoned_signup unas horas después).
const CANCUN_UTC_OFFSET_HOURS = -5
const BLOCKED_HOUR_LOCAL_START = 1 // 1:00am hora de Cancún
const BLOCKED_HOUR_LOCAL_END = 7 // hasta las 7:59am hora de Cancún
const HOUR_GATE_EXEMPT_KEYS = new Set(['abandoned_signup', 'welcome'])
function isGoodSendHour(now: number): boolean {
  const utcHour = new Date(now).getUTCHours()
  const localHour = (utcHour + CANCUN_UTC_OFFSET_HOURS + 24) % 24
  const isMadrugada = localHour >= BLOCKED_HOUR_LOCAL_START && localHour <= BLOCKED_HOUR_LOCAL_END
  return !isMadrugada
}

const MAX_PER_RUN = 300

// Orden de prioridad: si a alguien le aplican varias condiciones el
// mismo momento, se manda solo la primera de esta lista que
// aplique. (Ver la nota larga arriba del archivo.)
const PRIORITY_ORDER = [
  'limit_reached',
  'checkout_abandoned',
  'checkout_followup',
  'limit_reset',
  'abandoned_signup',
  'reactivation_3d',
  // Grupo G (v2): recordatorio del día siguiente. Solo con EMAILS_DAY_AFTER='on'.
  'day_after',
  'welcome',
  'day1',
  'day3',
  'day5',
  'membership_intro',
  'reactivation_day14',
  'final_onboarding',
  'long_term',
  // Grupo E (correos personalizados v2): va progresando. Solo con EMAILS_PERSONAL_V2='on'.
  'progress_week',
  'active_free_pitch',
  // El siguiente es para MIEMBROS (is_member=true), no para
  // cuentas gratis: viven en esta misma lista solo para que el modo
  // manual de prueba (manual_emails + which) los reconozca como
  // válidos. Su lógica de decisión es aparte (ver decideMemberEmail
  // más abajo), no pasan por decideEmail ni compiten en prioridad con
  // los de arriba.
  'member_activation',
  // Anuncio unico de la academia (ver decideMemberEmail). Miembros.
  'academia_announce',
] as const
type EmailKey = (typeof PRIORITY_ORDER)[number]

// Las 3 claves de arriba que son de miembros en vez de cuentas
// gratis: se usan para que sendIfStillEligible() sepa que este
// correo requiere is_member=true (en vez de false, como todos los
// demás), y para que el modo manual de prueba busque el perfil
// correcto.
const MEMBER_ONLY_KEYS = new Set<EmailKey>(['member_activation', 'academia_announce'])

// Subconjunto de EmailKey: solo las 4 claves de la secuencia por
// calendario que pueden "caducar" y marcarse 'skipped' (ver
// EXPIRABLE_SCHEDULE arriba). membership_intro queda fuera a
// propósito: nunca caduca.
type EmailKeyScheduled = 'day1' | 'day3' | 'day5' | 'reactivation_day14' | 'final_onboarding'

type Profile = {
  id: string
  email: string | null
  is_member: boolean
  created_at: string
  last_seen_at: string | null
  checkout_started_at: string | null
  free_daily_count: number | null
  free_daily_date: string | null
  free_last_practice_at: string | null
  free_first_exercise_at: string | null
  free_daily_limit_reached_at: string | null
  lifecycle_emails: Record<string, string> | null
  last_marketing_email_at: string | null
  display_name?: string | null
  next_renewal_at: string | null
  member_since?: string | null
  // Última práctica REAL de un Miembro (distinto de last_seen_at, que
  // se actualiza con cualquier visita). La escribe backend.js
  // (pushSession()). Ver la nota larga en decideMemberEmail().
  last_practice_at?: string | null
}

Deno.serve(async (req: Request) => {
  // Solo el Cron y el trigger de bienvenida pueden llamar esta función
  // (2026-10-01): mandan el header x-internal-secret con la llave que
  // vive en Supabase Vault ('internal_functions_secret'). Sin ella: 401.
  if (!(await internalSecretOk(req.headers.get('x-internal-secret')))) {
    return json({ ok: false, error: 'unauthorized' }, 401)
  }
  try {
    // Modo manual (botón "Test" de Supabase o una prueba puntual tuya,
    // NO lo usa el Cron): si el cuerpo trae "manual_emails" y "which",
    // manda ESE correo a esos correos exactos, sin mirar ventanas de
    // tiempo, cooldown, ni (para los 2 de miembros) la zona de
    // silencio de renovación. Para los 11 correos de cuenta gratis
    // sigue revisando is_member=false antes de mandar; para los 2 de
    // miembros (MEMBER_ONLY_KEYS) revisa is_member=true en vez de
    // false. Sigue registrando el envío en lifecycle_emails, para no
    // duplicar después.
    try {
      const body = await req.json()
      // Simulación de la reactivación de miembros: NO envía ni escribe nada.
      if (body && body.reactivation_dry_run === true) {
        return json(await reactivationDryRun(), 200)
      }
      // Fechas de renovación reales desde los proveedores. Sin apply:true solo informa.
      if (body && body.billing_sync === true) {
        return json(await billingSync(body.apply === true), 200)
      }
      // Vista previa de los correos v2 con datos REALES de una cuenta de prueba del Profe Leo (funciona aunque
      // EMAILS_PERSONAL_V2 esté apagado). Solo a correos propios (fiocchetta / inglesconleo / spanishbyleo), con
      // «[Prueba]» en el asunto. No escribe nada: ni lifecycle_emails, ni el freno de 24 h, ni el grupo de control.
      if (body && body.v2_preview === true) {
        return json(await sendV2Preview(String(body.email || ''), String(body.group || '').toUpperCase()), 200)
      }
      if (body && Array.isArray(body.manual_emails) && body.manual_emails.length && body.which) {
        const which = String(body.which) as EmailKey
        if (!PRIORITY_ORDER.includes(which)) {
          return json({ ok: false, error: 'which invalido. Usa uno de: ' + PRIORITY_ORDER.join(', ') }, 200)
        }
        const wantsMember = MEMBER_ONLY_KEYS.has(which)
        let sentManual = 0
        for (const email of body.manual_emails) {
          if (typeof email !== 'string' || !email) continue
          const { data: prof } = await supabase.from('profiles').select('id, is_member').eq('email', email).maybeSingle()
          if (!prof || prof.is_member !== wantsMember) continue
          const didSend = await sendIfStillEligible(prof.id, email, which, wantsMember, true)
          if (didSend) sentManual++
        }
        return json({ ok: true, manual: true, which, sentManual }, 200)
      }
      // Bienvenida al instante (2026-10-01): la llama el trigger
      // profiles_send_welcome de la base de datos en cuanto se crea el
      // perfil, para no esperar hasta 30 min al Cron. Solo manda
      // "welcome" y solo si todavía no salió; si esta llamada falla, el
      // Cron la manda en su siguiente pasada (ver WELCOME_CRON_DELAY_MINUTES).
      if (body && typeof body.welcome_user_id === 'string' && body.welcome_user_id) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('id, email, is_member, email_opt_out_at, lifecycle_emails')
          .eq('id', body.welcome_user_id)
          .maybeSingle()
        if (!prof || prof.is_member || prof.email_opt_out_at || (prof.lifecycle_emails || {})['welcome']) {
          return json({ ok: true, welcome: false }, 200)
        }
        const didSend = await sendIfStillEligible(prof.id, prof.email, 'welcome')
        return json({ ok: true, welcome: didSend }, 200)
      }
    } catch (_e) {
      // Sin cuerpo JSON (o vacío): seguimos con el modo automático normal.
    }

    // Se leen TODAS las cuentas gratis por páginas de 1000 (orden fijo
    // por id). Antes era .limit(300) sin orden: con más de 300 cuentas,
    // las de más allá del corte nunca recibían ningún correo.
    const profiles: Record<string, unknown>[] = []
    let error: unknown = null
    for (let page = 0; page < 20; page++) {
      const { data: chunk, error: e } = await supabase
        .from('profiles')
        .select(
          'id, email, is_member, created_at, last_seen_at, checkout_started_at, free_daily_count, free_daily_date, free_last_practice_at, free_first_exercise_at, free_daily_limit_reached_at, lifecycle_emails, last_marketing_email_at'
        )
        .eq('is_member', false)
        .not('email', 'is', null)
        .is('email_opt_out_at', null)
        .eq('email_invalid', false)
        .or(notPausedFilter())
        .order('id', { ascending: true })
        .range(page * 1000, page * 1000 + 999)
      if (e) { error = e; break }
      profiles.push(...(chunk || []))
      if (!chunk || chunk.length < 1000) break
    }
    if (error) {
      console.error('Error buscando cuentas gratis:', error)
      return json({ ok: false }, 200)
    }

    // Cuentas recientes primero (arreglo 2026-09-30): la consulta de
    // arriba no tiene orden y corta en MAX_PER_RUN, así que si hay más
    // cuentas gratis que ese límite, una cuenta NUEVA podía no entrar
    // nunca en la lista y su correo de bienvenida no salía. Esta
    // consulta aparte trae solo las cuentas de los últimos 3 días,
    // ordenadas de la más nueva a la más vieja, y se pone al
    // principio de la lista (sin duplicar ids).
    const { data: recentProfiles } = await supabase
      .from('profiles')
      .select(
        'id, email, is_member, created_at, last_seen_at, checkout_started_at, free_daily_count, free_daily_date, free_last_practice_at, free_first_exercise_at, free_daily_limit_reached_at, lifecycle_emails, last_marketing_email_at'
      )
      .eq('is_member', false)
      .not('email', 'is', null)
      .is('email_opt_out_at', null)
        .eq('email_invalid', false)
      .or(notPausedFilter())
      .gte('created_at', new Date(Date.now() - 3 * 86400000).toISOString())
      .order('created_at', { ascending: false })
      .limit(MAX_PER_RUN)
    const seenIds = new Set<string>()
    const allProfiles = [...(recentProfiles || []), ...profiles].filter((x) => {
      const id = x.id as string
      if (seenIds.has(id)) return false
      seenIds.add(id)
      return true
    })

    const now = Date.now()
    const counts: Record<string, number> = {}
    // Quien tiene una suscripción de Stripe con el cobro pendiente (gracia
    // vencida o reintentos en curso) no recibe campañas de "hazte miembro".
    const pendingPaymentIds = await loadPendingPaymentIds()

    for (const p of allProfiles as unknown as Profile[]) {
      if (pendingPaymentIds.has(p.id)) continue
      // Antes de decidir, revisar si algún correo de la secuencia por
      // calendario ya "caducó" (pasó su SKIP_AFTER_DAYS) sin haberse
      // mandado. Si sí, se marca 'skipped' en lifecycle_emails (una sola
      // escritura ligera, sin mandar correo y sin tocar
      // last_marketing_email_at) ANTES de llamar a decideEmail, para que
      // esta misma pasada ya no lo vuelva a ofrecer.
      const expiredKeys = findNewlyExpiredKeys(p, now)
      if (expiredKeys.length) {
        p.lifecycle_emails = await markExpiredAsSkipped(p.id, p.lifecycle_emails || {}, expiredKeys)
      }

      const key = decideEmail(p, now)
      if (!key) continue
      if (!HOUR_GATE_EXEMPT_KEYS.has(key) && !isGoodSendHour(now)) continue
      const didSend = await sendIfStillEligible(p.id, p.email, key)
      if (didSend) counts[key] = (counts[key] || 0) + 1
    }

    // ---- Segunda pasada, aparte: miembros inactivos (is_member=true) ----
    // Consulta y bucle totalmente separados de los de arriba (cuentas
    // gratis): así la lógica existente de onboarding/límite/checkout
    // no se toca ni se puede ver afectada por esto. Ver
    // decideMemberEmail() y la nota larga de MIEMBROS DE PAGO INACTIVOS
    // más arriba (la reactivación v2 va por runReactivationFor).
    const memberProfiles: Record<string, unknown>[] = []
    let memberError: unknown = null
    for (let page = 0; page < 20; page++) {
      const { data: chunk, error: e } = await supabase
        .from('profiles')
        .select('id, email, is_member, last_seen_at, lifecycle_emails, last_marketing_email_at, next_renewal_at, member_since, last_practice_at, streak_reminder_last_sent')
        .eq('is_member', true)
        .not('email', 'is', null)
        .is('email_opt_out_at', null)
        .eq('email_invalid', false)
        .or(notPausedFilter())
        .order('id', { ascending: true })
        .range(page * 1000, page * 1000 + 999)
      if (e) { memberError = e; break }
      memberProfiles.push(...(chunk || []))
      if (!chunk || chunk.length < 1000) break
    }
    if (memberError) {
      console.error('Error buscando miembros:', memberError)
      // No se corta todo el run por esto: los correos de cuentas
      // gratis de arriba ya se mandaron bien. Se devuelve lo que sí
      // se logró.
      return json({ ok: true, counts }, 200)
    }

    const reactEnabled = Deno.env.get('MEMBER_REACTIVATION_V2') === 'on'
    let reactSent = 0
    for (const p of memberProfiles as unknown as Profile[]) {
      // 1) Activación de miembro nuevo (se conserva).
      const key = decideMemberEmail(p, now)
      if (key) {
        if (!HOUR_GATE_EXEMPT_KEYS.has(key) && !isGoodSendHour(now)) continue
        const didSend = await sendIfStillEligible(p.id, p.email, key, true)
        if (didSend) counts[key] = (counts[key] || 0) + 1
        continue
      }
      // 2) Reactivación 14/35/56. Primero se cierran ciclos de quien ya volvió.
      await closeReturnedCycles(p as unknown as Record<string, any>)
      // Grupo G (v2) para miembros: practicó ayer y aún no hoy (18:00-20:59, máx. 2 en 7 días). Si esta mañana ya le
      // llegó el recordatorio de racha (streak-reminder-email), hoy no se le manda este: se alternan, nunca los dos el mismo día.
      if (DAY_AFTER && p.last_practice_at && PV.dayAfterDue(p.last_practice_at, p.lifecycle_emails || {}, now)) {
        const streakToday = (p as any).streak_reminder_last_sent === PV.localDay(now) || (p as any).streak_reminder_last_sent === new Date(now - 6 * 3600000).toISOString().slice(0, 10)
        if (!streakToday) {
          const didSend = await sendIfStillEligible(p.id, p.email, 'day_after', true)
          if (didSend) { counts['day_after'] = (counts['day_after'] || 0) + 1; continue }
        }
      }
      // Grupo E (v2) también para miembros: practicó en las últimas 48 h, sin otro correo en 7 días y sin
      // otro E en 21. Que practicó 3+ días distintos en la semana se confirma al enviar (sendIfStillEligible).
      if (PERSONAL_V2 && p.last_practice_at && hoursSince(p.last_practice_at, now) <= PV.V2.PROGRESS_RECENT_HOURS) {
        const lcm = p.lifecycle_emails || {}
        const gapOk = !lcm['progress_week'] || daysSince(lcm['progress_week'], now) >= PV.V2.PROGRESS_GAP_DAYS
        const quietOk = !p.last_marketing_email_at || daysSince(p.last_marketing_email_at, now) >= PV.V2.PROGRESS_QUIET_DAYS
        if (gapOk && quietOk && isGoodSendHour(now)) {
          const didSend = await sendIfStillEligible(p.id, p.email, 'progress_week', true)
          if (didSend) counts['progress_week'] = (counts['progress_week'] || 0) + 1
        }
        continue
      }
      if (!reactEnabled || reactSent >= MAX_REACTIVATION_PER_RUN) continue
      // Filtro barato y seguro: quien practicó hace menos de 14 días sigue activo.
      const lp = p.last_practice_at ? new Date(p.last_practice_at).getTime() : null
      if (lp !== null && (now - lp) / 86400000 < (PERSONAL_V2 ? PV.V2.MEMBER_FIRST_INACTIVE_DAYS : RC.REACT.FIRST_INACTIVE_DAYS)) continue
      const r = await runReactivationFor(p.id, false)
      if (r.decision === 'sent') {
        reactSent++
        const ck = 'member_react_' + r.step
        counts[ck] = (counts[ck] || 0) + 1
      }
    }

    // Barrido de bienvenidas de miembro que no salieron (auditoría
    // 2026-09-30): ver sweepMemberWelcomes().
    const welcomesSent = await sweepMemberWelcomes()
    if (welcomesSent) counts['member_welcome_sweep'] = welcomesSent

    return json({ ok: true, counts }, 200)
  } catch (e) {
    console.error(e)
    return json({ ok: false }, 200)
  }
})

// ---------------- Barrido: bienvenida de miembro pendiente ----------------
// Red de seguridad para la bienvenida que mandan los webhooks de pago
// (stripe/paypal/mp): si Resend falló o el proceso murió, member_welcome_sent_at
// sigue vacío y esta pasada (cada 30 min) la manda. Solo miembros de los
// últimos 3 días (no se manda fuera de contexto) y con 10 min de espera para
// dejar que el webhook la mande primero. Usa el mismo lease que los webhooks
// (member_welcome_claimed_at), así nunca salen dos.
async function sweepMemberWelcomes(): Promise<number> {
  let sent = 0
  try {
    const nowMs = Date.now()
    const { data: rows, error } = await supabase
      .from('profiles')
      .select('id, email')
      .eq('is_member', true)
      .is('member_welcome_sent_at', null)
      .not('email', 'is', null)
      .gte('member_since', new Date(nowMs - 3 * 86400000).toISOString())
      .lte('member_since', new Date(nowMs - 10 * 60000).toISOString())
      .order('member_since', { ascending: true })
      .limit(200)
    if (error) {
      console.error('Error buscando bienvenidas pendientes:', error)
      return 0
    }
    for (const r of rows || []) {
      const cutoff = new Date(Date.now() - 15 * 60000).toISOString()
      const { data: reclamado } = await supabase
        .from('profiles')
        .update({ member_welcome_claimed_at: new Date().toISOString() })
        .eq('id', r.id)
        .eq('is_member', true)
        .is('member_welcome_sent_at', null)
        .or(`member_welcome_claimed_at.is.null,member_welcome_claimed_at.lt.${cutoff}`)
        .select('id')
      if (!reclamado || !reclamado.length) continue
      const ok = await sendMemberWelcomeViaResend(r.email as string)
      await supabase
        .from('profiles')
        .update(ok ? { member_welcome_sent_at: new Date().toISOString(), member_welcome_claimed_at: null } : { member_welcome_claimed_at: null })
        .eq('id', r.id)
      if (ok) sent++
    }
  } catch (e) {
    console.error('Error en sweepMemberWelcomes:', e)
  }
  return sent
}

async function sendMemberWelcomeViaResend(to: string): Promise<boolean> {
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [to],
        reply_to: REPLY_TO_EMAIL,
        subject: '¡Tu membresía de Inglés con Leo ya está activa!',
        html: HTML_MEMBER_WELCOME,
        text: TEXT_MEMBER_WELCOME,
      }),
    })
    if (!res.ok) console.error('Error mandando bienvenida de miembro (barrido):', await res.text())
    return res.ok
  } catch (e) {
    console.error('Error mandando bienvenida de miembro (barrido):', e)
    return false
  }
}

const HTML_MEMBER_WELCOME = `
<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>¡Tu membresía de Inglés con Leo ya está activa!</title>
<style>
@media (max-width:600px){ .icl-card{padding:26px 20px !important;} .icl-h1{font-size:22px !important;} }
@media (prefers-color-scheme: dark){ .icl-bg{background-color:#0B0F19 !important;} .icl-card{background-color:#151A26 !important; border-color:#2A3142 !important;} .icl-text{color:#E7E9EF !important;} .icl-h1{color:#FFFFFF !important;} .icl-muted{color:#A3AAB8 !important;} .icl-box{background-color:#1C2440 !important;} }
</style></head>
<body style="margin:0; padding:0; background-color:#F2F3F5;">
<div style="display:none; max-height:0; overflow:hidden; opacity:0; color:transparent;">Comienza a aprender inglés sin miedo y descubre todo lo que incluye tu membresía.&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="icl-bg" bgcolor="#F2F3F5" style="background-color:#F2F3F5;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
<tr><td bgcolor="#0B0F19" style="background-color:#0B0F19; border-radius:14px 14px 0 0; padding:18px 28px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td valign="middle" width="44"><img src="https://inglesconleo.com/icon-192.png" width="44" height="44" alt="Inglés con Leo" style="display:block; font-family:Arial, Helvetica, sans-serif; font-size:11px; color:#FFFFFF; width:44px; height:44px; border:0; border-radius:10px;"></td>
<td valign="middle" style="padding-left:12px; font-family:Arial, Helvetica, sans-serif;"><span style="font-size:17px; font-weight:bold; color:#FFFFFF;">Inglés con Leo</span><br><span style="font-size:12px; color:#9DB0FF;">Academia de inglés &middot; Inglés sin miedo</span></td>
</tr></table></td></tr>
<tr><td height="4" bgcolor="#3554F0" style="background-color:#3554F0; height:4px; font-size:0; line-height:0;">&nbsp;</td></tr>
<tr><td class="icl-card" bgcolor="#FFFFFF" style="background-color:#FFFFFF; padding:34px 34px 30px; border:1px solid #E4E6EB; border-top:0; border-radius:0 0 14px 14px;">
<h1 class="icl-h1" style="margin:0 0 18px; font-family:Arial, Helvetica, sans-serif; font-size:24px; line-height:1.3; color:#0B0F19;">¡Te doy la bienvenida a la Academia Inglés con Leo!</h1><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">He creado esta academia basándome en más de 12 años de experiencia enseñando inglés, con un método probado que da resultados y que te permite aprender de manera sencilla, práctica y efectiva.</p><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333; margin-bottom:6px;"><strong>Tu membresía incluye:</strong></p><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 20px;"><tr><td valign="top" style="padding:5px 10px 5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#3554F0; font-weight:bold;">&#10003;</td><td class="icl-text" style="padding:5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#1B2333;">Cursos paso a paso con evaluaciones e insignias.</td></tr><tr><td valign="top" style="padding:5px 10px 5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#3554F0; font-weight:bold;">&#10003;</td><td class="icl-text" style="padding:5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#1B2333;">Práctica ilimitada de ejercicios.</td></tr><tr><td valign="top" style="padding:5px 10px 5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#3554F0; font-weight:bold;">&#10003;</td><td class="icl-text" style="padding:5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#1B2333;">Plan de estudio personalizado.</td></tr><tr><td valign="top" style="padding:5px 10px 5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#3554F0; font-weight:bold;">&#10003;</td><td class="icl-text" style="padding:5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#1B2333;">Repaso de errores y seguimiento de tu progreso.</td></tr><tr><td valign="top" style="padding:5px 10px 5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#3554F0; font-weight:bold;">&#10003;</td><td class="icl-text" style="padding:5px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.5; color:#1B2333;">Clases interactivas y mucho más.</td></tr></table><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">También quiero presentarte a Riso AI, el asistente de la academia.</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 22px;"><tr><td class="icl-box" bgcolor="#EEF1FE" style="background-color:#EEF1FE; border-left:4px solid #3554F0; border-radius:10px; padding:16px 18px; font-family:Arial, Helvetica, sans-serif;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr><td valign="top" width="64" style="padding:0 14px 0 0;"><img src="https://inglesconleo.com/riso/img/riso-correo.png" width="64" height="95" alt="Riso AI" style="display:block; width:64px; height:95px; border:0;"></td><td valign="top"><p style="margin:0 0 6px; font-size:12px; font-weight:bold; letter-spacing:0.6px; text-transform:uppercase; color:#3554F0;">Riso AI, el asistente de la academia</p><p class="icl-text" style="margin:0; font-size:15px; line-height:1.6; color:#1B2333;">Potenciado por inteligencia artificial, Riso AI complementa mi método de enseñanza, ayudándote a comprender mejor tus errores, aclarar tus dudas y reforzar lo aprendido.</p></td></tr></table></td></tr></table><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:10px auto 26px;"><tr><td align="center" bgcolor="#3554F0" style="background-color:#3554F0; border-radius:10px;"><a href="https://inglesconleo.com/miembros.html" style="display:inline-block; padding:15px 32px; font-family:Arial, Helvetica, sans-serif; font-size:16px; font-weight:bold; line-height:1.2; color:#FFFFFF; text-decoration:none; border-radius:10px;">Comenzar mi aprendizaje &rarr;</a></td></tr></table><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">Quiero que sepas que estamos aquí para ayudarte. Tu opinión es fundamental para que Inglés con Leo siga creciendo y mejorando.</p><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">Si tienes alguna duda, sugerencia o necesitas ayuda, responde directamente a este correo. Leeré personalmente tus comentarios.</p><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;">Gracias por confiar en mi método y formar parte de esta comunidad.</p><p class="icl-text" style="margin:0 0 16px; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.65; color:#1B2333;"><strong>¡Seguimos aprendiendo!</strong></p><p class="icl-text" style="margin:22px 0 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.4; color:#1B2333;"><strong>Profe Leo</strong><br><span class="icl-muted" style="font-size:13px; color:#6B7280;">Fundador de Inglés con Leo</span></p>
</td></tr>
<tr><td align="center" class="icl-muted" style="padding:16px 18px 0; font-family:Arial, Helvetica, sans-serif; font-size:12px; line-height:1.6; color:#8A909C;">Recibes este correo porque activaste tu membresía en Inglés con Leo.<br>inglesconleo.com</td></tr>
</table></td></tr></table>
</body></html>
`.trim()

// Texto plano de la bienvenida (identico al de los webhooks de pago).
const TEXT_MEMBER_WELCOME = `¡Te doy la bienvenida a la Academia Inglés con Leo!

He creado esta academia basándome en más de 12 años de experiencia enseñando inglés, con un método probado que da resultados y que te permite aprender de manera sencilla, práctica y efectiva.

Tu membresía incluye:
- Cursos paso a paso con evaluaciones e insignias.
- Práctica ilimitada de ejercicios.
- Plan de estudio personalizado.
- Repaso de errores y seguimiento de tu progreso.
- Clases interactivas y mucho más.

También quiero presentarte a Riso AI, el asistente de la academia.

Potenciado por inteligencia artificial, Riso AI complementa mi método de enseñanza, ayudándote a comprender mejor tus errores, aclarar tus dudas y reforzar lo aprendido.

Comenzar mi aprendizaje: https://inglesconleo.com/miembros.html

Quiero que sepas que estamos aquí para ayudarte. Tu opinión es fundamental para que Inglés con Leo siga creciendo y mejorando.

Si tienes alguna duda, sugerencia o necesitas ayuda, responde directamente a este correo. Leeré personalmente tus comentarios.

Gracias por confiar en mi método y formar parte de esta comunidad.

¡Seguimos aprendiendo!

Profe Leo
Fundador de Inglés con Leo`

// ---------------- Decidir qué correo (si acaso) le toca a alguien ----------------

// Etapa de checkout abandonado que le toca a alguien AHORA, o null.
// Estado por intento, sin columnas nuevas:
//   checkout_started_at            = último intento real (T)
//   lifecycle_emails.checkout_abandoned = cuándo salió el correo 1
//   lifecycle_emails.checkout_followup  = cuándo salió el correo 2
// Un correo "pertenece" al intento actual solo si se mandó en/después de T;
// los de intentos anteriores no cuentan (quedan cancelados).
function checkoutStage(
  p: { checkout_started_at: string | null; lifecycle_emails: Record<string, string> | null },
  now: number
): 'checkout_abandoned' | 'checkout_followup' | null {
  if (!p.checkout_started_at) return null
  const t = Date.parse(p.checkout_started_at)
  if (!Number.isFinite(t)) return null
  const lc = p.lifecycle_emails || {}
  const parse = (v: string | undefined): number | null => {
    if (!v) return null
    const ms = Date.parse(v)
    return Number.isFinite(ms) ? ms : null
  }
  const e1 = parse(lc['checkout_abandoned'])
  const e2 = parse(lc['checkout_followup'])
  const e1ThisAttempt = e1 !== null && e1 >= t
  if (!e1ThisAttempt) {
    const hrs = (now - t) / 3600000
    // Sin cooldown fijo entre intentos: un intento real nuevo reinicia la
    // secuencia (el freno global de 24 h evita el spam).
    if (hrs >= CHECKOUT_ABANDONED_MIN_HOURS && hrs <= CHECKOUT_ABANDONED_MAX_HOURS) {
      return 'checkout_abandoned'
    }
    return null
  }
  if (e2 !== null && e2 >= t) return null // el correo 2 de este intento ya salió
  const hrsAfterE1 = (now - (e1 as number)) / 3600000
  const hrsAfterAttempt = (now - t) / 3600000
  if (hrsAfterE1 >= CHECKOUT_FOLLOWUP_MIN_HOURS && hrsAfterE1 <= CHECKOUT_FOLLOWUP_MAX_HOURS && hrsAfterAttempt <= CHECKOUT_WINDOW_MAX_HOURS) {
    return 'checkout_followup'
  }
  return null
}

// ¿Está esta cuenta en la ventana especial de checkout (alta intención)?
// Empieza en el ÚLTIMO intento real y termina cuando sale el correo 2 de ese
// intento, cuando se acaba la secuencia sin él, o a las 72 h. Mientras dura,
// decideEmail() no manda nada que no sea limit_reached o el propio checkout.
// Al terminar NO se "descargan" correos atrasados: decideEmail() simplemente
// recalcula el estado de hoy (y el freno de 24 h deja salir uno por vez).
function checkoutWindowActive(
  p: { checkout_started_at: string | null; lifecycle_emails: Record<string, string> | null },
  now: number
): boolean {
  if (!p.checkout_started_at) return false
  const t = Date.parse(p.checkout_started_at)
  if (!Number.isFinite(t) || now < t) return false
  if ((now - t) / 3600000 > CHECKOUT_WINDOW_MAX_HOURS) return false
  const lc = p.lifecycle_emails || {}
  const toMs = (v: string | undefined): number | null => {
    if (!v) return null
    const ms = Date.parse(v)
    return Number.isFinite(ms) ? ms : null
  }
  const e1 = toMs(lc['checkout_abandoned'])
  const e2 = toMs(lc['checkout_followup'])
  if (e1 === null || e1 < t) return (now - t) / 3600000 <= CHECKOUT_ABANDONED_MAX_HOURS // correo 1 aún posible
  if (e2 !== null && e2 >= t) return false // el correo 2 ya salió: ventana cerrada
  return (now - e1) / 3600000 <= CHECKOUT_FOLLOWUP_MAX_HOURS
}

function decideEmail(p: Profile, now: number): EmailKey | null {
  const lifecycle = p.lifecycle_emails || {}
  const ageMs = now - new Date(p.created_at).getTime()
  const ageMinutes = ageMs / 60000
  const ageHours = ageMs / 3600000
  const ageDays = ageMs / 86400000

  // 0) "welcome" va ANTES del freno global a propósito: es el correo
  // inicial de "tu cuenta está lista", no cuenta como marketing, y no
  // debe bloquear ni ser bloqueado por abandoned_signup (que sí puede
  // tocarle unas horas después, si de verdad no practicó).
  // Las cuentas de menos de WELCOME_CRON_DELAY_MINUTES las atiende el
  // trigger al instante (modo welcome_user_id); el Cron solo la manda
  // si eso falló, así nunca salen dos bienvenidas por coincidir.
  if (!lifecycle['welcome']) {
    return ageMinutes >= WELCOME_CRON_DELAY_MINUTES ? 'welcome' : null
  }

  // Anti-spam global: si ya recibió cualquier correo de este sistema
  // (que sí cuente para el freno, ver NO_COOLDOWN_KEYS) hace menos de
  // MARKETING_EMAIL_MIN_GAP_HOURS, no le toca nada más en esta
  // pasada, sin importar qué otra condición cumpla.
  if (p.last_marketing_email_at && hoursSince(p.last_marketing_email_at, now) < MARKETING_EMAIL_MIN_GAP_HOURS) {
    return null
  }

  // Checkout empezado pero todavía sin conversión. Es una señal de intención
  // alta: va ANTES que limit_reached (2026-10-08). Si ambos están listos, sale
  // checkout y limit_reached se suprime (no se pone en cola); durante la
  // ventana activa limit_reached tampoco puede salir y retrasar el seguimiento. Como este bucle
  // solo considera cuentas gratis y sendIfStillEligible vuelve a comprobar
  // is_member justo antes de enviar, nunca se manda a quien ya pagó.
  // (2026-10-08) Solo cuenta el ULTIMO intento (checkout_started_at) y
  // cada intento tiene como máximo 2 correos (ver checkoutStage).
  const checkoutKey = checkoutStage(p, now)
  if (checkoutKey) return checkoutKey
  // Ventana especial: nada de racha/encuesta/reactivación/tips/otros nudges
  // menores mientras dura el seguimiento de checkout.
  if (checkoutWindowActive(p, now)) return null

  // 1) Límite gratuito alcanzado: la señal más "caliente" de todas
  // (el usuario está usando la plataforma ahora mismo y chocó con el
  // límite), así que va primero.
  if (p.free_daily_limit_reached_at) {
    const hrs = hoursSince(p.free_daily_limit_reached_at, now)
    const lastSent = lifecycle['limit_reached']
    const cooldownOk = !lastSent || daysSince(lastSent, now) >= LIMIT_REACHED_COOLDOWN_DAYS
    // Solo cuenta si el límite se alcanzó DESPUÉS del último correo de
    // este tipo (si no, sería el mismo "toque de límite" de la vez
    // pasada, no uno nuevo).
    const isFreshHit = !lastSent || new Date(p.free_daily_limit_reached_at).getTime() > new Date(lastSent).getTime()
    if (hrs >= LIMIT_REACHED_MIN_HOURS && hrs <= LIMIT_REACHED_MAX_HOURS && cooldownOk && isFreshHit) {
      return 'limit_reached'
    }
  }


  // Al día siguiente del límite, recordar que la práctica gratis ya volvió
  // a estar disponible, SOLO si no hubo práctica posterior al límite.
  // free_last_practice_at es UTC y se escribe junto al contador gratis; no
  // usamos free_daily_date, porque esa fecha viene del huso local del navegador.
  if (p.free_daily_limit_reached_at && p.free_last_practice_at) {
    const hrs = hoursSince(p.free_daily_limit_reached_at, now)
    const lastSent = lifecycle['limit_reset']
    const isFreshEpisode = !lastSent || new Date(p.free_daily_limit_reached_at).getTime() > new Date(lastSent).getTime()
    const hasPracticedSinceLimit = new Date(p.free_last_practice_at).getTime() > new Date(p.free_daily_limit_reached_at).getTime()
    if (hrs >= LIMIT_RESET_MIN_HOURS && hrs <= LIMIT_RESET_MAX_HOURS && isFreshEpisode && !hasPracticedSinceLimit) {
      return 'limit_reset'
    }
  }

  // 2) Reactivación por abandono.
  //    2a) Creó cuenta y nunca hizo ni un ejercicio.
  if (!p.free_first_exercise_at && !lifecycle['abandoned_signup']) {
    if (ageHours >= ABANDONED_SIGNUP_MIN_HOURS && ageHours <= ABANDONED_SIGNUP_MAX_HOURS) {
      return 'abandoned_signup'
    }
  }
  //    2b) Ya había practicado, pero lleva varios días sin practicar
  //    DE VERDAD. Usa free_daily_date (última fecha con un ejercicio
  //    gratis real) en vez de last_seen_at: last_seen_at se actualiza
  //    con cualquier visita estando logueado (abrir progreso.html, un
  //    artículo, etc.), así que abrir una página sin practicar ya NO
  //    cuenta como "seguir activo" ni resetea la inactividad.
  const lastFreePracticeMs = freeLastPracticeMs(p)
  if (p.free_first_exercise_at && lastFreePracticeMs !== null) {
    const lastPracticeMs = lastFreePracticeMs
    const inactiveDays = (now - lastPracticeMs) / 86400000
    const lastSent = lifecycle['reactivation_3d']
    const cooldownOk = !lastSent || daysSince(lastSent, now) >= INACTIVE_REACTIVATION_COOLDOWN_DAYS
    // Solo si volvió a practicar (free_daily_date más nuevo) desde el
    // último envío: así no se repite el mismo correo por la misma
    // ausencia, solo por un episodio nuevo de verdad.
    const cameBackSince = !lastSent || lastPracticeMs > new Date(lastSent).getTime()
    if (inactiveDays >= INACTIVE_USER_DAYS && cooldownOk && cameBackSince) {
      return 'reactivation_3d'
    }
  }

  // 2c) Grupo G (v2): practicó ayer y aún no hoy; entre 18:00 y 20:59 (UTC-5); máx. 2 en 7 días, nunca seguidos.
  // Solo después de day1 (que ya cumple ese papel el primer día).
  if (DAY_AFTER && lifecycle['day1'] && p.free_last_practice_at && PV.dayAfterDue(p.free_last_practice_at, lifecycle, now)) {
    return 'day_after'
  }

  // 3) Secuencia de onboarding por calendario. "welcome" ya se
  // resolvió arriba (punto 0). Cada uno de estos es "elegible DESDE"
  // su día/hora, sin techo: si hoy no le toca por prioridad, sigue
  // pendiente y se manda en cuanto pueda (nunca desaparece).
  if (!lifecycle['day1'] && ageHours >= DAY1_MIN_HOURS) {
    return 'day1'
  }
  if (!lifecycle['day3'] && ageDays >= DAY3_MIN_DAYS) {
    return 'day3'
  }
  // (no se manda si membership_intro ya salió: sería un tip "de relleno"
  // después de la venta, en el orden equivocado)
  if (!lifecycle['day5'] && !lifecycle['membership_intro'] && ageDays >= DAY5_MIN_DAYS) {
    return 'day5'
  }
  // "membership_intro" (presentar la membresía, UNA sola vez) tiene 2
  // caminos de entrada, para que se sienta como un solo sistema en vez
  // de "membership_intro" + "active_free_pitch" mandando lo mismo por
  // separado:
  //   a) Comportamiento: ya demostró que usa el producto en serio
  //      (tocó el límite gratis) Y volvió a practicar después de ese
  //      golpe (no es la misma visita que ya aprovechó limit_reached,
  //      es señal de que sigue viniendo). Se espera
  //      MEMBERSHIP_PITCH_BEHAVIOR_MIN_DAYS desde el golpe de límite a
  //      propósito, para NO mandar este correo pegado a limit_reached
  //      (que ya vende la membresía por ese mismo evento) y no sentirse
  //      como 2 correos de venta seguidos por lo mismo.
  //   b) Calendario (día 7): el piso de siempre, por si (a) nunca se
  //      cumplió. No reutiliza ninguna columna nueva: free_daily_date y
  //      free_daily_limit_reached_at ya existían para otras cosas.
  if (!lifecycle['membership_intro']) {
    const hitLimitBefore = !!p.free_daily_limit_reached_at
    const practicedAfterLimitHit =
      hitLimitBefore &&
      !!p.free_daily_date &&
      new Date(p.free_daily_date + 'T00:00:00Z').getTime() > new Date(p.free_daily_limit_reached_at!).getTime()
    const daysSinceLimitHit = hitLimitBefore ? daysSince(p.free_daily_limit_reached_at!, now) : 0
    if (practicedAfterLimitHit && daysSinceLimitHit >= MEMBERSHIP_PITCH_BEHAVIOR_MIN_DAYS) {
      return 'membership_intro'
    }
    if (ageDays >= MEMBERSHIP_EMAIL_MIN_DAY) {
      return 'membership_intro'
    }
  }
  if (!lifecycle['reactivation_day14'] && p.free_first_exercise_at && lastFreePracticeMs !== null && ageDays >= REACTIVATION_EMAIL_MIN_DAY) {
    const inactiveDays = (now - lastFreePracticeMs) / 86400000
    if (inactiveDays >= REACTIVATION_DAY14_INACTIVE_DAYS) {
      return 'reactivation_day14'
    }
  }
  if (!lifecycle['final_onboarding'] && ageDays >= FINAL_ONBOARDING_MIN_DAY) {
    return 'final_onboarding'
  }

  // 3b) Después del día 30: un correo cada LONG_TERM_INTERVAL_DAYS,
  // rotando por LONG_TERM_EMAILS (ver nota "long_term" arriba).
  {
    const finalMark = lifecycle['final_onboarding']
    const sentCount = parseInt(lifecycle['long_term_count'] || '0', 10) || 0
    const lastActivity = p.last_seen_at || p.created_at
    const stillAround = daysSince(lastActivity, now) <= LONG_TERM_SUNSET_DAYS
    if (finalMark && sentCount < LONG_TERM_EMAILS.length && stillAround) {
      // Desde cuándo contar los 21 días: el último long_term; si no hay,
      // el envío de final_onboarding; y si ese caducó ('skipped'), el
      // día 30 de la cuenta.
      let sinceIso = lifecycle['long_term']
      if (!sinceIso) {
        sinceIso = finalMark !== 'skipped'
          ? finalMark
          : new Date(new Date(p.created_at).getTime() + FINAL_ONBOARDING_MIN_DAY * 86400000).toISOString()
      }
      if (daysSince(sinceIso, now) >= LONG_TERM_INTERVAL_DAYS) {
        return 'long_term'
      }
    }
  }

  // 3c) Grupo E (correos personalizados v2): practicó en las últimas 48 h, no recibió el E en 21 días y no
  // recibió ningún otro correo en 7. Que de verdad practicó 3+ días esta semana se confirma al enviar.
  if (PERSONAL_V2 && p.free_last_practice_at && hoursSince(p.free_last_practice_at, now) <= PV.V2.PROGRESS_RECENT_HOURS) {
    const lastE = lifecycle['progress_week']
    const gapOk = !lastE || daysSince(lastE, now) >= PV.V2.PROGRESS_GAP_DAYS
    const quietOk = !p.last_marketing_email_at || daysSince(p.last_marketing_email_at, now) >= PV.V2.PROGRESS_QUIET_DAYS
    if (gapOk && quietOk) return 'progress_week'
  }

  // 4) Promoción de membresía "porque sí" (prioridad más baja: solo
  // se manda si nada de lo anterior aplicó).
  // Desactivado por ahora (ver ACTIVE_FREE_PITCH_ENABLED arriba):
  // se deja la lógica lista pero no se manda nada de este tipo hasta
  // que se decida activar promociones recurrentes.
  if (ACTIVE_FREE_PITCH_ENABLED && p.free_first_exercise_at && p.last_seen_at) {
    const lastSent = lifecycle['active_free_pitch']
    const cooldownOk = !lastSent || daysSince(lastSent, now) >= ACTIVE_FREE_USER_COOLDOWN_DAYS
    const stillComingBack = daysSince(p.last_seen_at, now) <= ACTIVE_FREE_USER_LAST_SEEN_MAX_DAYS
    if (ageDays >= ACTIVE_FREE_USER_MIN_DAYS_SINCE_SIGNUP && stillComingBack && cooldownOk) {
      return 'active_free_pitch'
    }
  }

  return null
}

function hoursSince(iso: string, now: number): number {
  return (now - new Date(iso).getTime()) / 3600000
}
function daysSince(iso: string, now: number): number {
  return (now - new Date(iso).getTime()) / 86400000
}

// Las cuentas nuevas escriben free_last_practice_at en cada ejercicio. El
// fallback por fecha mantiene reactivación para cuentas antiguas hasta que
// vuelvan a practicar; NUNCA se usa para limit_reset, que necesita precisión
// de timestamp para evitar un correo incorrecto.
function freeLastPracticeMs(p: Profile): number | null {
  if (p.free_last_practice_at) return new Date(p.free_last_practice_at).getTime()
  if (p.free_daily_date) return new Date(p.free_daily_date + 'T00:00:00Z').getTime()
  return null
}

// ---------------- Decidir el correo de activación de un MIEMBRO nuevo ----------------
// Solo member_activation (pagó y no ha practicado, 24 a 48 h después de
// member_since, una sola vez). La reactivación por inactividad es otro
// camino (runReactivationFor), con sus propias reglas.
function decideMemberEmail(p: Profile, now: number): EmailKey | null {
  const lifecycle = p.lifecycle_emails || {}
  if (p.last_marketing_email_at && hoursSince(p.last_marketing_email_at, now) < MARKETING_EMAIL_MIN_GAP_HOURS) {
    return null
  }
  if (!lifecycle['member_activation'] && p.member_since) {
    const hrsSinceMember = hoursSince(p.member_since, now)
    const practicedSinceMember = !!p.last_practice_at && new Date(p.last_practice_at).getTime() > new Date(p.member_since).getTime()
    if (!practicedSinceMember && hrsSinceMember >= MEMBER_ACTIVATION_MIN_HOURS && hrsSinceMember <= MEMBER_ACTIVATION_MAX_HOURS) {
      return 'member_activation'
    }
  }
  // Anuncio de la academia (una sola vez por persona): para quien NO recibio
  // el correo de activacion (que ya incluye la academia) y ya paso su ventana
  // de 24-48 h, asi nadie se queda sin enterarse. Respeta bajas, rebotes, el
  // freno de 24 h (arriba) y la ventana horaria. APAGADO hasta que el secreto
  // ACADEMIA_ANNOUNCE valga 'on'.
  if (Deno.env.get('ACADEMIA_ANNOUNCE') === 'on' && !lifecycle['academia_announce'] && !lifecycle['member_activation']) {
    const activationWindowClosed = !p.member_since || hoursSince(p.member_since, now) > MEMBER_ACTIVATION_MAX_HOURS
    if (activationWindowClosed) return 'academia_announce'
  }
  return null
}

// ---------------- Caducidad/catch-up de la secuencia por calendario ----------------
// Objetivo: un correo puede retrasarse por el freno de 24h o porque otro
// de mayor prioridad le ganó el turno, pero si pasa DEMASIADO tiempo sin
// mandarse, ya no tiene sentido mandarlo fuera de contexto semanas
// después. En vez de eso, se marca 'skipped' en lifecycle_emails (queda
// registrado que se decidió NO mandarlo a propósito, no que se perdió
// por error) y decideEmail() ya no lo vuelve a ofrecer, porque su check
// es "!lifecycle[key]" y 'skipped' (como cualquier string) ya es un
// valor "truthy".

// Revisa las 4 claves de EXPIRABLE_SCHEDULE y devuelve las que recién
// cruzaron su plazo (SKIP_AFTER_DAYS) sin haberse mandado ni marcado ya.
function findNewlyExpiredKeys(p: Profile, now: number): EmailKeyScheduled[] {
  const lifecycle = p.lifecycle_emails || {}
  const ageDays = (now - new Date(p.created_at).getTime()) / 86400000
  const expired: EmailKeyScheduled[] = []
  for (const item of EXPIRABLE_SCHEDULE) {
    if (!lifecycle[item.key] && ageDays > item.skipAfterDays) {
      expired.push(item.key)
    }
  }
  return expired
}

// Escritura ligera y aparte de sendIfStillEligible: NO manda ningún
// correo, NO toca last_marketing_email_at (no debe contar como si se
// hubiera mandado marketing, para no tapar el paso a otro correo real
// en esta misma pasada). Solo guarda 'skipped' en lifecycle_emails para
// esas claves. Devuelve el lifecycle_emails ya actualizado para que el
// resto de esta pasada (decideEmail) lo use sin tener que releer de la
// base de datos.
async function markExpiredAsSkipped(
  userId: string,
  currentLifecycle: Record<string, string>,
  expiredKeys: EmailKeyScheduled[]
): Promise<Record<string, string>> {
  const merged = Object.assign({}, currentLifecycle)
  for (const key of expiredKeys) merged[key] = 'skipped'
  const { error } = await supabase.from('profiles').update({ lifecycle_emails: merged }).eq('id', userId)
  if (error) console.error(`Error marcando como 'skipped' (${expiredKeys.join(', ')}) para ${userId}:`, error)
  return merged
}

// ---------------- Mandar + registrar ----------------

// ---- Cobro pendiente (2026-10-20) ----
// stripe-webhook pone profiles.payment_failed_at cuando falla una renovación
// y lo borra al recuperarse el pago o al cancelarse del todo. Mientras esa
// fecha exista (hasta PENDING_PAYMENT_MAX_DAYS días, por si nunca llegara el
// aviso de cancelación) la persona ya tiene una suscripción por cobrar y NO
// debe recibir campañas de "hazte miembro". Se consulta aparte y a prueba de
// fallos: si la columna aún no existe (migración sin aplicar) se ignora y el
// envío funciona exactamente como antes.
const PENDING_PAYMENT_MAX_DAYS = 45

function pendingPaymentCutoffIso(): string {
  return new Date(Date.now() - PENDING_PAYMENT_MAX_DAYS * 86400000).toISOString()
}

async function loadPendingPaymentIds(): Promise<Set<string>> {
  const ids = new Set<string>()
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id')
      .not('payment_failed_at', 'is', null)
      .gte('payment_failed_at', pendingPaymentCutoffIso())
      .limit(1000)
    if (!error) for (const r of data || []) ids.add(r.id as string)
  } catch (_e) { /* sin la columna o sin red: no se excluye a nadie */ }
  // (2026-11-16) Tambien quien tiene un episodio ABIERTO de recuperacion de
  // pagos (tabla payment_recovery): ese correo lo manda la recuperacion, no
  // las campanas de "hazte miembro".
  try {
    const { data, error } = await supabase
      .from('payment_recovery')
      .select('user_id')
      .is('closed_at', null)
      .limit(1000)
    if (!error) for (const r of data || []) ids.add(r.user_id as string)
  } catch (_e) { /* sin la tabla: no se excluye a nadie por este motivo */ }
  return ids
}

async function hasPendingPayment(userId: string): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('payment_failed_at')
      .eq('id', userId)
      .maybeSingle()
    if (!error && data && data.payment_failed_at &&
        Date.parse(data.payment_failed_at as string) >= Date.parse(pendingPaymentCutoffIso())) return true
  } catch (_e) { /* sigue con la comprobacion de recuperacion */ }
  try {
    const { data: rec, error: recErr } = await supabase
      .from('payment_recovery')
      .select('user_id')
      .eq('user_id', userId)
      .is('closed_at', null)
      .maybeSingle()
    return !recErr && !!rec
  } catch (_e) {
    return false
  }
}

// Vuelve a leer is_member y lifecycle_emails EN ESTE MOMENTO (no el
// valor que traía la lista original, que pudo quedar viejo mientras
// se mandaban los correos anteriores de esta misma corrida), manda
// el correo que corresponde, y si se mandó, registra el envío tanto
// en lifecycle_emails[key] como en last_marketing_email_at (el
// freno global de "no más de uno cada 24h").
//
// expectedIsMember: para los 11 correos de cuenta gratis de siempre
// es false (el default, no hace falta pasarlo). Para los 2 correos
// nuevos de miembros (ver MEMBER_ONLY_KEYS) es true: así, si alguien
// se dio de baja o se hizo miembro justo entre que se decidió el
// correo y este momento, no se manda a la audiencia equivocada.
async function sendIfStillEligible(
  userId: string,
  email: string | null,
  key: EmailKey,
  expectedIsMember: boolean = false,
  manual: boolean = false
): Promise<boolean> {
  if (!email) return false
  const { data: fresh } = await supabase
    .from('profiles')
    .select('is_member, lifecycle_emails, email_opt_out_at, display_name, free_first_exercise_at, email_invalid, email_paused_until, last_marketing_email_at, checkout_started_at')
    .eq('id', userId)
    .maybeSingle()
  if (!fresh || fresh.is_member !== expectedIsMember) return false
  // Cobro pendiente en Stripe: no se le manda ninguna campaña de cuenta
  // gratis (conversión, límite, checkout...). Salvo envío manual de Leo.
  if (!manual && !expectedIsMember && (await hasPendingPayment(userId))) return false
  if (fresh.email_opt_out_at) return false // se dio de baja de estos correos
  // Correo rebotado o marcado como spam (lo pone resend-webhook): ninguna
  // automatización le escribe más (2026-10-08).
  if (fresh.email_invalid) return false
  // Pausa por rebote no permanente (2026-11-15): por direccion y sin vencimiento.
  if (isEmailPaused(fresh)) return false
  // Checkout: re-verificar con datos frescos que sigue siendo el intento
  // más reciente y que esta etapa todavía le toca (conversión, intento
  // nuevo o envío duplicado cancelan el correo).
  if (!manual && (key === 'checkout_abandoned' || key === 'checkout_followup')) {
    const stageNow = checkoutStage(
      { checkout_started_at: fresh.checkout_started_at, lifecycle_emails: fresh.lifecycle_emails },
      Date.now()
    )
    if (stageNow !== key) return false
  }

  // long_term rota por LONG_TERM_EMAILS: se elige el siguiente de la
  // lista según cuántos ya se le mandaron a esta persona. Se detiene
  // sola cuando se acaba la lista (a propósito NO da la vuelta, a
  // diferencia de las variantes de abajo).
  const freshLifecycle: Record<string, string> = fresh.lifecycle_emails || {}
  const longTermIdx = parseInt(freshLifecycle['long_term_count'] || '0', 10) || 0
  if (key === 'long_term' && longTermIdx >= LONG_TERM_EMAILS.length) return false
  if (key === 'academia_announce' && freshLifecycle['academia_announce']) return false // una sola vez por persona

  // Variantes de los correos de reactivación (reactivation_3d de cuentas
  // gratis): un contador por
  // clave en lifecycle_emails (mismo patrón que long_term_count) elige
  // la siguiente variante EN ORDEN, y al llegar al final vuelve a
  // empezar (%), para que nadie reciba el mismo texto palabra por
  // palabra en cada episodio de inactividad.
  const variantList = REACTIVATION_VARIANTS[key]
  let variantIdx = -1
  let content: EmailContent
  if (key === 'long_term') {
    content = LONG_TERM_EMAILS[longTermIdx]
  } else if (variantList) {
    variantIdx = (parseInt(freshLifecycle[`${key}_count`] || '0', 10) || 0) % variantList.length
    content = variantList[variantIdx]
  } else if (key === 'day1') {
    // day1 reconoce si ya hizo su primera práctica (no le habla como
    // si todavía no hubiera empezado nada).
    content = fresh.free_first_exercise_at ? DAY1_PRACTICED_CONTENT : EMAIL_CONTENT.day1
  } else {
    content = EMAIL_CONTENT[key]
  }

  // Seguimiento educativo (3 dic 2026): con lo que el sitio sabe de este alumno (public.learning_profile, la misma
  // fuente que usarán la pantalla Hoy, Mi ruta y Riso). Si ya practicó hoy, el recordatorio de volver no se manda.
  // Si el perfil no responde, el correo sale igual que siempre (nunca se bloquea un envío por esto).
  let v2Campaign: string | null = null
  if (!expectedIsMember && LC.PERSONAL_KEYS.has(key)) {
    const lp = await learningProfile(userId)
    if (!manual && LC.shouldSkipReminder(key, lp)) return false
    // Grupo B (v2): si solo practicó un día, texto propio con su tema y un botón a continuar. Si no, lo de siempre.
    const b = PERSONAL_V2 && key === 'reactivation_3d' ? PV.contentB(lp, P) : null
    if (b) { content = b as EmailContent; v2Campaign = 'B' }
    else content = LC.applyLearning(content, LC.learningBlock(lp, P, { academia: Deno.env.get('EMAILS_ACADEMIA') === '1' }))
  }
  // «Tus ejercicios de hoy ya están» con el repaso que vio en «Para mañana» (8 dic 2026). APAGADO hasta evaluar el experimento 3
  // (segundo día, 18 dic): encenderlo antes mezclaría sus mediciones. Si el perfil no responde, sale el correo de siempre.
  if (LIMIT_RESET_PREPARADO && !expectedIsMember && key === 'limit_reset') {
    const lp = await learningProfile(userId)
    if (lp && !manual && lp.practiced_today === true) return false
    content = LC.applyLearning(content, LC.preparadoBlock(lp, P))
  }
  // Grupo A (v2): se registró y nunca practicó. Un botón directo a la primera práctica.
  if (PERSONAL_V2 && key === 'abandoned_signup') { content = PV.contentA(false, P) as EmailContent; v2Campaign = 'A' }
  // Grupo G (v2): recordatorio del día siguiente con su perfil real. Si ya practicó hoy, no sale.
  if (key === 'day_after') {
    if (!DAY_AFTER) return false
    const lp = await learningProfile(userId)
    if (!lp || (!manual && lp.practiced_today === true)) return false
    const g = PV.contentG(lp, P)
    if (!g) return false
    content = g as EmailContent
    v2Campaign = 'G'
  }
  // Grupo E (v2): confirma con sus sesiones reales que practicó 3+ días distintos en los últimos 7.
  if (key === 'progress_week') {
    if (!PERSONAL_V2) return false
    const since = new Date(Date.now() - 7 * 86400000).toISOString()
    const { data: ss, error: ssErr } = await supabase.from('progress_sessions').select('created_at').eq('user_id', userId).gt('created_at', since).limit(500)
    if (ssErr) return false
    const lp = await learningProfile(userId)
    const e = PV.contentE(lp || {}, PV.distinctDays((ss || []).map((r: any) => r.created_at)), P)
    if (!e) return false
    content = e as EmailContent
    v2Campaign = 'E'
  }
  // Grupo C (4 dic 2026): pago a medias con su progreso real y la oferta real del momento. Para medir, 1 de cada 10
  // (fijo por persona) recibe el correo general de siempre (marca <clave>_gen) en vez de no recibir nada.
  let genMarker = false
  if (PERSONAL_V2 && (key === 'checkout_abandoned' || key === 'checkout_followup')) {
    if (!manual && PV.isControl(userId, key)) {
      genMarker = true
    } else {
      const c = key === 'checkout_abandoned' ? PV.contentC1(await learningProfile(userId), await ofertaActual(), P) : PV.contentC2(P)
      if (c) { content = c as EmailContent; v2Campaign = 'C' }
    }
  }
  // Grupo de control (v2): 1 de cada 10, fijo por persona. Se registra como si hubiera salido (para que siga el
  // mismo calendario que quien sí lo recibe) con la marca <clave>_control, pero NO se manda nada.
  if (v2Campaign && !manual && PV.isControl(userId, key)) {
    const nowIso = new Date().toISOString()
    const merged: Record<string, string> = Object.assign({}, freshLifecycle, { [key]: nowIso, [`${key}_control`]: nowIso })
    if (key === 'day_after') { if (freshLifecycle['day_after']) merged['day_after_prev'] = freshLifecycle['day_after']; else delete merged['day_after_prev'] }
    const { error: cErr } = await supabase.from('profiles').update({ lifecycle_emails: merged }).eq('id', userId)
    if (cErr) console.error(`Error registrando el grupo de control de "${key}" para ${userId}:`, cErr)
    return false
  }

  // Bienvenida: reserva atómica antes de mandar (welcome_claimed_at con
  // lease de WELCOME_CLAIM_LEASE_MINUTES). Si el trigger llega dos veces
  // o coincide con el Cron, solo quien gana la reserva la manda.
  if (key === 'welcome') {
    if (freshLifecycle['welcome']) return false
    const cutoff = new Date(Date.now() - WELCOME_CLAIM_LEASE_MINUTES * 60000).toISOString()
    const { data: claimed, error: claimError } = await supabase
      .from('profiles')
      .update({ welcome_claimed_at: new Date().toISOString() })
      .eq('id', userId)
      .is('lifecycle_emails->>welcome', null)
      .or(`welcome_claimed_at.is.null,welcome_claimed_at.lt.${cutoff}`)
      .select('id')
    if (claimError) console.error('Error reservando la bienvenida:', claimError)
    if (!claimed || !claimed.length) return false
  }

  // Garantía de oferta real (4 dic 2026): los textos fijos dicen $2 USD al mes y $20 USD al año. Si Stripe tiene
  // otros precios, ningún correo que mencione precios sale (y queda en el registro) hasta actualizar los textos.
  if (v2Campaign !== 'C' && /USD/.test(String(content.bodyHtml) + String(content.subject) + String(content.preheader))) {
    const o = await ofertaActual()
    // 8 dic 2026: el precio base de Stripe está en MXN (37/370) y el cobro en dólares sale de su opción de moneda
    // USD. Vale cualquiera de las dos si es exactamente 2/20 USD; si no, el correo sigue sin salir.
    const usdOk = o && ((o.moneda === 'USD' && o.mensual === 2 && o.anual === 20) || (o.usd && o.usd.mensual === 2 && o.usd.anual === 20))
    if (!o || !usdOk) {   // sin lectura de Stripe tampoco sale: no se promete un precio sin comprobarlo (8 dic)
      console.error(o ? `Precios de Stripe (${o.mensual}/${o.anual} ${o.moneda}; USD ${o.usd ? o.usd.mensual + '/' + o.usd.anual : 'sin opción'}) distintos a los textos de los correos: "${key}" no se envía.` : `No se pudo comprobar el precio en Stripe: "${key}" no se envía (se reintenta en la próxima pasada).`)
      return false
    }
  }

  // Lugar del freno global (máx. 1 correo no transaccional por usuario cada
  // 24h), reservado de forma ATÓMICA antes de mandar: si otro proceso (o
  // otra función, como racha o encuesta) lo tomó en el último día, este
  // correo se cancela. El modo manual de prueba lo salta, como siempre.
  let slotIso: string | null = null
  if (!manual && !NO_COOLDOWN_KEYS.has(key)) {
    slotIso = new Date().toISOString()
    const slotCutoff = new Date(Date.now() - (MARKETING_EMAIL_MIN_GAP_HOURS * 60 - MARKETING_SLOT_TOLERANCE_MINUTES) * 60000).toISOString()
    const { data: slot, error: slotError } = await supabase
      .from('profiles')
      .update({ last_marketing_email_at: slotIso })
      .eq('id', userId)
      .or(`last_marketing_email_at.is.null,last_marketing_email_at.lt.${slotCutoff}`)
      .select('id')
    if (slotError) console.error('Error reservando el lugar del freno global:', slotError)
    if (!slot || !slot.length) return false
  }

  // Experiencia (fase 3): solo en el texto general de los correos elegidos, nunca en variantes de experimento.
  let xpTotal: number | null = null
  if (XP_CORREOS && !v2Campaign && !genMarker && XP.XP_KEYS.has(key)) {
    try {
      const { data: xr } = await supabase.rpc('xp_resumenes', { p_users: [userId] })
      const resumen = Array.isArray(xr) && xr[0] ? xr[0].resumen : null
      const ult = parseInt(freshLifecycle['xp_ultimo'] || '', 10)
      const bloque = XP.bloqueExperiencia(key, resumen, { site: SITE, miembro: expectedIsMember, estiloP: P,
        frase: parseInt(freshLifecycle['xp_frase'] || '0', 10) || 0, xpUltimoCorreo: Number.isFinite(ult) ? ult : null })
      if (bloque) { content = XP.aplicarExperiencia(content, bloque) as EmailContent; xpTotal = bloque.total }
    } catch (e) { console.error('Experiencia no disponible para el correo (sale sin ese bloque):', e) }
  }

  const okToSend = await sendEmailFor(key, email, userId, personalize(content, fresh.display_name))
  if (!okToSend) {
    // Se libera la reserva para que el Cron la reintente.
    if (key === 'welcome') await supabase.from('profiles').update({ welcome_claimed_at: null }).eq('id', userId)
    // Y se devuelve el lugar del freno global, porque no salió nada.
    if (slotIso) {
      await supabase
        .from('profiles')
        .update({ last_marketing_email_at: fresh.last_marketing_email_at ?? null })
        .eq('id', userId)
        .eq('last_marketing_email_at', slotIso)
    }
    return false
  }

  const nowIso = new Date().toISOString()
  const extra: Record<string, string> = { [key]: nowIso }
  if (key === 'long_term') extra['long_term_count'] = String(longTermIdx + 1)
  if (variantIdx >= 0) extra[`${key}_count`] = String(variantIdx + 1)
  // Marca de que salió la versión v2 (para medir contra el grupo de control).
  if (v2Campaign) extra[`${key}_v2`] = nowIso
  if (genMarker) extra[`${key}_gen`] = nowIso
  if (xpTotal !== null) { extra['xp_ultimo'] = String(xpTotal); extra['xp_frase'] = String((parseInt(freshLifecycle['xp_frase'] || '0', 10) || 0) + 1) }
  if (key === 'day_after' && freshLifecycle['day_after']) extra['day_after_prev'] = freshLifecycle['day_after']
  const mergedLifecycle = Object.assign({}, freshLifecycle, extra)
  const updatePayload: Record<string, unknown> = { lifecycle_emails: mergedLifecycle }
  if (key === 'welcome') updatePayload.welcome_claimed_at = null
  // "welcome" no cuenta para el freno global de 24h (ver
  // NO_COOLDOWN_KEYS): se registra en lifecycle_emails para no
  // repetirse, pero NO se guarda en last_marketing_email_at, así no
  // le tapa el paso a abandoned_signup (ni a nada más) unas horas
  // después.
  if (!NO_COOLDOWN_KEYS.has(key)) {
    updatePayload.last_marketing_email_at = nowIso
  }
  const { error } = await supabase.from('profiles').update(updatePayload).eq('id', userId)
  if (error) console.error(`Error registrando el envío de "${key}" para ${userId}:`, error)
  return true
}

// ---------------- Vista previa v2 (cuentas de prueba del Profe Leo) ----------------
const V2_PREVIEW_ALLOWED = /@(?:[a-z0-9-]+\.)*(?:inglesconleo|spanishbyleo)\.com$|fiocchetta/i
async function sendV2Preview(email: string, group: string): Promise<Record<string, unknown>> {
  if (!email || !V2_PREVIEW_ALLOWED.test(email)) return { ok: false, error: 'solo cuentas de prueba propias' }
  if (!['A', 'B', 'E', 'F'].includes(group)) return { ok: false, error: 'group debe ser A, B, E o F' }
  const { data: prof } = await supabase.from('profiles').select('id, is_member, display_name, email_opt_out_at, email_invalid').eq('email', email).maybeSingle()
  if (!prof) return { ok: false, error: 'no existe esa cuenta' }
  if (prof.email_opt_out_at || prof.email_invalid) return { ok: false, error: 'la cuenta está dada de baja o su correo es inválido: no se envía' }
  const member = prof.is_member === true
  const lp = (await learningProfile(prof.id)) || {}
  let content: any = null
  let note = ''
  if (group === 'A') content = PV.contentA(member, P)
  if (group === 'B') { content = PV.contentB(lp, P); if (!content) note = 'B no aplica: el perfil no muestra exactamente 1 día de práctica en 30 (active_days_30=' + (lp as any).active_days_30 + ')' }
  if (group === 'E') {
    const since = new Date(Date.now() - 7 * 86400000).toISOString()
    const { data: ss } = await supabase.from('progress_sessions').select('created_at').eq('user_id', prof.id).gt('created_at', since).limit(500)
    const days7 = PV.distinctDays((ss || []).map((r: any) => r.created_at))
    content = PV.contentE(lp, days7, P)
    if (!content) note = 'E no aplica: ' + days7 + ' días con práctica en los últimos 7 (se necesitan 3)'
  }
  if (group === 'F') {
    if (!member) return { ok: false, error: 'F es para miembros' }
    const never = !(lp as any).last_practice_at
    content = PV.contentF(lp, never, P, await leoAiAvailable())
  }
  if (!content) return { ok: true, sent: false, note }
  content = Object.assign({}, content, { subject: '[Prueba] ' + content.subject })
  const links = await unsubLinks(prof.id)
  const ok = await sendViaResend(email, content.subject, emailShell(personalize(content, prof.display_name), links.page), links.oneClick)
  return { ok, sent: ok, group, member, kind: content.kind || null, cta: content.ctaUrl }
}

async function sendEmailFor(key: EmailKey, to: string, userId: string, override?: EmailContent): Promise<boolean> {
  const content = override || EMAIL_CONTENT[key]
  const links = await unsubLinks(userId)
  return sendViaResend(to, content.subject, emailShell(content, links.page), links.oneClick)
}

async function sendViaResend(to: string, subject: string, html: string, oneClickUnsubUrl: string): Promise<boolean> {
  try {
    const res = await fetch(MARKETING_MAIL_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'x-mail-flow': 'marketing',
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [to],
        reply_to: REPLY_TO_EMAIL,
        subject,
        html,
        // Botón "Cancelar suscripción" de Gmail/Outlook junto al remitente.
        headers: {
          'List-Unsubscribe': `<${oneClickUnsubUrl}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      }),
    })
    if (!res.ok) {
      const detalle = await res.text()
      console.error('Error mandando correo con Resend:', detalle)
      return false
    }
    return true
  } catch (e) {
    console.error('Error mandando correo con Resend:', e)
    return false
  }
}

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

// ---------------- Contenido de cada correo ----------------
// Un solo "molde" (emailShell) con el mismo estilo que ya usa el
// resto del sitio (tarjeta blanca, azul #253ECC, Resend), para no
// repetir el HTML completo 11 veces. Cada correo solo define su
// saludo, título, cuerpo, botón y una nota chiquita al pie.

type EmailContent = {
  // Opcional: versión del título con el nombre de la persona. Usa
  // {name} donde va el nombre. Si no hay nombre, se usa "title".
  titleWithName?: string
  subject: string
  // Texto gris que Gmail muestra junto al asunto en la bandeja de
  // entrada (antes de abrir el correo). Va oculto dentro del correo.
  preheader: string
  greeting: string
  title: string
  bodyHtml: string
  ctaText: string
  ctaUrl: string
  // 'link' = enlace discreto de texto en vez de botón (correos de seguimiento).
  ctaStyle?: 'button' | 'link'
  footerNote: string
  // Frase de cierre antes de la firma de Profe Leo. Por defecto «¡Seguimos aprendiendo!»; '' la omite.
  signoff?: string
  // true: debajo de «Profe Leo» va el lema «Inglés con Leo. Inglés sin miedo.» (correos personalizados v2).
  slogan?: boolean
}

// ---------------- Nombre de la persona (profiles.display_name) ----------------
// Deja solo el primer nombre, con mayúscula inicial, sin símbolos raros
// y escapado para HTML. Si no parece un nombre (vacío, un correo, puros
// números), devuelve '' y el correo sale sin nombre, como antes.
function cleanFirstName(raw: string | null | undefined): string {
  if (!raw) return ''
  let first = String(raw).trim().split(/\s+/)[0] || ''
  if (first.includes('@')) return ''
  first = first.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ'\-]/g, '').slice(0, 20)
  if (first.length < 2) return ''
  first = first.charAt(0).toLocaleUpperCase('es') + first.slice(1).toLocaleLowerCase('es')
  return first.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#39;')
}

// Pone el nombre en el saludo ("¡Hola, Ana! 👋") y, si el correo tiene
// titleWithName, también en el título. Sin nombre, devuelve el correo tal cual.
// Perfil de aprendizaje del alumno (solo lectura, máx. 4 s). null si falla: el correo sale con su texto general.
// Oferta REAL al momento de enviar (4 dic 2026): precios de Stripe (los mismos del formulario de pago) y cursos
// habilitados en academia_courses. Una sola lectura por ejecución. null si algo falla: entonces sale el correo
// general, que no menciona cifras que puedan quedar desactualizadas.
let OFERTA_CACHE: any = undefined
async function ofertaActual(): Promise<any> {
  if (OFERTA_CACHE !== undefined) return OFERTA_CACHE
  OFERTA_CACHE = null
  try {
    const sk = Deno.env.get('STRIPE_SECRET_KEY') || ''
    const ids = [Deno.env.get('STRIPE_PRICE_ID') || '', Deno.env.get('STRIPE_PRICE_ID_ANNUAL') || '']
    if (!sk || !ids[0] || !ids[1]) return null
    const [m, a] = await Promise.all(ids.map((id) => fetch(`https://api.stripe.com/v1/prices/${encodeURIComponent(id)}?expand[]=currency_options`, { headers: { Authorization: `Bearer ${sk}` } }).then((r) => { if (!r.ok) console.error('Stripe no devolvió el precio', r.status); return r.ok ? r.json() : null }).catch(() => null)))
    const { data: cs, error } = await supabase.from('academia_courses').select('course_id, title').eq('enabled', true)
    if (!m || !a || error || !cs || !cs.length || !m.active || !a.active || m.currency !== a.currency) return null
    const titulos: Record<string, string> = {}
    for (const c of cs) if (c.course_id && c.title) titulos[c.course_id] = c.title
    OFERTA_CACHE = { cursos: cs.length, mensual: m.unit_amount / 100, anual: a.unit_amount / 100, moneda: String(m.currency).toUpperCase(), titulos }
    const mu = m.currency === 'usd' ? m.unit_amount : m.currency_options?.usd?.unit_amount
    const au = a.currency === 'usd' ? a.unit_amount : a.currency_options?.usd?.unit_amount
    if (typeof mu === 'number' && typeof au === 'number') OFERTA_CACHE.usd = { mensual: mu / 100, anual: au / 100 }
    console.log(`Oferta leída de Stripe: ${OFERTA_CACHE.mensual}/${OFERTA_CACHE.anual} ${OFERTA_CACHE.moneda}; USD ${OFERTA_CACHE.usd ? OFERTA_CACHE.usd.mensual + '/' + OFERTA_CACHE.usd.anual : 'sin opción'}`)
  } catch (e) {
    console.error('No se pudo leer la oferta actual:', e)
  }
  return OFERTA_CACHE
}

async function learningProfile(userId: string): Promise<any> {
  try {
    const r = await Promise.race([
      supabase.rpc('learning_profile', { p_uid: userId }),
      new Promise((res) => setTimeout(() => res({ data: null, error: 'timeout' }), 4000)),
    ]) as any
    return r && !r.error && r.data && typeof r.data === 'object' ? r.data : null
  } catch (_) {
    return null
  }
}

function personalize(c: EmailContent, rawName: string | null | undefined): EmailContent {
  const name = cleanFirstName(rawName)
  if (!name) return c
  let greeting = c.greeting
  if (greeting.startsWith('¡Hola de nuevo!')) greeting = greeting.replace('¡Hola de nuevo!', `¡Hola de nuevo, ${name}!`)
  else if (greeting.startsWith('¡Hola!')) greeting = greeting.replace('¡Hola!', `¡Hola, ${name}!`)
  const title = c.titleWithName ? c.titleWithName.replace('{name}', name) : c.title
  return Object.assign({}, c, { greeting, title })
}

function emailShell(c: EmailContent, unsubUrl: string): string {
  const ctaHtml = c.ctaStyle === 'link'
    ? `<p class="icl-text" style="text-align:center; margin:22px 0 8px; font-family:${FONT}; font-size:15px;">
      <a href="${c.ctaUrl}" style="color:#3554F0; font-weight:bold; text-decoration:underline;">${c.ctaText}</a>
    </p>`
    : `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:26px auto 8px;"><tr>
      <td align="center" bgcolor="#3554F0" style="background-color:#3554F0; border-radius:10px;">
        <a href="${c.ctaUrl}" style="display:inline-block; padding:15px 32px; font-family:${FONT}; font-size:16px; font-weight:bold; line-height:1.2; color:#FFFFFF; text-decoration:none; border-radius:10px;">${c.ctaText} &rarr;</a>
      </td></tr></table>`
  const signoff = c.signoff === undefined ? '¡Seguimos aprendiendo!' : c.signoff
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${c.subject}</title>
<style>
@media (max-width:600px){ .icl-card{padding:26px 20px !important;} .icl-h1{font-size:22px !important;} }
@media (prefers-color-scheme: dark){ .icl-bg{background-color:#0B0F19 !important;} .icl-card{background-color:#151A26 !important; border-color:#2A3142 !important;} .icl-text{color:#E7E9EF !important;} .icl-h1{color:#FFFFFF !important;} .icl-muted{color:#A3AAB8 !important;} .icl-box{background-color:#1C2440 !important;} }
</style></head>
<body style="margin:0; padding:0; background-color:#F2F3F5;">
<div style="display:none; max-height:0; overflow:hidden; opacity:0; color:transparent;">${c.preheader}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="icl-bg" bgcolor="#F2F3F5" style="background-color:#F2F3F5;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
<tr><td bgcolor="#0B0F19" style="background-color:#0B0F19; border-radius:14px 14px 0 0; padding:18px 28px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td valign="middle" width="44"><img src="https://inglesconleo.com/icon-192.png" width="44" height="44" alt="Inglés con Leo" style="display:block; font-family:${FONT}; font-size:11px; color:#FFFFFF; width:44px; height:44px; border:0; border-radius:10px;"></td>
<td valign="middle" style="padding-left:12px; font-family:${FONT};"><span style="font-size:17px; font-weight:bold; color:#FFFFFF;">Inglés con Leo</span><br><span style="font-size:12px; color:#9DB0FF;">Academia de inglés &middot; Inglés sin miedo</span></td>
</tr></table></td></tr>
<tr><td height="4" bgcolor="#3554F0" style="background-color:#3554F0; height:4px; font-size:0; line-height:0;">&nbsp;</td></tr>
<tr><td class="icl-card" bgcolor="#FFFFFF" style="background-color:#FFFFFF; padding:34px 34px 30px; border:1px solid #E4E6EB; border-top:0; border-radius:0 0 14px 14px; font-family:${FONT};">
<p class="icl-text" style="margin:0 0 6px; font-size:15px; color:#1B2333;">${c.greeting}</p>
<h1 class="icl-h1" style="margin:0 0 18px; font-family:${FONT}; font-size:24px; line-height:1.3; color:#0B0F19;">${c.title}</h1>
${c.bodyHtml}
${ctaHtml}
${signoff ? `<p class="icl-text" style="margin:26px 0 0; font-size:15px; line-height:1.6; color:#1B2333;"><strong>${signoff}</strong></p>` : ''}
<p class="icl-text" style="margin:14px 0 0; font-size:15px; line-height:1.4; color:#1B2333;"><strong>Profe Leo</strong><br><span class="icl-muted" style="font-size:13px; color:#6B7280;">${c.slogan ? 'Inglés con Leo. Inglés sin miedo.' : 'Fundador de Inglés con Leo'}</span></p>
<p class="icl-muted" style="margin:18px 0 0; font-size:13px; line-height:1.6; color:#6B7280;">${c.footerNote}</p>
</td></tr>
<tr><td align="center" class="icl-muted" style="padding:16px 18px 0; font-family:${FONT}; font-size:12px; line-height:1.6; color:#8A909C;">
Recibes este correo porque tienes una cuenta en Inglés con Leo.<br>
<a href="${unsubUrl}" style="color:#8A909C;">Ya no quiero recibir estos correos</a>
</td></tr>
</table></td></tr></table>
</body></html>`
}

// Estilos compartidos de los correos (identidad 2026-11-29: negro como color de
// marca y azul eléctrico #3554F0 para lo que se toca). Estilos en línea y tablas
// para que se vean igual en Gmail, Outlook y el celular.
const FONT = 'Arial, Helvetica, sans-serif'
const P = 'margin:0 0 16px; color:#1B2333; font-size:15px; line-height:1.65;'
// Cajita azul clara para el "mini tip" de inglés de cada correo: le da
// a la persona algo útil por abrirlo, no solo un "vuelve a practicar".
const BOX = 'background-color:#EEF1FE; border-left:4px solid #3554F0; border-radius:10px; padding:14px 16px; margin:4px 0 20px; color:#1B2333; font-size:15px; line-height:1.6;'
const LINK = 'color:#3554F0; font-weight:bold;'

// Lista de beneficios con palomitas azules (tabla: se ve igual en todos los clientes).
function checkList(items: string[]): string {
  const rows = items.map((t) =>
    `<tr><td valign="top" style="padding:4px 10px 4px 0; font-size:15px; line-height:1.5; color:#3554F0; font-weight:bold;">&#10003;</td><td class="icl-text" style="padding:4px 0; font-size:15px; line-height:1.5; color:#1B2333;">${t}</td></tr>`
  ).join('')
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 18px;">${rows}</table>`
}

// Riso: el asistente de la academia (complementa al Profe Leo, nunca es el
// argumento principal). Solo se presenta con esta tarjeta en la bienvenida de
// miembros y en membership_intro; en los demás correos se menciona con una frase
// distinta en cada uno, para que ningún correo se sienta repetido.
function risoNote(text: string): string {
  return `<div class="icl-box" style="${BOX}"><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr><td valign="top" width="64" style="padding:0 14px 0 0;"><img src="https://inglesconleo.com/riso/img/riso-correo.png" width="64" height="95" alt="Riso AI" style="display:block; width:64px; height:95px; border:0;"></td><td valign="top"><span style="display:block; margin:0 0 4px; font-size:12px; font-weight:bold; letter-spacing:0.6px; text-transform:uppercase; color:#3554F0;">Riso AI, el asistente de la academia</span>${text}</td></tr></table></div>`
}

const EMAIL_CONTENT: Record<EmailKey, EmailContent> = {
  // long_term no usa esta entrada: su contenido sale de
  // LONG_TERM_EMAILS según long_term_count (ver sendIfStillEligible).
  // Se deja un getter para cumplir con el tipo sin duplicar texto.
  get long_term() { return LONG_TERM_EMAILS[0] },
  // progress_week (grupo E) arma su texto con datos reales en sendIfStillEligible (PV.contentE). Esta entrada
  // solo cumple con el tipo; nunca se manda tal cual.
  // day_after (grupo G) arma su texto con el perfil real en sendIfStillEligible (PV.contentG).
  get day_after() { return PV.contentG({}, P) as EmailContent },
  get progress_week() { return PV.contentE({}, PV.V2.PROGRESS_MIN_DAYS, P) as EmailContent },
  welcome: {
    subject: 'Tu cuenta está lista: empieza hoy, inglés sin miedo',
    preheader: 'Practica gratis y descubre tu nivel de inglés en unos minutos.',
    greeting: '¡Hola!',
    title: 'Tu cuenta gratis ya está activa',
    titleWithName: '{name}, tu cuenta gratis ya está activa',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      Gracias por unirte a Inglés con Leo. Desde hoy puedes practicar gramática,
      vocabulario, listening, writing y speaking con ejercicios pensados para
      hispanohablantes: cortos, claros y con la explicación en español.
    </p>
    <div class="icl-box" style="${BOX}">
      <strong>Mi consejo para empezar bien:</strong> si no conoces tu nivel, haz primero el
      <a href="${SITE}/test-de-nivel-de-ingles.html" style="${LINK}">test de nivel</a>.
      Así los ejercicios no se te hacen ni muy fáciles ni imposibles.
    </div>
    <p class="icl-text" style="${P}">
      Tu cuenta gratis incluye 6 ejercicios al día y tu progreso queda guardado.
      Lo que más funciona es practicar un poco con regularidad.
    </p>
    <p class="icl-text" style="${P}">
      Además, con tu cuenta tienes gratis el curso completo de TO BE en la academia:
      5 lecciones cortas, la evaluación y tu primera insignia.
      <a href="${SITE}/academia.html?curso=to-be&amp;desde=correo-bienvenida" style="${LINK}">Empezar el curso TO BE</a>.
    </p>`,
    ctaText: 'Hacer mi primer ejercicio',
    ctaUrl: `${SITE}/practica.html`,
    footerNote: 'Si tienes alguna duda, responde este correo. Leeré personalmente tu mensaje.',
  },
  abandoned_signup: {
    subject: '¿«I have 25 years» o «I am 25 years old»?',
    preheader: 'Muchas personas lo dicen mal al principio. Descubre la respuesta.',
    greeting: '¡Hola de nuevo!',
    title: 'Una pregunta rápida',
    titleWithName: '{name}, una pregunta rápida',
    bodyHtml: `
    <p class="icl-text" style="${P}">¿Cuál es la correcta?</p>
    <div class="icl-box" style="${BOX}">
      A) I have 25 years.<br>
      B) I am 25 years old.
    </div>
    <p class="icl-text" style="${P}">
      Es la <strong>B</strong>. En inglés la edad se dice con <em>to be</em>
      (ser o estar), no con <em>have</em>. Si pensaste en la A, es uno de los
      errores más comunes entre hispanohablantes.
    </p>
    <p class="icl-text" style="${P}">
      Así son los ejercicios de tu cuenta: cortos, prácticos y con la explicación
      en español en cuanto contestas. Tu cuenta ya está lista para tu primer ejercicio.
    </p>`,
    ctaText: 'Hacer mi primer ejercicio',
    ctaUrl: `${SITE}/practica.html`,
    footerNote: '¿Tuviste algún problema al entrar? Responde este correo y te ayudo.',
  },
  // reactivation_3d no usa esta entrada directamente: su contenido
  // sale de REACTIVATION_VARIANTS.reactivation_3d según
  // reactivation_3d_count (ver sendIfStillEligible). Se deja un
  // getter para cumplir con el tipo sin duplicar texto, igual que
  // long_term arriba.
  get reactivation_3d() { return REACTIVATION_VARIANTS.reactivation_3d![0] },
  day1: {
    subject: '¿«People is» o «people are»? La regla en 10 segundos',
    preheader: 'Un error que aparece incluso en nivel intermedio.',
    greeting: '¡Hola!',
    title: 'El tip de hoy',
    titleWithName: '{name}, este es el tip de hoy',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      Se dice <strong>people are</strong>. En español «la gente» es singular,
      pero en inglés <em>people</em> es plural, igual que <em>police</em>.
    </p>
    <div class="icl-box" style="${BOX}">
      ✗ People is very friendly here.<br>
      ✓ People are very friendly here.
    </div>
    <p class="icl-text" style="${P}">
      Ayer creaste tu cuenta. Hoy te propongo algo sencillo: una sesión corta de
      ejercicios para empezar con buen ritmo. Tu progreso se guarda solo.
    </p>`,
    ctaText: 'Practicar ahora',
    ctaUrl: `${SITE}/practica.html`,
    footerNote: '¿Tienes alguna duda? Responde este correo y te ayudo.',
  },
  day3: {
    subject: '¿Hasta qué nivel llegas en English Rush? 🎮',
    preheader: 'Preguntas rápidas, tres vidas y cada vez más difícil. ¿Aceptas el reto?',
    greeting: '¡Hola!',
    title: 'Te reto a una partida de English Rush',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      English Rush es el juego gratis de Inglés con Leo: preguntas rápidas de
      vocabulario, gramática y listening, con tiempo. Tienes 3 vidas, y cada
      5 aciertos subes de nivel.
    </p>
    <div class="icl-box" style="${BOX}">
      <strong>Reto:</strong> llega al nivel 4 sin perder ni una vida.
      Parece fácil, hasta que empieza a correr el tiempo.
    </div>
    <p class="icl-text" style="${P}">
      Es una forma divertida de practicar en los días en que no tienes ganas de estudiar.
    </p>`,
    ctaText: 'Jugar una partida',
    ctaUrl: `${SITE}/juego.html`,
    footerNote: '¿Hasta qué nivel llegaste? Responde este correo y cuéntamelo.',
  },
  day5: {
    subject: '¿«Make» o «do»? El truco para elegir bien',
    preheader: 'Una regla sencilla para dejar de dudar entre los dos.',
    greeting: '¡Hola!',
    title: 'El truco para «make» y «do»',
    titleWithName: '{name}, el truco para «make» y «do»',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      En español los dos se traducen como «hacer», pero en inglés se reparten así:
    </p>
    <div class="icl-box" style="${BOX}">
      <strong>do</strong> = actividades y tareas: <em>do homework, do the dishes</em><br>
      <strong>make</strong> = crear o producir algo: <em>make a cake, make a decision</em>
    </div>
    <p class="icl-text" style="${P}">
      La mejor forma de fijarlo es practicarlo. Una sesión corta y tu progreso se guarda solo.
    </p>`,
    ctaText: 'Practicar make y do',
    ctaUrl: `${SITE}/practica.html`,
    footerNote: '¿Tienes alguna duda? Responde este correo y te ayudo.',
  },
  membership_intro: {
    subject: 'Del ejercicio suelto a la academia completa, por $2 USD al mes',
    preheader: 'Cursos paso a paso, práctica sin límite y un plan de estudio hecho para ti.',
    greeting: '¡Hola!',
    title: 'Da el siguiente paso con tu inglés',
    titleWithName: '{name}, da el siguiente paso con tu inglés',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      Hace unos días creaste tu cuenta en Inglés con Leo. La práctica gratis es un
      buen comienzo, y hoy quiero mostrarte lo que te espera dentro de la academia.
    </p>
    <p class="icl-text" style="${P}">
      La membresía te da acceso completo a <strong>Inglés sin miedo</strong>, la forma de
      enseñar inglés que he desarrollado en más de 12 años de experiencia: sencilla,
      práctica y pensada para que avances paso a paso.
    </p>
    ${checkList([
      'Cursos paso a paso con evaluaciones e insignias',
      'Práctica ilimitada de ejercicios en las 5 habilidades',
      'Plan de estudio personalizado según tu nivel',
      'Repaso de errores y seguimiento de tu progreso',
      'Clases interactivas y mucho más',
    ])}
    ${risoNote('Riso AI complementa mi método con inteligencia artificial: cuando un ejercicio no te queda claro, te ayuda a entender qué pasó y a reforzarlo.')}
    <p class="icl-text" style="${P}">
      Todo por <strong>$2 USD al mes</strong>, o <strong>$20 USD al año</strong>
      (equivale a 2 meses gratis).
    </p>`,
    ctaText: 'Conocer la membresía',
    ctaUrl: `${SITE}/miembros.html`,
    footerNote: 'Tu cuenta gratis sigue disponible con 6 ejercicios al día, si prefieres continuar así.',
  },
  reactivation_day14: {
    subject: '3 frases para retomar tu inglés hoy',
    preheader: 'Tu progreso sigue guardado. Retomar es más fácil de lo que parece.',
    greeting: '¡Hola!',
    title: 'Retomar es más fácil de lo que parece',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      Si el inglés se quedó en pausa estas semanas, es algo muy normal. Aquí tienes
      3 frases que sirven justo para este momento:
    </p>
    <div class="icl-box" style="${BOX}">
      <strong>I'm back!</strong> ¡Ya regresé!<br>
      <strong>Where was I?</strong> ¿En qué me quedé?<br>
      <strong>Let's pick up where we left off.</strong> Sigamos donde nos quedamos.
    </div>
    <p class="icl-text" style="${P}">
      Tu cuenta y tu progreso siguen guardados. Una sesión corta hoy es suficiente para retomar.
    </p>`,
    ctaText: 'Seguir donde me quedé',
    ctaUrl: `${SITE}/practica.html`,
    footerNote: 'Si algo te hizo dejar de practicar, cuéntamelo respondiendo este correo. Tu opinión me ayuda a mejorar Inglés con Leo.',
  },
  final_onboarding: {
    subject: '¿Cuánto ha avanzado tu inglés? Compruébalo',
    preheader: 'Una forma rápida de ver dónde estás y qué practicar después.',
    greeting: '¡Hola!',
    title: 'Mira dónde está tu inglés hoy',
    titleWithName: '{name}, mira dónde está tu inglés hoy',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      Ya pasaron unas semanas desde que creaste tu cuenta. Dos ideas para lo que sigue:
    </p>
    <div class="icl-box" style="${BOX}">
      <strong>1. Haz el test de nivel.</strong> Te da una referencia de dónde estás
      hoy y qué te conviene practicar.<br><br>
      <strong>2. Practica un poco con regularidad.</strong> Tus ejercicios gratis de
      cada día te esperan en la página de práctica.
    </div>
    <p class="icl-text" style="${P}">
      Y si quieres avanzar con una guía completa, la membresía te da los cursos paso a
      paso del Profe Leo, práctica sin límite y un plan de estudio que se ajusta a tus
      errores. Cuando necesitas una explicación adicional, Riso AI te acompaña. $2 USD al mes.
    </p>
    <p class="icl-text" style="${P}">
      <a href="${SITE}/miembros.html" style="${LINK}">Ver lo que incluye la membresía</a>
    </p>`,
    ctaText: 'Hacer el test de nivel',
    ctaUrl: `${SITE}/test-de-nivel-de-ingles.html`,
    footerNote: '¿Tienes alguna duda? Responde este correo y te ayudo.',
  },
  limit_reached: {
    subject: 'Completaste tus 6 ejercicios de hoy. ¿Seguimos?',
    preheader: 'Puedes continuar mañana gratis o seguir hoy mismo sin límite diario.',
    greeting: '¡Hola!',
    title: '¡Excelente trabajo! Completaste tus 6 ejercicios del día',
    titleWithName: '¡Excelente trabajo, {name}! Completaste tus 6 ejercicios del día',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      Llegar al tope de tu cuenta gratis muestra constancia, y eso es justo lo que
      hace avanzar en inglés. Ahora tienes dos caminos:
    </p>
    <div class="icl-box" style="${BOX}">
      <strong>Continuar mañana:</strong> tus 6 ejercicios gratis se renuevan cada día.<br><br>
      <strong>Seguir hoy sin límite diario:</strong> con la membresía practicas todo lo
      que quieras, por $2 USD al mes (o $20 USD al año).
    </div>
    <p class="icl-text" style="${P}">
      Además, la membresía te abre los cursos paso a paso del Profe Leo y tu plan de
      estudio. Si un ejercicio te deja con dudas, Riso AI te ayuda a entender el porqué.
    </p>`,
    ctaText: 'Seguir practicando hoy',
    ctaUrl: `${SITE}/miembros.html`,
    footerNote: 'Si prefieres continuar mañana, perfecto: tus ejercicios gratis te esperan.',
  },
  limit_reset: {
    subject: 'Tus 6 ejercicios gratis de hoy ya están disponibles',
    preheader: 'Elige una habilidad y sigue avanzando.',
    greeting: '¡Hola!',
    title: 'Hoy tienes 6 ejercicios gratis de nuevo',
    titleWithName: '{name}, hoy tienes 6 ejercicios gratis de nuevo',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      Ayer completaste tus 6 ejercicios gratis. Hoy ya se renovaron, así que puedes
      seguir practicando desde donde quieras.
    </p>
    <div class="icl-box" style="${BOX}">
      Elige gramática, vocabulario, listening, writing o speaking y haz una sesión
      corta para mantener el ritmo.
    </div>
    <p class="icl-text" style="${P}">
      No necesitas activar nada: tus ejercicios de hoy ya están en tu cuenta.
    </p>`,
    ctaText: 'Practicar mis ejercicios de hoy',
    ctaUrl: `${SITE}/practica.html`,
    footerNote: '¿Tienes alguna duda? Responde este correo y te ayudo.',
  },
  checkout_abandoned: {
    subject: 'Tu membresía quedó a un paso',
    preheader: 'Tu membresía quedó pendiente. Puedes completarla en un minuto.',
    greeting: '¡Hola!',
    title: 'Tu membresía quedó a un paso',
    titleWithName: '{name}, tu membresía quedó a un paso',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      La activación de tu membresía quedó pendiente. Cuando la completes, tendrás acceso a:
    </p>
    ${checkList([
      'Todos los cursos paso a paso del Profe Leo, con evaluaciones e insignias',
      'Práctica ilimitada de ejercicios',
      'Tu plan de estudio y el repaso de tus errores',
    ])}
    <p class="icl-text" style="${P}">
      Todo por $2 USD al mes, o $20 USD al año. Puedes retomarlo desde la misma pantalla.
    </p>
    <div class="icl-box" style="${BOX}">
      Si tuviste alguna duda o un problema técnico con el pago, responde este correo
      y te ayudo personalmente.
    </div>`,
    ctaText: 'Completar mi membresía',
    ctaUrl: `${SITE}/miembros.html?pagar=1`,
    footerNote: 'Si decidiste no continuar, no hay problema: tu cuenta gratis sigue disponible.',
  },
  checkout_followup: {
    subject: 'Tu lugar en la Academia Inglés con Leo sigue disponible',
    preheader: '¿Hubo algo que te detuvo? Puedo ayudarte.',
    greeting: '¡Hola!',
    title: '¿Hubo algo que te detuvo?',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      Tu membresía de Inglés con Leo sigue pendiente. Si hubo algo que te detuvo, me
      gustaría saberlo para ayudarte:
    </p>
    <div class="icl-box" style="${BOX}">
      <strong>¿Una duda sobre la membresía?</strong> Responde este correo y te contesto personalmente.<br><br>
      <strong>¿Problemas con el pago?</strong> Puedes pagar con tarjeta, PayPal o Mercado Pago.
    </div>
    <p class="icl-text" style="${P}">
      Cuando quieras, puedes completar la activación desde el mismo lugar.
    </p>`,
    ctaText: 'Completar mi membresía',
    ctaUrl: `${SITE}/miembros.html?pagar=1`,
    footerNote: 'Si decidiste no continuar, no hay problema: tu cuenta gratis sigue disponible.',
  },
  active_free_pitch: {
    subject: 'Tu constancia merece la academia completa',
    preheader: 'Practicas seguido. La membresía te quita el límite diario.',
    greeting: '¡Hola!',
    title: 'Se nota tu constancia',
    titleWithName: '{name}, se nota tu constancia',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      Llevas varios días practicando con tu cuenta gratis. Ya que la usas seguido, la
      membresía te quita el límite diario y te suma los cursos paso a paso del Método
      Leo, tu plan de estudio, el repaso de tus errores y las clases interactivas.
    </p>
    <p class="icl-text" style="${P}">
      También tendrás a Riso AI a tu lado, para aclarar lo que un ejercicio te deje en duda.
    </p>
    <div class="icl-box" style="${BOX}">
      <strong>$2 USD al mes</strong> o <strong>$20 USD al año</strong>.
    </div>`,
    ctaText: 'Conocer la membresía',
    ctaUrl: `${SITE}/miembros.html`,
    footerNote: 'Tu cuenta gratis sigue disponible si prefieres continuar así.',
  },
  member_activation: {
    subject: 'Tu primer paso en la academia',
    preheader: 'Empieza por un curso corto: lecciones, ejercicios, evaluación e insignia.',
    greeting: '¡Hola!',
    title: 'Tu membresía ya está activa',
    titleWithName: '{name}, tu membresía ya está activa',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      Todo está listo para que empieces. La Academia te permite aprender paso a paso,
      con el Profe Leo.
    </p>
    <div class="icl-box" style="${BOX}">
      Cada curso incluye <strong>lecciones cortas, ejercicios, una evaluación y una
      insignia</strong> cuando la apruebas. Tu progreso se guarda, así que puedes
      avanzar a tu ritmo.
    </div>
    <p class="icl-text" style="${P}">
      Si en algún ejercicio necesitas una explicación adicional, Riso AI complementa mi
      método y te ayuda a entender qué pasó.
    </p>
    <p class="icl-text" style="${P}">
      ¿Prefieres otra forma de empezar?
      <a href="${SITE}/plan-estudio.html" style="${LINK}">Tu plan de estudio</a>
      te sugiere qué practicar según tu nivel.
    </p>`,
    ctaText: 'Empezar mi primer curso',
    ctaUrl: `${SITE}/academia.html`,
    footerNote: 'Si tienes alguna duda sobre tu membresía, responde este correo. Leeré personalmente tu mensaje.',
  },
  // Anuncio unico para miembros que no recibieron el correo de activacion.
  academia_announce: {
    subject: 'Tu membresía incluye la Academia: cursos paso a paso',
    preheader: 'Lecciones cortas, ejercicios, evaluación e insignia, sin costo extra.',
    greeting: '¡Hola!',
    title: 'Tu membresía incluye la Academia',
    titleWithName: '{name}, tu membresía incluye la Academia',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      La Academia de Inglés con Leo ya forma parte de tu membresía, sin costo extra.
      Son cursos cortos del Profe Leo que van de menos a más, con lecciones de pocos
      minutos y ejercicios guiados.
    </p>
    <div class="icl-box" style="${BOX}">
      Al terminar cada curso haces una evaluación y, si la apruebas, ganas una
      <strong>insignia</strong>. Tu avance se guarda y puedes retomar justo donde lo dejaste.
    </div>
    <p class="icl-text" style="${P}">
      Puedes empezar hoy mismo. Seguiremos agregando más cursos.
    </p>`,
    ctaText: 'Ir a mi Academia',
    ctaUrl: `${SITE}/academia.html`,
    footerNote: 'Si tienes alguna duda, responde este correo. Leeré personalmente tu mensaje.',
  },
}

// day1 con una versión distinta para quien YA hizo su primera
// práctica (no le habla como si no hubiera empezado nada). El "tip
// del día" se mantiene (es el gancho del correo), cambia el cierre.
const DAY1_PRACTICED_CONTENT: EmailContent = {
  subject: '¿«People is» o «people are»? La regla en 10 segundos',
  preheader: 'Un error que aparece incluso en nivel intermedio.',
  greeting: '¡Hola!',
  title: 'El tip de hoy',
  titleWithName: '{name}, este es el tip de hoy',
  bodyHtml: `
    <p class="icl-text" style="${P}">
      Se dice <strong>people are</strong>. En español «la gente» es singular,
      pero en inglés <em>people</em> es plural, igual que <em>police</em>.
    </p>
    <div class="icl-box" style="${BOX}">
      ✗ People is very friendly here.<br>
      ✓ People are very friendly here.
    </div>
    <p class="icl-text" style="${P}">
      Ya hiciste tu primer ejercicio: buen comienzo. Hoy te propongo seguir con una
      sesión corta para mantener el impulso.
    </p>`,
  ctaText: 'Seguir practicando',
  ctaUrl: `${SITE}/practica.html`,
  footerNote: '¿Tienes alguna duda? Responde este correo y te ayudo.',
}

// ---------------- Variantes de los correos de reactivación ----------------
// reactivation_3d (cuenta gratis) se puede repetir varias veces en la
// vida de una cuenta (cada episodio nuevo de inactividad). Antes mandaban
// siempre el mismo texto; ahora rotan EN ORDEN (nunca al azar) por
// estas listas, usando un contador en lifecycle_emails
// (`${key}_count`, mismo patrón que long_term_count) que sendIfStillEligible
// calcula con "% variants.length": al llegar al final vuelve a
// empezar. Todas atacan el mismo objetivo (volver a practicar), nunca
// venta, desde un ángulo distinto cada vez.
const REACTIVATION_VARIANTS: Partial<Record<EmailKey, EmailContent[]>> = {
  reactivation_3d: [
    // v0: "falsos amigos" (el original, se mantiene igual para no
    // romper continuidad de quien ya lo recibió antes de este cambio).
    {
      subject: '3 palabras en inglés que no significan lo que parece 👀',
      preheader: 'Una de ellas te puede meter en un lío. Tu progreso sigue guardado.',
      greeting: '¡Hola!',
      title: 'Cuidado con estos «falsos amigos»',
      bodyHtml: `
      <div class="icl-box" style="${BOX}">
        <strong>Embarrassed</strong> = avergonzado (no embarazada: esa es <em>pregnant</em>)<br>
        <strong>Actually</strong> = en realidad (no actualmente: ese es <em>currently</em>)<br>
        <strong>Library</strong> = biblioteca (no librería: esa es <em>bookstore</em>)
      </div>
      <p class="icl-text" style="${P}">
        Llevas unos días sin practicar y tu progreso sigue guardado. Una sesión corta
        hoy basta para mantener el ritmo.
      </p>`,
      ctaText: 'Retomar mi práctica',
      ctaUrl: `${SITE}/practica.html`,
      footerNote: '¿Te sirven estos tips? Responde este correo y cuéntame qué te cuesta más del inglés.',
    },
    // v1: sesión corta (bajar la barrera de entrada).
    {
      subject: 'Una sesión corta hoy y tu inglés sigue avanzando',
      preheader: 'No necesitas una hora. Elige una habilidad y empieza.',
      greeting: '¡Hola!',
      title: 'No necesitas mucho tiempo',
      bodyHtml: `
      <p class="icl-text" style="${P}">
        No se trata de sentarte una hora. Una sesión corta ya cuenta, y suele ser
        justo lo que hace falta para recuperar el ritmo.
      </p>
      <div class="icl-box" style="${BOX}">
        Elige la habilidad que prefieras hoy: gramática, vocabulario, listening,
        writing o speaking.
      </div>`,
      ctaText: 'Hacer una sesión corta',
      ctaUrl: `${SITE}/practica.html`,
      footerNote: 'Tú decides cuánto practicar. Lo importante es dar el siguiente paso.',
    },
    // v2: hábito/racha (constancia, no intensidad).
    {
      subject: 'Así se construye el hábito del inglés',
      preheader: 'No se trata de hacer mucho, sino de practicar con regularidad.',
      greeting: '¡Hola!',
      title: 'Un poco hoy también cuenta',
      bodyHtml: `
      <p class="icl-text" style="${P}">
        Aprender un idioma se parece más a regar una planta con regularidad que a
        estudiar para un examen. Un ejercicio corto hoy suma más de lo que parece.
      </p>
      <div class="icl-box" style="${BOX}">
        No hace falta retomar con todo. Con un ejercicio, el hábito sigue en pie.
      </div>`,
      ctaText: 'Practicar hoy',
      ctaUrl: `${SITE}/practica.html`,
      footerNote: '¿Qué horario te queda mejor para practicar? Respóndeme: me ayuda a mejorar los recordatorios.',
    },
    // v3: continuar donde quedó, sin culpa.
    {
      subject: 'Tu progreso te espera justo donde lo dejaste',
      preheader: 'Unos días de pausa no borran nada.',
      greeting: '¡Hola!',
      title: 'Nada se perdió',
      bodyHtml: `
      <p class="icl-text" style="${P}">
        Unos días sin practicar no borran nada: tu progreso sigue guardado y puedes
        continuar desde donde ibas.
      </p>
      <div class="icl-box" style="${BOX}">
        Sin presión y sin empezar de cero. Solo entra y sigue avanzando.
      </div>`,
      ctaText: 'Seguir donde me quedé',
      ctaUrl: `${SITE}/practica.html`,
      footerNote: '¿Tienes alguna duda? Responde este correo y te ayudo.',
    },
  ],

}

// ---------------- Correos después del día 30 (long_term) ----------------
// Se mandan en este orden, uno cada LONG_TERM_INTERVAL_DAYS. Cada uno
// (reescritos el 2026-11-17) enseña algo que se aplica de inmediato y trae un
// mini ejercicio con su respuesta en el mismo correo; el objetivo es que la
// persona vuelva y complete UN ejercicio gratis. La membresía solo se
// menciona en el correo 7, y su botón también lleva a práctica gratis.
// Para alargar la secuencia, agrega correos nuevos AL FINAL (nunca en medio
// ni reordenando: el orden es lo que usa long_term_count). No repetir
// tips que ya salen en otros correos (edad con to be, falsos amigos,
// people are, English Rush, test de nivel, reto diario).
//
// Medición: cada botón lleva utm_campaign=reactivacion_gratis y un
// utm_content distinto por correo (lt_01 a lt_07). GA4 los toma solo de la
// URL de aterrizaje; no llevan datos personales. NO cambiar el orden sin
// cambiar también su número lt_0N.
function ltUrl(path: string, n: number): string {
  const sep = path.includes('?') ? '&' : '?'
  return `${SITE}/${path}${sep}utm_source=email&utm_medium=email&utm_campaign=reactivacion_gratis&utm_content=lt_0${n}`
}
const LONG_TERM_EMAILS: EmailContent[] = [
  // 1. Frases naturales
  {
    subject: '¿Cómo dices «ya voy en camino» en inglés?',
    preheader: 'Una frase que puedes usar hoy mismo.',
    greeting: '¡Hola!',
    title: 'Ya voy en camino',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      Te escriben «¿Ya vienes?» y ya saliste de casa. ¿Qué responderías?
    </p>
    <div class="icl-box" style="${BOX}">
      <strong>A.</strong> I’m on my way.<br>
      <strong>B.</strong> Sounds good.
    </div>
    <p class="icl-text" style="${P}">
      La respuesta es <strong>A</strong>. <em>I’m on my way</em> significa
      «Voy en camino». <em>Sounds good</em> significa «Me parece bien» y lo
      puedes usar cuando alguien te propone un plan.
    </p>
    <p class="icl-text" style="${P}">
      Si hoy tienes un minuto, prueba otro ejercicio en tu práctica gratis.
    </p>`,
    ctaText: 'Hacer un ejercicio gratis',
    ctaUrl: ltUrl('practica.html', 1),
    footerNote: '¿Qué frase te cuesta decir en inglés? Respóndeme y te ayudo.',
  },
  // 2. Los sonidos de -ed
  {
    subject: '¿Worked se pronuncia «work-ed»?',
    preheader: 'Prueba una regla con tres palabras que ya conoces.',
    greeting: '¡Hola!',
    title: 'Escucha la diferencia',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      <em>Worked</em> (trabajé) termina con sonido <strong>/t/</strong>.
      <em>Played</em> (jugué) termina con <strong>/d/</strong>. En
      <em>wanted</em> (quería), la terminación suena <strong>/ɪd/</strong> y
      añade una sílaba.
    </p>
    <p class="icl-text" style="${P}">
      Ahora prueba con <em>needed</em> (necesitaba). ¿Termina como
      <em>played</em> o como <em>wanted</em>?
    </p>
    <div class="icl-box" style="${BOX}">
      Como <strong>wanted</strong>. Si el verbo termina en sonido /t/ o /d/,
      la terminación <em>-ed</em> añade una sílaba.
    </div>`,
    ctaText: 'Hacer una práctica de listening',
    ctaUrl: ltUrl('practica.html?skill=listening', 2),
    footerNote: '¿Tienes alguna duda? Responde este correo y te ayudo.',
  },
  // 3. Verbos irregulares
  {
    subject: '¿Yesterday I go o Yesterday I went?',
    preheader: 'Completa una frase sobre algo que hiciste ayer.',
    greeting: '¡Hola!',
    title: 'Habla de ayer en inglés',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      ¿Cómo dirías «Ayer fui al trabajo»?
    </p>
    <div class="icl-box" style="${BOX}">
      <em>Yesterday I ___ to work.</em><br><br>
      <strong>A.</strong> go<br>
      <strong>B.</strong> went
    </div>
    <p class="icl-text" style="${P}">
      La respuesta es <strong>B</strong>. <em>Went</em> es el pasado de
      <em>go</em>. También puedes cambiar el final para hablar de tu día:
      <em>Yesterday I went to the store.</em> Ayer fui a la tienda.
    </p>`,
    ctaText: 'Practicar gramática gratis',
    ctaUrl: ltUrl('practica.html?skill=grammar&tema=verbos-irregulares', 3),
    footerNote: '¿Tienes alguna duda? Responde este correo y te ayudo.',
  },
  // 4. Make vs. do
  {
    subject: '¿Make o do a decision?',
    preheader: 'Dos formas de decir «hacer» y un ejemplo para recordarlas.',
    greeting: '¡Hola!',
    title: '¿Make o do?',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      Completa esta frase: <em>I need to ___ a decision.</em> Necesito tomar
      una decisión.
    </p>
    <div class="icl-box" style="${BOX}">
      <strong>A.</strong> make<br>
      <strong>B.</strong> do
    </div>
    <p class="icl-text" style="${P}">
      La respuesta es <strong>A</strong>. En inglés decimos
      <em>make a decision</em> para «tomar una decisión» y
      <em>do your homework</em> para «hacer la tarea». Aprender la expresión
      completa te ayuda a usarla en una conversación.
    </p>`,
    ctaText: 'Hacer otro ejercicio de gramática',
    ctaUrl: ltUrl('practica.html?skill=grammar', 4),
    footerNote: '¿Te sirven estos tips? Respóndeme y dime qué tema quieres en el próximo.',
  },
  // 5. Entrevista de trabajo
  {
    subject: 'Qué decir cuando te preguntan «Tell me about yourself»',
    preheader: 'Arma tu respuesta con tres frases sencillas.',
    greeting: '¡Hola!',
    title: 'Cuéntame sobre ti',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      Si te hacen esta pregunta en una entrevista, empieza con lo que haces
      hoy, menciona una experiencia anterior y termina con lo que buscas.
    </p>
    <div class="icl-box" style="${BOX}">
      <em>I work in customer service.</em> Trabajo en atención al cliente.<br><br>
      <em>Before that, I worked in sales.</em> Antes trabajaba en ventas.<br><br>
      <em>Now I’m looking for a role where I can use my English.</em> Ahora
      busco un puesto donde pueda usar mi inglés.
    </div>
    <p class="icl-text" style="${P}">
      Ahora cambia la primera frase por algo sobre ti y dila en voz alta.
    </p>`,
    ctaText: 'Ver más ejemplos de entrevista',
    ctaUrl: ltUrl('articulo-entrevista-trabajo-ingles.html', 5),
    footerNote: '¿Tienes una entrevista pronto? Respóndeme y cuéntame para qué puesto.',
  },
  // 6. In, on, at
  {
    subject: '¿In, on o at 7 p.m.?',
    preheader: 'Una pregunta rápida para hablar de horarios.',
    greeting: '¡Hola!',
    title: '¿A qué hora?',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      Completa esta frase: <em>The class starts ___ 7 p.m.</em> La clase
      empieza a las siete.
    </p>
    <div class="icl-box" style="${BOX}">
      <strong>A.</strong> in<br>
      <strong>B.</strong> on<br>
      <strong>C.</strong> at
    </div>
    <p class="icl-text" style="${P}">
      La respuesta es <strong>C</strong>. Usa <strong>at</strong> para horas
      (<em>at 7 p.m.</em>) y en expresiones como <em>at night</em> (por la
      noche). Usa <strong>on</strong> para días (<em>on Monday</em>, el
      lunes) e <strong>in</strong> para meses (<em>in March</em>, en marzo).
    </p>`,
    ctaText: 'Practicar gramática gratis',
    ctaUrl: ltUrl('practica.html?skill=grammar', 6),
    footerNote: 'Gracias por seguir aquí. Si algo se puede mejorar, respóndeme: leeré personalmente tu mensaje.',
  },
  // 7. Riso (única mención de la membresía; el botón lleva a práctica gratis)
  {
    subject: '¿Por qué decimos I didn’t go?',
    preheader: 'Una regla que puedes usar cada vez que hables en pasado.',
    greeting: '¡Hola!',
    title: 'La regla del pasado con didn’t',
    bodyHtml: `
    <p class="icl-text" style="${P}">
      ¿Cómo dirías «Ayer no fui al trabajo»?
    </p>
    <div class="icl-box" style="${BOX}">
      <strong>A.</strong> I didn’t went to work yesterday.<br>
      <strong>B.</strong> I didn’t go to work yesterday.
    </div>
    <p class="icl-text" style="${P}">
      La respuesta es <strong>B</strong>. <em>Didn’t</em> ya marca el pasado.
      Después, el verbo vuelve a su forma base. Por eso usamos <em>go</em>.
    </p>
    <p class="icl-text" style="${P}">
      En la membresía, cada ejercicio lo diseñó el Profe Leo, y si te equivocas,
      Riso AI, el asistente de la academia, te explica en español qué pasó con un
      ejemplo para que lo intentes otra vez.
    </p>
    <p class="icl-text" style="${P}">
      Mientras tanto, puedes practicar hoy con tu cuenta gratis.
    </p>`,
    ctaText: 'Hacer un ejercicio gratis',
    ctaUrl: ltUrl('practica.html', 7),
    footerNote: 'Tu cuenta gratis sigue disponible, sin compromiso.',
  },
]


// ============================================================
// Reactivación de miembros de pago v2 (secuencia 14 / 35 / 56)
// Las reglas viven en member-reactivation-core.mjs (lógica pura, con su
// propia prueba). Aquí solo está lo que toca la red y la base de datos:
// leer al alumno, consultar al proveedor de pago EN VIVO, reservar el
// lugar en el freno global, mandar con Resend y dejar bitácora.
//
// Interruptor: la secuencia solo manda correos si el secreto
// MEMBER_REACTIVATION_V2 vale 'on'. Apagado, no manda NADA (ni el flujo
// viejo de 3 y 10 días, que ya no existe). Los modos de simulación
// (reactivation_dry_run, billing_sync sin apply) funcionan siempre y
// nunca envían ni escriben correos.
// ============================================================
const MAX_REACTIVATION_PER_RUN = 25

// Pausa por rebote no permanente: la pone la base de datos por DIRECCION de correo, sin vencimiento (9999-12-31).
// Reversible: delete from email_suppressions where email = ... NO afecta el
// acceso a la academia ni la recuperacion de contrasena ni los avisos de cobro.
function isEmailPaused(row: { email_paused_until?: string | null } | null | undefined): boolean {
  const t = row && row.email_paused_until ? Date.parse(row.email_paused_until) : NaN
  return Number.isFinite(t) && t > Date.now()
}
const notPausedFilter = () => `email_paused_until.is.null,email_paused_until.lt.${new Date().toISOString()}`

const REACT_PROFILE_COLS =
  'id, email, email_paused_until, is_member, display_name, member_since, last_seen_at, last_practice_at, lifecycle_emails, last_marketing_email_at, streak_reminder_last_sent, survey_15d_sent_at, upgrade_email_1_sent_at, upgrade_email_2_sent_at, upgrade_email_3_sent_at, email_opt_out_at, email_invalid, next_renewal_at, stripe_customer_id, paypal_subscription_id, mp_preapproval_id'

function cancunDay(): string {
  return new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10)
}

// Bitácora auditable: un renglón por envío, por motivo de omisión (una vez
// al día por motivo) y por ciclo cancelado. Si falla, nunca rompe el envío.
async function logReactivation(
  userId: string,
  event: 'sent' | 'skipped' | 'cancelled_returned' | 'clicked',
  step: number | null,
  kind: string | null,
  reason: string | null,
  detail: Record<string, unknown>,
  dedupeKey: string
): Promise<void> {
  try {
    const { error } = await supabase
      .from('member_reactivation_log')
      .upsert(
        { user_id: userId, event, step, kind, reason, detail, dedupe_key: dedupeKey },
        { onConflict: 'user_id,dedupe_key', ignoreDuplicates: true }
      )
    if (error) console.error('Error escribiendo la bitácora de reactivación:', error)
  } catch (e) {
    console.error('Error escribiendo la bitácora de reactivación:', e)
  }
}

async function fetchJsonSafe(url: string, init: RequestInit): Promise<any | null> {
  try {
    const res = await fetch(url, Object.assign({}, init, { signal: AbortSignal.timeout(8000) }))
    if (!res.ok) {
      console.error('Proveedor de pago respondió', res.status, url.split('?')[0].replace(/\/[^/]*$/, '/…'))
      return null
    }
    return await res.json()
  } catch (e) {
    console.error('Error consultando al proveedor de pago:', e)
    return null
  }
}

// Solo LECTURAS (GET) a los proveedores. Nada de esto cambia cobros,
// importes, estados de pago ni períodos de facturación.
async function stripeSubscriptions(customerId: string): Promise<unknown[] | null> {
  const key = Deno.env.get('STRIPE_SECRET_KEY') || ''
  if (!key) return null
  const data = await fetchJsonSafe(
    `https://api.stripe.com/v1/subscriptions?customer=${encodeURIComponent(customerId)}&status=all&limit=10&expand%5B%5D=data.latest_invoice`,
    { headers: { Authorization: `Bearer ${key}` } }
  )
  return data && Array.isArray(data.data) ? data.data : null
}

async function paypalSubscription(subscriptionId: string): Promise<unknown | null> {
  const cid = Deno.env.get('PAYPAL_CLIENT_ID') || ''
  const secret = Deno.env.get('PAYPAL_CLIENT_SECRET') || ''
  if (!cid || !secret) return null
  const base =
    (Deno.env.get('PAYPAL_MODE') || 'live').trim().toLowerCase() === 'sandbox'
      ? 'https://api-m.sandbox.paypal.com'
      : 'https://api-m.paypal.com'
  const tok = await fetchJsonSafe(`${base}/v1/oauth2/token`, {
    method: 'POST',
    headers: { Authorization: 'Basic ' + btoa(`${cid}:${secret}`), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  })
  if (!tok || !tok.access_token) return null
  return await fetchJsonSafe(`${base}/v1/billing/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    headers: { Authorization: `Bearer ${tok.access_token}` },
  })
}

async function mercadoPagoPreapproval(preapprovalId: string): Promise<unknown | null> {
  const token = Deno.env.get('MP_ACCESS_TOKEN') || ''
  if (!token) return null
  return await fetchJsonSafe(`https://api.mercadopago.com/preapproval/${encodeURIComponent(preapprovalId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
}

// Verifica EN ESTE MOMENTO el estado real de la suscripción en cada
// proveedor que tenga la persona. Si algo no se puede consultar, el
// resultado es 'blocked' (ante la duda, no se envía).
async function verifyMemberBilling(p: Record<string, any>) {
  const nowMs = Date.now()
  const results: any[] = []
  if (p.stripe_customer_id) results.push(RC.evaluateStripe(await stripeSubscriptions(p.stripe_customer_id), nowMs))
  if (p.paypal_subscription_id) results.push(RC.evaluatePaypal(await paypalSubscription(p.paypal_subscription_id), nowMs))
  if (p.mp_preapproval_id) results.push(RC.evaluateMp(await mercadoPagoPreapproval(p.mp_preapproval_id), nowMs))
  return RC.combineBilling(results)
}

function summarizeBilling(b: any) {
  return {
    state: b.state,
    reason: b.reason || null,
    renews: b.periodEndMs ? new Date(b.periodEndMs).toISOString().slice(0, 10) : null,
    providers: (b.results || []).map((r: any) => ({
      provider: r.provider,
      state: r.state,
      reason: r.reason || null,
      renews: r.periodEndMs ? new Date(r.periodEndMs).toISOString().slice(0, 10) : null,
    })),
  }
}

async function lastSessionInfo(userId: string): Promise<{ at: string | null; skill: string | null } | null> {
  const { data, error } = await supabase
    .from('progress_sessions')
    .select('created_at, skill')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
  if (error) {
    console.error('Error leyendo progress_sessions:', error)
    return null
  }
  return data && data[0] ? { at: data[0].created_at, skill: data[0].skill } : { at: null, skill: null }
}

async function leoAiAvailable(): Promise<boolean> {
  const { data } = await supabase.from('leo_ai_config').select('enabled, public').maybeSingle()
  return !!(data && data.enabled && data.public)
}

async function activeMistakesCount(userId: string): Promise<number | null> {
  const { count, error } = await supabase
    .from('mistake_stats')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('status', 'active')
  return error ? null : count
}

async function sendReactivationViaResend(
  to: string,
  subject: string,
  html: string,
  oneClickUnsubUrl: string,
  step: number
): Promise<{ ok: boolean; id: string | null }> {
  try {
    const res = await fetch(MARKETING_MAIL_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json', 'x-mail-flow': 'marketing' },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [to],
        reply_to: REPLY_TO_EMAIL,
        subject,
        html,
        headers: {
          'List-Unsubscribe': `<${oneClickUnsubUrl}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
        tags: [
          { name: 'flow', value: 'member_reactivation' },
          { name: 'step', value: String(step) },
        ],
      }),
    })
    if (!res.ok) {
      console.error('Error mandando reactivación con Resend:', await res.text())
      return { ok: false, id: null }
    }
    const body = await res.json().catch(() => ({}))
    return { ok: true, id: (body && body.id) || null }
  } catch (e) {
    console.error('Error mandando reactivación con Resend:', e)
    return { ok: false, id: null }
  }
}

type ReactOutcome = {
  id: string
  decision: 'sent' | 'would_send' | 'skip'
  reason?: string
  step?: number
  kind?: string
  inactiveDays?: number
  billing?: unknown
}

// Evalúa a UNA persona con datos frescos y, si todo se cumple y no es
// simulación, manda el correo. Es el mismo camino para la simulación y
// para el envío real: lo que la simulación dice es lo que se haría.
async function runReactivationFor(userId: string, dryRun: boolean): Promise<ReactOutcome> {
  const id8 = userId.slice(0, 8)
  const { data: p, error } = await supabase.from('profiles').select(REACT_PROFILE_COLS).eq('id', userId).maybeSingle()
  if (error || !p) return { id: id8, decision: 'skip', reason: 'profile_unreadable' }
  const sess = await lastSessionInfo(userId)
  if (sess === null) return { id: id8, decision: 'skip', reason: 'activity_unreliable' }

  const pre: any = RC.precheck({
    profile: p, lastSessionAt: sess.at, nowMs: Date.now(), ignoreHours: dryRun,
    // Grupo F (v2): el primer correo sale a los 7 días sin practicar (antes 14).
    firstInactiveDays: PERSONAL_V2 ? PV.V2.MEMBER_FIRST_INACTIVE_DAYS : undefined,
  })
  if (!pre.ok) {
    if (!dryRun && pre.loggable) {
      await logReactivation(userId, 'skipped', pre.step ?? null, pre.kind ?? null, pre.reason, {}, `skipped:${pre.reason}:${cancunDay()}`)
    }
    return { id: id8, decision: 'skip', reason: pre.reason, kind: pre.kind, step: pre.step }
  }

  // Verificación EN VIVO con el proveedor, justo antes de decidir.
  const billing = await verifyMemberBilling(p)
  const fin: any = RC.finalize(pre, billing, Date.now())
  const summary = summarizeBilling(billing)
  const base = { id: id8, kind: pre.kind, step: pre.step, inactiveDays: Math.floor(pre.inactiveDays), billing: summary }
  if (!fin.send) {
    if (!dryRun) {
      await logReactivation(userId, 'skipped', pre.step, pre.kind, fin.reason, { billing: summary }, `skipped:${fin.reason}:${cancunDay()}`)
    }
    return Object.assign({ decision: 'skip' as const, reason: fin.reason }, base)
  }
  if (dryRun) return Object.assign({ decision: 'would_send' as const }, base)

  // Fecha de renovación verificada: se guarda (solo esa columna) si cambió.
  if (billing.state === 'ok' && billing.periodEndMs) {
    const iso = new Date(billing.periodEndMs).toISOString()
    const stored = p.next_renewal_at ? Date.parse(p.next_renewal_at) : null
    if (stored === null || Math.abs(stored - billing.periodEndMs) > 60000) {
      await supabase.from('profiles').update({ next_renewal_at: iso }).eq('id', userId)
    }
  }

  const [leoAi, mistakes] = await Promise.all([
    leoAiAvailable(),
    pre.step === 2 ? activeMistakesCount(userId) : Promise.resolve(null),
  ])
  let content = RC.buildContent({ site: SITE, kind: pre.kind, step: pre.step, skill: sess.skill, mistakes, leoAi })
  // Grupo F (v2): el primer correo usa su lección pendiente real y un botón directo a ella.
  const v2F = PERSONAL_V2 && pre.step === 1
  if (v2F) {
    const lpf = await learningProfile(userId)
    content = PV.contentF(lpf || {}, pre.kind === 'never_started', P, leoAi)
    // Grupo de control: se registra el paso 1 (sigue el mismo calendario) sin mandar nada.
    if (PV.isControl(userId, 'member_react_1')) {
      const cIso = new Date().toISOString()
      const { data: fr } = await supabase.from('profiles').select('lifecycle_emails').eq('id', userId).maybeSingle()
      const merged: Record<string, string> = Object.assign({}, (fr && fr.lifecycle_emails) || {})
      merged[RC.STEP_KEYS[0]] = cIso
      merged['member_react_1_control'] = cIso
      for (let i = 1; i < RC.STEP_KEYS.length; i++) delete merged[RC.STEP_KEYS[i]]
      await supabase.from('profiles').update({ lifecycle_emails: merged }).eq('id', userId)
      await logReactivation(userId, 'skipped', 1, pre.kind, 'control_group', { billing: summary }, `skipped:control_group:${cancunDay()}`)
      return Object.assign({ decision: 'skip' as const, reason: 'control_group' }, base)
    }
  }

  // Lugar en el freno global (14 días; 7 para el primer aviso con los correos v2), reservado de forma atómica: si otro
  // proceso mandó algo entre la lectura y este momento, se cancela.
  const slotIso = new Date().toISOString()
  const slotCutoff = new Date(
    Date.now() - (PERSONAL_V2 && pre.step === 1 ? RC.REACT.FIRST_STEP_GAP_DAYS_V2 : RC.REACT.GLOBAL_GAP_DAYS) * 86400000 + MARKETING_SLOT_TOLERANCE_MINUTES * 60000
  ).toISOString()
  const { data: slot, error: slotError } = await supabase
    .from('profiles')
    .update({ last_marketing_email_at: slotIso })
    .eq('id', userId)
    .eq('is_member', true)
    .is('email_opt_out_at', null)
    .eq('email_invalid', false)
    .or(notPausedFilter())
    .or(`last_marketing_email_at.is.null,last_marketing_email_at.lt.${slotCutoff}`)
    .select('id')
  if (slotError) console.error('Error reservando el freno global (reactivación):', slotError)
  if (!slot || !slot.length) return Object.assign({ decision: 'skip' as const, reason: 'slot_taken' }, base)

  const links = await unsubLinks(userId)
  const html = emailShell(personalize(content, p.display_name), links.page)
  const sent = await sendReactivationViaResend(p.email, content.subject, html, links.oneClick, pre.step)
  if (!sent.ok) {
    // No salió nada: se devuelve el lugar para reintentar en la siguiente pasada.
    await supabase
      .from('profiles')
      .update({ last_marketing_email_at: p.last_marketing_email_at ?? null })
      .eq('id', userId)
      .eq('last_marketing_email_at', slotIso)
    await logReactivation(userId, 'skipped', pre.step, pre.kind, 'send_failed', {}, `skipped:send_failed:${cancunDay()}`)
    return Object.assign({ decision: 'skip' as const, reason: 'send_failed' }, base)
  }

  const nowIso = new Date().toISOString()
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data: fresh } = await supabase.from('profiles').select('lifecycle_emails').eq('id', userId).maybeSingle()
    const merged: Record<string, string> = Object.assign({}, (fresh && fresh.lifecycle_emails) || {})
    merged[RC.STEP_KEYS[pre.step - 1]] = nowIso
    if (v2F) merged['member_react_1_v2'] = nowIso
    for (let i = pre.step; i < RC.STEP_KEYS.length; i++) delete merged[RC.STEP_KEYS[i]]
    const { error: upErr } = await supabase
      .from('profiles')
      .update({ lifecycle_emails: merged, last_marketing_email_at: nowIso })
      .eq('id', userId)
    if (!upErr) break
    console.error(`Error registrando la reactivación paso ${pre.step} para ${userId}:`, upErr)
  }
  await logReactivation(
    userId,
    'sent',
    pre.step,
    pre.kind,
    null,
    { resend_id: sent.id, inactive_days: Math.floor(pre.inactiveDays), billing: summary },
    `sent:${pre.step}:${nowIso}`
  )
  return Object.assign({ decision: 'sent' as const }, base)
}

// Si el alumno volvió a practicar después de un correo de la secuencia,
// ese ciclo se cierra: queda constancia en la bitácora y se limpian las
// marcas viejas (el historial queda en la bitácora y en
// last_marketing_email_at). Así los envíos pendientes de ese ciclo no
// existen más.
async function closeReturnedCycles(p: Record<string, any>): Promise<void> {
  const lc = p.lifecycle_emails || {}
  if (!RC.STEP_KEYS.some((k: string) => lc[k])) return
  const lp = RC.toMs(p.last_practice_at)
  if (lp === null) return
  const stale = RC.staleCycleEmails(lc, lp)
  if (!stale.length) return
  for (const s of stale) {
    await logReactivation(
      p.id,
      'cancelled_returned',
      s.step,
      null,
      'practiced_again',
      { email_sent_at: new Date(s.sentMs).toISOString(), practiced_at: new Date(lp).toISOString() },
      `cancelled_returned:${s.step}:${new Date(s.sentMs).toISOString()}`
    )
  }
  const merged: Record<string, string> = Object.assign({}, lc)
  for (const s of stale) delete merged[RC.STEP_KEYS[s.step - 1]]
  await supabase.from('profiles').update({ lifecycle_emails: merged }).eq('id', p.id)
}

async function allMembersForReactivation(): Promise<Record<string, any>[]> {
  const out: Record<string, any>[] = []
  for (let page = 0; page < 20; page++) {
    const { data: chunk, error } = await supabase
      .from('profiles')
      .select(REACT_PROFILE_COLS)
      .eq('is_member', true)
      .order('id', { ascending: true })
      .range(page * 1000, page * 1000 + 999)
    if (error) throw error
    out.push(...(chunk || []))
    if (!chunk || chunk.length < 1000) break
  }
  return out
}

// Simulación: a quién le tocaría qué, sin enviar ni escribir nada.
async function reactivationDryRun() {
  const members = await allMembersForReactivation()
  const rows: ReactOutcome[] = []
  for (const m of members) rows.push(await runReactivationFor(m.id, true))
  const byReason: Record<string, number> = {}
  for (const r of rows) {
    const k = r.decision === 'would_send' ? 'would_send' : r.reason || 'skip'
    byReason[k] = (byReason[k] || 0) + 1
  }
  return { ok: true, dry_run: true, enabled: Deno.env.get('MEMBER_REACTIVATION_V2') === 'on', members: rows.length, summary: byReason, rows }
}

// Recupera la fecha de renovación REAL desde cada proveedor. Sin apply:true
// solo informa. Con apply:true guarda únicamente profiles.next_renewal_at,
// y solo cuando el proveedor confirma suscripción activa, cobro pagado y
// fecha futura. Nunca toca cobros, importes ni estados de pago.
async function billingSync(apply: boolean) {
  const members = await allMembersForReactivation()
  const rows: unknown[] = []
  const byReason: Record<string, number> = {}
  let verified = 0
  let updated = 0
  let noProvider = 0
  for (const m of members) {
    if (!m.stripe_customer_id && !m.paypal_subscription_id && !m.mp_preapproval_id) {
      noProvider++
      rows.push({ id: m.id.slice(0, 8), billing: { state: 'blocked', reason: 'no_paid_subscription' }, stored: m.next_renewal_at })
      continue
    }
    const b = await verifyMemberBilling(m)
    let wrote = false
    if (b.state === 'ok' && b.periodEndMs && b.periodEndMs > Date.now()) {
      verified++
      const stored = m.next_renewal_at ? Date.parse(m.next_renewal_at) : null
      if (apply && (stored === null || Math.abs(stored - b.periodEndMs) > 60000)) {
        const { error } = await supabase
          .from('profiles')
          .update({ next_renewal_at: new Date(b.periodEndMs).toISOString() })
          .eq('id', m.id)
          .eq('is_member', true)
        if (!error) {
          wrote = true
          updated++
        }
      }
    } else {
      byReason[b.reason || 'blocked'] = (byReason[b.reason || 'blocked'] || 0) + 1
    }
    rows.push({ id: m.id.slice(0, 8), billing: summarizeBilling(b), stored: m.next_renewal_at, wrote })
  }
  return { ok: true, apply, members: members.length, no_provider_subscription: noProvider, verified_ok: verified, updated, not_verified_by_reason: byReason, rows }
}
