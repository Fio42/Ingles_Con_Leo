/* =========================================================
   Inglés con Leo · «Continuar mi aprendizaje» (3 dic 2026)
   Decide la acción principal del Inicio (miembros.html) para cada alumno. Solo DECIDE: no lee la base, no guarda nada.
   Quien llama (v2/v2-home.js) le pasa datos reales: sesiones, avance de la Academia (academia_progress), insignias,
   ejercicios gratis que le quedan hoy y, si se pudo leer, el perfil del servidor (my_learning_profile).
   Orden (el primero que se cumple gana):
     1. first      alumno nuevo (sin práctica ni cursos)            -> su primera práctica corta, en su nivel
     1b. retomar   miembro con 7+ días sin actividad                 -> 5 minutos de su repaso más útil (5 dic 2026)
     2. lesson     una lección a medias                              -> continuar esa lección
     3. finish     curso casi terminado (le faltan 1 o 2 lecciones)  -> terminarlo y ganar la insignia
        eval       lecciones completas, falta la evaluación          -> evaluación (solo si se pudieron leer las insignias)
     4. reinforce  dificultad del perfil del servidor (2+ fallos, 40 % o más, sin 2 aciertos seguidos al final)
                   y además 3 o más respuestas de ese tema (nunca por 1 o 2 ejercicios) -> sesión que lo mezcla con su nivel
     5. retomar    3 días o más sin actividad                         -> sesión corta para retomar
     6. next       va bien                                           -> siguiente lección o siguiente curso
        practice   sin curso que seguir                              -> práctica del día
        done       cuenta gratis sin ejercicios hoy y sin curso gratis pendiente
   Permisos: una cuenta gratis solo recibe cursos gratis (TO BE y Pasado simple) y solo prácticas si le quedan
   ejercicios hoy; si no, se elige el siguiente caso válido (los cursos gratis no gastan ejercicios).
   ========================================================= */
