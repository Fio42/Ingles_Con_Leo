/* =========================================================
   Inglés con Leo · «Tu primera semana» (diseño aprobado por Leo el 7 dic 2026; NO activo hasta revisar los experimentos
   después del 18 dic). Para un miembro nuevo (días 1 a 7 desde que pagó), elige hasta 3 pasos que le hagan descubrir el
   valor de lo que compró, según SUS datos. No es una lista fija: cada paso entra solo si el alumno lo necesita.
   Solo DECIDE: no lee la base. Quien llama (v2/v2-home.js) le pasa lo que ya tiene.
   Candidatos (en este orden de prioridad; se toman los 3 primeros que apliquen):
     ruta      no empezó ningún curso  -> el curso que le toca; si va a medias -> terminarlo. Se omite si ya es la acción principal.
     debil     el perfil del servidor muestra un tema con evidencia de dificultad -> sesión de ese tema
     riso      nunca usó «Explícame más» y ya practica -> aprender a pedir la explicación cuando falla
     objetivo  trabajo: conversación de entrevista; viajes: conversación en el aeropuerto; exámenes: preparación
     errores   3 o más errores pendientes y no ha repasado -> repaso rápido
     palabras  2 o más palabras falladas y no usa Mis palabras -> Mis palabras
     oido      nunca hizo listening ni speaking -> listening (con «Más lento»)
   Un paso se marca hecho con actividad REAL (sesiones desde el alta, cursos, herramientas usadas). Los pasos elegidos se
   guardan el primer día para que el plan no cambie a mitad de semana. Datos solo en el espacio de la cuenta (LeoScope.store).
   ========================================================= */
