/* =========================================================
   Riso AI · guía del alumno (3 dic 2026). SIN inteligencia artificial: 0 tokens, 0 costo.
   1. «¿Qué practico hoy?», «¿qué me recomiendas?», «¿cómo voy?» (y con faltas de ortografía): responde SOLO con el perfil
      real del servidor (my_learning_profile). Nunca inventa: sin datos lo dice y propone la primera práctica o la de hoy.
      La decisión es la MISMA del Inicio: se le pide a SiguientePaso (siguiente-paso.js), aquí no se duplica esa lógica.
      Un solo botón, según la cuenta: una cuenta gratis NUNCA recibe enlaces de miembros.
   2. Acompañamiento: al abrir a Riso en una práctica o lección, o justo después de terminar una sesión, UNA sugerencia
      (una vez por sesión del navegador; la decide quien llama). Nada de ventanas automáticas.
   3. Conversaciones guiadas: 10 situaciones reales, A1 a B1 (cafetería, compras, aeropuerto, hotel, restaurante, direcciones,
      entrevista, farmacia, conocer a alguien y llamada de trabajo). Riso hace un papel y el alumno responde eligiendo
      (opciones en orden aleatorio) o escribiendo. Corrección amable en español y, al final, resumen y UNA práctica.
      Miembros: las 10. Cuenta gratis y visitantes: la de la cafetería como muestra (las demás se ven con candado).
      Audio (3 dic 2026, aprobado por Leo): cada línea de Riso (voz Kokoro riso-alex-liam-v1) y cada respuesta modelo (voces
      del sitio af_heart / am_michael) tiene un mp3 en audio/riso/conv/. Suena SOLO cuando la persona toca «Escuchar»; si el
      archivo no existe o falla, se usa la voz del navegador, sin mostrar errores. El lote para generarlos lo arma
      tools/generar_lote_conversaciones_riso.js.
   Funciona igual en el navegador (window.RisoGuia) y en Node (pruebas).
   ========================================================= */
