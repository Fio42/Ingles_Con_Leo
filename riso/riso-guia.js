/* =========================================================
   Riso AI · guía del alumno (3 dic 2026). SIN inteligencia artificial: 0 tokens, 0 costo.
   1. «¿Qué practico hoy?», «¿qué me recomiendas?», «¿cómo voy?» (y con faltas de ortografía): responde SOLO con el perfil
      real del servidor (my_learning_profile). Nunca inventa: sin datos lo dice y propone la primera práctica o la de hoy.
      La decisión es la MISMA del Inicio: se le pide a SiguientePaso (siguiente-paso.js), aquí no se duplica esa lógica.
      Un solo botón, según la cuenta: una cuenta gratis NUNCA recibe enlaces de miembros.
   2. Acompañamiento: al abrir a Riso en una práctica o lección, o justo después de terminar una sesión, UNA sugerencia
      (una vez por sesión del navegador; la decide quien llama). Nada de ventanas automáticas.
   3. Conversaciones guiadas (texto): cafetería, entrevista y aeropuerto, A1-A2. Riso hace un papel y el alumno responde
      eligiendo (opciones en orden aleatorio) o escribiendo. Corrección amable en español y, al final, resumen y UNA práctica.
      Miembros: las 3. Cuenta gratis y visitantes: la de la cafetería como muestra.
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
    /\b(practicar|simular|ensayar) (una |la |mi )?(entrevista|cafeteria|aeropuerto|migracion)\b/, /\bconversacion (en|de) (la )?(cafeteria|entrevista|aeropuerto|migracion)\b/
  ];
  function prueba(lista, n) { for (var i = 0; i < lista.length; i++) if (lista[i].test(n)) return true; return false; }
  function guionPedido(n) {
    if (/\b(cafeteria|coffee|cafe)\b/.test(n)) return 'cafeteria';
    if (/\b(entrevista|interview)\b/.test(n)) return 'entrevista';
    if (/\b(aeropuerto|migracion|inmigracion|aduana|airport)\b/.test(n)) return 'aeropuerto';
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
      step = SP.decide({ member: plan === 'miembro', courses: cursos, freeCourses: FREE_COURSES, badges: null, profile: perfil, hasPractice: !!perfil.last_practice_at,
        today: o.hoy || hoyStr(), freeLeft: plan === 'miembro' ? 99 : (o.limite ? 0 : 1) });
    } catch (e) { step = null; }
    if (!step) return recomendacion(null, plan, o);
    var c = step.course, r = { kind: step.kind, tema: step.tema || null, personal: false };
    if (step.kind === 'first' && !c) {
      r.texto = 'Todavía no tengo ejercicios tuyos para saber qué te cuesta, y no te voy a inventar nada. Te recomiendo empezar con tu primera práctica: son unos 5 minutos y con eso ya puedo orientarte mejor.';
      r.corto = 'tu primera práctica'; r.boton = { label: 'Empezar mi primera práctica', href: plan === 'miembro' ? ENL.planCorto : ENL.gratis };
    } else if (c && /^(first|lesson|finish|next|eval)$/.test(step.kind)) {
      var nom = '«' + corto(c.title) + '»', left = c.total - c.done;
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
    return r;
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
    if (fu.length) logros.push('ya dominas ' + fu.slice(0, 2).map(function (s) { return '«' + s.label + '»'; }).join(' y ') + (fu.length > 2 ? ' y ' + plural(fu.length - 2, 'tema más', 'temas más') : ''));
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
    { id: 'cafeteria', titulo: 'En la cafetería', nivel: 'A1', gratis: true, rol: 'Riso AI (cafetería)', articulo: 'articulo-ingles-restaurante.html', articuloTitulo: 'Inglés en el restaurante',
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
      fin: ['Welcome to the United States. Enjoy your stay!', 'Le damos la bienvenida a Estados Unidos. ¡Disfrute su estadía!'] }
  ];
  function guionesPara(plan0, perfil) { var plan = planDe(plan0, perfil); return GUIONES.filter(function (g) { return plan === 'miembro' || g.gratis; }); }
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
    return { ok: false, texto: 'Se entiende tu idea, pero no es lo que se espera aquí. Lo natural es: «' + correcta + '».' + (t.tipo === 'escribir' && t.pista ? ' Pista para la próxima: ' + t.pista : ' ' + t.bien) };
  }
  // Resumen final con UNA práctica: el tema del primer turno fallado (según la cuenta) o, si todo salió bien, la recomendación de hoy.
  function resumen(g, resultados, perfil, plan0, o) {
    o = o || {};
    var plan = planDe(plan0, perfil), bien = resultados.filter(function (r) { return r && r.ok; }).length, total = g.turnos.length;
    var texto = (bien === total ? '¡Excelente! Respondiste bien las ' + total + ' a la primera.' : bien >= total - 2 ? '¡Muy bien! Respondiste bien ' + bien + ' de ' + total + ' a la primera.' : 'Bien por intentarlo: respondiste bien ' + bien + ' de ' + total + ' a la primera. Así se aprende.') +
      ' Frases para recordar: ' + g.frases.map(function (f) { return '«' + f + '»'; }).join(', ') + '.';
    var fallo = null; g.turnos.forEach(function (t, i) { if (!fallo && t.tema && resultados[i] && !resultados[i].ok) fallo = t; });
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
  var SALIR = /^(salir|terminar|terminar conversacion|salir de la conversacion|ya no|parar|stop|exit|quit)$/;
  // Corre un guion en cualquier panel. ui: { decir({texto, ej}), alumno(texto), opciones([{label, fn | href | to}]), escribir(fn|null), fin() }
  // ctx: { plan, perfil, limite, rec } (rec: la recomendación de hoy, para el final). Devuelve el control (para pruebas).
  function correr(ui, g, ctx) {
    ctx = ctx || {};
    var i = 0, res = [], vivo = true;
    function salir() { if (!vivo) return; vivo = false; ui.escribir(null); ui.decir({ texto: 'Listo, dejamos la conversación aquí. Cuando quieras retomarla, escribe «practicar conversación».' }); ui.fin(); }
    function opSalir() { return { label: 'Salir de la conversación', fn: salir }; }
    function responder(r, escrito) {
      if (!vivo) return;
      var t = g.turnos[i];
      if (escrito && SALIR.test(norm(r))) { ui.alumno(r); salir(); return; }
      ui.alumno(escrito ? r : r.en);
      var ev = evaluar(t, r);
      if (res[i] === undefined) res[i] = { ok: ev.ok };
      ui.decir({ texto: ev.texto });
      i++;
      if (i < g.turnos.length) turno(); else terminar();
    }
    function turno() {
      var t = g.turnos[i];
      ui.decir({ texto: g.rol + ' · ' + (i + 1) + ' de ' + g.turnos.length + ':', ej: [[t.en, t.es]] });
      ui.escribir(function (txt) { responder(txt, true); });
      if (t.tipo === 'elegir') {
        ui.opciones(mezclar(t.opciones, ctx.rnd).map(function (o) { return { label: o.en, fn: function () { responder(o, false); } }; }).concat([opSalir()]));
      } else {
        ui.decir({ texto: 'Tu turno: ' + t.pide + ' Escríbelo en inglés.' });
        ui.opciones([{ label: 'Ver una pista', fn: function () { ui.decir({ texto: 'Pista: ' + t.pista }); } },
          { label: 'No sé, muéstrame la respuesta', fn: function () { if (res[i] === undefined) res[i] = { ok: false }; ui.alumno('No sé'); ui.decir({ texto: 'Sin problema. Una forma natural es: «' + t.modelo[0].replace(/\.$/, '') + '» (' + t.modelo[1].replace(/\.$/, '') + ').' }); i++; if (i < g.turnos.length) turno(); else terminar(); } }, opSalir()]);
      }
    }
    function terminar() {
      vivo = false; ui.escribir(null);
      ui.decir({ texto: g.rol + ':', ej: [g.fin] });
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
      : 'Practiquemos una conversación. Yo hago un papel y tú respondes; te corrijo con una explicación en español. Tienes gratis la de la cafetería; la entrevista y el aeropuerto son parte de la membresía.';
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
    DEPS = Promise.all([root.SiguientePaso ? true : cargar((base || '') + 'siguiente-paso.js?v=' + v), root.ACADEMIA_CURSOS ? true : cargar((base || '') + 'academia-cursos.js?v=' + v)]).then(function () { return !!root.SiguientePaso; });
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
    GUIONES: GUIONES, guionesPara: guionesPara, guion: guion, mezclar: mezclar, evaluar: evaluar, resumen: resumen, correr: correr, elegirGuion: elegirGuion, dependencias: dependencias,
    _int: { cursosDesde: cursosDesde, temaHref: temaHref, planDe: planDe, normEn: normEn, ENL: ENL } };
  root.RisoGuia = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