(function(root){
  var FREE_COURSES = ['to-be', 'pasado-simple'];
  var MIN_ANSWERS = 3, MIN_FAILS = 2, AWAY_DAYS = 3, INACTIVE_DAYS = 7;

  function lessonHref(id, n){ return 'academia.html#/curso/' + id + '/leccion/' + n; }
  function daysBetween(from, to){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(String(from || '')) || !/^\d{4}-\d{2}-\d{2}$/.test(String(to || ''))) return null;
    return Math.max(0, Math.round((new Date(to + 'T12:00:00') - new Date(from + 'T12:00:00')) / 86400000));
  }
  /* Más reciente primero; empate: más lecciones hechas; luego el orden de la ruta (igual que InicioAlumno.pick). */
  function mostRecent(list){
    var best = null;
    list.forEach(function(x){ if(!best || String(x.lastDay || '') > String(best.lastDay || '') || (String(x.lastDay || '') === String(best.lastDay || '') && x.done > best.done)) best = x; });
    return best;
  }
  function when(d){ return d === null || d === undefined ? '' : d === 0 ? ' hoy' : d === 1 ? ' ayer' : ' hace ' + d + ' días'; }

  function decideBase(x){
    x = x || {};
    var member = !!x.member;
    var courses = (x.courses || []).filter(function(c){ return c && c.id; });
    var freeIds = Array.isArray(x.freeCourses) ? x.freeCourses : FREE_COURSES;
    var allowed = member ? courses : courses.filter(function(c){ return freeIds.indexOf(c.id) >= 0; });
    var badges = Array.isArray(x.badges) ? x.badges : null;
    var freeLeft = member ? Infinity : Math.max(0, +x.freeLeft || 0);
    var canPractice = member || freeLeft > 0;
    var level = x.levelLabel ? String(x.levelLabel) : '';
    var prof = x.profile && typeof x.profile === 'object' ? x.profile : null;
    var anyCourse = courses.some(function(c){ return c.started || c.finished || c.done > 0; });
    var hasPractice = !!x.hasPractice || !!(prof && prof.last_practice_at);
    var shortPlan = 'plan-estudio.html?empezar=1&duracion=rapida';
    var freePractice = 'practica.html?empezar=1';

    /* 1. Alumno nuevo: su primera práctica, corta y de su nivel (o Fácil si no lo eligió; se cambia en la práctica). */
    if(!hasPractice && !anyCourse){
      if(canPractice) return { kind: 'first', href: member ? shortPlan : freePractice, eyebrow: 'Tu primera práctica', title: 'Tu primera práctica',
        cta: 'Empezar mi primera práctica', why: 'Por qué: es tu punto de partida' + (level ? ' en ' + level : '') + '. Son unos 5 minutos y puedes cambiar el nivel cuando quieras.' };
      var c0 = allowed[0];
      if(c0) return { kind: 'first', course: c0, n: 1, href: lessonHref(c0.id, 1), eyebrow: 'Tu primera clase', title: c0.title, cta: 'Empezar mi clase',
        why: 'Por qué: es el primer curso de la ruta y no gasta tus ejercicios del día.' };
    }

    /* Días sin actividad: práctica (perfil del servidor o sesiones de este navegador) y lecciones de la Academia. */
    var away = null;
    var pAway = prof && typeof prof.days_since_practice === 'number' ? prof.days_since_practice : (typeof x.awayDays === 'number' ? x.awayDays : null);
    var cAway = null;
    courses.forEach(function(c){ var d = daysBetween(c.lastDay, x.today); if(d !== null && (cAway === null || d < cAway)) cAway = d; });
    if(pAway !== null || cAway !== null) away = Math.min(pAway === null ? Infinity : pAway, cAway === null ? Infinity : cAway);

    /* 1b. Miembro inactivo (7 días o más sin práctica ni lecciones; aprobado por Leo el 5 dic 2026): antes que una lección a medias,
       que suele ser justo donde se detuvo, UNA sesión personalizada de 5 minutos con lo que más le conviene repasar. Sin correos. */
    if(member && away !== null && away >= INACTIVE_DAYS){
      var foco = null;
      var rp = prof && prof.repaso_preparado;
      if(rp && rp.label && /^[a-z0-9-]{1,60}$/.test(rp.tema || '')) foco = { tema: rp.tema, label: rp.label };
      if(!foco && prof && Array.isArray(prof.difficulties)){
        var d0 = prof.difficulties.filter(function(d){ return d && d.label && /^[a-z0-9-]{1,60}$/.test(d.tema || '') && (+d.answers || 0) >= MIN_ANSWERS && (+d.fails || 0) >= MIN_FAILS; })[0];
        if(d0) foco = { tema: d0.tema, label: d0.label };
      }
      if(!foco && prof && Array.isArray(prof.temas)){
        var t0 = prof.temas.filter(function(t){ return t && t.label && /^[a-z0-9-]{1,60}$/.test(t.tema || '') && (t.estado === 'repasar' || t.estado === 'repasar_pronto' || t.estado === 'por_confirmar'); })[0];
        if(t0) foco = { tema: t0.tema, label: t0.label };
      }
      return { kind: 'retomar', inactivo: true, tema: foco ? foco.tema : undefined,
        href: foco ? 'plan-estudio.html?tema=' + foco.tema + '&empezar=1&duracion=rapida' : shortPlan,
        eyebrow: 'Te preparé 5 minutos', title: foco ? foco.label : 'Una sesión corta para volver', cta: 'Empezar mis 5 minutos',
        why: 'Por qué: llevas ' + away + ' días sin practicar. ' + (foco ? 'Elegí lo que más te conviene repasar ahora, con ejercicios nuevos.' : 'Cinco minutos con ejercicios de tu nivel bastan para retomar.') };
    }

    /* 2. Lección a medias */
    var mid = mostRecent(allowed.filter(function(c){ return c.inLesson && !c.finished; }));
    if(mid){
      var n = Math.min(mid.done + 1, mid.total);
      return { kind: 'lesson', course: mid, n: n, href: lessonHref(mid.id, n), eyebrow: 'Sigue tu lección', title: mid.title, cta: 'Continuar lección',
        why: 'Por qué: dejaste la lección ' + n + ' a medias' + (daysBetween(mid.lastDay, x.today) !== null ? ' (la abriste' + when(daysBetween(mid.lastDay, x.today)) + ')' : '') + '.' };
    }

    /* 3. Curso casi terminado: primero el que solo necesita la evaluación; luego el que tiene menos lecciones pendientes. */
    var evals = badges ? allowed.filter(function(c){ return c.finished && badges.indexOf(c.id) < 0; }) : [];
    if(evals.length){
      var ev = mostRecent(evals);
      return { kind: 'eval', course: ev, href: 'academia.html#/curso/' + ev.id + '/evaluacion', eyebrow: 'Tu próxima insignia', title: ev.title, cta: 'Hacer la evaluación',
        why: 'Por qué: completaste las ' + ev.total + ' lecciones. Solo te falta la evaluación para ganar la insignia.', pending: evals.length };
    }
    var near = allowed.filter(function(c){ return !c.finished && c.done > 0 && c.total - c.done <= 2 && !(badges && badges.indexOf(c.id) >= 0); });
    if(near.length){
      var minLeft = Math.min.apply(null, near.map(function(c){ return c.total - c.done; }));
      var nc = mostRecent(near.filter(function(c){ return c.total - c.done === minLeft; }));
      var left = nc.total - nc.done;
      return { kind: 'finish', course: nc, n: nc.done + 1, href: lessonHref(nc.id, nc.done + 1), eyebrow: 'Tu próxima insignia', title: nc.title, cta: 'Terminar el curso',
        why: 'Por qué: te ' + (left === 1 ? 'falta 1 lección' : 'faltan ' + left + ' lecciones') + ' y la evaluación para ganar la insignia.', left: left };
    }

    /* 4. Dificultad recurrente (reglas del perfil del servidor + mínimo de respuestas). Sin perfil no se afirma ninguna. */
    var diffs = prof && Array.isArray(prof.difficulties) ? prof.difficulties.filter(function(d){ return d && d.tema && (+d.answers || 0) >= MIN_ANSWERS && (+d.fails || 0) >= MIN_FAILS; }) : [];
    if(!member) diffs = diffs.filter(function(d){ return d.free_practice === true; });   // gratis: solo temas con práctica gratis en su nivel
    if(diffs.length && canPractice){
      var d = diffs[0], fam = typeof x.familyOf === 'function' ? x.familyOf(d.tema) : null;
      return { kind: 'reinforce', tema: d.tema, href: member ? (fam ? 'plan-estudio.html?foco=' + encodeURIComponent(fam) + '&empezar=1&duracion=normal' : 'plan-estudio.html?empezar=1&duracion=normal') : freePractice,
        eyebrow: 'Refuerza lo que te cuesta', title: d.label || 'Tu práctica de hoy', cta: 'Reforzar ahora',
        why: 'Por qué: fallaste ' + d.fails + ' de tus últimas ' + d.answers + ' respuestas de este tema. ' + (member ? 'La sesión lo mezcla con tus errores pendientes y ejercicios de tu nivel.' : 'Tu práctica de hoy repasa lo que te costó junto con ejercicios de tu nivel.') };
    }

    /* 4b. Errores sin corregir de las lecciones de la Academia (learning_profile.academia_dificultades, 15 dic 2026). Solo miembros,
       y solo si la práctica no dio una dificultad clara: así nunca se contradicen. Mínimo 3 errores del mismo curso. */
    var acad = member && prof && Array.isArray(prof.academia_dificultades) ? prof.academia_dificultades.filter(function(a){ return a && a.label && SAFE_TEMA.test(a.tema || '') && (+a.errores || 0) >= 3; }) : [];
    if(acad.length && canPractice){
      var a0 = acad[0], famA = typeof x.familyOf === 'function' ? x.familyOf(a0.tema) : null;
      return { kind: 'reinforce', origen: 'academia', tema: a0.tema, href: famA ? 'plan-estudio.html?foco=' + encodeURIComponent(famA) + '&empezar=1&duracion=normal' : 'plan-estudio.html?empezar=1&duracion=normal',
        eyebrow: 'Refuerza lo que te cuesta', title: a0.label, cta: 'Reforzar ahora',
        why: 'Por qué: tienes ' + a0.errores + ' respuestas sin corregir en las lecciones de este tema en la Academia. La sesión lo mezcla con tus errores pendientes y ejercicios de tu nivel.' };
    }

    /* 5. Sin actividad en 3 días o más: una sesión corta para retomar */
    if(away !== null && away >= AWAY_DAYS && canPractice){
      return { kind: 'retomar', href: member ? shortPlan : freePractice, eyebrow: 'Retoma a tu ritmo', title: 'Una sesión corta para volver', cta: 'Retomar con 5 minutos',
        why: 'Por qué: llevas ' + away + ' días sin practicar. Cinco minutos bastan para retomar.' };
    }

    /* 6. Va bien: contenido nuevo. Siguiente lección del curso empezado; si no, el siguiente curso de la ruta. */
    var going = mostRecent(allowed.filter(function(c){ return c.started && !c.finished; }));
    if(going){
      var gn = Math.min(going.done + 1, going.total);
      return { kind: 'next', course: going, n: gn, href: lessonHref(going.id, gn), eyebrow: 'Tu clase de hoy', title: going.title, cta: 'Continuar con la lección ' + gn,
        why: 'Por qué: vas bien. Lo nuevo de hoy es la lección ' + gn + ' de este curso.' };
    }
    var fresh = allowed.filter(function(c){ return !c.started && !c.finished; })[0];
    if(fresh){
      var i = allowed.indexOf(fresh), prev = null;
      for(var j = i - 1; j >= 0; j--){ if(allowed[j].finished){ prev = allowed[j]; break; } }
      return { kind: 'next', course: fresh, n: 1, start: true, href: lessonHref(fresh.id, 1), eyebrow: 'Tu siguiente curso', title: fresh.title, cta: 'Empezar el curso',
        why: prev ? 'Por qué: sigue en la ruta después de «' + prev.title + '», que ya completaste.' : 'Por qué: es el siguiente curso de la ruta' + (member ? '.' : ' y es gratis con tu cuenta.') };
    }
    if(canPractice) return { kind: 'practice', href: member ? 'plan-estudio.html?empezar=1' : freePractice, eyebrow: 'Tu práctica de hoy', title: 'Tu práctica de hoy', cta: 'Empezar mi práctica',
      why: 'Por qué: tu práctica se arma con tu nivel y tus errores.' };
    return { kind: 'done', href: null, eyebrow: 'Meta de hoy cumplida', title: 'Vuelve mañana', cta: '', why: '' };
  }


  /* Personalización detrás de escena (4 dic 2026). Sobre la acción principal se añaden, como mucho, dos detalles discretos:
     - cheer: felicitación SOLO con evidencia del medidor (pasó de «repasar» a «vas bien»/«dominado» en los últimos 14 días).
     - extra: UN solo repaso o confirmación corta al día, para que los pendientes nunca se acumulen en pantalla. Cuentas gratis:
       solo con ejercicios disponibles hoy y temas con práctica gratis (va dentro de sus 6 ejercicios).
     El medidor viene del servidor (learning_profile.temas / .mejoras). Sin esos datos, todo sale como antes. */
  var SAFE_TEMA = /^[a-z0-9-]{1,60}$/;
  function cheerFor(prof){
    var m = prof && Array.isArray(prof.mejoras) ? prof.mejoras.filter(function(t){ return t && t.label && (t.estado === 'vas_bien' || t.estado === 'dominado'); })[0] : null;
    if(!m) return null;
    return { tema: m.tema, text: m.estado === 'dominado'
      ? '¡Muy bien! ' + m.label + ' ya no te cuesta: lo aciertas con preguntas distintas y en varios días.'
      : '¡Vas mejorando! En ' + m.label + ', que antes te costaba, tus últimas respuestas van bien.' };
  }
  function extraFor(prof, member, step, freeLeft){
    if(!prof || !Array.isArray(prof.temas)) return null;
    // Cuenta gratis: solo si le quedan ejercicios hoy y el tema tiene práctica gratis en su nivel (cuenta dentro de sus 6).
    if(!member && !(freeLeft > 0)) return null;
    var cand = prof.temas.filter(function(t){ return t && SAFE_TEMA.test(t.tema || '') && t.label && t.tema !== step.tema && (t.estado === 'repasar_pronto' || t.estado === 'por_confirmar') && (member || t.free_practice === true); });
    // Primero el repaso vencido más antiguo; después lo que quedó por confirmar. Solo uno.
    cand.sort(function(a, b){ var pa = a.estado === 'repasar_pronto' ? 0 : 1, pb = b.estado === 'repasar_pronto' ? 0 : 1; if(pa !== pb) return pa - pb; return String(a.proximo_repaso || a.ultimo || '').localeCompare(String(b.proximo_repaso || b.ultimo || '')); });
    var t = cand[0];
    if(!t) return null;
    return { tema: t.tema, kind: t.estado === 'repasar_pronto' ? 'repaso' : 'confirmar',
      href: member ? 'plan-estudio.html?tema=' + t.tema + '&empezar=1&duracion=rapida' : 'practica.html?tema=' + t.tema,
      text: (t.estado === 'repasar_pronto' ? 'También hoy: un repaso corto de ' : 'También hoy: 2 minutos para afianzar ') + t.label + '.' };
  }
  /* Repaso preparado (4 dic 2026, prioridad de Leo: el segundo día de práctica). El servidor (learning_profile.repaso_preparado)
     elige UN tema cuyo repaso vence hoy, con la misma agenda del medidor; al terminar la práctica anterior el alumno vio
     «Para mañana: ...» con ese mismo tema. Al volver se muestra como tarjeta propia. Cuenta gratis: solo si le quedan
     ejercicios hoy (el servidor ya filtró temas con práctica gratis en su nivel; va dentro de sus 6). */
  function preparadoFor(prof, member, freeLeft){
    var r = prof && prof.repaso_preparado;
    if(!r || typeof r !== 'object' || r.cuando !== 'hoy' || !r.label || !SAFE_TEMA.test(r.tema || '')) return null;
    if(!member && !(freeLeft > 0)) return null;
    var cuando = r.de_ayer ? 'Ayer' : 'La última vez';
    var why = r.estado === 'repasar' ? cuando + ' te costó un poco. Unos minutos hoy y se queda contigo.'
      : r.estado === 'por_confirmar' ? cuando + ' tuviste un error. Con unas preguntas sabremos si fue un despiste.'
      : r.estado === 'empezando' ? 'Con unas preguntas más sabremos cómo vas en este tema.'
      : 'Un repaso a tiempo hace que no se te olvide.';
    return { tema: r.tema, label: r.label, estado: r.estado || '', deAyer: r.de_ayer === true,
      eyebrow: r.de_ayer ? 'Te lo preparé ayer' : 'Te lo preparé para hoy', title: r.label, why: why, cta: 'Empezar mi repaso',
      href: member ? 'plan-estudio.html?tema=' + r.tema + '&empezar=1&duracion=rapida' : 'practica.html?tema=' + r.tema };
  }
  function decide(x){
    var step = decideBase(x);
    if(!step) return step;
    var prof = x && x.profile && typeof x.profile === 'object' ? x.profile : null;
    var cheer = cheerFor(prof);
    if(cheer) step.cheer = cheer;
    // Saltar lecciones: SOLO recomendación y solo si el medidor marca el tema del curso como «dominado». Las lecciones siguen ahí.
    if(step.kind === 'next' && step.course && step.course.id && SAFE_TEMA.test(step.course.id) && prof && Array.isArray(prof.temas) &&
       prof.temas.some(function(t){ return t && t.course === step.course.id && t.estado === 'dominado'; })){
      step.skip = { href: 'academia.html#/curso/' + step.course.id + '/evaluacion', text: 'Parece que ya dominas este tema: si quieres, presenta la evaluación y pasa al siguiente curso.' };
    }
    if(step.kind !== 'done' && step.kind !== 'first' && !step.inactivo){   // el alumno inactivo ve UNA sola propuesta
      var left = x && x.member ? Infinity : Math.max(0, +(x && x.freeLeft) || 0);
      var prep = preparadoFor(prof, !!(x && x.member), left);
      if(prep && prep.tema !== step.tema) step.preparado = prep;
      // Un solo repaso a la vez: si hay repaso preparado, no se suma el enlace extra (los pendientes no se acumulan).
      else { var ex = extraFor(prof, !!(x && x.member), step, left); if(ex) step.extra = ex; }
    }
    return step;
  }

  var api = { decide: decide, preparadoFor: preparadoFor, FREE_COURSES: FREE_COURSES, MIN_ANSWERS: MIN_ANSWERS, AWAY_DAYS: AWAY_DAYS, INACTIVE_DAYS: INACTIVE_DAYS };
  if(typeof module !== 'undefined' && module.exports) module.exports = api; else root.SiguientePaso = api;
})(typeof window !== 'undefined' ? window : globalThis);