(function (root) {
  'use strict';
  var FREE_COURSES = ['to-be', 'pasado-simple'];

  // ---------- Normalización tolerante (faltas de ortografía comunes) ----------
  var ABREV = { q: 'que', k: 'que', ke: 'que', qe: 'que', xq: 'porque', pq: 'porque', x: 'por', d: 'de', pa: 'para', oy: 'hoy', hoi: 'hoy', estoi: 'estoy',
    kmo: 'como', komo: 'como', cmo: 'como', kual: 'cual', mi: 'mi', porfa: 'por favor', pls: 'por favor', convesacion: 'conversacion', conversasion: 'conversacion',
    combersacion: 'conversacion', conbersacion: 'conversacion', conversa: 'conversacion', dialogos: 'dialogo', cafe: 'cafeteria', aereopuerto: 'aeropuerto', aeropueto: 'aeropuerto' };
  function dist(a, b, max) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var p2 = null, p = [], i, j;
    for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) {
      var c = [i], fila = i;
      for (j = 1; j <= b.length; j++) {
        c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1);
        if (c[j] < fila) fila = c[j];
      }
      if (fila > max) return max + 1;
      p2 = p; p = c;
    }
    return p[b.length];
  }
  // Palabras clave que se corrigen con tolerancia (una o dos letras de diferencia según el largo).
  var CLAVES = ['practico', 'practicar', 'practique', 'recomiendas', 'recomiendame', 'recomendarias', 'recomiendes', 'fallando', 'equivoco', 'conversacion', 'avanzado',
    'mejorado', 'progreso', 'cafeteria', 'entrevista', 'aeropuerto', 'migracion', 'estudiar', 'ejercicio', 'siguiente', 'aconsejas'];
  // Palabras correctas que se parecen a una clave pero significan otra cosa: no se tocan.
  var VALIDAS = ' practica practicas practicamos practicando practicado recomienda recomiendan recomendar recomendado recomendada estudio estudie estudia ejercicios entrevistas conversaciones migraciones mejorar mejorando avanzar avanzando progresado progresando progresos siguientes cafeterias aeropuertos ';
  function corregir(t) {
    if (t.length < 6 || CLAVES.indexOf(t) >= 0 || VALIDAS.indexOf(' ' + t + ' ') >= 0) return t;
    var mejor = t, md = 3;
    CLAVES.forEach(function (k) { var tol = k.length >= 9 ? 2 : 1, dd = dist(t, k, tol); if (dd <= tol && dd < md) { md = dd; mejor = k; } });
    return mejor;
  }
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9 ]+/g, ' ').replace(/([a-z])\1{2,}/g, '$1').replace(/\s+/g, ' ').trim()
      .split(' ').map(function (t) { return Object.prototype.hasOwnProperty.call(ABREV, t) ? ABREV[t] : corregir(t.indexOf('k') >= 0 ? t.replace(/k/g, 'c') : t); })
      .join(' ').replace(/\bcomo boy\b/g, 'como voy').replace(/\s+/g, ' ').trim();
  }

  // ---------- Intenciones ----------
  var VERBO_HOY = '(practico|practicar|practique|estudio|estudiar|estudie|repaso|repasar|hago|hacer|deberia practicar|debo practicar|debo estudiar|deberia estudiar|deberia hacer|debo hacer|me toca|me toca practicar|tengo que practicar|puedo practicar|me conviene practicar|me conviene)';
  var RE_RECOMENDAR = [
    /\b(mi|tu) primera semana\b|^(y )?(que|q) me toca (hacer |practicar )?esta semana$/,   // 15 dic 2026: «Tu primera semana» (miembros nuevos)
    new RegExp('\\b(que|cual) ' + VERBO_HOY + ' (hoy|ahora|ahorita|este dia|para hoy)\\b'),
    new RegExp('^(y )?(que|cual) (practico|estudio|repaso|deberia practicar|debo practicar|me toca practicar|me conviene practicar|tengo que practicar)$'),
    /^(y )?(que|q) me (recomiendas|recomiendes|recomendarias|aconsejas|sugieres)( (hoy|practicar|hacer|estudiar|repasar|ahora|para hoy|para practicar|que practique|que haga|que estudie))?$/,
    /^(recomiendame|sugiereme|dame|ponme|quiero) (un |una |algun |alguna )?(ejercicio|ejercicios|practica|actividad) (para hoy|de hoy|recomendad[oa]s?)$/,
    /^(recomiendame|sugiereme) (un |una |algun |alguna )?(ejercicio|ejercicios|practica|actividad|algo)( para practicar)?$/,
    /\b(cual es|cual seria) mi (siguiente|proximo) paso\b/, /^(y )?(ahora )?que sigue( ahora)?$/, /\bpor donde (sigo|continuo)\b/,
    /\b(mi|la) (practica|sesion) de hoy\b/, /\bque (ejercicio|ejercicios|practica) (hago|me recomiendas|me toca)\b/
  ];
  var RE_AVANCE = [
    /^(y )?(como|que tal) (voy|vamos|me va|me esta yendo|ando|he ido|me ha ido|vengo|voy progresando|va mi (progreso|avance|ingles|aprendizaje))( (en|con) (el |mi )?(ingles|practica|practicas|la academia|los ejercicios))?( hasta ahora)?$/,
    /\b(cuanto|que tanto) (he|e) (avanzado|mejorado|progresado|aprendido)\b/, /^(he|e) (mejorado|avanzado|progresado)( algo)?( en ingles)?$/,
    /\b(resumen|balance) de mi (progreso|avance|aprendizaje)\b/, /^(ver )?mi (progreso|avance)( hasta ahora)?$/, /\bcomo voy (en|con) (mi |el )?(ingles|progreso|avance)\b/
  ];
  var RE_CONV = [
    /\b(practicar|practiquemos|practica|ensayar|ensayemos|simular|simulemos|hacer|hagamos|quiero|tener|tengamos|empezar|iniciar)( (una|un|la|el|mis|mi|otra))? (conversacion|conversaciones|dialogo|role ?play|juego de roles)\b/,
    /^(una |otra )?(conversacion|conversaciones|conversacion guiada|conversaciones guiadas|dialogo)( guiada| guiadas| en ingles)?$/,
    /\b(practicar|simular|ensayar) (una |la |mi |el |un )?(entrevista|cafeteria|aeropuerto|migracion|hotel|chec+ in|restaurante|farmacia|medico|doctor|compras|tienda|direcciones|llamada|llamada de trabajo|small tal[kc])\b/,
    /\bconversacion (en|de|para) (la |el |una |un )?(cafeteria|entrevista|aeropuerto|migracion|hotel|chec+ in|restaurante|farmacia|medico|doctor|compras|tienda|direcciones|llamada|small tal[kc]|conocer)\b/
  ];
  function prueba(lista, n) { for (var i = 0; i < lista.length; i++) if (lista[i].test(n)) return true; return false; }
  function guionPedido(n) {
    if (/\b(cafeteria|coffee|cafe)\b/.test(n)) return 'cafeteria';
    if (/\b(entrevista|interview)\b/.test(n)) return 'entrevista';
    if (/\b(aeropuerto|migracion|inmigracion|aduana|airport)\b/.test(n)) return 'aeropuerto';
    if (/\b(hotel|chec+ in|recepcion)\b/.test(n)) return 'hotel';
    if (/\b(restaurante|restaurant|pedir la cuenta|mesero)\b/.test(n)) return 'restaurante';
    if (/\b(farmacia|medico|doctor|pharmacy)\b/.test(n)) return 'farmacia';
    if (/\b(compras|tienda|ropa|tallas?|shopping)\b/.test(n)) return 'compras';
    if (/\b(direcciones|calle|directions)\b/.test(n)) return 'direcciones';
    if (/\b(llamada|telefono|cita|reunion)\b/.test(n)) return 'llamada';
    if (/\b(small tal[kc]|conocer|fiesta)\b/.test(n)) return 'conocer';
    return null;
  }
  // 'recomendar' | 'avance' | 'fallas' | 'conversacion' | null. Las fallas las reconoce RisoSaber.pideDificultades.
  function intencion(q) {
    var n = norm(q); if (!n || n.length > 140) return null;
    if (prueba(RE_CONV, n)) return { tipo: 'conversacion', guion: guionPedido(n) };
    if (prueba(RE_AVANCE, n)) return { tipo: 'avance' };
    if (prueba(RE_RECOMENDAR, n)) return { tipo: 'recomendar' };
    var S = root.RisoSaber;
    if (S && S.pideDificultades && S.pideDificultades(n)) return { tipo: 'fallas' };
    return null;
  }

  // ---------- Enlaces según la cuenta ----------
  var ENL = {
    planHoy: 'plan-estudio.html?empezar=1', planCorto: 'plan-estudio.html?empezar=1&duracion=rapida',
    gratis: 'practica.html?empezar=1'
  };
  function planDe(plan, perfil) {
    if (plan === 'miembro') return 'miembro';
    if (plan === 'visitante') return 'visitante';
    if (plan === 'cuenta' && perfil && perfil.member === true) return 'miembro';   // la página no sabía; el servidor sí
    return 'gratis';   // 'gratis' o 'cuenta' sin perfil: nunca enlaces de miembros
  }
  function temaHref(tema, plan) {
    var id = encodeURIComponent(tema);
    if (plan === 'miembro') return 'plan-estudio.html?tema=' + id + '&empezar=1';
    var sk = /^vocab-/.test(tema) ? 'skill=vocabulary&' : /^listening-/.test(tema) ? 'skill=listening&' : '';
    return 'practica.html?' + sk + 'tema=' + id;
  }
  function cursoHref(id) { return 'academia.html?curso=' + encodeURIComponent(id) + '&empezar=1'; }
  function corto(t) { return String(t || '').split(':')[0].trim(); }
  function hoyStr(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function plural(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
  function catalogo(o) { try { return (o && o.catalogo) || (root.ACADEMIA_CURSOS && root.ACADEMIA_CURSOS.courses) || null; } catch (e) { return null; } }

  // El avance de la Academia del perfil, en el formato que espera SiguientePaso (todo el catálogo, en el orden de la ruta).
  function cursosDesde(perfil, cat) {
    var prog = {}; ((perfil && perfil.courses) || []).forEach(function (c) { if (c && c.course) prog[c.course] = c; });
    var ids = cat ? Object.keys(cat) : [];
    Object.keys(prog).forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); });
    return ids.map(function (id) {
      var p = prog[id] || {}, k = (cat && cat[id]) || {}, total = +k.lessons || 5, done = Math.min(total, Math.max(0, +p.lessons_done || 0));
      return { id: id, title: k.title || p.title || id, total: total, done: done, started: done > 0, finished: done >= total, inLesson: false, lastDay: p.updated_at ? String(p.updated_at).slice(0, 10) : null };
    });
  }
  function difDe(perfil, tema) { return ((perfil && perfil.difficulties) || []).filter(function (d) { return d && d.tema === tema; })[0] || null; }

  // UNA recomendación con su botón. o: { limite (sin ejercicios gratis hoy), catalogo, hoy, SP (SiguientePaso) }
  function recomendacion(perfil, plan0, o) {
    o = o || {};
    var plan = planDe(plan0, perfil), SP = o.SP || root.SiguientePaso;
    if (plan === 'visitante') {
      if (o.limite) return { kind: 'visitante', texto: 'Sin cuenta no guardo tus ejercicios, así que no puedo saber qué te cuesta. Hoy ya usaste los ejercicios sin cuenta: con una cuenta gratis sigues practicando y te recomiendo según tus errores. No pide tarjeta.', corto: 'crear tu cuenta gratis', boton: { label: 'Crear mi cuenta gratis', href: 'miembros.html' } };
      return { kind: 'visitante', texto: 'Sin cuenta no guardo tus ejercicios, así que todavía no puedo saber qué te cuesta. Te recomiendo la práctica gratis de hoy: unos minutos y en tu nivel. Con una cuenta gratis guardo tu progreso y te recomiendo según tus errores.', corto: 'la práctica gratis de hoy', boton: { label: 'Practicar gratis', href: ENL.gratis } };
    }
    if (!perfil || !SP) {
      var b0 = plan === 'miembro' ? { label: 'Empezar mi práctica de hoy', href: ENL.planHoy } : o.limite ? { label: 'Seguir con el curso TO BE', href: cursoHref('to-be') } : { label: 'Empezar mi práctica gratis', href: ENL.gratis };
      return { kind: 'sinperfil', texto: 'Ahora no pude revisar tus ejercicios, así que no te voy a inventar una recomendación. ' + (plan === 'miembro' ? 'Te sugiero tu sesión de hoy: se arma sola con tu nivel y tus errores.' : o.limite ? 'Hoy ya usaste tus ejercicios gratis, pero los cursos gratis no los gastan.' : 'Te sugiero tu práctica gratis de hoy.'), corto: 'tu práctica de hoy', boton: b0 };
    }
    var cursos = cursosDesde(perfil, catalogo(o));
    var step = null;
    try {
      step = SP.decide({ member: plan === 'miembro', courses: cursos, freeCourses: FREE_COURSES, badges: Array.isArray(perfil.badge_courses) ? perfil.badge_courses : null, profile: perfil, hasPractice: !!perfil.last_practice_at,
        today: o.hoy || hoyStr(), freeLeft: plan === 'miembro' ? 99 : (o.limite ? 0 : 1) });
    } catch (e) { step = null; }
    if (!step) return recomendacion(null, plan, o);
    var c = step.course, r = { kind: step.kind, tema: step.tema || null, personal: false };
    if (step.kind === 'first' && !c) {
      r.texto = 'Todavía no tengo ejercicios tuyos para saber qué te cuesta, y no te voy a inventar nada. Te recomiendo empezar con tu primera práctica: son unos 5 minutos y con eso ya puedo orientarte mejor.';
      r.corto = 'tu primera práctica'; r.boton = { label: 'Empezar mi primera práctica', href: plan === 'miembro' ? ENL.planCorto : ENL.gratis };
    } else if (c && /^(first|lesson|finish|next|eval)$/.test(step.kind)) {
      var nom = '«' + corto(c.title) + '»', left = c.total - c.done;
      if (step.kind === 'eval') {   // 15 dic 2026: igual que el Inicio (SiguientePaso con las insignias del perfil)
        r.texto = 'Completaste las ' + c.total + ' lecciones del curso ' + nom + '. Solo te falta la evaluación para ganar tu insignia.';
        r.corto = 'hacer la evaluación del curso ' + nom; r.boton = { label: 'Hacer la evaluación', href: step.href || ('academia.html#/curso/' + encodeURIComponent(c.id) + '/evaluacion') };
        return r;
      }
      if (step.kind === 'first') r.texto = 'Todavía no tengo ejercicios tuyos para saber qué te cuesta. Hoy ya usaste tus ejercicios gratis, pero puedes empezar el curso ' + nom + ': es gratis con tu cuenta y no gasta ejercicios.';
      else if (step.kind === 'finish') r.texto = 'Te recomiendo terminar el curso ' + nom + ': llevas ' + c.done + ' de ' + c.total + ' lecciones y te ' + (left === 1 ? 'falta 1' : 'faltan ' + left) + ' para la evaluación y su insignia.';
      else if (step.start) r.texto = 'Vas bien y no veo un tema que te esté costando de forma clara. Lo nuevo para hoy es empezar el curso ' + nom + ', el siguiente de tu ruta.';
      else r.texto = 'Vas bien y no veo un tema que te esté costando de forma clara. Te recomiendo seguir con el curso ' + nom + ': llevas ' + c.done + ' de ' + c.total + ' lecciones y hoy toca la ' + Math.min(c.done + 1, c.total) + '.';
      r.corto = (step.kind === 'finish' ? 'terminar el curso ' : step.start || step.kind === 'first' ? 'empezar el curso ' : 'seguir con el curso ') + nom;
      r.boton = { label: step.kind === 'finish' ? 'Terminar el curso' : step.start || step.kind === 'first' ? 'Empezar el curso' : 'Continuar el curso', href: cursoHref(c.id) };
    } else if (step.kind === 'reinforce') {
      var d = difDe(perfil, step.tema) || {}, lab = d.label || step.title;
      r.personal = true;
      r.texto = 'Hoy te recomiendo reforzar «' + lab + '»: en tus ejercicios de los últimos 30 días fallaste ' + d.fails + ' de tus ' + d.answers + ' respuestas de ese tema. ' +
        (plan === 'miembro' ? 'Te dejo una sesión solo de ese tema.' : 'Te dejo una práctica gratis corta de ese tema.');
      r.corto = 'reforzar «' + lab + '»'; r.boton = { label: 'Practicar ' + lab + (plan === 'miembro' ? '' : ' gratis'), href: temaHref(step.tema, plan) };
    } else if (step.kind === 'retomar') {
      var dias = typeof perfil.days_since_practice === 'number' ? perfil.days_since_practice : null;
      r.texto = (dias !== null ? 'Llevas ' + plural(dias, 'día', 'días') + ' sin practicar, y no pasa nada. ' : '') + 'Hoy basta una sesión corta de 5 minutos para retomar el ritmo.';
      r.corto = 'una sesión corta para retomar'; r.boton = plan === 'miembro' ? { label: 'Retomar con 5 minutos', href: ENL.planCorto } : { label: 'Retomar con una práctica corta', href: ENL.gratis };
    } else if (step.kind === 'practice') {
      var pocos = (+perfil.answers_30 || 0) < 10;
      r.texto = (pocos ? 'Todavía tengo pocos ejercicios tuyos para ver un patrón claro, así que no te invento un tema difícil. ' : 'Vas bien y no veo un tema que te esté costando de forma clara. ') +
        (plan === 'miembro' ? 'Te recomiendo tu sesión de hoy: se arma sola con tu nivel y tus errores pendientes.' : 'Te recomiendo tu práctica gratis de hoy, en tu nivel.');
      r.corto = 'tu práctica de hoy'; r.boton = plan === 'miembro' ? { label: 'Empezar mi práctica de hoy', href: ENL.planHoy } : { label: 'Empezar mi práctica gratis', href: ENL.gratis };
    } else {   // done: cuenta gratis sin ejercicios hoy y sin curso gratis pendiente
      var da = ((perfil.difficulties) || []).filter(function (x) { return x && x.article; })[0];
      r.texto = 'Hoy ya usaste tus ejercicios gratis y no tienes un curso gratis pendiente. Mañana se renuevan tus ejercicios.' + (da ? ' Mientras, te sugiero repasar la clase de «' + da.label + '», que es lo que más te está costando.' : ' Si quieres practicar sin límite, la membresía abre todo.');
      r.corto = da ? 'repasar la clase de «' + da.label + '»' : 'volver mañana';
      r.boton = da ? { label: 'Repasar la clase: ' + da.label, href: da.article } : { label: '¿Qué incluye la membresía?', to: 'members' };
    }
    // 15 dic 2026 · «Tu primera semana»: el mismo plan que ve en su Inicio (primera-semana.js, guardado para toda la semana), no otro.
    if (plan === 'miembro') {
      var PS = o.PS || root.PrimeraSemana, ps = null;
      try { if (PS && PS.ACTIVA) ps = PS.plan({ activa: true, hoy: o.hoy || hoyStr(), perfil: perfil, objetivo: perfil.objetivo || '', cursos: cursosPS(cursos), siguiente: step, errores: [], usadas: o.usadas || usadasLocal(), sesiones: [] }); } catch (e) { ps = null; }
      if (ps) {
        var falta = ps.pasos.filter(function (x) { return !x.hecho; });
        r.primeraSemana = ps;
        r.texto += ' Vas en el día ' + ps.dia + ' de tu primera semana' + (falta.length ? ': ' + (falta.length === 1 ? 'te falta un paso, ' : 'te faltan ' + falta.length + ' pasos: ') + falta.map(function (x) { return '«' + x.titulo + '»'; }).join(' y ') + '. Los ves también en tu Inicio.' : ' y ya hiciste todos sus pasos.');
      }
    }
    return r;
  }
  function usadasLocal() { try { var s = typeof LeoScope !== 'undefined' && LeoScope.store; return (s && (JSON.parse(s.getItem('icl_descubre_v1') || '{}').usadas)) || {}; } catch (e) { return {}; } }
  // Los cursos de SiguientePaso, en el formato de primera-semana.js (id, title, done, total, started, finished).
  function cursosPS(cs) {
    return (cs || []).map(function (c) { return c && { id: c.id, title: c.title, done: +c.done || 0, total: +c.total || 0, started: (+c.done || 0) > 0, finished: !!c.finished || ((+c.total || 0) > 0 && (+c.done || 0) >= c.total), lastDay: c.lastDay || null }; }).filter(Boolean);
  }

  // «¿En qué estoy fallando?»: el tema con más evidencia (las mismas reglas del servidor) y UN botón según la cuenta.
  function fallas(perfil, plan0, o) {
    o = o || {};
    var plan = planDe(plan0, perfil);
    if (plan === 'visitante') return { texto: 'Para saberlo necesito ver tus ejercicios. Con una cuenta gratis guardo tu progreso y te digo qué tema te está costando más. No pide tarjeta.', boton: { label: 'Crear mi cuenta gratis', href: 'miembros.html' } };
    if (!perfil) return { texto: 'Ahora no pude revisar tus ejercicios. En tu panel ves tu progreso y lo que te conviene practicar hoy.', boton: { label: 'Ir a mi panel', href: 'miembros.html' } };
    var lista = ((perfil.difficulties) || []).filter(function (d) { return d && d.tema && d.answers > 0 && d.fails >= 2 && d.fails / d.answers >= 0.4; });
    if (!lista.length) {
      var rec = recomendacion(perfil, plan, o);
      return { texto: 'Por ahora no veo un tema que te esté costando de forma clara. Para decirlo con seguridad necesito al menos un par de errores repetidos en el mismo tema. Sigue practicando y aquí te lo digo.', boton: rec.boton, kind: rec.kind };
    }
    var d = lista[0], texto = 'Según tus ejercicios de los últimos 30 días, lo que más te está costando es «' + d.label + '»: ' + d.fails + ' de tus ' + d.answers + ' respuestas tuvieron error.';
    if (lista[1]) texto += ' Después viene «' + lista[1].label + '».';
    var boton = null;
    if (plan === 'miembro') boton = { label: 'Practicar ' + d.label, href: temaHref(d.tema, plan) };
    else if (d.free_practice === true && !o.limite) boton = { label: 'Practicar ' + d.label + ' gratis', href: temaHref(d.tema, plan) };
    else if (d.course && d.course_free === true) boton = { label: 'Curso gratis de ese tema', href: cursoHref(d.course) };
    else if (d.article) boton = { label: 'Repasar la clase: ' + d.label, href: d.article };
    else if (d.glossary) boton = { label: 'Explicación rápida: ' + d.label, href: 'glosario/' + d.glossary + '/' };
    texto += boton && /^Practicar/.test(boton.label) ? ' Te sugiero empezar por ahí con una práctica corta.' : o.limite && plan !== 'miembro' ? ' Hoy ya usaste tus ejercicios gratis; mañana puedes practicarlo. Mientras, repasa la clase.' : ' Ese tema todavía no tiene práctica gratis en tu nivel; empieza por la clase.';
    return { texto: texto, boton: boton, tema: d.tema, personal: true };
  }

  // «¿Cómo voy?»: avance real en 2 o 3 frases cercanas y el siguiente paso.
  function avance(perfil, plan0, o) {
    o = o || {};
    var plan = planDe(plan0, perfil);
    if (plan === 'visitante') return { texto: 'Sin cuenta no puedo guardar tu avance, así que no te puedo decir cómo vas. Con una cuenta gratis guardo tus prácticas, tus cursos y tus insignias, y te lo cuento cuando quieras. No pide tarjeta.', boton: { label: 'Crear mi cuenta gratis', href: 'miembros.html' } };
    if (!perfil) return { texto: 'Ahora no pude revisar tu avance, así que prefiero no inventarte números. En tu progreso lo ves completo.', boton: plan === 'miembro' ? { label: 'Ver mi progreso', href: 'progreso.html' } : { label: 'Ir a mi panel', href: 'miembros.html' } };
    var rec = recomendacion(perfil, plan, o);
    var cursos = cursosDesde(perfil, catalogo(o)), enCurso = cursos.filter(function (c) { return c.started && !c.finished; }).sort(function (a, b) { return String(b.lastDay || '') > String(a.lastDay || '') ? 1 : -1; })[0];
    var dias = +perfil.active_days_30 || 0, resp = +perfil.answers_30 || 0;
    if (!perfil.last_practice_at && !enCurso && !cursos.some(function (c) { return c.done > 0; })) return { texto: 'Todavía no tengo ejercicios tuyos para contarte cómo vas, y no te voy a inventar nada. ' + rec.texto.replace(/^Todavía no tengo ejercicios tuyos para saber qué te cuesta, y no te voy a inventar nada\. /, ''), boton: rec.boton };
    var f = [];
    if (dias > 0) f.push('En los últimos 30 días practicaste ' + plural(dias, 'día', 'días') + (resp >= 5 ? ' y respondiste al menos ' + resp + ' ejercicios' : '') + '.' + (perfil.practiced_today ? ' ¡Y hoy ya practicaste!' : ''));
    else if (typeof perfil.days_since_practice === 'number') f.push('Hace ' + plural(perfil.days_since_practice, 'día', 'días') + ' que no practicas, y no pasa nada: se retoma con 5 minutos.');
    var logros = [], fu = (perfil.strengths || []).filter(function (s) { return s && s.label; }), mas = (perfil.mastered_7d || []).filter(Boolean), ins = +perfil.badges || 0;
    // Medidor por tema (4 dic 2026): «dominas» solo con la evidencia del servidor (preguntas distintas, varios días); si no, «vas muy bien».
    var tm = Array.isArray(perfil.temas) ? perfil.temas : null, dom = tm ? tm.filter(function (t) { return t && t.label && t.estado === 'dominado'; }) : [];
    var mej = (perfil.mejoras || []).filter(function (m) { return m && m.label; });
    var lista2 = function (xs) { return xs.slice(0, 2).map(function (s) { return '«' + s.label + '»'; }).join(' y ') + (xs.length > 2 ? ' y ' + plural(xs.length - 2, 'tema más', 'temas más') : ''); };
    if (dom.length) logros.push('ya dominas ' + lista2(dom));
    else if (fu.length) logros.push('vas muy bien en ' + lista2(fu));
    if (mej.length) logros.push('mejoraste en ' + lista2(mej) + ', que antes te costaba');
    if (mas.length) logros.push('esta semana superaste errores de ' + mas.slice(0, 2).map(function (s) { return '«' + s + '»'; }).join(' y '));
    if (ins) logros.push('tienes ' + plural(ins, 'insignia', 'insignias'));
    if (logros.length) { var lg = logros.length > 1 ? logros.slice(0, -1).join(', ') + ' y ' + logros[logros.length - 1] : logros[0]; f.push(lg.charAt(0).toUpperCase() + lg.slice(1) + '. ¡Eso es avance real!'); }
    if (enCurso) f.push('En la Academia vas en la lección ' + Math.min(enCurso.done + 1, enCurso.total) + ' de ' + enCurso.total + ' de «' + corto(enCurso.title) + '». Para hoy te sugiero ' + rec.corto + '.');
    else f.push('Para hoy te sugiero ' + rec.corto + '.');
    return { texto: f.join(' '), boton: rec.boton, kind: rec.kind, personal: true };
  }

  // Acompañamiento: contexto 'termino' (acaba de terminar una sesión) o 'practica' (está en una práctica o lección).
  var PAGINAS_PRACTICA = /^(practica|practica-miembros|plan-estudio|gramatica|vocabulario|listening|speaking|writing|lectura|mixto|errores|academia|juego|sonidos|toefl|ielts|toeic|cambridge)\.html$/;
  function esPaginaPractica(p) { return PAGINAS_PRACTICA.test(String(p || '')); }
  function acompanar(perfil, plan0, o) {
    o = o || {};
    var plan = planDe(plan0, perfil);
    if (plan === 'visitante' || !perfil) return null;
    var rec = recomendacion(perfil, plan, o);
    if (!rec || !rec.boton || rec.kind === 'done') return null;
    var pag = String(o.pagina || '');
    if (o.contexto !== 'termino' && pag && rec.boton.href && rec.boton.href.split('?')[0] === pag && rec.boton.href.indexOf('tema=') < 0 && rec.boton.href.indexOf('curso=') < 0) return null;   // ya está ahí
    var texto = o.contexto === 'termino'
      ? '¡Buen trabajo con tu sesión! Si quieres seguir, mi sugerencia es ' + rec.corto + '.'
      : 'Aquí estoy si te surge una duda en un ejercicio. Y cuando termines, tu siguiente paso: ' + rec.corto + '.';
    return { texto: texto, boton: rec.boton, kind: rec.kind };
  }

  // ---------- Conversaciones guiadas ----------
  // Cada turno: Riso dice una línea (en/es); el alumno elige (opciones con «por» = por qué no) o escribe (acepta / errores).
  // Ninguna oración en inglés se repite entre turnos, opciones ni guiones (lo comprueba tools/tests/riso-guia.test.js).
  var GUIONES = [
    { id: 'cafeteria', titulo: 'En la cafetería', nivel: 'A1', gratis: true, rol: 'Riso AI (cafetería)', articulo: 'articulo-ingles-restaurante.html', articuloTitulo: 'Inglés en un restaurante',
      intro: 'Vamos a la cafetería. Yo atiendo y tú pides. Responde tocando una opción o escribiendo en inglés.',
      frases: ['Can I have...? (¿Me das...?)', 'to go (para llevar)', 'by card (con tarjeta)'],
      turnos: [
        { en: 'Hi there! What can I get for you today?', es: '¡Hola! ¿Qué te sirvo hoy?', tipo: 'elegir', tema: ['can-cant', "Can y can't"],
          opciones: [{ en: 'Can I have a coffee with milk, please?', ok: true }, { en: 'I want coffee milk.', por: 'Se entiende, pero suena brusco y falta «with»: café con leche es «coffee with milk».' }, { en: 'Give me one coffee.', por: '«Give me» suena a orden. En una cafetería se pide con «Can I have...?» o «I\'d like...».' }],
          acepta: [/\b(can|could|may) i (have|get)\b/, /\bi d like\b|\bi would like\b/],
          bien: '«Can I have...?» es la forma amable y natural de pedir algo, y «please» al final suena muy bien.' },
        { en: 'Sure. What size would you like: small, medium or large?', es: 'Claro. ¿De qué tamaño lo quieres: pequeño, mediano o grande?', tipo: 'escribir', pide: 'Pide uno mediano.',
          acepta: [/\bmedium\b/], errores: [[/\bmedian\b|\bmediano\b|\bmiddle\b/, 'Mediano en inglés es «medium». «Median» y «middle» significan otra cosa.']],
          modelo: ['A medium, please.', 'Uno mediano, por favor.'], pista: 'Mediano se dice «medium». Puedes responder con esa palabra y «please».',
          bien: '«Medium» es mediano. Con «please» queda perfecto.' },
        { en: 'Is that for here or to go?', es: '¿Es para tomar aquí o para llevar?', tipo: 'elegir',
          opciones: [{ en: 'To go, please.', ok: true }, { en: 'For carry, please.', por: '«Carry» no se usa así. Para llevar se dice «to go» (en Estados Unidos) o «takeaway» (en Reino Unido).' }, { en: 'I go, please.', por: '«I go» significa «yo voy». Para llevar se dice «to go».' }],
          acepta: [/\bto go\b/, /\bfor here\b/, /\btake ?away\b/],
          bien: '«To go» es para llevar. Si fuera para tomar ahí, dirías «for here».' },
        { en: 'Would you like anything else?', es: '¿Quieres algo más?', tipo: 'escribir', pide: 'Di que no, gracias, que eso es todo.',
          acepta: [/\bno\b.*\b(thank you|thanks)\b/, /\bthat s all\b|\bthat is all\b|\bnothing else\b|\bi m good\b/], errores: [[/\bthanks you\b/, 'Se dice «thank you» o «thanks», pero no «thanks you».'], [/\bno more\b/, '«No more» suena cortante. Lo natural es «No, thank you. That\'s all.»']],
          modelo: ['No, thank you. That\'s all.', 'No, gracias. Eso es todo.'], pista: 'Gracias es «thank you». «Eso es todo» se dice «that\'s all».',
          bien: 'Amable y claro. «That\'s all» es muy útil para cerrar un pedido.' },
        { en: 'That\'s four fifty. How would you like to pay?', es: 'Son cuatro con cincuenta. ¿Cómo quieres pagar?', tipo: 'elegir',
          opciones: [{ en: 'By card, please.', ok: true }, { en: 'With card of credit.', por: 'En inglés el tipo va antes: «credit card». Y lo más natural para pagar es «by card».' }, { en: 'I pay in card.', por: 'Con tarjeta se dice «by card», no «in card».' }],
          acepta: [/\bby (card|credit card|debit card)\b/, /\b(in|with) cash\b|\bcash\b/],
          bien: '«By card» es con tarjeta. En efectivo sería «in cash».' }
      ],
      fin: ['Here you go. Have a great day!', 'Aquí tienes. ¡Que tengas un gran día!'] },
    { id: 'entrevista', titulo: 'Preséntate en una entrevista', nivel: 'A2', gratis: false, rol: 'Riso AI (entrevista)', articulo: 'articulo-entrevista-trabajo-ingles.html', articuloTitulo: 'Entrevista de trabajo en inglés',
      intro: 'Ahora es una entrevista de trabajo. Yo hago las preguntas y tú te presentas. Responde tocando una opción o escribiendo en inglés.',
      frases: ['I\'m a... with three years of experience', 'I want to learn and grow', 'I worked at...'],
      turnos: [
        { en: 'Good morning. Please, tell me a little about yourself.', es: 'Buenos días. Por favor, cuéntame un poco sobre ti.', tipo: 'elegir', tema: ['to-be-presente', 'To be (presente)'],
          opciones: [{ en: 'I\'m a sales assistant with three years of experience.', ok: true }, { en: 'I have 28 years and I am sales assistant.', por: 'La edad va con «to be» («I\'m 28») y la profesión necesita «a»: «I\'m a sales assistant».' }, { en: 'Me is a sales assistant.', por: 'El sujeto es «I», no «me»: «I\'m a sales assistant».' }],
          acepta: [/\bi m an? [a-z]+/, /\bi am an? [a-z]+/],
          bien: 'La profesión va con «a» y la experiencia con «years of experience». Corto y claro.' },
        { en: 'Why do you want to work with us?', es: '¿Por qué quieres trabajar con nosotros?', tipo: 'escribir', pide: 'Di que quieres aprender y crecer con la empresa (empieza con «I want to...»).', tema: ['gerundios-infinitivos', 'Gerundio e infinitivo'],
          acepta: [/\bi (want|would like|d like) to (learn|grow|work|develop|improve)\b/], errores: [[/\bi want (learn|grow|work)\b/, 'Después de «want» va «to»: «I want to learn».'], [/\bi want learning\b|\bi want to learning\b/, 'Después de «want to» el verbo va en su forma base: «I want to learn», sin -ing.']],
          modelo: ['I want to learn and grow with your company.', 'Quiero aprender y crecer con su empresa.'], pista: 'Usa «I want to» y un verbo base: learn (aprender), grow (crecer).',
          bien: '«I want to» más el verbo base es justo lo que se necesita aquí.' },
        { en: 'What is your biggest strength?', es: '¿Cuál es tu mayor fortaleza?', tipo: 'elegir', tema: ['presente-simple', 'Presente simple'],
          opciones: [{ en: 'I work well in a team and I learn fast.', ok: true }, { en: 'I am work well in a team.', por: 'No se mezcla «am» con otro verbo en presente simple: «I work well», sin «am».' }, { en: 'I working well in team.', por: 'Falta el verbo bien formado: «I work well in a team», en presente simple.' }],
          acepta: [/\bi (work|learn|communicate|solve|adapt|listen)\b/, /\bi m (good|great) at\b/],
          bien: 'Presente simple para hablar de cómo eres: «I work», «I learn». Transmite seguridad.' },
        { en: 'Where did you work before?', es: '¿Dónde trabajaste antes?', tipo: 'escribir', pide: 'Di que trabajaste en una tienda de ropa (usa «I worked...»).', tema: ['pasado-regulares', 'Pasado simple (verbos regulares)'],
          acepta: [/\bi worked (in|at|for)\b/, /\bi was (a|an) [a-z]+ (in|at)\b/], errores: [[/\bi work (in|at|for)\b/, 'Para el pasado se usa «worked», con -ed: «I worked at...».'], [/\bi did worked\b|\bi was work\b/, 'En pasado afirmativo basta «worked», sin «did» ni «was».']],
          modelo: ['I worked at a clothing store for two years.', 'Trabajé en una tienda de ropa durante dos años.'], pista: 'Trabajé es «I worked». Tienda de ropa: «clothing store».',
          bien: '«Worked» con -ed es el pasado correcto. Muy bien.' },
        { en: 'Do you have any questions for me?', es: '¿Tienes alguna pregunta para mí?', tipo: 'elegir', tema: ['question-words', 'Palabras para preguntar'],
          opciones: [{ en: 'Yes. What are the working hours?', ok: true }, { en: 'Yes. What is the hours of work?', por: '«Hours» es plural, así que va con «are»: «What are the working hours?».' }, { en: 'Yes. Which hours I work?', por: 'En una pregunta, el auxiliar va antes del sujeto: «What hours do I work?». Lo más natural: «What are the working hours?».' }],
          acepta: [/^(yes )?(what|when|how|where|who|which|is|are|do|does|can) [a-z ]+$/],
          bien: 'Hacer una pregunta muestra interés. «What are the working hours?» es preguntar por el horario.' }
      ],
      fin: ['Thank you for coming. We will call you next week.', 'Gracias por venir. Te llamaremos la próxima semana.'] },
    { id: 'aeropuerto', titulo: 'En el aeropuerto (migración)', nivel: 'A1-A2', gratis: false, rol: 'Riso AI (migración)', articulo: 'articulo-preguntas-migracion-ingles.html', articuloTitulo: 'Preguntas de migración en inglés',
      intro: 'Llegaste al aeropuerto y estás en migración. Yo reviso tu pasaporte y tú respondes. Toca una opción o escribe en inglés.',
      frases: ['Here you are (aquí tiene)', 'I\'m here on vacation', 'for two weeks (durante dos semanas)'],
      turnos: [
        { en: 'Good afternoon. May I see your passport, please?', es: 'Buenas tardes. ¿Me permite ver su pasaporte, por favor?', tipo: 'elegir',
          opciones: [{ en: 'Of course. Here you are.', ok: true }, { en: 'Of course. Here are you.', por: 'El orden es «Here you are», no «Here are you».' }, { en: 'Yes, take.', por: 'Suena brusco. Lo natural al entregar algo es «Here you are» o «Here it is».' }],
          acepta: [/\bhere you are\b|\bhere it is\b|\bhere you go\b/],
          bien: '«Here you are» (o «Here it is») es lo que se dice al entregar algo.' },
        { en: 'What is the purpose of your visit?', es: '¿Cuál es el propósito de su visita?', tipo: 'escribir', pide: 'Di que vienes de vacaciones (o de turismo).',
          acepta: [/\bvacation\b|\bholiday\b|\btourism\b|\btourist\b|\bsightseeing\b|\bvisit (my|some|a) [a-z]+/], errores: [[/\bvacations\b/, 'Casi. En inglés de Estados Unidos se dice «on vacation», en singular.'], [/\bin vacation\b/, 'Se dice «on vacation», con «on».']],
          modelo: ['I\'m here on vacation.', 'Estoy aquí de vacaciones.'], pista: 'De vacaciones se dice «on vacation». Empieza con «I\'m here...».',
          bien: 'Respuesta corta y clara, justo lo que se espera en migración.' },
        { en: 'How long are you going to stay?', es: '¿Cuánto tiempo se va a quedar?', tipo: 'elegir', tema: ['since-for', 'Since y for'],
          opciones: [{ en: 'For two weeks.', ok: true }, { en: 'Since two weeks.', por: '«Since» marca el punto de inicio («since Monday»). Para la duración se usa «for».' }, { en: 'During two weeks I stay.', por: 'Se entiende, pero lo natural es «For two weeks» o «I\'m staying for two weeks».' }],
          acepta: [/^(i m staying |i will stay |i ll stay )?for (a|an|one|two|three|four|five|six|ten|[0-9]+) [a-z]+/],
          bien: 'Para la duración se usa «for»: «for two weeks».' },
        { en: 'Where are you staying?', es: '¿Dónde se va a hospedar?', tipo: 'escribir', pide: 'Di que te quedas en un hotel del centro (usa «I\'m staying at...»).', tema: ['presente-continuo', 'Presente continuo'],
          acepta: [/\b(staying|stay)\b.*\b(hotel|friend|house|apartment|airbnb|hostel|family|cousin|aunt|uncle)\b/, /\bat (a|the|my) [a-z ]*(hotel|hostel)\b/], errores: [[/\bi m stay\b|\bi am stay\b/, 'Con «I\'m» el verbo lleva -ing: «I\'m staying at...».'], [/\bi staying\b/, 'Falta «am»: «I\'m staying at...».']],
          modelo: ['I\'m staying at a hotel downtown.', 'Me hospedo en un hotel del centro.'], pista: 'Usa «I\'m staying at» y el lugar: «a hotel downtown».',
          bien: '«I\'m staying at...» es la forma natural de decir dónde te hospedas.' },
        { en: 'Do you have anything to declare?', es: '¿Tiene algo que declarar?', tipo: 'elegir', tema: ['do-does', 'Do y does'],
          opciones: [{ en: 'No, I have nothing to declare.', ok: true }, { en: 'No, I don\'t have nothing.', por: 'En inglés no se usan dos negaciones juntas: «I don\'t have anything» o «I have nothing».' }, { en: 'No, I not have.', por: 'Para negar en presente se usa «don\'t»: «I don\'t have anything».' }],
          acepta: [/\bi don t have anything\b|\bi have nothing\b|^no nothing\b|^nothing\b|^no i don t$/],
          bien: 'Una sola negación: «I have nothing» o «I don\'t have anything».' }
      ],
      fin: ['Welcome to the United States. Enjoy your stay!', 'Le damos la bienvenida a Estados Unidos. ¡Disfrute su estadía!'] },
    { id: 'compras', titulo: 'Comprar ropa (tallas)', nivel: 'A1', gratis: false, rol: 'Riso AI (tienda)', articulo: 'articulo-this-that-these-those.html', articuloTitulo: 'This, that, these y those',
      intro: 'Entras a una tienda de ropa. Yo atiendo y tú buscas una chaqueta de tu talla. Responde tocando una opción o escribiendo en inglés.',
      frases: ['I\'m looking for... (estoy buscando...)', 'Can I try it on? (¿me lo puedo probar?)', 'a smaller size (una talla más pequeña)'],
      turnos: [
        { en: 'Hi! Are you looking for anything in particular?', es: '¡Hola! ¿Buscas algo en especial?', tipo: 'elegir', tema: ['presente-continuo', 'Presente continuo'],
          opciones: [{ en: 'Yes, I\'m looking for a jacket.', ok: true }, { en: 'Yes, I search a jacket.', por: '«Search» se usa para buscar información. En una tienda se dice «I\'m looking for...».' }, { en: 'Yes, I\'m looking a jacket.', por: 'Falta «for»: buscar algo es «looking for».' }],
          acepta: [/\bi m looking for\b|\bi am looking for\b/, /\bi need (a|an|some)\b/],
          bien: '«I\'m looking for...» es la frase clave para decir qué buscas en una tienda.' },
        { en: 'Sure. The jackets are over here. Which size do you need?', es: 'Claro. Las chaquetas están por aquí. ¿Qué talla necesitas?', tipo: 'escribir', pide: 'Di que usas talla pequeña («small»).', tema: ['presente-simple', 'Presente simple'],
          acepta: [/\bsmall\b/], errores: [[/\bi m small\b|\bi am small\b/, '«I\'m small» habla de tu tamaño, no de la talla. Para la talla se dice «I wear a small».'], [/\bpeque/, 'Pequeña en inglés es «small».']],
          modelo: ['I usually wear a small.', 'Normalmente uso talla pequeña.'], pista: 'Pequeña es «small». Puedes decir «I wear a small».',
          bien: '«I wear a small» es como se dice la talla. «Wear» es llevar puesto.' },
        { en: 'This one is a small. Would you like to try it on?', es: 'Esta es talla pequeña. ¿Te la quieres probar?', tipo: 'elegir', tema: ['question-words', 'Palabras de pregunta (what, where, when, who)'],
          opciones: [{ en: 'Yes, please. Where are the fitting rooms?', ok: true }, { en: 'Yes, please. Where are the testers?', por: 'Los probadores son «fitting rooms» (o «changing rooms»). «Testers» son muestras.' }, { en: 'Sure. Where is the proof rooms?', por: '«Proof» no sirve para probarse ropa, y con plural va «are»: «Where are the fitting rooms?».' }],
          acepta: [/\b(fitting|changing|dressing) rooms?\b/, /^yes( please)?$/],
          bien: 'Los probadores son «fitting rooms», y con plural se pregunta «Where are...?».' },
        { en: 'How does it fit?', es: '¿Qué tal te queda?', tipo: 'escribir', pide: 'Di que te queda un poco grande y pide una talla más pequeña.', tema: ['comparativos', 'Comparativos'],
          acepta: [/\b(too|a little|a bit) (big|large)\b/, /\bsmaller (size|one)\b|\ba size smaller\b/], errores: [[/\bmore small\b|\bmore little\b/, 'Más pequeña se dice «smaller», no «more small».'], [/\bgrande\b/, 'Grande es «big».']],
          modelo: ['It is a little big. Do you have a smaller size?', 'Me queda un poco grande. ¿Tienes una talla más pequeña?'], pista: 'Grande es «big» y más pequeña es «smaller». Pregunta con «Do you have...?».',
          bien: '«Smaller» es el comparativo de «small», y «a little big» es un poco grande.' },
        { en: 'Good news, we have it in extra small. Will you take it?', es: 'Buenas noticias, la tenemos en extra pequeña. ¿Te la llevas?', tipo: 'elegir', tema: ['will-going-to', 'Will y going to'],
          opciones: [{ en: 'Yes, I\'ll take it. How much is this jacket?', ok: true }, { en: 'Yes, I take. How much costs?', por: 'Faltan palabras: «I\'ll take it» (me la llevo) y «How much is this jacket?» (¿cuánto cuesta esta chaqueta?).' }, { en: 'Yes, I\'ll carry it with me.', por: 'Para decir «me lo llevo» al comprar se usa «take», no «carry»: «I\'ll take it».' }],
          acepta: [/\bi ll take it\b|\bi will take it\b/, /\bhow much (is it|does it cost)\b/],
          bien: '«I\'ll take it» es «me la llevo», y «How much is this jacket?» pregunta el precio. Con «this» señalas lo que tienes en la mano.' }
      ],
      fin: ['It is thirty dollars. You can pay at the register.', 'Son treinta dólares. Puedes pagar en la caja.'] },
    { id: 'hotel', titulo: 'Check-in en el hotel', nivel: 'A1-A2', gratis: false, rol: 'Riso AI (recepción)', articulo: 'articulo-problemas-hotel-ingles.html', articuloTitulo: 'Problemas en un hotel en inglés',
      intro: 'Llegaste a tu hotel. Yo estoy en la recepción y tú haces el check-in. Responde tocando una opción o escribiendo en inglés.',
      frases: ['I have a reservation under... (tengo una reserva a nombre de...)', 'for three nights (por tres noches)', 'What time is breakfast? (¿a qué hora es el desayuno?)'],
      turnos: [
        { en: 'Good evening! How can I help you tonight?', es: '¡Buenas noches! ¿En qué le puedo ayudar esta noche?', tipo: 'elegir', tema: ['verbo-have', 'Verbo have'],
          opciones: [{ en: 'Hi. I have a reservation under the name Rivera.', ok: true }, { en: 'Hi. I have a reserve for Rivera.', por: '«Reserve» es el verbo (reservar). La reserva es «reservation» (o «booking»): «I have a reservation».' }, { en: 'Hello. I am a reservation for Rivera.', por: 'Con «I am» dices que tú eres la reserva. Tener una reserva es «I have a reservation».' }],
          acepta: [/\b(i have|i ve got|i made) a (reservation|booking)\b/, /\bcheck ?in\b/],
          bien: '«I have a reservation under...» es la frase clave del check-in. Aquí «under» significa «a nombre de».' },
        { en: 'Perfect. How many nights are you staying with us?', es: 'Perfecto. ¿Cuántas noches se queda con nosotros?', tipo: 'escribir', pide: 'Di que te quedas tres noches.', tema: ['since-for', 'Since y for'],
          acepta: [/\b(three|3) nights\b/], errores: [[/\b(three|3) night\b/, 'Con más de una noche va en plural: «three nights».'], [/\bnoches\b/, 'Noches en inglés es «nights»: «three nights».']],
          modelo: ['For three nights, please.', 'Por tres noches, por favor.'], pista: 'Noche es «night» y en plural «nights». Empieza con «For three...».',
          bien: '«Nights» en plural y «for» para la duración. Perfecto.' },
        { en: 'Can I have your passport and a credit card, please?', es: '¿Me da su pasaporte y una tarjeta de crédito, por favor?', tipo: 'elegir', tema: ['pronombres', 'Pronombres (sujeto y objeto)'],
          opciones: [{ en: 'Sure. Here they are.', ok: true }, { en: 'Sure. Here are.', por: 'Falta el sujeto: «Here they are» (son dos cosas) o «Here it is» (una).' }, { en: 'Yes. Here is they.', por: 'Con dos cosas el orden es «Here they are», no «Here is they».' }],
          acepta: [/\bhere they are\b|\bhere you go\b|\bhere you are\b/],
          bien: '«Here they are» porque entregas dos cosas. Con una sola dirías «Here it is».' },
        { en: 'Your room is four twelve, on the fourth floor. What else can I tell you?', es: 'Su habitación es la cuatrocientos doce, en el cuarto piso. ¿Qué más le puedo decir?', tipo: 'escribir', pide: 'Pregunta a qué hora es el desayuno.', tema: ['question-words', 'Palabras de pregunta (what, where, when, who)'],
          acepta: [/\bwhat time is (the )?breakfast\b/, /\bwhen is (the )?breakfast\b/, /\bwhat time (do|does) (you serve|they serve|breakfast)\b/], errores: [[/\bwhat hour\b/, 'Para preguntar la hora se dice «What time...?», no «What hour».'], [/\bdesayuno\b/, 'Desayuno en inglés es «breakfast».']],
          modelo: ['What time is breakfast?', '¿A qué hora es el desayuno?'], pista: 'Desayuno es «breakfast». Para preguntar la hora: «What time is...?».',
          bien: '«What time is...?» es la forma de preguntar a qué hora es algo.' },
        { en: 'It is from seven to ten in the restaurant. Do you need help with your bags?', es: 'Es de siete a diez, en el restaurante. ¿Necesita ayuda con sus maletas?', tipo: 'elegir', tema: ['can-cant', "Can y can't"],
          opciones: [{ en: 'No, thanks. I can carry them myself.', ok: true }, { en: 'Thanks, but I can carry myself.', por: 'Falta «them» (las maletas): «I can carry them myself».' }, { en: 'No. I can to carry them.', por: 'Después de «can» el verbo va sin «to»: «I can carry them».' }],
          acepta: [/\bi can carry them\b/, /^no thanks?\b|^no thank you\b|\byes please\b/],
          bien: 'Después de «can» va el verbo sin «to», y «them» se refiere a las maletas.' }
      ],
      fin: ['Here is your key card. Have a good night!', 'Aquí tiene la tarjeta de su habitación. ¡Que pase buena noche!'] },
    { id: 'restaurante', titulo: 'Cena en un restaurante', nivel: 'A1-A2', gratis: false, rol: 'Riso AI (restaurante)', articulo: 'articulo-ingles-restaurante.html', articuloTitulo: 'Inglés en un restaurante',
      intro: 'Vamos a cenar. Yo atiendo las mesas y tú pides la comida y, al final, la cuenta. Responde tocando una opción o escribiendo en inglés.',
      frases: ['A table for two, please (una mesa para dos)', 'I\'ll have the... (voy a pedir el...)', 'Could we have the check? (¿nos trae la cuenta?)'],
      turnos: [
        { en: 'Good evening. How many people are in your group?', es: 'Buenas noches. ¿Cuántas personas son?', tipo: 'elegir',
          opciones: [{ en: 'Just two of us. A table for two, please.', ok: true }, { en: 'We are two persons.', por: 'Se entiende, pero suena traducido del español. Lo natural es «A table for two, please» o «There are two of us».' }, { en: 'One table of two, please.', por: 'Mesa para dos es «a table for two», con «for».' }],
          acepta: [/\ba table for (two|2)\b/, /\b(two|2) of us\b/, /^(two|2)( people)?( please)?$/],
          bien: '«A table for two» es la forma natural de pedir mesa, y «Just two of us» suena muy amable.' },
        { en: 'Here is the menu. Are you ready to order?', es: 'Aquí tiene el menú. ¿Ya saben qué van a pedir?', tipo: 'escribir', pide: 'Pide el pollo con arroz (empieza con «I\'ll have...»).', tema: ['will-going-to', 'Will y going to'],
          acepta: [/\bi ll have\b|\bi will have\b|\bi d like\b|\bi would like\b|\b(can|could) i (have|get)\b/], errores: [[/\bi will to have\b/, 'Después de «will» no va «to»: «I\'ll have...».'], [/\bi want\b/, '«I want» suena brusco al pedir. Mejor «I\'ll have...» o «I\'d like...».'], [/\bpollo\b|\barroz\b/, 'Pollo es «chicken» y arroz es «rice».']],
          modelo: ['I\'ll have the chicken with rice, please.', 'Voy a pedir el pollo con arroz, por favor.'], pista: 'Pollo es «chicken» y arroz «rice». «I\'ll have...» es «voy a pedir...».',
          bien: '«I\'ll have...» es la forma más común de pedir en un restaurante.' },
        { en: 'Great choice. And what would you like to drink?', es: 'Excelente elección. ¿Y qué le gustaría tomar?', tipo: 'elegir',
          opciones: [{ en: 'Just water for me, thanks.', ok: true }, { en: 'I would like drink water.', por: 'Falta «to»: «I would like to drink...». Más corto y natural: «Just water for me».' }, { en: 'Me water, please.', por: '«Me» no puede ser el sujeto. Di «Water for me, please» o «I\'ll have water».' }],
          acepta: [/\b(water|juice|soda|tea|coffee|lemonade)\b/], errores: [[/\bwould like drink\b/, 'Falta «to»: «I would like to drink...». Más corto: «Just water for me».'], [/^me water\b/, '«Me» no puede ser el sujeto. Di «Water for me, please».']],
          bien: '«Just water for me» es corto y natural. «For me» aquí significa «para mí».' },
        { en: 'How is everything with your meal?', es: '¿Qué tal todo con su comida?', tipo: 'escribir', pide: 'Di que todo está delicioso.', tema: ['to-be-presente', 'Verbo to be (am, is, are)'],
          acepta: [/\b(it s|it is|everything is|everything s|this is) (delicious|great|really good|excellent|amazing|perfect|wonderful)\b/, /^(delicious|really good|great|excellent)\b/], errores: [[/\bvery delicious\b/, '«Delicious» ya significa «muy rico». Se dice «It\'s delicious» o «It\'s really good», sin «very».'], [/\b(it|everything) (delicious|good|great)\b/, 'Falta el verbo «is»: «Everything is delicious».']],
          modelo: ['Everything is delicious, thank you.', 'Todo está delicioso, gracias.'], pista: 'Delicioso es «delicious». No olvides el verbo: «Everything is...».',
          bien: 'Con «is» y «delicious» queda perfecto. Y no hace falta «very».' },
        { en: 'I am glad you like it. Can I bring you some dessert?', es: 'Me alegra que le guste. ¿Le traigo algún postre?', tipo: 'elegir',
          opciones: [{ en: 'No dessert, thanks. Could we have the check, please?', ok: true }, { en: 'Maybe later. Can you bring the count?', por: '«Count» es contar. La cuenta del restaurante es «the check» (en Estados Unidos) o «the bill» (en Reino Unido).' }, { en: 'Not today. We want pay now.', por: 'Después de «want» va «to» («we want to pay»), pero lo amable es pedir «Could we have the check, please?».' }],
          acepta: [/\bthe (check|bill)\b/], errores: [[/\bthe count\b/, 'La cuenta del restaurante es «the check» o «the bill», no «the count».']],
          bien: '«Could we have the check, please?» es la forma amable de pedir la cuenta.' }
      ],
      fin: ['Sure thing. I will bring it right away.', 'Claro. Se la traigo enseguida.'] },
    { id: 'direcciones', titulo: 'Pedir direcciones en la calle', nivel: 'A1-A2', gratis: false, rol: 'Riso AI (en la calle)', articulo: 'articulo-there-is-there-are.html', articuloTitulo: 'There is y there are',
      intro: 'Estás en una ciudad nueva y buscas el metro. Yo paso por la calle y te ayudo. Responde tocando una opción o escribiendo en inglés.',
      frases: ['Is there a... near here? (¿hay un... cerca?)', 'turn left / turn right (gira a la izquierda / a la derecha)', 'How long does it take? (¿cuánto se tarda?)'],
      turnos: [
        { en: 'You look a little lost. Do you need some help?', es: 'Parece que te perdiste un poco. ¿Necesitas ayuda?', tipo: 'elegir', tema: ['there-is-are', 'There is y there are'],
          opciones: [{ en: 'Yes, please. Is there a subway station near here?', ok: true }, { en: 'Yes. There is a subway station near here?', por: 'Para preguntar, «is» va primero: «Is there a subway station near here?».' }, { en: 'Please. Where is there a subway near?', por: 'Mezcla dos preguntas. Lo natural: «Is there a subway station near here?».' }],
          acepta: [/\bis there an? [a-z ]+(near here|nearby|around here)\b/, /\bwhere is the [a-z]+/, /\bhow do i get to\b/],
          bien: 'En preguntas, «is» va antes de «there»: «Is there...?».' },
        { en: 'Yes, there is one. Walk straight for two blocks and then turn left.', es: 'Sí, hay una. Camina derecho dos cuadras y luego gira a la izquierda.', tipo: 'escribir', pide: 'Repite las indicaciones para confirmar: dos cuadras y luego a la izquierda.',
          acepta: [/\b(two|2) blocks\b.*\bleft\b/], errores: [[/\b(two|2) block\b/, 'Con más de una cuadra va en plural: «two blocks».'], [/\bizquierda\b|\bcuadras\b/, 'Cuadras es «blocks» e izquierda es «left».'], [/\b(turn|go|then) right\b|\bto the right\b/, 'Cuidado: «right» es derecha. Izquierda es «left».']],
          modelo: ['So, two blocks and then left?', 'Entonces, ¿dos cuadras y luego a la izquierda?'], pista: 'Cuadras es «blocks» e izquierda es «left».',
          bien: 'Confirmar las indicaciones es una gran idea. «Blocks» son cuadras y «left» es izquierda.' },
        { en: 'That is right. You will see it next to a big bank. Is it your first time in the city?', es: 'Así es. La verás al lado de un banco grande. ¿Es tu primera vez en la ciudad?', tipo: 'elegir', tema: ['pasado-regulares', 'Pasado simple (verbos regulares)'],
          opciones: [{ en: 'Yes, I arrived here two days ago.', ok: true }, { en: 'Yes, I arrived here since two days.', por: '«Hace dos días» se dice «two days ago», con «ago» al final.' }, { en: 'Yes, I arrive here two days ago.', por: 'Es una acción terminada en el pasado: «I arrived», con -ed.' }],
          acepta: [/\b(arrived|got here|came) [a-z ]*ago\b/, /^yes( it is)?$/, /\bfirst time\b/], errores: [[/\bsince (two|three|four|five|[0-9]+) days\b/, '«Hace dos días» se dice «two days ago».'], [/\bi arrive [a-z ]*ago\b/, 'Es pasado: «I arrived», con -ed.']],
          bien: '«Ago» va después del tiempo: «two days ago». Y «arrived» con -ed porque ya pasó.' },
        { en: 'Nice! Do you have any other questions?', es: '¡Qué bien! ¿Tienes alguna otra pregunta?', tipo: 'escribir', pide: 'Pregunta cuánto se tarda caminando (empieza con «How long...»).', tema: ['do-does', 'Do y does'],
          acepta: [/\bhow long (does|will) it take\b/, /\bis it (far|a long walk)\b/], errores: [[/\bhow long it takes\b/, 'En la pregunta va «does»: «How long does it take?».'], [/\bhow much time\b/, 'Se entiende, pero lo natural para preguntar por la duración es «How long does it take?».']],
          modelo: ['How long does it take to walk there?', '¿Cuánto se tarda en llegar caminando?'], pista: '«How long» pregunta cuánto tiempo. Sigue con «does it take...?».',
          bien: '«How long does it take?» es la pregunta clave para saber cuánto vas a tardar.' },
        { en: 'About ten minutes on foot. Anything else?', es: 'Unos diez minutos a pie. ¿Algo más?', tipo: 'elegir', tema: ['gerundios-infinitivos', 'Gerundios e infinitivos'],
          opciones: [{ en: 'No, that is everything. You have been very kind.', ok: true }, { en: 'No, you are very kindly.', por: '«Kindly» es adverbio. Para describir a una persona se dice «You are very kind».' }, { en: 'No, thank you for help me.', por: 'Después de «for» el verbo va con -ing: «Thank you for helping me».' }],
          acepta: [/\b(thank you|thanks)\b/, /\bvery kind\b|\bvery helpful\b/], errores: [[/\bvery kindly\b/, 'Para una persona se dice «very kind», sin -ly.'], [/\bfor help me\b/, 'Después de «for» el verbo va con -ing: «for helping me».']],
          bien: '«Kind» es amable. Es una forma muy cálida de despedirte.' }
      ],
      fin: ['My pleasure. Enjoy the city!', 'Con gusto. ¡Disfruta la ciudad!'] },
    { id: 'farmacia', titulo: 'En la farmacia', nivel: 'A2', gratis: false, rol: 'Riso AI (farmacia)', articulo: 'articulo-have-y-has-en-ingles.html', articuloTitulo: 'Have y has en inglés',
      intro: 'Te duele la cabeza y vas a la farmacia. Yo atiendo y te hago preguntas. Responde tocando una opción o escribiendo en inglés.',
      frases: ['I have a headache (me duele la cabeza)', 'since yesterday (desde ayer)', 'How often should I take it? (¿cada cuánto lo tomo?)'],
      turnos: [
        { en: 'Hello. What seems to be the problem today?', es: 'Hola. ¿Qué problema tiene hoy?', tipo: 'elegir', tema: ['verbo-have', 'Verbo have'],
          opciones: [{ en: 'I have a bad headache.', ok: true }, { en: 'I have pain of head.', por: 'Dolor de cabeza es una sola palabra: «headache».' }, { en: 'My head is hurting me very much.', por: 'Se entiende, pero en inglés no se repite «me». Lo natural: «I have a headache» o «My head hurts».' }],
          acepta: [/\bi (have|ve got) (a |an )?(bad |terrible |little )?(headache|stomachache|toothache|backache|earache|cold|fever|cough|sore throat)\b/, /\bmy [a-z]+ hurts\b/],
          bien: 'Los malestares van con «have»: «I have a headache», «I have a cold».' },
        { en: 'I am sorry to hear that. How long have you had it?', es: 'Lamento oír eso. ¿Desde cuándo lo tiene?', tipo: 'escribir', pide: 'Di que desde ayer en la mañana (usa «since»).', tema: ['since-for', 'Since y for'],
          acepta: [/\bsince (yesterday|last night|this morning|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/, /\bfor (a|one|two|three|[0-9]+) (day|days|hours)\b/], errores: [[/\b(at|in the) morning\b/, 'Con «yesterday» no se usa «at» ni «the»: se dice «yesterday morning» (ayer en la mañana).'], [/\bfrom yesterday\b/, 'Para decir desde cuándo pasa algo se usa «since»: «since yesterday».'], [/\bsince (two|three|[0-9]+) (days|hours)\b/, 'Con una cantidad de tiempo va «for»: «for two days». «Since» va con el momento de inicio: «since yesterday».']],
          modelo: ['Since yesterday morning.', 'Desde ayer en la mañana.'], pista: 'Desde es «since» cuando dices el momento en que empezó: «since yesterday».',
          bien: '«Since» marca el momento en que empezó: «since yesterday».' },
        { en: 'Do you have any allergies to medicine?', es: '¿Tiene alergia a algún medicamento?', tipo: 'elegir', tema: ['to-be-presente', 'Verbo to be (am, is, are)'],
          opciones: [{ en: 'No, I am not allergic to anything.', ok: true }, { en: 'No, I don\'t have allergic.', por: '«Allergic» es adjetivo y va con «to be»: «I\'m not allergic». El sustantivo es «allergies»: «I don\'t have any allergies».' }, { en: 'No, I am not allergic of nothing.', por: 'Se dice «allergic to» y con una sola negación: «I\'m not allergic to anything».' }],
          acepta: [/\bi m not allergic\b|\bi am not allergic\b|\bi don t have any allergies\b|\bno allergies\b|^no i don t$/], errores: [[/\bdon t have allergic\b/, '«Allergic» va con «to be»: «I\'m not allergic».'], [/\ballergic of\b/, 'Se dice «allergic to».']],
          bien: '«Allergic» va con «to be»: «I\'m not allergic to anything».' },
        { en: 'Then I recommend this one. Do you have any questions about it?', es: 'Entonces le recomiendo este. ¿Tiene alguna pregunta sobre él?', tipo: 'escribir', pide: 'Pregunta cada cuánto lo debes tomar (empieza con «How often...»).', tema: ['modales-obligacion', 'Must, have to y should'],
          acepta: [/\bhow often (should|do|can|must) i take\b/, /\bhow many times (a|per) day\b/], errores: [[/\bhow often i (should|take|must)\b/, 'En la pregunta, «should» va antes de «I»: «How often should I take it?».'], [/\bhow much often\b/, 'Para la frecuencia se dice «how often», sin «much».']],
          modelo: ['How often should I take it?', '¿Cada cuánto lo debo tomar?'], pista: '«How often» pregunta por la frecuencia. Después: «should I take it?».',
          bien: '«How often should I...?» pregunta cada cuánto. Muy útil en la farmacia y con el médico.' },
        { en: 'One pill every eight hours, with some food. Is that clear?', es: 'Una pastilla cada ocho horas, con algo de comida. ¿Está claro?', tipo: 'elegir', tema: ['to-be-presente', 'Verbo to be (am, is, are)'],
          opciones: [{ en: 'Yes, that is clear. Thanks for your help.', ok: true }, { en: 'Yes, is clear.', por: 'En inglés siempre va el sujeto: «That is clear» o «It\'s clear».' }, { en: 'Yes, I am clear.', por: '«I am clear» habla de ti. Lo que está claro es la explicación: «That is clear».' }],
          acepta: [/\b(that s|that is|it s|it is) clear\b/, /\bi understand\b|\bgot it\b/], errores: [[/^yes is clear\b|^is clear\b/, 'Falta el sujeto: «That is clear».']],
          bien: 'En inglés el sujeto no se omite: «That is clear», nunca solo «is clear».' }
      ],
      fin: ['You are welcome. I hope you feel better soon!', 'De nada. ¡Que se mejore pronto!'] },
    { id: 'conocer', titulo: 'Conocer a alguien (small talk)', nivel: 'A2-B1', gratis: false, rol: 'Riso AI (en una fiesta)', articulo: 'articulo-preguntas-respuestas-conversar-ingles.html', articuloTitulo: 'Preguntas y respuestas en inglés para conversar',
      intro: 'Estás en una fiesta y alguien se acerca a conversar. Esa persona soy yo. Responde tocando una opción o escribiendo en inglés.',
      frases: ['Nice to meet you (mucho gusto)', 'I work as a... (trabajo como...)', 'I have been working there for... (llevo... trabajando ahí)'],
      turnos: [
        { en: 'Hi, I don\'t think we have met. I\'m Riso, and I know Maria from work.', es: 'Hola, creo que no nos conocemos. Soy Riso y conozco a María del trabajo.', tipo: 'elegir',
          opciones: [{ en: 'Nice to meet you, Riso. I\'m Carla.', ok: true }, { en: 'Nice to know you, Riso.', por: '«Know» es conocer a alguien con el tiempo. Al presentarte se dice «Nice to meet you».' }, { en: 'Pleased to meeting you.', por: 'Después de «to» va el verbo base: «Pleased to meet you».' }],
          acepta: [/\b(nice|pleased|great|glad) to meet you\b|\bnice meeting you\b/], errores: [[/\bnice to know you\b/, 'Al presentarte se dice «Nice to meet you», no «know».'], [/\bto meeting you\b/, 'Después de «to» va el verbo base: «to meet you».']],
          bien: '«Nice to meet you» es «mucho gusto». Decir tu nombre después es lo natural.' },
        { en: 'So, what do you do?', es: 'Y, ¿a qué te dedicas?', tipo: 'escribir', pide: 'Di que trabajas como «nurse» (en enfermería) en un hospital.', tema: ['a-an', 'A y an'],
          acepta: [/\bi m an? [a-z]+/, /\bi am an? [a-z]+/, /\bi work (as|at|in|for)\b/], errores: [[/\bi m nurse\b|\bi am nurse\b/, 'Con las profesiones va «a» o «an»: «I\'m a nurse».'], [/\bi work of\b|\bi work like\b/, 'Para decir tu trabajo se usa «as»: «I work as a nurse».']],
          modelo: ['I work as a nurse at a hospital.', 'Trabajo en enfermería, en un hospital.'], pista: 'Usa «I work as a...» y la profesión: «nurse».',
          bien: '«I work as a...» o «I\'m a...», siempre con «a»: así se habla de la profesión.' },
        { en: 'Oh, that sounds interesting. How long have you been working there?', es: 'Ah, suena interesante. ¿Cuánto tiempo llevas trabajando ahí?', tipo: 'elegir', tema: ['present-perfect-vs-past', 'Presente perfecto vs pasado simple'],
          opciones: [{ en: 'I have been working there for five years.', ok: true }, { en: 'I am working there since five years.', por: 'Para algo que empezó en el pasado y sigue se usa «have been working», y con una cantidad de tiempo va «for».' }, { en: 'I work there for five years.', por: 'Sin «have been» no queda claro que sigue. Para lo que empezó antes y continúa: «I have been working there for five years».' }],
          acepta: [/\bi (have|ve) (been working|worked) (there |at [a-z ]+ )?(for|since)\b/, /^for (a|one|two|three|four|five|six|seven|eight|nine|ten|[0-9]+) (years?|months?)\b/], errores: [[/\bsince (two|three|four|five|six|[0-9]+) years\b/, 'Con una cantidad de tiempo va «for»: «for five years».']],
          bien: '«Have been working... for...» cuenta cuánto tiempo llevas haciendo algo.' },
        { en: 'And what do you like to do in your free time?', es: '¿Y qué te gusta hacer en tu tiempo libre?', tipo: 'escribir', pide: 'Di que te gusta cocinar y ver películas.', tema: ['gerundios-infinitivos', 'Gerundios e infinitivos'],
          acepta: [/\bi (like|love|enjoy) (to )?[a-z]+/], errores: [[/\bi (like|love) (cook|watch|play|dance|read|travel)\b/, 'Después de «like» va el verbo con -ing («cooking») o con «to» («to cook»).'], [/\bi enjoy to\b/, 'Después de «enjoy» va -ing: «I enjoy cooking».']],
          modelo: ['I like cooking and watching movies.', 'Me gusta cocinar y ver películas.'], pista: 'Después de «like» usa -ing: «cooking», «watching movies».',
          bien: 'Después de «like» el verbo va con -ing (o con «to»): «I like cooking».' },
        { en: 'That is great. Would you like to join our cooking club on Saturday?', es: 'Qué bien. ¿Te gustaría unirte a nuestro club de cocina el sábado?', tipo: 'elegir',
          opciones: [{ en: 'I would love to! What time does it start?', ok: true }, { en: 'Yes, I would like it to go.', por: 'Suena raro. Para aceptar una invitación: «I would love to» o «I\'d like that».' }, { en: 'Yes, I love to join you there.', por: 'Para aceptar una invitación se usa «would»: «I would love to».' }],
          acepta: [/\bi d love to\b|\bi would love to\b|\bi d like that\b|\bsounds (great|good|fun)\b|\bwhy not\b/],
          bien: '«I would love to» acepta una invitación con entusiasmo, y preguntar la hora muestra interés.' }
      ],
      fin: ['It starts at noon. See you there!', 'Empieza al mediodía. ¡Nos vemos allá!'] },
    { id: 'llamada', titulo: 'Agendar una reunión por teléfono', nivel: 'B1', gratis: false, rol: 'Riso AI (al teléfono)', articulo: 'articulo-ingles-llamadas-telefonicas-trabajo.html', articuloTitulo: 'Inglés para llamadas de trabajo',
      intro: 'Llamas a una empresa para agendar una reunión de trabajo. Yo contesto el teléfono. Responde tocando una opción o escribiendo en inglés.',
      frases: ['I\'m calling to... (llamo para...)', 'This is... from... (habla... de...)', 'I look forward to... (espero con gusto...)'],
      turnos: [
        { en: 'Good morning, Nova Design. Sam speaking. How may I help you?', es: 'Buenos días, Nova Design. Habla Sam. ¿En qué le puedo ayudar?', tipo: 'elegir', tema: ['gerundios-infinitivos', 'Gerundios e infinitivos'],
          opciones: [{ en: 'Hi, I\'m calling to schedule a meeting with Ana Torres.', ok: true }, { en: 'Hi, I call for make a meeting with Ana.', por: 'El motivo de la llamada se dice con «I\'m calling to...» y el verbo base. Y una reunión se agenda con «schedule».' }, { en: 'Hello, I\'m calling for schedule a meeting.', por: 'Para decir el propósito se usa «to», no «for»: «I\'m calling to schedule...».' }],
          acepta: [/\bi m calling (to|about)\b|\bi am calling (to|about)\b/, /\bi d like to (schedule|book|set up|make an appointment)\b/], errores: [[/\bcalling for (schedule|make|book)\b/, 'Para el propósito va «to»: «I\'m calling to schedule...».']],
          bien: '«I\'m calling to...» explica el motivo de la llamada. «Schedule a meeting» es agendar una reunión.' },
        { en: 'Of course. May I ask who is calling?', es: 'Claro. ¿Me dice quién llama?', tipo: 'escribir', pide: 'Preséntate con tu nombre y tu empresa (usa «This is... from...»).',
          acepta: [/\bthis is [a-z]+/, /\bmy name is [a-z]+/, /\bi m [a-z]+ from\b/], errores: [[/\bhere is [a-z]+/, 'Al teléfono uno se presenta con «This is...» o «My name is...», no con «Here is...».'], [/\bhere speaks\b|\bspeaks [a-z]+$/, 'En inglés no se dice «Here speaks...». Al teléfono: «This is Laura from...».']],
          modelo: ['This is Laura Gomez from Global Foods.', 'Habla Laura Gómez, de Global Foods.'], pista: 'Al teléfono uno se presenta con «This is» más su nombre, y «from» más la empresa.',
          bien: '«This is... from...» es la forma profesional de presentarte al teléfono.' },
        { en: 'Thank you. Ana is free on Thursday at three or on Friday at ten. Which works better for you?', es: 'Gracias. Ana tiene libre el jueves a las tres o el viernes a las diez. ¿Qué le funciona mejor?', tipo: 'elegir', tema: ['in-on-at', 'In, on y at'],
          opciones: [{ en: 'On Thursday at three, please.', ok: true }, { en: 'In Thursday at three, please.', por: 'Los días van con «on»: «on Thursday».' }, { en: 'On Friday in the ten.', por: 'La hora va con «at» y sin «the»: «at ten».' }],
          acepta: [/\b(on )?(thursday|friday)\b/], errores: [[/\bin (thursday|friday)\b/, 'Los días van con «on»: «on Thursday».'], [/\bin the (three|ten)\b/, 'La hora va con «at» y sin «the»: «at three».']],
          bien: 'Los días van con «on» y las horas con «at»: «on Thursday at three».' },
        { en: 'Perfect. Could you spell your last name for me, please?', es: 'Perfecto. ¿Me deletrea su apellido, por favor?', tipo: 'escribir', pide: 'Deletrea «Gomez» letra por letra, separando las letras (G, O, M, E, Z).',
          acepta: [/\bg o m e z\b/], errores: [[/\bgomez\b/, 'Te pidió deletrearlo: di cada letra por separado, «G, O, M, E, Z».']],
          modelo: ['Sure. It is G, O, M, E, Z.', 'Claro. Es G, O, M, E, Z.'], pista: 'Di cada letra en inglés: G (yi), O (ou), M (em), E (i), Z (zi).',
          bien: 'Deletrear bien tu apellido evita errores en citas y correos. Ojo: en inglés la E se dice «i».' },
        { en: 'Great. You are all set for Thursday at three. Anything else I can do?', es: 'Excelente. Queda agendado el jueves a las tres. ¿Algo más en que le pueda ayudar?', tipo: 'elegir', tema: ['gerundios-infinitivos', 'Gerundios e infinitivos'],
          opciones: [{ en: 'Nothing else, thanks. I look forward to the meeting.', ok: true }, { en: 'That\'s it. I look forward to see Ana.', por: 'Después de «look forward to» el verbo va con -ing: «I look forward to seeing Ana».' }, { en: 'No more. I wait the meeting.', por: '«No more» suena cortante y «wait» necesita «for». Lo natural: «I look forward to the meeting».' }],
          acepta: [/\blook forward to (the meeting|meeting|seeing)\b/, /\bnothing else\b/], errores: [[/\blook forward to see\b/, 'Después de «look forward to» el verbo va con -ing: «I look forward to seeing her».'], [/\bi wait the\b/, '«Wait» necesita «for»: «wait for the meeting». Más natural: «I look forward to the meeting».']],
          bien: '«I look forward to...» es muy profesional para cerrar una llamada.' }
      ],
      fin: ['Thank you for calling. Have a nice day!', 'Gracias por llamar. ¡Que tenga un buen día!'] }
  ];
  // Audio de cada línea (rutas estables; los mp3 los genera Leo con tools/audio, ver private/despliegue/GENERAR_AUDIOS_CONVERSACIONES.md).
  // Voz de Riso AI EN PAUSA (decisión de Leo, 3 dic 2026: todavía no se le da una voz propia). Su papel en inglés (mesero,
  // recepcionista...) suena con voces genéricas del sitio, una por conversación (ejercicios-m1 = am_fenrir, ejercicios-f1 = af_bella).
  // Respuesta modelo: voces del sitio, alternadas (academia-f = af_heart, academia-m = am_michael).
  var AUDIO_DIR = 'audio/riso/conv/';
  function modeloDe(t) { return t.tipo === 'elegir' ? t.opciones.filter(function (o) { return o.ok; })[0].en : t.modelo[0]; }
  GUIONES.forEach(function (g, k) {
    g.audioFin = AUDIO_DIR + g.id + '-fin-riso.mp3';
    g.vozRol = k % 2 ? 'ejercicios-f1' : 'ejercicios-m1';
    g.turnos.forEach(function (t, i) {
      t.audio = AUDIO_DIR + g.id + '-' + (i + 1) + '-riso.mp3';
      t.audioModelo = AUDIO_DIR + g.id + '-' + (i + 1) + '-modelo.mp3';
      t.vozModelo = (k + i) % 2 ? 'academia-m' : 'academia-f';
      t.vozRol = k % 2 ? 'ejercicios-f1' : 'ejercicios-m1';
    });
  });
  // El lote para tools/audio/audios.py (lo escribe tools/generar_lote_conversaciones_riso.js): una línea por audio, con su voz.
  function loteAudios() {
    var items = [];
    GUIONES.forEach(function (g) {
      g.turnos.forEach(function (t) {
        items.push({ texto: t.en, voz: t.vozRol, destino: t.audio });
        items.push({ texto: modeloDe(t), voz: t.vozModelo, destino: t.audioModelo });
      });
      items.push({ texto: g.fin[0], voz: g.vozRol, destino: g.audioFin });
    });
    return { lote: 'conversaciones-riso', items: items };
  }
  // «Escuchar»: SOLO al tocar el botón. Primero el mp3; si no existe o falla, la voz del navegador (nunca un error visible).
  var AUDIO_MAL = {}, SONANDO = null;
  function vozNavegador(texto) {
    try {
      var ss = root.speechSynthesis, U = root.SpeechSynthesisUtterance; if (!ss || !U || !texto) return false;
      var u = new U(String(texto).slice(0, 200)); u.lang = 'en-US'; u.rate = 0.9;
      var vs = (ss.getVoices && ss.getVoices()) || [], v = vs.filter(function (x) { return /^en(-|_)US/i.test(x.lang); })[0] || vs.filter(function (x) { return /^en/i.test(x.lang); })[0];
      if (v) u.voice = v;
      ss.cancel(); ss.speak(u); return true;
    } catch (e) { return false; }
  }
  // a: { src, texto }. base: carpeta raíz del sitio (las páginas pueden estar en subcarpetas). Devuelve 'archivo' | 'navegador'.
  function escuchar(a, base) {
    if (!a) return 'navegador';
    try { if (SONANDO) SONANDO.pause(); } catch (e) {}
    try { if (root.speechSynthesis) root.speechSynthesis.cancel(); } catch (e) {}
    var A = root.Audio; SONANDO = null;
    if (!a.src || typeof A !== 'function' || AUDIO_MAL[a.src]) { SONANDO = null; vozNavegador(a.texto); return 'navegador'; }
    var el = null, usado = false;
    function respaldo() { if (usado || SONANDO !== el) return; usado = true; AUDIO_MAL[a.src] = 1; SONANDO = null; vozNavegador(a.texto); }
    try {
      el = new A((base || '') + a.src); SONANDO = el;
      if (el.addEventListener) el.addEventListener('error', respaldo);
      var p = el.play();
      if (p && typeof p.then === 'function') p.then(null, function (err) { if (err && err.name === 'AbortError') return; respaldo(); });
    } catch (e) { respaldo(); }
    return 'archivo';
  }
  function guionesPara(plan0, perfil) { var plan = planDe(plan0, perfil); return GUIONES.filter(function (g) { return plan === 'miembro' || g.gratis; }); }
  // Para el menú: de menor a mayor nivel (el orden del arreglo se conserva para no mover nada de lo publicado).
  var NIVELES = ['A1', 'A1-A2', 'A2', 'A2-B1', 'B1'];
  function ordenados() { return GUIONES.map(function (g, k) { return [g, k]; }).sort(function (a, b) { return (NIVELES.indexOf(a[0].nivel) - NIVELES.indexOf(b[0].nivel)) || a[1] - b[1]; }).map(function (x) { return x[0]; }); }
  function guion(id) { return GUIONES.filter(function (g) { return g.id === id; })[0] || null; }
  // Orden aleatorio (Fisher-Yates), igual que shuffleOptions de app.js: la correcta nunca queda siempre en el mismo lugar.
  function mezclar(arr, rnd) { var a = arr.slice(), r = rnd || Math.random; for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // Texto del alumno en inglés, comparable: minúsculas, sin signos, contracciones como «i m», «that s».
  function normEn(s) { return String(s || '').toLowerCase().replace(/[’`´]/g, '\'').replace(/'/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  // Evalúa una respuesta (opción elegida o texto escrito) de un turno. Devuelve { ok, texto } con la corrección en español.
  function evaluar(t, resp) {
    var correcta = (t.tipo === 'elegir' ? t.opciones.filter(function (o) { return o.ok; })[0].en : t.modelo[0]).replace(/\.$/, '');   // sin punto final: va entre comillas antes del punto de la frase
    if (resp && typeof resp === 'object') return resp.ok ? { ok: true, texto: '¡Bien! ' + t.bien } : { ok: false, texto: 'Casi. ' + resp.por + ' Lo natural aquí es: «' + correcta + '».' };
    var n = normEn(resp);
    if (!n) return { ok: false, texto: 'No escribiste nada. Lo natural aquí es: «' + correcta + '».' };
    if (t.tipo === 'elegir') {
      var op = t.opciones.filter(function (o) { return normEn(o.en) === n; })[0];
      if (op) return evaluar(t, op);
    }
    var err = (t.errores || []).filter(function (e) { return e[0].test(n); })[0];
    if (err) return { ok: false, texto: 'Casi. ' + err[1] + ' Una forma natural: «' + correcta + '».' };
    if ((t.acepta || []).some(function (re) { return re.test(n); })) return { ok: true, texto: '¡Bien! ' + t.bien + (normEn(correcta) !== n ? ' Otra forma natural: «' + correcta + '».' : '') };
    return { ok: false, noReconocida: true, texto: 'Se entiende tu idea, pero no es lo que se espera aquí. Lo natural es: «' + correcta + '».' + (t.tipo === 'escribir' && t.pista ? ' Pista para la próxima: ' + t.pista : ' ' + t.bien) };
  }
  /* Respaldo con IA (7 dic 2026, aprobado por Leo): SOLO cuando la respuesta ESCRITA no coincide con ningún patrón (ni de
     acierto ni de error conocido), y solo para miembros. El servidor (leo-ai, modo conv_check) vuelve a comprobar los
     patrones, verifica que el guion y el turno existan, aplica sus topes y solo entonces consulta a la IA. Si no hay cupo o
     algo falla, la respuesta NO se marca como incorrecta: se dice con honestidad que no se pudo revisar. */
  function correctaDe(t) { return (t.tipo === 'elegir' ? t.opciones.filter(function (o) { return o.ok; })[0].en : t.modelo[0]).replace(/\.$/, ''); }
  function evaluarIA(t, resp, v) {
    var correcta = correctaDe(t), corr = v && typeof v.correccion === 'string' ? v.correccion.trim().replace(/\.$/, '') : '';
    var exp = v && typeof v.explicacion === 'string' ? v.explicacion.trim() : '';
    if (!v || !exp || ['correcta', 'casi', 'incorrecta', 'fuera_de_contexto'].indexOf(v.estado) < 0) {
      return { ok: null, sinEvaluar: true, texto: 'Ahora no pude revisar tu frase con certeza, así que no la cuento como error. Una forma natural aquí es: «' + correcta + '».' };
    }
    if (v.estado === 'correcta') return { ok: true, ia: true, texto: '¡Bien! ' + exp + (corr && normEn(corr) !== normEn(resp) ? ' Otra forma natural: «' + corr + '».' : '') };
    if (v.estado === 'casi') return { ok: false, ia: true, texto: 'Casi. ' + exp + (corr ? ' Así queda bien: «' + corr + '».' : ' Lo natural aquí es: «' + correcta + '».') };
    if (v.estado === 'fuera_de_contexto') return { ok: false, ia: true, texto: 'Tu frase no responde a esta situación. ' + exp + ' Lo natural aquí es: «' + correcta + '».' };
    return { ok: false, ia: true, texto: exp + ' Lo natural aquí es: «' + correcta + '».' };
  }
  // backend.js declara «const LeoBackend» (no queda en window): se busca igual que riso-saber.js.
  function backendRiso() { try { return typeof LeoBackend !== 'undefined' ? LeoBackend : root.LeoBackend; } catch (e) { return root.LeoBackend; } }   // eslint-disable-line no-undef
  // ¿Se puede pedir el respaldo? Miembro (según la cuenta) y con el cliente de la academia disponible (o uno de pruebas).
  function puedeIA(ctx) {
    if (!ctx || planDe(ctx.plan, ctx.perfil) !== 'miembro') return false;
    var B = backendRiso();
    return typeof ctx.validarIA === 'function' || !!(B && typeof B.askLeoAI === 'function');
  }
  function pedirIA(ctx, g, idx, resp) {
    var body = { mode: 'conv_check', guion: g.id, turno: idx, respuesta: String(resp).slice(0, 200) };
    var p;
    try { p = typeof ctx.validarIA === 'function' ? ctx.validarIA(body) : backendRiso().askLeoAI(body); } catch (e) { p = null; }
    return Promise.resolve(p).then(function (r) { return r && r.ok && r.answer ? r.answer : null; }, function () { return null; });
  }
  // Resumen final con UNA práctica: el tema del primer turno fallado (según la cuenta) o, si todo salió bien, la recomendación de hoy.
  function resumen(g, resultados, perfil, plan0, o) {
    o = o || {};
    var plan = planDe(plan0, perfil), bien = resultados.filter(function (r) { return r && r.ok === true; }).length, total = g.turnos.length - resultados.filter(function (r) { return r && r.ok === null; }).length;
    var texto = (bien === total ? '¡Excelente! Respondiste bien las ' + total + ' a la primera.' : bien >= total - 2 ? '¡Muy bien! Respondiste bien ' + bien + ' de ' + total + ' a la primera.' : 'Bien por intentarlo: respondiste bien ' + bien + ' de ' + total + ' a la primera. Así se aprende.') +
      ' Frases para recordar: ' + g.frases.map(function (f) { return '«' + f + '»'; }).join(', ') + '.';
    var fallo = null; g.turnos.forEach(function (t, i) { if (!fallo && t.tema && resultados[i] && resultados[i].ok === false) fallo = t; });
    var boton;
    if (fallo) {
      var id = fallo.tema[0], lab = fallo.tema[1], d = difDe(perfil, id);
      if (plan === 'miembro') boton = { label: 'Practicar ' + lab, href: temaHref(id, plan) };
      else if (plan === 'gratis' && d && d.free_practice === true && !o.limite) boton = { label: 'Practicar ' + lab + ' gratis', href: temaHref(id, plan) };
      else if (!o.limite) boton = { label: plan === 'visitante' ? 'Practicar gratis' : 'Empezar mi práctica gratis', href: ENL.gratis };
      else boton = { label: 'Repasar: ' + g.articuloTitulo, href: g.articulo };
      if (/tema=/.test(boton.href)) texto += ' Para afianzar lo que más te costó («' + lab + '»), te dejo una práctica de ese tema.';
      else if (boton.href === ENL.gratis) texto += ' Lo que más te costó fue «' + lab + '». Te dejo tu práctica gratis de hoy para seguir avanzando.';
      else texto += ' Lo que más te costó fue «' + lab + '». Hoy ya usaste tus ejercicios gratis: te dejo la guía de esta situación para repasar.';
    } else {
      var rec = o.rec || recomendacion(perfil, plan, o);
      boton = rec.boton; texto += ' Tu siguiente paso: ' + rec.corto + '.';
    }
    return { texto: texto, boton: boton, bien: bien, total: total };
  }
  function audioModelo(t) { return { src: t.audioModelo, texto: modeloDe(t), label: 'Escuchar la respuesta', quien: 'modelo' }; }
  var SALIR = /^(salir|terminar|terminar conversacion|salir de la conversacion|ya no|parar|stop|exit|quit)$/;
  // Corre un guion en cualquier panel. ui: { decir({texto, ej}), alumno(texto), opciones([{label, fn | href | to}]), escribir(fn|null), fin() }
  // ctx: { plan, perfil, limite, rec } (rec: la recomendación de hoy, para el final). Devuelve el control (para pruebas).
  function correr(ui, g, ctx) {
    ctx = ctx || {};
    var i = 0, res = [], vivo = true, esperando = false;
    function salir() { if (!vivo) return; vivo = false; ui.escribir(null); ui.decir({ texto: 'Listo, dejamos la conversación aquí. Cuando quieras retomarla, escribe «practicar conversación».' }); ui.fin(); }
    function opSalir() { return { label: 'Salir de la conversación', fn: salir }; }
    function responder(r, escrito) {
      if (!vivo || esperando) return;
      var t = g.turnos[i];
      if (escrito && SALIR.test(norm(r))) { ui.alumno(r); salir(); return; }
      ui.alumno(escrito ? r : r.en);
      var ev = evaluar(t, r);
      if (escrito && ev.noReconocida && puedeIA(ctx)) {
        var idx = i;
        esperando = true; ui.escribir(null);
        ui.decir({ texto: 'Tu frase no coincide con las respuestas que tengo previstas. Déjame revisarla con más calma…' });
        pedirIA(ctx, g, idx, r).then(function (v) {
          esperando = false;
          if (!vivo || i !== idx) return;
          var e2 = v && v.programado ? evaluar(t, r) : evaluarIA(t, r, v);
          if (e2.noReconocida) e2 = evaluarIA(t, r, null);
          seguir(t, e2);
        });
        return;
      }
      seguir(t, ev);
    }
    function seguir(t, ev) {
      if (res[i] === undefined) res[i] = { ok: ev.ok, ia: !!ev.ia, sinEvaluar: !!ev.sinEvaluar };
      ui.decir({ texto: ev.texto, audio: audioModelo(t) });
      i++;
      if (i < g.turnos.length) turno(); else terminar();
    }
    function turno() {
      var t = g.turnos[i];
      ui.decir({ texto: g.rol + ' · ' + (i + 1) + ' de ' + g.turnos.length + ':', ej: [[t.en, t.es]], audio: { src: t.audio, texto: t.en, label: 'Escuchar', quien: 'riso' } });
      ui.escribir(function (txt) { responder(txt, true); });
      if (t.tipo === 'elegir') {
        ui.opciones(mezclar(t.opciones, ctx.rnd).map(function (o) { return { label: o.en, fn: function () { responder(o, false); } }; }).concat([opSalir()]));
      } else {
        ui.decir({ texto: 'Tu turno: ' + t.pide + ' Escríbelo en inglés.' });
        ui.opciones([{ label: 'Ver una pista', fn: function () { ui.decir({ texto: 'Pista: ' + t.pista }); } },
          { label: 'No sé, muéstrame la respuesta', fn: function () { if (esperando) return; if (res[i] === undefined) res[i] = { ok: false }; ui.alumno('No sé'); ui.decir({ texto: 'Sin problema. Una forma natural es: «' + t.modelo[0].replace(/\.$/, '') + '» (' + t.modelo[1].replace(/\.$/, '') + ').', audio: audioModelo(t) }); i++; if (i < g.turnos.length) turno(); else terminar(); } }, opSalir()]);
      }
    }
    function terminar() {
      vivo = false; ui.escribir(null);
      ui.decir({ texto: g.rol + ':', ej: [g.fin], audio: { src: g.audioFin, texto: g.fin[0], label: 'Escuchar', quien: 'riso' } });
      var rs = resumen(g, res, ctx.perfil, ctx.plan, ctx);
      ui.decir({ texto: rs.texto });
      var ops = rs.boton ? [rs.boton] : [], otros = guionesPara(ctx.plan, ctx.perfil).filter(function (x) { return x.id !== g.id; });
      if (otros.length) ops.push({ label: 'Otra conversación', fn: function () { ui.alumno('Otra conversación'); elegirGuion(ui, ctx, g.id); } });
      else if (planDe(ctx.plan, ctx.perfil) !== 'miembro') ops.push({ label: '¿Qué incluye la membresía?', to: 'members' });
      ui.opciones(ops);
      ui.fin(rs);
    }
    ui.decir({ texto: '🎭 ' + g.titulo + ' (' + g.nivel + '). ' + g.intro });
    turno();
    return { responder: function (x) { responder(x, typeof x === 'string'); }, resultados: res, activo: function () { return vivo; } };
  }
  // Elegir conversación (o empezar la pedida, si la cuenta la tiene).
  function elegirGuion(ui, ctx, excluir, pedido) {
    var plan = planDe(ctx.plan, ctx.perfil), lista = guionesPara(plan, ctx.perfil);
    function empezar(g) { ui.alumno(g.titulo); return ui.iniciar ? ui.iniciar(g) : correr(ui, g, ctx); }
    if (pedido) {
      var gp = guion(pedido);
      if (gp && lista.indexOf(gp) >= 0) return ui.iniciar ? ui.iniciar(gp) : correr(ui, gp, ctx);
      if (gp) {
        ui.decir({ texto: 'La conversación «' + gp.titulo + '» es parte de la membresía. Puedes probar gratis la de la cafetería: ¿empezamos?' });
        ui.opciones([{ label: 'Empezar: ' + GUIONES[0].titulo, fn: function () { empezar(GUIONES[0]); } }, { label: '¿Qué incluye la membresía?', to: 'members' }]);
        return null;
      }
    }
    var txt = plan === 'miembro'
      ? 'Practiquemos una conversación. Yo hago un papel y tú respondes; te corrijo con una explicación en español. Elige una situación:'
      : 'Practiquemos una conversación. Yo hago un papel y tú respondes; te corrijo con una explicación en español. Tienes gratis la de la cafetería; las otras ' + (GUIONES.length - lista.length) + ' son parte de la membresía.';
    if (ui.lista) {   // el panel muestra un menú dentro del chat (cabe a 320 px); las de miembros se ven con candado
      var items = ordenados().filter(function (g) { return g.id !== excluir; }).map(function (g) {
        var libre = lista.indexOf(g) >= 0;
        return { id: g.id, label: g.titulo, nivel: g.nivel, bloqueado: !libre, etiqueta: g.nivel + (g.gratis && plan !== 'miembro' ? ' · Gratis' : libre ? '' : ' · Membresía'),
          fn: function () { if (libre) empezar(g); else { ui.alumno(g.titulo); elegirGuion(ui, ctx, null, g.id); } } };
      });
      ui.lista({ texto: txt, items: items });
      ui.opciones(plan !== 'miembro' ? [{ label: '¿Qué incluye la membresía?', to: 'members' }] : []);
      return null;
    }
    ui.decir({ texto: txt });
    var ops = lista.filter(function (g) { return g.id !== excluir; }).map(function (g) { return { label: g.titulo + ' (' + g.nivel + ')', fn: function () { empezar(g); } }; });
    if (!ops.length) ops = lista.map(function (g) { return { label: g.titulo + ' (' + g.nivel + ')', fn: function () { empezar(g); } }; });
    if (plan !== 'miembro') ops.push({ label: '¿Qué incluye la membresía?', to: 'members' });
    ui.opciones(ops);
    return null;
  }

  // Dependencias opcionales en el navegador: siguiente-paso.js (decide el paso) y academia-cursos.js (lecciones por curso).
  var DEPS = null;
  function dependencias(base, v) {
    if (DEPS) return DEPS;
    function cargar(src) { return new Promise(function (ok) { var s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = ok; document.head.appendChild(s); }); }
    DEPS = Promise.all([root.SiguientePaso ? true : cargar((base || '') + 'siguiente-paso.js?v=' + v), root.ACADEMIA_CURSOS ? true : cargar((base || '') + 'academia-cursos.js?v=' + v),
      root.PrimeraSemana ? true : cargar((base || '') + 'primera-semana.js?v=' + v)]).then(function () { return !!root.SiguientePaso; });
    return DEPS;
  }
  // ¿Terminó una sesión de práctica hace poco? (lectura local de app.js, si está en la página; nunca escribe nada)
  function sesionReciente(min) {
    try {
      if (typeof root.loadProgress !== 'function') return false;
      var p = root.loadProgress(), lim = Date.now() - (min || 20) * 60e3;
      return (p.sessions || []).some(function (s) { return s && s.skill !== 'check' && (+s.startedAt || 0) + (+s.durationMs || 0) >= lim; });
    } catch (e) { return false; }
  }

  var api = { intencion: intencion, norm: norm, recomendacion: recomendacion, fallas: fallas, avance: avance, acompanar: acompanar, esPaginaPractica: esPaginaPractica, sesionReciente: sesionReciente,
    GUIONES: GUIONES, guionesPara: guionesPara, ordenados: ordenados, loteAudios: loteAudios, escuchar: escuchar, modeloDe: modeloDe, guion: guion, mezclar: mezclar, evaluar: evaluar, evaluarIA: evaluarIA, puedeIA: puedeIA, resumen: resumen, correr: correr, elegirGuion: elegirGuion, dependencias: dependencias,
    _int: { cursosDesde: cursosDesde, temaHref: temaHref, planDe: planDe, normEn: normEn, ENL: ENL, AUDIO_MAL: AUDIO_MAL, vozNavegador: vozNavegador } };
  root.RisoGuia = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
