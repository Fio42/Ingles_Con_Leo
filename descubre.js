/* =========================================================
   Inglés con Leo · «Te puede servir» (7 dic 2026)
   Elige como máximo UNA herramienta que el alumno todavía no usa y que encaja con sus datos reales.
   No lee la base ni llama a la IA: quien llama le pasa lo que ya tiene (sesiones, errores, insignias, objetivo).
   Lo usan el Inicio de miembros (v2/v2-home.js, en «Hoy también») y Riso AI (al recomendar qué practicar).
   Orden (gana la primera que aplica y no está descartada):
     1. constancia     aprobó un curso y no ha abierto su constancia
     2. palabras       tiene 3 o más palabras falladas pendientes y no usa Mis palabras
     3. trabajo        su objetivo es el trabajo y no ha visto la ruta de inglés para trabajar
     4. conversacion   ya practicó al menos 3 veces y nunca terminó una conversación guiada
     5. listening      practicó 4 veces o más y no hizo listening en 21 días
     6. palabras       hizo 2 o más sesiones de vocabulario y no usa Mis palabras
   Para no cansar: si una sugerencia se mostró 4 días sin abrirse, descansa 21 días. Al abrirla o usar la herramienta, no vuelve.
   Datos guardados solo en el espacio de la cuenta (LeoScope.store); sin ese espacio no guarda nada.
   ========================================================= */
(function(root){
  var KEY = 'icl_descubre_v1', DIAS_MAX = 4, DESCANSO = 21;

  function store(){ try{ return typeof LeoScope !== 'undefined' && LeoScope.store ? LeoScope.store : null; }catch(e){ return null; } }
  function hoy(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dias(a, b){ var x = Date.parse(a + 'T12:00:00'), y = Date.parse(b + 'T12:00:00'); return isNaN(x) || isNaN(y) ? 999 : Math.round((y - x) / 864e5); }
  function leer(){ var s = store(); if(!s) return { usadas: {}, vistas: {}, pausa: {} }; try{ var o = JSON.parse(s.getItem(KEY) || '{}'); return { usadas: o.usadas || {}, vistas: o.vistas || {}, pausa: o.pausa || {} }; }catch(e){ return { usadas: {}, vistas: {}, pausa: {} }; } }
  function guardar(o){ var s = store(); if(!s) return; try{ s.setItem(KEY, JSON.stringify(o)); }catch(e){} }

  /* La herramienta ya se usó (la página de la herramienta lo marca, o el alumno abrió la sugerencia). */
  function marcarUsada(id){ var o = leer(); if(o.usadas[id]) return; o.usadas[id] = hoy(); guardar(o); }
  function usada(id, o){ return !!(o || leer()).usadas[id]; }
  /* Se mostró hoy: cuenta días distintos; al llegar a DIAS_MAX sin abrirse, descansa DESCANSO días. */
  function marcarVista(id){
    var o = leer(), t = hoy(), v = o.vistas[id] || [];
    if(v.indexOf(t) < 0) v.push(t);
    if(v.length >= DIAS_MAX){ o.pausa[id] = t; v = []; }
    o.vistas[id] = v.slice(-DIAS_MAX); guardar(o);
  }
  function enPausa(id, o, t){ var p = (o || leer()).pausa[id]; return !!p && dias(p, t || hoy()) < DESCANSO; }

  function cuenta(sesiones, skill, desde){ return (sesiones || []).filter(function(s){ return s && (!skill || s.skill === skill) && (!desde || String(s.date || '') >= desde); }).length; }
  function haceDias(n, t){ var d = new Date(Date.parse((t || hoy()) + 'T12:00:00') - n * 864e5); return d.toISOString().slice(0, 10); }

  /* ctx: { member, sesiones:[{skill,date}], errores:[{kind}], insignias:[{id,title}], objetivo, hoy, excluir:[ids] }
     Devuelve { id, titulo, sub, href | riso, porque } o null. */
  function elegir(ctx){
    ctx = ctx || {};
    if(!ctx.member) return null;   // por ahora solo miembros: las cuentas gratis tienen la oferta personal en medición hasta el 18 dic
    var o = ctx.estado || leer(), t = ctx.hoy || hoy(), ex = ctx.excluir || [];
    var ses = Array.isArray(ctx.sesiones) ? ctx.sesiones : [];
    var vocErr = (ctx.errores || []).filter(function(e){ return e && e.kind === 'vocab'; }).length;
    var cands = [];
    var ins = (ctx.insignias || []).filter(function(b){ return b && b.id; });
    if(ins.length) cands.push({ id: 'constancia', titulo: 'Tu constancia está lista', sub: 'Aprobaste «' + (ins[0].title || 'tu curso') + '». Descárgala en PDF.',
      href: 'constancia.html?curso=' + encodeURIComponent(ins[0].id), porque: 'aprobaste el curso «' + (ins[0].title || ins[0].id) + '» y tu constancia de finalización ya se puede descargar en PDF' });
    if(vocErr >= 3) cands.push({ id: 'palabras', titulo: 'Repasa tus palabras difíciles', sub: 'Mis palabras te las repasa a 1, 3, 7, 14 y 30 días.',
      href: 'palabras.html', porque: 'tienes ' + vocErr + ' palabras falladas por repasar, y Mis palabras te las vuelve a mostrar justo antes de que se te olviden' });
    if(ctx.objetivo === 'trabajo') cands.push({ id: 'trabajo', titulo: 'Tu ruta de inglés para trabajar', sub: '6 pasos: entrevista, frases de tu puesto y práctica.',
      href: 'ingles-para-trabajar.html#ruta', porque: 'tu objetivo es el inglés para el trabajo, y esa ruta junta en orden lo que más te sirve' });
    if(ses.length >= 3) cands.push({ id: 'conversacion', titulo: 'Practica una conversación real', sub: 'Riso AI hace de mesero, recepcionista o entrevistador.',
      riso: 'practicar una conversación', porque: 'ya practicaste varias veces y te falta probar una conversación guiada: respondes en inglés y Riso AI te corrige en español' });
    if(ses.length >= 4 && cuenta(ses, 'listening', haceDias(21, t)) === 0) cands.push({ id: 'listening', titulo: 'Entrena tu oído', sub: 'Audios cortos, con botón para escuchar más lento.',
      href: 'listening.html', porque: 'no has hecho listening en las últimas 3 semanas y entender al escuchar es lo que más se olvida' });
    if(vocErr < 3 && cuenta(ses, 'vocab') >= 2) cands.push({ id: 'palabras', titulo: 'Guarda tus palabras', sub: 'Tu vocabulario personal con repaso espaciado.',
      href: 'palabras.html', porque: 'ya practicas vocabulario; con Mis palabras guardas las que quieras y se repasan solas' });
    for(var i = 0; i < cands.length; i++){
      var c = cands[i];
      if(ex.indexOf(c.id) >= 0 || usada(c.id, o) || enPausa(c.id, o, t)) continue;
      return c;
    }
    return null;
  }

  var api = { elegir: elegir, marcarUsada: marcarUsada, marcarVista: marcarVista, usada: usada, _dias: dias, KEY: KEY };
  root.Descubre = api;
  if(typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