(function(root){
  var KEY = 'icl_primera_semana_v1', DIAS = 7, MAX = 3;
  /* ÚNICO interruptor (15 dic 2026): lo leen el Inicio (v2/v2-home.js) y Riso (riso/riso-guia.js). Encender = cambiar a true
     con la aprobación de Leo, después de las lecturas de experimentos del 18-19 dic. */
  var ACTIVA = true;   // 19 dic 2026: encendida con la aprobación de Leo (miembros nuevos, días 1-7). Línea base en EXPERIMENTOS_ACTIVOS.
  function store(){ try{ return typeof LeoScope !== 'undefined' && LeoScope.store ? LeoScope.store : null; }catch(e){ return null; } }
  function ymd(d){ return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dias(a, b){ var x = Date.parse(String(a).slice(0, 10) + 'T12:00:00'), y = Date.parse(String(b).slice(0, 10) + 'T12:00:00'); return isNaN(x) || isNaN(y) ? null : Math.round((y - x) / 864e5); }
  function leer(){ var s = store(); if(!s) return null; try{ return JSON.parse(s.getItem(KEY) || 'null'); }catch(e){ return null; } }
  function guardar(o){ var s = store(); if(!s) return; try{ s.setItem(KEY, JSON.stringify(o)); }catch(e){} }
  function hayRuta(kind){ return /^(first|lesson|finish|next|eval|retomar)$/.test(String(kind || '')); }

  /* ctx: { activa, memberSince, hoy, objetivo, perfil:{difficulties}, cursos:[{id,title,done,total,started,finished,lastDay}],
          siguiente:{kind,course}, sesiones:[{skill,date}], errores:[{kind}], usadas:{...}, nivel } */
  function candidatos(ctx){
    var ses = (ctx.sesiones || []).filter(function(s){ return s && s.date; }), alta = String(ctx.memberSince || '').slice(0, 10);
    var desde = function(skill){ return ses.some(function(s){ return (!skill || s.skill === skill) && s.date >= alta; }); };
    // «Nunca» se mide ANTES del alta: así un paso hecho durante la semana sigue visible y marcado, no desaparece.
    var nunca = function(skills){ return !ses.some(function(s){ return skills.indexOf(s.skill) >= 0 && s.date < alta; }); };
    var usadas = ctx.usadas || {}, antes = function(id){ return !!usadas[id] && String(usadas[id]) < alta; }, cursos = ctx.cursos || [], err = ctx.errores || [], out = [];
    var vocErr = err.filter(function(e){ return e && e.kind === 'vocab'; }).length;
    // ruta
    if(!hayRuta(ctx.siguiente && ctx.siguiente.kind)){
      var medio = cursos.filter(function(c){ return c && c.started && !c.finished; })[0], ninguno = !cursos.some(function(c){ return c && (c.started || c.done > 0); });
      if(medio) out.push({ id: 'ruta', titulo: 'Termina «' + medio.title + '»', sub: 'Llevas ' + medio.done + ' de ' + medio.total + ' lecciones.', href: 'academia.html?curso=' + encodeURIComponent(medio.id) + '&empezar=1',
        porque: 'al terminarlo ganas su insignia y su constancia', hecho: !!(medio.lastDay && medio.lastDay >= alta) });
      else if(ninguno && cursos[0]) out.push({ id: 'ruta', titulo: 'Empieza tu ruta con «' + cursos[0].title + '»', sub: 'Lecciones cortas con el Profe Leo.', href: 'academia.html?curso=' + encodeURIComponent(cursos[0].id) + '&empezar=1',
        porque: 'aún no empiezas un curso de la Academia', hecho: false });
    }
    // debil
    var d = ((ctx.perfil && ctx.perfil.difficulties) || [])[0];
    if(d && d.tema && !(ctx.siguiente && ctx.siguiente.kind === 'reinforce')) out.push(   // si ya es la acción principal, no se repite
      { id: 'debil', titulo: 'Refuerza «' + (d.label || d.tema) + '»', sub: 'Fallaste ' + d.fails + ' de ' + d.answers + ' respuestas de ese tema.', href: 'plan-estudio.html?tema=' + encodeURIComponent(d.tema) + '&empezar=1',
      porque: 'es el tema que más te cuesta ahora', hecho: false });   // se da por hecho cuando el tema sale de sus dificultades (ver plan)
    // riso
    if(ses.length && !antes('riso_explica')) out.push({ id: 'riso', titulo: 'Pide una explicación a Riso AI', sub: 'Cuando falles un ejercicio, toca «Explícame más».', href: 'plan-estudio.html?empezar=1&duracion=rapida',
      porque: 'al fallar, Riso te explica en español el porqué', hecho: !!usadas.riso_explica });
    // objetivo
    var obj = ctx.objetivo;
    if(obj === 'trabajo') out.push({ id: 'objetivo', titulo: 'Ensaya tu entrevista de trabajo', sub: 'Riso AI hace de entrevistador y te corrige.', riso: 'practicar entrevista', porque: 'tu objetivo es el inglés para el trabajo', hecho: !!usadas.conversacion });
    else if(obj === 'viajes') out.push({ id: 'objetivo', titulo: 'Practica el aeropuerto con Riso AI', sub: 'Una conversación guiada de migración.', riso: 'practicar conversación en el aeropuerto', porque: 'tu objetivo es viajar', hecho: !!usadas.conversacion });
    else if(obj === 'examenes') out.push({ id: 'objetivo', titulo: 'Conoce tu preparación de exámenes', sub: 'TOEFL, IELTS, TOEIC y más.', href: 'examenes.html', porque: 'tu objetivo es un examen', hecho: false });
    // errores
    if(err.length >= 3) out.push({ id: 'errores', titulo: 'Repasa tus ' + Math.min(err.length, 10) + ' errores clave', sub: 'Vuelven hasta que los domines.', href: 'errores.html?modo=rapido',
      porque: 'tienes errores pendientes por repasar', hecho: desde('errores') });
    // palabras
    if(vocErr >= 2 && !antes('palabras')) out.push({ id: 'palabras', titulo: 'Guarda tus palabras difíciles', sub: 'Mis palabras te las repasa a 1, 3, 7, 14 y 30 días.', href: 'palabras.html',
      porque: 'fallaste palabras y aquí se repasan solas', hecho: !!usadas.palabras });
    // oido
    if(nunca(['listening', 'speaking'])) out.push({ id: 'oido', titulo: 'Entrena tu oído', sub: 'Audios cortos con botón «Más lento».', href: 'listening.html', porque: 'aún no practicas escuchar', hecho: desde('listening') });
    var ex = ctx.excluir || [];
    return out.filter(function(x){ return ex.indexOf(x.id) < 0; });
  }

  /* 15 dic 2026 · Perfil de aprendizaje compartido (learning_profile del servidor): fecha de alta, herramientas usadas y errores
     pendientes en CUALQUIER dispositivo. Se suma a lo local (lo más antiguo gana); nunca lo reemplaza si el servidor no respondió. */
  function mezclar(ctx){
    var pf = ctx.perfil || {}, u = pf.usos || {}, out = {};
    for(var k in ctx) out[k] = ctx[k];
    if(!out.memberSince && pf.member_since) out.memberSince = pf.member_since;
    if(!out.objetivo && typeof pf.objetivo === 'string') out.objetivo = pf.objetivo;
    var us = {}, lo = ctx.usadas || {};
    for(var j in lo) us[j] = lo[j];
    function antes(id, f){ if(f && (!us[id] || String(f) < String(us[id]))) us[id] = String(f).slice(0, 10); }
    antes('riso_explica', u.explica && u.explica.primero); antes('conversacion', u.conversacion && u.conversacion.primero); antes('palabras', u.palabras && u.palabras.primero);
    out.usadas = us;
    var ses = (ctx.sesiones || []).slice();
    ['listening', 'speaking', 'errores'].forEach(function(s){ var x = u[s]; if(x){ if(x.primero) ses.push({ skill: s, date: String(x.primero) }); if(x.ultimo) ses.push({ skill: s, date: String(x.ultimo) }); } });
    out.sesiones = ses;
    var pe = u.pendientes;
    if(pe && (!ctx.errores || !ctx.errores.length) && +pe.errores > 0){
      var e = []; for(var i = 0; i < Math.min(+pe.errores, 20); i++) e.push({ kind: i < (+pe.vocab || 0) ? 'vocab' : 'otro' }); out.errores = e;
    }
    return out;
  }

  function plan(ctx){
    ctx = mezclar(ctx || {});
    if(!ctx.activa || !ctx.memberSince) return null;
    var hoy = ctx.hoy || ymd(new Date()), dia = dias(ctx.memberSince, hoy);
    if(dia === null || dia < 0 || dia >= DIAS) return null;
    var c = candidatos(ctx), guardado = leer(), ids;
    if(guardado && guardado.desde === String(ctx.memberSince).slice(0, 10) && Array.isArray(guardado.pasos)) ids = guardado.pasos;
    else { ids = c.slice(0, MAX).map(function(x){ return x.id; }); if(ids.length) guardar({ desde: String(ctx.memberSince).slice(0, 10), pasos: ids }); }
    var porId = {}; c.forEach(function(x){ porId[x.id] = x; });
    // Un paso elegido que ya no aplica (el tema dejó de costarle, ya no tiene errores pendientes) cuenta como hecho y no se muestra.
    var visibles = ids.filter(function(id){ return porId[id]; }).map(function(id){ return porId[id]; });
    var resueltos = ids.length - visibles.length;
    if(!visibles.length) return null;
    return { dia: dia + 1, pasos: visibles, hechos: resueltos + visibles.filter(function(x){ return x.hecho; }).length, total: ids.length };
  }

  // ¿Puede estar en su primera semana? (para cargar o pedir datos solo a quien corresponde)
  function enSemana(memberSince, hoy){ var d = memberSince ? dias(memberSince, hoy || ymd(new Date())) : null; return d !== null && d >= 0 && d < DIAS; }
  var api = { plan: plan, candidatos: candidatos, mezclar: mezclar, enSemana: enSemana, KEY: KEY, ACTIVA: ACTIVA };
  root.PrimeraSemana = api;
  if(typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
