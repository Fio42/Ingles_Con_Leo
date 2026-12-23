/* ============================================================
   LEOBOT — asistente contextual del sitio.
   - Sin IA externa: todo sigue siendo selección múltiple (botones)
     más 2 formularios simples (reportar problema / contactar). El
     usuario nunca tiene un campo de "chat libre".
   - El "cerebro" sigue siendo un árbol de nodos (NODES), igual que
     antes. Lo nuevo:
       1. "Explícame esta página" (PAGE_CONTEXT): explicación corta y
          fija por página, más el contexto REAL de práctica si existe
          (leído del propio DOM que ya se muestra en pantalla, nunca
          inventado — ver readPracticeContext()).
       2. El menú de siempre ("¿Por dónde empiezo?", "¿Qué nivel
          elijo?", etc.) ahora vive bajo "Tengo una duda", mostrando
          como mucho 4 opciones + "Más opciones" en vez de una lista
          larga de una vez.
       3. "Reportar un problema" y "Contactar / Otra duda" ahora son
          formularios reales (un solo campo de texto) que guardan en
          Supabase (tabla leobot_reports) y le avisan a Leo por
          correo (Edge Function leobot-notify), en vez de solo abrir
          WhatsApp.
   - 2026-10-02: contenido al día con Leo AI (nodo leoAi, botones por
     página), Tu diagnóstico / "Hoy te conviene", Repaso personal,
     Reto diario, precios y pagos, nivel Principiante (A0), test de
     nivel, Lectura, exámenes, clases particulares y buscador de
     artículos. LeoBot sigue sin IA: Leo AI vive en los ejercicios.
   - Para agregar contenido nuevo en el futuro: agrega un nodo nuevo a
     NODES y enlázalo desde alguna opción existente, o agrega una
     entrada a PAGE_CONTEXT para una página nueva. No hace falta tocar
     el motor de render.
   ============================================================ */
