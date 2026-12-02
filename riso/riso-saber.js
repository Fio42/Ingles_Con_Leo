/* =========================================================
   Riso · lo que sabe SIN inteligencia artificial (0 tokens, 0 llamadas a servicios).
   - Entiende preguntas sobre la academia escritas de muchas formas: sin tildes, con errores de ortografía
     («membrecia», «cuantoo cuesta», «aplicasion»), abreviaturas («q», «xq», «cel») y expresiones comunes.
   - No inventa nada: cada intención apunta a una respuesta OFICIAL de la ayuda de siempre (chatbot.js, NODES),
     que es la única fuente de precios, beneficios y procedimientos. Aquí solo se decide CUÁL respuesta corresponde.
   - Las dudas de inglés (traducir, conjugar, pronunciar, corregir) NO se responden aquí: van al motor de Riso.
   - Funciona igual en el navegador (window.RisoSaber) y en Node (pruebas).
   ========================================================= */
(function (root) {
  'use strict';

  // ---------- 1. Normalización tolerante ----------
  var ABREV = { q: 'que', k: 'que', ke: 'que', qe: 'que', xq: 'porque', pq: 'porque', porq: 'porque', xk: 'porque', tmb: 'tambien', tb: 'tambien',
    x: 'por', d: 'de', pa: 'para', cel: 'celular', cell: 'celular', compu: 'computadora', pc: 'computadora', info: 'informacion', porfa: 'por favor',
    pls: 'por favor', plis: 'por favor', xfa: 'por favor', tqm: '', ntp: '', bn: 'bien', msj: 'mensaje', grax: 'gracias', grs: 'gracias', ps: 'pues',
    aplicasion: 'aplicacion', aplicacio: 'aplicacion', aplicaion: 'aplicacion', apk: 'app', apps: 'app', aplicaciones: 'aplicacion', playstore: 'play store',
    googleplay: 'google play', iphon: 'iphone', ipone: 'iphone', aifon: 'iphone', androi: 'android', mercadopago: 'mercado pago', paipal: 'paypal', paypa: 'paypal',
    loguear: 'login', loguearme: 'login', logearme: 'login', logear: 'login', signup: 'registrarme' };

  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9@ ]+/g, ' ')
      .replace(/([a-z])\1{2,}/g, '$1')            // «holaaa», «cuantooo»
      .replace(/\s+/g, ' ').trim()
      .split(' ').map(function (t) { return Object.prototype.hasOwnProperty.call(ABREV, t) ? ABREV[t] : t; }).join(' ')
      .replace(/\s+/g, ' ').trim();
  }

  // Distancia de edición con transposición (Damerau-Levenshtein restringida), con corte temprano.
  function dist(a, b, max) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var p2 = null, p = [], i, j;
    for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) {
      var c = [i], fila = i;
      for (j = 1; j <= b.length; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + cost);
        if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1);
        if (c[j] < fila) fila = c[j];
      }
      if (fila > max) return max + 1;
      p2 = p; p = c;
    }
    return p[b.length];
  }
  function tolerancia(len) { return len >= 8 ? 2 : len >= 5 ? 1 : 0; }

  // ---------- 2. Conceptos: palabras sueltas (con tolerancia a errores) y frases ----------
  var C = {
    precio: { w: 'precio precios cuesta cuestan costo costos cuestas valor tarifa tarifas cobran cobra mensualidad barato caro caros baratos descuento descuentos cupon cupones promocion oferta ofertas dolares pesos moneda', f: ['cuanto sale', 'cuanto vale', 'cuanto cobran', 'cuanto pago', 'cuanto hay que pagar', 'cuanto tengo que pagar', 'cuanto me cuesta', 'cuanto me sale', 'cuanto seria', 'how much', 'cuanta plata', 'cuanta lana', 'cuanto varo', 'cuanto dinero', 'cuanto billete', 'que vale', 'una sola vez', 'pago unico', 'se paga cada'] },
    pago: { w: 'pago pagos pagar pague pagando tarjeta tarjetas credito debito visa mastercard amex paypal stripe transferencia efectivo oxxo cobro cobros cargo cargos', f: ['mercado pago', 'metodo de pago', 'metodos de pago', 'formas de pago', 'forma de pago'] },
    membresia: { w: 'membresia membresias suscripcion suscripciones subscripcion premium miembro miembros planes mensual anual pro vip', f: ['ser miembro', 'hacerme miembro', 'el plan anual', 'el plan mensual', 'que plan', 'tipos de plan'] },
    cancelar: { w: 'cancelar cancelo cancele cancelacion anular desuscribir desuscribirme', f: ['dar de baja', 'darme de baja', 'dejo de pagar', 'dejar de pagar', 'me salgo de', 'salirme de', 'quitar la renovacion', 'renovacion automatica', 'no renovar', 'que no se renueve', 'dejar de pagar', 'no me cobren', 'dejen de cobrarme', 'parar los cobros', 'que no me sigan cobrando', 'no quiero pagar mas', 'quitar la suscripcion', 'ya no quiero la membresia'] },
    reembolso: { w: 'reembolso reembolsos devolucion devoluciones devuelvan devuelvanme reintegro cobraron descontaron factura facturas recibo comprobante', f: ['cobro duplicado', 'pago duplicado', 'me cobraron', 'me cobran', 'que no hice', 'que no reconozco', 'no me activaron', 'no la activaron', 'no aparece mi membresia', 'no tengo mi membresia', 'cobro doble', 'doble cobro', 'cobraron dos veces', 'me descontaron', 'no reconozco'] },
    problema: { w: 'problema problemas error errores falla fallo bug rechazada rechazado rechazo', f: ['no funciona', 'no funcionan', 'no sirve', 'no carga', 'no abre', 'no se abre', 'no paso', 'no pasa', 'no se proceso', 'no se activo', 'no se activa', 'no me reconoce', 'no reconoce', 'sigo sin', 'sin acceso', 'no tengo acceso', 'no me dio acceso', 'en blanco', 'pantalla blanca', 'se queda cargando', 'no responde', 'no aparece', 'no me deja', 'no puedo', 'se traba', 'se congela', 'se cierra', 'no me llego', 'no llega'] },
    gratis: { w: 'gratis gratuito gratuita gratuitos free regalado', f: ['sin cuenta', 'sin pagar', 'sin costo', 'no pagar', 'sin tarjeta', 'es pago', 'todo es de pago', 'todo es pago', 'es de pago', 'todo se paga', 'es pagado', 'prueba gratis'] },
    beneficio: { w: 'ventaja ventajas beneficio beneficios incluye incluyen', f: ['vale la pena', 'que obtengo', 'que gano', 'que me da', 'que me dan', 'para que sirve pagar'] },
    limite: { w: 'limite limites bloqueado bloqueada bloqueo agotado agotados', f: ['cuantos ejercicios', 'ejercicios por dia', 'ya no puedo practicar', 'no me deja practicar', 'se acabaron', 'se acabo', 'se termino mi practica', 'llegue al limite', 'mas ejercicios', 'solo me deja', 'se me acabaron', 'se acabaron los ejercicios', 'ejercicios de hoy', 'no puedo hacer mas', 'no me deja hacer mas', 'no puedo seguir', 'ya no puedo practicar', 'seguir practicando', 'al dia', 'por dia'] },
    app: { w: 'app aplicacion descargar descargo descarga instalar instalo instalacion apple ios playstore', f: ['play store', 'google play', 'app store', 'appstore', 'tienda de apps', 'pantalla de inicio', 'pantalla principal', 'acceso directo'] },
    dispositivo: { w: 'celular telefono movil android iphone ipad tablet computadora laptop windows mac', f: [] },
    crear: { w: 'crear creo abrir abro hacer hago sacar saco', f: [] },
    cuenta: { w: 'cuenta cuentas perfil usuario', f: [] },
    datos: { w: 'datos', f: ['informacion personal'] },
    registro: { w: 'registrarme registrar registro registrarse inscribirme inscribir inscripcion', f: ['sign up', 'hacer una cuenta', 'hago una cuenta', 'hacer cuenta', 'hacerme una cuenta', 'sacar una cuenta', 'como me uno', 'quiero unirme', 'como empiezo a usar'] },
    entrar: { w: 'entrar entro ingresar ingreso acceder accedo login iniciar sesion acceso', f: ['iniciar sesion', 'inicio de sesion', 'no puedo entrar', 'no puedo acceder', 'no puedo ingresar'] },
    contrasena: { w: 'contrasena contrasenas password clave', f: ['olvide mi', 'cambiar mi correo', 'cambiar el correo', 'correo de confirmacion', 'confirmar mi correo', 'confirmar correo', 'verificar mi correo', 'codigo de verificacion'] },
    eliminar: { w: 'eliminar borrar elimino borro borren eliminen', f: ['eliminar mi cuenta', 'borrar mi cuenta', 'borrar mis datos', 'eliminar mis datos'] },
    curso: { w: 'curso cursos temario temas lecciones leccion academia modulos modulo programa contenido contenidos', f: [] },
    certificado: { w: 'certificado certificados certificacion diploma constancia insignia insignias medalla titulo', f: [] },
    nivel: { w: 'nivel niveles test a1 a2 b1 b2 c1 c2 principiante principiantes intermedio avanzado', f: ['test de nivel', 'examen de nivel', 'prueba de nivel', 'que nivel', 'mi nivel'] },
    examenes: { w: 'toefl ielts toeic cambridge', f: ['examen internacional', 'examenes internacionales', 'first certificate', 'b2 first'] },
    particular: { w: 'particular particulares privada privadas privado individual personalizada personalizadas videollamada zoom tutor tutoria tutorias', f: ['clases en vivo', 'clase en vivo', 'en vivo', 'uno a uno', '1 a 1', 'profesor personal', 'clase con leo', 'clases con leo', 'clases con el profe'] },
    riso: { w: 'riso ia inteligencia artificial chatbot bot robot asistente gpt chatgpt', f: ['inteligencia artificial', 'eres humano', 'eres una persona', 'eres real', 'eres persona'] },
    leo: { w: 'leo profe profesor maestro creador', f: ['profe leo', 'quien es leo', 'sobre leo'] },
    metodo: { w: 'metodo', f: ['metodo leo'] },
    sitio: { w: 'web', f: ['ingles con leo', 'inglesconleo', 'esta pagina', 'esta web', 'este sitio', 'esta app', 'esta aplicacion', 'esta academia', 'la academia', 'la pagina', 'el sitio', 'este lugar'] },
    queEs: { w: '', f: ['que es', 'de que se trata', 'de que trata', 'para que sirve', 'que ofrecen', 'que ofrece', 'como funciona', 'que hay en', 'que tienen', 'que puedo hacer', 'que se hace', 'como se usa', 'en que consiste', 'que me ofrece', 'quienes son'] },
    aqui: { w: '', f: ['que hago aqui', 'que hago aca', 'que hago en esta pagina', 'que es esto', 'que es esta pagina', 'para que sirve esto', 'para que sirve esta pagina', 'donde estoy', 'que hay aqui', 'que puedo hacer aqui', 'que hago ahora', 'no entiendo esta pagina', 'como funciona esto', 'que es esta seccion', 'explicame esta pagina', 'que sigue', 'de que se trata esta pagina', 'de que trata esta pagina', 'que hay en esta pagina', 'que es esta seccion', 'que hago', 'que debo hacer', 'que tengo que hacer aqui'] },
    oferta: { w: '', f: ['que ofrecen', 'que ofrece', 'que tienen', 'que me ofrecen', 'que hay', 'que dan', 'que puedo aprender', 'que enseñan', 'que ensenan'] },
    meta: { w: 'trabajo chamba empleo entrevista entrevistas oficina reunion reuniones viajar viaje viajes vacaciones turismo aeropuerto conversar fluido fluidez', f: ['para el trabajo', 'para mi trabajo', 'para viajar', 'para conversar', 'hablar ingles', 'quiero hablar ingles', 'aprender a hablar', 'perder el miedo', 'soltarme', 'hablar con fluidez'] },
    contacto: { w: 'soporte contacto contactar contactarlos whatsapp correo email mail humano persona telefono atencion', f: ['hablar con alguien', 'hablar con una persona', 'hablar con leo', 'servicio al cliente', 'atencion al cliente'] },
    audio: { w: 'audio audios sonido volumen', f: ['no suena', 'no se escucha', 'no oigo', 'sin sonido', 'no se oye', 'no escucho nada', 'no se oye nada'] },
    practicar: { w: 'practicar practica ejercicios ejercicio ejercitar', f: [] },
    empezar: { w: 'empezar empiezo comenzar comienzo iniciar inicio arranco arrancar', f: ['por donde empiezo', 'por donde empezar', 'desde cero', 'no se nada', 'nunca he estudiado', 'soy nuevo', 'soy nueva', 'que hago primero'] },
    progreso: { w: 'progreso avance avances estadisticas', f: ['mi progreso', 'se guarda', 'se pierde mi progreso'] },
    racha: { w: 'racha rachas', f: [] },
    horario: { w: 'horario horarios', f: ['a la hora que quiera', 'cuando quiera', 'cuando yo quiera', 'a que hora', 'cuando son', 'en que horario', 'a mi ritmo', 'cualquier hora', 'fecha de inicio', 'cuando empieza'] },
    tiempo: { w: '', f: ['se tarda', 'cuanto tarda', 'cuanto tardo', 'cuanto demora', 'cuanto me demoro', 'cuanto tiempo', 'en cuanto tiempo', 'cuantos meses', 'cuantos dias', 'que tan rapido', 'rapido aprendo'] },
    otroIdioma: { w: 'frances aleman italiano portugues chino japones coreano ruso arabe', f: [] },
    seguro: { w: 'seguro segura confiable estafa fraude legitimo legit real', f: ['es seguro', 'es confiable', 'es real'] },
    videos: { w: 'videos video youtube tiktok instagram facebook redes', f: [] },
    articulos: { w: 'articulos articulo guias guia blog', f: [] },
    diagnostico: { w: 'diagnostico', f: ['hoy te conviene', 'plan de estudio', 'mis errores'] },
    continuar: { w: '', f: ['pierdo todo', 'se pierde todo', 'si salgo', 'pierdo lo que hice', 'se pierde lo que hice', 'si cierro la pagina', 'pierdo mi progreso', 'donde me quede', 'donde quede', 'continuar donde', 'seguir donde', 'perdi mi avance', 'se borro mi avance'] },
    juego: { w: 'juego juegos rush', f: ['english rush'] },
    habilidad: { w: 'gramatica grammar vocabulario vocabulary listening escuchar escucha speaking pronunciar writing escribir escritura lectura leer reading', f: [] }
  };
  // Índices: palabra exacta → conceptos; lista para búsqueda aproximada.
  var EXACTA = {}, LISTA = [];
  Object.keys(C).forEach(function (k) {
    C[k].w.split(' ').filter(Boolean).forEach(function (w) { (EXACTA[w] = EXACTA[w] || []).push(k); LISTA.push([w, k]); });
    C[k].f = C[k].f.map(norm);
  });
  // Palabras que NUNCA se corrigen hacia otra (evita «cursi» → «curso», «pague» → «pagina», etc.). También las muy comunes.
  var COMUNES = ' que como para por con una uno los las del el la de en es se mi tu su me te lo le al y o no si ya hay muy mas pero cual cuando donde quien porque este esta eso esa ese son hola gracias quiero puedo tengo hacer saber necesito ayuda pagina paginas carga cargar cargan sale salio caso casa pase paso mes meses the and you how what is are ';

  function conceptos(n) {
    var hall = {}, toks = n.split(' ').filter(Boolean), sp = ' ' + n + ' ';
    var marca = sp.indexOf(' ingles con leo ') >= 0 || sp.indexOf(' inglesconleo ') >= 0;   // el nombre del sitio no es una pregunta por Leo
    Object.keys(C).forEach(function (k) { C[k].f.forEach(function (f) { if (f && sp.indexOf(' ' + f + ' ') >= 0) hall[k] = 2; }); });
    toks.forEach(function (t) {
      if (EXACTA[t]) { EXACTA[t].forEach(function (k) { hall[k] = Math.max(hall[k] || 0, 2); }); return; }
      if (COMUNES.indexOf(' ' + t + ' ') >= 0 || /^\d+$/.test(t)) return;
      var tol = tolerancia(t.length); if (!tol) return;
      for (var i = 0; i < LISTA.length; i++) {
        var w = LISTA[i][0]; if (w.length < 5 || w[0] !== t[0] && w[1] !== t[1]) continue;
        if (dist(t, w, tol) <= tol) hall[LISTA[i][1]] = Math.max(hall[LISTA[i][1]] || 0, 1);
      }
    });
    if (marca && !/\b(profe|profesor|quien es leo|sobre leo)\b/.test(n)) delete hall.leo;
    return hall;
  }

  // ---------- 3. Intenciones (la más específica gana) ----------
  // req: grupos que deben cumplirse (en cada grupo basta un concepto). nodo: respuesta oficial de chatbot.js.
  var I = [
    { id: 'reembolso', req: [['reembolso']], nodo: 'paymentIssue' },
    { id: 'pago_problema', req: [['pago', 'membresia'], ['problema']], nodo: 'paymentIssue' },
    { id: 'cancelar', req: [['cancelar']], nodo: 'cancel' },
    { id: 'eliminar_cuenta', req: [['eliminar'], ['cuenta', 'datos']], nodo: 'deleteAccount' },
    { id: 'eliminar_cuenta2', req: [['eliminar'], ['membresia', 'contrasena', 'entrar']], nodo: 'deleteAccount', peso: -1 },
    { id: 'contrasena', req: [['contrasena']], nodo: 'access' },
    { id: 'entrar', req: [['entrar']], nodo: 'access' },
    { id: 'registro', req: [['registro', 'crear'], ['cuenta']], nodo: 'signup' },
    { id: 'registro_gratis', req: [['registro'], ['gratis']], nodo: 'signup' },
    { id: 'registro2', req: [['registro']], nodo: 'signup', peso: -1 },
    { id: 'app_problema', req: [['app'], ['problema']], nodo: 'app' },
    { id: 'app', req: [['app']], nodo: 'app' },
    { id: 'app_dispositivo', req: [['dispositivo'], ['curso', 'practicar', 'metodo', 'cuenta', 'funciona']], nodo: 'app', peso: -1 },
    { id: 'app_dispositivo2', req: [['dispositivo']], nodo: 'app', peso: -2 },
    { id: 'audio', req: [['audio']], nodo: 'audioIssue' },
    { id: 'progreso_perdido', req: [['continuar']], nodo: 'continueSession' },
    { id: 'limite_bloqueo', req: [['limite'], ['problema', 'practicar']], nodo: 'limits' },
    { id: 'audio_problema', req: [['audio'], ['problema']], nodo: 'audioIssue' },
    { id: 'reporte_algo', req: [['problema'], ['practicar', 'curso']], nodo: 'reportBug' },
    { id: 'reporte', req: [['problema']], nodo: 'reportBug', peso: -2 },
    { id: 'habilidad', req: [['habilidad'], ['practicar', 'gratis', 'empezar']], nodo: 'skill' },
    { id: 'limite_gratis', req: [['limite'], ['gratis', 'practicar']], nodo: 'limits' },
    { id: 'precio_gratis', req: [['gratis'], ['precio', 'membresia', 'curso', 'app', 'practicar', 'certificado', 'pago']], nodo: 'free' },
    { id: 'limite', req: [['limite']], nodo: 'limits' },
    { id: 'gratis', req: [['gratis']], nodo: 'free' },
    { id: 'metodos_pago', req: [['pago']], nodo: 'pricing' },
    { id: 'precio_de', req: [['precio'], ['membresia', 'curso', 'entrar', 'app']], nodo: 'pricing' },
    { id: 'precio', req: [['precio']], nodo: 'pricing' },
    { id: 'seguro', req: [['seguro'], ['pago', 'membresia', 'precio', 'tarjeta', 'pagina', 'metodo', 'curso']], nodo: 'safe' },
    { id: 'beneficio_pago', req: [['beneficio'], ['pago', 'membresia', 'precio']], nodo: 'members' },
    { id: 'membresia', req: [['membresia']], nodo: 'members' },
    { id: 'beneficio', req: [['beneficio']], nodo: 'members', peso: -2 },
    { id: 'certificado', req: [['certificado']], nodo: 'insigniaInfo' },
    { id: 'examenes', req: [['examenes']], nodo: 'exams' },
    { id: 'particular', req: [['particular']], nodo: 'privateClasses' },
    { id: 'horario', req: [['horario']], nodo: 'schedule' },
    { id: 'tiempo', req: [['tiempo']], nodo: 'howLong' },
    { id: 'otro_idioma', req: [['otroIdioma']], nodo: 'onlyEnglish' },
    { id: 'nivel', req: [['nivel']], nodo: 'level' },
    { id: 'cursos', req: [['curso']], nodo: 'courses' },
    { id: 'empezar', req: [['empezar']], nodo: 'start' },
    { id: 'esta_pagina', req: [['aqui']], nodo: 'explainPage' },
    { id: 'aqui_sitio', req: [['aqui'], ['queEs', 'sitio']], nodo: 'explainPage' },
    { id: 'que_es_sitio', req: [['queEs'], ['sitio']], nodo: 'aboutSite' },
    { id: 'oferta', req: [['oferta']], nodo: 'aboutSite', peso: -2 },
    { id: 'sitio', req: [['sitio']], nodo: 'aboutSite', peso: -2 },
    { id: 'meta', req: [['meta']], nodo: 'goal', peso: -1 },
    { id: 'riso', req: [['riso']], nodo: 'risoInfo' },
    { id: 'quien_leo', req: [['leo']], nodo: 'aboutLeo' },
    { id: 'metodo', req: [['metodo']], nodo: 'aboutLeo', peso: -1 },
    { id: 'contacto_leo', req: [['contacto'], ['leo']], nodo: 'contact' },
    { id: 'contacto', req: [['contacto']], nodo: 'contact', peso: -1 },
    { id: 'racha', req: [['racha']], nodo: 'streakInfo' },
    { id: 'progreso', req: [['progreso']], nodo: 'progress' },
    { id: 'diagnostico', req: [['diagnostico']], nodo: 'diagnosis' },
    { id: 'juego', req: [['juego']], nodo: 'practice', peso: -1 },
    { id: 'videos', req: [['videos']], nodo: 'videos', peso: -1 },
    { id: 'articulos', req: [['articulos']], nodo: 'articles', peso: -1 },
    { id: 'habilidad_sola', req: [['habilidad']], nodo: 'skill', peso: -2 },
    { id: 'practicar', req: [['practicar']], nodo: 'practice', peso: -1 }
  ];

  // Preguntas de INGLÉS: no son de la academia aunque nombren una palabra de la lista («¿cómo se dice precio?»).
  var LENGUA = /\b(como se dice|como digo|como le digo|como se escribe|como escribo|como se pronuncia|como pronuncio|como se lee|que significa|que quiere decir|significado de|traduce|traduceme|traducir|traduccion|en ingles|in english|how do you say|what does|meaning of|conjuga|conjugacion|pasado de|participio|gerundio|tercera persona|esta bien dicho|es correcto|se dice asi|corrige|corrigeme|diferencia entre|cuando uso|cuando utilizo|cuando se usa|cuando se utiliza|mi frase|mi oracion|esta frase|esta oracion|por que esta mal|por que es incorrecto|por que no es correcto|como se usa|explicame (el|la|los|las) (verbo|tiempo|presente|pasado|futuro|uso)|ejemplos? de)\b/;
  // Una sola palabra ambigua: la decide el motor de Riso (pregunta si es cuenta o vocabulario).
  var AMBIGUA = /^(el |la |mi )?(pago|pagos|precio|precios|membresia|suscripcion|factura|cuenta|cancelar|cancelacion|reembolso)$/;

  function responder(q) {
    var n = norm(q);
    if (!n || n.length > 400) return null;
    var meta = /\b(entrevista|entrevistas|viaje|viajar|trabajo|reunion|reuniones)\b/.test(n) && !/(como se dice|como digo|como le digo|traduc|significa|se escribe|pronuncia)/.test(n);
    if ((LENGUA.test(n) && !meta) || AMBIGUA.test(n)) return null;
    var hall = conceptos(n), mejor = null, mejorS = -99;
    I.forEach(function (it, orden) {
      var s = 0;
      for (var g = 0; g < it.req.length; g++) {
        var m = 0; it.req[g].forEach(function (k) { if (hall[k] > m) m = hall[k]; });
        if (!m) return;
        s += m;
      }
      s = s * 10 + (it.peso || 0) * 3 - orden * 0.01;   // más grupos = más específica; a igualdad, el orden de la lista
      if (s > mejorS) { mejorS = s; mejor = it; }
    });
    if (!mejor) return null;
    if (mejor.nodo === 'skill') {
      var hs = ' ' + n + ' ';
      mejor = { id: mejor.id, nodo: /(gramatica|grammar)/.test(hs) ? 'practice_grammar' : /(vocabular)/.test(hs) ? 'practice_vocab' : /(listening|escuch)/.test(hs) ? 'practice_listening' : /(speaking|pronunciar)/.test(hs) ? 'practice_speaking' : /(writing|escribir|escritura)/.test(hs) ? 'practice_writing' : 'practice_reading' };
    }
    if (mejor.nodo === 'goal') {
      var mn = ' ' + n + ' ';
      mejor = { id: 'meta', nodo: /\b(trabaj|chamba|empleo|entrevist|oficina|reunion|correo)/.test(mn) ? 'goalWork' : /\b(viaj|vacacion|turismo|aeropuerto|hotel)/.test(mn) ? 'goalTravel' : 'goalTalk' };
    }
    // Una coincidencia débil (solo por corrección ortográfica) en una frase larga no basta: mejor reconocer que no se sabe.
    var exactas = Object.keys(hall).filter(function (k) { return hall[k] === 2; }).length;
    if (!exactas && n.split(' ').length > 6) return null;
    return { intencion: mejor.id, nodo: mejor.nodo, conceptos: Object.keys(hall) };
  }


  // ---------- 4b. «¿Cómo se dice X en inglés?» con el vocabulario del sitio (riso/tutor/diccionario.js), sin IA ----------
  var PIDE_TRAD = /^(?:(?:oye|hola|riso|disculpa|una pregunta|pregunta)\s+)*(?:como se dice|como digo|como le digo|como se escribe|como escribo|traduce|traduceme|traducir|traduccion de|how do you say)\s+(?:la palabra\s+|el verbo\s+)?(.+?)(?:\s+en ingles|\s+in english)?(?:\s+por favor)?$/;
  var SOLA = /^(.+?)\s+(?:en ingles|in english)$/;
  function traducir(q, dic) {
    dic = dic || root.RISO_DICCIONARIO;
    if (!dic) return null;
    var n = norm(q), m = PIDE_TRAD.exec(n) || SOLA.exec(n);
    if (!m) return null;
    var obj = m[1].replace(/^(el|la|los|las|un|una|unos|unas|mi|mis)\s+/, '').trim();
    if (!obj || obj.split(' ').length > 3) return null;
    return buscarPalabra(obj, dic);
  }
  function minus(w) { return w === 'I' || /^[A-Z][a-z]+day$|^(January|February|March|April|May|June|July|August|September|October|November|December|English)$/.test(w) ? w : w.charAt(0).toLowerCase() + w.slice(1); }
  function buscarPalabra(obj, dic) {
    dic = dic || root.RISO_DICCIONARIO; if (!dic) return null;
    for (var i = 0; i < dic.length; i++) {
      var d = dic[i]; if (d[0] !== obj && d[0] !== obj.replace(/e?s$/, '')) continue;
      var ens = String(d[1]).split('|').map(minus), ejs = Array.isArray(d[3]) ? d[3] : (d[3] ? [[d[3], d[4] || '']] : []);
      var texto = '«' + d[2] + '» en inglés se dice «' + ens[0] + '»' + (ens[1] ? ' (también «' + ens[1] + '»)' : '') + '.';
      return { texto: texto, ej: ejs.slice(0, 1), mas: ejs.slice(1), tipo: 'diccionario', palabra: { es: d[2], en: ens[0] } };
    }
    return null;
  }

  // ---------- 4c. Temas de la academia (temas.js vía conocimiento.js): clase, ficha, curso y práctica concretos ----------
  var VACIAS_T = ' y e o de del la el los las en con vs versus a the to un una para que como cuando uso usar se frases frase preguntas pregunta respuestas sujetos ejercicios verbo verbos tiempo ingles sobre mi me es son elegir bien depende algo cosas ';
  function tokensTema(s) { return norm(String(s).replace(/'/g, '')).split(' ').filter(function (t) { return t.length > 1 && VACIAS_T.indexOf(' ' + t + ' ') < 0; }).map(function (t) { return t.length > 4 ? t.replace(/s$/, '') : t; }).filter(function (t, i, a) { return a.indexOf(t) === i; }); }
  var INDICE_T = null;
  // Cada tema se reconoce por su nombre (sin lo que va entre paréntesis) y por los nombres de sus ejercicios. Las palabras
  // que aparecen en muchos temas («presente», «simple») pesan poco; las que distinguen («perfecto», «much») pesan mucho.
  function indiceTemas(K) {
    if (INDICE_T && INDICE_T.K === K) return INDICE_T;
    var frases = [], df = {};
    ((K && K.temas) || []).forEach(function (t) {
      [t.l].concat(t.k || []).forEach(function (f, i) {
        var tk = tokensTema(String(f).replace(/\([^)]*\)/g, ' '));
        if (tk.length) frases.push({ t: t, tk: tk, principal: i === 0 });
      });
    });
    frases.forEach(function (f) { f.tk.forEach(function (w) { df[w] = (df[w] || 0) + 1; }); });
    var N = frases.length || 1, idf = function (w) { return Math.log(1 + N / (df[w] || 1)); };
    INDICE_T = { K: K, frases: frases, idf: idf };
    return INDICE_T;
  }
  // Nombres con que la gente pide un tema y que no están en el nombre del tema.
  var ALIAS_T = [[/\b(presente perfecto|present perfect|have \+ participio|he comido)\b/, 'present-perfect-vs-past'], [/\b(futuro|future)\b/, 'will-going-to'],
    [/\b(hacer preguntas|hago preguntas|formar preguntas|como pregunto|como preguntar|wh questions?|palabras interrogativas)\b/, 'question-words'], [/\b(dias de la semana|los colores|plural)\b/, 'basicos-ingles'],
    [/\b(pasado perfecto|past perfect|had \+ participio)\b/, 'past-perfect'], [/\b(pasado de los verbos|verbos irregulares)\b/, 'verbos-irregulares'], [/\b(adjetivos posesivos|posesivos)\b/, 'posesivos'],
    [/\b(reported speech|estilo indirecto|discurso indirecto)\b/, 'estilo-indirecto'], [/\b(voz pasiva|passive voice)\b/, 'voz-pasiva'], [/\b(verbos modales|modales|modal verbs)\b/, 'modales-obligacion']];
  function temaDe(q, K) {
    K = K || root.RISO_CONOCIMIENTO; if (!K || !K.temas) return null;
    var na = norm(q);
    for (var ai = 0; ai < ALIAS_T.length; ai++) if (ALIAS_T[ai][0].test(na)) { var ta = K.temas.filter(function (t) { return t.id === ALIAS_T[ai][1]; })[0]; if (ta) return ta; }
    // Una frase en inglés para corregir («is this correct: she dont...») no es una pregunta por un tema.
    if (/\b(is (this|it) correct|esta bien dicho|es correcto|corrige|corrigeme)\b/.test(na) || (na.match(/\b(i|you|he|she|it|we|they|is|are|was|dont|doesnt|my|the|this)\b/g) || []).length >= 3) return null;
    var ix = indiceTemas(K), qt = tokensTema(q), mejor = null, mejorS = 0;
    if (!qt.length) return null;
    ix.frases.forEach(function (f) {
      var tot = 0, hit = 0, largo = false;
      f.tk.forEach(function (w) { var v = ix.idf(w); tot += v; if (qt.indexOf(w) >= 0) { hit += v; if (w.length >= 4) largo = true; } });
      if (!hit || (!largo && !f.principal)) return;   // «this is», «as»: palabras cortas solo cuentan con el nombre del tema
      var sc = hit / tot + (f.principal ? 0.02 : 0);
      if (sc >= 0.6 && sc > mejorS) { mejorS = sc; mejor = f.t; }
    });
    return mejor;
  }
  // Enlaces concretos del tema. plan: 'visitante' | 'gratis' | 'miembro' | 'cuenta'.
  function enlacesTema(t, plan) {
    if (!t) return [];
    var l = [];
    if (t.art) l.push({ label: 'Clase: ' + t.l, href: t.art });
    if (t.glo) l.push({ label: 'Explicación rápida', href: 'glosario/' + t.glo + '/' });
    if (t.f) l.push({ label: 'Practicar este tema', href: 'practica.html?skill=grammar&tema=' + encodeURIComponent(t.id) });
    if (t.c) l.push(t.c[2] || plan === 'miembro' ? { label: 'Curso: ' + t.c[1], href: 'academia.html#/curso/' + t.c[0] } : { label: 'Ver el curso (completo con la membresía)', href: 'academia-de-ingles.html' });
    return l;
  }
  function recomendar(t, plan) {
    if (!t) return null;
    var l = enlacesTema(t, plan); if (!l.length) return null;
    var curso = t.c ? (t.c[2] ? ' Además tienes el curso del Profe Leo, gratis con tu cuenta.' : plan === 'miembro' ? ' Y en tu academia está el curso completo del Profe Leo.' : ' La academia tiene un curso completo de este tema en la membresía.') : '';
    return { texto: 'Sobre «' + t.l + '» el Profe Leo ya tiene esto para ti, explicado paso a paso y con ejemplos.' + curso, links: l, tipo: 'tema', tema: t.id };
  }

  // ---------- 4d. Contexto: preguntas de seguimiento («¿y para Android?», «¿y el participio?», «otro ejemplo») ----------
  // ctx (lo guarda la página): { nodo, tema, palabra: {es, en}, verbo, pide }. Devuelve { texto } (pregunta completa) o
  // { accion: 'ejemplo' | 'aclarar' | 'tema' } o null si la pregunta se entiende sola.
  var DISP = { android: 'android', celular: 'android', iphone: 'iphone', ios: 'iphone', ipad: 'iphone', computadora: 'computadora', laptop: 'computadora', windows: 'computadora', mac: 'computadora', pc: 'computadora' };
  function dispositivo(q) { var t = norm(q).split(' '); for (var i = 0; i < t.length; i++) if (DISP[t[i]]) return DISP[t[i]] === 'computadora' ? 'pc' : DISP[t[i]] === 'iphone' ? 'ios' : 'android'; return null; }
  function seguimiento(q, ctx) {
    if (!ctx) return null;
    var n = norm(q), corta = n.split(' ').length <= 7, sigue = /^(y|e|entonces|pero|tambien|ok y|vale y|bueno y)\b/.test(n);
    if (!corta) return null;
    if (/^(dame |me das |quiero |pon(me)? )?(otro|otra|mas|un|una) (ejemplo|ejemplos|frase|oracion)s?\b|^otro$|^mas ejemplos$/.test(n)) return { accion: 'ejemplo' };
    if (/^(no (le )?entendi|no entiendo|no me quedo claro|no comprendo|explicame (mejor|mas facil|de otra forma)|mas facil|mas simple|como asi)\b/.test(n)) return { accion: 'aclarar' };
    if (ctx.nodo === 'app' && dispositivo(n) && (sigue || n.split(' ').length <= 4)) return { texto: 'como instalo la app en ' + dispositivo(n) };
    if (ctx.verbo && /\b(pasado|participio|gerundio|ing|tercera persona)\b/.test(n) && !/\b(de|del)\b\s+\w+\s*$/.test(n)) {
      var pide = (/(pasado|participio|gerundio|tercera persona)/.exec(n) || ['', 'pasado'])[1] || (/\bing\b/.test(n) ? 'gerundio' : 'pasado');
      return { texto: pide + ' de ' + ctx.verbo };
    }
    if (ctx.palabra && /\b(como se pronuncia|pronunciacion|como suena|como se lee|como lo digo)\b/.test(n) && n.split(' ').length <= 5) return { texto: 'como se pronuncia ' + ctx.palabra.en };
    if (ctx.tema && /\b(curso|clase|practicar|practica|ejercicios|leccion|donde lo estudio|donde aprendo|mas sobre eso)\b/.test(n) && /\b(eso|esto|ese tema|del tema|sobre eso|lo|hay|tienen)\b/.test(n)) return { accion: 'tema' };
    // «¿y abuelo?» después de una palabra, «¿y eat?» después de un verbo: misma pregunta con otra palabra
    var m = /^(?:y|e|y que tal|y como se dice|y el|y la)\s+([a-z]+(?: [a-z]+)?)$/.exec(n);
    if (m && ctx.palabra) return { texto: 'como se dice ' + m[1] };
    if (m && ctx.verbo && ctx.pide) return { texto: ctx.pide + ' de ' + m[1] };
    return null;
  }

  // ---------- 4e. Formas coloquiales de saludar y agradecer ----------
  var HOLA = /^(ola|holi|holis|holaa*|q onda|que onda|que hubo|quiubo|wena|wenas|buenas|saludos|hey|hi|hello|buen dia|buenos dias|buenas tardes|buenas noches|que tal|como estas|como vas)( riso| amigo| profe)?$/;
  var GRACIAS = /^(gracias|grax|mil gracias|muchas gracias|thanks|thank you|thank u|ty|genial|perfecto|excelente|ok gracias|listo|vale|ok|okey|okay|dale|entendido|super|bien|muy bien|chevere|chido|bacano)( riso| amigo| profe)?$/;
  function social(q) { var n = norm(q); if (HOLA.test(n)) return 'saludo'; if (GRACIAS.test(n)) return 'gracias'; return null; }

  // ---------- 4. Cuando Riso no sabe: respuestas naturales, sin aparentar capacidades ----------
  var NO_SE = [
    'Esa todavía no la sé responder bien, y prefiero no inventarte nada.',
    'Mmm, con eso no te puedo ayudar todavía. No quiero darte una respuesta incorrecta.',
    'Esa pregunta se me escapa por ahora. Anoté que la hiciste para aprender a responderla.'
  ];
  var NO_SE_INGLES = [
    'Esa duda de inglés no la tengo resuelta aquí todavía, y no quiero darte una respuesta a medias.',
    'Esa pregunta de inglés todavía no la puedo responder desde aquí sin arriesgarme a equivocarme.'
  ];
  var cuenta = 0;
  function noSe(opts) {
    opts = opts || {};
    var plan = opts.plan || 'visitante', ingles = !!opts.ingles, guia = opts.guia || null;
    var base = (ingles ? NO_SE_INGLES : NO_SE)[cuenta++ % (ingles ? NO_SE_INGLES.length : NO_SE.length)];
    var links = [], extra = '';
    if (guia && guia.u) { extra = ' Te dejo la guía que más se acerca a tu pregunta.'; links.push({ label: guia.t ? guia.t : 'Ver la guía', href: guia.u }); }
    if (plan === 'visitante') {
      extra += ingles ? ' Mientras, puedes practicar gratis ahora mismo o crear tu cuenta gratis para empezar los cursos TO BE y Pasado simple.'
        : ' Si quieres, puedes practicar gratis, ver los cursos o escribirle al equipo de Soporte.';
      links.push({ label: 'Practicar gratis', href: 'practica.html' }, { label: ingles ? 'Crear mi cuenta gratis' : 'Ver los cursos', href: ingles ? 'miembros.html' : 'academia-de-ingles.html' });
    } else if (plan === 'gratis') {
      // La membresía se menciona como mucho una vez por conversación y solo cuando de verdad ayudaría (dudas de inglés).
      if (ingles && opts.ofrecerMembresia) extra += ' Con la membresía, Riso AI te explica cada error de tus ejercicios con inteligencia artificial.';
      else extra += ' Puedes seguir con tu práctica o con tus cursos gratis, o escribirle al equipo de Soporte.';
      links.push({ label: 'Practicar', href: 'practica.html' }, { label: 'Mis cursos', href: 'academia.html' });
    } else {
      extra += ' Puedes revisar las guías de Aprende inglés o escribirle al equipo de Soporte.';
      links.push({ label: 'Aprende inglés', href: 'articulos.html' });
    }
    return { texto: base + extra, links: links.slice(0, 3), soporte: !ingles };
  }

  // ---------- 5. Registro anónimo de lo que no supo responder (sin cuenta, sin IP, sin datos personales) ----------
  var REGISTRO_ACTIVO = true, enviados = 0, apagado = false;
  var PII = /[^\s@]+@[^\s@]+\.[a-z]{2,}|(?:\d[\s().-]?){7,}|\b(contrasena|password|clave|cvv|tarjeta)\b.{0,6}[:=]/i;
  function registrarSinRespuesta(q, plan, tipo) {
    try {
      if (!REGISTRO_ACTIVO || apagado || enviados >= 5) return false;
      var t = String(q || '').replace(/\s+/g, ' ').trim();
      if (t.length < 3 || PII.test(t)) return false;
      if (typeof SUPABASE_URL === 'undefined' || typeof SUPABASE_ANON_KEY === 'undefined' || typeof fetch !== 'function') return false;
      enviados++;
      var pagina = '';
      try { pagina = String(root.location && root.location.pathname || '').split('/').pop().slice(0, 60); } catch (e) {}
      fetch(SUPABASE_URL + '/rest/v1/rpc/riso_registrar_sin_respuesta', {   // eslint-disable-line no-undef
        method: 'POST', keepalive: true,
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },   // eslint-disable-line no-undef
        body: JSON.stringify({ p_texto: t.slice(0, 160), p_plan: plan || 'visitante', p_tipo: tipo || 'academia', p_pagina: pagina })
      }).then(function (r) { if (r && r.status === 404) apagado = true; }, function () {});
      return true;
    } catch (e) { return false; }
  }

  var api = { responder: responder, traducir: traducir, buscarPalabra: buscarPalabra, temaDe: temaDe, recomendar: recomendar, enlacesTema: enlacesTema, seguimiento: seguimiento, dispositivo: dispositivo, social: social, noSe: noSe, registrarSinRespuesta: registrarSinRespuesta, _int: { norm: norm, dist: dist, conceptos: conceptos, LENGUA: LENGUA, INTENCIONES: I } };
  root.RisoSaber = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