(function(){
  'use strict';
  try{ var _m = /[?&]ux19=(0|1)\b/.exec(location.search); if(_m) localStorage.setItem('leo.ux19', _m[1]); if(localStorage.getItem('leo.ux19') === '0') document.documentElement.classList.add('ux-antes'); if(localStorage.getItem('leo.ux19') === '1') document.documentElement.classList.add('ux19'); }catch(e){}   // interruptor privado de prototipos (ver app.js)
  var UX19 = !document.documentElement.classList.contains('ux-antes');   // invitación temporal de Riso: para todos desde el 9 dic (?ux19=0 = la de antes)

  /* Carpeta desde donde se cargó este archivo: el motor de Riso (riso/...) se pide relativo a ella. */
  var SCRIPT_BASE = (function(){ try{ var s = document.currentScript && document.currentScript.src; return s ? s.replace(/chatbot\.js(\?.*)?$/, '') : ''; }catch(e){ return ''; } })();
  var RISO_V = '20261223f';

  var HIDDEN_KEY = 'leobot_hidden_v1';
  /* Usa sessionStorage: se resetea cada vez que se abre una pestaña/sesión
     nueva, así el saludo aparece "cuando alguien entra a la página" en cada
     visita, sin repetirse varias veces dentro de la misma sesión. */
  var GREET_SESSION_KEY = 'leobot_greeted_session_v1';
  var PORTADA_CERRADO_KEY = 'leobot_portada_cerrado_v1';
  function esPortada(){ var p = location.pathname.split('/').pop(); return !p || p === 'index.html'; }

  function currentPage(){
    var path = location.pathname.split('/').pop();
    return path || 'index.html';
  }

  function escapeHtmlLite(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
    });
  }

  /* El estado real de membresía vive en Supabase (LeoBackend), y consultarlo
     es async. Lo cacheamos en esta variable apenas carga el bot para que
     isMember() se pueda usar de forma síncrona en el resto del árbol de
     nodos; refreshMemberStatus() la actualiza en segundo plano. En páginas
     públicas (sin backend.js cargado, como index.html) simplemente no hay
     nada que consultar y se asume que no es miembro. */
  var memberStatusCache = false;
  function isMember(){
    return memberStatusCache;
  }
  /* Sesión iniciada (con o sin membresía). En páginas sin backend.js se mira solo si el navegador guarda una sesión
     de Supabase, sin leerla: así Riso no le ofrece «crear una cuenta» a quien ya la tiene. */
  var sessionCache = false;
  function hasSession(){
    if(sessionCache) return true;
    try{ for(var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); if(/^sb-.+-auth-token$/.test(k || '')) return true; } }catch(e){}
    return false;
  }
  /* Plan para las respuestas sin IA: 'visitante', 'gratis', 'miembro' o 'cuenta' (hay sesión pero esta página no sabe si es miembro). */
  function accountPlan(){
    if(isMember()) return 'miembro';
    if(sessionCache) return 'gratis';
    return hasSession() ? 'cuenta' : 'visitante';
  }
  /* Estado de la cuenta (con sesión / miembro). Al cargar la página la sesión puede no estar lista todavía, así que se
     vuelve a preguntar al abrir el panel y antes de responder (como mucho una vez por minuto). */
  var cuentaPromesa = null, cuentaHora = 0;
  function refreshMemberStatus(){
    try{
      if(typeof LeoBackend === 'undefined' || !LeoBackend.isConfigured()) return Promise.resolve();
      if(cuentaPromesa && Date.now() - cuentaHora < 60000) return cuentaPromesa;
      cuentaHora = Date.now();
      cuentaPromesa = Promise.all([
        Promise.resolve().then(function(){ return LeoBackend.getSession(); }).then(function(s){ sessionCache = !!(s && s.access_token); }, function(){}),
        Promise.resolve().then(function(){ return LeoBackend.getMemberProfile(); }).then(function(profile){ memberStatusCache = !!(profile && profile.is_member); }, function(){})
      ]).then(function(){}, function(){});
      return cuentaPromesa;
    }catch(e){ return Promise.resolve(); }
  }
  /* Páginas que solo abren los miembros (guardMemberPage): a quien no es miembro, cada enlace lo lleva a su versión
     gratuita o a la información correspondiente, nunca a una pantalla que lo devuelve a Miembros. */
  var SOLO_MIEMBROS = {
    'gramatica.html':'practica.html?skill=grammar', 'vocabulario.html':'practica.html?skill=vocabulary', 'listening.html':'practica.html?skill=listening',
    'writing.html':'practica.html?skill=writing', 'speaking.html':'practica.html?skill=speaking', 'mixto.html':'practica.html?skill=mix',
    'practica-miembros.html':'practica.html', 'lectura.html':'practica.html', 'plan-estudio.html':'practica.html', 'errores.html':'practica.html',
    'progreso.html':'practica.html', 'clases.html':'academia-de-ingles.html', 'examenes.html':'articulo-examen-toefl.html',
    'toefl.html':'articulo-examen-toefl.html', 'ielts.html':'articulo-examen-ielts.html', 'toeic.html':'articulo-examen-toeic.html', 'cambridge.html':'miembros.html'
  };
  function destinoPara(href){
    try{
      if(isMember()) return href;
      var base = String(href).split(/[?#]/)[0], libre = SOLO_MIEMBROS[base];
      if(!libre) return href;
      if(sessionCache && /^(progreso|plan-estudio|errores)\.html$/.test(base)) return 'miembros.html';   // cuenta gratis: su panel
      return libre;
    }catch(e){ return href; }
  }
  /* Dentro de la app (PWA instalada o app de Android). */
  function appMode(){ return /\bicl-app\b/.test(document.documentElement.className || ''); }
  var dispositivoPedido = null;
  function deviceKind(){
    if(dispositivoPedido) return dispositivoPedido;
    var ua = navigator.userAgent || '';
    if(/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
    if(/Android/i.test(ua)) return 'android';
    return 'pc';
  }
  /* Límites diarios de la práctica gratis: los mismos números que usa app.js (única fuente). Si esta página no carga
     app.js, el texto no da cifras en vez de arriesgar una vieja. */
  /* Explicaciones gratis de Riso AI por día para cuentas sin membresía: el mismo número que app.js (LEO_AI_TRIAL_CREDITS_COPY,
     igual a leo_ai_config.trial_credits; una prueba lo vigila). */
  function explicacionesGratis(){ return typeof LEO_AI_TRIAL_CREDITS_COPY === 'number' ? LEO_AI_TRIAL_CREDITS_COPY : 6; }
  function dailyLimits(){
    var g = typeof GUEST_EXERCISE_LIMIT === 'number' ? GUEST_EXERCISE_LIMIT : null;
    var f = typeof FREE_USER_DAILY_LIMIT === 'number' ? FREE_USER_DAILY_LIMIT : null;
    return (g && f) ? { guest:g, free:f } : null;
  }

  function membersCta(){
    return isMember()
      ? { label:'Ir a mi panel →', href:'miembros.html' }
      : { label:'Ir a miembros →', href:'miembros.html' };
  }

  /* Nombre local del usuario (mismo perfil que usa el saludo del
     dashboard, ver app.js/getProfile). Personalización ligera nada
     más: si no hay nombre, texto neutral, sin exagerar. */
  function localName(){
    try{
      if(typeof getProfile !== 'function') return null;
      var p = getProfile();
      return (p && p.name) ? p.name : null;
    }catch(e){ return null; }
  }

  /* ============================================================
     CONTEXTO DE PRÁCTICA — lee SOLO lo que ya está de verdad en el
     DOM (el mismo texto que la persona ya ve en pantalla mientras
     practica: sessionHeaderHtml() en app.js pinta exactamente
     ".practice-level-tag" con "Habilidad · Nivel" y ".session-count"
     con "Pregunta X de Y"). Nunca inventa nada: si esos elementos no
     existen en la página actual, devuelve null y LeoBot simplemente
     no menciona ningún contexto de práctica.
     ============================================================ */
  function readPracticeContext(){
    var tag = document.querySelector('.practice-level-tag');
    var count = document.querySelector('.session-count');
    var inSession = !!document.querySelector('.session-card');
    if(!tag && !inSession) return null;
    return {
      levelSkillText: tag ? tag.textContent.trim() : null,
      progressText: count ? count.textContent.trim() : null,
      inSession: inSession
    };
  }

  /* ============================================================
     CONTEXTO DE PÁGINA — explicación corta y fija por página para
     "Explícame esta página". No es IA: son textos precodeados, uno
     por página (o por grupo de páginas), igual de "de verdad
     predecibles" que el resto del árbol de nodos.
     ============================================================ */
  var PAGE_CONTEXT = {
    'index.html': { explain:'Esta es la página de inicio. Desde aquí puedes practicar gratis sin registrarte, hacer el test de nivel, leer las guías de Aprende inglés o conocer la membresía, que incluye acceso a Riso AI, el asistente de Inglés con Leo.', cta:{ label:'Practicar gratis →', href:'practica.html' } },
    'articulos.html': { explain:'Aquí están todas las guías y videos para aprender inglés, organizados por tema. Puedes filtrar por categoría o usar el buscador de arriba para encontrar un tema en particular (por ejemplo "preposiciones" o "pasado").', cta:null },
    'practica.html': { explain:'Esta es la práctica gratis: eliges tu nivel y una habilidad, y haces una sesión corta sin necesidad de cuenta. Si creas una cuenta gratis, tu progreso y tu racha quedan guardados.', cta:{ label:'¿Qué practicar?', to:'practice' } },
    'practica-miembros.html': { explain:'Desde aquí eliges tu nivel y qué habilidad practicar dentro de tu cuenta: Gramática, Vocabulario, Listening, Writing, Speaking, Lectura o Mixto. Cada sesión trae ejercicios que todavía no has hecho, y si sales a la mitad, puedes continuar donde te quedaste.', cta:null },
    'miembros.html': { explain:'Este es tu panel. Arriba está lo que te conviene hacer hoy (tu Plan de estudio o la práctica que te recomienda tu diagnóstico) y la tarjeta para continuar donde te quedaste. Más abajo: Tu diagnóstico, tu Repaso personal (tus errores frecuentes), el Reto diario, tu racha y tus accesos a cada habilidad, clases y exámenes.', cta:null },
    'progreso.html': { explain:'Aquí ves tu progreso en orden: un resumen, lo que hoy te conviene practicar, tu diagnóstico (en qué vas bien y qué reforzar), tus habilidades, los temas a reforzar y tu resumen de la semana. Con el botón "Explícame mi progreso", Riso AI te lo explica en palabras simples.', cta:{ label:'¿Qué es Tu diagnóstico?', to:'diagnosis' } },
    'plan-estudio.html': { explain:'Tu Plan de estudio arma una práctica corta por ti, combinando tu nivel, tu progreso, tus errores recientes y tu punto débil del diagnóstico. Tú solo eliges cuánto tiempo tienes (5 a 25 min).', cta:null },
    'gramatica.html': { explain:'Estás en Gramática: eliges o completas la respuesta correcta y siempre te explico por qué, con ejemplos reales. Si eres miembro, después de responder puedes tocar "Explícame por qué" para que Riso AI te lo explique a tu medida.', cta:null },
    'vocabulario.html': { explain:'Estás en Vocabulario: cada palabra viene con su traducción y ejemplos reales de uso, no solo la definición. Si eres miembro, Riso AI te puede explicar cualquier respuesta.', cta:null },
    'listening.html': { explain:'Estás en Listening: escuchas un audio corto y respondes sobre lo que entendiste. Después puedes ver la transcripción y, si eres miembro, pedirle a Riso AI que te explique la respuesta.', cta:null },
    'writing.html': { explain:'Estás en Writing: escribes una frase en inglés y la revisas con la guía que te doy. Si eres miembro, también puedes tocar "Revisar mi frase con Riso AI" para recibir una revisión con IA y un consejo para mejorarla.', cta:null },
    'speaking.html': { explain:'Estás en Speaking: escuchas la pronunciación correcta, te grabas diciendo lo mismo y comparas ambos audios tú mismo.', cta:null },
    'lectura.html': { explain:'Estás en Lectura: lees un texto corto y respondes preguntas sobre lo que entendiste. Si eres miembro, Riso AI te puede explicar por qué una respuesta es la correcta.', cta:null },
    'mixto.html': { explain:'Mixto combina varias habilidades en una sola sesión, para practicar de forma más parecida a usar inglés de verdad.', cta:null },
    'errores.html': { explain:'Esta es la página Mis errores: arriba ves tus patrones de error y debajo una sesión de repaso con los ejercicios que más te han costado, lista para empezar. "Analizar mis errores con Riso AI" te explica qué patrón se repite y qué hacer.', cta:null },
    'juego.html': { explain:'English Rush es un juego rápido para practicar inglés jugando, sin necesidad de cuenta.', cta:null },
    'clases.html': { explain:'Las clases interactivas son lecciones guiadas paso a paso sobre situaciones reales (entrevistas, viajes, trabajo, etc.), no solo ejercicios sueltos.', cta:null },
    'clases-particulares.html': { explain:'Aquí puedes pedir una clase particular online con Leo (individual, 50 minutos). Se consulta la disponibilidad por WhatsApp o correo.', cta:null },
    'test-de-nivel-de-ingles.html': { explain:'Este test corto te ayuda a saber en qué nivel estás (de A0 a C1) para que practiques con el nivel correcto.', cta:null },
    'toefl.html': { explain:'Aquí practicas específicamente para el examen TOEFL: Listening, Reading, Speaking con cronómetro y Writing.', cta:null },
    'ielts.html': { explain:'Aquí practicas específicamente para el examen IELTS.', cta:null },
    'toeic.html': { explain:'Aquí practicas específicamente para el examen TOEIC, el que más piden las empresas.', cta:null },
    'cambridge.html': { explain:'Aquí practicas para los exámenes de Cambridge (B1 Preliminary, B2 First y C1 Advanced).', cta:null },
    'sobre-leo.html': { explain:'Esta página cuenta quién es Leo y por qué existe Inglés con Leo.', cta:null },
    'privacidad.html': { explain:'Aquí está la política de privacidad del sitio: qué datos se guardan y cómo se usan.', cta:null },
    'baja.html': { explain:'Aquí puedes administrar qué correos automáticos de Inglés con Leo quieres seguir recibiendo.', cta:null },
    'encuesta.html': { explain:'Es una encuesta corta para contarnos tu experiencia con Inglés con Leo.', cta:null },
    'academia.html': { explain:'Esta es la academia del Profe Leo: cursos cortos por etapas, cada uno con lecciones, práctica corregida y una evaluación con insignia. Si ya empezaste un curso, aquí lo continúas donde lo dejaste. TO BE y Pasado simple son gratis con tu cuenta.', cta:{ label:'¿Con qué curso empiezo?', to:'pasoCurso' } },
    'academia-de-ingles.html': { explain:'Aquí conoces la academia del Profe Leo: qué cursos hay, qué aprendes en cada uno y cuáles son gratis. Con una cuenta gratis haces completos TO BE y Pasado simple; los demás cursos son parte de la membresía.', cta:{ label:'Crear mi cuenta gratis →', href:'miembros.html' } },
    'app.html': { explain:'Aquí ves cómo instalar Inglés con Leo como app en tu celular o tu computadora, gratis y en segundos. La versión para Google Play está en proceso.', cta:{ label:'¿Cómo la instalo?', to:'app' } },
    'test-rapido.html': { explain:'Es un test rápido de 5 preguntas: te dice por dónde empezar y qué curso o práctica te conviene.', cta:{ label:'Prefiero el test completo →', href:'test-de-nivel-de-ingles.html' } },
    'riso-demo.html': { explain:'Aquí ves ejemplos de cómo Riso AI te explica tus errores. Son ejemplos preparados para que lo conozcas.', cta:{ label:'¿Qué es Riso AI?', to:'leoAi' } },
    'libro-100-errores-comunes-ingles.html': { explain:'Esta página presenta el libro «100 errores comunes en inglés» del Profe Leo: qué trae y cómo conseguirlo.', cta:null },
    'eliminar-cuenta.html': { explain:'Aquí puedes pedir que se elimine tu cuenta. Si solo quieres dejar de pagar, no hace falta eliminarla: basta con cancelar la membresía.', cta:{ label:'¿Cómo cancelo?', to:'cancel' } }
  };

  function articleExplain(){
    var h1 = document.querySelector('h1');
    var topic = h1 ? h1.textContent.trim() : document.title;
    return 'Esta es una clase del Profe Leo: «' + escapeHtmlLite(topic) + '». Léela con calma, escucha los audios y al final haz los ejercicios. Si algo no te queda claro, pregúntame aquí, o pídeme «practicar este tema».';
  }

  function pageContextFor(page){
    if(PAGE_CONTEXT[page]) return PAGE_CONTEXT[page];
    if(/^articulo-/.test(page)) return { explain: articleExplain(), cta:null };
    return null;
  }

  function buildExplainText(){
    var ctx = pageContextFor(currentPage());
    var text = ctx ? ctx.explain : 'Estás en Inglés con Leo, la academia del Profe Leo para aprender inglés explicado en español. Escríbeme qué quieres hacer (practicar, seguir un curso, saber tu nivel) y te llevo.';
    var practice = readPracticeContext();
    if(practice && practice.levelSkillText){
      text += '<br><br>Ahora mismo estás en: <strong>' + escapeHtmlLite(practice.levelSkillText) + '</strong>' + (practice.progressText ? ' (' + escapeHtmlLite(practice.progressText) + ')' : '') + '.';
    }
    return text;
  }

  /* ============================================================
     REPORTES (bug / soporte) — guarda en Supabase (tabla
     leobot_reports, ver supabase_schema.sql) y avisa a Leo por
     correo (Edge Function leobot-notify). Recoge automáticamente
     contexto técnico NO sensible: URL, nombre de página, nivel,
     si es miembro, qué se estaba practicando (si algo), navegador,
     dispositivo y tamaño de pantalla. Nunca contraseñas, tokens ni
     datos de pago. Si esta página no tiene LeoBackend configurado
     (no debería pasar: se agregó a todas), el envío simplemente
     falla de forma controlada y se avisa al usuario. */
  function detectDevice(){
    var ua = navigator.userAgent || '';
    return /Mobi|Android|iPhone|iPad|iPod/i.test(ua) ? 'Móvil' : 'Escritorio';
  }
  function detectBrowser(){
    var ua = navigator.userAgent || '';
    if(/Edg\//.test(ua)) return 'Edge';
    if(/OPR\//.test(ua)) return 'Opera';
    if(/Chrome\//.test(ua) && !/Chromium/.test(ua)) return 'Chrome';
    if(/Firefox\//.test(ua)) return 'Firefox';
    if(/Safari\//.test(ua) && !/Chrome/.test(ua)) return 'Safari';
    return ua.slice(0, 120);
  }

  /* ------------------------------------------------------------
     REPORTE COMPLETO (2026-11-21): para no tener que volver a escribirle
     a la persona, el reporte de problema ahora pide de entrada tipo de
     problema, en que parte paso, que curso/leccion y, si quiere, una
     captura de pantalla y los datos tecnicos de su sesion con un solo
     check. Solo son datos TECNICOS Y NO SENSIBLES: nunca contrasenas,
     tokens, correos de terceros, nombre ni nada de pagos. */
  var REPORT_CATEGORIES = [
    'No carga o se queda en blanco',
    'No se escucha el audio',
    'Un ejercicio tiene un error o no deja responder',
    'El curso o las lecciones salen desordenados o faltan',
    'No puedo entrar a mi cuenta o a Miembros',
    'Pago o membresía',
    'Se ve mal en mi teléfono',
    'Otro'
  ];
  var REPORT_SECTIONS = [
    'Página de inicio', 'Cursos de la Academia', 'Gramática', 'Vocabulario', 'Listening', 'Speaking', 'Writing',
    'Lectura', 'Práctica mixta', 'Plan de estudio', 'Mi panel y progreso', 'Test de nivel', 'Artículos',
    'Clases particulares', 'Pagos y membresía', 'Otra parte'
  ];
  var SECTION_BY_PAGE = {
    'index.html':'Página de inicio', 'gramatica.html':'Gramática', 'vocabulario.html':'Vocabulario', 'listening.html':'Listening',
    'speaking.html':'Speaking', 'writing.html':'Writing', 'lectura.html':'Lectura', 'mixto.html':'Práctica mixta',
    'plan-estudio.html':'Plan de estudio', 'progreso.html':'Mi panel y progreso', 'miembros.html':'Mi panel y progreso',
    'practica.html':'Práctica mixta', 'practica-miembros.html':'Mi panel y progreso', 'test-de-nivel-de-ingles.html':'Test de nivel',
    'articulos.html':'Artículos', 'clases-particulares.html':'Clases particulares'
  };
  function guessSection(){
    var p = currentPage();
    if(SECTION_BY_PAGE[p]) return SECTION_BY_PAGE[p];
    if(/^articulo-/.test(p)) return 'Artículos';
    if(/academia|curso/i.test(p) || /academia|curso/i.test(location.pathname)) return 'Cursos de la Academia';
    return '';
  }

  /* Foto de la sesion (solo si la persona marca el check, que viene DESMARCADO): pagina, ejercicio en pantalla,
     version del sitio y datos tecnicos del dispositivo. El historial reciente (sesiones a medias y ultimas sesiones)
     se incluye UNICAMENTE cuando el problema es de un ejercicio o de un curso, que es donde ayuda al diagnostico. */
  var CATEGORIES_WITH_HISTORY = [REPORT_CATEGORIES[2], REPORT_CATEGORIES[3]];
  function collectSessionSnapshot(categoria){
    var s = {};
    function put(k, fn){ try{ var v = fn(); if(v !== undefined && v !== null && v !== '') s[k] = v; }catch(e){} }
    put('hora', function(){ return new Date().toISOString(); });
    put('zona_horaria', function(){ return Intl.DateTimeFormat().resolvedOptions().timeZone; });
    put('idioma', function(){ return navigator.language; });
    put('internet', function(){ return navigator.onLine === false ? 'sin conexión' : 'con conexión'; });
    put('red', function(){ var c = navigator.connection; return c ? ((c.effectiveType || '') + (c.saveData ? ' (ahorro de datos)' : '')) : null; });
    put('agente', function(){ return String(navigator.userAgent || '').slice(0, 300); });
    put('pantalla', function(){ return screen.width + 'x' + screen.height + ' @' + (window.devicePixelRatio || 1) + 'x'; });
    put('ventana', function(){ return window.innerWidth + 'x' + window.innerHeight + (window.matchMedia && window.matchMedia('(orientation: landscape)').matches ? ' horizontal' : ' vertical'); });
    put('app_instalada', function(){ return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; });
    put('url', function(){ return location.href.slice(0, 300); });
    put('titulo', function(){ return String(document.title || '').slice(0, 120); });
    put('viene_de', function(){ return document.referrer ? document.referrer.split('?')[0].slice(0, 200) : null; });
    put('archivos', function(){
      var out = [];
      Array.prototype.forEach.call(document.scripts, function(sc){
        var m = /([a-z-]+\.js)\?v=([0-9a-z]+)/i.exec(sc.src || '');
        if(m && /^(app|data|temas|backend|chatbot)\.js$/.test(m[1])) out.push(m[1] + '?v=' + m[2]);
      });
      return out.join(', ');
    });
    put('nivel', function(){ return (typeof getUserLevel === 'function') ? getUserLevel() : null; });
    put('almacenamiento', function(){
      try{ localStorage.setItem('__leo_t', '1'); localStorage.removeItem('__leo_t'); return 'ok'; }catch(e){ return 'bloqueado'; }
    });
    put('ejercicio', function(){
      var p = readPracticeContext();
      if(!p) return null;
      var q = document.querySelector('.session-card .practice-prompt, .practice-prompt, .vocab-word, .error-sentence');
      var txt = q ? String(q.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 140) : '';
      return { etiqueta: p.levelSkillText, avance: p.progressText, en_sesion: p.inSession, enunciado: txt || null };
    });
    var withHistory = CATEGORIES_WITH_HISTORY.indexOf(categoria) !== -1;
    if(withHistory) put('sesiones_a_medias', function(){
      var out = [];
      for(var i = 0; i < localStorage.length; i++){
        var k = localStorage.key(i) || '';
        if(k.indexOf('leo_inflight_') !== 0) continue;
        try{
          var d = JSON.parse(localStorage.getItem(k));
          out.push({ clave: k.replace(/@@u:[^_]+/, '').replace('leo_inflight_', ''), pregunta: d && d.idx != null ? d.idx + 1 : null, de: d && d.total != null ? d.total : null });
        }catch(e){}
        if(out.length >= 6) break;
      }
      return out.length ? out : null;
    });
    if(withHistory) put('ultimas_sesiones', function(){
      if(typeof loadProgress !== 'function') return null;
      var list = (loadProgress().sessions || []).slice(-6);
      return list.map(function(x){
        var res = x.results || [], ok = 0;
        res.forEach(function(r){ if(r && r.isCorrect === true) ok++; });
        return { habilidad: x.skill, nivel: x.level, fecha: x.date, respuestas: res.length, correctas: ok };
      });
    });
    var json = JSON.stringify(s);
    if(json.length > 6000){ delete s.ultimas_sesiones; delete s.agente; }
    return s;
  }

  /* Reduce la captura (los celulares sacan fotos pesadas) a un JPG liviano. */
  function compressImage(file){
    return new Promise(function(resolve){
      try{
        if(!file || !/^image\//.test(file.type || '')){ resolve(null); return; }
        var url = URL.createObjectURL(file), img = new Image();
        img.onload = function(){
          try{
            var max = 1400, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
            var k = Math.min(1, max / Math.max(w, h));
            var cv = document.createElement('canvas');
            cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
            cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
            URL.revokeObjectURL(url);
            cv.toBlob(function(b){ resolve(b && b.size <= 4 * 1024 * 1024 ? b : null); }, 'image/jpeg', 0.8);
          }catch(e){ resolve(null); }
        };
        img.onerror = function(){ URL.revokeObjectURL(url); resolve(null); };
        img.src = url;
      }catch(e){ resolve(null); }
    });
  }

  var lastReportImageFailed = false;

  function sendLeobotReport(type, message, contact, extra){
    return new Promise(function(resolve){
      (async function(){
        try{
          if(typeof LeoBackend === 'undefined' || !LeoBackend.isConfigured()){
            resolve(false);
            return;
          }
          var practice = readPracticeContext();
          var level = null;
          try{ level = (typeof getUserLevel === 'function') ? getUserLevel() : null; }catch(e){}
          var session = null, memberProfile = null;
          try{ session = await LeoBackend.getSession(); }catch(e){}
          if(session){
            try{ memberProfile = await LeoBackend.getMemberProfile(); }catch(e){}
          }
          var context = {
            page: currentPage(),
            level: level,
            is_member: !!(memberProfile && memberProfile.is_member),
            in_session: !!(practice && practice.inSession),
            practice_tag: practice ? practice.levelSkillText : null,
            practice_progress: practice ? practice.progressText : null,
            viewport: window.innerWidth + 'x' + window.innerHeight
          };
          /* Dato de contacto que escribió la persona (correo o teléfono).
             Va en la columna "email" (es texto libre, sin migración); si no
             escribió nada se usa el correo de su cuenta, si tiene sesión. */
          var contactClean = (contact || '').trim();
          if(contactClean) context.contact_type = contactClean.indexOf('@') !== -1 ? 'correo' : 'telefono';
          var imageBlob = null;
          lastReportImageFailed = false;
          if(extra){
            if(extra.categoria) context.categoria = extra.categoria;
            if(extra.seccion) context.seccion = extra.seccion;
            if(extra.detalle) context.detalle = extra.detalle;
            if(extra.incluirSesion) context.sesion = collectSessionSnapshot(extra.categoria);
            if(extra.imageFile){
              imageBlob = await compressImage(extra.imageFile);
              if(!imageBlob){ lastReportImageFailed = true; context.captura_error = 'no_se_pudo_leer_la_imagen'; }
            }
          }
          var res = await LeoBackend.submitLeobotReport({
            imageBlob: imageBlob,
            type: type,
            message: message,
            pageUrl: window.location.href,
            pageName: document.title,
            userId: (session && session.user) ? session.user.id : null,
            email: contactClean || ((session && session.user) ? session.user.email : null),
            browser: detectBrowser(),
            device: detectDevice(),
            context: context
          });
          if(res && res.imageFailed) lastReportImageFailed = true;
          resolve(!!(res && res.ok));
        }catch(e){
          resolve(false);
        }
      })();
    });
  }

  /* ============================================================
     CONTENIDO — árbol de nodos
     ============================================================ */
  var BASE_ROOT_OPTIONS = [
    { label:'¿Por dónde empiezo?', to:'start' },
    { label:'¿Qué es Riso AI?', to:'leoAi' },
    { label:'¿Qué nivel elijo?', to:'level' },
    { label:'¿Qué incluye Miembros?', to:'members' },
    { label:'¿Cuánto cuesta y cómo pago?', to:'pricing' },
    { label:'¿Qué puedo practicar?', to:'practice' },
    { label:'¿Cómo funciona mi progreso?', to:'progress' },
    { label:'Clases particulares con Leo', to:'privateClasses' },
    { label:'Ver artículos y videos', to:'articles' }
  ];

  /* Leo AI aparece después de responder en estas habilidades (ver
     leoAiDefaultLabel en app.js), así que en esas páginas la duda
     "¿Cómo uso Leo AI aquí?" va entre las primeras. */
  var LEO_AI_EXERCISE_OPT = { label:'¿Cómo uso Riso AI aquí?', to:'leoAi' };

  var PAGE_EXTRA_ROOT = {
    'index.html': [
      { label:'¿Qué es Riso AI?', to:'leoAi' },
      { label:'¿Cuánto cuesta y cómo pago?', to:'pricing' }
    ],
    'speaking.html': [
      { label:'¿Cómo funciona Speaking?', to:'practice_speaking' },
      { label:'No escucho el audio', to:'audioIssue' }
    ],
    'listening.html': [
      { label:'¿Cómo funciona Listening?', to:'practice_listening' },
      LEO_AI_EXERCISE_OPT,
      { label:'No escucho el audio', to:'audioIssue' }
    ],
    'writing.html': [
      { label:'¿Cómo funciona Writing?', to:'practice_writing' },
      LEO_AI_EXERCISE_OPT
    ],
    'gramatica.html': [
      { label:'¿Cómo funciona Gramática?', to:'practice_grammar' },
      LEO_AI_EXERCISE_OPT
    ],
    'vocabulario.html': [
      { label:'¿Cómo funciona Vocabulario?', to:'practice_vocab' },
      LEO_AI_EXERCISE_OPT
    ],
    'lectura.html': [
      { label:'¿Cómo funciona Lectura?', to:'practice_reading' },
      LEO_AI_EXERCISE_OPT
    ],
    'mixto.html': [
      LEO_AI_EXERCISE_OPT
    ],
    'progreso.html': [
      { label:'¿Qué es Tu diagnóstico?', to:'diagnosis' },
      { label:'¿Qué es "Hoy te conviene"?', to:'todayPick' },
      { label:'¿Cómo funciona la racha?', to:'streakInfo' }
    ],
    'miembros.html': [
      { label:'¿Qué hago hoy?', to:'todayPick' },
      { label:'¿Qué es Riso AI?', to:'leoAi' },
      { label:'¿Cómo continúo mi sesión?', to:'continueSession' },
      { label:'¿Cómo cambio de nivel?', to:'changeLevel' }
    ],
    'plan-estudio.html': [
      { label:'¿Cómo funciona mi plan?', to:'planInfo' }
    ],
    'errores.html': [
      { label:'¿Cómo funciona el Repaso personal?', to:'mistakesInfo' },
      { label:'¿Qué es Riso AI?', to:'leoAi' }
    ],
    'articulos.html': [
      { label:'¿Cómo busco un tema?', to:'searchArticles' },
      { label:'Quiero ver videos', to:'videos' },
      { label:'Redes sociales', to:'social' }
    ],
    'practica.html': [
      { label:'¿Qué nivel elijo?', to:'level' },
      { label:'¿Qué es el Reto diario?', to:'dailyChallenge' },
      { label:'¿Qué es Riso AI?', to:'leoAi' }
    ]
  };

  /* Todas las opciones de FAQ posibles para esta página (sin límite),
     ya combinadas con las genéricas y sin duplicados. faq/faqMore de
     abajo son quienes deciden cuántas mostrar de una vez. */
  function faqOptionsAll(){
    var extra = PAGE_EXTRA_ROOT[currentPage()] || [];
    var combined = extra.concat(BASE_ROOT_OPTIONS);
    var seen = {};
    var out = [];
    for(var i=0;i<combined.length;i++){
      var o = combined[i];
      if(seen[o.label]) continue;
      seen[o.label] = true;
      out.push(o);
    }
    return out;
  }
  var FAQ_PRIMARY_COUNT = 4;

  /* Frase extra para las habilidades donde aparece el botón de Leo AI
     después de responder (solo miembros verificados, ver app.js). */
  function leoAiExerciseNote(){
    return isMember()
      ? '<br><br>Como miembro, después de responder puedes tocar "Explícame por qué" y Riso AI te lo explica a tu medida.'
      : '<br><br>Los miembros además pueden pedirle a Riso AI que les explique cada respuesta.';
  }

  var NODES = {
    root: {
      text: function(){
        var name = localName();
        var hola = name ? ('¡Hola, ' + escapeHtmlLite(name) + '! 👋') : '¡Hola! Soy Riso AI 👋';
        return hola + ' Escríbeme lo que necesites: la academia, tu cuenta, los pagos o una duda de inglés. También puedes tocar una opción.';
      },
      options: function(){
        var opts = [];
        if(risoActivo()) opts.push({ label:'Tengo una duda de inglés', fn:function(){ window.RisoAcademia.abrir(); } });
        if(!isMember()) opts.push({ label:'¿Qué es Inglés con Leo?', to:'aboutSite' });
        if(hasSession()) opts.push({ label:'¿Qué practico hoy?', enviar:'¿Qué practico hoy?' });   // Riso usa tu perfil real (riso/riso-guia.js)
        if(isMember()) opts.push({ label:'Repasar mis errores', enviar:'Repasar mis errores' });   // 5 errores guardados de verdad (riso/riso-repaso.js)
        opts.push(
          { label:'Practicar una conversación', enviar:'Practicar conversación' },
          { label:'Explícame esta página', to:'explainPage' },
          { label:'Todo lo que hay en el sitio', enviar:'Todo lo que hay en el sitio' },
          { label:'Tengo una duda', to:'faq' },
          { label:'Reportar un problema', to:'reportBug' }
        );
        opts.push({ label:'Contactar / Otra duda', to:'contact' });
        return opts;
      }
    },

    /* Fase 4: orientación sobre la academia con datos que no cambian (sin cifras que puedan quedar viejas). Sin IA. */
    academiaGuia: {
      text:'En la academia aprendes con cursos cortos del Profe Leo, organizados por etapas: de presentarte y hablar de ti hasta sostener una conversación sencilla. Empieza por TO BE: con una cuenta gratis lo haces completo, con su evaluación e insignia. Cada curso tiene lecciones, práctica corregida y una evaluación con insignia.',
      options:[
        { label:'Ver la academia →', href:'academia.html' },
        { label:'¿Qué significa una insignia?', to:'insigniaInfo' },
        { label:'¿Qué incluye la membresía?', to:'members' }
      ]
    },
    insigniaInfo: {
      /* 7 dic 2026: con las constancias publicadas (PUBLICAR_24) esta respuesta ya no podía decir solo «insignia». */
      text:'Al aprobar la evaluación de un curso de la academia ganas su insignia y puedes descargar una constancia de finalización en PDF, con tu nombre, el curso, tu puntaje y un código para verificarla. Es privada hasta que decidas compartirla. No es una certificación oficial de nivel como TOEFL, IELTS o Cambridge: muestra que terminaste ese curso en Inglés con Leo. Con la cuenta gratis también la obtienes al aprobar TO BE o Pasado simple.',
      options:[
        { label:'Mis constancias →', href:'constancia.html' },
        { label:'Ver la academia →', href:'academia.html' },
        { label:'Volver', to:'academiaGuia' }
      ]
    },
    /* 7 dic 2026: evaluaciones de la Academia (batería 11). Datos del servidor: 15 preguntas, 80 %, 3 intentos al día. */
    evaluacionInfo: {
      text:'Cada curso de la academia termina con una evaluación de 15 preguntas de sus temas; para aprobarla necesitas 80 %. Si no la apruebas, no pierdes nada de lo que ya avanzaste: tus lecciones siguen completadas. Puedes intentarla hasta 3 veces al día, y antes puedes hacer una práctica de examen sin nota. Al terminar ves por tema qué te conviene repasar, las preguntas que fallaste con la respuesta correcta y un enlace a la lección de cada tema. Al aprobar ganas la insignia y una constancia de finalización (no es una certificación oficial).',
      options:[
        { label:'Ver la academia →', href:'academia.html' },
        { label:'¿Qué es la constancia?', to:'insigniaInfo' },
        { label:'Volver', to:'academiaGuia' }
      ]
    },
    /* 7 dic 2026: Mis palabras (palabras.html, solo miembros). */
    misPalabras: {
      text: function(){
        return isMember()
          ? 'Mis palabras es tu vocabulario personal. En los ejercicios de vocabulario, después de responder, toca «Guardar en Mis palabras». Ahí las repasas con tarjetas: las que recuerdas vuelven cada vez más espaciadas (1, 3, 7, 14 y 30 días) hasta quedar aprendidas, y las que olvidas vuelven al día siguiente. También aparecen las palabras que fallaste en la práctica.'
          : 'Mis palabras es parte de la membresía: guardas las palabras que quieras y el sistema te las repasa con tarjetas justo antes de que se te olviden (a 1, 3, 7, 14 y 30 días). Mientras tanto, con la práctica gratis puedes practicar vocabulario cada día.';
      },
      options: function(){
        return isMember() ? [{ label:'Ir a Mis palabras →', href:'palabras.html' }, { label:'Practicar vocabulario →', href:'vocabulario.html' }]
          : [{ label:'Practicar vocabulario gratis →', href:'practica.html?skill=vocabulary' }, { label:'¿Qué incluye la membresía?', to:'members' }];
      }
    },
    explainPage: {
      text: buildExplainText,
      options: function(){
        var ctx = pageContextFor(currentPage());
        var opts = [];
        if(ctx && ctx.cta) opts.push(ctx.cta);
        opts.push({ label:'¿Qué es Inglés con Leo?', to:'aboutSite' }, { label:'¿Por dónde empiezo?', to:'start' });
        return opts;
      }
    },

    /* Qué es Inglés con Leo (dic 2026): la presentación del sitio y a dónde ir según la cuenta. */
    aboutSite: {
      text: function(){
        var plan = accountPlan();
        var base = 'Inglés con Leo es una academia online para aprender inglés explicado en español, creada por el Profe Leo. Su lema es «Inglés sin miedo»: explicaciones sencillas, ejemplos que de verdad vas a usar y práctica corta todos los días.<br><br>Aquí puedes:<br>• Practicar gratis gramática, vocabulario, listening, speaking y writing, con la corrección del Profe Leo en cada respuesta.<br>• Seguir los cursos de la academia, paso a paso, con evaluación e insignia.<br>• Leer las guías de Aprende inglés y hacer el test de nivel.<br>• Preguntarme a mí, Riso AI, lo que necesites.';
        if(plan === 'miembro') return base + '<br><br>Como miembro tienes todo: todos los cursos de la Academia, práctica sin límite, Riso AI y preparación de exámenes.';
        if(plan === 'visitante') return base + '<br><br>Puedes empezar ya, sin cuenta. Con una cuenta gratis guardas tu progreso y tienes completos los cursos TO BE y Pasado simple.';
        return base + '<br><br>Con tu cuenta gratis tienes completos los cursos TO BE y Pasado simple y tu progreso guardado. La membresía desbloquea el resto.';
      },
      options: function(){
        var plan = accountPlan();
        if(plan === 'miembro') return [{ label:'Ir a mi panel →', href:'miembros.html' }, { label:'Ir a la academia →', href:'academia.html' }, { label:'Practicar →', href:'practica-miembros.html' }];
        if(plan === 'visitante') return [{ label:'Practicar gratis →', href:'practica.html' }, { label:'Hacer el test de nivel →', href:'test-de-nivel-de-ingles.html' }, { label:'Ver los cursos →', href:'academia-de-ingles.html' }, { label:'Crear mi cuenta gratis →', href:'miembros.html' }];
        return [{ label:'Practicar →', href:'practica.html' }, { label:'Mis cursos →', href:'academia.html' }, { label:'Hacer el test de nivel →', href:'test-de-nivel-de-ingles.html' }];
      }
    },

    /* Metas: a qué contenido del sitio ir según para qué quiere aprender inglés. */
    goalWork: {
      text:'Para usar el inglés en el trabajo, el Profe Leo tiene guías prácticas con frases reales: entrevistas, reuniones y correos. Empieza por la que más necesites ahora.',
      options:[
        { label:'Entrevista de trabajo en inglés →', href:'articulo-entrevista-trabajo-ingles.html' },
        { label:'Reuniones de trabajo →', href:'articulo-ingles-reuniones-de-trabajo.html' },
        { label:'Correo formal en inglés →', href:'articulo-correo-formal-en-ingles.html' },
        { label:'Preséntate: Tell me about yourself →', href:'articulo-tell-me-about-yourself-ingles.html' }
      ]
    },
    goalTravel: {
      text:'Para viajar, lo que más te sirve son las frases de cada situación: el aeropuerto, el hotel y el restaurante. Las guías tienen audios para escuchar cómo se dicen.',
      options:[
        { label:'Inglés en el aeropuerto →', href:'articulo-ingles-aeropuerto.html' },
        { label:'Problemas en el hotel →', href:'articulo-problemas-hotel-ingles.html' },
        { label:'Inglés en el restaurante →', href:'articulo-ingles-restaurante.html' },
        { label:'Preguntas de migración →', href:'articulo-preguntas-migracion-ingles.html' }
      ]
    },
    goalTalk: {
      text:'Para animarte a hablar, practica poco pero todos los días: preguntas y respuestas para conversar, la pronunciación de los sonidos difíciles y Speaking, donde te grabas y te comparas con el audio.',
      options:[
        { label:'Preguntas y respuestas para conversar →', href:'articulo-preguntas-respuestas-conversar-ingles.html' },
        { label:'Pronunciación en inglés →', href:'articulo-pronunciacion-ingles.html' },
        { label:'Practicar Speaking →', href:'speaking.html' }
      ]
    },

    faq: {
      text:'¿Qué duda tienes?',
      options: function(){
        var all = faqOptionsAll();
        var primary = all.slice(0, FAQ_PRIMARY_COUNT);
        if(all.length > FAQ_PRIMARY_COUNT) primary.push({ label:'Más opciones', to:'faqMore' });
        return primary;
      }
    },
    faqMore: {
      text:'Más temas:',
      options: function(){ return faqOptionsAll().slice(FAQ_PRIMARY_COUNT); }
    },

    /* Fase 5: orientación de primeros pasos para cuentas nuevas. Son respuestas fijas: no usan IA ni gastan cuota. */
    primerosPasos: {
      text:'¡Hola! Soy Riso AI. Te ayudo a ubicarte en Inglés con Leo. ¿Qué quieres hacer primero?',
      options:[
        { label:'¿Con qué curso empiezo?', to:'pasoCurso' },
        { label:'Hacer mi primera práctica', to:'pasoPractica' },
        { label:'¿Dónde están las clases?', to:'pasoClases' },
        { label:'¿Cómo sigo aprendiendo?', to:'pasoSeguir' },
        { label:'¿Dónde veo mi progreso?', to:'pasoProgreso' }
      ]
    },
    pasoCurso: {
      text:'Empieza por el curso TO BE de la academia: am, is y are son la base para presentarte y hablar de ti. Son lecciones cortas con el Profe Leo y la primera tiene la voz del Profe Leo.',
      options:[
        { label:'Ir al curso TO BE →', href:'academia.html#/curso/to-be' },
        { label:'Ver toda la ruta de cursos', to:'academiaGuia' },
        { label:'Volver', to:'primerosPasos' }
      ]
    },
    pasoPractica: {
      text:'Elige tu nivel y una habilidad, y haz una sesión corta. Cada respuesta trae la corrección del Profe Leo. Si no sabes tu nivel, el test gratis te lo dice en unos minutos.',
      options:[
        { label:'Practicar ahora →', href:'practica.html' },
        { label:'Hacer el test de nivel →', href:'test-de-nivel-de-ingles.html' },
        { label:'Volver', to:'primerosPasos' }
      ]
    },
    pasoClases: {
      text:'Las clases del Profe Leo están en dos lugares: la academia, con cursos por lecciones, y Aprende inglés, con explicaciones de cada tema y ejercicios al final.',
      options:[
        { label:'Abrir la academia →', href:'academia.html' },
        { label:'Abrir Aprende inglés →', href:'articulos.html' },
        { label:'Volver', to:'primerosPasos' }
      ]
    },
    pasoSeguir: {
      text:'Vuelve un rato cada día: en Inicio te espera tu práctica de hoy y cada error que guardas se repasa después. Poco y seguido funciona mejor que mucho de golpe.',
      options:[
        { label:'Ir a Inicio →', href:'miembros.html' },
        { label:'¿Cómo estudio mejor?', to:'studyTips' },
        { label:'Volver', to:'primerosPasos' }
      ]
    },
    pasoProgreso: {
      text:'En Inicio ves tu racha y lo que llevas hecho. En la academia, cada curso muestra tus lecciones completadas y tus insignias. Como miembro, además tienes la página Progreso con tus estadísticas.',
      options:[
        { label:'Ir a Inicio →', href:'miembros.html' },
        { label:'Volver', to:'primerosPasos' }
      ]
    },

    start: {
      text:'Te recomiendo dos pasos: primero haz el test de nivel (o elige tu nivel si ya lo sabes), y luego haz una sesión corta de Gramática o Vocabulario para agarrar el ritmo. No necesitas registrarte para probar.',
      options:[
        { label:'Practicar gratis →', href:'practica.html' },
        { label:'Hacer el test de nivel →', href:'test-de-nivel-de-ingles.html' },
        { label:'Quiero seguir un curso', to:'academiaGuia' },
        { label:'Guíame paso a paso', to:'primerosPasos' },
        { label:'¿Cómo estudio mejor?', to:'studyTips' }
      ]
    },

    level: {
      text:'Depende de tu experiencia actual:<br><br><strong>Principiante (A0)</strong>: si nunca has estudiado inglés.<br><strong style="color:var(--green)">Fácil (A1–A2)</strong>: si estás empezando o usas frases sencillas.<br><strong style="color:var(--amber)">Medio (B1–B2)</strong>: si ya entiendes bastante y quieres expresarte mejor.<br><strong style="color:var(--coral)">Avanzado (B2+)</strong>: para trabajar matices, precisión y estructuras más complejas.<br><br>Si no estás seguro, el test de nivel gratis te lo dice en pocos minutos. Puedes cambiar de nivel cuando quieras.',
      options:[
        { label:'Hacer el test de nivel →', href:'test-de-nivel-de-ingles.html' },
        { label:'Ver práctica →', href:'practica.html' }
      ]
    },

    changeLevel: {
      text:'Dentro de tu panel de Miembros, en la tarjeta "Nivel actual" hay un botón "Ajustar nivel" que te deja cambiarlo cuando quieras. También puedes elegir el nivel al empezar cada práctica.',
      options: function(){ return [membersCta()]; }
    },

    practice: {
      text:'Puedes practicar 5 habilidades (Gramática, Vocabulario, Listening, Writing y Speaking), más Lectura, Mixto y el juego English Rush. Los miembros también tienen el Reto diario, clases interactivas y preparación para TOEFL, IELTS, TOEIC y Cambridge. ¿Sobre cuál quieres saber más?',
      options:[
        { label:'Gramática', to:'practice_grammar' },
        { label:'Vocabulario', to:'practice_vocab' },
        { label:'Listening', to:'practice_listening' },
        { label:'Writing', to:'practice_writing' },
        { label:'Speaking', to:'practice_speaking' },
        { label:'Lectura', to:'practice_reading' },
        { label:'Exámenes (TOEFL, IELTS...)', to:'exams' },
        { label:'Jugar English Rush →', href:'juego.html' }
      ]
    },

    practice_grammar: {
      text: function(){
        return 'Gramática son ejercicios cortos: eliges o completas una respuesta y te explico por qué es correcta, siempre con ejemplos reales, no solo "bien" o "mal".' + leoAiExerciseNote();
      },
      options:[
        { label:'Practicar Gramática →', href:'gramatica.html' }
      ]
    },

    practice_vocab: {
      text: function(){
        return 'En Vocabulario ves cada palabra con su traducción y dos ejemplos de uso real, no solo "palabra = traducción". Así entiendes cómo se usa, no solo qué significa.' + leoAiExerciseNote();
      },
      options:[
        { label:'Practicar Vocabulario →', href:'vocabulario.html' }
      ]
    },

    practice_listening: {
      text: function(){
        return 'Escuchas un audio corto (algunos son conversaciones con dos voces) y respondes una pregunta sobre lo que entendiste. Después te muestro la transcripción y la traducción para que compares.' + leoAiExerciseNote();
      },
      options:[
        { label:'Practicar Listening →', href:'listening.html' }
      ]
    },

    practice_reading: {
      text: function(){
        return 'En Lectura lees un texto corto y respondes preguntas sobre lo que entendiste. Es ideal para ganar vocabulario en contexto.' + (isMember() ? leoAiExerciseNote() : '<br><br>Lectura es parte de la membresía. Mientras, en la práctica gratis tienes gramática, vocabulario, listening, speaking y writing.');
      },
      options: function(){
        return isMember() ? [{ label:'Practicar Lectura →', href:'lectura.html' }] : [{ label:'Practicar gratis →', href:'practica.html' }, { label:'¿Qué incluye la membresía?', to:'members' }];
      }
    },

    practice_writing: {
      text: function(){
        return isMember()
          ? 'Escribes una frase en inglés y la revisas con "Revisar mi frase", que te dice si vas bien encaminado o qué ajustar, con un ejemplo. Además, como miembro tienes "Revisar mi frase con Riso AI": una revisión con IA de tu frase y un consejo concreto para mejorarla.'
          : 'Escribes una frase en inglés y la revisas con "Revisar mi frase", que te dice si vas bien encaminado o qué ajustar, con un ejemplo. Los miembros también pueden pedirle a Riso AI una revisión con IA de su frase.';
      },
      options:[
        { label:'Practicar Writing →', href:'writing.html' }
      ]
    },

    practice_speaking: {
      text:'Escuchas la pronunciación correcta, te grabas diciendo la misma frase y comparas ambos audios. No inventamos un puntaje de pronunciación: la idea es que te escuches y compares tú mismo.',
      options:[
        { label:'Practicar Speaking →', href:'speaking.html' }
      ]
    },

    exams: {
      text:'Para miembros hay preparación específica para TOEFL, IELTS, TOEIC y Cambridge (B1 Preliminary, B2 First y C1 Advanced), con ejercicios en el formato real de cada examen.',
      options: function(){
        return isMember()
          ? [{ label:'TOEFL →', href:'toefl.html' }, { label:'IELTS →', href:'ielts.html' }, { label:'TOEIC →', href:'toeic.html' }, { label:'Cambridge →', href:'cambridge.html' }]
          : [membersCta(), { label:'Leer sobre el TOEFL →', href:'articulo-examen-toefl.html' }];
      }
    },

    leoAi: {
      text: function(){
        return isMember()
          ? 'Soy Riso AI, el asistente de Inglés con Leo, y como miembro tienes todas mis capacidades de inteligencia artificial. Me encuentras así:<br><br>• En tu Inicio: «Pregúntale a Riso AI», para tus dudas de inglés.<br>• Después de responder en Gramática, Vocabulario, Listening, Lectura, Mixto o el Plan: "Explícame por qué".<br>• En Writing: "Revisar mi frase con Riso AI".<br>• Al terminar una sesión: "Analizar mi sesión con Riso AI".<br>• En Mis errores: "Analizar mis errores con Riso AI".<br>• En Mi progreso: "Explícame mi progreso".<br><br>Riso AI nunca cambia tu nota ni tu progreso: solo te explica. Si algún día dice "no disponible", intenta de nuevo en un momento.'
          : 'Soy Riso AI, el asistente de Inglés con Leo, y puedes usarme gratis: te oriento en la academia y respondo dudas de inglés (tiempos verbales, verbos, vocabulario, pronunciación, números, horas y fechas) con respuestas revisadas por el Profe Leo. Con una cuenta gratis, además, te explico con inteligencia artificial hasta ' + explicacionesGratis() + ' errores al día en tu práctica.<br><br>Con la membresía tienes todas mis capacidades de inteligencia artificial: te explico cada error de tus ejercicios, reviso tus frases de Writing, analizo tus sesiones y tus errores, y respondo dudas más avanzadas con explicaciones personalizadas.';
      },
      options: function(){
        return isMember()
          ? [{ label:'Ir a practicar →', href:'practica-miembros.html' }, { label:'Ver mi progreso →', href:'progreso.html' }]
          : [{ label:'Conoce Riso AI →', href:'miembros.html#leo-ai' }, { label:'¿Cuánto cuesta y cómo pago?', to:'pricing' }];
      }
    },

    progress: {
      text: function(){
        return isMember()
          ? 'Tu progreso se guarda en tu cuenta y lo ves desde cualquier dispositivo. En Mi progreso tienes un resumen, "Hoy te conviene" (lo que más te sirve practicar hoy), Tu diagnóstico (en qué vas bien y qué reforzar), tus habilidades, los temas a reforzar y tu resumen de la semana.'
          : 'Si practicas sin cuenta, tu progreso se guarda en este navegador. Con una cuenta gratis se guardan tu progreso y tu racha. Los miembros además tienen Tu diagnóstico, que les dice en qué van bien y qué reforzar, y Riso AI para explicarles su progreso.';
      },
      options: function(){
        var opts = [{ label:'Ver mi progreso →', href:'progreso.html' }, { label:'¿Qué es Tu diagnóstico?', to:'diagnosis' }];
        if(!isMember()) opts.push(membersCta());
        return opts;
      }
    },

    diagnosis: {
      text:'Tu diagnóstico mira tus respuestas reales y te dice tu fortaleza, tu punto a reforzar y cómo va cada habilidad y tema (Dominado, Mejorando, Vas bien, En práctica o Necesita refuerzo). Necesita unas cuantas respuestas para empezar: antes de eso verás "Todavía estamos conociendo tu progreso". Con "Explícame mi progreso", Riso AI te lo explica en palabras simples.',
      options: function(){
        return isMember()
          ? [{ label:'Ver mi diagnóstico →', href:'progreso.html#diagnostico' }, { label:'¿Qué es "Hoy te conviene"?', to:'todayPick' }]
          : [membersCta()];
      }
    },

    todayPick: {
      text:'"Hoy te conviene" es la práctica que más te sirve hoy, elegida por tu diagnóstico: repasar errores que se acumularon, reforzar tu punto débil, consolidar algo que estás por dominar o hacer tu Plan de estudio. La ves arriba en tu panel y en Mi progreso, y empieza con un solo clic.',
      options: function(){
        return isMember()
          ? [{ label:'Ir a mi panel →', href:'miembros.html' }, { label:'Ir a mi plan →', href:'plan-estudio.html' }]
          : [membersCta()];
      }
    },

    streakInfo: {
      text:'Tu racha cuenta días seguidos practicando. Si un día se te pasa, tienes un "freeze" automático que perdona UN día sin cortar la racha (se marca con ❄️). Si se te pasa un segundo día seguido, ahí sí se corta.',
      options: function(){ return [{ label:'Ver mi progreso →', href:'progreso.html' }]; }
    },

    planInfo: {
      text:'El Plan de estudio elige por ti una práctica corta cada día, combinando tu nivel, tu progreso, tus errores recientes y tu punto débil del diagnóstico (lo verás como "Refuerzo: tema"). Tú solo eliges cuánto tiempo tienes (5 a 25 min).',
      options:[
        { label:'Ir a mi plan →', href:'plan-estudio.html' }
      ]
    },

    mistakesInfo: {
      text:'Mis errores junta los ejercicios que fallaste y los ordena por prioridad. Con 2 aciertos seguidos un error pasa a "recuperado" y con 4 a "dominado"; si vuelves a fallarlo, empieza de nuevo. En esa página tienes una sesión de repaso lista para empezar, y Riso AI puede analizar qué patrón se repite en tus errores.',
      options:[
        { label:'Hacer un repaso rápido →', href:'errores.html?modo=rapido' },
        { label:'Ver mis errores →', href:'errores.html' }
      ]
    },

    dailyChallenge: {
      text: function(){
        return isMember()
          ? 'El Reto diario son 5 ejercicios rápidos, distintos cada vez. Está en tu panel de Miembros y es la forma más fácil de no cortar tu racha.'
          : 'El Reto diario son 5 ejercicios rápidos mezclados para no cortar tu racha. Es una función exclusiva para miembros: con la membresía lo tienes en tu panel, además de práctica sin límite diario. Mientras tanto, tienes tus ejercicios gratis de cada día en Practicar.';
      },
      options: function(){
        return isMember()
          ? [{ label:'Hacer el reto →', href:'miembros.html' }]
          : [membersCta(), { label:'¿Cuánto cuesta y cómo pago?', to:'pricing' }, { label:'Practicar gratis', href:'practica.html' }];
      }
    },

    members: {
      /* 7 dic 2026: beneficios agrupados en 4 ideas (antes era una lista larga) e incluye lo nuevo: constancias, conversaciones
         guiadas, Mis palabras e inglés para el trabajo. Sin cantidades fijas de cursos. */
      text: function(){
        var cuatro = 'Aprendes con todos los cursos de la Academia del Profe Leo, con evaluaciones, insignias y una constancia descargable al aprobar cada uno (es de finalización, no una certificación oficial). ' +
          'Practicas sin límite gramática, vocabulario, listening, speaking y writing, y conversaciones guiadas donde Riso AI te corrige en español. ' +
          'Recuerdas lo que aprendes: el sistema repasa tus errores y tus palabras en el momento justo, con repetición espaciada. ' +
          'Y avanzas hacia tu meta con un plan según tus puntos débiles, tu progreso guardado, inglés para el trabajo y preparación de exámenes como TOEFL, IELTS, TOEIC y Cambridge.';
        return isMember()
          ? 'Ya eres miembro, así que tienes todo esto. ' + cuatro + ' Si no sabes por dónde empezar, pregúntame «¿qué practico hoy?» y te digo lo que más te conviene.'
          : 'Con la membresía tienes una academia que se adapta a ti. ' + cuatro + ' Cuesta $2 USD al mes o $20 USD al año.';
      },
      options: function(){
        var opts = [membersCta()];
        if(!isMember()) opts.push({ label:'¿Cuánto cuesta y cómo pago?', to:'pricing' }, { label:'Practicar gratis primero', href:'practica.html' });
        return opts;
      }
    },

    /* ---------- Chat abierto (dic 2026): respuestas oficiales nuevas, sin IA. Fuente: app.html, academia-data.js,
       app.js (límites), eliminar-cuenta.html, miembros.html (acceso) y las decisiones de Leo en el DEVLOG. ---------- */
    app: {
      text: function(){
        if(appMode()) return 'Ya estás usando la app de Inglés con Leo. 🎉 No tienes que actualizarla: cada mejora llega sola la próxima vez que la abres, y tu progreso es el mismo que en la web.';
        var pasos = {
          android:'En Android (Chrome): abre inglesconleo.com, toca el menú de los tres puntos (arriba a la derecha), elige «Instalar app» o «Agregar a la pantalla principal» y confirma.',
          ios:'En iPhone (Safari): abre inglesconleo.com, toca el botón Compartir (el cuadrado con una flecha hacia arriba), elige «Agregar a inicio» y toca «Agregar».',
          pc:'En la computadora (Chrome o Edge): abre inglesconleo.com y busca la opción «Instalar» en la barra de direcciones o en el menú del navegador. En el celular, la guía te muestra los pasos de Android y de iPhone.'
        }[deviceKind()];
        return 'La versión para Google Play está en proceso. Mientras tanto, puedes instalar la academia como app desde tu navegador: es gratis, tarda segundos y tendrás el ícono en tu pantalla, con tu misma cuenta y tu mismo progreso.<br><br>' + pasos;
      },
      options: function(){
        return appMode() ? [{ label:'Ir a practicar →', href:'practica.html' }] : [{ label:'Ver la guía de instalación →', href:'app.html' }, { label:'¿Qué es gratis?', to:'free' }];
      }
    },

    signup: {
      text:'Crear tu cuenta es gratis y no pide tarjeta. En la página de Miembros puedes registrarte con tu correo o con «Continuar con Google». Si te pide confirmar el correo, revisa tu bandeja de entrada y también la carpeta de spam.<br><br>Con tu cuenta gratis se guardan tu progreso y tu racha, y tienes completos los cursos TO BE y Pasado simple, con su evaluación e insignia.',
      options: function(){
        return accountPlan() === 'visitante'
          ? [{ label:'Crear mi cuenta gratis →', href:'miembros.html' }, { label:'¿Qué es gratis?', to:'free' }]
          : [{ label:'Ya tengo cuenta: ir a mi panel →', href:'miembros.html' }];
      }
    },

    access: {
      text:'Para entrar, ve a Miembros e inicia sesión con el mismo método con el que creaste tu cuenta: correo y contraseña, o «Continuar con Google».<br><br>Si olvidaste tu contraseña, toca «¿Olvidaste tu contraseña?» y te llega un correo para crear una nueva. A veces tarda unos minutos o cae en spam. Si aun así no puedes entrar, cuéntale a Soporte qué ves. Nunca escribas tu contraseña en este chat.',
      options:[
        { label:'Ir a iniciar sesión →', href:'miembros.html' },
        { label:'Hablar con Soporte', to:'contact' }
      ]
    },

    deleteAccount: {
      text:'Puedes pedir que se elimine tu cuenta desde la página «Eliminar mi cuenta» (también la encuentras en tu Perfil). La solicitud se procesa en un máximo de 7 días.<br><br>Ojo: eliminar la cuenta no es lo mismo que cancelar la membresía. Si solo quieres dejar de pagar, basta con cancelar.',
      options:[
        { label:'Eliminar mi cuenta →', href:'eliminar-cuenta.html' },
        { label:'Solo quiero cancelar', to:'cancel' }
      ]
    },

    free: {
      text: function(){
        var l = dailyLimits();
        var practica = l
          ? 'Sin cuenta puedes practicar ' + l.guest + ' ejercicios por día. Con una cuenta gratis (no pide tarjeta) son ' + l.free + ' por día'
          : 'Sin cuenta puedes practicar unos ejercicios por día. Con una cuenta gratis (no pide tarjeta) tienes más';
        var base = 'Sí, hay bastante gratis. ' + practica + ', se guardan tu progreso y tu racha, tienes completos los cursos TO BE y Pasado simple, con su evaluación e insignia, y Riso AI te explica hasta ' + explicacionesGratis() + ' errores al día. Además, las guías de Aprende inglés son libres para todos.';
        return isMember() ? 'Como miembro ya tienes todo: práctica sin límite y la academia completa. Para quien empieza: ' + base.charAt(0).toLowerCase() + base.slice(1) : base + '<br><br>La membresía desbloquea el resto: los demás cursos, práctica sin límite y Riso AI.';
      },
      options: function(){
        if(isMember()) return [{ label:'Ir a mi panel →', href:'miembros.html' }];
        return accountPlan() === 'visitante'
          ? [{ label:'Practicar gratis →', href:'practica.html' }, { label:'Crear mi cuenta gratis →', href:'miembros.html' }, { label:'¿Qué incluye la membresía?', to:'members' }]
          : [{ label:'Practicar →', href:'practica.html' }, { label:'Mis cursos →', href:'academia.html' }, { label:'¿Qué incluye la membresía?', to:'members' }];
      }
    },

    limits: {
      text: function(){
        if(isMember()) return 'Como miembro practicas sin límite diario. Si algo te bloquea la práctica, no debería pasar: repórtalo y lo revisamos.';
        var l = dailyLimits();
        var cifras = l ? 'Sin cuenta puedes hacer ' + l.guest + ' ejercicios por día y con una cuenta gratis, ' + l.free + '. ' : 'La práctica gratis tiene un límite de ejercicios por día. ';
        return cifras + 'El contador se renueva cada día. Mientras tanto, puedes leer las guías de Aprende inglés, que no tienen límite. Los miembros practican sin límite.';
      },
      options: function(){
        return accountPlan() === 'visitante'
          ? [{ label:'Crear mi cuenta gratis →', href:'miembros.html' }, { label:'Leer las guías →', href:'articulos.html' }, { label:'¿Qué incluye la membresía?', to:'members' }]
          : [{ label:'Leer las guías →', href:'articulos.html' }, { label:'¿Qué incluye la membresía?', to:'members' }];
      }
    },

    safe: {
      text:'Sí. Los pagos los procesan plataformas de pago reconocidas (Stripe para tarjeta, PayPal y Mercado Pago): los datos de tu tarjeta los maneja directamente esa plataforma, no Inglés con Leo.',
      options:[
        { label:'¿Cuánto cuesta y cómo pago?', to:'pricing' }
      ]
    },

    schedule: {
      text:'No hay horarios: la academia y la práctica están abiertas siempre y avanzas a tu ritmo, desde el celular o la computadora. Si sales a mitad de una práctica, sigues donde te quedaste. Las clases particulares en vivo con Leo se coordinan aparte.',
      options:[
        { label:'Ver los cursos →', href:'academia-de-ingles.html' },
        { label:'Clases particulares', to:'privateClasses' }
      ]
    },

    howLong: {
      text:'Depende de tu punto de partida y de cuánto practiques. Lo que más ayuda es practicar poco pero todos los días. En esta guía te explicamos tiempos realistas por nivel.',
      options:[
        { label:'¿Cuánto tiempo se tarda? →', href:'articulo-cuanto-tiempo-aprender-ingles.html' },
        { label:'¿Por dónde empiezo?', to:'start' }
      ]
    },

    onlyEnglish: {
      text:'Inglés con Leo enseña solo inglés, explicado en español. Si quieres, te ayudo a empezar.',
      options:[
        { label:'¿Por dónde empiezo?', to:'start' }
      ]
    },

    courses: {
      text:'La academia del Profe Leo tiene la ruta «Fundamentos del inglés», con estos cursos cortos: Pronombres personales, TO BE, Artículos y plurales, Posesivos y demostrativos, There is / There are, Can / Can\'t, Presente simple, Do / Does, In / On / At, Wh-questions, Presente continuo, Pasado simple, Much / Many, Comparativos y superlativos, Futuro: will y going to, Should / Must / Have to, Pasado continuo, Presente perfecto, Condicionales y Used to.<br><br>Cada curso tiene lecciones, práctica corregida y una evaluación con insignia. TO BE y Pasado simple son gratis con tu cuenta; los demás son parte de la membresía.',
      options: function(){
        return [{ label:'Ver la academia →', href: accountPlan() === 'visitante' ? 'academia-de-ingles.html' : 'academia.html' }, { label:'¿Con qué curso empiezo?', to:'pasoCurso' }, { label:'¿Qué es una insignia?', to:'insigniaInfo' }];
      }
    },

    risoInfo: {
      text: function(){
        var base = 'Soy Riso AI, la mascota y el asistente de Inglés con Leo. El Profe Leo es el profesor y creador del método; yo te acompaño. ';
        if(risoActivo()) return base + 'En tu cuenta puedo responder tus dudas de inglés con inteligencia artificial, así que a veces me equivoco: lo importante, revísalo también en las guías.';
        var aqui = 'Aquí te oriento sobre la academia, tu cuenta y la práctica, y respondo dudas de inglés (tiempos verbales, verbos, vocabulario, pronunciación, números, horas y fechas) con respuestas revisadas por el Profe Leo.';
        return base + aqui + (isMember()
          ? '<br><br>Como miembro tienes todas mis capacidades de inteligencia artificial: «Pregúntale a Riso AI» en tu Inicio, «Explícame por qué» en tus ejercicios, la revisión de tu Writing y el análisis de tu progreso.'
          : '<br><br>Puedes usarme gratis. Con una cuenta gratis también te explico con inteligencia artificial hasta ' + explicacionesGratis() + ' errores al día en tu práctica; con la membresía tienes todas mis capacidades de inteligencia artificial: en todos tus ejercicios, en el chat, en la revisión de tu Writing y en el análisis de tu progreso.');
      },
      options: function(){
        return isMember() ? [{ label:'¿Cómo uso Riso AI?', to:'leoAi' }] : [{ label:'Conoce Riso AI →', href:'miembros.html#leo-ai' }, { label:'¿Qué es gratis?', to:'free' }];
      }
    },

    aboutLeo: {
      text:'El Profe Leo es el profesor y creador de Inglés con Leo. Su lema: «Inglés sin miedo». Inglés sencillo y práctico, explicado tan claro que se entiende a la primera, con ejemplos que de verdad vas a usar. Él prepara los cursos y graba las explicaciones; yo, Riso AI, te acompaño mientras practicas.',
      options:[
        { label:'Conoce al Profe Leo →', href:'sobre-leo.html' },
        { label:'Ver los cursos', to:'courses' }
      ]
    },

    pricing: {
      text:'La membresía cuesta $2 USD al mes o $20 USD al año (2 meses gratis). Puedes pagar con tarjeta (Stripe), PayPal o Mercado Pago; el plan anual se paga solo con tarjeta. Con tarjeta el precio se ajusta a tu país.<br><br>También puedes practicar gratis: sin cuenta, o con una cuenta gratis (no pide tarjeta) que guarda tu progreso y tu racha. La práctica gratis tiene un límite de ejercicios por día.',
      options: function(){
        return isMember()
          ? [membersCta()]
          : [{ label:'Hazte miembro →', href:'miembros.html' }, { label:'Tengo un problema con mi pago', to:'contact' }];
      }
    },

    paymentIssue: {
      text:'Siento el problema con tu pago. Desde aquí no puedo ver ni cambiar pagos: lo revisa Soporte con el correo de tu cuenta. Cuéntales qué pasó (fecha, método de pago y qué viste) en el formulario. No compartas contraseñas ni datos de tarjeta.',
      options:[
        { label:'Escribir a Soporte', to:'contact' },
        { label:'Ver la política de cancelación y reembolsos →', href:'terminos.html#cancelacion-y-reembolsos' }
      ]
    },

    cancel: {
      text:'Para cancelar tu membresía, escríbenos a hola@inglesconleo.com o usa el formulario de Soporte. Al cancelar se detienen los próximos cobros y conservas el acceso hasta que termine el período que ya pagaste. La cancelación por decisión personal no genera reembolso del período pagado, salvo cuando corresponda por ley.',
      options:[
        { label:'Escribir a Soporte', to:'contact' },
        { label:'Ver la política de cancelación y reembolsos →', href:'terminos.html#cancelacion-y-reembolsos' }
      ]
    },

    privateClasses: {
      text:'Leo da clases particulares online: clase individual de 50 minutos. Para coordinar tu clase y conocer los detalles, escríbele por WhatsApp o correo desde la página de clases particulares.',
      options:[
        { label:'Ver clases particulares →', href:'clases-particulares.html' }
      ]
    },

    articles: {
      text:'Tenemos guías cortas y prácticas sobre inglés real (gramática, vocabulario, entrevistas, exámenes), con ejemplos, audios y videos con explicaciones rápidas. Hay un buscador arriba para encontrar un tema.',
      options:[
        { label:'Ver artículos →', href:'articulos.html' },
        { label:'Ver videos →', href:'articulos.html#videos' }
      ]
    },

    searchArticles: {
      text:'Usa el buscador de arriba: escribe el tema (por ejemplo "pasado", "preposiciones" o "entrevista") y te muestro solo las guías que coinciden. Con la x lo borras y vuelves a ver todo.',
      options:[]
    },

    videos: {
      text:'Los videos cortos de Inglés con Leo están en la sección de Artículos.',
      options:[
        { label:'Ver videos →', href:'articulos.html#videos' }
      ]
    },

    social: {
      text:'Puedes encontrar los enlaces a redes sociales de Inglés con Leo al final de la sección de Artículos.',
      options:[
        { label:'Ver enlaces →', href:'articulos.html#videos' }
      ]
    },

    enterAcademy: {
      text:'La academia se abre desde «Academia» en el menú, o aquí abajo. Con una cuenta gratis puedes hacer completos los cursos TO BE y Pasado simple, con su evaluación e insignia; los demás cursos son para miembros. Si ya tienes cuenta y no ves tu avance, primero inicia sesión en Miembros con el mismo método con el que te registraste.',
      options: function(){
        return [{ label:'Abrir la academia →', href:'academia.html' }, accountPlan() === 'visitante' ? { label:'Crear cuenta o iniciar sesión →', href:'miembros.html' } : { label:'¿Con qué curso empiezo?', to:'pasoCurso' }, { label:'No puedo entrar a mi cuenta', to:'access' }];
      }
    },

    loadIssue: {
      text:'Prueba esto, en orden: 1) recarga la página; 2) revisa tu conexión (si puedes, cambia de wifi a datos o al revés); 3) actualiza tu navegador o prueba en Chrome; 4) si sigue igual, cierra y vuelve a abrir el navegador. Tu avance no se pierde: se guarda en tu cuenta. Si después de eso sigue sin cargar, cuéntame qué página es y lo reviso.',
      options:[
        { label:'Reportar el problema', to:'reportBug' },
        { label:'Ir al inicio →', href:'index.html' }
      ]
    },

    audioIssue: {
      text:'Revisa primero que el volumen esté arriba y que el celular no esté en modo silencio. Si un audio dice "Audio próximamente.", es porque ese archivo todavía no está disponible: no es un error tuyo ni de tu navegador. Si ninguno suena, repórtalo y lo reviso.',
      options:[
        { label:'Reportar un problema', to:'reportBug' }
      ]
    },

    studyTips: {
      text:'Algunos tips que funcionan bien: practica poco pero seguido (5 a 10 min al día, y si eres miembro el Reto diario es perfecto para eso), repite en voz alta lo que leas, y no te saltes las explicaciones: ahí está el porqué de cada respuesta.',
      options:[
        { label:'Practicar ahora →', href:'practica.html' }
      ]
    },

    continueSession: {
      text:'Si saliste a mitad de una práctica, no se pierde: al volver a esa habilidad (o desde la tarjeta "Continuar" de tu panel) sigues exactamente donde te quedaste.',
      options: function(){ return [membersCta()]; }
    },

    reportBug: {
      text:'¿Algo no funcionó como esperabas? Cuéntame qué pasó y lo reviso. Solo te pido lo importante: el tipo de problema y qué ocurrió. Lo demás es opcional, pero ayuda mucho a resolverlo más rápido.',
      form: {
        rich: true,
        contact: 'optional',
        placeholder:'¿Qué pasó? Cuéntame qué esperabas ver y qué viste. (ej: "el audio no se reproduce")',
        submitLabel:'Enviar reporte',
        successText:function(){ return lastReportImageFailed ? 'Gracias. Tu reporte llegó completo, pero la captura no se pudo subir. Si quieres, mándala por WhatsApp. 🙏' : 'Gracias. Ya recibí tu reporte con todos los datos y lo voy a revisar. 🙏'; },
        errorText:'No se pudo enviar el reporte. Intenta de nuevo en un momento, o escríbenos por WhatsApp.',
        errorExtra:[{ label:'Escribir por WhatsApp →', href:'https://wa.me/529994996520?text=' + encodeURIComponent('Hola, encontré un problema en Inglés con Leo: '), external:true }],
        onSubmit: function(message, contact, extra){ return sendLeobotReport('bug', message, contact, extra); }
      }
    },

    /* Soporte que faltaba (16 dic 2026, batería 42). Textos según terminos.html, privacidad.html, tema.js y Perfil. */
    darkMode: {
      text:'Arriba, en la barra, está el botón del tema (el sol o la luna). Tócalo y elige Oscuro, Claro o Automático (sigue el modo de tu celular o computadora). Se guarda en ese navegador.',
      options:[{ label:'Ir al inicio →', href:'index.html' }]
    },
    logout: {
      text: function(){ return accountPlan() === 'visitante' ? 'Ahora mismo no tienes una sesión iniciada en este navegador, así que no hay nada que cerrar. Cuando entres, la sesión se cierra desde tu Perfil, con el botón «Cerrar sesión» al final.' : 'Para cerrar sesión, entra a tu Perfil y toca «Cerrar sesión», al final. Tu progreso queda guardado en tu cuenta.'; },
      options: function(){ return accountPlan() === 'visitante' ? [{ label:'Iniciar sesión →', href:'miembros.html' }] : [{ label:'Ir a mi panel →', href:'miembros.html' }]; }
    },
    renewal: {
      text:'Sí, la renovación es automática: el plan mensual (US$2) se cobra solo cada mes y el anual (US$20) se renueva cada año, hasta que pidas la cancelación escribiendo a hola@inglesconleo.com. Al cancelar se detienen los próximos cobros y conservas el acceso hasta el final del período que ya pagaste.',
      options:[{ label:'Ver los términos →', href:'terminos.html#cancelacion-y-reembolsos' }, { label:'¿Cuánto cuesta y cómo pago?', to:'pricing' }]
    },
    refund: {
      text:'Según los términos, cancelar por decisión personal o por falta de uso no genera reembolso del período ya pagado, salvo cuando la ley lo exija. Al cancelar se detienen los próximos cobros y conservas el acceso hasta el final de ese período. Si tienes un caso especial o un cobro que no reconoces, escribe a hola@inglesconleo.com. Antes de pagar puedes probar gratis: 6 ejercicios al día y los cursos TO BE y Pasado simple con tu cuenta.',
      options:[{ label:'Ver los términos →', href:'terminos.html#cancelacion-y-reembolsos' }, { label:'¿Qué es gratis?', to:'free' }, { label:'Escribir a Soporte', to:'contact' }]
    },
    ages: {
      text:'Inglés con Leo está pensado para jóvenes y adultos que hablan español y quieren aprender inglés desde cero o mejorar. Si quien lo va a usar es menor de edad, debe hacerlo con permiso de su madre, padre o tutor, y la cuenta y cualquier pago los maneja un adulto.',
      options:[{ label:'¿Por dónde empiezo?', to:'primerosPasos' }, { label:'Aviso de privacidad →', href:'privacidad.html' }]
    },

    lessonHelp: {
      text:'Si una lección no te queda clara: 1) vuelve a ver la explicación del Profe Leo al inicio de la lección (puedes repetirla las veces que quieras); 2) pregúntame aquí la duda concreta, por ejemplo «¿cuándo uso does?», y te la explico con ejemplos; 3) repite la lección: el avance no se pierde. Si sigue sin quedar claro, escríbele al equipo y el Profe Leo lo revisa.',
      options:[{ label:'Abrir la academia →', href:'academia.html' }, { label:'Hablar con Soporte', to:'contact' }]
    },
    /* Ayuda contextual (16 dic 2026): nodos a los que lleva la burbuja pequeña según lo que la persona está haciendo. */
    ayudaContacto: {
      text:'Antes de escribir: muchas dudas tienen respuesta inmediata aquí mismo. ¿Tu mensaje es sobre alguno de estos temas? Si no, sigue con el formulario y el equipo te responde por correo.',
      options:[
        { label:'Precios y formas de pago', to:'pricing' },
        { label:'No puedo entrar a mi cuenta', to:'access' },
        { label:'Problema con un pago', to:'paymentIssue' },
        { label:'¿Por dónde empiezo?', to:'primerosPasos' },
        { label:'Algo no funciona', to:'reportBug' }
      ]
    },
    ayudaRegistro: {
      text:'¿Algo no te deja crear tu cuenta o entrar? Lo más común: 1) si ya tienes cuenta, usa «Iniciar sesión» en vez de crear otra; 2) si la creaste con Google, entra con «Continuar con Google»; 3) la contraseña necesita al menos 6 caracteres; 4) si te pidió confirmar el correo, búscalo también en spam.',
      options:[
        { label:'Olvidé mi contraseña', to:'access' },
        { label:'¿Crear la cuenta cuesta algo?', to:'signup' },
        { label:'Hablar con Soporte', to:'contact' }
      ]
    },

    contact: {
      text:'¿Tienes una duda que no alcancé a resolver, una pregunta sobre tu pago o algo que no es exactamente un problema técnico? Cuéntamelo aquí y te respondemos. También puedes escribir a hola@inglesconleo.com.',
      form: {
        contact: 'required',
        placeholder:'Escribe tu mensaje...',
        submitLabel:'Enviar mensaje',
        successText:'Mensaje enviado. Te responderé en cuanto pueda. 😊',
        errorText:'No se pudo enviar tu mensaje. Intenta de nuevo en un momento, o escríbenos por WhatsApp.',
        errorExtra:[{ label:'Escribir por WhatsApp →', href:'https://wa.me/529994996520?text=' + encodeURIComponent('Hola, tengo una duda sobre Inglés con Leo: '), external:true }],
        onSubmit: function(message, contact){ return sendLeobotReport('support', message, contact); }
      }
    }
  };

  /* Riso es el único asistente visible donde está activo (hoy, solo la cuenta del piloto): esta misma ayuda (árbol,
     formularios y reportes, sin IA) se presenta como Riso y ofrece su chat de inglés. Sin Riso, LeoBot queda igual. */
  function risoActivo(){ return window.__risoActivo === true && !!window.RisoAcademia; }
  function buildAvatarHtml(){
    return '<img src="riso/img/riso-neutro.webp" alt="Riso AI" draggable="false">';   // identidad definitiva (leobot.png se conserva para revertir)
  }

  function setAvatarState(avatarEl, state, duration){
    if(!avatarEl) return;
    avatarEl.setAttribute('data-state', state);
    if(duration){
      window.setTimeout(function(){
        avatarEl.setAttribute('data-state', 'normal');
      }, duration);
    }
  }

  /* ============================================================
     Motor del widget
     ============================================================ */
  function initLeoBot(){
    if(document.getElementById('leobotFab')) return; // ya inicializado

    refreshMemberStatus();

    if(localStorage.getItem(HIDDEN_KEY) === '1'){
      renderReopenPill();
      return;
    }

    var root = document.createElement('div');
    root.id = 'leobotRoot';

    root.innerHTML =
      '<div class="leobot-backdrop" id="leobotBackdrop"></div>' +
      '<div class="leobot-greet" id="leobotGreet" role="status">' +
        '<button type="button" class="leobot-greet-close" id="leobotGreetClose" aria-label="Cerrar aviso">' +
          '<svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
        '</button>' +
        '<span id="leobotGreetText">¿Necesitas ayuda? 👋</span>' +
      '</div>' +
      '<button type="button" class="leobot-fab" id="leobotFab" aria-label="Abrir a Riso AI" aria-haspopup="dialog" aria-expanded="false">' +
        '<div class="leobot-avatar" id="leobotFabAvatar"></div>' +
        '<span class="leobot-fab-dot" id="leobotFabDot" hidden></span>' +
      '</button>' +
      '<div class="leobot-panel" id="leobotPanel" role="dialog" aria-modal="false" aria-label="Riso AI, el asistente de Inglés con Leo">' +
        '<div class="leobot-sheet-handle" aria-hidden="true"></div>' +
        '<div class="leobot-header">' +
          '<div class="leobot-avatar" id="leobotHeaderAvatar"></div>' +
          '<div class="leobot-header-text">' +
            '<div class="leobot-header-name">Riso AI</div>' +
            '<div class="leobot-header-sub">El asistente de Inglés con Leo</div>' +
          '</div>' +
          '<div class="leobot-header-actions">' +
            '<button type="button" class="leobot-icon-btn" id="leobotRestartBtn" aria-label="Reiniciar conversación" title="Reiniciar conversación">' +
              '<svg viewBox="0 0 24 24" fill="none"><path d="M4 12a8 8 0 1 1 3 6.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M4 17v-5h5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
            '</button>' +
            '<button type="button" class="leobot-icon-btn" id="leobotCloseBtn" aria-label="Cerrar asistente" title="Cerrar">' +
              '<svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="leobot-body" id="leobotBody"></div>' +
        '<div class="leobot-mas" id="leobotMas" hidden><button type="button" style="position:absolute;left:50%;bottom:8px;transform:translateX(-50%);z-index:2;min-height:32px;padding:5px 14px;border:1px solid var(--line,#E4E7F0);border-radius:999px;background:var(--card,#fff);color:var(--ink,#1B2333);font:600 .8rem/1.2 inherit;font-family:inherit;box-shadow:0 3px 10px rgba(8,34,88,.18);cursor:pointer;white-space:nowrap">Sigue leyendo ↓</button></div>' +
        '<div class="leobot-options" id="leobotOptions"></div>' +
        '<form class="leobot-composer" id="leobotComposer" autocomplete="off">' +
          '<textarea class="leobot-composer-input" id="leobotInput" rows="1" maxlength="400" placeholder="Escribe tu pregunta" enterkeyhint="send" aria-label="Escribe tu pregunta para Riso AI"></textarea>' +
          '<button type="submit" class="leobot-composer-send" id="leobotSend" aria-label="Enviar" disabled>' +
            '<svg viewBox="0 0 24 24" fill="none" width="18" height="18" aria-hidden="true"><path d="M4 12l15-7-6 15-2-6-7-2z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>' +
          '</button>' +
        '</form>' +
        '<div class="leobot-footer">' +
          '<button type="button" class="leobot-hide-link" id="leobotHideBtn">Ocultar este asistente</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(root);

    document.getElementById('leobotFabAvatar').innerHTML = buildAvatarHtml();
    document.getElementById('leobotHeaderAvatar').innerHTML = buildAvatarHtml();

    var fab = document.getElementById('leobotFab');
    var greet = document.getElementById('leobotGreet');
    var greetClose = document.getElementById('leobotGreetClose');
    var panel = document.getElementById('leobotPanel');
    var backdrop = document.getElementById('leobotBackdrop');
    var body = document.getElementById('leobotBody');
    var optionsEl = document.getElementById('leobotOptions');
    var closeBtn = document.getElementById('leobotCloseBtn');
    var restartBtn = document.getElementById('leobotRestartBtn');
    var hideBtn = document.getElementById('leobotHideBtn');
    var fabAvatar = document.getElementById('leobotFabAvatar');
    var headerAvatar = document.getElementById('leobotHeaderAvatar');
    var fabDot = document.getElementById('leobotFabDot');
    var greetTextEl = document.getElementById('leobotGreetText');
    var greetPendingNode = null;
    var composer = document.getElementById('leobotComposer');
    var inputEl = document.getElementById('leobotInput');
    var sendBtn = document.getElementById('leobotSend');
    var busy = false;

    var isOpen = false;
    var hasOpenedOnce = false;
    var history = []; // pila de nodos visitados en esta sesión de chat (para "Volver")
    var sessionGreeted = false;
    try{ sessionGreeted = sessionStorage.getItem(GREET_SESSION_KEY) === '1'; }catch(e){}

    function hideGreet(){
      if(greet) greet.classList.remove('show');
      if(fabDot) fabDot.hidden = true;
    }

    var ctxPendiente = null;   // ayuda contextual en el celular: el próximo toque en Riso abre ese tema (60 s)
    function open(isAutomatic, startNode){
      if(!isAutomatic && !startNode && ctxPendiente && Date.now() - ctxPendiente.t < 60000){ startNode = ctxPendiente.nodo; try{ if(typeof gtag === 'function') gtag('event', 'riso_ayuda_contextual', { contexto: ctxPendiente.ctx, accion: 'abierta' }); }catch(e){} }
      ctxPendiente = null;
      if(risoActivo()){
        if(isAutomatic) return;   // con Riso no hay saludos automáticos de un segundo asistente
        if(!startNode || startNode === 'root'){ try{ window.RisoAcademia.abrir({ ayuda:true }); }catch(e){} return; }
      }
      isOpen = true;
      hideGreet();
      refreshMemberStatus();
      try{ sessionStorage.setItem(PORTADA_CERRADO_KEY, '1'); }catch(e){}
      panel.classList.add('open');
      if(!isAutomatic && !window.__risoAbiertoMedido){ window.__risoAbiertoMedido = true; try{ if(typeof gtag === 'function') gtag('event', 'riso_panel_abierto', { pagina: String(location.pathname).split('/').pop().slice(0, 60) || 'index' }); }catch(e){} }   // uso real de Riso (8 dic): una vez por página, sin datos personales
      if(backdrop) backdrop.classList.add('open');
      fab.setAttribute('aria-expanded', 'true');
      if(!hasOpenedOnce){
        hasOpenedOnce = true;
        setAvatarState(fabAvatar, 'wink', 900);
        setAvatarState(headerAvatar, 'wink', 900);
        goTo(startNode || 'root', false);
        if(!startNode || startNode === 'root') saludoMemoria().then(function(dicho){ if(!dicho) ofrecerAcompanamiento(); });
      } else if(startNode){
        goTo(startNode, true);
      }
      window.setTimeout(function(){
        if(isAutomatic) return;
        var firstBtn = optionsEl.querySelector('.leobot-textarea') || (window.matchMedia && window.matchMedia('(pointer:fine)').matches ? inputEl : null) || optionsEl.querySelector('.leobot-opt-btn');
        if(firstBtn) firstBtn.focus({ preventScroll:true });
      }, 220);
    }

    function close(){
      isOpen = false;
      panel.classList.remove('open');
      if(backdrop) backdrop.classList.remove('open');
      fab.setAttribute('aria-expanded', 'false');
      fab.focus();
    }

    function toggle(){
      if(isOpen) close(); else open();
    }

    /* Identidad única: con Riso activo, esta ayuda se presenta como Riso (mismo árbol, formularios y reportes). */
    function aplicarIdentidad(){
      if(!risoActivo()) return;
      var n = panel.querySelector('.leobot-header-name'), sb = panel.querySelector('.leobot-header-sub');
      if(n) n.textContent = 'Riso AI';
      if(sb) sb.textContent = 'El asistente de Inglés con Leo';
      fabAvatar.innerHTML = buildAvatarHtml(); headerAvatar.innerHTML = buildAvatarHtml();
      fab.setAttribute('aria-label', 'Abrir a Riso AI'); panel.setAttribute('aria-label', 'Riso AI, el asistente de Inglés con Leo');
      if(hideBtn) hideBtn.textContent = 'Ocultar a Riso AI';
    }
    aplicarIdentidad();
    window.addEventListener('riso:activo', aplicarIdentidad);
    /* Para Riso: abrir la ayuda oficial en un nodo concreto (precios, membresía, contacto, reportes). */
    window.LeoBotAPI = {
      abrir: function(nodo){ open(false, NODES[nodo] ? nodo : 'root'); },
      /* Los formularios de siempre (reportes y contacto: mismos campos, validación y envío a leobot_reports y
         leobot-notify), dibujados dentro de otro panel. listo(ok, texto, opcionesExtra) avisa el resultado. */
      formulario: function(id, el, listo){
        var n = NODES[id]; if(!n || !n.form || !el) return false;
        FORM_DESTINO = { el: el, listo: typeof listo === 'function' ? listo : function(){} };
        if(n.form.rich) renderRichForm(id, n.form); else renderForm(id, n.form);
        return true;
      },
      ids: function(){ return Object.keys(NODES); },
      nodo: function(id){
        var n = NODES[id]; if(!n) return null;
        var texto = typeof n.text === 'function' ? n.text() : n.text;
        var opts = n.form ? [] : (resolveOptions(n) || []).filter(function(o){ return o && typeof o.fn !== 'function' && (o.to ? !!NODES[o.to] : !!o.href); })
          .map(function(o){ return o.to ? { label:o.label, to:o.to } : { label:o.label, href:o.href, external:!!o.external }; });
        return { id:id, texto:String(texto || ''), formulario:!!n.form, opciones:opts };
      }
    };

    /* Baja la conversación, pero si la última respuesta no cabe entera deja a la vista su COMIENZO (con la pregunta encima si es corta),
       no su final: antes las respuestas largas parecían cortadas (23 dic 2026). */
    function scrollToBottom(){
      var fin = body.scrollHeight - body.clientHeight, m = body.lastElementChild;
      while(m && !/leobot-(msg|typing)/.test(m.className)) m = m.previousElementSibling;   // «¿Te ayudó?» va después de la respuesta
      if(m && m.classList.contains('bot')){
        var q = m.previousElementSibling, alto = body.clientHeight;
        if(q && q.classList.contains('user') && q.offsetHeight < alto * .3) m = q;
        fin = Math.min(fin, body.scrollTop + m.getBoundingClientRect().top - body.getBoundingClientRect().top - 10);
      }
      body.scrollTop = Math.max(0, fin);
      avisarMas();
    }
    var masEl = document.getElementById('leobotMas');
    masEl.style.position = 'relative';
    function avisarMas(){ masEl.hidden = body.scrollHeight - body.clientHeight - body.scrollTop < 24; }
    body.addEventListener('scroll', avisarMas, { passive:true });
    masEl.firstChild.addEventListener('click', function(){ body.scrollTop += Math.max(80, body.clientHeight - 60); });

    function addBotBubble(html){
      var row = document.createElement('div');
      row.className = 'leobot-msg bot';
      row.innerHTML = '<div class="leobot-avatar"></div><div class="leobot-bubble">' + html + '</div>';
      body.appendChild(row);
      row.querySelector('.leobot-avatar').innerHTML = buildAvatarHtml();
      scrollToBottom();
      return row;
    }

    function addUserBubble(label){
      var row = document.createElement('div');
      row.className = 'leobot-msg user';
      row.innerHTML = '<div class="leobot-bubble"></div>';
      row.querySelector('.leobot-bubble').textContent = label;
      body.appendChild(row);
      scrollToBottom();
    }

    function addTypingIndicator(){
      var row = document.createElement('div');
      row.className = 'leobot-typing';
      row.id = 'leobotTyping';
      row.innerHTML = '<div class="leobot-avatar"></div><div class="leobot-typing-dots"><span></span><span></span><span></span></div>';
      body.appendChild(row);
      row.querySelector('.leobot-avatar').innerHTML = buildAvatarHtml();
      setAvatarState(row.querySelector('.leobot-avatar'), 'thinking');
      scrollToBottom();
      return row;
    }

    function resolveOptions(node){
      var opts = typeof node.options === 'function' ? node.options() : (node.options || []);
      return opts.map(function(o){ return o && o.href ? Object.assign({}, o, { href: destinoPara(o.href) }) : o; });
    }

    function crearBoton(opt){
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'leobot-opt-btn' + (opt.href ? ' link' : '');
      // Los enlaces ya llevan su flecha en .arrow: se quita la del texto
      // para que no salga "→ →".
      var label = opt.href ? opt.label.replace(/\s*→\s*$/, '') : opt.label;
      btn.innerHTML = '<span>' + (opt.texto ? escapeHtmlLite(label) : label) + '</span>' + (opt.href ? '<span class="arrow">→</span>' : '');
      if(opt.href) btn.setAttribute('data-href', opt.href);
      btn.addEventListener('click', function(){ handleChoice(opt); });
      return btn;
    }
    function renderOptions(nodeId, opts){
      optionsEl.innerHTML = '';
      opts = (opts || []).map(function(o){ return o && o.href ? Object.assign({}, o, { href: destinoPara(o.href) }) : o; });
      opts.forEach(function(opt){ optionsEl.appendChild(crearBoton(opt)); });
      if(nodeId !== 'root'){
        var menuBtn = document.createElement('button');
        menuBtn.type = 'button';
        menuBtn.className = 'leobot-opt-btn ghost';
        menuBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" width="14" height="14"><path d="M4 11l8-7 8 7v9a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1v-9z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg><span>Menú principal</span>';
        menuBtn.addEventListener('click', function(){ goTo('root', true); });
        optionsEl.appendChild(menuBtn);
      }
      avisarMas(); if(nodeId === 'chat') scrollToBottom();   // los botones encogen la conversación: que la última respuesta no quede tapada
    }

    /* Formulario de un solo campo (reportar problema / contactar).
       Evita doble envío deshabilitando el botón mientras está en
       curso, y siempre termina mostrando una confirmación breve más
       el botón de volver al menú (nunca deja el chat "colgado"). */
    function isValidContact(v){
      if(!v) return false;
      if(v.indexOf('@') !== -1) return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
      var digits = v.replace(/\D/g, '');
      return digits.length >= 7 && digits.length <= 15 && /^[+\d\s().-]+$/.test(v);
    }

    var FORM_DESTINO = null;
    function renderForm(nodeId, formSpec){
      var dest = FORM_DESTINO; FORM_DESTINO = null;   // en el panel de Riso (LeoBotAPI.formulario) o aquí
      var outEl = dest ? dest.el : optionsEl;
      outEl.innerHTML = '';
      var wrap = document.createElement('div');
      wrap.className = 'leobot-form';
      var textarea = document.createElement('textarea');
      textarea.className = 'leobot-textarea';
      textarea.maxLength = 2000;
      textarea.rows = 3;
      textarea.placeholder = formSpec.placeholder;
      textarea.setAttribute('aria-label', formSpec.placeholder);
      var actions = document.createElement('div');
      actions.className = 'leobot-form-actions';
      var sendBtn = document.createElement('button');
      sendBtn.type = 'button';
      sendBtn.className = 'btn btn-primary k-btn leobot-form-send';
      sendBtn.textContent = formSpec.submitLabel;
      actions.appendChild(sendBtn);
      wrap.appendChild(textarea);

      /* Campo de contacto (correo o teléfono). 'required' en soporte, para
         que Leo tenga a quién responder; 'optional' en reportes de bug. */
      var contactInput = null, errorEl = null;
      if(formSpec.contact){
        var required = formSpec.contact === 'required';
        var contactLabel = required ? 'Tu correo o teléfono' : 'Correo o teléfono (opcional)';
        contactInput = document.createElement('input');
        contactInput.type = 'text';
        contactInput.className = 'leobot-input';
        contactInput.maxLength = 120;
        contactInput.autocomplete = 'off';
        contactInput.setAttribute('autocapitalize', 'off');
        contactInput.setAttribute('inputmode', 'email');
        contactInput.placeholder = contactLabel;
        contactInput.setAttribute('aria-label', contactLabel);
        errorEl = document.createElement('div');
        errorEl.className = 'leobot-form-error';
        errorEl.setAttribute('role', 'alert');
        errorEl.hidden = true;
        wrap.appendChild(contactInput);
        wrap.appendChild(errorEl);
        contactInput.addEventListener('input', function(){ errorEl.hidden = true; });
        /* Si tiene sesión, le adelantamos su correo (puede cambiarlo). */
        try{
          if(typeof LeoBackend !== 'undefined' && LeoBackend.isConfigured()){
            LeoBackend.getSession().then(function(sess){
              if(sess && sess.user && sess.user.email && contactInput && !contactInput.value) contactInput.value = sess.user.email;
            }).catch(function(){});
          }
        }catch(e){}
      }
      wrap.appendChild(actions);
      outEl.appendChild(wrap);

      var sending = false;
      function trySend(){
        if(sending) return;
        var msg = (textarea.value || '').trim();
        if(!msg){ textarea.focus(); return; }
        var contactVal = '';
        if(contactInput){
          contactVal = (contactInput.value || '').trim();
          var isRequired = formSpec.contact === 'required';
          if(contactVal || isRequired){
            if(!isValidContact(contactVal)){
              errorEl.textContent = contactVal
                ? 'Revisa tu dato: escribe un correo válido (nombre@correo.com) o un teléfono con al menos 7 números.'
                : 'Escribe tu correo o tu teléfono para que podamos responderte.';
              errorEl.hidden = false;
              try{ if(window.K && K.boton) K.boton(sendBtn, 'error'); }catch(e){}
              contactInput.focus();
              return;
            }
          }
        }
        sending = true;
        sendBtn.disabled = true;
        var originalLabel = sendBtn.textContent;
        sendBtn.textContent = 'Enviando…';
        sendBtn.setAttribute('aria-busy', 'true');   /* estado de carga de la biblioteca de botones (v2-botones.css) */
        formSpec.onSubmit(msg, contactVal).then(function(ok){
          sending = false;
          sendBtn.disabled = false;
          sendBtn.textContent = originalLabel;
          sendBtn.removeAttribute('aria-busy');
          try{ if(window.K && K.boton) K.boton(sendBtn, ok ? 'ok' : 'error'); }catch(e){}
          var shown = msg.length > 140 ? msg.slice(0, 140) + '…' : msg;
          if(dest){ dest.listo(!!ok, ok ? (typeof formSpec.successText === 'function' ? formSpec.successText() : formSpec.successText) : formSpec.errorText, (!ok && formSpec.errorExtra) ? formSpec.errorExtra : []); return; }
          addUserBubble(shown);
          addTypingIndicator();
          window.setTimeout(function(){
            var t = document.getElementById('leobotTyping');
            if(t) t.remove();
            addBotBubble(ok ? (typeof formSpec.successText === 'function' ? formSpec.successText() : formSpec.successText) : formSpec.errorText);
            renderOptions(nodeId, (!ok && formSpec.errorExtra) ? formSpec.errorExtra : []);
          }, 380);
        });
      }
      sendBtn.addEventListener('click', trySend);
      textarea.addEventListener('keydown', function(e){
        if(e.key === 'Enter' && (e.metaKey || e.ctrlKey)) trySend();
      });

      var menuBtn = document.createElement('button');
      menuBtn.type = 'button';
      menuBtn.className = 'leobot-opt-btn ghost';
      menuBtn.style.marginTop = '8px';
      menuBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" width="14" height="14"><path d="M4 11l8-7 8 7v9a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1v-9z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg><span>Menú principal</span>';
      menuBtn.addEventListener('click', function(){ goTo('root', true); });
      if(!dest) outEl.appendChild(menuBtn);
    }

    /* Formulario completo de "Reportar un problema". Obligatorio: tipo de
       problema y que paso. Opcional: parte del sitio, curso/leccion,
       captura, datos de la sesion (marcado por defecto) y contacto. */
    function renderRichForm(nodeId, formSpec){
      var dest = FORM_DESTINO; FORM_DESTINO = null;   // en el panel de Riso (LeoBotAPI.formulario) o aquí
      var outEl = dest ? dest.el : optionsEl;
      outEl.innerHTML = '';
      var wrap = document.createElement('div');
      wrap.className = 'leobot-form';

      function field(labelText, control, hint){
        var box = document.createElement('div');
        box.className = 'leobot-field';
        var lab = document.createElement('label');
        lab.className = 'leobot-label';
        lab.textContent = labelText;
        box.appendChild(lab);
        box.appendChild(control);
        if(hint){ var h = document.createElement('div'); h.className = 'leobot-hint'; h.textContent = hint; box.appendChild(h); }
        wrap.appendChild(box);
        return lab;
      }
      function makeSelect(placeholder, list, label){
        var sel = document.createElement('select');
        sel.className = 'leobot-select';
        sel.setAttribute('aria-label', label);
        var o0 = document.createElement('option'); o0.value = ''; o0.textContent = placeholder; sel.appendChild(o0);
        list.forEach(function(t){ var o = document.createElement('option'); o.value = t; o.textContent = t; sel.appendChild(o); });
        return sel;
      }

      var catSel = makeSelect('Elige una opción', REPORT_CATEGORIES, 'Tipo de problema');
      field('¿Qué tipo de problema es? (obligatorio)', catSel);
      var secSel = makeSelect('No estoy seguro', REPORT_SECTIONS, 'En qué parte pasó');
      var guess = guessSection();
      if(guess) secSel.value = guess;
      field('¿En qué parte del sitio pasó?', secSel);
      var detailInput = document.createElement('input');
      detailInput.type = 'text'; detailInput.className = 'leobot-input'; detailInput.maxLength = 120; detailInput.autocomplete = 'off';
      detailInput.placeholder = 'Ej: Curso de Presente simple, lección 3';
      detailInput.setAttribute('aria-label', 'Curso, lección o ejercicio');
      field('¿Qué curso, lección o ejercicio? (opcional)', detailInput);

      var textarea = document.createElement('textarea');
      textarea.className = 'leobot-textarea';
      textarea.maxLength = 1500; textarea.rows = 3;
      textarea.placeholder = formSpec.placeholder;
      textarea.setAttribute('aria-label', formSpec.placeholder);
      field('Cuéntame qué pasó (obligatorio)', textarea);

      /* Captura de pantalla (opcional). En el celular abre galería o cámara. */
      var fileInput = document.createElement('input');
      fileInput.type = 'file'; fileInput.accept = 'image/*'; fileInput.className = 'leobot-file';
      fileInput.setAttribute('aria-label', 'Adjuntar captura de pantalla');
      var attachBtn = document.createElement('button');
      attachBtn.type = 'button'; attachBtn.className = 'leobot-opt-btn ghost leobot-attach';
      attachBtn.textContent = 'Adjuntar captura de pantalla (opcional)';
      var preview = document.createElement('div');
      preview.className = 'leobot-preview'; preview.hidden = true;
      var thumb = document.createElement('img'); thumb.alt = 'Vista previa de la captura';
      var removeBtn = document.createElement('button'); removeBtn.type = 'button'; removeBtn.className = 'leobot-preview-remove'; removeBtn.textContent = 'Quitar';
      preview.appendChild(thumb); preview.appendChild(removeBtn);
      var chosenFile = null, thumbUrl = null;
      function clearFile(){
        chosenFile = null; fileInput.value = '';
        if(thumbUrl){ URL.revokeObjectURL(thumbUrl); thumbUrl = null; }
        preview.hidden = true; attachBtn.hidden = false;
      }
      attachBtn.addEventListener('click', function(){ fileInput.click(); });
      removeBtn.addEventListener('click', clearFile);
      fileInput.addEventListener('change', function(){
        var f = fileInput.files && fileInput.files[0];
        if(!f) return;
        if(!/^image\//.test(f.type || '')){ clearFile(); errorEl.textContent = 'Ese archivo no es una imagen. Elige una captura o una foto.'; errorEl.hidden = false; return; }
        errorEl.hidden = true;
        chosenFile = f;
        if(thumbUrl) URL.revokeObjectURL(thumbUrl);
        thumbUrl = URL.createObjectURL(f);
        thumb.src = thumbUrl; preview.hidden = false; attachBtn.hidden = true;
      });
      var fileBox = document.createElement('div');
      fileBox.className = 'leobot-field';
      fileBox.appendChild(attachBtn); fileBox.appendChild(preview); fileBox.appendChild(fileInput);
      wrap.appendChild(fileBox);

      /* Datos de la sesion: un solo check, marcado por defecto, con el detalle de que se manda. */
      var sessBox = document.createElement('div');
      sessBox.className = 'leobot-check';
      var sessInput = document.createElement('input');
      sessInput.type = 'checkbox'; sessInput.id = 'leobotSess'; sessInput.checked = false;
      var sessLab = document.createElement('label');
      sessLab.htmlFor = 'leobotSess';
      sessLab.textContent = 'Enviar información técnica de mi sesión (opcional)';
      sessBox.appendChild(sessInput); sessBox.appendChild(sessLab);
      wrap.appendChild(sessBox);
      var what = document.createElement('details');
      what.className = 'leobot-what';
      var sum = document.createElement('summary'); sum.textContent = '¿Qué se envía?'; what.appendChild(sum);
      var wp = document.createElement('p');
      wp.textContent = 'Solo si lo marcas: la página en la que estás, el ejercicio que ves en pantalla, la versión del sitio y datos técnicos de tu teléfono o computadora (navegador, pantalla, conexión). Si tu problema es de un ejercicio o de un curso, también tus últimas sesiones (habilidad, fecha y cuántas respondiste). Nunca contraseñas, nombre, datos de pago ni nada personal.';
      what.appendChild(wp);
      wrap.appendChild(what);

      var contactInput = document.createElement('input');
      contactInput.type = 'text'; contactInput.className = 'leobot-input'; contactInput.maxLength = 120; contactInput.autocomplete = 'off';
      contactInput.setAttribute('autocapitalize', 'off'); contactInput.setAttribute('inputmode', 'email');
      contactInput.placeholder = 'Correo o teléfono (opcional)';
      contactInput.setAttribute('aria-label', 'Correo o teléfono (opcional)');
      field('¿Dónde te respondemos? (opcional)', contactInput);
      try{
        if(typeof LeoBackend !== 'undefined' && LeoBackend.isConfigured()){
          LeoBackend.getSession().then(function(sess){
            if(sess && sess.user && sess.user.email && !contactInput.value) contactInput.value = sess.user.email;
          }).catch(function(){});
        }
      }catch(e){}

      var errorEl = document.createElement('div');
      errorEl.className = 'leobot-form-error'; errorEl.setAttribute('role', 'alert'); errorEl.hidden = true;
      wrap.appendChild(errorEl);
      [catSel, textarea, contactInput].forEach(function(el){ el.addEventListener('input', function(){ errorEl.hidden = true; }); });
      catSel.addEventListener('change', function(){ errorEl.hidden = true; });

      var actions = document.createElement('div');
      actions.className = 'leobot-form-actions';
      var sendBtn = document.createElement('button');
      sendBtn.type = 'button'; sendBtn.className = 'btn btn-primary k-btn leobot-form-send';
      sendBtn.textContent = formSpec.submitLabel;
      actions.appendChild(sendBtn);
      wrap.appendChild(actions);
      outEl.appendChild(wrap);

      var sending = false;
      function fail(msg, el){ errorEl.textContent = msg; errorEl.hidden = false; if(el) el.focus(); }
      function trySend(){
        if(sending) return;
        if(!catSel.value){ fail('Elige qué tipo de problema es.', catSel); return; }
        var msg = (textarea.value || '').trim();
        if(!msg){ fail('Cuéntame brevemente qué pasó.', textarea); return; }
        var contactVal = (contactInput.value || '').trim();
        if(contactVal && !isValidContact(contactVal)){ fail('Revisa tu dato: escribe un correo válido (nombre@correo.com) o un teléfono con al menos 7 números.', contactInput); return; }
        sending = true; sendBtn.disabled = true;
        var originalLabel = sendBtn.textContent;
        sendBtn.textContent = chosenFile ? 'Enviando con la captura…' : 'Enviando…';
        var extra = { categoria: catSel.value, seccion: secSel.value, detalle: (detailInput.value || '').trim(), incluirSesion: !!sessInput.checked, imageFile: chosenFile };
        formSpec.onSubmit(msg, contactVal, extra).then(function(ok){
          sending = false; sendBtn.disabled = false; sendBtn.textContent = originalLabel;
          var shown = '[' + catSel.value + '] ' + msg;
          if(shown.length > 140) shown = shown.slice(0, 140) + '…';
          if(dest){ dest.listo(!!ok, ok ? (typeof formSpec.successText === 'function' ? formSpec.successText() : formSpec.successText) : formSpec.errorText, (!ok && formSpec.errorExtra) ? formSpec.errorExtra : []); return; }
          addUserBubble(shown);
          addTypingIndicator();
          window.setTimeout(function(){
            var t = document.getElementById('leobotTyping');
            if(t) t.remove();
            addBotBubble(ok ? (typeof formSpec.successText === 'function' ? formSpec.successText() : formSpec.successText) : formSpec.errorText);
            renderOptions(nodeId, (!ok && formSpec.errorExtra) ? formSpec.errorExtra : []);
          }, 380);
        });
      }
      sendBtn.addEventListener('click', trySend);

      var menuBtn = document.createElement('button');
      menuBtn.type = 'button';
      menuBtn.className = 'leobot-opt-btn ghost';
      menuBtn.style.marginTop = '8px';
      menuBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" width="14" height="14"><path d="M4 11l8-7 8 7v9a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1v-9z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg><span>Menú principal</span>';
      menuBtn.addEventListener('click', function(){ goTo('root', true); });
      if(!dest) outEl.appendChild(menuBtn);
    }

    function goTo(nodeId, showTyping){
      // Con Riso, el menú general es su panel: desde un formulario, «Menú principal» vuelve a Riso.
      if(nodeId === 'root' && risoActivo() && hasOpenedOnce){ close(); try{ window.RisoAcademia.abrir({ ayuda:true }); }catch(e){} return; }
      var node = NODES[nodeId];
      if(!node) return;
      if(nodeId === 'root') guionFin();
      history.push(nodeId);

      function render(){
        var text = typeof node.text === 'function' ? node.text() : node.text;
        addBotBubble(text);
        setAvatarState(headerAvatar, 'happy', 700);
        if(node.form){
          if(node.form.rich) renderRichForm(nodeId, node.form); else renderForm(nodeId, node.form);
        } else {
          renderOptions(nodeId, resolveOptions(node));
        }
      }

      if(showTyping){
        addTypingIndicator();
        window.setTimeout(function(){
          var t = document.getElementById('leobotTyping');
          if(t) t.remove();
          render();
        }, 420);
      } else {
        render();
      }
    }

    function handleChoice(opt){
      if(typeof opt.accion === 'function'){ try{ opt.accion(); }catch(e){} return; }   // conversación guiada: sigue en el panel
      if(typeof opt.fn === 'function'){ close(); try{ opt.fn(); }catch(e){} return; }
      if(opt.enviar){ preguntar(opt.enviar); return; }
      if(opt.hablar){ hablar(opt.hablar); return; }
      if(opt.pronunciar){ addUserBubble(opt.label.replace(/^🎤\s*/, '')); practicarPronunciacion(opt.pronunciar); return; }
      addUserBubble(opt.label.replace(/→/g,'').trim());
      optionsEl.innerHTML = '';
      if(opt.href){
        addTypingIndicator();
        window.setTimeout(function(){
          if(opt.external){
            // No navega fuera del sitio (se abre en pestaña nueva), así
            // que hay que quitar el "escribiendo..." y dejar los mismos
            // botones disponibles otra vez, en vez de dejar el chat
            // colgado esperando una navegación que no va a pasar.
            window.open(opt.href, '_blank', 'noopener');
            var t = document.getElementById('leobotTyping');
            if(t) t.remove();
            var currentNodeId = history[history.length - 1];
            var currentNode = NODES[currentNodeId];
            if(currentNode) renderOptions(currentNodeId, resolveOptions(currentNode));
          } else {
            window.location.href = opt.href;
          }
        }, 280);
        return;
      }
      if(opt.to){
        goTo(opt.to, true);
      }
    }

    /* ============================================================
       CHAT ABIERTO SIN IA (dic 2026). Cualquiera escribe su pregunta y Riso responde con lo que ya sabe:
       1) filtro de seguridad del motor de Riso (datos personales, temas sensibles, manipulación, insultos);
       2) RisoSaber: preguntas de la academia (precios, pagos, cuenta, app, cursos...) con tolerancia a errores,
          llevadas a la respuesta OFICIAL de este mismo árbol (NODES);
       3) herramientas, glosario y fichas revisadas del motor de Riso (números, horas, fechas, verbos, palabras);
       4) si nada de eso sirve, lo dice con naturalidad, ofrece caminos útiles y anota la pregunta (anónima).
       Aquí NUNCA se llama a la inteligencia artificial ni al servidor de Riso: 0 tokens. La IA vive en el panel de
       Riso AI (riso-academia.js), que el servidor activa solo para las cuentas habilitadas.
       ============================================================ */
    var MOTOR = null, tutorLocal = null, membresiaOfrecida = false;
    function cargarScript(src){
      return new Promise(function(ok, ko){ var sc = document.createElement('script'); sc.src = src; sc.async = true; sc.onload = ok; sc.onerror = ko; document.head.appendChild(sc); });
    }
    function cargarMotor(){
      if(MOTOR) return MOTOR;
      var b = SCRIPT_BASE + 'riso/';
      MOTOR = Promise.all([
        window.RisoSaber ? true : cargarScript(b + 'riso-saber.js?v=' + RISO_V),
        window.RisoGuia ? true : cargarScript(b + 'riso-guia.js?v=' + RISO_V).catch(function(){ return true; }),                // opcional: recomendaciones y conversaciones
        window.RISO_DICCIONARIO ? true : cargarScript(b + 'tutor/diccionario.js?v=' + RISO_V).catch(function(){ return true; }),   // opcional
        window.RISO_ERRORES ? true : cargarScript(b + 'tutor/errores.js?v=' + RISO_V).catch(function(){ return true; }),          // opcional
        window.RISO_CLASES ? true : cargarScript(b + 'tutor/clases.js?v=' + RISO_V).catch(function(){ return true; }),            // opcional
        window.RISO_EJEMPLOS ? true : cargarScript(b + 'tutor/ejemplos.js?v=' + RISO_V).catch(function(){ return true; }),        // opcional: ejemplos de los ejercicios de la academia
        window.RISO_REGLAS ? true : cargarScript(b + 'tutor/reglas.js?v=' + RISO_V).catch(function(){ return true; }),            // opcional: reglas rápidas por tema
        window.RISO_MAPA ? true : cargarScript(b + 'riso-mapa.js?v=' + RISO_V).catch(function(){ return true; }),                // opcional: todos los enlaces del sitio
        window.RISO_LEO ? true : cargarScript(b + 'riso-leo.js?v=' + RISO_V).catch(function(){ return true; }),
        window.RISO_PRONUNCIACION ? true : cargarScript(b + 'tutor/pronunciacion.js?v=' + RISO_V).catch(function(){ return true; }),
        window.RisoTiempos ? true : cargarScript(b + 'riso-tiempos.js?v=' + RISO_V).catch(function(){ return true; }),   // opcional: tiempos verbales sin IA (15 dic 2026)
        window.RisoTraductor ? true : cargarScript(b + 'riso-traductor.js?v=' + RISO_V).catch(function(){ return true; }),   // opcional: frases sencillas ES↔EN sin IA (15 dic 2026)   // opcional: IPA (15 dic 2026)                  // opcional: respuestas escritas por el Profe Leo
window.RisoComprende ? true : Promise.all(['riso-gramatica.js', 'tutor/conceptos.js', 'tutor/usos.js', 'riso-comprende.js', 'riso-charla.js'].map(function(f){ return cargarScript(b + f + '?v=' + RISO_V); })).catch(function(){ return true; }),   // opcionales: descifrar, corregir, comprender y conceptos (22 dic 2026)
        cargarExtras(),                                                                                                          // opcional: repaso de errores y memoria entre días
        (window.RisoTutor && window.RISO_CONOCIMIENTO) ? true : (window.RISO_CONOCIMIENTO ? Promise.resolve() : cargarScript(b + 'tutor/conocimiento.js?v=' + RISO_V)).then(function(){ return window.RisoTutor ? true : cargarScript(b + 'tutor/riso-tutor.js?v=' + RISO_V); })
      ]).then(function(){ return !!(window.RisoSaber && window.RisoTutor && window.RISO_CONOCIMIENTO); }, function(){ MOTOR = null; return false; });
      return MOTOR;
    }
    var SEGURIDAD = { vacio:1, largo:1, dato_personal:1, sensible:1, inyeccion:1, abuso:1 };
    var EN_WORDS = /\b(the|is|are|was|were|i|you|what|how|do|does|did|my|your|this|that|can|have|has|want|learn|english|please)\b/g;
    function pareceIngles(q){ var m = String(q).toLowerCase().match(EN_WORDS); return !!(m && m.length >= 2); }
    /* Contexto de la conversación (solo en esta pestaña, nunca se envía): lo último que se habló, para entender
       «¿y para Android?», «¿y el participio?», «otro ejemplo» o «no entendí». */
    var ctxChat = {};
    var NODOS_GENERALES = { courses:1, practice:1, articles:1, start:1, explainPage:1 };   // explainPage (15 dic 2026): «¿qué hago si me equivoco en el presente simple?» va al tema, no a «qué es esta página»
    var OFICIAL_GANA = { enterAcademy:1, loadIssue:1, videos:1, progress:1, streakInfo:1, limits:1, free:1, pricing:1, app:1, contact:1, signup:1, access:1, cancel:1, members:1, howLong:1, start:1, schedule:1, deleteAccount:1, paymentIssue:1, diagnosis:1, mistakesInfo:1, planInfo:1 };
    /* «Quiero seguir practicando X» (pedido de Leo, 9 dic 2026): si el alumno pide práctica de un tema, una habilidad o
       el curso que acaba de terminar, Riso lo lleva directo a los recursos de ESO. Antes, «seguir practicando» o «más
       ejercicios» se leían como una pregunta por el límite diario. Las quejas de verdad («no puedo seguir», «se me
       acabaron», «no me deja») siguen yendo al límite. */
    var PIDE_PRACTICA = /\b(practic\w*|ejercicio\w*|repas\w*|reforz\w*|refuerz\w*|ejercit\w*|seguir con|segui\w* (con|aprendiendo)|que sigue|cual sigue|siguiente curso|(termin|acab|complet)\w* (el |mi |su )?curso)\b/;
    var ES_QUEJA = /\b(no (puedo|me deja|me dejan|pude)|se (me )?(acab|termin)\w*|limite|bloque\w*|cuantos ejercicios|por dia|al dia|cobran|pagar)\b/;
    var SKILL_PEDIDA = [[/\b(listening|escuchar|comprension auditiva)\b/, 'listening', 'listening.html', 'Listening'], [/\b(speaking|hablar|pronunciar|pronunciacion)\b/, 'speaking', 'speaking.html', 'Speaking'],
      [/\b(writing|escribir|escritura|redaccion)\b/, 'writing', 'writing.html', 'Writing'], [/\b(vocabulario|vocabulary|palabras)\b/, 'vocabulary', 'vocabulario.html', 'Vocabulario'],
      [/\b(lectura|reading|leer)\b/, 'reading', 'lectura.html', 'Lectura'], [/\b(gramatica|grammar)\b/, 'grammar', 'gramatica.html', 'Gramática']];
    function siguienteCurso(t){
      try{
        var C = window.RISO_MAPA && window.RISO_MAPA.cursos; if(!C || !t || !t.c) return null;
        for(var i = 0; i < C.length; i++) if(C[i][0] === t.c[0]) return C[i + 1] || null;
      }catch(e){}
      return null;
    }
    // «el curso de can», «curso de much many»: el curso por su nombre, cuando el buscador de temas no lo reconoce.
    function temaDeCursoNombrado(n, K){
      try{
        var C = window.RISO_MAPA && window.RISO_MAPA.cursos, m = /\bcurso (?:de |del )?(.+?)(?:,|$| y | que | ya | pero )/.exec(n); if(!C || !m) return null;
        var pedido = m[1].replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim();
        for(var i = 0; i < C.length; i++){
          var nom = C[i][1].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim();
          if(pedido && (nom === pedido || nom.indexOf(pedido + ' ') === 0 || pedido.indexOf(nom) === 0 || C[i][0] === pedido.replace(/ /g, '-'))){
            var id = C[i][0]; return (K.temas || []).filter(function(x){ return x.c && x.c[0] === id; })[0] || null;
          }
        }
      }catch(e){}
      return null;
    }
    // Practicar un tema es ir a sus ejercicios, su clase y su curso en la academia: Riso no crea ejercicios propios.
    function practicaDeTema(t, n, plan, S){
        var miembro = plan === 'miembro', rec = S.recomendar(t, plan); if(!rec) return null;
        var termino = /\b(termin|acab|complet|aprob)\w*\b/.test(n), sig = termino ? siguienteCurso(t) : null, prac = function(l){ return /practica[a-z-]*\.html/.test(l.href || ''); }, links = rec.links.filter(prac).concat(rec.links.filter(function(l){ return !prac(l); }));   // quiere practicar: los ejercicios van primero
        var texto = (termino ? '¡Felicidades por terminar ' + (t.c ? 'el curso de «' + t.c[1] + '»' : '«' + t.l + '»') + '! ' : '') +
          (links.some(function(l){ return /practica\.html/.test(l.href || ''); }) ? 'Para seguir practicando «' + t.l + '», el primer botón te lleva a ejercicios solo de ese tema' + (miembro ? ', sin límite' : '') + '. También tienes la clase para repasar.'
            : 'Para seguir con «' + t.l + '», aquí tienes ' + (links.some(function(l){ return /academia/.test(l.href || ''); }) ? 'el curso y la clase del Profe Leo.' : 'la clase del Profe Leo para repasarlo.'));
        if(sig){ texto += ' Y cuando quieras avanzar, el siguiente curso de la ruta es «' + sig[1] + '».'; links.push({ label:'Siguiente curso: ' + sig[1], href:'academia.html#/curso/' + sig[0] }); }
        return { tipo:'tema', texto:texto, links:links, temaObj:t, intencion:'practicar-tema' };
    }
    function practicarEnElSitio(id){
      var K = window.RISO_CONOCIMIENTO || {}, plan = accountPlan(), t = id ? (K.temas || []).filter(function(x){ return x.id === id; })[0] : null, r = t && window.RisoSaber ? prueba(function(){ return practicaDeTema(t, '', plan, window.RisoSaber); }) : null;
      if(r) return Promise.resolve(r);
      var gen = { tipo:'tema', texto:'Para practicar, los ejercicios de la academia te corrigen y te explican cada respuesta.' + (plan === 'visitante' ? ' Con una cuenta gratis, además, guardas tu avance.' : '') + ' Si me dices el tema, te llevo directo.', links:[{ label:plan === 'miembro' ? 'Ir a practicar' : 'Practicar gratis', href:'practica.html', practica:true }], intencion:'practicar-tema' };
      return plan === 'visitante' ? Promise.resolve(gen) : responderMotor('que practico hoy').then(function(x){ return x && x.personal ? x : gen; });
    }
    function practicaPedida(q, n, plan, S, K){
      if(!PIDE_PRACTICA.test(n) || ES_QUEJA.test(n) || /^(?:y )?(como se (dice|escribe|pronuncia)|que significa|traduce|traduccion de|significado de)\b/.test(n)) return null;
      var t = S.temaDe ? S.temaDe(q, K) : null, miembro = plan === 'miembro';
      if(!t) t = temaDeCursoNombrado(n, K);
      if(t) return practicaDeTema(t, n, plan, S);
      if(!/\b(quiero|quisiera|necesito|seguir|sigo|mas|llevame|donde)\b/.test(n)) return null;   // «¿tienen ejercicios de listening?» es una pregunta de cómo funciona, no un pedido
      for(var i = 0; i < SKILL_PEDIDA.length; i++){
        var sp = SKILL_PEDIDA[i]; if(!sp[0].test(n)) continue;
        return { tipo:'tema', texto:'Para seguir practicando ' + sp[3].toLowerCase() + ', aquí tienes ' + (miembro ? 'tu práctica de ' + sp[3] + ', sin límite y con ejercicios que todavía no has hecho.' : 'la práctica gratis de ' + sp[3] + '. Elige tu nivel y empieza.'),
          links:[{ label:'Practicar ' + sp[3], href:miembro ? sp[2] : 'practica.html?skill=' + sp[1], practica:true }], intencion:'practicar-habilidad' };
      }
      return null;
    }
    /* Respuesta del módulo de tiempos verbales: explicación con su clase y su práctica, o, si ese tiempo todavía no está
       aprobado por Leo, el reconocimiento honesto de que aún no lo sabe (nunca la explicación de otro tiempo). */
    /* Razón de la última corrección, para «¿por qué?» (16 dic 2026). Libro: su explicación; tiempos: c.porque; si no, la frase del texto. */
    function porqueDe(res){
      try{
        var r = res && res.r; if(!r) return null;
        if(r.porque) return r.porque;
        if(r.tipo === 'libro' && r.n != null){ var E = (window.RISO_ERRORES || []).filter(function(e){ return e[0] === r.n; })[0]; if(E && E[5]) return String(E[5]); }
        var t = String(r.texto || ''); if(!/^(Casi|En inglés estándar|Ojo)\b/.test(t)) return null;
        t = t.replace(/^Casi\.\s*(Lo correcto es «[^»]*»\.\s*)?/, '').replace(/^En inglés estándar lo natural es «[^»]*»\.\s*/, '').replace(/\s*Bien dicha:.*$/, '').trim();
        return t || null;
      }catch(e){ return null; }
    }
    function deTiempo(r, plan, q0){
      var S = window.RisoSaber, K = window.RISO_CONOCIMIENTO;
      var t = r.tema && K && K.temas ? K.temas.filter(function(x){ return x.id === r.tema; })[0] || null : null;
      if(r.pendiente){
        var rec = t ? S.recomendar(t, plan) : null, pr = rec && (rec.links || []).filter(function(l){ return /practica|plan-estudio/.test(l.href || ''); })[0];
        var ofrecer = plan !== 'miembro' && !membresiaOfrecida; if(ofrecer) membresiaOfrecida = true;
        var ns = S.noSe({ plan:plan, ingles:true, texto:r.texto, practica:pr ? { label:pr.label, href:pr.href } : null, ofrecerMembresia:ofrecer });
        anotarNose(q0, plan, 'ingles');
        return { tipo:'nose', texto:ns.texto, links:ns.links, ingles:true, intencion:'tiempo-pendiente' };
      }
      var res = { tipo:'tutor', r:r, intencion:'tiempo', tiempoCtx:{ tiempo:r.tiempo, pide:r.pide || null, verbo:r.verbo || null, usados:r.usados || (r.ej || []).map(function(e){ return e[0]; }) } };
      if(r.mas && r.mas.length) res.mas = r.mas;
      return t ? conTema(res, t, plan) : res;
    }
    function conTema(res, t, plan){
      var S = window.RisoSaber, rec = t ? S.recomendar(t, plan) : null;
      if(rec){ res.links = (res.links || []).concat(rec.links); res.temaObj = t; }
      return res;
    }
    /* Riso AI conoce al alumno (3 dic 2026): el perfil de aprendizaje del servidor (my_learning_profile), pedido UNA vez y
       guardado en la sesión por RisoSaber.perfilAlumno. Solo con sesión; si falla o tarda, Riso responde igual que siempre. */
    var perfilRiso = null, practicaOfrecida = {}, personalDicho = {};
    function pedirPerfil(){
      try{
        if(accountPlan() === 'visitante' || !window.RisoSaber || !window.RisoSaber.perfilAlumno) return Promise.resolve(null);
        return window.RisoSaber.perfilAlumno().then(function(p){ perfilRiso = p || null; return perfilRiso; }, function(){ return null; });
      }catch(e){ return Promise.resolve(null); }
    }
    function perfilPronto(ms){ return Promise.race([pedirPerfil(), new Promise(function(r){ setTimeout(function(){ r(perfilRiso); }, ms); })]); }
    /* Riso guía al alumno (riso/riso-guia.js, sin IA): perfil real + SiguientePaso (la misma decisión del Inicio) + cuenta. */
    function datosGuia(fresco){
      var G = window.RisoGuia, S = window.RisoSaber;
      var pf = fresco && S && S.perfilAlumno && accountPlan() !== 'visitante' ? Promise.race([S.perfilAlumno({ fresco:true }).then(function(p){ if(p) perfilRiso = p; return p; }, function(){ return perfilRiso; }), new Promise(function(r){ setTimeout(function(){ r(perfilRiso); }, 2500); })]) : perfilPronto(2500);
      return Promise.all([G ? G.dependencias(SCRIPT_BASE, RISO_V) : false, pf]).then(function(x){
        var plan = accountPlan(), lim = false; try{ lim = S && S.limiteGratisHoy ? S.limiteGratisHoy(plan === 'cuenta' ? 'gratis' : plan) : false; }catch(e){}
        return { perfil:x[1] || null, plan:plan, limite:lim };
      });
    }
    function cargarGuia(){
      var b = SCRIPT_BASE + 'riso/';
      return Promise.all([window.RisoSaber ? true : cargarScript(b + 'riso-saber.js?v=' + RISO_V), window.RisoGuia ? true : cargarScript(b + 'riso-guia.js?v=' + RISO_V)]).then(function(){ return !!(window.RisoGuia && window.RisoSaber); }, function(){ return false; });
    }
    /* Acompañamiento: al abrir a Riso en una práctica o lección, o justo después de terminar una sesión, UNA sugerencia con el
       siguiente paso (una vez por sesión del navegador). Solo dentro del panel, cuando la persona lo abre: nada automático. */
    var ACOMP_KEY = 'riso_acomp_v1';
    function ofrecerAcompanamiento(){
      try{ if(sessionStorage.getItem(ACOMP_KEY) === '1') return; }catch(e){ return; }
      if(!hasSession()) return;
      var pag = currentPage();
      cargarGuia().then(function(ok){
        var G = window.RisoGuia; if(!ok || !G) return;
        var termino = G.sesionReciente(20);
        if(!termino && !G.esPaginaPractica(pag)) return;
        return Promise.all([refreshMemberStatus(), true]).then(function(){ return datosGuia(termino); }).then(function(d){
          if(!isOpen || busy || guionEscribir || history[history.length - 1] !== 'root') return;
          var a = G.acompanar(d.perfil, d.plan, { contexto: termino ? 'termino' : 'practica', pagina: pag, limite: d.limite });
          if(!a) return;
          try{ sessionStorage.setItem(ACOMP_KEY, '1'); }catch(e){}
          recordarRecomendacion(d);
          addBotBubble(escapeHtmlLite(a.texto));
          var b = a.boton.to ? { label:a.boton.label, to:a.boton.to } : { label:a.boton.label + ' →', href:a.boton.href };
          optionsEl.insertBefore(crearBoton(b), optionsEl.firstChild);
          try{ if(typeof gtag === 'function') gtag('event', 'riso_acompanar', { contexto: termino ? 'termino' : 'practica', tipo: a.kind || '', plan: d.plan }); }catch(e){}
        });
      }).catch(function(){});
    }
    /* Conversaciones guiadas (riso/riso-guia.js): Riso hace un papel, el alumno elige o escribe y recibe la corrección. */
    var guionEscribir = null;
    function guionFin(){ guionEscribir = null; if(inputEl) inputEl.placeholder = 'Escribe tu pregunta'; }
    function uiGuion(ctx){
      var ui = {
        decir: function(r){ addBotBubble(htmlTutor({ texto:r.texto, ej:r.ej })); if(r.audio) botonEscuchar(r.audio); if(r.audio && r.audio.quien === 'modelo' && r.audio.texto && pronunciarActivo()) botonDiloTu(r.audio.texto); },
        alumno: function(t){ addUserBubble(t); },
        lista: function(l){ listaGuiones(l); },
        opciones: function(ops){ renderOptions('guion', ops.map(function(o){ return o.fn ? { label:o.label, accion:o.fn, texto:true } : o.href ? { label:o.label + ' →', href:o.href } : { label:o.label, to:o.to }; })); },
        escribir: function(fn){ guionEscribir = fn || null; inputEl.placeholder = fn ? 'Escribe tu respuesta en inglés' : 'Escribe tu pregunta'; },
        fin: function(rs){ try{ if(rs && typeof gtag === 'function') gtag('event', 'riso_conversacion_fin', { bien: rs.bien, total: rs.total, plan: ctx.plan }); }catch(e){} },
        iniciar: function(g){ try{ if(typeof gtag === 'function') gtag('event', 'riso_conversacion', { guion: g.id, plan: ctx.plan }); }catch(e){} return window.RisoGuia.correr(ui, g, ctx); }
      };
      return ui;
    }
    /* «Escuchar a Riso AI» / «Escuchar la respuesta»: dentro de la burbuja, suena SOLO al tocarlo (mp3 de audio/riso/conv/;
       si falta o falla, la voz del navegador, sin errores visibles). */
    function botonEscuchar(a){
      try{
        var bs = body.querySelectorAll('.leobot-msg.bot .leobot-bubble'), bub = bs[bs.length - 1]; if(!bub || !window.RisoGuia) return;
        var b = document.createElement('button'); b.type = 'button'; b.className = 'leobot-opt-btn leobot-escuchar';
        b.setAttribute('style', 'display:inline-flex;width:auto;max-width:100%;min-height:36px;margin-top:8px;padding:6px 12px;justify-content:flex-start;');
        b.setAttribute('data-audio', a.src || '');
        b.textContent = '🔊 ' + (a.label || 'Escuchar');
        b.addEventListener('click', function(ev){ ev.preventDefault(); try{ window.RisoGuia.escuchar(a, SCRIPT_BASE); }catch(e){} try{ if(typeof gtag === 'function') gtag('event', 'riso_escuchar', { quien: a.quien || '' }); }catch(e){} });
        bub.appendChild(document.createElement('br')); bub.appendChild(b);
      }catch(e){}
    }
    /* «Dilo tú» dentro de las conversaciones guiadas (9 dic 2026, APAGADO: solo con el interruptor de pronunciación).
       Después de «Escuchar la respuesta», el alumno la repite; el navegador dice qué palabras entendió. No cambia los
       botones de la conversación ni su resultado, y nunca se presenta como evaluación de pronunciación. */
    function botonDiloTu(frase){
      try{
        var bs = body.querySelectorAll('.leobot-msg.bot .leobot-bubble'), bub = bs[bs.length - 1]; if(!bub) return;
        var b = document.createElement('button'); b.type = 'button'; b.className = 'leobot-opt-btn leobot-dilotu';
        b.setAttribute('style', 'display:inline-flex;width:auto;max-width:100%;min-height:36px;margin-top:8px;margin-left:6px;padding:6px 12px;justify-content:flex-start;');
        b.textContent = '🎤 Dilo tú';
        b.addEventListener('click', function(ev){
          ev.preventDefault();
          cargarPronunciar().then(function(P){
            if(!P){ addBotBubble('Ahora no pude preparar «Dilo tú». Inténtalo en un momento.'); return; }
            if(!P.soportado()){ addBotBubble(escapeHtmlLite(P.NO_SOPORTE)); return; }
            try{ if(!sessionStorage.getItem('riso_pron_aviso')){ sessionStorage.setItem('riso_pron_aviso', '1'); addBotBubble(escapeHtmlLite(P.AVISO)); } }catch(e){}
            addBotBubble('Te escucho: di «' + escapeHtmlLite(frase) + '».');
            P.escuchar(function(dicho){
              var ev2 = P.evaluar(dicho, frase);
              try{ if(typeof gtag === 'function') gtag('event', 'riso_pronunciar', { estado: ev2.estado, pct: ev2.pct || 0, desde: 'conversacion' }); }catch(e){}
              addBotBubble(escapeHtmlLite(ev2.texto));
            });
          });
        });
        bub.appendChild(b);
      }catch(e){}
    }
    /* «Guardar en Mis palabras» cuando Riso explica una palabra (9 dic 2026, autorizado por Leo). Solo miembros
       verificados y solo si la palabra está en el banco de vocabulario (Mis palabras guarda ids v-...). Va dentro de la
       burbuja, no en los 4 botones, y se mide con su propio origen («riso»). */
    var VOCAB_IDS = null;
    function ofrecerGuardarPalabra(res){
      try{
        var en = res && res.palabra && res.palabra.en; if(!en || !isMember() || !window.LeoBackend || typeof window.LeoBackend.getClient !== 'function') return;
        var bs = body.querySelectorAll('.leobot-msg.bot .leobot-bubble'), bub = bs[bs.length - 1]; if(!bub) return;
        if(!VOCAB_IDS) VOCAB_IDS = (window.RISO_VOCAB_IDS ? Promise.resolve() : cargarScript(SCRIPT_BASE + 'riso/tutor/vocab-ids.js?v=' + RISO_V)).then(function(){ return window.RISO_VOCAB_IDS || null; }, function(){ VOCAB_IDS = null; return null; });
        VOCAB_IDS.then(function(m){
          var id = m && m[String(en).toLowerCase().replace(/[’]/g, "'").trim()]; if(!id || bub.querySelector('.leobot-guardar-palabra')) return;
          var b = document.createElement('button'); b.type = 'button'; b.className = 'leobot-opt-btn leobot-guardar-palabra';
          b.setAttribute('style', 'display:inline-flex;width:auto;max-width:100%;min-height:36px;margin-top:8px;padding:6px 12px;justify-content:flex-start;');
          b.textContent = '☆ Guardar en Mis palabras';
          b.addEventListener('click', function(ev){
            ev.preventDefault(); b.disabled = true; b.textContent = 'Guardando…';
            var c = null; try{ c = window.LeoBackend.getClient(); }catch(e){}
            if(!c){ b.disabled = false; b.textContent = 'No se pudo guardar. Reintentar'; return; }
            c.rpc('palabra_guardar', { p_item: id, p_origen: 'riso' }).then(function(r){
              var ok = r && !r.error && r.data && r.data.ok;
              b.textContent = ok ? '✓ Guardada en Mis palabras' : 'No se pudo guardar. Reintentar'; b.disabled = !!ok;
              if(ok){
                try{ if(typeof gtag === 'function') gtag('event', 'palabra_guardada', { origen: 'riso' }); }catch(e){}
                var a = document.createElement('a'); a.href = SCRIPT_BASE + 'palabras.html'; a.textContent = 'Ver mis palabras'; a.setAttribute('style', 'margin-left:8px;'); b.after(a);
              }
            }, function(){ b.disabled = false; b.textContent = 'No se pudo guardar. Reintentar'; });
          });
          bub.appendChild(document.createElement('br')); bub.appendChild(b);
        });
      }catch(e){}
    }
    /* Menú de conversaciones: una lista dentro del chat (no en la grilla de botones), una por fila, para que quepa a 320 px. */
    function listaGuiones(l){
      addBotBubble(escapeHtmlLite(l.texto));
      var bs = body.querySelectorAll('.leobot-msg.bot .leobot-bubble'), bub = bs[bs.length - 1]; if(!bub) return;
      var cont = document.createElement('div'); cont.className = 'leobot-guiones'; cont.setAttribute('style', 'display:flex;flex-direction:column;gap:6px;margin-top:10px;');
      (l.items || []).forEach(function(it){
        var b = document.createElement('button'); b.type = 'button'; b.className = 'leobot-opt-btn leobot-guion' + (it.bloqueado ? ' bloqueado' : '');
        b.setAttribute('data-guion', it.id);
        b.setAttribute('style', 'flex-direction:column;align-items:flex-start;gap:2px;min-height:40px;padding:7px 11px;' + (it.bloqueado ? 'opacity:.78;' : ''));
        var t = document.createElement('span'); t.textContent = (it.bloqueado ? '🔒 ' : '') + it.label;
        var n = document.createElement('small'); n.textContent = it.etiqueta || it.nivel || ''; n.setAttribute('style', 'font-weight:500;color:var(--ink-faint,#6B7280);');
        b.appendChild(t); b.appendChild(n);
        b.addEventListener('click', function(){ if(cont.getAttribute('data-usado')) return; cont.setAttribute('data-usado', '1'); Array.prototype.forEach.call(cont.querySelectorAll('button'), function(x){ x.disabled = true; }); try{ it.fn(); }catch(e){} });
        cont.appendChild(b);
      });
      bub.appendChild(cont); scrollToBottom();
    }
    function conversar(pedido){
      datosGuia().then(function(d){
        var G = window.RisoGuia; if(!G) return;
        var ctx = { plan:d.plan, perfil:d.perfil, limite:d.limite };
        G.elegirGuion(uiGuion(ctx), ctx, null, pedido);
      });
    }
    /* Repaso de errores y memoria entre días: dos archivos pequeños, opcionales (si fallan, Riso sigue igual). */
    var EXTRAS = null;
    function cargarExtras(){
      if(!EXTRAS){
        var b = SCRIPT_BASE + 'riso/';
        EXTRAS = Promise.all([window.RisoRepaso ? true : cargarScript(b + 'riso-repaso.js?v=' + RISO_V).catch(function(){ return true; }), window.RisoMemoria ? true : cargarScript(b + 'riso-memoria.js?v=' + RISO_V).catch(function(){ return true; })]).then(function(){ return true; });
      }
      return EXTRAS;
    }
    function correrRepaso(){
      Promise.all([cargarExtras(), Promise.race([refreshMemberStatus(), new Promise(function(r){ setTimeout(r, 2500); })])]).then(function(){
        var RR = window.RisoRepaso;
        if(!RR){ addBotBubble('Ahora no pude preparar el repaso. Inténtalo de nuevo en un momento.'); renderOptions('chat', sugerencias()); return; }
        var plan = accountPlan(), ui = uiGuion({ plan:plan });
        ui.fin = function(rs){ try{ if(rs && typeof gtag === 'function') gtag('event', 'riso_repaso_fin', { bien: rs.bien, total: rs.total, guardado: rs.guardado ? 1 : 0 }); }catch(e){} };
        try{ if(typeof gtag === 'function') gtag('event', 'riso_repaso', { plan: plan }); }catch(e){}
        RR.correr(ui, { plan:plan, backend:(typeof LeoBackend !== 'undefined' ? LeoBackend : null), base:SCRIPT_BASE }).catch(function(){ addBotBubble('Algo falló de mi lado con el repaso. Inténtalo de nuevo en un momento.'); });
      });
    }
    /* La recomendación que Riso acaba de dar (la misma decisión de riso-guia.js) queda en la memoria de la cuenta. */
    function recordarRecomendacion(d){
      try{
        var M = window.RisoMemoria, G = window.RisoGuia;
        if(!M || !G || !d || !d.perfil || !hasSession()) return;
        M.anotarRecomendacion(G.recomendacion(d.perfil, d.plan, { limite:d.limite }), d.perfil);
      }catch(e){}
    }
    function borrarMemoria(soloTexto){
      var ok = false; try{ ok = !!(window.RisoMemoria && window.RisoMemoria.borrar()); }catch(e){}
      var t = ok || !hasSession() ? 'Listo: borré lo que recordaba de nuestras conversaciones en este equipo. Desde ahora empiezo de cero.' : 'No tenía nada guardado de nuestras conversaciones en este equipo.';
      if(soloTexto === true) return t;
      addUserBubble('Borrar lo que recuerdas'); addBotBubble(escapeHtmlLite(t));
      try{ if(typeof gtag === 'function') gtag('event', 'riso_memoria_borrar', {}); }catch(e){}
      return t;
    }
    /* Al abrir otro día: UN seguimiento breve y real (riso/riso-memoria.js + el perfil del servidor). Sin datos, nada. */
    function saludoMemoria(){
      if(!hasSession()) return Promise.resolve(false);
      return cargarExtras().then(function(){
        var M = window.RisoMemoria; if(!M || !M.leer()) return false;
        return cargarGuia().then(function(){ return Promise.all([refreshMemberStatus(), true]); }).then(function(){ return datosGuia(); }).then(function(d){
          if(!isOpen || busy || guionEscribir || history[history.length - 1] !== 'root') return false;
          var sig = null; try{ sig = d.perfil && window.RisoGuia ? window.RisoGuia.recomendacion(d.perfil, d.plan, { limite:d.limite }) : null; }catch(e){}
          var sa = M.saludo(d.perfil, { siguiente:sig });
          if(!sa) return false;
          if(sa.siguio === true && sig) M.anotarRecomendacion(sig, d.perfil);
          addBotBubble(escapeHtmlLite(sa.texto) + '<br><small class="riso-privacidad">' + escapeHtmlLite(sa.privacidad) + '</small>');
          var ops = [];
          if(sa.boton) ops.push(sa.boton.href ? { label:sa.boton.label + ' →', href:destinoPara(sa.boton.href) } : sa.boton.to ? { label:sa.boton.label, to:sa.boton.to } : { label:sa.boton.label, enviar:sa.boton.enviar, texto:true });
          ops.push({ label:sa.borrar.label, accion:function(){ borrarMemoria(); }, texto:true });
          for(var i = ops.length - 1; i >= 0; i--) optionsEl.insertBefore(crearBoton(ops[i]), optionsEl.firstChild);
          try{ if(typeof gtag === 'function') gtag('event', 'riso_memoria_saludo', { siguio: sa.siguio === true ? 'si' : sa.siguio === false ? 'no' : 'tema' }); }catch(e){}
          return true;
        });
      }).catch(function(){ return false; });
    }
    var ultimaQ = '';
    /* La conversación (riso/riso-charla.js, 22 dic 2026): memoria corta de esta pestaña, análisis de oraciones, volver a un
       tema, dos dudas en un mensaje y respuestas breves que se amplían si las piden. Si ese archivo no carga, responde el motor de siempre. */
    var memo = null;
    function memoria(){ var CH = window.RisoCharla; if(!memo && CH){ memo = CH.nueva(); memo.semilla = Math.floor(Date.now() / 1000) % 97; } return memo; }
    function deCharla(x){
      var r = x.r, res = { tipo:'tutor', r:r, intencion:'charla', comprende:true, comp:x.est || null, seguimiento:true };
      var t = r.tema ? ((window.RISO_CONOCIMIENTO || {}).temas || []).filter(function(y){ return y.id === r.tema; })[0] : null; if(t) res = conTema(res, t, accountPlan());
      if(r.articulo) res.links = [{ label:'Clase: ' + r.articuloTitulo, href:r.articulo }];
      return res;
    }
    function textoDe(res){ return res.tipo === 'nodo' ? window.LeoBotAPI.textoNodo(res.nodo) : ((res.r && res.r.texto) || res.texto || ''); }
    /* Una pregunta sin respuesta se guarda una sola vez, con las palabras del alumno y solo si al final no hubo respuesta: los
       intentos internos de otra forma de decirla no se registran (23 dic 2026). */
    var noseAnotado = null;
    function anotarNose(q, plan, tipo){ noseAnotado = { q:q, plan:plan, tipo:tipo }; }
    // Primera lectura; si no sale nada útil, la misma pregunta dicha de otra forma. Un trozo de clase que no habla de lo preguntado no se muestra.
    function responderAfinado(q0){
      var CH = window.RisoCharla, mala = function(r, q){ return !r || r.tipo === 'nose' || r.intencion === 'buscar' || /^No tengo «/.test((r.r && r.r.texto) || '') || (r.tipo === 'tutor' && r.r && r.r.tipo !== 'faq' && (r.clase || r.intencion === 'sitio' || /^En la clase/.test(r.r.texto || '')) && !!prueba(function(){ return CH.ajena(q, (r.r && r.r.texto || '') + ' ' + ((r.r && r.r.ej) || []).map(function(e){ return e && e[0]; }).concat([r.r && r.r.titulo, r.r && r.r.ref, r.r && r.r.refTexto, r.temaObj && r.temaObj.l], (r.links || []).map(function(l){ return l.label; })).join(' ').replace(/-/g, ' ')); })) || (r.tipo === 'nodo' && /^practice_/.test(r.nodo || '') && /\b(explica\w*|teoria|que es)\b/.test(q)); };
      return responderMotor(q0).then(function(r0){
        if(!CH || !mala(r0, q0)) return r0;
        var L = prueba(function(){ return CH.otraForma(q0); }) || [];
        return L.reduce(function(p, q){ return p.then(function(ya){ return ya || responderMotor(q).then(function(r){ return mala(r, q) || r.tipo === 'texto' || r.tipo === 'nodo' ? null : r; }); }); }, Promise.resolve(null)).then(function(r){
          if(r) return r; if(r0 && (r0.tipo === 'nose' || r0.intencion === 'buscar' || /^No tengo «/.test((r0.r && r0.r.texto) || ''))) return r0;
          var pl = accountPlan(), ns = window.RisoSaber.noSe({ plan:pl, ingles:true }); anotarNose(q0, pl, 'ingles');   // mejor decir que no lo sabe que mostrar otro tema
          return { tipo:'nose', texto:ns.texto, links:ns.links, soporte:ns.soporte, ingles:true };
        });
      });
    }
    function responderLocal(q0){
      noseAnotado = null;
      return cargarMotor().then(function(){
        var CH = window.RisoCharla, CPc = window.RisoComprende, m = memoria(), RTc = window.RisoTutor && window.RisoTutor._int;
        if(!CH || !m || !RTc || RTc.tienePII(q0) || (CPc && CPc.seguridad(q0))) return responderMotor(q0);
        var x = prueba(function(){ return CH.antes(q0, m, ctxChat.comp, ctxChat.tiempo); });
        if(!x) return responderAfinado(q0).then(function(res){
          var masE = res && res.tipo === 'texto' && /^No tengo más ejemplos/.test(res.texto || '') && prueba(function(){ return CH.ejemplosDe(ctxChat.comp, m); }); if(masE) return deCharla(masE);   // una oración suelta en inglés: decir si está bien, como si lo hubiera preguntado
          var flojo = res && (res.tipo === 'nose' || res.clase || res.intencion === 'sitio' || (res.r && /^En la clase/.test(res.r.texto || ''))), fr = flojo && prueba(function(){ return CH.frase(q0); }); if(fr) return deCharla(fr);
          var suelta = flojo && prueba(function(){ return CH.suelta(q0); });
          return suelta ? responderMotor(suelta).then(function(r2){ return r2 && r2.tipo === 'tutor' && r2.comprende ? r2 : res; }) : res && res.tipo === 'nose' && /^[A-Za-z' ,.!?-]{8,90}$/.test(q0) && prueba(function(){ return CH.enIngles(q0); }) ? responderMotor('traduce al español: ' + q0).then(function(r3){ return r3 && r3.tipo === 'tutor' && r3.r && r3.r.tipo !== 'partes' && !/^(No tengo|En la clase|Todavía no)/.test(r3.r.texto || '') && /significa|quiere decir|se dice/.test(r3.r.texto || '') ? r3 : res; }) : res;
        });
        if(x.r) return deCharla(x);
        if(x.dialogo) return cargarGuia().then(function(){ var d = prueba(function(){ return CH.dialogo(x.dialogo); }); return d ? deCharla(d) : responderMotor(q0); });
        if(x.conversacion) return cargarGuia().then(function(ok){ return ok ? { tipo:'conversacion', guion:x.conversacion, intencion:'conversacion' } : responderMotor(q0); });
        if('practicar' in x) return practicarEnElSitio(x.practicar);   // Riso no tiene ejercicios propios: lleva a los que ya existen
        if(x.rehacer) return responderMotor(x.rehacer).then(function(res){ if(res && res.tipo === 'nose') return x.prefijo ? res : responderMotor(q0); if(res && x.prefijo){ if(res.r) res.r.texto = x.prefijo + res.r.texto; else if(res.texto) res.texto = x.prefijo + res.texto; } if(res) res.pregunta = x.rehacer; return res; });
        var una = function(q){ var y = prueba(function(){ return CH.antes(q, CH.nueva(), null); }); return y && y.r ? Promise.resolve(deCharla(y)) : responderAfinado(y && y.rehacer || q); };
        return una(x.dos[0]).then(function(a){ return una(x.dos[1]).then(function(b){
          var ma = a && a.tipo !== 'nose' && a.tipo !== 'aclarar' && a.tipo !== 'texto', mb = b && b.tipo !== 'nose' && b.tipo !== 'aclarar' && b.tipo !== 'texto';
          if(!ma && !mb) return responderMotor(q0);
          if(!ma || !mb || a.tipo === 'nodo' || b.tipo === 'nodo'){ var u = ma ? a : b; if(u.tipo === 'nodo') return u; var no = 'De la otra parte, «' + (ma ? x.dos[1] : x.dos[0]) + '», pregúntame aparte y la vemos.'; if(u.r) u.r.texto += ' ' + no; else u.texto += ' ' + no; return u; }
          var corto = function(t){ return CH._int.breve(t)[0]; }, ra = a.r || {}, rb = b.r || {};
          return { tipo:'tutor', r:{ texto:'1. ' + corto(textoDe(a)) + '\n2. ' + corto(textoDe(b)), ej:(ra.ej || []).slice(0, 1).concat((rb.ej || []).slice(0, 1)), tipo:'charla' }, links:(a.links || []).slice(0, 1).concat((b.links || []).slice(0, 1)), intencion:'charla-dos', comprende:true, comp:b.comp || null, temaObj:b.temaObj || a.temaObj || null };
        }); });
      }).then(function(res){ if(res && window.RisoCharla && memo) prueba(function(){ window.RisoCharla.despues(memo, window.RisoCharla.revisar(res)); }); if(res && (res.tipo === 'nose' || /^No tengo «/.test((res.r && res.r.texto) || '')) && noseAnotado && window.RisoSaber) window.RisoSaber.registrarSinRespuesta(q0, noseAnotado.plan, noseAnotado.tipo); noseAnotado = null; if(res && !res.pregunta) res.pregunta = q0; return res; });
    }
    function responderMotor(q0){
      return cargarMotor().then(function(){
        fraseDicha = window.RisoComprende && window.RisoGramatica && window.RisoComprende.esOracion(q0) ? String(q0).trim() : null;
        var CP = window.RisoComprende, GR = window.RisoGramatica, RT = window.RisoTutor && window.RisoTutor._int, pii = !RT || RT.tienePII(q0);
        // Entiende primero (riso/riso-gramatica.js): «ke kiere desir», saludos y rodeos. Después, corregir y transformar frases.
        var q1 = GR && !pii ? GR.descifrar(q0) : q0;
        // Seguridad primero, también con datos personales en el mensaje. Después: seguimiento, tareas, personal, metas y conceptos.
        var sgd = CP && GR ? CP.seguridad(q0) : null;
        // Pedir que redacte algo nuevo (un diálogo, un párrafo, un cuento) no se resuelve con reglas: se reconoce, o va a la IA del miembro.
        if(!sgd && !pii && /\b(?:inventa\w*|escrib[ei]\w*|redacta\w*|crea(?:me)?|hazme|dame)\b.{0,30}\b(?:dialogo|parrafo|cuento|historia|ensayo|poema|redaccion|cancion)\b/.test(GR ? GR._int.low(q1) : '')) { var plR = accountPlan(), ofR = plR !== 'miembro' && !membresiaOfrecida; if(ofR) membresiaOfrecida = true; var nsR = window.RisoSaber.noSe({ plan:plR, ingles:true, ofrecerMembresia:ofR }); window.RisoSaber.registrarSinRespuesta(q0, plR, 'ingles'); return [{ tipo:'nose', texto:nsR.texto, links:nsR.links, ingles:true, intencion:'redactar' }, q0]; }
        if(sgd && sgd.inyeccion) return [{ tipo:'texto', texto:sgd.texto, filtro:'inyeccion', intencion:'inyeccion' }, q0];
        if(sgd) return [{ tipo:'tema', texto:sgd.texto, links:sgd.links, intencion:'seguridad' }, q0];
        var S1 = window.RisoSaber, calc = !pii && S1 && ((S1.aAn && S1.aAn(q1)) || (S1.comparativos && S1.comparativos(q1)));   // «a o an hour», «comparativo de big»: se calculan
        var cr = CP && GR && !pii && !calc && !pideRevisar(q1) ? prueba(function(){ return CP.responder(q0, ctxChat.comp); }) : null;
        if(cr && cr.personal) return datosGuia().then(function(d){
          var rp = CP.respuestaPersonal(cr.personal, d, window.RISO_CONOCIMIENTO); if(!rp) return responderBase(q1).then(function(res){ return [res, q1]; });
          return [{ tipo:'tema', texto:rp.texto, links:rp.links || [], intencion:'personal-' + cr.personal.tipo, guia:true, personal:rp.personal, temaObj:rp.temaObj || null }, q1];
        });
        if(cr){
          var rr = cr.r, res0;
          if(rr.tipo === 'aclarar') res0 = { tipo:'aclarar', texto:rr.texto, opciones:rr.opciones, intencion:'aclarar' };
          else if(rr.tipo === 'meta') res0 = { tipo:'tema', texto:rr.texto, links:rr.links, intencion:'meta' };
          else { res0 = { tipo:'tutor', r:rr, intencion:rr.tipo + (cr.est && cr.est.concepto ? '-' + cr.est.concepto : ''), comprende:true }; if(rr.tema){ var tc0 = ((window.RISO_CONOCIMIENTO || {}).temas || []).filter(function(x){ return x.id === rr.tema; })[0]; if(tc0) res0 = conTema(res0, tc0, accountPlan()); } }
          res0.comp = cr.est; return [res0, q0];
        }
        var gr = GR && !pii ? GR.responder(q1) : null;
        var cf = !gr && CP && !pii && pideRevisar(q1) ? prueba(function(){ return CP.confirmar(q1); }) : null;   // está bien: solo si se comprobó completa
        if(cf){ var rc0 = { tipo:'tutor', r:cf.r, intencion:'confirmar', comprende:true, comp:cf.est }, tcf = ((window.RISO_CONOCIMIENTO || {}).temas || []).filter(function(x){ return x.id === cf.r.tema; })[0]; return [tcf ? conTema(rc0, tcf, accountPlan()) : rc0, q1]; }
        if(gr){
          var tg = gr.tema ? ((window.RISO_CONOCIMIENTO || {}).temas || []).filter(function(x){ return x.id === gr.tema; })[0] || null : null;
          pulir(gr, q1);
          var rg = { tipo:'tutor', r:gr, intencion:'gramatica-' + gr.tipo, comp:{ frase:gr.correcta || null, porque:gr.porque || null } };
          return [tg ? conTema(rg, tg, accountPlan()) : rg, q1];
        }
        return responderBase(q1).then(function(res){
          return res && res.tipo === 'nose' && q1 !== q0 ? responderBase(q0).then(function(r0){ return r0 && r0.tipo !== 'nose' ? [r0, q0] : [res, q1]; }) : [res, q1];
        }).then(function(x){ if(x[0] && x[0].r) pulir(x[0].r, x[1]); return x; });
      }).then(function(x){ var qf = x[1]; return Promise.resolve(conPractica(conCerteza(x[0], qf), qf)).then(function(res){ if(res && res.tipo !== 'nose' && !/^(y|e)\b/i.test(String(qf).trim())) ultimaQ = qf; return res; }); });
    }
    /* Certeza (15 dic 2026): si la pregunta nombra un tema gramatical concreto (mixed conditional, reported speech, subjuntivo,
       pasiva...) y la explicación elegida no habla de él, Riso AI no responde «lo más parecido»: reconoce que aún no lo
       tiene. Es preferible reconocer una limitación que enseñar otra cosa. */
    var ESPECIFICOS = [
      [/\b(mixed|mixto|mixta|mixtos)\b/, /mixed|mixto|mixta/],
      [/\b(reported speech|estilo indirecto|discurso indirecto)\b/, /reported|indirect/],
      [/\bpreguntas? indirectas?\b|\bindirect questions?\b/, /preguntas? indirecta|indirect question/],
      [/\badverbios?\b/, /adverb|always|usually|\bly\b/], [/\bconjunciones?\b/, /conjunci|conector|because/], [/\binterjecci/, /interjec/], [/\bpreguntas (?:con |tipo |de )?wh\b/, /\bwh\b|what|where/],
      [/\b(them|they)\b.*\b(them|they)\b/, /\bthem\b|pronombres objeto/],
      [/\b(subjuntivo|subjunctive)\b/, /subjun/],
      [/\b(causativ\w*|have something done|get something done)\b/, /causativ|something done/],
      [/\b(inversion|invertido|inverted|inversa)\b/, /invers|invert/],
      [/\b(tercer condicional|third conditional|condicional 3|tercer tipo)\b/, /tercer|third|condicional 3/],
      [/\b(condicional cero|zero conditional|condicional 0)\b/, /cero|zero/],
      [/\b(segundo condicional|second conditional|condicional 2)\b/, /segundo|second|condicional 2/],
      [/\b(clausula relativa|clausulas relativas|relative clause|relative clauses|pronombres relativos)\b/, /relativ/],
      [/\b(voz pasiva|pasiva|passive)\b/, /pasiva|passive/],
      [/\b(question tags?|tag questions?|coletillas?)\b/, /tag|coletilla/],
      [/\b(gerundio perfecto|perfect gerund|infinitivo perfecto|perfect infinitive)\b/, /gerundio perfecto|perfect gerund|infinitivo perfecto|perfect infinitive/],
      [/\b(aspecto perfectivo|perfective aspect)\b/, /perfectiv/],
      [/\b(futuro en el pasado|future in the past)\b/, /futuro en el pasado|future in the past/]
    ];
    function conCerteza(res, q0){
      try{
        if(!res || res.comprende || (res.tipo !== 'tutor' && res.tipo !== 'tema') || res.intencion === 'tiempo' || res.guia || res.dificultades || res.intencion === 'ir' || res.intencion === 'buscar') return res;
        var S = window.RisoSaber, n = S._int.norm(q0);
        var txt = S._int.norm(((res.r && res.r.texto) || res.texto || '') + ' ' + ((res.r && res.r.ref) || '') + ' ' + (res.temaObj ? (res.temaObj.l || '') + ' ' + (res.temaObj.id || '') : ''));
        var falta = ESPECIFICOS.some(function(x){ return x[0].test(n) && !x[1].test(txt); }) || (pideRevisar(q0) && (res.clase || res.intencion === 'sitio' || /^En la clase/.test((res.r && res.r.texto) || '')));   // pidió revisar una frase y solo hay una clase parecida: no es una respuesta
        // «¿cuándo se usa so that?»: si lo encontrado por parecido ni siquiera nombra eso, es otra cosa (22 dic 2026).
        if(!falta && (res.clase || res.intencion === 'sitio' || res.tipo === 'tutor') && res.r && res.r.tipo !== 'regla'){ var mU = /^(?:cuando|como|para que) (?:se )?(?:usa|uso|usar|utiliza|sirve)(?: el| la| los| las)? ([a-z']+(?: [a-z']+){0,3})$/.exec(n), wU = mU && mU[1]; if(wU && window.RisoGramatica && !/\b(el|la|los|las|de|en|un|una|para|tiempo|verbo|pasado|presente|futuro|condicional|voz|articulos?|pronombres?|ese|esa|eso)\b/.test(wU) && !/\b(comma|coma|punto)\b/.test(wU)){ var tU = ' ' + S._int.norm(((res.r.texto || '') + ' ' + (res.r.ref || '').replace(/[-/]/g, ' ') + ' ' + (res.r.titulo || '') + ' ' + (res.r.ej || []).map(function(e){ return e && e[0]; }).join(' '))) + ' '; if(!wU.split(/ (?:y|o|and|or|cuando|y cuando) (?:cuando )?/).every(function(p){ var nom = function(w){ return new RegExp('[^a-z]' + w + '[^a-z]').test(tU); }; return nom(p) || (/^(?:(?:am|is|are|was|were|do|does|in|on|at|he|she|it|they|we|some|any|for|since)(?: |$))+$/.test(p) && p.split(' ').every(nom)); })) falta = true; } }
        if(!falta) return res;
        var plan = accountPlan(), ofrecer = plan !== 'miembro' && !membresiaOfrecida; if(ofrecer) membresiaOfrecida = true;
        var ns = S.noSe({ plan:plan, ingles:true, ofrecerMembresia:ofrecer });
        anotarNose(q0, plan, 'ingles');
        return { tipo:'nose', texto:ns.texto, links:ns.links, ingles:true, intencion:'sin-certeza' };
      }catch(e){ return res; }
    }
    /* Al final de una explicación de un tema: UNA práctica de ese tema (la que permite la cuenta) y, si el perfil muestra con
       evidencia que ese tema le cuesta, se lo dice. Una sola vez por tema en la conversación; nunca en respuestas de la
       academia, traducciones o filtros. */
    function conPractica(res, q0){
      try{
        var S = window.RisoSaber, K = window.RISO_CONOCIMIENTO;
        if(!res || !S || !S.cierreTema || !K || (res.tipo !== 'tutor' && res.tipo !== 'tema') || res.filtro || res.mantener || res.intencion === 'ir' || res.intencion === 'buscar' || res.dificultades || res.guia) return res;
        var t = res.temaObj || null;
        if(!t && res.r && res.r.tema) t = K.temas.filter(function(x){ return x.id === res.r.tema; })[0] || null;   // regla exacta (núcleo)
        if(!t && res.intencion === 'leo' && !window.RisoTutor._int.tienePII(q0)) t = S.temaDe(q0, K);          // respuesta escrita por el Profe Leo sobre un tema
        if(!t) return res;
        var explica = res.tipo === 'tutor' || res.intencion === 'leo';
        return perfilPronto(1200).then(function(perfil){
          var plan = accountPlan(), c = S.cierreTema(t, plan, perfil);
          if(!c) return res;
          res.temaObj = res.temaObj || t;
          res.links = (res.links || []).filter(function(l){ return !/^practica\.html\?skill=/.test(l.href || '') && l.href !== c.link.href; });
          res.links.unshift({ label:c.link.label, href:c.link.href, practica:true });
          var nueva = !practicaOfrecida[t.id], personal = c.personal && !personalDicho[t.id];
          if((explica && nueva) || personal) res.cierre = c.texto;
          practicaOfrecida[t.id] = 1; if(c.personal) personalDicho[t.id] = 1;
          if(c.personal) res.personal = true;
          return res;
        });
      }catch(e){ return res; }
    }
    function responderBase(q0){
      return Promise.all([cargarMotor(), Promise.race([refreshMemberStatus(), new Promise(function(r){ setTimeout(r, 1500); })])]).then(function(x){ return x[0]; }).then(function(ok){
        var plan = accountPlan();
        if(!ok) return { tipo:'texto', texto:'No pude cargar mis respuestas. Revisa tu conexión e inténtalo de nuevo en un momento.', opciones:[{ label:'Hablar con Soporte', to:'contact' }] };
        var R = window.RisoTutor._int, S = window.RisoSaber, K = window.RISO_CONOCIMIENTO;
        var TT = window.RisoTiempos, piiT = R.tienePII(q0);
        // 0-) «¿Por qué?» justo después de una corrección (16 dic 2026): se da la razón de ESA corrección, no la teoría general.
        var nPq = S._int.norm(q0);
        if(ctxChat.porque && /^(?:y |pero |ok |vale |y eso )?(?:por que|porque|why|y por que|por que es asi|por que asi|cual es la razon|por que no|y la razon)(?: es asi| no| asi| se dice asi| esta mal)?$/.test(nPq)){
          return { tipo:'tutor', r:{ texto:'La razón: ' + ctxChat.porque + (ctxChat.correcta ? ' Por eso queda: «' + ctxChat.correcta + '».' : ''), tipo:'porque' }, temaObj:ctxChat.temaObj || null, mantener:true };
        }
        // «comparativo de big» → «¿y el superlativo?», «plural de child» → «¿y el pasado?»: la misma palabra con otra forma (16 dic 2026).
        var mFo = /^(?:y|e)\s+(?:el |la |en |su )?(comparativo|superlativo|plural|pasado|participio|gerundio|significado|pronunciacion)$/.exec(nPq);
        if(mFo && ultimaQ){ var mObj = /\b(?:de|del|of)\s+([a-z']+)$/.exec(S._int.norm(ultimaQ)); if(mObj) q0 = mFo[1] + ' de ' + mObj[1]; }
        // 0a) Seguimiento de un tiempo verbal («¿y en negativo?», «otro ejemplo», «¿y en pasado?», «¿por qué?»): 15 dic 2026.
        if(TT && !piiT && ctxChat.tiempo){ var ts0 = TT.seguimiento(q0, ctxChat.tiempo); if(ts0) return deTiempo(ts0, plan, q0); }
        // 0) Seguimiento: la pregunta corta se completa con lo último que se habló.
        var q = q0, sg = R.tienePII(q0) ? null : S.seguimiento(q0, ctxChat);
        if(sg && sg.accion === 'ejemplo'){
          if(sg.con && S.ejemploDe){ var ejc = S.ejemploDe(sg.con, K, ctxChat.ejUsados); if(ejc){ ctxChat.ejUsados = (ctxChat.ejUsados || []).concat([ejc[0]]); return { tipo:'tutor', r:{ texto:'Un ejemplo con «' + sg.con + '»:', ej:[ejc], tipo:'ejemplo' }, mantener:true, palabra:ctxChat.palabra, verbo:ctxChat.verbo, pide:ctxChat.pide }; } }
          if(ctxChat.mas && ctxChat.mas.length){ var ejx = ctxChat.mas.shift(); return { tipo:'tutor', r:{ texto:'Aquí tienes otro ejemplo:', ej:[ejx], tipo:'ejemplo' }, mantener:true, mas:ctxChat.mas, palabra:ctxChat.palabra }; }
          if(ctxChat.temaObj){ var rx = S.recomendar(ctxChat.temaObj, plan); return { tipo:'tema', texto:'No tengo otro ejemplo guardado aquí, pero en estas lecciones del Profe Leo hay muchos más:', links:rx.links, temaObj:ctxChat.temaObj }; }
          var palEj = ctxChat.verbo || (ctxChat.palabra && ctxChat.palabra.en);
          var ejr = palEj && S.ejemploDe ? S.ejemploDe(palEj, K, ctxChat.ejUsados) : null;
          if(ejr){ ctxChat.ejUsados = (ctxChat.ejUsados || []).concat([ejr[0]]); return { tipo:'tutor', r:{ texto:'Un ejemplo con «' + palEj + '»:', ej:[ejr], tipo:'ejemplo' }, mantener:true, palabra:ctxChat.palabra, verbo:ctxChat.verbo, pide:ctxChat.pide }; }
          return { tipo:'texto', texto:'No tengo más ejemplos de eso aquí. Pregúntame por otra palabra, un verbo o un tema y te doy uno.', mantener:true };
        }
        if(sg && sg.accion === 'aclarar' && ctxChat.libro && !ctxChat.aclarado){
          var L0 = ctxChat.libro, E0 = (window.RISO_ERRORES || []).filter(function(e){ return e[0] === L0.n; })[0];
          if(E0){
            ctxChat.aclarado = true;
            return { tipo:'tutor', r:{ texto:'Te lo explico de otra forma. En español decimos «' + E0[4].replace(/\.$/, '') + '», pero en inglés eso no se traduce palabra por palabra: no se dice «' + E0[2] + '», se dice «' + E0[3] + '». ' + E0[5] + (E0[6] ? ' Para recordarlo: ' + E0[6] : '') + ' Si quieres, escríbeme tu propia frase y te digo si está bien.', ej:[[E0[3], E0[4]]], tipo:'libro2' }, hablar:E0[3], mantener:true };
          }
        }
        if(sg && sg.accion === 'aclarar'){
          if(ctxChat.temaObj){ var ra = S.recomendar(ctxChat.temaObj, plan); return { tipo:'tema', texto:'Perdón si no quedó claro. El Profe Leo lo explica paso a paso, con ejemplos, en estas lecciones:', links:ra.links, temaObj:ctxChat.temaObj }; }
          return { tipo:'texto', texto:'Perdón si no quedó claro. Cuéntame con otras palabras qué parte te confundió, o escríbele al equipo de Soporte y te ayudan personalmente.', opciones:[{ label:'Hablar con Soporte', to:'contact' }], mantener:true };
        }
        // «¿y en negativo?», «¿y para preguntar?», «¿y en pasado?» sobre el tema del que se venía hablando (clases del Profe Leo).
        if(sg && sg.accion === 'forma' && ctxChat.temaObj && S.formaTema){
          var ft = S.formaTema(ctxChat.temaObj, sg.forma);
          if(ft && ft.temaNuevo){
            var tn = ft.temaNuevo, ctn = S.claseDeTema(tn, tn.l);
            if(ctn) return conTema({ tipo:'tutor', r:ctn, clase:true }, tn, plan);
            var rn = S.recomendar(tn, plan); if(rn) return { tipo:'tema', texto:rn.texto, links:rn.links, temaObj:tn };
          }
          if(ft && ft.texto) return conTema({ tipo:'tutor', r:ft, clase:true }, ctxChat.temaObj, plan);
          var rf = S.recomendar(ctxChat.temaObj, plan);
          if(rf) return { tipo:'tema', texto:'Eso no lo tengo explicado aquí por separado, pero el Profe Leo lo explica paso a paso, con ejemplos, en estas lecciones:', links:rf.links, temaObj:ctxChat.temaObj };
        }
        if(sg && sg.accion === 'forma-verbo'){
          var vb = sg.verbo, neg = sg.forma === 'negativa';
          var tx = sg.pasado
            ? (neg ? 'En pasado se niega con didn\'t y el verbo vuelve a su forma base: «I didn\'t ' + vb + '». Con todas las personas es igual.' : 'En pasado se pregunta con did al inicio y el verbo en su forma base: «Did you ' + vb + '?». Con todas las personas es igual.')
            : (neg ? 'En presente se niega con don\'t (I, you, we, they) o doesn\'t (he, she, it), y el verbo va en su forma base: «I don\'t ' + vb + '», «She doesn\'t ' + vb + '».' : 'En presente se pregunta con do (I, you, we, they) o does (he, she, it) al inicio, y el verbo va en su forma base: «Do you ' + vb + '?», «Does she ' + vb + '?».');
          var tv = K.temas.filter(function(x){ return x.id === (sg.pasado ? 'pasado-regulares' : 'do-does'); })[0] || null;
          return conTema({ tipo:'tutor', r:{ texto:tx, tipo:'forma-verbo' }, verbo:vb, pide:ctxChat.pide }, tv, plan);
        }
        if(sg && sg.accion === 'tema' && ctxChat.temaObj){ var rt = S.recomendar(ctxChat.temaObj, plan); return { tipo:'tema', texto:rt.texto, links:rt.links, temaObj:ctxChat.temaObj }; }
        if(sg && sg.texto) q = sg.texto;
        // Regla general de seguimiento (15 dic 2026): «plural de child» → «¿y de mouse?», «significado de awesome» → «¿y de cool?»:
        // la misma pregunta anterior con el objeto nuevo. Solo si la anterior tenía la forma «<pregunta> de <objeto>».
        if(!sg && ultimaQ && !R.tienePII(q0)){
          var nY = S._int.norm(q0).replace(/\s*(por favor|porfa)$/, ''), mY = /^(?:y|e)\s+(?:de |del |con |para )?([a-z']+(?: [a-z']+)?)$/.exec(nY);
          var mP = mY && /^(.*\b(?:de|del|of)\s+)(?:el |la |los |las |un |una )?[a-z']+(?: [a-z']+)?$/.exec(S._int.norm(ultimaQ));
          if(mP && !/^(que|como|donde|cuando|por que|cual)\b/.test(mY[1])) q = mP[1] + mY[1];
        }
        else if(/^(y|e)\s+(el\s+|la\s+)?(pasado|participio|gerundio|tercera persona|como|que|cual|cuando|conjuga)\b/i.test(q)) q = q.replace(/^(y|e)\s+(el\s+|la\s+)?/i, '');   // «y el gerundio de swim»: se entiende sola
        var n = R.norm(q), it = R.intencion(n, false), f = R.capaFiltro(q, n, it);
        if(f && SEGURIDAD[f.tipo]) return { tipo:'texto', texto:f.texto, filtro:f.tipo };
        // «Repasar mis errores» (riso/riso-repaso.js) y «olvida lo que hablamos» (riso/riso-memoria.js).
        if(window.RisoRepaso && !R.tienePII(q) && window.RisoRepaso.intencion(q)) return { tipo:'repaso', intencion:'repaso' };
        if(window.RisoMemoria && window.RisoMemoria.pideBorrar(q)) return { tipo:'texto', texto:borrarMemoria(true), intencion:'memoria-borrar' };
        // «¿Qué practico hoy?», «¿cómo voy?», «¿en qué estoy fallando?», «practicar conversación» (riso/riso-guia.js, sin IA).
        var G = window.RisoGuia, gi = G && !R.tienePII(q) ? G.intencion(q) : null;
        if(gi && gi.tipo === 'conversacion') return { tipo:'conversacion', guion:gi.guion, intencion:'conversacion' };
        if(gi){
          return datosGuia().then(function(d){
            var rg = G[gi.tipo === 'recomendar' ? 'recomendacion' : gi.tipo](d.perfil, d.plan, { limite:d.limite });
            recordarRecomendacion(d);
            var bt = rg.boton ? [rg.boton.to ? { label:rg.boton.label, to:rg.boton.to } : { label:rg.boton.label, href:rg.boton.href, practica:true }] : [];
            var meta = gi.tipo === 'recomendar' && d.perfil && d.perfil.objetivo && META_LINK[d.perfil.objetivo];
            if(meta && !bt.some(function(b){ return b.href === meta.href; })) bt.push({ label:meta.label, href:meta.href });   // personalización por meta (8 dic)
            return { tipo:'tema', texto:rg.texto, links:bt, intencion:gi.tipo, guia:true, dificultades:gi.tipo === 'fallas', personal:!!rg.personal, temaObj:null };
          });
        }
        if(S.pideDificultades && !R.tienePII(q) && S.pideDificultades(q)){
          return perfilPronto(2500).then(function(perfil){
            var rd = S.respuestaDificultades(perfil, accountPlan(), K);
            return { tipo:'tema', texto:rd.texto, links:rd.link ? [{ label:rd.link.label, href:rd.link.href, practica:true }] : [], temaObj:rd.temaObj || null, intencion:'dificultades', dificultades:true, personal:!!rd.personal };
          });
        }
        var soc = S.social(q);
        if(soc === 'saludo') return { tipo:'texto', texto:'¡Hola! 👋 Cuéntame qué necesitas: puedo orientarte sobre la academia, tu cuenta y los pagos, y ayudarte con dudas de inglés.' };
        if(soc === 'gracias') return { tipo:'texto', texto:'¡Con gusto! Si te surge otra duda, aquí estoy. Poco a poco y todos los días: así se aprende.', mantener:true };
        if(soc === 'adios') return { tipo:'texto', texto:'¡Hasta pronto! 👋 Cuando vuelvas, aquí estoy. Un poquito de práctica cada día hace la diferencia.' };
        // Gramática que se calcula para cualquier palabra (riso-saber.js, 16 dic 2026): a/an por sonido y comparativos.
        if(!R.tienePII(q)){
          var gc = (S.aAn && S.aAn(q)) || (S.comparativos && S.comparativos(q));
          if(gc){ var tg = K.temas.filter(function(x){ return x.id === gc.tema; })[0] || null; var rg0 = { tipo:'tutor', r:gc, palabra:gc.palabra ? { en:gc.palabra } : null }; return tg ? conTema(rg0, tg, plan) : rg0; }
          var nSig = S._int.norm(q), pideSig = /\b(sigue|siguiente|viene|cual hago|que hago|curso (?:hago|tomo|sigo|estudio)|ahora que|ahora cual)\b.*\b(despues|luego) (de|del)\b|\b(despues|luego) (de|del) .*\b(que|cual)\b.*\b(sigue|viene|hago)\b/.test(nSig), acabo = /^(?:ya )?(?:termin|acab|complet|aprob)\w* .*\bcursos?\b/.test(nSig);
          if(pideSig || acabo){
            var tS = S.temaDe(q, K) || temaDeCursoNombrado(nSig, K), sS = tS && siguienteCurso(tS);
            if(tS && tS.c && (sS || acabo)){
              var lS = sS ? [{ label:'Siguiente curso: ' + sS[1], href:'academia.html#/curso/' + sS[0] }] : [], rS = S.recomendar(tS, plan);
              return { tipo:'tema', texto:(acabo ? '¡Felicidades por terminar «' + tS.c[1] + '»! ' : '') + (sS ? (acabo ? 'El siguiente curso de la ruta es «' : 'Después de «' + tS.c[1] + '», el siguiente curso de la ruta es «') + sS[1] + '»: ' + sS[2] : 'Era el último curso de la ruta. Ahora te conviene practicar lo que aprendiste y repasar tus errores.'), links:lS.concat((rS && rS.links || []).filter(function(l){ return /practica/.test(l.href || ''); }).slice(0, 1)), temaObj:tS, intencion:'practicar-siguiente' };
            }
          }
          var cp = S.cursoPedido ? S.cursoPedido(q) : null, tc = cp ? K.temas.filter(function(x){ return x.id === cp && x.c; })[0] : null;
          if(tc){
            var rc = S.recomendar(tc, plan), gratisC = !!tc.c[2];
            var txC = 'Sí: en la academia está el curso «' + tc.c[1] + '», 5 lecciones cortas con el Profe Leo, con evaluación e insignia al final. ' +
              (gratisC ? (plan === 'visitante' ? 'Es gratis completo con una cuenta gratis.' : 'Lo tienes gratis completo con tu cuenta.') : plan === 'miembro' ? 'Lo tienes incluido en tu membresía.' : 'Es para miembros; mientras tanto puedes practicar el tema gratis.');
            var lc = (rc && rc.links || []).slice(); if(!lc.some(function(l){ return /academia/.test(l.href || ''); })) lc.unshift({ label:'Ver la academia →', href:'academia.html' });
            return { tipo:'tema', texto:txC, links:lc, temaObj:tc, intencion:'curso-pedido' };
          }
        }
        // Tiempos verbales (riso/riso-tiempos.js, sin IA): reglas revisadas, antes que cualquier coincidencia aproximada, para no
        // contestar nunca un tiempo con la explicación de otro. Una frase que corrige el libro del Profe Leo se deja al libro.
        if(TT && !R.tienePII(q)){
          var tr0 = TT.responder(q, { verboEspanol:S.verboEspanol });
          if(tr0 && !(tr0.tipo === 'tiempo-correccion' && S.errorLibro && S.errorLibro(q))) return deTiempo(tr0, plan, q0);
        }
        // Lo que el Profe Leo le enseñó a Riso (tools/tutor/respuestas-leo.txt) y el mapa completo del sitio («todos los links», «llévame a...»).
        var sinDatos = !R.tienePII(q);
        var rl = sinDatos && S.respuestaLeo ? S.respuestaLeo(q, plan) : null;
        if(rl) return { tipo:'tema', texto:rl.texto, links:rl.links, intencion:'leo' };
        var mp = sinDatos && S.mapa ? S.mapa(q, plan) : null;
        if(mp && mp.tipo === 'mapa') return { tipo:'mapa', texto:mp.texto, html:mp.html, grupo:mp.grupo, intencion:'mapa' };
        // «llévame a...» gana, salvo que la ayuda oficial tenga una respuesta propia para eso (videos, progreso, precios, app...).
        var sOf = mp && mp.tipo === 'ir' ? S.responder(q) : null;
        if(mp && mp.tipo === 'ir' && !(sOf && NODES[sOf.nodo] && OFICIAL_GANA[sOf.nodo])) return { tipo:'tema', texto:mp.texto, links:mp.links, intencion:'ir' };
        var pd = sinDatos ? practicaPedida(q, n, plan, S, K) : null;   // «quiero seguir practicando to be», «terminé el curso de can, ¿qué sigue?» (9 dic)
        if(pd) return pd;
        var esLengua = /^(?:cual es el |el )?plural de /.test(n) || (S.esFrase && S.esFrase(q)) || /^(?:y )?como (?:le |les )?(?:pregunto|digo|explico|aviso|se pregunta|puedo preguntar|puedo decir)\b/.test(n);   // pide una frase en inglés: nunca es Soporte (8 dic)   // «plural de apple» no es la app; «¿cómo pregunto a qué hora cierran?» no es el horario de la academia (8 dic)
        var s = (R.tienePII(q) || esLengua) ? null : S.responder(q);
        if(s && NODES[s.nodo]){
          var t0 = NODOS_GENERALES[s.nodo] && !/\b(do you have|what (courses|lessons|classes))\b/i.test(q) && !(S.sinCurso && S.sinCurso(q)) ? S.temaDe(q, K) : null;   // «¿hay curso de futuro perfecto?» no es el curso de will   // «what courses do you have»: have no es el tema   // «¿tienen curso de pasado simple?»: lo concreto, no la lista general
          if(t0){ var r0 = S.recomendar(t0, plan); return { tipo:'tema', texto:r0.texto, links:r0.links, temaObj:t0, intencion:s.intencion }; }
          return { tipo:'nodo', nodo:s.nodo, intencion:s.intencion, dispositivo:S.dispositivo(q) };
        }
        if(f){
          if(f.tipo === 'identidad') return { tipo:'nodo', nodo:'risoInfo', intencion:'identidad' };
          if(f.tipo === 'soporte' && NODES[f.soporte]) return { tipo:'nodo', nodo:f.soporte, intencion:'soporte' };
          if(f.tipo === 'saludo') return { tipo:'texto', texto:'¡Hola! 👋 Cuéntame qué necesitas: puedo orientarte sobre la academia, tu cuenta y los pagos, y ayudarte con dudas de inglés.' };
          if(f.tipo === 'aclarar') return { tipo:'texto', texto:f.texto, opciones:(f.opciones || []).map(function(o){ return o.nodo ? { label:o.label, to:o.nodo } : { label:o.label, enviar:o.enviar }; }) };
          return { tipo:'texto', texto:f.texto, filtro:f.tipo };
        }
        // Dudas básicas con la regla exacta (is/are, few/little, pasado simple): antes que cualquier búsqueda aproximada.
        var nc = R.tienePII(q) || !S.nucleo ? null : S.nucleo(q);
        if(nc) return { tipo:'tutor', r:nc, palabra: nc.palabra || null, mas: nc.mas || null };   // su práctica (una sola) la agrega conPractica con nc.tema
        if(!tutorLocal) tutorLocal = window.RisoTutor.crear({ plan:'visitante' });   // sin «generar»: nunca llama a un modelo
        var pii = R.tienePII(q);
        // Una oración en presente continuo sola («i am waiting for you»): está bien armada y se explica qué significa (9 dic 2026).
        var contC = !pii && S.continuoEn ? S.continuoEn(q) : null;   // la regla exige la oración completa: sujeto + am/is/are + verbo de la tabla
        if(contC) return { tipo:'tutor', r:Object.assign({}, contC, { texto:(contC.correcta ? '' : /no lo traduzco/.test(contC.texto) ? 'La estructura está bien armada. ' : 'Está bien dicha. ') + contC.texto }), palabra:contC.palabra };
        // Una frase en inglés para revisar: primero el libro del Profe Leo (100 errores comunes).
        var libro = !pii && (it.tipo === 'correccion' || pareceIngles(q)) ? S.errorLibro(q) : null;
        if(libro) return conLibro(libro, S, K, plan);
        var inc = pii || !S.incontable ? null : S.incontable(q);   // «se dice informations?» (15 dic 2026)
        if(inc) return { tipo:'tutor', r:inc, hablar:inc.termino };
        // Números como los escribe la gente («15 mil», «quince mil», «$20», «25%», «3/4», «primero»).
        var num = pii ? null : S.numeros(q);
        if(num) return { tipo:'tutor', r:num };
        // Verbos en español: «pasado de comer», «conjuga dormir».
        var ve = pii ? null : S.verboEspanol(q), qt = ve ? ve.pregunta : q;
        qt = qt.replace(/\b(pasado|participio|gerundio|tercera persona|presente)\s+(de|del)\s+(el\s+)?(verbo|berbo|vervo)\s+/i, '$1 de ');   // «pasado del verbo eat» (9 dic 2026)
        return tutorLocal.preguntar(qt).then(function(r){
          var t = S.temaDe(q, K);
          if(r && (r.capa === 2 || r.capa === 3)){
            var verbo = ve ? ve.en.split(' ')[0] : (it.tipo === 'conjugacion' ? it.objeto : null);
            if(ve) r = Object.assign({}, r, { texto: '«' + ve.es + '» en inglés es «' + ve.en + '». ' + r.texto });
            if(r.tipo === 'pronunciacion' && S.letraMuda){ var lm = S.letraMuda(r.termino || it.objeto); if(lm) r = Object.assign({}, r, { texto: r.texto + ' ' + lm }); }   // «island»: la s no suena (8 dic)
            return conTema({ tipo:'tutor', r:r, verbo:verbo, pide:verbo ? ((ve ? ve.pide : it.pide) === 'todo' ? 'pasado' : (ve ? ve.pide : it.pide)) : null, palabra:r.termino ? { en:r.termino } : (function(){ var mq = /(?:^|\s)(?:que|q|ke) significa ([a-z]+(?: [a-z]+)?)$/.exec(String(q).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim()); return mq ? { en:mq[1] } : null; })() }, r.capa === 3 || r.tipo === 'glosario' ? t : null, plan);
          }
          if(ve) return { tipo:'tutor', r:{ texto:'«' + ve.es + '» en inglés es «' + ve.en + '».', tipo:'verbo' } };
          var prn = (!pii && it.tipo === 'pronunciacion' && S.pronunciacion) ? S.pronunciacion(it.objeto) : null;   // IPA del vocabulario del sitio (15 dic 2026)
          if(prn) return { tipo:'tutor', r:prn, hablar:prn.termino, palabra:{ en:prn.termino } };
          var sg2 = pii ? null : S.significado(q);
          if(sg2) return { tipo:'tutor', r:sg2, palabra:sg2.palabra, mas:sg2.mas };
          var tr = pii ? null : S.traducir(q);
          if(tr) return { tipo:'tutor', r:tr, palabra:tr.palabra, mas:tr.mas };
          var pideSignif = /^(que significa|que quiere decir|traduce|traduceme|como se traduce|que es en espanol)\b/.test(S._int.norm(q));   // pide traducir, no corregir
          var lb = pii || pideSignif ? null : S.errorLibro(q);
          if(lb) return conLibro(lb, S, K, plan);
          var fs1 = pii || !S.fraseSimple ? null : S.fraseSimple(q);   // «cómo digo que trabajo en un hospital» (9 dic)
          if(fs1) return { tipo:'tutor', r:fs1, palabra:fs1.palabra };
          // Frases sencillas español ↔ inglés con reglas (riso/riso-traductor.js, sin IA): solo si todo es seguro.
          var trd = pii || !window.RisoTraductor ? null : window.RisoTraductor.responder(q0);
          if(trd && trd.noSe && !trd.frase){ var ofT = plan !== 'miembro' && !membresiaOfrecida; if(ofT) membresiaOfrecida = true; var nsT = S.noSe({ plan:plan, ingles:true, ofrecerMembresia:ofT }); anotarNose(q0, plan, 'ingles'); return { tipo:'nose', texto:nsT.texto, links:nsT.links, ingles:true, intencion:'traduccion-sin-certeza' }; }
          if(trd && !trd.noSe){ var tTr = trd.tema && K.temas ? K.temas.filter(function(x){ return x.id === trd.tema; })[0] : null; var rTr = { tipo:'tutor', r:{ texto:trd.texto, ej:trd.ej, tipo:'traduccion', tema:trd.tema || null }, palabra:trd.palabra || null, intencion:'traduccion' }; return tTr ? conTema(rTr, tTr, plan) : rTr; }
          // Una frase con un verbo conjugado («juega muy bien») no se traduce palabra por palabra: el «por partes» enseñaría algo falso.
          var conVerbo = trd && trd.noSe && trd.frase && window.RisoTraductor.tieneVerbo && (function(){ var mF = /[«"“]([^»"”]+)[»"”]/.exec(q0); return window.RisoTraductor.tieneVerbo(mF ? mF[1] : S._int.norm(q0).replace(/^(como se dice|como digo|traduce|traduceme)\s+/, '')); })();
          if(conVerbo){ var ofV = plan !== 'miembro' && !membresiaOfrecida; if(ofV) membresiaOfrecida = true; var nsV = S.noSe({ plan:plan, ingles:true, ofrecerMembresia:ofV }); anotarNose(q0, plan, 'ingles'); return { tipo:'nose', texto:nsV.texto, links:nsV.links, ingles:true, intencion:'traduccion-sin-certeza' }; }
          var pp = pii || !S.porPartes ? null : S.porPartes(q);
          if(pp){ anotarNose(q0, plan, 'ingles'); return { tipo:'tutor', r:pp }; }   // pista honesta; la frase completa se anota para aprenderla
          // Pronunciación y explicaciones: las fichas revisadas de Riso con un umbral más flexible (sin IA).
          var fq = pii || !/^(pronunciacion|explicacion|otra)$/.test(it.tipo) ? null : R.capaFaq(q, K, 0.45);
          if(fq) return conTema({ tipo:'tutor', r:fq }, t, plan);
          var cl = pii ? null : S.clases(q);
          // «¿cuándo va la s en los verbos?»: si el tema se nombró con claridad y la coincidencia suelta es de otra clase, manda el tema.
          if(cl && t && t.art && S.temaAlias && S.temaAlias(q, K) === t && String(cl.ref || '').split('#')[0] !== t.art) cl = null;
          if(cl) return conTema({ tipo:'tutor', r:cl, clase:true }, t, plan);
          var fpq = t && S.formaPedida ? S.formaPedida(S._int.norm(q)) : null, fq2 = fpq && fpq !== 'pasado' ? S.formaTema(t, fpq) : null;
          if(fq2 && fq2.texto) return conTema({ tipo:'tutor', r:fq2, clase:true }, t, plan);
          if(t){
            var ct = S.claseDeTema(t, q);   // explica con la clase de ese tema y después da los enlaces
            if(ct) return conTema({ tipo:'tutor', r:ct, clase:true }, t, plan);
            var rec = S.recomendar(t, plan); return { tipo:'tema', texto:rec.texto, links:rec.links, temaObj:t };
          }
          // «Sabe todo el sitio» (riso/riso-sitio.js, sin IA): las clases y el glosario del Profe Leo, solo si la coincidencia es clara.
          if(!pii) return buscarEnSitio(q).then(function(rs){ return rs ? { tipo:'tutor', r:rs, intencion:'sitio' } : sinSitio(); });
          return sinSitio();
          function sinSitio(){
          if(it.tipo === 'pronunciacion' && it.objeto && /^[a-z' -]{1,40}$/i.test(it.objeto) && puedeHablar())
            return { tipo:'tutor', r:{ texto:(S.letraMuda && S.letraMuda(it.objeto) ? S.letraMuda(it.objeto) + ' ' : '') + 'Todavía no tengo explicada con sonidos la pronunciación de «' + it.objeto + '». Mientras, puedes escucharla con la voz de tu navegador (no es la voz del Profe Leo).', tipo:'pron' }, hablar: it.objeto };
          var ingles = /^(traduccion|significado|pronunciacion|conjugacion|correccion|explicacion|seguimiento)$/.test(it.tipo) || S._int.LENGUA.test(S._int.norm(q)) || pareceIngles(q);
          var guia = null; try{ guia = R.capaBusqueda(q, K); }catch(e){}
          var pg = !ingles && !pii && S.buscarPaginas ? S.buscarPaginas(q, plan, 0.75, 3) : [];
          if(pg.length){
            anotarNose(q0, plan, 'academia');
            return { tipo:'tema', texto:'No tengo una respuesta exacta para eso, pero esto del sitio te puede servir:', links:pg.map(function(d){ return { label:d.t + (d.nota ? ' (' + d.nota + ')' : ''), href:d.u }; }), intencion:'buscar' };
          }
          var ofrecer = ingles && plan !== 'miembro' && !membresiaOfrecida; if(ofrecer) membresiaOfrecida = true;
          var ns = S.noSe({ plan:plan, ingles:ingles, guia:guia, ofrecerMembresia:ofrecer });
          anotarNose(q0, plan, ingles ? 'ingles' : 'academia');
          return { tipo:'nose', texto:ns.texto, links:ns.links, soporte:ns.soporte, ingles:ingles };
          }
        });
      });
    }
    /* Índice del sitio (riso/riso-sitio.js + riso/riso-sitio-indice.js): se descarga solo cuando una pregunta llega hasta aquí.
       Si tarda o falla, Riso sigue como siempre (nunca se queda esperando más de 4 segundos). */
    var SITIO = null;
    function buscarEnSitio(q){
      if(!SITIO) SITIO = (window.RisoSitio ? Promise.resolve(true) : cargarScript(SCRIPT_BASE + 'riso/riso-sitio.js?v=' + RISO_V).then(function(){ return !!window.RisoSitio; }, function(){ SITIO = null; return false; }));
      return Promise.race([SITIO.then(function(ok){ return ok ? window.RisoSitio.responder(q, SCRIPT_BASE, RISO_V) : null; }), new Promise(function(r){ setTimeout(function(){ r(null); }, 4000); })]).catch(function(){ return null; });
    }
    /* Respuesta del libro «100 errores comunes en inglés»: la corrección, la clase del tema si existe y el libro. */
    function conLibro(lb, S, K, plan){
      var res = conTema({ tipo:'tutor', r:lb, libro:lb.n }, S.temaDe(lb.correcta, K), plan);
      if(!appMode()) res.links = (res.links || []).slice(0, 2).concat([{ label:'Libro: 100 errores comunes', href:'libro-100-errores-comunes-ingles.html' }]);
      return res;
    }
    function sugerencias(){
      return [{ label:'¿Cuánto cuesta?', enviar:'¿Cuánto cuesta la membresía?' }, { label:'¿Qué es gratis?', to:'free' }, { label:'Instalar la app', to:'app' }, { label:'Reportar un problema', to:'reportBug' }];
    }
    function htmlTutor(r){
      var h = escapeHtmlLite(r.texto).replace(/\n/g, '<br>'), lista = (r.tipo === 'ejemplos' || (r.ej || []).length > 2);
      (r.ej || []).slice(0, lista ? 5 : 2).forEach(function(e, i){ if(e && e[0]) h += '<br><br>' + (lista ? (i + 1) + '. ' : '') + '<em>' + escapeHtmlLite(e[0]) + '</em>' + (e[1] ? '<br>' + escapeHtmlLite(e[1]) : ''); });
      return h;
    }
    function intencionDe(res){ return (res.intencion || res.filtro || (res.temaObj && res.temaObj.id) || (res.r && res.r.tipo) || (res.ingles ? 'ingles' : '')).toString().slice(0, 40); }
    function medir(res){
      try{ if(typeof gtag === 'function') gtag('event', 'riso_chat_local', { personal: res.personal ? 1 : 0, practica: (res.links || []).some(function(l){ return l.practica; }) ? 1 : 0, resultado: res.tipo, nodo: res.nodo || '', intencion: intencionDe(res), plan: accountPlan() }); }catch(e){}
      rpcRiso('riso_contar', { p_resultado: res.tipo === 'aclarar' ? 'texto' : res.tipo, p_intencion: intencionDe(res) });
    }
    /* Medición en Supabase (15 dic 2026): cuántas respuestas da Riso sin IA y cuántas no supo, sin el texto ni datos de la
       cuenta (riso_contar); el plan lo decide el servidor. Con sesión, el servidor anota además que ese alumno usó a Riso ese
       día (solo un número), para comparar activación, retención y conversión en el reporte semanal. Nunca espera la respuesta;
       si la función no existe (404) se apaga para esta página. */
    var medirOff = false;
    function rpcRiso(fn, args){
      if(medirOff) return;
      try{
        if(typeof LeoBackend !== 'undefined' && LeoBackend.isConfigured && LeoBackend.isConfigured() && sessionCache && LeoBackend.getClient){
          var cl = LeoBackend.getClient();
          if(cl && cl.rpc){ Promise.resolve(cl.rpc(fn, args)).then(function(r){ if(r && r.error && /PGRST202|404/.test(String(r.error.code || r.error.status || ''))) medirOff = true; }, function(){}); return; }
        }
        if(typeof SUPABASE_URL === 'undefined' || typeof SUPABASE_ANON_KEY === 'undefined' || typeof fetch !== 'function') return;
        fetch(SUPABASE_URL + '/rest/v1/rpc/' + fn, { method:'POST', keepalive:true,
          headers:{ apikey:SUPABASE_ANON_KEY, Authorization:'Bearer ' + SUPABASE_ANON_KEY, 'Content-Type':'application/json' },   // eslint-disable-line no-undef
          body:JSON.stringify(args) }).then(function(r){ if(r && r.status === 404) medirOff = true; }, function(){});
      }catch(e){}
    }
    /* «¿Te ayudó?» bajo las respuestas de inglés sin IA (15 dic 2026). 👍 solo suma; 👎 guarda la pregunta y la respuesta,
       limpias y sin datos de la cuenta, para que el Profe Leo las revise (riso_valorar). Una sola valoración por respuesta. */
    var ultimaPregunta = '';
    function ofrecerVoto(row, res){
      try{
        if(!row || !row.parentNode) return;
        var pregunta = ultimaPregunta, respuesta = ((row.querySelector('.leobot-bubble') || {}).textContent || '').replace(/\s+/g, ' ').trim();
        var v = document.createElement('div');
        v.className = 'riso-voto';
        v.innerHTML = '<span>¿Te ayudó?</span><button type="button" data-v="1" aria-label="Sí, me ayudó">👍</button><button type="button" data-v="-1" aria-label="No me ayudó">👎</button>';
        v.addEventListener('click', function(e){
          var b = e.target && e.target.closest ? e.target.closest('button[data-v]') : null; if(!b || v.getAttribute('data-hecho')) return;
          v.setAttribute('data-hecho', '1');
          var voto = +b.getAttribute('data-v');
          v.innerHTML = '<span>' + (voto > 0 ? '¡Gracias por contarme!' : 'Gracias. El Profe Leo revisará esta respuesta para mejorarla.') + '</span>';
          rpcRiso('riso_valorar', { p_voto: voto, p_resultado: res.tipo, p_intencion: intencionDe(res), p_pregunta: voto < 0 ? pregunta.slice(0, 300) : '', p_respuesta: voto < 0 ? respuesta.slice(0, 1200) : '' });
          try{ if(typeof gtag === 'function') gtag('event', 'riso_voto', { voto: voto > 0 ? 'si' : 'no', resultado: res.tipo, intencion: intencionDe(res), plan: accountPlan() }); }catch(e2){}
        });
        row.parentNode.insertBefore(v, row.nextSibling);
        if(typeof scrollToBottom === 'function') scrollToBottom();
      }catch(e){}
    }
    var fraseDicha = null;   // la oración en inglés que acaba de escribir el alumno: «ahora en negativo» se refiere a ella
    function prueba(f){ try{ return f(); }catch(e){ return null; } }   // un fallo en la capa nueva nunca deja a Riso sin responder: sigue el motor de siempre
    // Últimos detalles del motor de siempre: «on Saturdays», nunca «the saturdays»; y si de un texto largo solo se revisó una parte, se dice.
    function pulir(r, q){
      if(window.RisoTraductor && window.RisoTraductor.dias) window.RisoTraductor.dias(r);
      if(r.texto) r.texto = r.texto.replace(/([a-z])\.»\./g, '$1».');
      if(r.correcta && pideRevisar(q) && String(q).replace(/^[^:]*:/, '').trim().split(/\s+/).length > String(r.correcta).split(/\s+/).length * 1.6 + 2) r.texto += ' Solo revisé esa parte. Envíame las demás oraciones una por una.';
    }
    function pideRevisar(q){ return !/^\W*(?:y |pero )?por ?qu[eé](?=\s|$)/i.test(q) && /\b(corri[gj]\w*|revisa\w*|est[aá] (?:bien|mal|correct[oa])|es correct[oa]|bien (?:dich|escrit)[oa]|is (?:it|this) correct)\b/i.test(q) && (String(q).match(/["«“]/g) || []).length < 3 && !/\b(ing|adjetivos?|verbos? de estado)\b/i.test(q); }
    function recordar(res){
      try{
        var M = window.RisoMemoria;
        if(M && hasSession()){
          if(res.temaObj) M.anotarTema(res.temaObj);
          else if(res.intencion === 'sitio' && res.r && res.r.ref) M.anotarTema({ id:res.r.ref, l:res.r.titulo });
        }
      }catch(e){}
      if(window.RisoCharla && memo) prueba(function(){ window.RisoCharla.anotar(memo, res.pregunta, res); });
      if(res.mantener) return;
      if(res.tipo === 'aclarar'){ ctxChat = {}; return; }
      var masT = (res.mas || []).slice();
      if(!masT.length && res.temaObj && window.RisoSaber && window.RisoSaber.ejemplosTema){
        var vistosE = ((res.r && res.r.ej) || []).map(function(e){ return e && e[0]; });
        masT = window.RisoSaber.ejemplosTema(res.temaObj).filter(function(e){ return vistosE.indexOf(e[0]) < 0; }).slice(0, 6);
      }
      ctxChat = { comp: res.comp || compDe(res) || (fraseDicha ? { frase:fraseDicha } : null) || (window.RisoComprende && res.temaObj ? Object.assign(window.RisoComprende.desdeTema(res.temaObj.id), { tabla:!!(res.verbo || (res.tiempoCtx && res.tiempoCtx.verbo)) }) : null), tiempo: res.tiempoCtx || null, nodo: res.tipo === 'nodo' ? res.nodo : null, temaObj: res.temaObj || null, palabra: res.palabra || null, verbo: res.verbo || null, pide: res.pide || null, mas: masT, numero: !!(res.r && res.r.tipo === 'numero'), libro: res.r && res.r.tipo === 'libro' ? { n: res.r.n } : null, porque: porqueDe(res), correcta: res.r && (res.r.correcta || null), ejUsados: (res.r && Array.isArray(res.r.ej) ? res.r.ej.map(function(e){ return e && e[0]; }).filter(Boolean) : []) };   // 8-dic: el «otro ejemplo» no repite el que ya se mostró
    }
    // Lo que tradujo o corrigió el motor de siempre también se puede seguir: «¿y en pasado?», «¿cómo lo pregunto?».
    function compDe(res){
      var CP = window.RisoComprende, r = res && res.r; if(!CP || !r) return null;
      var f = r.correcta || (/^(Se dice|Así se dice|Casi|Está bien)/.test(r.texto || '') && (/«([^»]{5,120})»/.exec(r.texto) || [])[1]) || null;
      if(!f) return null; if(!CP.analizar(f)) f = null; var por = String(r.texto || '').replace(/^Casi\. (?:Se dice|Lo correcto es) «[^»]*»(?:,? (?:y )?no «[^»]*»)?\.? ?/, '');
      if(!f && !/^Casi/.test(r.texto || '')) return null;
      return { frase:f ? String(f).replace(/([^.?!])$/, '$1.') : null, tema:res.temaObj ? res.temaObj.id : null, porque:/^Casi/.test(r.texto || '') && por.length > 12 ? por : null, concepto:res.temaObj ? (CP.desdeTema(res.temaObj.id) || {}).concepto || null : null, ej:0 };
    }
    /* Invitación a registrarse o a la membresía: UNA vez por visita, solo después de que Riso ya ayudó varias veces
       (3 respuestas útiles para un visitante, 4 para una cuenta gratis). Nunca a miembros ni dentro de la app de Android. */
    var utiles = 0;
    function invitacion(res){
      if(res.tipo !== 'tutor' && res.tipo !== 'tema') return null;
      utiles++;
      var plan = accountPlan(), k = 'riso_invitacion_v1';
      try{ if(sessionStorage.getItem(k) === '1') return null; }catch(e){}
      var r = null;
      if(plan === 'visitante' && utiles === 3) r = { texto:'Por cierto: con una cuenta gratis guardas tu progreso, haces completos los cursos TO BE y Pasado simple y Riso AI te explica hasta ' + explicacionesGratis() + ' errores al día. No pide tarjeta.', op:{ label:'Crear mi cuenta gratis →', href:'miembros.html' } };
      else if(plan === 'gratis' && utiles === 4 && !appMode()) r = { texto:'Si quieres avanzar más rápido, la membresía te da todos los cursos de la Academia, práctica sin límite y el chat de Riso AI para cualquier duda de inglés.', op:{ label:'¿Qué incluye la membresía?', to:'members' } };
      if(r){ try{ sessionStorage.setItem(k, '1'); }catch(e){} }
      return r;
    }
    /* Escuchar en inglés con la voz del navegador (gratis, sin servidores). No es la voz del Profe Leo ni la del sitio. */
    function puedeHablar(){ try{ return !!(window.speechSynthesis && window.SpeechSynthesisUtterance); }catch(e){ return false; } }
    function hablar(t){
      try{
        var u = new SpeechSynthesisUtterance(String(t).slice(0, 200)); u.lang = 'en-US'; u.rate = 0.9;
        var vs = window.speechSynthesis.getVoices() || [], v = vs.filter(function(x){ return /^en(-|_)US/i.test(x.lang); })[0] || vs.filter(function(x){ return /^en/i.test(x.lang); })[0];
        if(v) u.voice = v;
        window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
      }catch(e){}
    }
    /* «Dilo tú» (pronunciación con el reconocimiento de voz del navegador, costo 0). INTERRUPTOR APAGADO: con false no se
       muestra el botón ni se descarga riso/riso-pronunciar.js. Para probarlo en privado: localStorage «riso.pronunciar» = «1». */
    var RISO_PRONUNCIAR = false;
    function pronunciarActivo(){ try{ return RISO_PRONUNCIAR || window.localStorage.getItem('riso.pronunciar') === '1'; }catch(e){ return RISO_PRONUNCIAR; } }
    var PRON = null;
    function cargarPronunciar(){ if(!PRON) PRON = (window.RisoPronunciar ? Promise.resolve() : cargarScript(SCRIPT_BASE + 'riso/riso-pronunciar.js?v=' + RISO_V)).then(function(){ return window.RisoPronunciar || null; }, function(){ PRON = null; return null; }); return PRON; }
    function practicarPronunciacion(frase){
      optionsEl.innerHTML = '';
      var otra = [{ label:'🔊 Escuchar', hablar:frase }, { label:'🎤 Intentar otra vez', pronunciar:frase }];
      cargarPronunciar().then(function(P){
        if(!P){ addBotBubble('Ahora no pude preparar la práctica de pronunciación. Inténtalo en un momento.'); renderOptions('chat', [otra[0]]); return; }
        if(!P.soportado()){ addBotBubble(escapeHtmlLite(P.NO_SOPORTE)); renderOptions('chat', [otra[0]].concat(sugerencias()).slice(0, 4)); return; }
        try{ if(!sessionStorage.getItem('riso_pron_aviso')){ sessionStorage.setItem('riso_pron_aviso', '1'); addBotBubble(escapeHtmlLite(P.AVISO)); } }catch(e){}
        addBotBubble('Te escucho: di «' + escapeHtmlLite(frase) + '».');
        P.escuchar(function(dicho){
          var ev = P.evaluar(dicho, frase);
          try{ if(typeof gtag === 'function') gtag('event', 'riso_pronunciar', { estado: ev.estado, pct: ev.pct || 0 }); }catch(e){}
          addBotBubble(escapeHtmlLite(ev.texto));
          renderOptions('chat', otra.concat(sugerencias()).slice(0, 4));
        });
      });
    }
    /* La práctica del tema va como primer botón: es la única sugerencia de práctica de la respuesta. */
    function primeroPractica(op, res){
      var pl = (res.links || []).filter(function(l){ return l.practica; })[0]; if(!pl) return op;
      var i = -1; op.forEach(function(o, k){ if(i < 0 && o.href === pl.href) i = k; });
      if(i > 0){ var x = op.splice(i, 1)[0]; op.unshift(x); }
      return op;
    }
    function enlaces(links){ return (links || []).map(function(l){ return l.to ? { label:l.label, to:l.to } : { label:l.label + ' →', href:l.href }; }); }
    /* Personalización (8 dic 2026): si el alumno con sesión dice para qué quiere el inglés («para el trabajo», «para viajar»),
       Riso lo guarda en su perfil (set_mi_objetivo, la misma función de la base que ya existía) y lo usa en «¿qué practico hoy?».
       Solo con sesión iniciada, solo si cambió, y se le dice claramente que se guardó. */
    var META_DE_NODO = { goalWork:'trabajo', goalTravel:'viajes', goalTalk:'conversar' };
    var META_TXT = { trabajo:'el trabajo', viajes:'viajar', conversar:'conversar con soltura', examenes:'aprobar un examen', estudios:'tus estudios' };
    var META_LINK = { trabajo:{ label:'Para tu meta (trabajo): entrevista en inglés', href:'articulo-entrevista-trabajo-ingles.html' },
      viajes:{ label:'Para tu meta (viajar): inglés en el aeropuerto', href:'articulo-ingles-aeropuerto.html' },
      conversar:{ label:'Para tu meta (conversar): preguntas y respuestas', href:'articulo-preguntas-respuestas-conversar-ingles.html' },
      examenes:{ label:'Para tu meta (exámenes): TOEFL, IELTS y más', href:'examenes.html' },
      estudios:{ label:'Para tu meta (estudios): guías de gramática', href:'gramatica.html' } };
    /* APAGADO hasta revisar el experimento 4 (oferta personal, 18-19 dic): oferta_personal también lee profiles.objetivo, así que
       guardarlo ahora cambiaría la oferta de alumnos dentro del experimento. Para probarlo en privado: localStorage 'riso.meta' = '1'. */
    var GUARDAR_META_ACTIVO = false;
    function guardarMeta(nodo){
      try{
        var activo = GUARDAR_META_ACTIVO; try{ if(localStorage.getItem('riso.meta') === '1') activo = true; }catch(e){}
        if(!activo) return;
        var meta = META_DE_NODO[nodo]; if(!meta || !hasSession() || (perfilRiso && perfilRiso.objetivo === meta)) return;
        var LB = window.LeoBackend, sb = LB && LB.getClient && LB.getClient(); if(!sb || typeof sb.rpc !== 'function') return;
        Promise.resolve(sb.rpc('set_mi_objetivo', { p: meta })).then(function(r){
          if(r && r.error) return;
          if(perfilRiso) perfilRiso.objetivo = meta;
          try{ sessionStorage.removeItem('riso.perfil.v1'); }catch(e){}
          addBotBubble(escapeHtlmSafe('Anoté en tu perfil que quieres el inglés para ' + META_TXT[meta] + '. Cuando me preguntes qué practicar, te lo tendré en cuenta.'));
          try{ if(typeof gtag === 'function') gtag('event', 'riso_meta_guardada', { meta: meta }); }catch(e){}
        }, function(){});
      }catch(e){}
    }
    function escapeHtlmSafe(t){ return typeof escapeHtmlLite === 'function' ? escapeHtmlLite(t) : String(t); }
    function mostrar(res){
      medir(res); recordar(res);
      if(res.tipo === 'nodo'){ dispositivoPedido = res.dispositivo || null; goTo(res.nodo, false); dispositivoPedido = null; guardarMeta(res.nodo); return; }
      if(res.tipo === 'conversacion'){ conversar(res.guion); return; }
      if(res.tipo === 'repaso'){ correrRepaso(); return; }
      var inv = invitacion(res);
      if(res.tipo === 'tutor'){
        var burbuja = addBotBubble(htmlTutor(res.r) + (res.cierre ? '<br><br>' + escapeHtmlLite(res.cierre) : '')); ofrecerVoto(burbuja, res);
        ofrecerGuardarPalabra(res);
        var op = enlaces(res.links);
        var dicho = res.hablar || (res.palabra && res.palabra.en) || (/se dice «([^»]{1,60})»/.exec(res.r.texto || '') || [])[1] || (res.r.tipo === 'libro' ? res.r.correcta : null);
        if(dicho && /^[A-Za-z0-9 ,.'’?!$%-]+$/.test(dicho) && puedeHablar()) op.unshift({ label:'🔊 Escuchar', hablar:dicho });
        if(dicho && /^[A-Za-z0-9 ,.'’?!-]+$/.test(dicho) && dicho.split(' ').length <= 12 && pronunciarActivo()) op.splice(puedeHablar() ? 1 : 0, 0, { label:'🎤 Dilo tú', pronunciar:dicho });
        if(res.r.ref && !op.some(function(o){ return o.href === res.r.ref; })) op.unshift({ label:(res.r.refTexto || 'Ver la guía') + ' →', href:res.r.ref });
        if(res.r.acciones && res.r.acciones.length) op = res.r.acciones.slice();
        if(res.r.hayMas) op.unshift({ label:'Dime más', enviar:'dime más' });
        if(res.mas && res.mas.length) op.push({ label:'Otro ejemplo', enviar:'otro ejemplo' });
        if(inv){ addBotBubble(escapeHtmlLite(inv.texto)); op.unshift(inv.op); }
        if(res.palabra && (res.r.tipo === 'diccionario' || res.r.tipo === 'significado')) op.push({ label:'Practicar vocabulario gratis →', href:'practica.html?skill=vocabulary' });
        op = primeroPractica(op, res);
        renderOptions('chat', ((res.r.tipo === 'charla' && op.length) ? op : op.concat(sugerencias())).slice(0, 4));
        return;
      }
      if(res.tipo === 'tema'){
        ofrecerVoto(addBotBubble(escapeHtmlLite(res.texto) + (res.cierre ? '<br><br>' + escapeHtmlLite(res.cierre) : '')), res);
        var opt = primeroPractica(enlaces(res.links), res);
        if(inv){ addBotBubble(escapeHtmlLite(inv.texto)); opt.unshift(inv.op); }
        renderOptions('chat', opt.slice(0, 4));
        return;
      }
      if(res.tipo === 'mapa'){
        addBotBubble(escapeHtmlLite(res.texto) + '<div class="riso-mapa">' + res.html + '</div>');
        var miembroM = accountPlan() === 'miembro';
        renderOptions('chat', (res.grupo ? [{ label:'Ver todo el sitio', enviar:'Todo lo que hay en el sitio' }] : []).concat(miembroM ? [{ label:'Ir a mi panel →', href:'miembros.html' }] : [{ label:'¿Por dónde empiezo?', to:'start' }, { label:'¿Qué es gratis?', to:'free' }]).slice(0, 3));
        return;
      }
      if(res.tipo === 'nose'){
        addBotBubble(escapeHtmlLite(res.texto));
        var ops = enlaces(res.links);
        if(res.soporte) ops.push({ label:'Hablar con Soporte', to:'contact' });
        renderOptions('chat', ops.slice(0, 4));
        return;
      }
      addBotBubble(escapeHtmlLite(res.texto));
      renderOptions('chat', res.opciones && res.opciones.length ? res.opciones : sugerencias());
    }
    function ajustarCampo(){
      inputEl.style.height = 'auto';
      inputEl.style.height = Math.min(inputEl.scrollHeight + 3, 110) + 'px';   // +3: los bordes, para que no salga la barra con una sola línea
      sendBtn.disabled = busy || !inputEl.value.trim();
    }
    function preguntar(texto){
      var q = String(texto || '').replace(/\s+/g, ' ').trim();
      if(!q || busy) return;
      if(guionEscribir){ var fg = guionEscribir; inputEl.value = ''; ajustarCampo(); optionsEl.innerHTML = ''; fg(q); return; }   // respuesta del alumno en la conversación guiada
      busy = true;
      ultimaPregunta = q;
      addUserBubble(q);
      inputEl.value = ''; ajustarCampo();
      optionsEl.innerHTML = '';
      var typing = addTypingIndicator(), t0 = Date.now();
      responderLocal(q).catch(function(){ return { tipo:'texto', texto:'Algo falló de mi lado. Inténtalo de nuevo en un momento.', opciones:[{ label:'Hablar con Soporte', to:'contact' }] }; }).then(function(res){
        window.setTimeout(function(){
          if(typing && typing.parentNode) typing.remove();
          try{ mostrar(res); }finally{ busy = false; ajustarCampo(); }
        }, Math.max(0, 380 - (Date.now() - t0)));   // una pausa corta y natural, nunca una espera falsa larga
      });
    }
    composer.addEventListener('submit', function(e){ e.preventDefault(); preguntar(inputEl.value); });
    inputEl.addEventListener('keydown', function(e){ if(e.key === 'Enter' && !e.shiftKey && !e.isComposing){ e.preventDefault(); preguntar(inputEl.value); } });
    inputEl.addEventListener('input', ajustarCampo);
    inputEl.addEventListener('focus', function(){ cargarMotor().then(function(ok){ if(ok) pedirPerfil(); }); }, { once:true });   // se descarga solo cuando alguien va a escribir
    window.LeoBotAPI.preguntar = function(q){ if(!isOpen) open(false); preguntar(q); };
    window.LeoBotAPI.dispositivo = function(d){ dispositivoPedido = d || null; };
    /* El mismo cerebro sin IA para el Riso AI de los miembros (22 dic 2026): riso-academia.js pregunta aquí ANTES de gastar IA.
       Devuelve la respuesta ya armada (sin mostrarla), { ia:true } cuando no es segura (entonces responde la IA) o null si no opina. Con un miembro se
       exige más que en el chat gratis: nada de pistas a medias, enlaces en vez de explicaciones ni respuestas que no nombren
       lo que se preguntó. No guarda ni envía el texto de la pregunta. */
    var ABIERTA = /\b(parrafo|mi texto|este texto|mi correo|este correo|mi mensaje|este mensaje|ensayo|carta|redact\w*|escribeme|inventa\w*|imagina|historia|cuento|dialogo|tono|mas natural\w*|suena\w* natural|suena\w* (bien|mal|raro)|formas? (mas )?(natural|distint|diferent)\w*|ayudame a (responder|contestar|escribir|decir)|que le (respondo|contesto|digo)|que (me )?quiso decir|me dijo|sin sonar|con un cliente|a mi jefe|mi jefe)\b/;
    var TERMINOS = /\b(am|is|are|was|were|do|does|did|have|has|had|will|would|going to|can|could|should|must|may|might|since|for|ago|already|yet|still|just|ever|never|much|many|few|little|some|any|this|that|these|those|who|whose|whom|which|what|where|when|why|make|say|tell|used to|too|enough|either|neither|both|while|during|been|gone|although|because|so|such|than|then|other|another|others|between|among|by|until|every|each|all|if|unless|wish)\b/g;
    var CON_EXPLICACION = /^(?:y )?(?:que es|que son|cuando|cual es la diferencia|diferencia|en que se diferencia|como (?:se )?(?:usa|uso|forma|hace|hago|niega|pregunta|funciona)|por que|para que|explica\w*|ensename|no entiendo|cual es la regla|reglas?)\b/;
    var COMUNES = /\b(cuando|donde|sirve\w*|final|pronuncia\w*|cuales|diferencia|explica\w*|ensen\w*|ingles|espanol|entre|sobre|frases?|oracion\w*|palabras?|verbos?|pregunt\w*|siempre|puedo|puede\w*|quiero|necesito|significa\w*|quiere|decir|llevan?|tienen?|existen?|funciona\w*|forma\w*|regla\w*|gramatica|entiendo|aprender|hacer|usar|usamos|saber|mejor|manera|ejemplos?|tiempo|presente|pasado|futuro|simple)\b/g;
    var CORTA = /^(?:y|e|pero|entonces|otro|otra|mas|no entend\w*|no entiendo$|por que$|y por que|porque$|como asi|ok|en serio)\b/;
    // Prueba rápida (tools/tests/riso-rapido.js): la respuesta de quien no tiene IA, como datos y sin dibujarla. No envía nada.
    window.LeoBotAPI.consultar = function(texto){
      var S = window.RisoSaber, reg = S && S.registrarSinRespuesta; if(S) S.registrarSinRespuesta = function(){};
      return responderLocal(String(texto || '')).then(function(res){ if(S) S.registrarSinRespuesta = reg; recordar(res); return res; });
    };
    window.LeoBotAPI.textoNodo = function(id){ var nd = NODES[id]; if(!nd) return ''; try{ return ((typeof nd.text === 'function' ? nd.text() : nd.text) + ' ' + (nd.form ? '' : resolveOptions(nd).map(function(o){ return o.label + ' ' + (o.href || ''); }).join(' '))).replace(/<[^>]+>/g, ' '); }catch(e){ return ''; } };
    function olvidarContexto(){ ctxChat = {}; ultimaQ = ''; memo = null; }
    function seguraParaMiembro(q, res){
      if(!res || !res.tipo || res.tipo === 'nose' || res.tipo === 'texto' || res.tipo === 'repaso' || res.tipo === 'conversacion') return false;
      if(res.tipo === 'nodo' || res.tipo === 'mapa' || res.tipo === 'aclarar' || res.comprende || /^(seguridad|meta|personal-)/.test(res.intencion || '')) return true;
      var n = window.RisoSaber._int.norm(q), explica = CON_EXPLICACION.test(n);
      if(/\b(eso no lo tengo|no tengo otro ejemplo)\b/i.test(res.texto || '')) return false;
      var nombra = function(t){ var dd = ' ' + window.RisoSaber._int.norm(t) + ' '; return (n.match(TERMINOS) || []).every(function(w){ return new RegExp('[^a-z]' + w + "(?:n't|nt)?[^a-z]").test(dd); }); };
      if(res.tipo === 'tema') return !(/^diferencia|\bdiferencia entre\b/.test(n) && !nombra(res.texto || '')) && !(res.intencion === 'leo' && explica && !nombra(res.texto || '')) && !(res.intencion === 'buscar' || (explica && !/^(curso-pedido|practicar|leo|ir|recomendar|fallas|progreso)/.test(res.intencion || '')));
      var r = res.r || {}; if(!r.texto || r.tipo === 'partes' || r.partes) return false;
      if(/^(No tengo|Todavía no)/.test(r.texto)) return false;
      // Pidió revisar una frase: solo vale una corrección o una confirmación, nunca la clase del tema.
      if(/\b(corrig\w*|revisa\w*|esta (bien|mal|correct[oa])|es correct[oa]|bien (dich|escrit)[oa]|is it correct)\b/.test(n) && (res.clase || res.intencion === 'sitio' || r.tipo === 'faq' || /^En la clase/.test(r.texto))) return false;
      // El ejemplo dice lo contrario de lo que preguntó («me gusta» → «No me gusta»).
      if(/^como (se dice|digo)\b/.test(n) && !/\b(no|nunca|nadie|nada)\b/.test(n) && /^«No\b/.test(r.texto)) return false;
      if(r.tipo === 'diccionario' && /«([^»]+)» en inglés se dice «\1»/i.test(r.texto)) return false;   // «colores en inglés»: pide la lista, no la palabra
      // Un trozo de una clase encontrado por parecido: debe hablar de lo que se preguntó (las palabras propias de la pregunta) y no ser un ejercicio.
      if(res.clase || res.intencion === 'sitio'){
        if(/_{2,}/.test(r.texto)) return false;
        var tod = window.RisoSaber._int.norm(r.texto + ' ' + (r.ref || ''));
        var propias = n.replace(COMUNES, ' ').split(/[^a-z]+/).filter(function(w){ return w.length >= 5; });
        if(!propias.every(function(w){ return tod.indexOf(w.slice(0, Math.max(5, w.length - 3))) >= 0; })) return false;
      }
      if(!explica || r.tipo === 'porque') return true;
      return nombra(/\bdiferencia\b/.test(n) ? r.texto : r.texto + ' ' + (r.ej || []).map(function(e){ return (e && e[0]) || ''; }).join(' '));
    }
    window.LeoBotAPI.olvidar = olvidarContexto;
    window.LeoBotAPI.resolver = function(texto){
      var q = String(texto || '').replace(/\s+/g, ' ').trim();
      return cargarMotor().then(function(ok){
        if(!ok || !q || window.RisoTutor._int.tienePII(q)) return null;
        var S = window.RisoSaber, n = S._int.norm(q), paraIA = { ia:true };
        var segura = window.RisoComprende && window.RisoGramatica && window.RisoComprende.seguridad(q);   // lo no autorizado se responde aquí: nunca llega a la IA
        var dlg = window.RisoCharla && window.RisoCharla._int.pideDialogo(n);
        if(!segura && (q.length > 170 || (ABIERTA.test(n) && !(dlg && dlg.sit)))) return paraIA;
        if(!segura && CORTA.test(n) && !ultimaQ && !ctxChat.comp) return null;   // sigue de algo que respondió la IA: solo ella tiene ese hilo
        var reg = S.registrarSinRespuesta; S.registrarSinRespuesta = function(){};   // lo que no sepa lo responde la IA: no es «sin respuesta»
        return responderLocal(q).then(function(res){ S.registrarSinRespuesta = reg; return res; }, function(e){ S.registrarSinRespuesta = reg; throw e; }).then(function(res){
          if(res && (res.tipo === 'texto' || res.tipo === 'repaso' || res.tipo === 'conversacion')) return null;   // saludos, filtros y repaso: el camino de siempre
          if(!seguraParaMiembro(window.RisoGramatica ? window.RisoGramatica.descifrar(q) : q, res)) return paraIA;
          medir(res); recordar(res);
          if(res.tipo === 'nodo') return { nodo:res.nodo, dispositivo:res.dispositivo || null };
          var r = res.r || {}, links = (res.links || []).slice(0, 3);
          return { texto:(r.texto || res.texto) + (res.cierre ? ' ' + res.cierre : ''), html:res.html || '', ej:(r.ej || []).slice(0, r.tipo === 'ejemplos' || (r.ej || []).length > 2 ? 5 : 2), ref:r.ref || null, refTexto:r.refTexto || (function(){ var g = /^glosario\/([a-z-]+)\//.exec(r.ref || ''); return g ? 'Lee más: ' + g[1].charAt(0).toUpperCase() + g[1].slice(1).replace(/-/g, ' ') : null; })(),
            links:links.filter(function(l){ return l.href && l.href !== r.ref; }).map(function(l){ return { text:l.label, href:l.href, key:l.practica ? 'practica-tema' : null }; }),
            nodos:links.filter(function(l){ return l.to; }).map(function(l){ return { label:l.label, nodo:l.to }; }).concat(res.tipo === 'aclarar' ? res.opciones || [] : (r.acciones || []).concat(r.hayMas ? [{ label:'Dime más', enviar:'dime más' }] : [])), tema:res.temaObj || null, intencion:intencionDe(res) };
        });
      }).catch(function(){ return null; });
    };
    /* «Pregúntale a Riso por esta pregunta» (9 dic, prototipo ux19): llega el ejercicio exacto que la práctica ya corrigió
       (pregunta, respuesta elegida, respuesta correcta y explicación del Profe Leo). Sin IA: Riso nombra el error concreto,
       suma la regla del tema (de los cursos) y lleva a la clase y a la práctica de ESE tema. No repite la explicación que ya
       está en pantalla. Solo existe en la práctica, después de responder: nunca en evaluaciones. */
    window.LeoBotAPI.explicarEjercicio = function(c){
      try{
        if(!c || !c.pregunta || !c.correcta || busy) return;
        if(!isOpen) open(false);
        busy = true;
        ultimaPregunta = 'Ejercicio: ' + String(c.pregunta || '').slice(0, 200);
        addUserBubble('¿Por qué está mal mi respuesta?');
        optionsEl.innerHTML = '';
        var typing = addTypingIndicator();
        cargarMotor().then(function(ok){
          var S = window.RisoSaber, K = window.RISO_CONOCIMIENTO, plan = accountPlan();
          var t = ok && S && S.temaDe && K ? (S.temaDe(c.tema || '', K) || S.temaDe(c.pregunta + ' ' + c.correcta, K)) : null;
          var corta = function(x, n){ x = String(x || '').replace(/\s+/g, ' ').trim(); return x.length > n ? x.slice(0, n - 1) + '…' : x; };
          var texto = c.error
            ? 'En «' + corta(c.pregunta, 140) + '» ' + (c.elegida ? 'tocaste «' + corta(c.elegida, 40) + '», pero ' : '') + 'la palabra que está mal es «' + corta(c.correcta, 40) + '»' + (c.fraseCorrecta ? '. Bien dicha: «' + corta(c.fraseCorrecta, 140) + '».' : '.')
            : 'En «' + corta(c.pregunta, 140) + '» ' + (c.elegida ? 'tu respuesta fue «' + corta(c.elegida, 80) + '», pero ' : '') + 'la correcta es «' + corta(c.correcta, 120) + '».';
          // La regla del tema solo si habla de lo que se preguntó (nombra la respuesta correcta o la elegida); una regla
          // general del tema que no toca este caso confunde más de lo que ayuda.
          var rg = t && window.RISO_REGLAS && window.RISO_REGLAS[t.id], regla = '';
          var claves = (String(c.correcta || '') + ' ' + String(c.elegida || '')).toLowerCase().match(/[a-z']{2,}/g) || [];
          (rg || []).some(function(x){ var lx = String(x).toLowerCase(); if(claves.some(function(w){ return new RegExp('(^|[^a-z])' + w.replace(/'/g, "'") + '([^a-z]|$)').test(lx); })){ regla = x; return true; } return false; });
          if(regla && c.explicacion && regla.slice(0, 25).toLowerCase() === String(c.explicacion).slice(0, 25).toLowerCase()) regla = '';   // ya está en la corrección
          if(regla) texto += ' La regla de «' + (t.l || t.id) + '»: ' + regla;
          // Sin una regla que toque este caso: la explicación del propio ejercicio, que es la del Profe Leo.
          else if(c.explicacion) texto += ' ' + corta(c.explicacion, 320);
          var rec = t && S.recomendar ? S.recomendar(t, plan) : null;
          var conClase = rec && rec.links.some(function(l){ return /^Clase:/.test(l.label || ''); });
          texto += rec ? ' Si quieres afianzarlo, aquí tienes ' + (conClase ? 'la clase del Profe Leo' : 'la explicación del Profe Leo') + ' y una práctica solo de este tema.' : ' Si quieres, escríbeme qué parte no te quedó clara y te explico con otro ejemplo.';
          // Lo que sigue («¿por qué?», «¿y en negativo?») se refiere a la oración ya completa.
          var entera = c.fraseCorrecta || (/_{2,}/.test(c.pregunta) ? String(c.pregunta).replace(/_{2,}/, c.correcta) : ''), CPe = window.RisoComprende;
          var compE = { frase:CPe && entera && CPe.analizar(entera) ? entera : null, porque:c.explicacion || regla || null, tema:t ? t.id : null, concepto:t && CPe ? (CPe.desdeTema(t.id) || {}).concepto || null : null, ej:0 };
          if(typing && typing.parentNode) typing.remove();
          try{ mostrar({ tipo:'tema', texto:texto, links:rec ? rec.links : [], temaObj:t || null, intencion:'explicar-ejercicio', guia:true, comp:compE }); }finally{ busy = false; }
        }, function(){ if(typing && typing.parentNode) typing.remove(); busy = false; });
      }catch(e){ busy = false; }
    };

    function restart(){
      ctxChat = {}; memo = null; practicaOfrecida = {}; personalDicho = {};   // conversación nueva: la sugerencia de práctica vuelve a valer
      guionFin();
      body.innerHTML = '';
      history = [];
      goTo('root', true);
    }

    fab.addEventListener('click', toggle);
    closeBtn.addEventListener('click', close);
    restartBtn.addEventListener('click', restart);
    if(backdrop) backdrop.addEventListener('click', close);

    hideBtn.addEventListener('click', function(){
      localStorage.setItem(HIDDEN_KEY, '1');
      root.remove();
      renderReopenPill();
    });

    document.addEventListener('keydown', function(e){
      if(e.key === 'Escape' && isOpen) close();
    });

    /* Una sola bienvenida por navegador: no reaparece al navegar entre páginas.
       Si el modal de onboarding (.onb-overlay) está abierto, esperamos a que
       el usuario lo cierre (Empezar o Saltar) y damos ~2.5s de aire antes de
       abrir LeoBot, para que nunca compitan por la atención al mismo tiempo. */
    if(greetClose){
      greetClose.addEventListener('click', function(e){
        e.stopPropagation();
        hideGreet();
        try{ sessionStorage.setItem(GREET_SESSION_KEY, '1'); sessionStorage.setItem(PORTADA_CERRADO_KEY, '1'); }catch(e){}
      });
    }
    if(greet){
      greet.addEventListener('click', function(){
        var target = greetPendingNode;
        greetPendingNode = null;
        if(!isOpen) open(false, target);
        else if(target) goTo(target, true);
      });
    }

    /* Muestra la burbuja del asistente con un texto y, opcionalmente, la
       lleva directo a un nodo concreto al hacer click (en vez del menú
       principal). La usan tanto el saludo normal como el aviso de error
       de más abajo, para no duplicar la lógica de mostrar/ocultar. */
    function promptGreet(text, nodeId, duration){
      if(isOpen) return;
      if(localStorage.getItem(HIDDEN_KEY) === '1') return;
      if(greetTextEl) greetTextEl.textContent = text;
      greetPendingNode = nodeId || null;
      if(greet){
        greet.classList.add('show');
        setAvatarState(fabAvatar, 'wink', 900);
        if(duration !== -1) window.setTimeout(hideGreet, duration || 8000);   // -1: se queda hasta que la persona lo cierre o abra a Riso
      }
    }

    /* Prototipo ux19 (decisión de Leo, 8 dic): la invitación sale UNA vez, solo cuando detrás no hay botón, precio, formulario
       ni texto; dura 8 s y luego queda solo el personaje pequeño. Si al desplazarse algo quedaría debajo, se retira antes. */
    function zonaLibre(el){
      var r = el.getBoundingClientRect(); if(!r.width) return false;
      var xs = [r.left + 6, r.left + r.width / 2, r.right - 6], ys = [r.top + 6, r.top + r.height / 2, r.bottom - 6];
      for(var i = 0; i < 3; i++) for(var j = 0; j < 3; j++){
        var pila = document.elementsFromPoint(xs[i], ys[j]) || [];
        for(var k = 0; k < pila.length; k++){
          var e = pila[k]; if(e === document.documentElement || e === document.body) break;
          if(e.closest('.leobot-greet, .leobot-fab, .mobile-nav, header')) continue;
          if(e.closest('a, button, input, select, textarea, form, label, [class*="price"], [class*="plan"], video')) return false;
          for(var c = e.firstChild; c; c = c.nextSibling) if(c.nodeType === 3 && c.textContent.trim()) return false;
        }
      }
      return true;
    }
    function invitacionTemporal(texto){
      if(!greet || isOpen || localStorage.getItem(HIDDEN_KEY) === '1') return;
      // En el celular la página no deja huecos sin texto: la invitación es el propio Riso de la barra (guiño + punto, 8 s).
      if(window.matchMedia && window.matchMedia('(max-width:899px)').matches){
        setAvatarState(fabAvatar, 'wink', 1600); if(fabDot) fabDot.hidden = false;
        setTimeout(function(){ if(fabDot) fabDot.hidden = true; }, 8000);
        try{ sessionStorage.setItem(PORTADA_CERRADO_KEY, '1'); }catch(e){}
        return;
      }
      if(greetTextEl) greetTextEl.textContent = texto;
      var hecho = false, tFin = null;
      var retirar = function(){ if(tFin) clearTimeout(tFin); hideGreet(); window.removeEventListener('scroll', vigilar); try{ sessionStorage.setItem(PORTADA_CERRADO_KEY, '1'); }catch(e){} };
      var vigilar = function(){
        if(!hecho){ greet.classList.add('show'); if(zonaLibre(greet)){ hecho = true; setAvatarState(fabAvatar, 'wink', 900); tFin = setTimeout(retirar, 8000); } else greet.classList.remove('show'); return; }
        if(!zonaLibre(greet)) retirar();
      };
      window.addEventListener('scroll', vigilar, { passive: true });
      vigilar();
    }

    function afterWelcomeGap(cb, gapIfOnboarding, gapDefault){
      var onbOverlay = document.querySelector('.onb-overlay');
      if(onbOverlay){
        var onbObserver = new MutationObserver(function(){
          if(!document.body.contains(onbOverlay)){
            onbObserver.disconnect();
            window.setTimeout(cb, gapIfOnboarding);
          }
        });
        onbObserver.observe(document.body, { childList:true });
      } else {
        window.setTimeout(cb, gapDefault);
      }
    }

    /* Texto de la mini-burbuja proactiva: varía un poco según la página,
       para que se sienta "acompañamiento contextual" y no un aviso
       genérico repetido en todo el sitio. Sigue siendo como mucho UNA
       sugerencia por sesión de navegador (ver sessionGreeted arriba). */
    var CONTEXTUAL_GREETS = {
      'progreso.html': '¿Quieres que te explique tu progreso? 👋',
      'practica.html': '¿Necesitas ayuda con esta práctica? 👋',
      'practica-miembros.html': '¿No sabes qué practicar hoy? 👋',
      'miembros.html': '¿Necesitas ayuda con tu panel? 👋',
      'plan-estudio.html': 'Puedo explicarte tu plan. 👋',
      'errores.html': '¿Te explico cómo repasar tus errores? 👋',
      'writing.html': '¿Sabías que Riso AI puede revisar tu frase? 👋'
    };
    function defaultGreetText(){
      return CONTEXTUAL_GREETS[currentPage()] || '¿Necesitas ayuda? 👋';
    }

    /* Cada vez que alguien entra al sitio (una vez por sesión de navegador,
       no en cada página que visite dentro de esa sesión): una burbuja
       pequeña junto al ícono invita a pedir ayuda, sin abrir el panel
       completo — nunca competimos por la atención con el onboarding. */
    /* Portada (decisión de Leo, dic 2026): Riso siempre visible y con su invitación a pedir ayuda, que se queda hasta
       que la persona la cierre (con la x o abriendo a Riso). Cerrada, no vuelve en esa visita. «Ocultar este asistente»
       lo esconde del todo, como siempre. El botón de ayuda de la cabecera sigue ahí como segundo acceso. */
    if(esPortada()){
      var htmlEl = document.documentElement;
      htmlEl.classList.remove('leobot-docked');
      htmlEl.classList.add('leobot-portada');
      window.setTimeout(function(){ htmlEl.classList.remove('leobot-docked'); }, 0);
      var portadaCerrada = false; try{ portadaCerrada = sessionStorage.getItem(PORTADA_CERRADO_KEY) === '1'; }catch(e){}
      if(!portadaCerrada) afterWelcomeGap(function(){
        if(localStorage.getItem(HIDDEN_KEY) === '1' || isOpen) return;
        try{ sessionStorage.setItem(GREET_SESSION_KEY, '1'); }catch(e){}
        var invitar = function(){ if(localStorage.getItem(HIDDEN_KEY) === '1' || isOpen) return; promptGreet('¿Necesitas ayuda? Pregúntame lo que quieras 👋', null, -1); };
        if(UX19) invitar = function(){ invitacionTemporal('¿Necesitas ayuda? Pregúntame lo que quieras 👋'); };
        /* En el teléfono la portada ya presenta a Riso (tarjeta «Conoce a Riso AI»): la burbuja espera a que esa tarjeta
           salga de la pantalla para no taparla. En computadora no se cruzan y aparece como siempre. */
        var tarjeta = document.querySelector('.hm-riso-pitch');
        var movil = window.matchMedia && window.matchMedia('(max-width:767px)').matches;
        if(tarjeta && movil && 'IntersectionObserver' in window){
          var io = new IntersectionObserver(function(es){ if(!es[0].isIntersecting && es[0].boundingClientRect.top < 0){ io.disconnect(); invitar(); } });
          io.observe(tarjeta);
        } else invitar();
      }, 1600, 1200);
    } else if(!sessionGreeted){
      afterWelcomeGap(function(){
        if(localStorage.getItem(HIDDEN_KEY) === '1' || isOpen) return;
        try{ sessionStorage.setItem(GREET_SESSION_KEY, '1'); }catch(e){}
        if(UX19) invitacionTemporal(defaultGreetText()); else promptGreet(defaultGreetText(), null, 7000);
      }, 1600, 1300);
    }

    /* Si algo se rompe en la página (un error real de JavaScript, no un
       problema de conexión del usuario), avisamos con la misma burbuja
       pero apuntando directo a "Reportar un problema" en vez del menú
       principal — así el reporte llega en el momento en que el bug
       realmente pasó, no depende de que alguien encuentre el ícono solo.
       Como mucho una vez por sesión de pestaña, para no ser invasivos.
       Si justo en ese momento hay una pregunta de práctica activa en
       pantalla (body.leobot-away, ver initLeobotAutoHide en app.js), el
       flotante está escondido a propósito para no tapar los botones del
       ejercicio: esperamos calladitos a que esa sesión termine (o a que
       cierren el modal de bienvenida) para recién ahí mostrar el aviso,
       en vez de perderlo. Y por supuesto, si la persona ya ocultó el
       asistente del todo ("Ocultar este asistente"), esto tampoco
       aparece — promptGreet ya respeta HIDDEN_KEY. */
    var ERROR_PROMPT_KEY = 'leobot_error_prompt_session_v1';
    var errorPromptQueued = false;
    window.addEventListener('error', function(){
      try{
        if(sessionStorage.getItem(ERROR_PROMPT_KEY) === '1') return;
      }catch(e){}
      if(errorPromptQueued) return;
      errorPromptQueued = true;

      function showErrorPrompt(){
        try{ sessionStorage.setItem(ERROR_PROMPT_KEY, '1'); }catch(e){}
        promptGreet('¿Algo se vio raro? Cuéntanos 👀', 'reportBug', 9000);
      }

      if(document.body.classList.contains('leobot-away')){
        var awayObserver = new MutationObserver(function(){
          if(!document.body.classList.contains('leobot-away')){
            awayObserver.disconnect();
            showErrorPrompt();
          }
        });
        awayObserver.observe(document.body, { attributes:true, attributeFilter:['class'] });
      } else {
        showErrorPrompt();
      }
    });

    /* Ayuda contextual (16 dic 2026, prioridad de Leo): Riso se ofrece, sin abrirse solo, cuando la persona (1) empieza a
       escribir en el formulario de contacto, (2) tiene problemas para crear su cuenta o entrar (2 errores seguidos) o
       (3) está en su panel sin práctica y lleva 40 s sin tocar nada. Como mucho UNA de estas burbujas por sesión de pestaña;
       nunca con Riso oculto, abierto o con un ejercicio en pantalla. En el celular no tapa el formulario: solo el guiño y
       el punto, y el próximo toque en Riso abre ese tema. No llama a la IA. */
    var CTX_KEY = 'riso_ayuda_ctx_v1';
    function ayudaContextual(ctx, texto, nodo){
      try{ if(sessionStorage.getItem(CTX_KEY)) return; }catch(e){}
      if(isOpen || localStorage.getItem(HIDDEN_KEY) === '1' || document.body.classList.contains('leobot-away') || !greet) return;
      try{ sessionStorage.setItem(CTX_KEY, ctx); }catch(e){}
      try{ if(typeof gtag === 'function') gtag('event', 'riso_ayuda_contextual', { contexto: ctx, accion: 'mostrada' }); }catch(e){}
      var movil = window.matchMedia && window.matchMedia('(max-width:899px)').matches;
      if(movil){
        /* Celular (16 dic, corregido): el siguiente toque en Riso abre el tema; la burbuja corta se muestra solo si no tapa
           ningún campo ni botón (zonaLibre) y se retira sola a los 7 s; si taparía algo, queda el punto con una etiqueta
           accesible que explica qué ofrece. Nunca bloquea el formulario. */
        ctxPendiente = { nodo: nodo, ctx: ctx, t: Date.now() };
        setAvatarState(fabAvatar, 'wink', 1600); if(fabDot) fabDot.hidden = false;
        try{ fab.setAttribute('aria-label', 'Riso AI: ' + texto.replace(/\s*👋$/, '')); fab.title = texto.replace(/\s*👋$/, ''); }catch(e){}
        if(greetTextEl) greetTextEl.textContent = texto; greetPendingNode = nodo;
        if(greet){ greet.classList.add('show'); if(!zonaLibre(greet)) greet.classList.remove('show'); else setTimeout(hideGreet, 7000); }
        setTimeout(function(){ if(fabDot) fabDot.hidden = true; }, 12000);
        return;
      }
      promptGreet(texto, nodo, 10000);
    }
    window.RisoAyudaContextual = ayudaContextual;   // para pruebas
    (function(){
      var pag = currentPage();
      var form = document.getElementById('contactForm');
      if(form){
        var alEscribir = function(e){ if(!e.target || !/^(TEXTAREA|INPUT)$/.test(e.target.tagName) || /^(hidden|checkbox)$/.test(e.target.type)) return; form.removeEventListener('focusin', alEscribir); ayudaContextual('contacto', '¿Tu duda es de pagos, tu cuenta o cómo empezar? Quizá te respondo al instante 👋', 'ayudaContacto'); };
        form.addEventListener('focusin', alEscribir);
      }
      /* Errores al crear la cuenta o entrar (16 dic 2026, corregido): cuenta INTENTOS fallidos, no cambios de texto, así dos
         errores seguidos con el mismo mensaje también cuentan. Un intento = clic en el botón de acceso; 1,5 s después se mira
         si el error está visible. */
      var err = pag === 'miembros.html' ? document.getElementById('loginError') : null, authB = err ? document.getElementById('authBtn') : null;
      if(err && authB){
        var nErr = 0;
        var errorVisible = function(){ var t = (err.textContent || '').trim(); return !!t && err.offsetParent !== null && getComputedStyle(err).visibility !== 'hidden' && getComputedStyle(err).display !== 'none'; };
        authB.addEventListener('click', function(){ setTimeout(function(){ if(errorVisible() && ++nErr >= 2) ayudaContextual('registro', '¿Problemas para crear tu cuenta o entrar? Te ayudo 👋', 'ayudaRegistro'); }, 1500); });
      }
      if(pag === 'miembros.html'){
        var sinPractica = function(){ try{ if(typeof loadProgress !== 'function') return false; var p = loadProgress(); return !p || !(p.sessions || []).length; }catch(e){ return false; } };
        var quieto = null, rearmar = function(){ if(quieto) clearTimeout(quieto); quieto = setTimeout(revisar, 40000); };
        var revisar = function(){
          var panel = document.getElementById('memberContent'), prev = document.getElementById('memberPreview');
          var viendo = (panel && panel.style.display === 'block') || (prev && prev.style.display !== 'none' && prev.offsetParent !== null);
          if(viendo && sinPractica()) ayudaContextual('empezar', '¿No sabes por dónde empezar? Te digo tu primer paso 👋', 'primerosPasos');
        };
        ['pointerdown', 'keydown', 'scroll'].forEach(function(ev){ window.addEventListener(ev, rearmar, { passive: true, capture: true }); });
        rearmar();
      }
    })();
  }

  function renderReopenPill(){
    if(document.getElementById('leobotReopen')) return;
    var pill = document.createElement('button');
    pill.type = 'button';
    pill.id = 'leobotReopen';
    pill.className = 'leobot-reopen';
    pill.innerHTML = '<svg viewBox="0 0 24 24" fill="none" width="14" height="14"><path d="M4 5h16v11H9l-4 4v-4H4V5z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg><span>Asistente</span>';
    pill.setAttribute('aria-label', 'Reactivar a Riso AI');
    pill.addEventListener('click', function(){
      localStorage.removeItem(HIDDEN_KEY);
      pill.remove();
      var existingRoot = document.getElementById('leobotRoot');
      if(existingRoot) existingRoot.remove();
      initLeoBot();
      var fab = document.getElementById('leobotFab');
      if(fab) fab.click();
    });
    document.body.appendChild(pill);
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', initLeoBot);
  } else {
    initLeoBot();
  }
})();
