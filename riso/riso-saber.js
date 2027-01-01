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
  var ABREV = { dic: 'dice', dce: 'dice', dise: 'dice', komo: 'como', kmo: 'como', cmo: 'como', signfica: 'significa', sinifica: 'significa', sigifica: 'significa', q: 'que', k: 'que', ke: 'que', qe: 'que', xq: 'porque', pq: 'porque', porq: 'porque', xk: 'porque', tmb: 'tambien', tb: 'tambien',
    x: 'por', d: 'de', pa: 'para', cel: 'celular', cell: 'celular', compu: 'computadora', pc: 'computadora', info: 'informacion', porfa: 'por favor',
    pls: 'por favor', plis: 'por favor', xfa: 'por favor', tqm: '', ntp: '', bn: 'bien', msj: 'mensaje', grax: 'gracias', grs: 'gracias', ps: 'pues',
    aplicasion: 'aplicacion', aplicacio: 'aplicacion', aplicaion: 'aplicacion', apk: 'app', apps: 'app', aplicaciones: 'aplicacion', playstore: 'play store',
    googleplay: 'google play', iphon: 'iphone', ipone: 'iphone', aifon: 'iphone', androi: 'android', mercadopago: 'mercado pago', paipal: 'paypal', paypa: 'paypal',
    loguear: 'login', loguearme: 'login', logearme: 'login', logear: 'login', signup: 'registrarme', kmo: 'como', komo: 'como', cmo: 'como', q: 'que', ke: 'que', k: 'que', dise: 'dice', dize: 'dice', sdice: 'se dice', englis: 'ingles', inlges: 'ingles', ingels: 'ingles',
    kuando: 'cuando', cuamdo: 'cuando', kual: 'cual', kuales: 'cuales', tobe: 'to be', diferensia: 'diferencia', esplicame: 'explicame', xplicame: 'explicame', explicme: 'explicame',
    pasdo: 'pasado', pasao: 'pasado', pazado: 'pasado', psado: 'pasado', partisipio: 'participio', particpio: 'participio' };

  // Faltas «de oído» en las palabras que arman la pregunta (8 dic 2026): b/v, c/s/z, h muda, ll/y, qu/k.
  // «escrive», «nececito», «pronunsia», «bervo», «sinificado» → forma correcta. Solo palabras del español que
  // estructuran preguntas (nunca palabras en inglés), así que no cambia la palabra que la persona quiere traducir.
  var FONO_BASE = ['escribe', 'escribo', 'escribir', 'escrito', 'necesito', 'necesita', 'necesitas', 'pronuncia', 'pronuncio', 'pronunciar', 'pronunciacion',
    'verbo', 'verbos', 'significa', 'significado', 'diferencia', 'diferencias', 'ejemplo', 'ejemplos', 'oracion', 'oraciones', 'vocabulario', 'traduce', 'traducir', 'traduccion',
    'decir', 'dice', 'digo', 'hacer', 'hago', 'hace', 'cuando', 'cual', 'cuales', 'como', 'pasado', 'presente', 'futuro', 'participio', 'gerundio', 'sinonimo', 'sinonimos',
    'contrario', 'opuesto', 'vez', 'veces', 'necesario', 'explicame', 'explica', 'ingles', 'espanol', 'palabra', 'palabras', 'frase', 'frases', 'usar', 'uso', 'usa'];
  function fono(w) { return w.replace(/h/g, '').replace(/v/g, 'b').replace(/ll/g, 'y').replace(/qu(?=[ei])/g, 'k').replace(/c(?=[ei])/g, 's').replace(/z/g, 's').replace(/c/g, 'k').replace(/x/g, 'ks'); }
  var FONO = {}; FONO_BASE.forEach(function (w) { FONO[fono(w)] = w; });
  function corrigeFono(t) { if (t.length < 4 || Object.prototype.hasOwnProperty.call(ABREV, t)) return t; var f = fono(t); return Object.prototype.hasOwnProperty.call(FONO, f) ? FONO[f] : t; }

  // 9 dic 2026: falta de una letra en las palabras que arman la pregunta («sinifica», «signifca», «pronucia»), solo en las 3
  // primeras palabras (donde va el marco de la pregunta) y nunca si la palabra existe en inglés («present» no es «presente»).
  var EN_SET = null;
  function enSet() { if (EN_SET) return EN_SET; EN_SET = {}; try { (root.RISO_DICCIONARIO || []).forEach(function (d) { String(d[1]).toLowerCase().split(/[^a-z']+/).forEach(function (w) { if (w) EN_SET[w] = 1; }); }); } catch (e) {} return EN_SET; }
  function dist1(a, b) {   // distancia de edición <= 1 (inserción, borrado o cambio)
    if (a === b) return true; var la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false;
    var i = 0, j = 0, d = 0;
    while (i < la && j < lb) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false; if (la > lb) i++; else if (lb > la) j++; else { i++; j++; } }
    return d + (la - i) + (lb - j) <= 1;
  }
  // Otra forma del mismo verbo («explico» frente a «explica», «explicas»): no es un error de tecleo.
  function mismaRaiz(a, b) { var n = Math.min(a.length, b.length); return a.slice(0, n - 1) === b.slice(0, n - 1); }
  function corrigeMarco(t, pos) {
    if (pos > 2 || t.length < 7 || FONO_BASE.indexOf(t) >= 0 || enSet()[t]) return t;
    for (var k = 0; k < FONO_BASE.length; k++) if (FONO_BASE[k].length >= 7 && dist1(t, FONO_BASE[k]) && !mismaRaiz(t, FONO_BASE[k])) return FONO_BASE[k];
    return t;
  }
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9@ ]+/g, ' ')
      .replace(/([a-z])\1{2,}/g, '$1')            // «holaaa», «cuantooo»
      .replace(/\s+/g, ' ').trim()
      .split(' ').map(function (t, i) { return Object.prototype.hasOwnProperty.call(ABREV, t) ? ABREV[t] : corrigeMarco(corrigeFono(t), i); }).join(' ')
      .replace(/\b(como|que|cual) s (dice|dicen|escribe|pronuncia|traduce|usa|lee)\b/g, '$1 se $2')   // «cmo s dice vaso»
      .replace(/^(?:(?:hola+|holi|holis|buenas|buenos dias|buenas tardes|buenas noches|hey|oye|riso|amigo|profe|disculpa|perdon|una pregunta|pregunta)\s+)+(?=(?:como|que|cual|cuando|donde|por que|traduce|traduceme|diferencia|pasado|participio|plural|esta bien|es correcto|corrige|corrigeme|no entiendo|explicame)\b)/, '')   // «holaa oye cómo se dice perro», «buenas, qué significa…» (13 dic)
      .replace(/^no (?:le )?(?:entiendo|comprendo|entendi)(?: bien| muy bien)? (?:el |la |los |las |lo de |eso de )?(?=[a-z]+ [a-z]+)(?!(?:nada|tu|tus|la respuesta|lo anterior|eso|esto|lo que|que|por que|porque|como|bien|muy|esta pagina|esta seccion|la pagina)\b)/, 'explicame ')   // «no entiendo in on at» = pide explicación (13 dic)
      .replace(/^(?:(?:necesito|quiero|quisiera|me gustaria|ocupo) saber|me (?:puedes|podrias) decir|sabes|dime|disculpa|una pregunta) (?=(?:como|que|cual|cuando|donde|por que) )/, '')   // «necesito saber cómo se dice…» (8 dic)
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
    precio: { w: 'precio precios cuesta cuestan costo costos cuestas valor tarifa tarifas cobran cobra mensualidad barato caro caros baratos descuento descuentos cupon cupones promocion oferta ofertas dolares pesos moneda price prices pricing cost costs fee fees', f: ['how much is the membership', 'how much does it cost', 'how much is it', 'how much does the membership cost', 'cuanto sale', 'cuanto vale', 'cuanto cobran', 'cuanto pago', 'cuanto hay que pagar', 'cuanto tengo que pagar', 'cuanto me cuesta', 'cuanto me sale', 'cuanto seria', 'how much', 'cuanta plata', 'cuanta lana', 'cuanto varo', 'cuanto dinero', 'cuanto billete', 'que vale', 'una sola vez', 'pago unico', 'se paga cada'] },
    pago: { w: 'pago pagos pagar pague pagando tarjeta tarjetas credito debito visa mastercard amex paypal stripe transferencia efectivo oxxo cobro cobros cargo cargos', f: ['mercado pago', 'metodo de pago', 'metodos de pago', 'formas de pago', 'forma de pago'] },
    membresia: { w: 'membresia membresias suscripcion suscripciones subscripcion premium miembro miembros planes mensual anual pro vip membership memberships subscription subscriptions', f: ['ser miembro', 'hacerme miembro', 'el plan anual', 'el plan mensual', 'que plan', 'tipos de plan'] },
    cancelar: { w: 'cancelar cancelo cancele cancelacion anular desuscribir desuscribirme cancel unsubscribe', f: ['dar de baja', 'darme de baja', 'dejo de pagar', 'dejar de pagar', 'me salgo de', 'salirme de', 'quitar la renovacion', 'renovacion automatica', 'no renovar', 'que no se renueve', 'dejar de pagar', 'no me cobren', 'dejen de cobrarme', 'parar los cobros', 'que no me sigan cobrando', 'no quiero pagar mas', 'quitar la suscripcion', 'ya no quiero la membresia'] },
    reembolso: { w: 'reembolso reembolsos devolucion devoluciones devuelvan devuelvanme reintegro cobraron descontaron factura facturas recibo comprobante refund refunds', f: ['devolver el dinero', 'devolver mi dinero', 'devuelvan el dinero', 'devuelvan mi dinero', 'regresar mi dinero', 'cobro duplicado', 'pago duplicado', 'me cobraron', 'me cobran', 'que no hice', 'que no reconozco', 'no me activaron', 'no la activaron', 'no aparece mi membresia', 'no tengo mi membresia', 'cobro doble', 'doble cobro', 'cobraron dos veces', 'me descontaron', 'no reconozco'] },
    problema: { w: 'problema problemas error errores falla fallo bug rechazada rechazado rechazo', f: ['no funciona', 'no funcionan', 'no sirve', 'no carga', 'no abre', 'no se abre', 'no paso', 'no pasa', 'no se proceso', 'no se activo', 'no se activa', 'no me reconoce', 'no reconoce', 'sigo sin', 'sin acceso', 'no tengo acceso', 'no me dio acceso', 'en blanco', 'pantalla blanca', 'se queda cargando', 'no responde', 'no aparece', 'no me deja', 'no puedo', 'se traba', 'se congela', 'se cierra', 'no me llego', 'no llega'] },
    gratis: { w: 'gratis gratuito gratuita gratuitos free regalado', f: ['sin cuenta', 'sin pagar', 'sin costo', 'no pagar', 'sin tarjeta', 'es pago', 'todo es de pago', 'todo es pago', 'es de pago', 'todo se paga', 'es pagado', 'prueba gratis'] },
    beneficio: { w: 'ventaja ventajas beneficio beneficios incluye incluyen', f: ['vale la pena', 'que obtengo', 'que gano', 'que me da', 'que me dan', 'para que sirve pagar'] },
    limite: { w: 'limite limites bloqueado bloqueada bloqueo agotado agotados', f: ['cuantos ejercicios', 'ejercicios por dia', 'ya no puedo practicar', 'no me deja practicar', 'se acabaron', 'se acabo', 'se termino mi practica', 'llegue al limite', 'mas ejercicios', 'solo me deja', 'se me acabaron', 'se acabaron los ejercicios', 'ejercicios de hoy', 'no puedo hacer mas', 'no me deja hacer mas', 'no puedo seguir', 'ya no puedo practicar', 'seguir practicando', 'al dia', 'por dia'] },
    app: { w: 'app aplicacion descargar descargo descarga instalar instalo instalacion apple ios playstore', f: ['play store', 'google play', 'app store', 'appstore', 'tienda de apps', 'pantalla de inicio', 'pantalla principal', 'acceso directo'] },
    dispositivo: { w: 'celular telefono movil android iphone ipad tablet computadora laptop windows mac', f: [] },
    crear: { w: 'crear creo abrir abro hacer hago sacar saco', f: [] },
    cuenta: { w: 'cuenta cuentas perfil usuario', f: [] },
    datos: { w: 'datos', f: ['informacion personal'] },
    registro: { w: 'registrarme registrar registro registrarse inscribirme inscribir inscripcion register registration enroll enrol', f: ['create an account', 'make an account', 'how do i join', 'sign me up', 'sign up', 'hacer una cuenta', 'hago una cuenta', 'hacer cuenta', 'hacerme una cuenta', 'sacar una cuenta', 'como me uno', 'quiero unirme', 'como empiezo a usar'] },
    entrar: { w: 'entrar entro ingresar ingreso acceder accedo login iniciar sesion acceso signin', f: ['sign in', 'log in', 'cant log in', 'cannot log in', 'iniciar sesion', 'inicio de sesion', 'no puedo entrar', 'no puedo acceder', 'no puedo ingresar'] },
    contrasena: { w: 'contrasena contrasenas password clave passwd', f: ['forgot my password', 'reset my password', 'reset password', 'olvide mi', 'cambiar mi correo', 'cambiar el correo', 'correo de confirmacion', 'confirmar mi correo', 'confirmar correo', 'verificar mi correo', 'codigo de verificacion'] },
    eliminar: { w: 'eliminar borrar elimino borro borren eliminen', f: ['eliminar mi cuenta', 'borrar mi cuenta', 'borrar mis datos', 'eliminar mis datos'] },
    curso: { w: 'courses curso cursos temario temas lecciones leccion academia modulos modulo programa contenido contenidos', f: [] },
    palabrasMias: { w: 'flashcards', f: ['mis palabras', 'guardar palabras', 'guardar una palabra', 'guardar palabra', 'guardo palabras', 'palabras guardadas', 'tarjetas de memoria', 'repeticion espaciada', 'repaso espaciado', 'vocabulario personal', 'palabras que olvido', 'palabras que se me olvidan'] },
    certificado: { w: 'certificado certificados certificacion diploma constancia insignia insignias medalla titulo', f: [] },
    nivel: { w: 'nivel niveles test a1 a2 b1 b2 c1 c2 principiante principiantes intermedio avanzado', f: ['test de nivel', 'examen de nivel', 'prueba de nivel', 'que nivel', 'mi nivel'] },
    examenes: { w: 'toefl ielts toeic cambridge examenes exams simulacro simulacros', f: ['hay examenes', 'tienen examenes', 'examenes de ingles', 'practice tests', 'examen internacional', 'examenes internacionales', 'first certificate', 'b2 first'] },
    particular: { w: 'particular particulares privada privadas privado individual personalizada personalizadas videollamada zoom tutor tutoria tutorias', f: ['clases con profesor', 'clase con profesor', 'con un profesor', 'profesor particular', 'clases en vivo', 'clase en vivo', 'en vivo', 'uno a uno', '1 a 1', 'profesor personal', 'clase con leo', 'clases con leo', 'clases con el profe'] },
    riso: { w: 'riso ia inteligencia artificial chatbot bot robot asistente gpt chatgpt', f: ['inteligencia artificial', 'eres humano', 'eres una persona', 'eres real', 'eres persona', 'eres profesor', 'eres un profesor', 'eres el profesor', 'eres mi profesor', 'eres tutor', 'eres leo', 'eres el profe'] },
    leo: { w: 'leo profe profesor maestro creador', f: ['profe leo', 'quien es leo', 'sobre leo'] },
    metodo: { w: 'metodo', f: ['metodo leo', 'ingles sin miedo'] },
    sitio: { w: 'web', f: ['ingles con leo', 'inglesconleo', 'esta pagina', 'esta web', 'este sitio', 'esta app', 'esta aplicacion', 'esta academia', 'la academia', 'la pagina', 'el sitio', 'este lugar'] },
    queEs: { w: '', f: ['que es', 'de que se trata', 'de que trata', 'para que sirve', 'que ofrecen', 'que ofrece', 'como funciona', 'que hay en', 'que tienen', 'que puedo hacer', 'que se hace', 'como se usa', 'en que consiste', 'que me ofrece', 'quienes son'] },
    aqui: { w: '', f: ['que hago aqui', 'que hago aca', 'que hago en esta pagina', 'que es esto', 'que es esta pagina', 'para que sirve esto', 'para que sirve esta pagina', 'donde estoy', 'que hay aqui', 'que puedo hacer aqui', 'que hago ahora', 'no entiendo esta pagina', 'como funciona esto', 'que es esta seccion', 'explicame esta pagina', 'que sigue', 'de que se trata esta pagina', 'de que trata esta pagina', 'que hay en esta pagina', 'que es esta seccion', 'que hago', 'que debo hacer', 'que tengo que hacer aqui'] },
    oferta: { w: '', f: ['que ofrecen', 'que ofrece', 'que tienen', 'que me ofrecen', 'que hay', 'que dan', 'que puedo aprender', 'que enseñan', 'que ensenan'] },
    meta: { w: 'trabajo chamba empleo entrevista entrevistas oficina reunion reuniones viajar viaje viajes vacaciones turismo aeropuerto conversar fluido fluidez acento', f: ['para el trabajo', 'para mi trabajo', 'para viajar', 'para conversar', 'hablar ingles', 'quiero hablar ingles', 'aprender a hablar', 'perder el miedo', 'soltarme', 'hablar con fluidez', 'mejorar mi pronunciacion', 'mejorar la pronunciacion', 'mi pronunciacion', 'mejorar mi acento'] },
    contacto: { w: 'soporte contacto contactar contactarlos whatsapp correo email mail humano persona telefono atencion support contact', f: ['contact you', 'talk to someone', 'hablar con alguien', 'hablar con una persona', 'hablar con leo', 'servicio al cliente', 'atencion al cliente'] },
    carga: { w: '', f: ['no carga', 'no me carga', 'no cargan', 'no abre', 'no se abre', 'no me abre', 'se queda cargando', 'queda cargando', 'pantalla en blanco', 'pagina en blanco', 'se ve en blanco', 'no se ve nada', 'muy lenta', 'muy lento', 'tarda mucho en cargar', 'no aparece nada'] },   // 16 dic 2026: la página o la app no cargan
    audio: { w: 'audio audios sonido volumen', f: ['no suena', 'no se escucha', 'no oigo', 'sin sonido', 'no se oye', 'no escucho nada', 'no se oye nada'] },
    practicar: { w: 'practicar practica ejercicios ejercicio ejercitar', f: [] },
    empezar: { w: 'empezar empiezo comenzar comienzo iniciar inicio arranco arrancar', f: ['aprender ingles', 'aprendo ingles', 'aprenda ingles', 'mejorar mi ingles', 'mejorar el ingles', 'estudiar ingles', 'learn english', 'por donde empiezo', 'por donde empezar', 'desde cero', 'no se nada', 'nunca he estudiado', 'soy nuevo', 'soy nueva', 'que hago primero'] },
    evaluacion: { w: 'evaluacion evaluaciones repruebo reprobar repruebe reprobe reprobado repruebas apruebo aprobar intentos', f: ['examen final', 'examen del curso', 'no apruebo', 'no paso el examen'] },   // evaluaciones de la Academia (batería 11)
    progreso: { w: 'progreso avance avances estadisticas', f: ['mi progreso', 'se guarda', 'se pierde mi progreso'] },
    racha: { w: 'racha rachas', f: [] },
    horario: { w: 'horario horarios', f: ['a la hora que quiera', 'cuando quiera', 'cuando yo quiera', 'a que hora', 'cuando son', 'en que horario', 'a mi ritmo', 'cualquier hora', 'fecha de inicio', 'cuando empieza'] },
    tiempo: { w: '', f: ['se tarda', 'cuanto tarda', 'cuanto tardo', 'cuanto demora', 'cuanto me demoro', 'cuanto tiempo', 'en cuanto tiempo', 'cuantos meses', 'cuantos dias', 'que tan rapido', 'rapido aprendo'] },
    otroIdioma: { w: 'frances aleman italiano portugues chino japones coreano ruso arabe', f: [] },
    seguro: { w: 'seguro segura confiable estafa fraude legitimo legit real', f: ['es seguro', 'es confiable', 'es real'] },
    videos: { w: 'videos video youtube tiktok instagram facebook redes', f: [] },
    articulos: { w: 'articulos articulo guias guia blog', f: [] },
    diagnostico: { w: 'diagnostico', f: ['hoy te conviene'] },
    planEstudio: { w: '', f: ['plan de estudio', 'plan de estudios', 'mi plan de hoy', 'sesion de hoy'] },
    errores: { w: '', f: ['mis errores', 'mis fallos', 'ejercicios que falle', 'ejercicios que he fallado', 'repaso de errores', 'repaso personal'] },   // 9 dic 2026: antes «mis errores» llevaba al diagnóstico
    continuar: { w: '', f: ['pierdo todo', 'se pierde todo', 'si salgo', 'pierdo lo que hice', 'se pierde lo que hice', 'si cierro la pagina', 'pierdo mi progreso', 'donde me quede', 'donde quede', 'continuar donde', 'seguir donde', 'perdi mi avance', 'se borro mi avance'] },
    juego: { w: 'juego juegos rush', f: ['english rush'] },
    sinAcceso: { w: 'bloqueado bloqueados bloqueada bloqueadas candado', f: ['sigo viendo', 'sigue bloqueado', 'siguen bloqueados', 'no se activo', 'no se activa', 'no tengo acceso', 'no me deja entrar a los cursos', 'no me aparece la membresia', 'sigo sin acceso', 'me sigue pidiendo pagar', 'me pide pagar otra vez'] },   // 16 dic 2026
    noEntiendo: { w: '', f: ['no entiendo una leccion', 'no entiendo la leccion', 'no entendi la leccion', 'no entiendo el ejercicio', 'no entiendo un ejercicio', 'no entendi el ejercicio', 'no entiendo el tema', 'me cuesta entender la leccion', 'no le entiendo a la leccion', 'si no entiendo una leccion'] },
    apariencia: { w: 'oscuro oscura nocturno claro claridad', f: ['modo oscuro', 'modo noche', 'modo nocturno', 'tema oscuro', 'dark mode', 'modo claro', 'cambiar los colores', 'cambiar el color', 'fondo negro', 'fondo oscuro', 'me molesta la luz', 'pantalla oscura'] },   // 16 dic 2026
    salir: { w: 'logout', f: ['cerrar sesion', 'cierro sesion', 'cierro mi sesion', 'cerrar mi sesion', 'cerrar la sesion', 'salir de mi cuenta', 'salgo de mi cuenta', 'salirme de mi cuenta', 'log out', 'sign out', 'desconectarme'] },
    renovar: { w: 'renueva renovacion renovar renuevan renueve automatico automatica automaticamente recurrente', f: ['cada mes', 'me van a cobrar', 'me cobran cada', 'se cobra solo', 'cobro automatico', 'debito automatico'] },
    edad: { w: 'nino nina ninos ninas hijo hija hijos hijas menor menores adolescente adolescentes edad kids', f: ['para ninos', 'anos puede', 'mi hijo', 'mi hija', 'que edad'] },
    devolucion: { w: 'refund', f: ['devuelven el dinero', 'devuelven mi dinero', 'dinero de vuelta', 'me devuelven', 'devolucion del dinero', 'garantia de devolucion', 'si no me gusta', 'politica de reembolso', 'piden reembolso', 'pedir reembolso', 'hay reembolso', 'dan reembolso', 'tienen reembolso', 'reembolso si'] },
    corregidoMal: { w: '', f: ['mal corregido', 'mal corregida', 'esta mal corregido', 'corrigio mal', 'me lo marco mal', 'me marco mal', 'marco incorrecta', 'marco incorrecto', 'error en un ejercicio', 'error en el ejercicio', 'encontre un error', 'la respuesta esta mal', 'respuesta correcta esta mal', 'ejercicio esta mal', 'ejercicio mal'] },
    habilidad: { w: 'gramatica grammar vocabulario vocabulary listening escuchar escucha speaking pronunciar writing escribir escritura lectura leer reading', f: [] }
  };
  // Índices: palabra exacta → conceptos; lista para búsqueda aproximada.
  var EXACTA = {}, LISTA = [];
  Object.keys(C).forEach(function (k) {
    C[k].w.split(' ').filter(Boolean).forEach(function (w) { (EXACTA[w] = EXACTA[w] || []).push(k); LISTA.push([w, k]); });
    C[k].f = C[k].f.map(norm);
  });
  // Palabras que NUNCA se corrigen hacia otra (evita «cursi» → «curso», «pague» → «pagina», etc.). También las muy comunes.
  var COMUNES = ' adios adio chao mejor mejorar window ventana person people que como para por con una uno los las del el la de en es se mi tu su me te lo le al y o no si ya hay muy mas pero cual cuando donde quien porque este esta eso esa ese son hola gracias quiero puedo tengo hacer saber necesito ayuda pagina paginas carga cargar cargan sale salio caso casa pase paso mes meses the and you how what is are ';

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
    { id: 'corregido_mal', req: [['corregidoMal']], nodo: 'reportBug', peso: 1 },
    { id: 'pagado_sin_acceso', req: [['pago', 'membresia', 'precio'], ['sinAcceso']], nodo: 'paymentIssue', peso: 2 },   // «pagué y sigo viendo los cursos bloqueados»
    { id: 'no_entiendo_leccion', req: [['noEntiendo']], nodo: 'lessonHelp', peso: 1 },   // 16 dic 2026: «el ejercicio está mal corregido»
    { id: 'apariencia', req: [['apariencia']], nodo: 'darkMode' },
    { id: 'salir', req: [['salir']], nodo: 'logout', peso: 1 },
    { id: 'renovar', req: [['renovar']], nodo: 'renewal', peso: -1 },
    { id: 'renovar_membresia', req: [['renovar'], ['membresia', 'pago', 'precio']], nodo: 'renewal', peso: 0.5 },
    { id: 'cancelar_renovacion', req: [['cancelar'], ['renovar']], nodo: 'cancel', peso: 1.5 },   // «quitar la renovación» es cancelar: gana cancel
    { id: 'devolucion', req: [['devolucion']], nodo: 'refund', peso: 1 },
    { id: 'edad', req: [['edad']], nodo: 'ages', peso: -0.5 },
    { id: 'reembolso', req: [['reembolso']], nodo: 'paymentIssue' },
    { id: 'pago_problema', req: [['pago', 'membresia'], ['problema']], nodo: 'paymentIssue' },
    { id: 'cancelar', req: [['cancelar']], nodo: 'cancel' },
    { id: 'eliminar_cuenta', req: [['eliminar'], ['cuenta', 'datos']], nodo: 'deleteAccount' },
    { id: 'eliminar_cuenta2', req: [['eliminar'], ['membresia', 'contrasena', 'entrar']], nodo: 'deleteAccount', peso: -1 },
    { id: 'contrasena', req: [['contrasena']], nodo: 'access' },
    { id: 'entrar_academia', req: [['entrar'], ['curso']], nodo: 'enterAcademy', peso: -0.5 },   // «¿cómo entro a la academia?» (16 dic 2026)
    { id: 'carga_audio', req: [['carga'], ['audio']], nodo: 'audioIssue' },
    { id: 'carga', req: [['carga']], nodo: 'loadIssue', peso: 1 },   // «la página no carga los ejercicios» es carga, no un reporte
    { id: 'entrar', req: [['entrar']], nodo: 'access' },
    { id: 'registro', req: [['registro', 'crear'], ['cuenta']], nodo: 'signup' },
    { id: 'registro_gratis', req: [['registro'], ['gratis']], nodo: 'signup' },
    { id: 'registro2', req: [['registro']], nodo: 'signup', peso: -1 },
    { id: 'certificado_descargar', req: [['certificado'], ['app']], nodo: 'insigniaInfo' },   // «descargar mi constancia» (batería 10)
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
    { id: 'seguro_solo', req: [['seguro']], nodo: 'safe', peso: -3 },
    { id: 'membresia', req: [['membresia']], nodo: 'members' },
    { id: 'beneficio', req: [['beneficio']], nodo: 'members', peso: -2 },
    { id: 'certificado', req: [['certificado']], nodo: 'insigniaInfo' },
    { id: 'mis_palabras', req: [['palabrasMias']], nodo: 'misPalabras' },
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
    { id: 'evaluacion_perder', req: [['evaluacion'], ['progreso', 'continuar']], nodo: 'evaluacionInfo' },
    { id: 'evaluacion', req: [['evaluacion']], nodo: 'evaluacionInfo' },
    { id: 'progreso', req: [['progreso']], nodo: 'progress' },
    { id: 'diagnostico', req: [['diagnostico']], nodo: 'diagnosis' },
    { id: 'errores', req: [['errores']], nodo: 'mistakesInfo' },
    { id: 'plan_estudio', req: [['planEstudio']], nodo: 'planInfo' },
    { id: 'juego', req: [['juego']], nodo: 'practice', peso: -1 },
    { id: 'videos', req: [['videos']], nodo: 'videos', peso: -1 },
    { id: 'articulos', req: [['articulos']], nodo: 'articles', peso: -1 },
    { id: 'habilidad_sola', req: [['habilidad']], nodo: 'skill', peso: -2 },
    { id: 'practicar', req: [['practicar']], nodo: 'practice', peso: -1 }
  ];

  // Preguntas de INGLÉS: no son de la academia aunque nombren una palabra de la lista («¿cómo se dice precio?»).
  var LENGUA = /\b(como saludo en|como me despido en|como empiezo un|como inicio un|como termino un|como cierro un|como firmo un|como escribo un (correo|email|mail)|necesito decir|quiero decir|tengo que decir|como decir|como le dices|como se le dice|otra forma de decir|otras formas de decir|sinonimo de|ingles britanico|ingles americano|como se dice|como digo|como le digo|como se escribe|como escribo|como se pronuncia|como pronuncio|como se lee|que significa|que quiere decir|significado de|traduce|traduceme|traducir|traduccion|en ingles|in english|how do you say|what does|meaning of|conjuga|conjugacion|pasado de|en pasado|en participio|en gerundio|participio|gerundio|tercera persona|esta bien dicho|es correcto|se dice asi|corrige|corrigeme|diferencia entre|cuando uso|cuando utilizo|cuando se usa|cuando se utiliza|mi frase|mi oracion|esta frase|esta oracion|por que esta mal|por que es incorrecto|por que no es correcto|como se usa|explicame (el|la|los|las) (verbo|tiempo|presente|pasado|futuro|uso)|ejemplos? de)\b/;
  // Una sola palabra ambigua: la decide el motor de Riso (pregunta si es cuenta o vocabulario).
  var AMBIGUA = /^(el |la |mi )?(pago|pagos|precio|precios|factura|cuenta|cancelar|cancelacion|reembolso)$/;   // «membresía» sola es la de la academia

  var ORACION_EN = /(^|\s)(?:(?:i|you|he|she|we|they|it) (?:am|m|are|re|is|s|was|were|do|does|did|dont|doesnt|didnt|can|cant|will|wont|have|has|love|like|want|need)|im|youre|theyre|are you|is (?:he|she|it)|do you|does (?:he|she)|did you|can you)(?=\s|$)/;
  function responder(q) {
    var n = norm(q);
    var rxO = n ? recurso(q, 'visitante') : null; if (rxO && (/\bno se nada\b/.test(n) || !/^(Empieza por la ruta desde cero|Para el (TOEFL|IELTS|TOEIC) )/.test(rxO.texto))) return null;   // hay una página exacta: la da mapa()
    // «hola riso, soy de Colombia y trabajo en un call center...»: nombrar a Riso al saludar no es preguntar por Riso (9 dic 2026).
    var sinVoc = n.replace(/^(?:(?:hola|oye|hey|buenas|buenos dias|buenas tardes|buenas noches)\s+)?riso\b\s*/, '');
    if (sinVoc !== n && sinVoc.split(' ').length >= 4) n = sinVoc;
    if (!n || n.length > 400) return null;
    var meta = /\b(entrevista|entrevistas|viaje|viajar|trabajo|reunion|reuniones)\b/.test(n) && !/(como se dice|como digo|como le digo|traduc|significa|se escribe|pronuncia|necesito decir|quiero decir|tengo que decir|decir que)/.test(n);
    if ((LENGUA.test(n) && !meta) || AMBIGUA.test(n)) return null;
    // Dudas de INGLÉS con palabras inglesas («how much o how many», «effective o efficient», «cuánto cuesta el TOEFL»): no son
    // preguntas de la academia aunque una palabra se parezca a «precio» o «efectivo» (4 dic 2026). Siguen a la capa de inglés.
    var academiaExplicita = /\b(membresia|membresias|academia|suscripcion|inglesconleo|ingles con leo|mi cuenta|mi plan)\b/.test(n)
      // 16 dic 2026: soporte preguntado en inglés («how do I sign up», «how much is the membership», «I forgot my password»)
      || (/\b(membership|subscription|sign up|signup|sign in|log in|login|register|password|refund|unsubscribe)\b/.test(n) && !/\b(como se dice|que significa|traduce|significado|means|mean)\b/.test(n))
      || /^(?:what|which) (?:courses|lessons|classes) (?:do you have|are there|can i take)|^do you have (?:courses|lessons|classes)\b/.test(n);
    if (!academiaExplicita && /\b(how|much|many|which|what|the|does|effective|efficient|some|any|few|little|than)\b/.test(n)) return null;
    // Una ORACIÓN en inglés («i am waiting for you», «i love speaking english») es una duda de inglés, no una pregunta por
    // la academia: antes «waiting» se corregía a una palabra de la lista y llevaba a Lectura (9 dic 2026). Solo sigue a la
    // academia si además nombra algo de ella (practicar, curso, clase, membresía, cuenta, app).
    if (!academiaExplicita && ORACION_EN.test(n) && !/\b(practice|practise|practicar|course|courses|curso|class|lesson|lessons|exercise|exercises|membership|price|account|app|website|site|academy)\b/.test(n)) return null;
    // Inglés para el trabajo de cara al público («frases para cobrar en una caja», «cómo atiendo una devolución en la tienda»):
    // es una duda de inglés aunque hable de cobros o devoluciones; solo es de la academia si habla de SU pago (6 dic 2026).
    var lugarTrabajo = /\b(tienda|tiendas|caja|cajero|cajera|cliente|clientes|restaurante|hotel|mesero|mesera|mostrador|negocio|local)\b/.test(n);
    var pideIngles = /\b(frase|frases|expresiones|vocabulario|dialogo|dialogos)\b/.test(n) || /\b(como atiendo|como atender|atender a|atiendo a|como le digo|que le digo|como digo)\b/.test(n);
    var suPago = /\b(mi|mis|me)\b[^.?!]*\b(pago|pague|cobr|descont|tarjeta|factura|membresia|suscripcion)/.test(n);
    if (!academiaExplicita && !suPago && (pideIngles || (lugarTrabajo && /\b(atiendo|atender|cliente|clientes)\b/.test(n))) && /\b(cobrar|cobro|cobra|cobran|devolucion|devoluciones|reembolso|pagar|pago|precio|precios|cuesta|cambio|factura|recibo)\b/.test(n)) return null;
    if (!academiaExplicita && /\b(toefl|ielts|toeic|cambridge|duolingo)\b/.test(n) && /\b(cuesta|cuestan|costo|costos|precio|precios|vale|valen|sale|cobran)\b/.test(n)) return null;
    // «me cuesta el do y el does», «se me dificulta el pasado»: es una dificultad de inglés, no una pregunta de precios.
    if (/\b(me|se me|nos|le|les|te) (cuesta|cuestan|cueste|costo|costaba|dificulta|dificultan|complica|complican|confunde|confunden)\b/.test(n) && !/\b(membresia|precio|precios|pagar|pago|plan|suscripcion|dolares|pesos|mensual|anual|cuanto)\b/.test(n) && temaDe(q)) return null;
    // «¿qué frases me sirven para contestar el teléfono?»: pide frases en inglés para una situación, no el contacto de la
    // academia (9 dic 2026). Solo cuando no nombra a la academia ni su cuenta.
    if (!academiaExplicita && /\b(frases|expresiones|vocabulario)\b/.test(n) && /\b(para|me sirven|sirven|uso|usar|decir)\b/.test(n) && !/\b(con ustedes|contactar(los|te)?|soporte|leo)\b/.test(n)) return null;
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
    // «¿cómo contesto el teléfono en el trabajo?», «¿cómo pregunto dónde está mi puerta en el aeropuerto?»: piden FRASES de una
    // situación concreta, no información sobre la meta (trabajo/viaje). Que respondan las frases de situación (8 dic 2026).
    if (mejor.nodo === 'goal' && /\b(como (pido|digo|hago|pregunto|saludo|contesto|respondo|atiendo|me despido|reservo|me presento)|que (digo|le digo|contesto|respondo)|(frases|expresiones|palabras) (me sirven|que me sirvan|para|utiles)|para (contestar|atender|responder|saludar))\b/.test(n)) return null;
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
  var PIDE_TRAD = /^(?:(?:oye|hola|riso|disculpa|una pregunta|pregunta)\s+)*(?:(?:como|cmo|komo|cono)\s+(?:se\s+|le\s+|lo\s+|la\s+)?(?:dice|dices|dise|dicen|digo|decir|diria|dirias|diria|escribe|escribo|escribir|pronuncia)|(?:como|cual) es|como seria|como se llama en ingles|traduce|traduceme|traducir|traduccion de|traduccion|how do you say|how to say)\s+(?:la palabra\s+|el verbo\s+)?(.+?)(?:\s+en ingles|\s+in english)?(?:\s+por favor)?$/;
  var SOLA = /^(.+?)\s+(?:en ingles|in english)$/;
  // «ingles de almohada», «en ingles almohada», «palabra en ingles para almohada» (3 dic 2026)
  var PREVIA = /^(?:(?:la\s+)?palabra\s+)?(?:en\s+)?ingles\s+(?:de|para)?\s*(.+)$|^(?:cual es la |la )?palabra en ingles (?:de|para) (.+)$/;
  function traducir(q, dic) {
    dic = dic || root.RISO_DICCIONARIO;
    if (!dic) return null;
    var n = norm(q), vari = /\s+en (?:el )?ingles (britanico|americano|de estados unidos|del reino unido|de inglaterra)$/.exec(n);
    if (vari) n = n.slice(0, vari.index) + ' en ingles';
    var m = PIDE_TRAD.exec(n) || SOLA.exec(n);
    if (!m) { var mp = PREVIA.exec(n); if (mp) m = [n, mp[1] || mp[2]]; }
    if (!m) return null;
    var obj = m[1].replace(/^(el|la|los|las|un|una|unos|unas|mi|mis|al|del|a la|a el)\s+/, '').replace(/\s+en espanol$/, '').trim();
    if (!obj) return null;
    // Hasta 3 palabras con cualquier búsqueda; 4 o 5 solo si la frase está TAL CUAL en el diccionario («no hablo mucho inglés»,
    // «tengo experiencia en ventas»). Sin coincidencia exacta no adivina (7 dic 2026, batería 8 a ciegas).
    var nPal = obj.split(' ').length;
    if (nPal > 5 || (nPal > 3 && !dic.some(function (d) { return d[0] === obj; }))) return null;
    // «¿Cómo se dice dog en español?»: si piden el español, se busca por el inglés (3 dic 2026).
    if (/\bpronunci/.test(n) && (EN_COMUN.test(obj) || buscarIngles(obj, dic))) return null;   // pide cómo SUENA una palabra inglesa
    if (/\ben espanol\b/.test(n)) return buscarIngles(obj, dic);
    var bp = buscarPalabra(obj, dic);
    if (vari) { var exacta = dic.filter(function (d) { return d[0] === obj; })[0]; if (exacta) bp = { texto: '', ej: (exacta[3] || []).slice(0, 1), mas: [], tipo: 'diccionario', palabra: { es: exacta[2], en: String(exacta[1]).split('|')[0], todas: String(exacta[1]).toLowerCase().split('|') } }; }
    if (bp && vari && bp.palabra) {
      var V = ((root.RisoTutor && root.RisoTutor._int && root.RisoTutor._int.VARIEDADES) || []).concat([['store', 'shop', 'tienda']]), en0 = String(bp.palabra.en).toLowerCase(), hv = null;
      var cands = bp.palabra.todas || [en0]; V.some(function (v) { if (cands.indexOf(v[0]) >= 0 || cands.indexOf(v[1]) >= 0) { hv = v; return true; } return false; });
      var otras = (bp.palabra.todas || []).filter(function (x) { return hv ? x !== hv[0] && x !== hv[1] : x !== en0; });
      bp = Object.assign({}, bp, { texto: hv ? '«' + bp.palabra.es + '» en inglés de Estados Unidos es «' + hv[0] + '» y en inglés británico es «' + hv[1] + '».' + (otras.length ? ' Ojo: «' + bp.palabra.es.toLowerCase() + '» también puede ser «' + otras.join('», «') + '» según el país o el contexto.' : '') : '«' + bp.palabra.es + '» se dice «' + en0 + '» tanto en inglés británico como en el de Estados Unidos: es la misma palabra, solo cambia un poco el acento.' });
    }
    return bp;
  }
  function minus(w) { return /^I(?=$|[ '’])/.test(w) || /^[A-Z]{2}|^Wi-Fi|^(Mr|Mrs|Ms)\./.test(w) || /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|English|Spanish|Christmas|New Year)\b/.test(w) || /\b(Christmas|New Year|Spanish|English)\b/.test(w) ? w : w.charAt(0).toLowerCase() + w.slice(1); }
  function buscarIngles(obj, dic) {
    dic = dic || root.RISO_DICCIONARIO; if (!dic) return null;
    for (var i = 0; i < dic.length; i++) {
      var d = dic[i], ens = String(d[1]).split('|');
      if (!ens.some(function (e) { return norm(e) === obj; })) continue;
      return { texto: '«' + ens.filter(function (e) { return norm(e) === obj; })[0] + '» en español es «' + String(d[2]).toLowerCase() + '».', ej: [], mas: [], tipo: 'diccionario', palabra: { es: d[2], en: obj } };
    }
    return null;
  }
  // Palabras del español con dos significados muy distintos (8 dic 2026): Riso avisa en vez de dar solo uno.
  var POLISEMIA = { banco: 'el banco para sentarse es «bench»', papa: 'la papa que se come es «potato» y el Papa, «the Pope»',
    vela: 'la vela de un barco es «sail»', lengua: 'el idioma es «language»', estacion: 'la estación del año es «season»',
    planta: 'el piso de un edificio es «floor»', bolsa: 'la bolsa de valores es «stock market»' };
  // Cómo se dice lo mismo en otros países: «parada de bus» = «parada de autobús», «celular» = «móvil» (3 dic 2026).
  var SINON = [['bus', 'autobus'], ['bus', 'camion'], ['celular', 'movil'], ['carro', 'coche'], ['carro', 'auto'], ['computador', 'computadora'], ['nevera', 'refrigerador'], ['plata', 'dinero'], ['lentes', 'gafas'], ['anteojos', 'gafas']];
  function VARIANTES(obj) { var out = []; SINON.forEach(function (p) { [[p[0], p[1]], [p[1], p[0]]].forEach(function (ab) { var re = new RegExp('(^| )' + ab[0] + '( |$)'); if (re.test(obj)) out.push(obj.replace(re, '$1' + ab[1] + '$2')); }); }); return out; }
  // «Camión» es truck (carga) o bus (pasajeros, como en México). Antes «bus/camion» como sinónimos daban solo «bus».
  var CAMION = { 'camion de carga': 'truck', 'camion de basura': 'garbage truck', 'camion de bomberos': 'fire truck', 'camion de mudanza': 'moving truck', 'camion de pasajeros': 'bus', 'camion urbano': 'bus', 'camion escolar': 'school bus', 'parada de camion': 'bus stop', 'terminal de camiones': 'bus terminal' };
  function camion(obj) {
    var o = String(obj).replace(/^(el|un|los|unos) /, ''), ej = [['The truck is parked outside.', 'El camión está estacionado afuera.']];
    if (/^camion(es)?$/.test(o)) return { texto: '«Camión» en inglés se dice «truck» cuando es de carga. Si hablas del camión de pasajeros (como se le dice en México), es «bus».', ej: ej, mas: [], tipo: 'diccionario', palabra: { es: 'camión', en: 'truck' } };
    if (!Object.prototype.hasOwnProperty.call(CAMION, o)) return null;
    return { texto: '«' + o.replace('camion', 'camión') + '» en inglés se dice «' + CAMION[o] + '».', ej: [], mas: [], tipo: 'diccionario', palabra: { es: o.replace('camion', 'camión'), en: CAMION[o] } };
  }
  function buscarPalabra(obj, dic) {
    dic = dic || root.RISO_DICCIONARIO; if (!dic) return null;
    var c = camion(obj); if (c) return c;
    for (var i = 0; i < dic.length; i++) {
      var d = dic[i]; if (d[0] !== obj && d[0] !== obj.replace(/e?s$/, '') && VARIANTES(obj).indexOf(d[0]) < 0) continue;
      var ens = String(d[1]).split('|').map(minus), ejs = Array.isArray(d[3]) ? d[3] : (d[3] ? [[d[3], d[4] || '']] : []);
      var texto = '«' + d[2] + '» en inglés se dice «' + ens[0] + '»' + (ens[1] ? ' (también «' + ens[1] + '»)' : '') + '.';
      if (POLISEMIA[d[0]]) texto += ' Ojo: en español «' + String(d[2]).toLowerCase() + '» tiene otro significado: ' + POLISEMIA[d[0]] + '. Si buscabas ese, dime la frase completa.';
      return { texto: texto, ej: ejs.slice(0, 1), mas: ejs.slice(1), tipo: 'diccionario', palabra: { es: d[2], en: ens[0] } };
    }
    return buscarParecida(obj, dic);
  }
  // Faltas de ortografía en la palabra (5 dic 2026: «baso», «vazo», «basso», «platto»): se compara por cómo SUENA en español
  // (b/v, s/z/c, h muda, ll/y, letras dobles) y, si no aparece, con una letra de diferencia en palabras largas.
  // Solo si hay UNA palabra posible; si hay dudas, no adivina (null) y Riso sigue con su camino de siempre.
  function suena(w) {
    return String(w).replace(/ch/g, '#').replace(/h/g, '').replace(/#/g, 'ch').replace(/v/g, 'b').replace(/z/g, 's')
      .replace(/c([ei])/g, 's$1').replace(/qu([ei])/g, 'k$1').replace(/c/g, 'k').replace(/ll/g, 'y').replace(/rr/g, 'R').replace(/([a-z])\1+/g, '$1');   // la rr se respeta: pero ≠ perro, caro ≠ carro
  }
  var EN_COMUN = /^(the|they|them|then|than|there|their|this|that|these|those|think|thing|three|through|though|thought|what|when|where|who|why|how|which|with|would|should|could|have|has|you|your|are|was|were|she|he|her|his|our|out|one|two|four|five|six|seven|eight|nine|ten|night|right|light|world|word|work|walk|water|girl|bird|beach|sheet|ship|cheap|chip)$/;
  function buscarParecida(obj, dic) {
    if (!obj || obj.indexOf(' ') >= 0 || obj.length < 3) return null;
    if (EN_COMUN.test(obj)) return null;   // «como se pronuncia the» no es «té» (7 dic 2026)
    var so = suena(obj), cand = [];
    for (var i = 0; i < dic.length; i++) { var w = dic[i][0]; if (w.indexOf(' ') < 0 && suena(w) === so && cand.indexOf(w) < 0) cand.push(w); }
    if (!cand.length && obj.length >= 5) {
      for (var j = 0; j < dic.length; j++) { var w2 = dic[j][0]; if (w2.indexOf(' ') < 0 && w2.length >= 5 && dist(obj, w2, 1) <= 1 && cand.indexOf(w2) < 0) cand.push(w2); }
    }
    if (cand.length !== 1 || cand[0] === obj) return null;
    for (var k = 0; k < dic.length; k++) if (dic[k][0] === cand[0]) {
      var d = dic[k], ens = String(d[1]).split('|').map(minus), ejs = Array.isArray(d[3]) ? d[3] : (d[3] ? [[d[3], d[4] || '']] : []);
      return { texto: 'Entendí «' + String(d[2]).toLowerCase() + '». «' + d[2] + '» en inglés se dice «' + ens[0] + '»' + (ens[1] ? ' (también «' + ens[1] + '»)' : '') + '.', ej: ejs.slice(0, 1), mas: ejs.slice(1), tipo: 'diccionario', palabra: { es: d[2], en: ens[0] }, corregida: obj };
    }
    return null;
  }

  // ---------- 4c. Temas de la academia (temas.js vía conocimiento.js): clase, ficha, curso y práctica concretos ----------
  var VACIAS_T = ' palabra palabras significa significado signifique quiere decir traduce traducir espanol y e o de del la el los las en con vs versus a the to un una para que como cuando uso usar se frases frase preguntas pregunta respuestas sujetos ejercicios verbo verbos tiempo ingles sobre mi me es son elegir bien depende algo cosas ';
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
  // Formas de preguntar por un tema sin nombrarlo (3 dic 2026). Van después del filtro de frases en inglés. [regla, tema, excepción]
  var ALIAS_T2 = [
    [/\b(palabras? (wh|interrogativas?)|preguntas? (con |de )?(palabras? )?wh|wh questions?)\b/, 'question-words'],
    // 16 dic 2026 (curso SHOULD, MUST y HAVE TO): must, mustn't, should, have to van a su tema antes que «don't» a do / does.
    [/\b(mustn t|mustnt|must not|must|should|shouldn t|shouldnt|have to|has to|had to)\b/, 'modales-obligacion', /\b(should have|must have|shouldve|mustve)\b/],
    [/\b(doesnt|doesn t|dont|don t)\b/, 'do-does', /\b(didnt|didn t|have to|has to)\b/],
    [/\b(pregunta|preguntas|preguntar|negar|niego|negativo|negativa|negacion|negaciones)\b.*\b(do|does)\b|\b(do|does)\b.*\b(pregunta|preguntas|preguntar|negar|negativo|negativa|negacion)\b/, 'do-does'],
    [/\b(am|is|are)\b.*\b(am|is|are)\b/, 'to-be-presente', /\b(there|was|were|ing)\b/],
    [/\b(cuando|como) (uso|se usa|pongo|se pone|va|utilizo) (el |la )?(am|is|are)\b/, 'to-be-presente', /\bthere\b/],
    [/\bwas\b.*\bwere\b|\bwere\b.*\bwas\b/, 'was-were', /\b(continuo|progresivo|ing)\b/],
    [/\b(pone|pongo|agrega|agrego|lleva|llevan|va|van|se le pone|se les pone)\b.*\b(la )?(s|es)\b.*\bverbos?\b|\bla (s|es) (de|en|a) (los )?verbos?\b/, 'presente-simple'],
    [/\b(niego|negar|negativo|negativa|negacion|pregunto|preguntar|preguntas?) (en|del|de) (el )?presente\b(?! (continuo|perfecto|progresivo))/, 'presente-simple'],
    [/\bpreposicion(es)?\b/, 'in-on-at', /\b(movimiento|into|from|beside|besides)\b/],
    [/\b(comparo|comparar|comparacion|comparaciones|comparativo|comparativos|superlativo|superlativos)\b/, 'comparativos'],
    [/\bphrasal(es)?\b/, 'phrasal-verbs']
  ];
  // El tema nombrado con una de esas formas claras (para preferir su clase a una coincidencia suelta de palabras).
  function temaAlias(q, K) {
    K = K || root.RISO_CONOCIMIENTO; if (!K || !K.temas) return null;
    var na = corregirTema(norm(q), K);
    if (/\b(esta bien|es correcto|esta correcto|is (this|it) correct|corrige|corrigeme)\b/.test(na)) return null;   // una frase para revisar no es una pregunta por el tema (16 dic 2026)
    for (var i = 0; i < ALIAS_T2.length; i++) if (ALIAS_T2[i][0].test(na) && !(ALIAS_T2[i][2] && ALIAS_T2[i][2].test(na))) { var id = ALIAS_T2[i][1], t = K.temas.filter(function (x) { return x.id === id; })[0]; if (t) return t; }
    return null;
  }
  // Vocabulario de los nombres de los temas: una palabra larga mal escrita se corrige hacia la más parecida (como mucho
  // 1 letra en palabras de 5 a 7 letras y 2 en las de 8 o más). Solo cambia palabras que no existen en ese vocabulario.
  var VOCAB_T = null;
  function vocabTemas(K) {
    if (VOCAB_T && VOCAB_T.K === K) return VOCAB_T;
    var v = {};
    ((K && K.temas) || []).forEach(function (t) { [t.l].concat(t.k || []).forEach(function (f) { norm(String(f).replace(/'/g, '')).split(' ').forEach(function (w) { if (w.length >= 5) v[w] = 1; }); }); });
    'presente perfecto pasado simple continuo futuro condicional condicionales preposiciones comparativos superlativos modales pasiva plural irregulares regulares interrogativa negativa afirmativa'.split(' ').forEach(function (w) { v[w] = 1; });
    VOCAB_T = { K: K, v: v, l: Object.keys(v) };
    return VOCAB_T;
  }
  var NO_CORREGIR = ' cuesta cuestan cuanto cuantos quiero quieres tienes tienen puedo puedes donde cuando porque gracias hola explicame entiendo entender ayuda estas ';
  function corregirTema(na, K) {
    var V = vocabTemas(K);
    return na.split(' ').map(function (w) {
      if (w.length < 5 || V.v[w] || NO_CORREGIR.indexOf(' ' + w + ' ') >= 0) return w;
      var tol = tolerancia(w.length), mejor = null, md = tol + 1;
      for (var i = 0; i < V.l.length; i++) { var d0 = dist(w, V.l[i], tol); if (d0 < md) { md = d0; mejor = V.l[i]; } }
      return mejor && md <= tol ? mejor : w;
    }).join(' ');
  }
  function temaDe(q, K) {
    K = K || root.RISO_CONOCIMIENTO; if (!K || !K.temas) return null;
    var na = corregirTema(norm(q), K);
    q = na;   // las palabras mal escritas («perfeto», «simpel», «trhere») ya van corregidas
    for (var ai = 0; ai < ALIAS_T.length; ai++) if (ALIAS_T[ai][0].test(na)) { var ta = K.temas.filter(function (t) { return t.id === ALIAS_T[ai][1]; })[0]; if (ta) return ta; }
    // Una frase en inglés para corregir («is this correct: she dont...») no es una pregunta por un tema.
    if (/\b(is (this|it) correct|esta bien dicho|es correcto|corrige|corrigeme)\b/.test(na) || (na.match(/\b(i|you|he|she|it|we|they|is|are|was|dont|doesnt|my|the|this)\b/g) || []).length >= 3) return null;
    for (var a2 = 0; a2 < ALIAS_T2.length; a2++) if (ALIAS_T2[a2][0].test(na) && !(ALIAS_T2[a2][2] && ALIAS_T2[a2][2].test(na))) { var tb = K.temas.filter(function (t) { return t.id === ALIAS_T2[a2][1]; })[0]; if (tb) return tb; }
    var ix = indiceTemas(K), qt = tokensTema(q), mejor = null, mejorS = 0;
    // «¿para qué sirve will?», «¿cuándo se pone the?»: la palabra en inglés por la que pregunta lleva a su tema.
    if (/\b(cuando uso|cuando se usa|cuando se pone|como se usa|como uso|para que sirve|para que se usa|explicame|que es|que significa|uso de)\b/.test(na)) {
      var CLAVE_T = { will: 'will-going-to', 'going to': 'will-going-to', can: 'can-cant', could: 'modales-posibilidad', might: 'modales-posibilidad', may: 'modales-posibilidad', must: 'modales-obligacion', should: 'modales-obligacion', the: 'a-an', an: 'a-an', some: 'some-any', any: 'some-any', much: 'much-many', many: 'much-many', since: 'since-for', for: 'since-for', there: 'there-is-are', this: 'this-that', that: 'this-that', these: 'this-that', those: 'this-that', do: 'do-does', does: 'do-does', did: 'pasado-regulares', was: 'was-were', were: 'was-were', wish: 'wish', although: 'conectores-contraste', however: 'conectores-avanzados', than: 'then-vs-than', then: 'then-vs-than', its: 'its-vs-its', your: 'your-vs-youre', too: 'to-too-two', lose: 'lose-vs-loose', say: 'say-vs-tell', tell: 'say-vs-tell', borrow: 'borrow-vs-lend', lend: 'borrow-vs-lend', bring: 'bring-vs-take', good: 'good-vs-well', well: 'good-vs-well', if: 'condicionales', used: 'used-to' };
      // 9 dic 2026: en «qué significa the weather is nice today» se pregunta por una FRASE, no por «the»: la palabra clave
      // solo decide el tema si lo que sigue a la pregunta es corto (una o dos palabras: «para qué sirve will»).
      var trasMarco = na.replace(/^.*?\b(cuando uso|cuando se usa|cuando se pone|como se usa|como uso|para que sirve|para que se usa|explicame|que es|que significa|uso de)\b\s*/, '').replace(/^(lo que significa|lo que es|el|la|los|las|un|una)\s+/, '');
      var pal = trasMarco.split(' ').filter(Boolean).length <= 3 ? (na.match(/\b(going to|[a-z]+)\b/g) || []) : [];
      // «que significa look for / give up / turn on»: la partícula de un phrasal verb no decide el tema (8 dic 2026).
      var PARTIC = /^(for|to|up|on|off|out|in|at|with|about|by|down|over|back|away|into)$/, ESPW = /^(que|significa|es|el|la|los|las|de|del|uso|usa|usar|cuando|como|se|pone|para|sirve|explicame|un|una|y|o|con|en)$/;
      for (var pi = pal.length - 1; pi >= 0; pi--) { if (PARTIC.test(pal[pi]) && pi > 0 && !ESPW.test(pal[pi - 1])) break; var idc = CLAVE_T[pal[pi]]; if (idc) { var tc = K.temas.filter(function (t) { return t.id === idc; })[0]; if (tc) return tc; } }
    }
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
    var rg = root.RISO_REGLAS && root.RISO_REGLAS[t.id];   // regla rápida tomada de los ejercicios de la academia (riso/tutor/reglas.js, 8 dic)
    var regla = rg && rg.length ? 'Regla rápida: ' + rg[0] + ' ' : '';
    return { texto: regla + 'Sobre «' + t.l + '» el Profe Leo ya tiene esto para ti, explicado paso a paso y con ejemplos.' + curso, links: l, tipo: 'tema', tema: t.id };
  }

  // ---------- 4d. Contexto: preguntas de seguimiento («¿y para Android?», «¿y el participio?», «otro ejemplo») ----------
  // ctx (lo guarda la página): { nodo, tema, palabra: {es, en}, verbo, pide }. Devuelve { texto } (pregunta completa) o
  // { accion: 'ejemplo' | 'aclarar' | 'tema' } o null si la pregunta se entiende sola.
  var DISP = { android: 'android', celular: 'android', iphone: 'iphone', ios: 'iphone', ipad: 'iphone', computadora: 'computadora', laptop: 'computadora', windows: 'computadora', mac: 'computadora', pc: 'computadora' };
  function dispositivo(q) { var t = norm(q).split(' '); for (var i = 0; i < t.length; i++) if (DISP[t[i]]) return DISP[t[i]] === 'computadora' ? 'pc' : DISP[t[i]] === 'iphone' ? 'ios' : 'android'; return null; }
  // «¿y en negativo?», «¿y para preguntar?», «¿y en pasado?»: la forma que pide del tema del que se venía hablando.
  function formaPedida(n) {
    var r = n.replace(/^(y|e|pero|entonces|ok y|vale y|bueno y|y si|y si es|y si quiero|y cuando es)\s+/, '');
    if (/\b(negativ[oa]s?|negacion(es)?|negar|niego|con not)\b/.test(r)) return 'negativa';
    if (/\b(pregunta(s|r)?|interrogativ[oa]s?|pregunto)\b/.test(r)) return 'pregunta';
    if (/\b(afirmativ[oa]s?|afirmar)\b/.test(r)) return 'afirmativa';
    if (/^(en |el |y en |para el )?pasado$|\b(en pasado|para el pasado)\b/.test(r)) return 'pasado';
    return null;
  }
  function seguimiento(q, ctx) {
    if (!ctx) return null;
    var n = norm(q), corta = n.split(' ').length <= 7, sigue = /^(y|e|entonces|pero|tambien|ok y|vale y|bueno y)\b/.test(n);
    if (!corta) return null;
    var mcon = /^(?:dame |me das |me puedes dar |puedes darme |quiero |pon(?:me)? |y )?(?:otro|otra|mas|un|una|algun|algunos|unos)? ?(?:ejemplo|ejemplos|frase|frases|oracion|oraciones) (?:con|usando|de) (?:el |la |la palabra |el verbo )?([a-z]+(?: [a-z]+)?)$/.exec(n);   // «dame un ejemplo con on» (8 dic)
    if (mcon) return { accion: 'ejemplo', con: mcon[1] };
    if (/^(dame |me das |me puedes dar |puedes darme |quiero |pon(me)? |y )?(otro|otra|mas|un|una|algun|algunos|unos) (ejemplo|ejemplos|frase|frases|oracion|oraciones)s?\b|^otro$|^otra$|^(mas )?ejemplos?( por favor)?$|^mas ejemplos$|^(dame|quiero) (otro|mas)$/.test(n)) return { accion: 'ejemplo' };
    if (/^(no (le )?entendi|no entiendo|no me quedo claro|no comprendo|explicame (mejor|mas facil|de otra forma)|mas facil|mas simple|como asi)( (nada|bien|eso|esto|lo anterior|la respuesta|tu respuesta|todavia|aun|por favor|muy bien))*$/.test(n)) return { accion: 'aclarar' };
    // «que significa because» → «¿y cómo se usa?»: un ejemplo con esa palabra (9 dic 2026).
    if (ctx.palabra && ctx.palabra.en && /^(y |e |pero |ok |vale )?(como|cuando) (se usa|la uso|lo uso|se utiliza|la utilizo|se emplea)\b/.test(n) && n.split(' ').length <= 6) return { accion: 'ejemplo', con: String(ctx.palabra.en).toLowerCase() };
    if (ctx.nodo === 'app' && dispositivo(n) && (sigue || n.split(' ').length <= 4)) return { texto: 'como instalo la app en ' + dispositivo(n) };
    var resto = n.replace(/\b(y|e|el|la|en|su|sus|de|cual|es|como|seria|entonces|pasado|participio|gerundio|ing|tercera|persona|forma|simple)\b/g, '').trim();
    if (ctx.verbo && /\b(pasado|participio|gerundio|ing|tercera persona)\b/.test(n) && !resto) {
      var pide = (/(pasado|participio|gerundio|tercera persona)/.exec(n) || ['', 'pasado'])[1] || (/\bing\b/.test(n) ? 'gerundio' : 'pasado');
      return { texto: pide + ' de ' + ctx.verbo };
    }
    // «cómo se dice trabajar» → «¿y en pasado?»: la palabra era un verbo en español (-ar/-er/-ir), se pide su forma (8 dic 2026)
    if (!ctx.verbo && ctx.palabra && ctx.palabra.es && ctx.palabra.en && /^[a-z]+$/i.test(ctx.palabra.en) && /(ar|er|ir)$/.test(norm(ctx.palabra.es)) && /\b(pasado|participio|gerundio)\b/.test(n) && !resto) {
      return { texto: (/(participio|gerundio)/.exec(n) || ['', 'pasado'])[1] + ' de ' + ctx.palabra.en.toLowerCase() };
    }
    // «cómo se dice cansado» → «¿y en inglés británico?»
    if (ctx.palabra && ctx.palabra.es && /\b(britanico|americano|reino unido|inglaterra|estados unidos|uk|usa)\b/.test(n)) {
      return { texto: 'como se dice ' + norm(ctx.palabra.es) + ' en ingles ' + (/\b(americano|estados unidos|usa)\b/.test(n) ? 'americano' : 'britanico') };
    }
    var fm = formaPedida(n);
    if (fm && ctx.temaObj && n.split(' ').length <= 7) { var tn = temaDe(q); if (!tn || tn.id === ctx.temaObj.id) return { accion: 'forma', forma: fm }; }
    // después de un verbo («pasado de go»): «¿y en negativo?» -> I didn't go (salvo be y los modales, que no usan do/did)
    if (fm && fm !== 'afirmativa' && fm !== 'pasado' && ctx.verbo && !ctx.temaObj && n.split(' ').length <= 6 && /^[a-z]+$/.test(ctx.verbo) && !/^(be|can|could|must|should|will|would|may|might|shall|ought)$/.test(ctx.verbo)) return { accion: 'forma-verbo', forma: fm, verbo: ctx.verbo, pasado: ctx.pide === 'pasado' };
    if (ctx.palabra && /\b(como se pronuncia|pronunciacion|como suena|como se lee|como lo digo)\b/.test(n) && n.split(' ').length <= 5) return { texto: 'como se pronuncia ' + ctx.palabra.en };
    if ((ctx.tema || ctx.temaObj) && /\b(curso|clase|practicar|practica|ejercicios|leccion|donde lo estudio|donde aprendo|mas sobre eso)\b/.test(n) && /\b(eso|esto|ese tema|del tema|sobre eso|lo|hay|tienen)\b/.test(n) && !temaDe(q)) return { accion: 'tema' };   // «tienen curso de pasado simple» nombra su propio tema: no es un seguimiento
    var mn = /^(?:y|e|y el|y la)\s+(.+)$/.exec(n);
    if (mn && ctx.numero && /^(\$?\d[\d .,]*\s*(mil|millones|millon|k|%|dolares|pesos)?|[a-z ]*(mil|cien|ientos|millon)[a-z ]*)$/.test(mn[1])) return { texto: 'como se dice ' + mn[1] };
    if (/\b(pagar|pago|nada|todo)?\s*(es|sera)?\s*(seguro|confiable)\b/.test(n) && /^(pricing|members|paymentIssue|free)$/.test(ctx.nodo || '')) return { texto: 'es seguro pagar' };
    // «¿y al año?», «¿y el anual?», «¿y en pesos?» después del precio (16 dic 2026): sigue siendo la pregunta del precio
    if (/^(pricing|members|free)$/.test(ctx.nodo || '') && n.split(' ').length <= 6 && /\b(al ano|por ano|anual|el anual|plan anual|mensual|al mes|por mes|un mes|solo un mes|un solo mes|en pesos|en dolares|en mi pais|y el otro)\b/.test(n)) return { texto: 'cuanto cuesta la membresia' };
    // «¿y abuelo?» después de una palabra, «¿y eat?» después de un verbo: misma pregunta con otra palabra
    // «¿y en plural?» después de una palabra (8 dic 2026)
    if (ctx.palabra && ctx.palabra.en && /^(?:y |e )?(?:en |el |su )?plural$/.test(n.replace(/\s*(por favor|porfa)$/, ''))) return { texto: 'plural de ' + String(ctx.palabra.en).toLowerCase() };
    // «¿y tengo mucha sed?», «¿y estoy muy cansado?»: otra frase completa del mismo tipo (8 dic 2026)
    var mt = /^(?:y|e)\s+((?:tengo|tienes|tiene|estoy|soy|necesito|quiero) .+)$/.exec(n);
    if (mt) return { texto: 'como digo que ' + mt[1] };
    var m = /^(?:y que tal|y como se dice|y el de|y la de|y del|y de|e de|y el|y la|y|e)\s+([a-z]+(?: [a-z]+)?)$/.exec(n);
    if (m && ctx.palabra) return { texto: 'como se dice ' + m[1] };
    if (m && ctx.verbo && ctx.pide && !fm && !/^(en|el|la|para|con|si) /.test(m[1])) return { texto: ctx.pide + ' de ' + m[1] };
    return null;
  }

  // ---------- 4e. Formas coloquiales de saludar y agradecer ----------
  var HOLA = /^(ola|holi|holis|holaa*|q onda|que onda|que hubo|quiubo|wena|wenas|buenas|saludos|hey|hi|hello|buen dia|buenos dias|buenas tardes|buenas noches|que tal|como estas|como vas)( riso| amigo| profe)?$/;
  var GRACIAS = /^(gracias|grax|mil gracias|muchas gracias|thanks|thank you|thank u|ty|genial|perfecto|excelente|ok gracias|listo|vale|ok|okey|okay|dale|entendido|super|bien|muy bien|chevere|chido|bacano)( riso| amigo| profe)?$/;
  var ADIOS = /^(adios|adio|chao|chau|bye|bye bye|goodbye|good bye|see you|hasta luego|hasta pronto|hasta manana|nos vemos|me voy|ya me voy|cuidate|bendiciones|feliz dia|buenas noches riso)( riso| amigo| profe)?$/;
  function social(q) { var n = norm(q); if (HOLA.test(n)) return 'saludo'; if (GRACIAS.test(n)) return 'gracias'; if (ADIOS.test(n)) return 'adios'; return null; }

  // ---------- 4e2. Gramática que se calcula (16 dic 2026): a/an por sonido y comparativos/superlativos de cualquier adjetivo ----------
  // Reglas generales, no respuestas sueltas: sirven para palabras que nadie preguntó antes. Excepciones conocidas en listas cortas.
  var H_MUDA = /^(hour|hours|honest|honestly|honor|honour|honorable|heir|herb)$/;
  var U_YU = /^(uni|use|usu|ute|uti|ura|uro|eu|ewe|one|once|ufo|uk\b)/;
  function sonidoVocal(w) { w = String(w).toLowerCase(); if (H_MUDA.test(w)) return true; if (/^(one|once)/.test(w)) return false; if (U_YU.test(w)) return false; return /^[aeiou]/.test(w); }
  // Siglas que se leen letra por letra (16 dic 2026): cuenta el sonido del NOMBRE de la primera letra (an MRI, an FBI, a UFO).
  var SIGLA_LETRAS = /^(fbi|mri|sos|mba|hr|html|url|sms|ufo|usb|atm|mvp|ceo|cia|ngo|nfl|nba|fm|lcd|suv|cv|pdf|dj|tv|iq|it|id|vip|faq|ny|uk|us|usa|eu|un|mp3|dvd|cd|gps|pc|ai)$/;
  var SIGLA_PALABRA = /^(nasa|nato|unicef|unesco|fifa|opec|laser|radar|scuba|pin|sim|gif)$/;
  function siglaDe(q, w) {
    var m = new RegExp('\\b(' + w + ')\\b', 'i').exec(String(q || '')), orig = m ? m[1] : w;
    if (SIGLA_PALABRA.test(w)) return null;
    if ((/^[A-Z0-9]{2,5}$/.test(orig) && !/^(I|A)$/.test(orig)) || SIGLA_LETRAS.test(w)) return w.charAt(0);
    return null;
  }
  function aAn(q) {
    var n = norm(q).replace(/\?/g, ''), m = /\b(?:a|an)\s+([a-z0-9]+)(?:\s+[a-z]+){0,2}\s+(?:o|or|u)\s+(?:a|an)\s+([a-z0-9]+)\b/.exec(n) || /\b(?:a|an)\s+(?:o|or|u)\s+(?:a|an)\s+([a-z]+)\b/.exec(n)
      || /^(?:se dice|es|va|lleva|uso|pongo|como se dice)\s+(?:a|an)\s+([a-z]+)\s*(?:o|or)\s*(?:a|an)?$/.exec(n) || /^(?:lleva|va con|se usa|uso|pongo)\s+(?:a|an)\s+(?:o|u)\s+(?:a|an)\s+(?:con|en|para|antes de)\s+([a-z]+)$/.exec(n);
    if (!m) return null;
    var w = m[1]; if (m[2] && m[2] !== m[1]) return null;
    if (!/^[a-z]{2,}$/.test(w) || /^(a|an|the|o|or)$/.test(w)) return null;
    var sig = siglaDe(q, w);
    if (sig) {
      var anS = /^[aefhilmnorsx]$/.test(sig), W = w.toUpperCase();
      return { texto: 'Se dice «' + (anS ? 'an' : 'a') + ' ' + W + '». ' + W + ' se lee letra por letra y la primera letra, «' + sig.toUpperCase() + '», se pronuncia ' + (anS ? 'con sonido de vocal (' + ({ a: 'ei', e: 'i', f: 'ef', h: 'eich', i: 'ai', l: 'el', m: 'em', n: 'en', o: 'ou', r: 'ar', s: 'es', x: 'ex' }[sig]) + ')' : 'con sonido de consonante' + (sig === 'u' ? ' («yu»)' : '')) + '. La regla: «an» va antes de un SONIDO de vocal y «a» antes de un sonido de consonante; cuenta cómo suena, no cómo se escribe.', tipo: 'a-an', tema: 'a-an' };
    }
    var an = sonidoVocal(w), art = an ? 'an' : 'a', por;
    if (H_MUDA.test(w)) por = 'En «' + w + '» la h no suena: la palabra empieza con sonido de vocal.';
    else if (/^[aeiou]/.test(w) && !an) por = 'Aunque se escribe con vocal, «' + w + '» empieza con sonido de consonante (' + (/^(one|once)/.test(w) ? '«uan»' : '«iu»') + ').';
    else if (an) por = '«' + w + '» empieza con sonido de vocal.';
    else por = '«' + w + '» empieza con sonido de consonante.';
    return { texto: 'Se dice «' + art + ' ' + w + '». ' + por + ' La regla: «an» va antes de un SONIDO de vocal y «a» antes de un sonido de consonante; cuenta cómo suena, no cómo se escribe (an hour, a university).', tipo: 'a-an', tema: 'a-an' };
  }
  var GRADO_IRR = { good: ['better', 'the best'], well: ['better', 'the best'], bad: ['worse', 'the worst'], badly: ['worse', 'the worst'], far: ['farther / further', 'the farthest / the furthest'],
    little: ['less', 'the least'], much: ['more', 'the most'], many: ['more', 'the most'], old: ['older (o elder para familia)', 'the oldest (o the eldest)'] };
  var DOS_ER = /^(quiet|simple|narrow|clever|gentle|shallow|polite|common)$/;   // de dos sílabas que también aceptan -er
  function silabas(w) { var extra = /[^aeiou]le$/.test(w) ? 1 : 0; var x = w.replace(/e$/, '').replace(/[^aeiouy]+/g, ' ').trim(); return (x ? x.split(' ').length : 1) + extra; }
  function gradoAdj(w) {
    w = String(w).toLowerCase();
    if (GRADO_IRR[w]) return { c: GRADO_IRR[w][0], s: GRADO_IRR[w][1], regla: 'Es irregular: no sigue la regla de -er/-est.' };
    var sil = silabas(w);
    if (sil === 1) {
      if (/e$/.test(w)) return { c: w + 'r', s: 'the ' + w + 'st', regla: 'Una sílaba que termina en e: solo se agrega -r y -st.' };
      if (/[^aeiou][aeiou][bdgklmnprt]$/.test(w) && !/[wxy]$/.test(w)) { var d = w + w.slice(-1); return { c: d + 'er', s: 'the ' + d + 'est', regla: 'Una sílaba que termina en consonante + vocal + consonante: se duplica la última letra (' + w + ' → ' + d + 'er).' }; }
      if (/[^aeiou]y$/.test(w)) return { c: w.slice(0, -1) + 'ier', s: 'the ' + w.slice(0, -1) + 'iest', regla: 'Termina en consonante + y: la y cambia a i.' };
      return { c: w + 'er', s: 'the ' + w + 'est', regla: 'Una sílaba: se agrega -er y -est.' };
    }
    if (sil === 2 && /[^aeiou]y$/.test(w)) return { c: w.slice(0, -1) + 'ier', s: 'the ' + w.slice(0, -1) + 'iest', regla: 'Dos sílabas terminadas en -y: la y cambia a i y se agrega -er / -est.' };
    if (sil === 2 && DOS_ER.test(w)) { var b = /e$/.test(w) ? w : w; return { c: b + (/e$/.test(w) ? 'r' : 'er') + ' (o more ' + w + ')', s: 'the ' + b + (/e$/.test(w) ? 'st' : 'est') + ' (o the most ' + w + ')', regla: 'Algunos adjetivos de dos sílabas aceptan las dos formas.' }; }
    return { c: 'more ' + w, s: 'the most ' + w, regla: 'Adjetivo largo (dos sílabas o más): se usa more y the most delante, sin cambiar la palabra.' };
  }
  // Adjetivos graduables: lista de los comunes + terminaciones típicas de adjetivo en palabras largas. Si no es seguro, null.
  var ADJ = ('big small tall short long old young new good bad nice fast slow hot cold warm cool high low rich poor cheap expensive easy hard difficult '
    + 'happy sad angry busy funny pretty ugly beautiful clean dirty strong weak heavy light dark bright smart clever stupid quiet loud noisy safe dangerous '
    + 'early late near far close wide narrow thick thin fat deep shallow full empty dry wet sweet sour bitter fresh simple large tiny huge brave kind polite rude '
    + 'friendly lazy healthy sick crazy lucky busy tidy easy-going interesting boring important famous popular comfortable modern ancient common rare quick slow '
    + 'great fine bad sure true real free wise calm rough smooth soft tough tight loose sharp flat proud fair cute gentle humble noble mean nervous serious useful '
    + 'careful honest intelligent expensive delicious tasty spicy salty fancy cozy lonely ready right wrong little much many well badly').split(' ');
  var ADJ_SET = {}; ADJ.forEach(function (a) { ADJ_SET[a] = 1; });
  function esAdjetivo(w) {
    if (ADJ_SET[w] || GRADO_IRR[w]) return true;
    return w.length >= 7 && /(ful|ous|ive|able|ible|ic|al|less|ish|ent|ant|ary)$/.test(w) && !/(tion|ment|ness|ship|ism)$/.test(w);
  }
  // Comparativos mal formados, para cualquier adjetivo (16 dic 2026): «more taller», «more good», «the most biggest»,
  // «es more easy o easier», «funner». Se calcula con gradoAdj; solo con adjetivos reconocidos.
  var COMP_IRR_INV = { better: 'good', worse: 'bad', best: 'good', worst: 'bad' };
  function baseDeComp(x) {
    if (COMP_IRR_INV[x]) return COMP_IRR_INV[x];
    var cands = [x.replace(/(.)\1(er|est)$/, '$1'), x.replace(/ier$|iest$/, 'y'), x.replace(/r$|st$/, ''), x.replace(/er$|est$/, '')];
    for (var i = 0; i < cands.length; i++) if (cands[i] !== x && esAdjetivo(cands[i])) return cands[i];
    return null;
  }
  function comparativoMal(q) {
    var n = norm(q).replace(/[?"«»]/g, ' ').replace(/\s+/g, ' ').trim(), m, w, g;
    if ((m = /\b(more|most) ([a-z]+(?:er|est)|better|worse|best|worst)\b/.exec(n)) && (w = baseDeComp(m[2]))) {
      g = gradoAdj(w); var sup = m[1] === 'most' || /est$|best|worst/.test(m[2]);
      var bien = sup ? g.s.split(' (')[0] : g.c.split(' (')[0];
      return { texto: 'Casi: no se dice «' + m[0] + '», se dice «' + bien + '». «' + m[2] + '» ya es ' + (sup ? 'superlativo' : 'comparativo') + ', así que no lleva ' + m[1] + ' delante. ' + g.regla, tipo: 'comparativo', tema: 'comparativos', correcta: bien, porque: 'con «' + w + '» el ' + (sup ? 'superlativo' : 'comparativo') + ' es «' + bien + '»: ' + g.regla };
    }
    if ((m = /\b(more|most) (good|bad|well|far)\b/.exec(n))) {
      g = gradoAdj(m[2]); var s2 = m[1] === 'most', b2 = (s2 ? g.s : g.c).split(' (')[0];
      return { texto: 'Casi: «' + m[2] + '» es irregular: se dice «' + b2 + '», no «' + m[0] + '».', tipo: 'comparativo', tema: 'comparativos', correcta: b2, porque: '«' + m[2] + '» tiene comparativo y superlativo propios (' + g.c + ', ' + g.s + ').' };
    }
    if ((m = /\bmore ([a-z]+) (?:o|or) ([a-z]+er)\b/.exec(n)) && esAdjetivo(m[1])) {
      g = gradoAdj(m[1]); var c3 = g.c.split(' (')[0];
      return { texto: 'Se dice «' + c3 + '». ' + g.regla + (c3.indexOf('more ') === 0 ? '' : ' «more ' + m[1] + '» no es la forma normal.'), tipo: 'comparativo', tema: 'comparativos', correcta: c3 };
    }
    if ((m = /\b(funner|funnest)\b/.exec(n))) return { texto: 'Lo estándar es «more fun» y «the most fun»: «fun» funciona como sustantivo y adjetivo, y «funner» se oye solo en lenguaje muy informal.', tipo: 'comparativo', tema: 'comparativos', correcta: 'more fun' };
    return null;
  }
  function comparativos(q) {
    var mal = comparativoMal(q); if (mal) return mal;
    var n = norm(q).replace(/\?/g, '');
    var m = /^(?:cual es |como es |como se hace |dime )?(?:el |la )?(comparativo|superlativo|comparativos|superlativos|comparativo y superlativo|grado comparativo)\s+(?:de|del adjetivo|of)\s+([a-z]+)$/.exec(n);
    if (!m) return null;
    var w = m[2]; if (!/^[a-z]{2,}$/.test(w)) return null;
    if (!esAdjetivo(w)) return null;   // 16 dic: cat, run, table... no tienen comparativo: no se inventa («catter»)
    var g = gradoAdj(w), cual = m[1];
    var txt = /superlativo/.test(cual) && !/compar/.test(cual) ? 'El superlativo de «' + w + '» es «' + g.s + '».'
      : /comparativo y superlativo|comparativos|superlativos/.test(cual) ? '«' + w + '» → comparativo «' + g.c + '», superlativo «' + g.s + '».'
      : 'El comparativo de «' + w + '» es «' + g.c + '» (y el superlativo, «' + g.s + '»).';
    var cBase = g.c.split(' (')[0], sBase = g.s.split(' (')[0];
    return { texto: txt + ' ' + g.regla, ej: [], tipo: 'comparativo', tema: 'comparativos', palabra: w };
  }
  // ---------- 4e3. Cursos de la academia por nombre (16 dic 2026): «¿tienen curso de can?», «quiero aprender el futuro» ----------
  // Se arma desde temas.js/academia (los 18 cursos), con alias de cómo lo pregunta la gente. Devuelve el id de tema con curso.
  var CURSO_ALIAS = [
    ['to-be-presente', /\b(to be|verbo ser|ser o estar|ser y estar|am is are)\b/],
    ['pronombres', /\b(pronombres?( personales)?|i you he she)\b/],
    ['a-an', /\b(articulos?|a y an|a o an|plurales?)\b/],
    ['posesivos', /\b(posesivos?|demostrativos?|this that|these those|my your)\b/],
    ['there-is-are', /\b(there is|there are|decir hay)\b/],
    ['can-cant', /\b(can|cant|can t|puedo y no puedo)\b/],
    ['presente-simple', /\bpresente simple\b/],
    ['do-does', /\b(do y does|do does|do o does|doesnt|dont|negaciones con)\b/],
    ['in-on-at', /\b(in on at|in,? on y at|preposiciones)\b/],
    ['question-words', /\b(wh|what where|preguntas con what|palabras de pregunta|wh questions)\b/],
    ['presente-continuo', /\b(presente continuo|presente progresivo|el ing)\b/],
    ['condicionales', /\b(condicional(es)?|conditionals?|if clauses?|oraciones con if)\b/],   // 21 dic 2026 (curso 19)
    ['used-to', /\b(used to|use to|be used to|get used to|solia|solias|solian)\b/],   // 21 dic 2026 (curso 20)
    ['pasado-continuo', /\b(pasado continuo|pasado progresivo|was doing|were doing|was ing)\b/],
    ['pasado-regulares', /\b(pasado simple|pasado|verbos en pasado|past simple)\b/],
    ['much-many', /\b(much|many|cuanto y cuantos)\b/],
    ['comparativos', /\b(comparativos?|superlativos?|comparar)\b/],
    ['will-going-to', /\b(futuro|will|going to)\b/],
    ['modales-obligacion', /\b(should|must|have to|obligacion|consejos?)\b/],
    ['present-perfect-vs-past', /\b(presente perfecto|present perfect|have been|have done|has been)\b/]
  ];
  var SIN_CURSO = /\b(futuro perfecto|future perfect|pasado perfecto|past perfect|pluscuamperfecto|perfecto continuo|perfecto progresivo|perfect continuous|perfect progressive|voz pasiva|passive|estilo indirecto|reported speech)\b/;   // 21 dic 2026: condicionales y used to ya tienen curso
  function sinCurso(q) { return SIN_CURSO.test(norm(q)); }
  function cursoPedido(q) {
    var n = norm(q).replace(/\?/g, '');
    var pide = /\b(curso|cursos|clase|clases|leccion|lecciones|aprender|aprendo|estudiar|estudio|entender|ensenan|ensenen|tienen algo|hay algo)\b/.test(n);
    if (!pide || n.split(' ').length > 12) return null;
    if (/^(?:\w+ )?(?:donde (?:esta|encuentro)|quiero|busco|dame|llevame a)(?: el| la| los)? (?:articulo|guia)\b/.test(n)) return null;   // pide la guía, no el curso
    if (/\b(despues de|luego de|que sigue|siguiente|termine|ya hice|ya acabe)\b/.test(n)) return null;   // «¿qué curso hago después de TO BE?» no pide TO BE
    // Tiempos y temas SIN curso propio (16 dic 2026): nunca se manda al curso de otro tiempo que comparte una palabra.
    if (/\b(futuro perfecto|future perfect|pasado perfecto|past perfect|pluscuamperfecto|perfecto continuo|perfecto progresivo|perfect continuous|perfect progressive|voz pasiva|passive|estilo indirecto|reported speech|would)\b/.test(n)) return null;
    if (/\b(diferencia|cuando (uso|se usa)|como se (forma|usa|hace)|que es|por que|ejemplo|significa|traduce|como se dice|corrige|esta bien|mean|means|meaning|what does)\b/.test(n)) return null;
    for (var i = 0; i < CURSO_ALIAS.length; i++) if (CURSO_ALIAS[i][1].test(n)) return CURSO_ALIAS[i][0];
    return null;
  }


  // ---------- 4f. Números escritos como los escribe la gente (sin IA) ----------
  // «15 mil», «15mil», «15k», «15 000», «quince mil», «doscientos treinta y cinco», «un millón y medio», «25%», «$20»,
  // «20 dólares», «1/2», «tres cuartos», «primero», «3er», «21st», «el año 1999». Las cifras limpias con punto o coma
  // («15.000», «2,5») las sigue resolviendo el motor de Riso, que ya explica las dos lecturas posibles.
  var NUM_ES = { cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13,
    catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintiuna: 21, veintidos: 22,
    veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50,
    sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300, trescientas: 300,
    cuatrocientos: 400, cuatrocientas: 400, quinientos: 500, quinientas: 500, seiscientos: 600, seiscientas: 600, setecientos: 700, setecientas: 700,
    ochocientos: 800, ochocientas: 800, novecientos: 900, novecientas: 900 };
  var ORD_ES = { primero: 1, primer: 1, primera: 1, segundo: 2, segunda: 2, tercero: 3, tercer: 3, tercera: 3, cuarto: 4, cuarta: 4, quinto: 5, quinta: 5, sexto: 6, sexta: 6,
    septimo: 7, septima: 7, octavo: 8, octava: 8, noveno: 9, novena: 9, decimo: 10, decima: 10, undecimo: 11, duodecimo: 12, vigesimo: 20, trigesimo: 30, centesimo: 100 };
  var FRAC_ES = { medio: 2, media: 2, mitad: 2, tercio: 3, tercios: 3, cuarto: 4, cuartos: 4, quinto: 5, quintos: 5, sexto: 6, sextos: 6, septimo: 7, septimos: 7, octavo: 8, octavos: 8, noveno: 9, novenos: 9, decimo: 10, decimos: 10 };
  function palabrasANumero(t) {
    var w = t.split(' ').filter(function (x) { return x && x !== 'y'; }), res = 0, grupo = 0, cur = 0, alguno = false;
    for (var i = 0; i < w.length; i++) {
      var x = w[i];
      if (NUM_ES.hasOwnProperty(x)) { cur += NUM_ES[x]; alguno = true; }
      else if (x === 'mil') { grupo += (cur || 1) * 1000; cur = 0; alguno = true; }
      else if (x === 'millon' || x === 'millones') { res += (grupo + cur || 1) * 1e6; grupo = 0; cur = 0; alguno = true; }
      else if (/^\d+$/.test(x)) { cur += +x; alguno = true; }
      else return null;
    }
    return alguno ? res + grupo + cur : null;
  }
  var PIDE_NUM = /^(?:(?:oye|hola|riso|una pregunta)\s+)*(?:como se dice|como digo|como se escribe|como escribo|como se lee|como leo|como se pronuncia|como pronuncio|como se dice el numero|traduce|traduceme|cuanto es|como es)?\s*(?:el numero |la cifra |la cantidad |el |la |los |las )?(.+?)(?:\s+en ingles|\s+in english)?$/;
  function numeros(q) {
    var R = root.RisoTutor && root.RisoTutor._int; if (!R) return null;
    var raw = String(q || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!"«»“”]/g, ' ').replace(/\s+/g, ' ').trim()
      .split(' ').map(function (t) { return Object.prototype.hasOwnProperty.call(ABREV, t) && !/^\d/.test(t) ? ABREV[t] : t; }).join(' ');
    // «cómo se dice el año 1999», «1999 el año», «en el año 2010» (8 dic 2026): se lee como año.
    var ya = /\b(?:el |en el |del )?ano (\d{4})\b|\b(\d{4}) (?:el |como )?ano\b/.exec(raw);
    if (ya) { var yv = +(ya[1] || ya[2]); if (yv >= 1000 && yv <= 2099) return { texto: 'El año ' + yv + ' se dice «' + R.anioEn(yv) + '». Los años se leen en dos bloques de dos cifras' + (yv >= 2000 && yv < 2010 ? ', salvo del 2000 al 2009, que se dicen completos.' : '.'), ej: [['I was born in ' + yv + '.', 'Nací en ' + yv + '.']], ref: ref, tipo: 'numero' }; }
    var m = PIDE_NUM.exec(raw); if (!m) return null;
    var o = m[1].trim(), en = R.numeroEn, fmt = function (n) { return n.toLocaleString('en-US'); }, ref = 'articulo-numeros-en-ingles.html';
    var mm;
    // porcentaje
    if ((mm = /^(\d+(?:[.,]\d+)?)\s*(?:%|por ciento|porciento)$/.exec(o))) {
      var pv = mm[1].replace(',', '.'), pw = /\./.test(pv) ? en(+pv.split('.')[0]) + ' point ' + pv.split('.')[1].split('').map(function (d) { return en(+d); }).join(' ') : en(+pv);
      return { texto: pv + '% se dice «' + pw + ' percent». En inglés «percent» va siempre en singular y sin artículo: «' + pw + ' percent of the students».', ej: [['Prices went up ' + pw + ' percent.', 'Los precios subieron un ' + pv + ' %.']], ref: ref, tipo: 'numero' };
    }
    // dinero
    if ((mm = /^(?:\$|us\$|usd\s*)\s*(\d[\d.,]*)$/.exec(o)) || (mm = /^(\d[\d.,]*(?: (?:mil|millones|millon))?|[a-z0-9 ]+?)\s+(dolares|dolar|pesos|peso|euros|euro|soles|sol|libras|libra)$/.exec(o))) {
      var cant = /^\d[\d.,]*$/.test(mm[1]) ? +mm[1].replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.') : palabrasANumero(mm[1]);
      if (cant == null || isNaN(cant) || cant > 1e12) return null;
      var mon = mm[2] ? mm[2] : 'dolares', mEn = { dolares: 'dollars', dolar: 'dollar', pesos: 'pesos', peso: 'peso', euros: 'euros', euro: 'euro', soles: 'soles', sol: 'sol', libras: 'pounds', libra: 'pound' }[mon];
      if (cant === 1) mEn = mEn.replace(/s$/, '');
      var entero = Math.floor(cant), cents = Math.round((cant - entero) * 100);
      var dicho = en(entero) + ' ' + mEn + (cents ? ' and ' + en(cents) + ' cents' : '');
      return { texto: (mon.indexOf('dolar') === 0 ? '$' + fmt(cant) : fmt(cant) + ' ' + mon) + ' se dice «' + dicho + '».' + (mon.indexOf('dolar') === 0 ? ' Ojo: el símbolo $ se escribe antes del número, pero «dollars» se dice después.' : ''), ej: [['It costs ' + dicho + '.', 'Cuesta ' + fmt(cant) + ' ' + (mon.indexOf('dolar') === 0 ? 'dólares' : mon) + '.']], ref: ref, tipo: 'numero' };
    }
    // fracción
    if ((mm = /^(\d+)\s*\/\s*(\d+)$/.exec(o)) || (mm = /^(un|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)\s+(medio|media|tercio|tercios|cuarto|cuartos|quinto|quintos|sexto|sextos|septimo|septimos|octavo|octavos|noveno|novenos|decimo|decimos)$/.exec(o))) {
      var nu = /^\d/.test(mm[1]) ? +mm[1] : NUM_ES[mm[1]], de = /^\d/.test(mm[2]) ? +mm[2] : FRAC_ES[mm[2]];
      if (!nu || !de || de > 100) return null;
      var fw = de === 2 ? (nu === 1 ? 'one half' : en(nu) + ' halves') : de === 4 ? (nu === 1 ? 'one quarter' : en(nu) + ' quarters') : en(nu) + ' ' + R.ordinalEn(de) + (nu > 1 ? 's' : '');
      return { texto: nu + '/' + de + ' se dice «' + fw + '».' + (de === 4 ? ' También se oye «' + (nu === 1 ? 'one fourth' : en(nu) + ' fourths') + '», sobre todo en Estados Unidos.' : '') + (de === 2 && nu === 1 ? ' En la vida diaria se dice simplemente «half»: half an hour (media hora).' : ''), ref: ref, tipo: 'numero' };
    }
    // ordinal
    if ((mm = /^(\d+)\s*(?:o|º|°|er|ero|era|ra|ro|do|da|to|ta|vo|va|no|na|st|nd|rd|th)$/.exec(o)) || ORD_ES.hasOwnProperty(o)) {
      var ov = mm ? +mm[1] : ORD_ES[o]; if (!ov || ov > 10000) return null;
      var suf = (ov % 100 >= 11 && ov % 100 <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[ov % 10] || 'th';
      return { texto: 'El ordinal ' + ov + 'º se dice «' + R.ordinalEn(ov) + '» y se abrevia ' + ov + suf + '. Los ordinales se usan para fechas y posiciones: «the ' + R.ordinalEn(ov) + ' floor», «May ' + ov + suf + '».', ref: ref, tipo: 'numero' };
    }
    // «15 mil», «15mil», «15k», «15 000», «1.5 millones», palabras
    var v = null, oc = o.replace(/^(numero|cifra)\s+/, '');
    if ((mm = /^(\d+(?:[.,]\d+)?)\s*(mil millones|millones|millon|mil|k|m)$/.exec(oc))) {
      var base = +mm[1].replace(',', '.'), mult = { 'mil millones': 1e9, millones: 1e6, millon: 1e6, mil: 1e3, k: 1e3, m: 1e6 }[mm[2]];
      v = Math.round(base * mult);
    } else if (/^\d{1,3}(?: \d{3})+$/.test(oc)) v = +oc.replace(/ /g, '');
    else if (/^\d{1,12}$/.test(oc)) v = +oc;
    else if (/^[a-z0-9 ]+$/.test(oc) && (!/\d/.test(oc) || /\b(mil|millon|millones)\b/.test(oc)) && /(cero|un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieci|veint|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa|cien|ientos|ientas|quinient|mil|millon)/.test(oc)) {
      var mediom = /^(.+?) y medio$/.exec(oc);
      if (mediom && /(millon|millones|mil)$/.test(mediom[1])) { var b0 = palabrasANumero(mediom[1]); v = b0 == null ? null : b0 + (/mil$/.test(mediom[1]) ? 500 : 500000); }
      else v = palabrasANumero(oc);
    }
    if (v == null || isNaN(v) || v > 999999999999) return null;
    var w = en(v), notas = [], uk = w.replace(/hundred (?!thousand|million|billion)(?=[a-z])/g, 'hundred and ');
    if (v >= 1100 && v <= 2099 && v % 1000 !== 0) notas.push('Si es un año, se lee en dos bloques: «' + R.anioEn(v) + '».');
    if (v % 1e6 === 500000 && v < 1e10) notas.push('También se dice «' + en(Math.floor(v / 1e6)) + ' point five million» o «' + en(Math.floor(v / 1e6)) + ' and a half million».');
    if (v >= 2000 && /thousand|million/.test(w)) notas.push('Ojo: «thousand» y «million» no llevan -s después de un número.');
    if (uk !== w) notas.push('En inglés británico se agrega «and»: «' + uk + '».');
    if (v >= 1000 && !(v <= 2099 && !/[.,]/.test(o))) notas.push('Los miles se separan con coma: ' + fmt(v) + '.');
    var extra = notas.length ? ' ' + notas.slice(0, 2).join(' ') : '';
    var anioSinComa = v >= 1000 && v <= 2099 && !/[.,]/.test(o);   // «2008» casi siempre es un año: no se muestra «2,008» (8 dic)
    return { texto: (anioSinComa ? String(v) : fmt(v)) + ' se dice «' + w + '».' + extra, ref: ref, tipo: 'numero' };
  }


  // ---------- 4g. Verbos en español («pasado de comer», «conjuga dormir») y significado de palabras en inglés ----------
  var PIDE_VERBO = /^(?:(?:oye|hola|riso)\s+)*(?:(?:cual es |como es |dime )?(?:el )?(pasado|participio|gerundio|presente|tercera persona)(?: simple| perfecto| pasado)? (?:de|del verbo) |(?:conjuga(?:me)?|conjugacion de|como se conjuga|como conjugo|formas de) (?:el verbo )?)([a-z]+(?: [a-z]+)?)(?: en (pasado|participio|gerundio|presente))?(?: en ingles)?$|^([a-z]+(?: [a-z]+)?) en (pasado|participio|gerundio)(?: en ingles)?$/;   // «conjuga ir en pasado» (15 dic 2026)
  function verboEspanol(q, dic) {
    dic = dic || root.RISO_DICCIONARIO; if (!dic) return null;
    var n = norm(q), m = PIDE_VERBO.exec(n); if (!m) return null;
    var pide = m[1] || m[3] || m[5] || 'todo', es = (m[2] || m[4] || '').trim();
    if (!/(ar|er|ir|arse|erse|irse)$/.test(es.split(' ')[0])) return null;   // solo infinitivos en español
    for (var i = 0; i < dic.length; i++) {
      var d = dic[i]; if (d[0] !== es || !d[4]) continue;
      var en = String(d[1]).split('|')[0].toLowerCase();
      return { es: d[2], en: en, pide: pide, pregunta: (pide === 'todo' ? 'conjuga ' : (pide === 'tercera persona' ? 'tercera persona de ' : pide + ' de ')) + en.split(' ')[0] };
    }
    return null;
  }
  var REV = null;
  function inverso(dic) {
    if (REV && REV.d === dic) return REV.m;
    var m = {};
    (dic || []).forEach(function (d) { String(d[1]).split('|').forEach(function (en) { var k = norm(en.replace(/^to /, '')); if (!k) return; (m[k] = m[k] || []); if (m[k].length < 3 && m[k].indexOf(d[2]) < 0) m[k].push(d[2]); }); });
    REV = { d: dic, m: m }; return m;
  }
  var PIDE_SIGNIF = /^(?:(?:oye|hola|riso)\s+)*(?:que significa|que quiere decir|significado de|que es|what does|what is|como se dice|como se traduce|traduce|traduceme)\s+(?:la palabra\s+)?['"]?([a-z' -]{1,40}?)['"]?(?:\s+mean)?(?:\s+en espanol|\s+in spanish|\s+al espanol)?$|^(?:(?:oye|y|hola|riso)\s+)*(?:eso de\s+|la palabra\s+|la frase\s+)?['"]?([a-z' -]{1,40}?)['"]?\s+(?:que significa|que quiere decir|en espanol|significado|que es(?: en espanol)?)$/;
  // «¿qué significa I am tired?»: sujeto + be + adjetivo de ESTADO (se traduce con estar). Solo adjetivos que en español van
  // con estar; los que van con tener (hungry, afraid) o ser no entran: mejor un «no sé» honesto que una traducción mala (8 dic).
  var ESTADO_EN = /^(tired|sick|ill|busy|ready|sad|angry|bored|worried|nervous|happy|sleepy|lost|scared|excited|confused|upset|stressed|surprised|married|alone|sure)$/;
  var ESTAR = { i: ['Estoy', 0], you: ['Estás', 0], he: ['Está', 0], she: ['Está', 0], we: ['Estamos', 1], they: ['Están', 1] };
  function estadoEn(w, dic) {
    var m = /^(i|you|he|she|we|they) (?:am|m|are|re|is|s) (very |so |really )?([a-z]+)$/.exec(String(w).replace(/^im /, 'i m '));
    if (!m || !ESTADO_EN.test(m[3])) return null;
    var es = inverso(dic)[m[3]]; if (!es || !es.length) return null;
    var cand = es.map(function (x) { return String(x).toLowerCase().split(/[\/,(]/)[0].trim(); }); var aj = cand.filter(function (x) { return /o$/.test(x); })[0] || cand[0]; if (!/^[a-záéíóúñ]+$/.test(aj)) return null;
    var e = ESTAR[m[1]], pl = e[1], muy = m[2] ? 'muy ' : '';
    var ajf = aj.replace(/o$/, 'a');
    var esp = e[0] + ' ' + muy + (pl ? aj + (/[aeiou]$/.test(aj) ? 's' : 'es') : (m[1] === 'she' ? ajf : aj)) + (!pl && /o$/.test(aj) && (m[1] === 'i' || m[1] === 'you') ? ' (o ' + ajf + ')' : '');
    var en = { i: 'I am', you: 'You are', he: 'He is', she: 'She is', we: 'We are', they: 'They are' }[m[1]] + ' ' + (m[2] || '') + m[3];
    return { texto: '«' + en + '» significa «' + esp + '». «' + m[3].charAt(0).toUpperCase() + m[3].slice(1) + '» = ' + aj + '; con be + este adjetivo se traduce con «estar».', tipo: 'significado', palabra: { en: m[3] } };
  }
  // ---------- «she is my sister», «we are hungry», «he is a teacher» (13 dic 2026) ----------
  // Tablas REVISADAS a mano (no el diccionario general): solo se traduce lo seguro; si falta algo, se devuelve null.
  var SER_C = { i: 'soy', you: 'eres', he: 'él es', she: 'ella es', we: 'somos', they: 'son' };
  var TENER_C = { i: 'tengo', you: 'tienes', he: 'él tiene', she: 'ella tiene', we: 'tenemos', they: 'tienen' };
  var TENER_EN = { hungry: 'hambre', thirsty: 'sed', cold: 'frío', hot: 'calor', sleepy: 'sueño', scared: 'miedo', afraid: 'miedo' };
  var EN_PERS = { i: 'I am', you: 'You are', he: 'He is', she: 'She is', we: 'We are', they: 'They are' };
  // sustantivo -> [masculino, femenino]; [x] = invariable
  var PERSONA_N = { sister: ['hermana', 'hermana'], brother: ['hermano', 'hermano'], mother: ['mamá', 'mamá'], mom: ['mamá', 'mamá'], father: ['papá', 'papá'], dad: ['papá', 'papá'],
    son: ['hijo', 'hijo'], daughter: ['hija', 'hija'], wife: ['esposa', 'esposa'], husband: ['esposo', 'esposo'], boyfriend: ['novio', 'novio'], girlfriend: ['novia', 'novia'],
    uncle: ['tío', 'tío'], aunt: ['tía', 'tía'], grandmother: ['abuela', 'abuela'], grandfather: ['abuelo', 'abuelo'], grandma: ['abuela', 'abuela'], grandpa: ['abuelo', 'abuelo'],
    friend: ['amigo', 'amiga'], 'best friend': ['mejor amigo', 'mejor amiga'], cousin: ['primo', 'prima'], neighbor: ['vecino', 'vecina'], neighbour: ['vecino', 'vecina'],
    teacher: ['profesor', 'profesora'], boss: ['jefe', 'jefa'], classmate: ['compañero de clase', 'compañera de clase'], coworker: ['compañero de trabajo', 'compañera de trabajo'] };
  var FEM_N = /^(sister|mother|mom|daughter|wife|girlfriend|aunt|grandmother|grandma)$/, MASC_N = /^(brother|father|dad|son|husband|boyfriend|uncle|grandfather|grandpa)$/;
  var OFICIO_N = { teacher: ['profesor', 'profesora'], doctor: ['médico', 'médica'], nurse: ['enfermero', 'enfermera'], student: ['estudiante', 'estudiante'], engineer: ['ingeniero', 'ingeniera'],
    lawyer: ['abogado', 'abogada'], waiter: ['mesero', 'mesero'], waitress: ['mesera', 'mesera'], cook: ['cocinero', 'cocinera'], chef: ['chef', 'chef'], driver: ['conductor', 'conductora'],
    dentist: ['dentista', 'dentista'], singer: ['cantante', 'cantante'], writer: ['escritor', 'escritora'], farmer: ['agricultor', 'agricultora'], accountant: ['contador', 'contadora'], programmer: ['programador', 'programadora'], secretary: ['secretario', 'secretaria'] };
  var POSES_C = { my: 'mi', your: 'tu', his: 'su', her: 'su', their: 'su', our: 'nuestr' };
  function generoSuj(suj, par) {   // [masc, fem] según quién habla
    if (par[0] === par[1]) return par[0];
    if (suj === 'she') return par[1]; if (suj === 'he') return par[0];
    return par[0] + ' (o ' + par[1] + ')';
  }
  function serEn(w) {
    var t = String(w).replace(/^(i|you|we|they)(m|re) /, '$1 $2 ').replace(/^(he|she)s /, '$1 s ').replace(/^im /, 'i m ');
    var m = /^(i|you|he|she|we|they) (am|m|are|re|is|s) (?:(very|so|really) )?(.+)$/.exec(t);
    if (!m || BE_OK[m[1]].indexOf(m[2]) < 0) return null;
    var suj = m[1], resto = m[4].trim(), en = EN_PERS[suj] + ' ' + (m[3] ? m[3] + ' ' : '') + resto;
    // tener + sustantivo: «we are hungry» = «tenemos hambre»
    if (TENER_EN[resto]) {
      var nom = TENER_EN[resto], muy = m[3] ? (/^(hambre|sed)$/.test(nom) ? 'mucha ' : 'mucho ') : '';
      return { texto: '«' + en + '» significa «' + cap(TENER_C[suj] + ' ' + muy + nom) + '». En español se dice con «tener», en inglés con «be»: ' + EN_PERS[suj].toLowerCase().replace(/^i /, 'I ') + ' ' + resto + '.', tipo: 'significado', palabra: { en: resto } };
    }
    if (m[3]) return null;
    // posesivo + persona: «she is my sister»
    var mp = /^(my|your|his|her|our|their) ([a-z]+(?: friend)?)$/.exec(resto);
    if (mp && PERSONA_N[mp[2]] && !/^(we|they)$/.test(suj)) {
      if ((suj === 'he' && FEM_N.test(mp[2])) || (suj === 'she' && MASC_N.test(mp[2]))) {   // «he is my sister»: no cuadra, se explica
        var PAR_G = { sister: 'brother', mother: 'father', mom: 'dad', daughter: 'son', wife: 'husband', girlfriend: 'boyfriend', aunt: 'uncle', grandmother: 'grandfather', grandma: 'grandpa' };
        var otro = PAR_G[mp[2]] || Object.keys(PAR_G).filter(function (k) { return PAR_G[k] === mp[2]; })[0];
        var bien1 = (suj === 'he' ? 'She is ' : 'He is ') + mp[1] + ' ' + mp[2], bien2 = (suj === 'he' ? 'He is ' : 'She is ') + mp[1] + ' ' + otro;
        return { texto: '«' + cap(en) + '» está bien armada, pero suena raro: «' + mp[2] + '» es ' + PERSONA_N[mp[2]][0] + ' y «' + suj + '» normalmente se usa para ' + (suj === 'he' ? 'un hombre' : 'una mujer') + '. Lo más común es «' + bien1 + '» (' + (suj === 'he' ? 'ella' : 'él') + ' es mi ' + PERSONA_N[mp[2]][0] + ') o «' + bien2 + '».', tipo: 'significado', palabra: { en: mp[2] }, correcta: bien1 + '.' };
      }
      var par = PERSONA_N[mp[2]], fem = FEM_N.test(mp[2]) || suj === 'she';
      var pos = POSES_C[mp[1]] === 'nuestr' ? (fem ? 'nuestra' : 'nuestro') : POSES_C[mp[1]];
      var nombre = generoSuj(suj, par);
      var es = SER_C[suj] + ' ' + pos + ' ' + nombre;
      var nota = mp[1] === 'his' || mp[1] === 'her' ? ' Ojo: «his» es de él y «her» es de ella; en español los dos son «su».' : '';
      return { texto: '«' + cap(en) + '» significa «' + cap(es) + '».' + nota, tipo: 'significado', palabra: { en: mp[2] } };
    }
    // oficio: «he is a teacher» = «él es profesor» (en español sin «un»)
    var mo = /^(a|an) ([a-z]+)$/.exec(resto);
    if (mo && OFICIO_N[mo[2]] && !/^(we|they)$/.test(suj)) {
      if ((mo[1] === 'an') !== /^[aeiou]/.test(mo[2])) return null;
      return { texto: '«' + cap(en) + '» significa «' + cap(SER_C[suj] + ' ' + generoSuj(suj, OFICIO_N[mo[2]])) + '». Ojo: en inglés la profesión lleva «' + mo[1] + '»; en español no se dice «un».', tipo: 'significado', palabra: { en: mo[2] } };
    }
    return null;
  }
  var ESTADOS_I = { hungry: ['Tengo {m}hambre', 'tener'], thirsty: ['Tengo {m}sed', 'tener'], cold: ['Tengo {m}frío', 'tener', 'o'], hot: ['Tengo {m}calor', 'tener', 'o'], sleepy: ['Tengo {m}sueño', 'tener', 'o'], scared: ['Tengo {m}miedo', 'tener', 'o'], afraid: ['Tengo {m}miedo', 'tener', 'o'],
    fine: ['Estoy bien', 'estar'], ok: ['Estoy bien', 'estar'], okay: ['Estoy bien', 'estar'], tired: ['Estoy {m}cansado o cansada', 'estar'], sick: ['Estoy {m}enfermo o enferma', 'estar'], sad: ['Estoy {m}triste', 'estar'], bored: ['Estoy {m}aburrido o aburrida', 'estar'],
    busy: ['Estoy {m}ocupado u ocupada', 'estar'], ready: ['Estoy listo o lista', 'estar'], lost: ['Estoy perdido o perdida', 'estar'], happy: ['Estoy {m}feliz', 'estar'], sorry: ['Lo siento', 'otro'], late: ['Llego tarde (o voy tarde)', 'otro'], excited: ['Estoy {m}emocionado o emocionada', 'estar'], nervous: ['Estoy {m}nervioso o nerviosa', 'estar'], worried: ['Estoy {m}preocupado o preocupada', 'estar'] };
  // ---------- Presente continuo («I am waiting for you», «she is reading a book») (9 dic 2026) ----------
  // Tabla REVISADA a mano: verbo en -ing -> gerundio en español. No se usa el diccionario general porque allí «watch» es
  // «reloj» y «wait» no está: así nació «I live in doctor». Si un verbo o un complemento no está en estas tablas, Riso
  // traduce solo lo seguro y lo dice, en lugar de inventar.
  var ING_ES = { waiting: 'esperando', reading: 'leyendo', writing: 'escribiendo', working: 'trabajando', studying: 'estudiando', eating: 'comiendo',
    drinking: 'tomando', sleeping: 'durmiendo', cooking: 'cocinando', watching: 'viendo', listening: 'escuchando', playing: 'jugando', running: 'corriendo',
    walking: 'caminando', talking: 'hablando', speaking: 'hablando', learning: 'aprendiendo', driving: 'manejando', swimming: 'nadando', dancing: 'bailando',
    singing: 'cantando', doing: 'haciendo', making: 'haciendo', cleaning: 'limpiando', washing: 'lavando', thinking: 'pensando', trying: 'intentando',
    living: 'viviendo', traveling: 'viajando', travelling: 'viajando', calling: 'llamando', helping: 'ayudando', teaching: 'enseñando', using: 'usando',
    buying: 'comprando', selling: 'vendiendo', opening: 'abriendo', closing: 'cerrando', laughing: 'riendo', crying: 'llorando', smiling: 'sonriendo',
    resting: 'descansando', paying: 'pagando', practicing: 'practicando', practising: 'practicando', sending: 'enviando', painting: 'pintando',
    drawing: 'dibujando', fixing: 'arreglando', building: 'construyendo', planning: 'planeando', preparing: 'preparando', checking: 'revisando',
    asking: 'preguntando', answering: 'respondiendo', explaining: 'explicando', visiting: 'visitando', looking: 'mirando' };
  var BE_OK = { i: ['am', 'm'], you: ['are', 're'], we: ['are', 're'], they: ['are', 're'], he: ['is', 's'], she: ['is', 's'], it: ['is', 's'] };
  var ESTAR_C = { i: 'estoy', you: 'estás', he: 'él está', she: 'ella está', it: 'está', we: 'estamos', they: 'están' };
  var CLITICO = { you: 'te', me: 'me', him: 'lo', her: 'la', us: 'nos', them: 'los', it: 'lo' };
  var COMPL_C = { 'a book': 'un libro', 'a letter': 'una carta', 'an email': 'un correo', 'an e mail': 'un correo', english: 'inglés', spanish: 'español', music: 'música',
    tv: 'la tele', 'a movie': 'una película', 'the news': 'las noticias', soccer: 'fútbol', basketball: 'básquetbol', 'video games': 'videojuegos',
    dinner: 'la cena', lunch: 'la comida', breakfast: 'el desayuno', 'the house': 'la casa', 'the dishes': 'los platos', 'my homework': 'mi tarea',
    'the car': 'el carro', coffee: 'café', water: 'agua', 'the guitar': 'la guitarra', 'the piano': 'el piano', 'a song': 'una canción', 'the radio': 'la radio' };
  var TIEMPO_C = { now: 'ahora', 'right now': 'ahora mismo', today: 'hoy', 'at the moment': 'en este momento', tonight: 'esta noche' };
  function continuoEn(w) {
    var m = /^(i|you|he|she|it|we|they) (am|m|are|re|is|s) ([a-z]+ing)(?: (.+))?$/.exec(String(w).replace(/^(i|you|we|they)(m|re) /, '$1 $2 ').replace(/^im /, 'i m '));
    if (!m || m[1] === 'it' || BE_OK[m[1]].indexOf(m[2]) < 0) return null;   // «it is working» = «está funcionando»: no se adivina
    var ger = ING_ES[m[3]]; if (!ger) return null;
    var resto = (m[4] || '').trim(), tiempo = '';
    var mt = /^(.*?)\s*\b(right now|now|today|at the moment|tonight)$/.exec(resto); if (mt) { tiempo = TIEMPO_C[mt[2]]; resto = mt[1].trim(); }
    if (m[3] === 'looking' && resto) return null;             // «looking for» = buscando, «looking at» = mirando: mejor no adivinar
    if (m[3] === 'listening') resto = resto.replace(/^to\s+/, '');
    var estar = ESTAR_C[m[1]], es = null, clit = null;
    var mf = /^for (you|me|him|her|us|them)$/.exec(resto);
    if (m[3] === 'waiting' && /^(you|me|him|her|us|them)$/.test(resto)) return { texto: 'Ojo: falta «for». Se dice «' + { i: 'I am', you: 'You are', he: 'He is', she: 'She is', it: 'It is', we: 'We are', they: 'They are' }[m[1]] + ' waiting for ' + resto + '» y significa «' + cap((/^(él|ella) /.test(estar) ? estar.split(' ')[0] + ' ' + CLITICO[resto] + ' ' + estar.split(' ')[1] : CLITICO[resto] + ' ' + estar) + ' ' + ger) + '». «Wait» necesita «for» antes de la persona.', tipo: 'continuo', palabra: { en: 'wait for' } };
    if (m[3] === 'waiting' && mf) clit = CLITICO[mf[1]];
    if (clit) es = (/^(él|ella) /.test(estar) ? estar.split(' ')[0] + ' ' + clit + ' ' + estar.split(' ')[1] : clit + ' ' + estar) + ' ' + ger;
    else if (!resto) es = estar + ' ' + ger;
    else if (/^(eating|having)$/.test(m[3]) && /^(breakfast|lunch|dinner)$/.test(resto)) es = estar + ' ' + { breakfast: 'desayunando', lunch: 'comiendo (almorzando)', dinner: 'cenando' }[resto];
    else if (COMPL_C[resto]) es = estar + ' ' + (m[3] === 'playing' && /^the (guitar|piano)$/.test(resto) ? 'tocando' : ger) + ' ' + COMPL_C[resto];
    var sujEn = { i: 'I am', you: 'You are', he: 'He is', she: 'She is', it: 'It is', we: 'We are', they: 'They are' }[m[1]];
    var en = sujEn + ' ' + m[3] + (m[4] ? ' ' + m[4].trim().replace(/\btv\b/, 'TV') : '');
    var nota = ' Es presente continuo: «' + sujEn.split(' ')[1] + ' + verbo con -ing» es como «estar + -ando / -iendo» en español: algo que pasa ahora.';
    if (!es) return { texto: '«' + sujEn + ' ' + m[3] + '» significa «' + cap(estar + ' ' + ger) + '». El resto («' + resto + '») no lo traduzco aquí para no darte algo incorrecto: pregúntame «qué significa ' + resto + '».' + nota, tipo: 'continuo', palabra: { en: m[3] } };
    if (tiempo) es += ' ' + tiempo;
    return { texto: '«' + en + '» significa «' + cap(es) + '».' + (clit ? ' Ojo: «wait for» = «esperar a»; en español, «' + clit + '» va antes del verbo.' : '') + nota, tipo: 'continuo', palabra: { en: m[3] } };
  }
  function cap(x) { return x.charAt(0).toUpperCase() + x.slice(1); }
  function significado(q, dic) {
    dic = dic || root.RISO_DICCIONARIO; if (!dic) return null;
    var n = norm(q), m = PIDE_SIGNIF.exec(n); if (!m) return null;
    var w = (m[1] || m[2] || '').replace(/^(the|a|an|to)\s+/, '').trim(); if (!w) return null;
    // «¿qué significa I am hungry / I'm fine / I am tired?» (9 dic 2026): estados de todos los días. Muchos en español
    // se dicen con «tener» (hambre, frío, miedo) o con «estar»; por eso se responde con una tabla revisada, no palabra por palabra.
    // «it is raining», «it's cold», «it's sunny»: el clima en español va con «hace», «está» o «hay» (9 dic 2026).
    var mc = /^it(?: is|'?s| s)(?: (very|so|really))? ([a-z]+)(?: today| now| outside)?$/.exec(w);
    var CLIMA = { raining: 'Está lloviendo', snowing: 'Está nevando', cold: 'Hace {m}frío', hot: 'Hace {m}calor', sunny: 'Hace sol', windy: 'Hace {m}viento', cloudy: 'Está nublado', warm: 'Hace calorcito', foggy: 'Hay niebla', humid: 'Está húmedo', cool: 'Está fresco' };
    if (mc && CLIMA[mc[2]]) { var fc = CLIMA[mc[2]].replace('{m}', mc[1] ? 'mucho ' : '') + (/ today$/.test(w) ? ' hoy' : / now$/.test(w) ? ' ahora' : / outside$/.test(w) ? ' afuera' : ''); var ingc = w.replace(/^it(?: is|'?s| s)/, /^it is/.test(w) ? 'It is' : "It's"); return { texto: '«' + ingc + '» significa «' + fc + '».' + (/^Hace/.test(fc) ? ' Ojo: en inglés el clima se dice con «it is», no con «make».' : ''), tipo: 'frase', palabra: { en: ingc } }; }
    var mi = /^i(?: am|'?m| m)(?: (very|so|really))? ([a-z]+)$/.exec(w);
    if (mi && ESTADOS_I[mi[2]]) { var es0 = ESTADOS_I[mi[2]], muy0 = mi[1] ? (es0[1] === 'tener' ? (es0[2] === 'o' ? 'mucho ' : 'mucha ') : 'muy ') : ''; var fr0 = es0[0].replace('{m}', muy0), ing0 = w.replace(/^i(?: am|'?m| m)\b/, /^i am\b/.test(w) ? 'I am' : "I'm"); return { texto: '«' + ing0 + '» significa «' + fr0 + '».' + (es0[1] === 'tener' ? ' Ojo: en español se dice con «tener», pero en inglés se usa to be: I am ' + mi[2] + '.' : ''), tipo: 'frase', palabra: { en: ing0 } }; }
    // «¿qué significa gato?» o «¿cómo se dice gato?» son preguntas en español: no se responden como inglés
    var esEs = dic.some(function (d) { return d[0] === w; });
    if (esEs && !/(en espanol|in spanish|what does|mean)/.test(n)) return buscarPalabra(w, dic);   // «¿qué significa gato?»: lo quiere en inglés
    var mcont = continuoEn(w); if (mcont) return mcont;
    var mser = serEn(w); if (mser) return mser;
    var lista = inverso(dic)[w];
    if (!lista) {
      var est = estadoEn(w, dic); if (est) return est;
      // 9 dic 2026: una palabra inglesa con una letra de más o de menos («hapy», «tirred»): se dice qué palabra se entendió,
      // solo si hay UNA candidata a una letra de distancia, para que el alumno vea la corrección y no una adivinanza.
      if (/^[a-z]{4,15}$/.test(w)) {
        var inv = inverso(dic), cands = Object.keys(inv).filter(function (k) { return /^[a-z]+$/.test(k) && Math.abs(k.length - w.length) <= 1 && dist1(k, w); });
        // Dos letras cambiadas de orden («huose») ganan; cambiar una letra por otra solo vale si suenan parecido («cozy» no es «copy»: puede ser otra palabra).
        var girada = []; for (var gi = 0; gi < w.length - 1; gi++) { var gw = w.slice(0, gi) + w[gi + 1] + w[gi] + w.slice(gi + 2); if (gw !== w && inv[gw] && girada.indexOf(gw) < 0) girada.push(gw); }
        if (girada.length) cands = girada; else cands = cands.filter(function (k) { if (k.length !== w.length) return true; for (var z = 0; z < w.length; z++) if (k[z] !== w[z]) return /^(?:[aeiouy]{2}|[szcx]{2}|[bv]{2}|[gj]{2}|[kcq]{2}|[mn]{2}|[td]{2}|[hj]{2}|[wu]{2}|[lr]{2}|[fv]{2})$/.test(k[z] + w[z]); return true; });
        if (cands.length === 1) return { texto: 'Creo que quisiste escribir «' + cands[0] + '» (se escribe así). «' + cands[0] + '» significa «' + inv[cands[0]].join('», «').toLowerCase() + '».', tipo: 'significado', palabra: { en: cands[0] } };
      }
      return null;
    }
    var wv = w.replace(/^i\b/, 'I').replace(/ i\b/g, ' I').replace(/\b(it|that|what|he|she|there|let|who|where) s\b/g, "$1's").replace(/\b(don|doesn|didn|can|isn|aren|won) t\b/g, "$1't");   // «it's raining…» se muestra con apóstrofo (8 dic)
    return { texto: '«' + wv + '» significa «' + lista.join('», «').toLowerCase() + '».', tipo: 'significado', palabra: { en: wv } };
  }


  // ---------- 4h. El libro del Profe Leo «100 errores comunes en inglés» (riso/tutor/errores.js) ----------
  // Tres formas de llegar a un error del libro, sin IA:
  //   1) el alumno escribe una frase en inglés (con o sin «¿está bien?»): se compara con la frase incorrecta y la correcta;
  //   2) pregunta por la diferencia entre dos palabras que el libro corrige (pretend / intend, make / do, say / tell...);
  //   3) pregunta cómo se dice una frase en español que el libro traduce («¿cómo se dice tengo 30 años?»).
  var CONTR = { dont: "don't", doesnt: "doesn't", didnt: "didn't", cant: "can't", wont: "won't", isnt: "isn't", arent: "aren't", wasnt: "wasn't", werent: "weren't", havent: "haven't", hasnt: "hasn't", im: "i'm", youre: "you're", hes: "he's", shes: "she's", theyre: "they're", thats: "that's", whats: "what's" };
  function tokEn(s) { return String(s).toLowerCase().replace(/[’']/g, "'").replace(/[^a-z' ]+/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean).map(function (t) { return CONTR[t] || t; }); }
  function bigramas(t) { var b = []; for (var i = 0; i < t.length - 1; i++) b.push(t[i] + ' ' + t[i + 1]); return b.length ? b : t.slice(); }
  function parecido(a, b) {   // parte de b que aparece en a (bigramas), de 0 a 1
    var A = bigramas(a), B = bigramas(b); if (!B.length) return 0;
    return B.filter(function (x) { return A.indexOf(x) >= 0; }).length / B.length;
  }
  var CORRIGE = /\b(esta bien|esta correcto|esta correcta|es correcto|es correcta|se dice|se puede decir|puedo decir|is it correct|is this correct|correct|corrige|corrigeme|revisa|esta mal|o se dice|cual es correcto|cual esta bien)\b/;
  var IDX_ERR = null;
  function indiceErrores(E) {
    if (IDX_ERR && IDX_ERR.E === E) return IDX_ERR;
    var l = E.map(function (e) {
      var no = tokEn(e[2]), si = tokEn(e[3]);
      var dif = no.filter(function (w) { return si.indexOf(w) < 0 && w.length > 1; }).concat(si.filter(function (w) { return no.indexOf(w) < 0 && w.length > 1; }));
      var malas = no.filter(function (w) { return si.indexOf(w) < 0 && w.length > 1; });
      var bMalos = bigramas(no).filter(function (b) { return malas.some(function (w) { return (' ' + b + ' ').indexOf(' ' + w + ' ') >= 0; }); });
      return { e: e, no: no, si: si, dif: dif, malas: malas, bMalos: bMalos, es: norm(e[4]).replace(/\d+/g, '#').split(' ') };
    });
    IDX_ERR = { E: E, l: l }; return IDX_ERR;
  }
  function salvedadLibro(num, fr) {
    return (num === 33 && /\bmarried with (two|three|four|five|\d+|kids|children|a (son|daughter|baby|child|kid))\b/.test(fr)) || (num === 34 && /\barriv(e|es|ed|ing) to (find|see|discover|hear|learn|meet)\b/.test(fr))
      // 15 dic 2026: «Me too» solo es error como respuesta a una frase negativa; sola es correcta.
      || (num === 83 && !/\b(not|no|never|don't|doesn't|didn't|can't|won't|isn't|aren't|wasn't|weren't|haven't|hasn't|dont|doesnt|didnt|cant|wont)\b/.test(fr))
      // 16 dic 2026: «If it will rain» solo es error con if; «I cut me» solo con un verbo que se hace a uno mismo y me/him/her de objeto.
      || (num === 80 && !/\bif\b/.test(fr))
      // 21 dic 2026: «I live here since 2020» solo es error con since o for; «Do you live here?» y «Did you use to live here?» son correctas.
      // 23 dic 2026: «I'm used to wake up early» solo es error con used to; «When do you usually wake up?» es correcta.
      || (num === 85 && !/\bused to\b/.test(fr))
      || (num === 71 && !/\b(since|for)\b/.test(fr)) || (num === 50 && !/\b(cut|hurt|burn|burned|burnt|introduce|enjoy|look at|see|saw|blame|teach|taught|dress|wash|dry)\b/.test(fr));
  }
  function errorLibroBase(q, E) {
    E = E || root.RISO_ERRORES; if (!E) return null;
    var raw = String(q || ''), n = norm(raw), ix = indiceErrores(E);
    var cita = /[«"“]([^»"”]{2,140})[»"”]/.exec(raw) || /(?:^|\s)'([^']{6,140})'(?=\s|[?.!,]|$)/.exec(raw), en = tokEn(cita ? cita[1] : raw.replace(/[,;]?\s*¿?\s*(?:está|esta|es)\s+(?:bien|correcto|correcta)(?:\s+(?:dicho|decir|así|asi))?\s*\?*\s*$/i, '').replace(/^[^a-zA-Z]*?(?:(?:está|esta|es) (?:bien|correcto|correcta)(?: (?:decir|dicho))?|se dice|puedo decir|se puede decir)\s*/i, ''));
    var mejor = null, ms = 0, modo = '', numU = null;
    var esIngles = en.length >= 2 && (en.join(' ').match(/\b(i|you|he|she|it|we|they|is|are|am|do|does|did|the|a|an|my|have|has|can|to|of|in|on|at|for|people|this|that|was|were|me)\b/g) || []).length >= 1;
    // 1) frase en inglés
    var ben = bigramas(en);
    // Reglas que el libro explica con otra frase: profesión sin a/an y la pregunta por la edad con «years».
    if (esIngles) {
      var fr = en.join(' '), r1 = /\b(he|she|i|you|my \w+)\s*(?:is|am|are|'s|'m)\s+(doctor|engineer|teacher|nurse|student|lawyer|architect|dentist|accountant|programmer|developer|waiter|waitress|chef|cook|pilot|police officer|journalist|designer|manager|actor|actress|artist|singer|farmer|mechanic|electrician|plumber|secretary|scientist|writer)\b/.exec(fr);
      // «I look forward to hear from you»: la corrección con SU verbo en -ing (3 dic 2026), con la explicación del libro (n.º 17).
      var rlf = /\blook(?:ing)? forward to (?!\w+ing\b)([a-z]+)\b/.exec(fr), x17 = rlf && ix.l.filter(function (x) { return x.e[0] === 17; })[0];
      if (rlf && x17 && !/^(the|a|an|my|your|his|her|our|their|it|this|that|you|him|them|us|me|class|school|dinner|lunch|vacation|holidays|weekend|summer|christmas|monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/.test(rlf[1])) {
        var vb = rlf[1], ing = vb === 'be' ? 'being' : vb === 'see' ? 'seeing' : /ie$/.test(vb) ? vb.slice(0, -2) + 'ying' : /[^aeo]e$/.test(vb) ? vb.slice(0, -1) + 'ing' : /^(get|put|run|sit|stop|swim|begin|plan|shop|chat|win)$/.test(vb) ? vb + vb.slice(-1) + 'ing' : vb + 'ing';
        var bien = fr.slice(rlf.index).replace(new RegExp('\\b' + vb + '\\b'), ing).replace(/^./, function (c) { return c.toUpperCase(); });
        var antes = fr.slice(0, rlf.index).replace(/\b(he|she|it)\s+$/, function (m) { return m; });
        if (/\b(he|she|it|my \w+)\s+$/.test(antes) && /^look /.test(fr.slice(rlf.index))) bien = bien.replace(/^Look /, 'Looks ').replace(/^look /, 'looks ');
        bien = (fr.slice(0, rlf.index) ? fr.slice(0, rlf.index).replace(/^./, function (c) { return c.toUpperCase(); }) + bien.charAt(0).toLowerCase() + bien.slice(1) : bien).replace(/\bi\b/g, 'I') + '.';
        return { texto: 'Casi. Se dice «' + bien + '», no «' + vb + '». ' + x17.e[5] + (x17.e[6] ? ' Truco: ' + x17.e[6] : ''), ej: [[x17.e[3], x17.e[4]]], tipo: 'libro', n: 17, capitulo: x17.e[1], correcta: bien };
      }
      var r3 = /\b(he|she|it|my (?:mother|father|mom|dad|brother|sister|friend|boss|teacher|son|daughter))\s+(have|do|go|like|want|work|live|need|play|watch|study|speak|eat|drink|know|think|say|make|take|get|come|read|write|teach)\b/.exec(fr);
      if (r3 && !/\b(does|doesn't|did|didn't|can|will|would|should|must|to)\s+\w*\s*$/.test(fr.slice(0, r3.index))
        // 16 dic 2026: subjuntivo («I suggest that he go», «it is vital that she be»): la forma base es correcta.
        && !/\b(suggest|suggests|suggested|recommend|recommends|recommended|insist|insists|insisted|demand|demands|demanded|propose|proposes|proposed|request|requested|require|requires|required|vital|essential|important|necessary|crucial|imperative|urge|urged)\s+that\s+$/.test(fr.slice(0, r3.index))) {
        var x13 = ix.l.filter(function (x) { return x.e[0] === 13; })[0], v0 = r3[2];
        var v3 = v0 === 'have' ? 'has' : v0 === 'do' ? 'does' : v0 === 'go' ? 'goes' : /(ch|sh|s|x|o)$/.test(v0) ? v0 + 'es' : /[^aeiou]y$/.test(v0) ? v0.slice(0, -1) + 'ies' : v0 + 's';
        if (x13 && v0 === 'have') return { texto: 'Casi. Con he, she o it el verbo lleva -s en presente: «' + r3[1] + ' ' + v3 + '», no «' + r3[1] + ' ' + v0 + '». ' + x13.e[5] + (x13.e[6] ? ' Truco: ' + x13.e[6] : ''), ej: [[x13.e[3], x13.e[4]]], tipo: 'libro', n: 13, capitulo: x13.e[1], correcta: x13.e[3] };
        if (x13) return { texto: 'Casi. Con he, she o it el verbo lleva -s en presente: «' + r3[1] + ' ' + v3 + '», no «' + r3[1] + ' ' + v0 + '». Con I, you, we y they no cambia: «I ' + v0 + '», «they ' + v0 + '».', ej: [['She works in a hospital.', 'Ella trabaja en un hospital.']], tipo: 'libro', n: 13, capitulo: x13.e[1], correcta: r3[1] + ' ' + v3 };
      }
      // 9 dic 2026: concordancia del verbo to be con el sujeto («they was», «we is», «he were», «I are»). Regla general, no
      // una frase aprendida. Se salta el subjuntivo («if it were», «I wish he were»).
      var r6 = /\b(they|we|you|i|he|she|it)\s+(was|is|are|am|were)\b/.exec(fr);
      if (r6 && r6[1] === 'i' && /^(were|are)$/.test(r6[2]) && /\band\s+$/.test(fr.slice(0, r6.index))) r6 = null;   // «My brother and I were»: sujeto plural (16 dic 2026)
      if (r6 && !/\b(if|wish|as if|as though)\s+\w*\s*$/.test(fr.slice(0, r6.index)) && !/\b(as well as|along with|together with|rather than|but not|than)\s+$/.test(fr.slice(0, r6.index))) {   // «He as well as I is ready» (16 dic 2026)
        var sj = r6[1], vbe = r6[2], pas = vbe === 'was' || vbe === 'were';
        var bien6 = sj === 'i' ? (pas ? 'was' : 'am') : /^(he|she|it)$/.test(sj) ? (pas ? 'was' : 'is') : (pas ? 'were' : 'are');
        if (bien6 !== vbe) {
          var suj = sj === 'i' ? 'I' : sj;
          var fb6 = fr.slice(r6.index).replace(new RegExp('\\b' + sj + '\\s+' + vbe + '\\b'), suj + ' ' + bien6).replace(/\bi\b/g, 'I').replace(/^./, function (c) { return c.toUpperCase(); });
          var regla6 = pas ? 'En pasado, «was» va con I, he, she e it; «were» va con you, we y they.' : 'En presente, «am» va con I; «is» con he, she e it; «are» con you, we y they.';
          return { texto: 'Casi. Se dice «' + suj + ' ' + bien6 + '», no «' + suj + ' ' + vbe + '». ' + regla6 + ' Bien dicha: «' + fb6 + (/[.!?]$/.test(fb6) ? '' : '.') + '»', tipo: 'regla', correcta: fb6, tema: pas ? 'was-were' : 'verbo-to-be' };
        }
      }
      // 9 dic 2026: después de can, could, should, must, will, would, may o might el verbo va sin -s ni -ing («she can sings»).
      var r7 = /\b(can|could|should|must|will|would|may|might|can't|cannot|won't|wouldn't|shouldn't|couldn't|mustn't|does|do|did|doesn't|don't|didn't)\s+(?:not\s+)?(?:(?:he|she|it|you|we|they|i)\s+)?([a-z]+?)(ies|es|s)\b/.exec(fr);
      if (r7) {
        var conjug = r7[2] + r7[3], KV = root.RISO_CONOCIMIENTO || {}, BASES = {};
        (KV.verbos || []).forEach(function (v) { if (Array.isArray(v)) BASES[v[0]] = 1; }); (KV.regulares || []).forEach(function (v) { BASES[v] = 1; });
        // La forma base tiene que ser un verbo conocido: así «must focus», «will discuss» o «can pass» no se marcan.
        var raiz = [r7[3] === 'ies' ? r7[2] + 'y' : null, r7[2] + (r7[3] === 'es' ? 'e' : ''), r7[3] === 'es' ? r7[2] : null, r7[3] === 's' ? r7[2] : null].filter(function (x) { return x && BASES[x] && x + 's' !== x; })[0];
        if (raiz && raiz !== conjug && !BASES[conjug]) {
          var antes7 = fr.slice(0, r7.index).trim().split(' '), suj7 = antes7.slice(-1);
          if (antes7.length >= 2 && /^(the|my|your|his|her|our|their|this|that|a|an)$/.test(antes7[antes7.length - 2])) suj7 = antes7.slice(-2);
          var fb7 = (suj7.join(' ') + ' ' + fr.slice(r7.index)).trim().replace(new RegExp('\\b' + conjug + '\\b'), raiz).replace(/\bi\b/g, 'I').replace(/^./, function (c) { return c.toUpperCase(); });
          return { texto: 'Casi. Después de «' + r7[1] + '» el verbo va en su forma base, sin -s: «' + raiz + '», no «' + conjug + '». Bien dicha: «' + fb7 + (/[.!?]$/.test(fb7) ? '' : /^(do|does|did|can|could|will|would|should|may|might|must)\b/i.test(fb7) ? '?' : '.') + '»', tipo: 'regla', correcta: fb7 };
        }
      }
      // 9 dic 2026 (pedido de Leo: preposiciones y construcción). Combinaciones fijas que NO dependen del resto de la frase:
      // se corrige solo esa parte y se devuelve la frase del alumno, no otra frase del libro. Cada una tiene prueba en
      // tools/tests/riso-construccion.test.js, con casos que deben corregirse y casos correctos que NO se deben tocar.
      var finF = function (x) { x = x.replace(/\s+/g, ' ').trim().replace(/\b(english|spanish|french|german|portuguese|italian|monday|tuesday|wednesday|thursday|friday|saturday|sunday)s?\b/g, function (c) { return c.charAt(0).toUpperCase() + c.slice(1); }).replace(/\bi\b/g, 'I').replace(/\bi'm\b/g, "I'm").replace(/^./, function (c) { return c.toUpperCase(); }); return /[.!?]$/.test(x) ? x : x + (/^(do|does|did|can|could|will|would|should|is|are|am|was|were|have|has)\b/i.test(x) ? '?' : '.'); };
      var PREP = [
        [/\b(depend|depends|depended|depending) of\b/, '$1 on', '«depend» va con «on»: depend on, no depend of.', 31],
        [/(\b(?:am|is|are|was|were|'m|'s|'re|m|s|re|be|been|get|got|getting) )?\b(married|marry|marries) with\b(?= (him|her|me|you|them|a|an|my|his|your|the|someone|somebody)\b)(?! (a|an) (son|daughter|baby|kid|child)\b)/, function (m, be, v) { return be ? be + v + ' to' : v; }, 'Se dice «married to» alguien, y «marry» va sin preposición (She married him).', 33],
        [/\b(am|is|are|was|were|'m|'s|'re|m|s|re) (very |really |so |not )?good in\b/, '$1 $2good at', 'Para decir que eres bueno en algo se usa «good at»: good at English, good at math.', 35],
        [/\b(interested) (on|about|for)\b/, '$1 in', '«Interested» va con «in»: interested in music.', 0],
        [/\b(wait|waits|waited|waiting) (you|me|him|her|us|them)\b/, '$1 for $2', '«Wait» necesita «for» antes de la persona: wait for you = esperarte.', 0],
        [/\b(listen|listens|listened|listening) (?!to\b)(music|the|you|me|him|her|us|them|my|your|this|that|a|some)\b/, '$1 to $2', '«Listen» necesita «to» antes de lo que escuchas: listen to music.', 0],
        [/\b(go|goes|went|going|come|comes|came|coming|get|gets|got|arrive|arrived|arrives) to home\b/, '$1 home', '«Home» no lleva «to» después de go, come, get o arrive: go home, get home.', 0],
        [/\b(discuss|discusses|discussed|discussing) about\b/, '$1', '«Discuss» ya significa «hablar de»: no lleva «about» (discuss the problem).', 0],
        [/\bin the (bus|train|plane|subway)\b(?! (station|stop|terminal|driver|ticket))/, 'on the $1', 'Para transporte público se usa «on»: on the bus, on the train, on the plane.', 0]
      ];
      for (var ip = 0; ip < PREP.length; ip++) {
        if (!PREP[ip][0].test(fr)) continue;
        var fbp = finF(fr.replace(PREP[ip][0], PREP[ip][1]));
        var xb = PREP[ip][3] ? ix.l.filter(function (x) { return x.e[0] === PREP[ip][3]; })[0] : null;
        return { texto: 'Casi. ' + PREP[ip][2] + ' Bien dicha: «' + fbp + '»', tipo: 'regla', correcta: fbp, ej: xb ? [[xb.e[3], xb.e[4]]] : undefined };
      }
      // «arrive to»: en español es «llegar a», pero en inglés es «arrive in» (ciudad, país) o «arrive at» (un lugar concreto).
      var rar = /\b(arrive|arrives|arrived|arriving) to (the )?([a-z]+)\b/.exec(fr);
      if (rar) {
        var LUGAR = /^(airport|station|office|hotel|school|party|meeting|hospital|restaurant|house|bus|stop|gate|class|university|airport)$/, PAIS = /^(mexico|colombia|bogota|bogotá|london|spain|peru|chile|argentina|canada|miami|madrid|paris|usa|cancun|lima|quito|medellin)$/;
        var prp = rar[2] && LUGAR.test(rar[3]) ? 'at' : !rar[2] && PAIS.test(rar[3]) ? 'in' : null;
        var tx = 'Casi. «Arrive» no va con «to»: se dice «arrive in» con ciudades y países (arrive in Bogotá) y «arrive at» con un lugar concreto (arrive at the airport).';
        if (prp) { var fba = finF(fr.replace(/\b(arrive|arrives|arrived|arriving) to\b/, '$1 ' + prp)).replace(/\b(mexico|colombia|bogota|london|spain|peru|chile|argentina|canada|miami|madrid|paris|cancun|lima|quito|medellin)\b/, function (c) { return c.charAt(0).toUpperCase() + c.slice(1); }); return { texto: tx + ' Bien dicha: «' + fba + '»', tipo: 'regla', correcta: fba }; }
        // sin saber si es ciudad o lugar, no se corrige: «we arrived to find the door locked» es correcta
      }
      // «they doesn't», «I doesn't»: con I, you, we y they va «don't».
      var rdn = /\b(i|you|we|they) doesn't\b/.exec(fr);
      if (rdn) { var fbd = finF(fr.slice(rdn.index).replace(/\b(i|you|we|they) doesn't\b/, '$1 don\'t')); return { texto: 'Casi. Con I, you, we y they se usa «don\'t»: «' + rdn[1].replace(/^i$/, 'I') + ' don\'t», no «' + rdn[1].replace(/^i$/, 'I') + ' doesn\'t». «Doesn\'t» es solo para he, she e it. Bien dicha: «' + fbd + '»', tipo: 'regla', correcta: fbd }; }
      // «I will going», «she can swimming»: después de un modal va el verbo base. Solo con verbos de la tabla revisada.
      var rmi = /\b(will|can|could|should|must|would|might|may|won't|can't) ([a-z]+ing)\b/.exec(fr);
      var BASE_ING = { going: 'go', doing: 'do', making: 'make', writing: 'write', driving: 'drive', dancing: 'dance', using: 'use', living: 'live', coming: 'come', taking: 'take', having: 'have', giving: 'give', running: 'run', swimming: 'swim', getting: 'get', sitting: 'sit', stopping: 'stop', shopping: 'shop', beginning: 'begin', waiting: 'wait', reading: 'read', working: 'work', studying: 'study', eating: 'eat', sleeping: 'sleep', playing: 'play', watching: 'watch', listening: 'listen', walking: 'walk', talking: 'talk', speaking: 'speak', learning: 'learn', calling: 'call', helping: 'help', buying: 'buy', paying: 'pay', cooking: 'cook', cleaning: 'clean', travelling: 'travel', traveling: 'travel', visiting: 'visit', seeing: 'see', saying: 'say', telling: 'tell', leaving: 'leave', arriving: 'arrive', staying: 'stay', trying: 'try', finishing: 'finish', starting: 'start', changing: 'change', sending: 'send' };
      if (rmi && BASE_ING[rmi[2]] && !/^(be|been)$/.test(rmi[2])) { var fbm = finF(fr.slice(Math.max(0, fr.lastIndexOf(' ', rmi.index - 2) + 1)).replace(rmi[0], rmi[1] + ' ' + BASE_ING[rmi[2]])); return { texto: 'Casi. Después de «' + rmi[1] + '» va el verbo base, sin -ing: «' + rmi[1] + ' ' + BASE_ING[rmi[2]] + '», no «' + rmi[0] + '». Bien dicha: «' + fbm + '»', tipo: 'regla', correcta: fbm }; }
      // «I live in Mexico since 2015»: con since, lo que sigue hasta hoy va en presente perfecto (libro, n.º 71).
      var PART = { live: 'lived', lives: 'lived', work: 'worked', works: 'worked', know: 'known', knows: 'known', study: 'studied', studies: 'studied', have: 'had', has: 'had', teach: 'taught', teaches: 'taught', play: 'played', plays: 'played' };
      var rps = /\b(i|you|we|they|he|she) (live|lives|work|works|know|knows|study|studies|have|has|teach|teaches|play|plays)\b(.*?)\bsince\b(.*)$/.exec(fr);
      if (rps && !/\b(will|did|do|does)\b/.test(rps[3])) {
        var nps = /\bsince\s+(\d+)/i.exec(q); if (nps && !/\d/.test(rps[4])) rps[4] = ' ' + nps[1] + rps[4];
        if (/^(have|has)$/.test(rps[2]) && !/^ (a|an|the|my|your|his|her|our|their|this|that|two|three|\d)/.test(rps[3])) rps = null;
        if (rps) {
        var aux = /^(he|she)$/.test(rps[1]) ? 'has' : 'have', fbs = finF(rps[1] + ' ' + aux + ' ' + PART[rps[2]] + rps[3] + ' since' + rps[4]).replace(/\b(mexico|colombia|peru|chile|spain|canada|argentina|bogota|lima|miami)\b/, function (c) { return c.charAt(0).toUpperCase() + c.slice(1); });
        var x71 = ix.l.filter(function (x) { return x.e[0] === 71; })[0];
        return { texto: 'Casi. Con «since» (desde un momento que sigue hasta hoy) se usa el presente perfecto. En español decimos «vivo aquí desde…», pero en inglés no va el presente simple.' + ' Bien dicha: «' + fbs + '»', tipo: 'regla', correcta: fbs, ej: x71 ? [[x71.e[3], x71.e[4]]] : undefined };
        }
      }
      // «I can to swim», «you must to go»: después de un modal no va «to» (9 dic 2026). Ought to y have to no son modales puros.
      var r8 = /\b(can|could|should|must|will|would|may|might)\s+(?:(?:i|you|he|she|we|they|it)\s+)?to\s+([a-z]+)\b/.exec(fr);
      if (r8) {
        var fb8 = finF(fr.slice(Math.max(0, fr.lastIndexOf(' ', r8.index - 2) + 1)).replace(/\b(can|could|should|must|will|would|may|might)\s+((?:(?:i|you|he|she|we|they|it)\s+)?)to\s+/, '$1 $2')).replace(/\bi\b/g, 'I').replace(/^./, function (c) { return c.toUpperCase(); });
        var mal8 = r8[0], bien8 = r8[0].replace(/\s+to\s+/, ' ');
        return { texto: 'Casi. Después de «' + r8[1] + '» el verbo va directo, sin «to»: «' + bien8 + '», no «' + mal8 + '». Bien dicha: «' + fb8 + '»', tipo: 'regla', correcta: fb8 };
      }
      // 15 dic 2026: «I don't have some money» → en negativas va «any». No se marca «some of» ni los ofrecimientos («Don't you want some...?»).
      var r10 = /\b(don't|doesn't|didn't|do not|does not|did not|haven't|hasn't|isn't|aren't|wasn't|weren't|can't|won't|never)\s+(?:(?:have|has|need|want|buy|eat|drink|see|get|know|find)\s+)?some\s+([a-z]+)/.exec(fr);
      if (r10 && r10[2] !== 'of' && !/^(don't|won't|wouldn't|why don't|can't) (you|we)\b/.test(fr)) {
        var fb10 = (fr.slice(0, r10.index).replace(/^(?:is (?:it|this) (?:correct|right|ok|okay)|correct|corrige)\s+/, '') + r10[0].replace(/\bsome\b/, 'any') + fr.slice(r10.index + r10[0].length)).replace(/\bi\b/g, 'I').replace(/^./, function (c) { return c.toUpperCase(); });
        fb10 = fb10 + (/[.!?]$/.test(fb10) ? '' : '.');
        return { texto: 'Casi. En frases negativas se usa «any», no «some»: «' + fb10 + '» «Some» va en frases afirmativas («I have some money.») y en ofrecimientos («Would you like some tea?»).', tipo: 'regla', correcta: fb10, tema: 'some-any' };
      }
      // «I am living here since 2020», «I live here for two years»: con since/for (tiempo que sigue hasta hoy) va el presente perfecto (9 dic 2026).
      var r9 = /\b(i am|i'm|i m|you are|we are|they are|he is|she is|it is)\s+([a-z]+ing)\b(.*?)\b(since|for)\b(.*)$/.exec(fr);
      if (r9 && r9[4] === 'for' && !/\b(years?|months?|weeks?|days?|hours?|a long time|ages)\b/.test(r9[5])) r9 = null;   // «for you», «for work»: no es tiempo
      var num9 = /\b(since|for)\s+(\d+)/i.exec(q); if (r9 && num9 && !/\d/.test(r9[5])) r9[5] = ' ' + num9[2] + r9[5];
      if (r9 && !/\b(going to|for now)\b/.test(fr)) {
        var sj9 = r9[1].split(' ')[0], aux9 = /^(he|she|it)$/.test(sj9) ? 'has' : 'have', suj9 = sj9 === 'i' ? 'I' : sj9;
        var fb9 = (suj9 + ' ' + aux9 + ' been ' + r9[2] + r9[3] + r9[4] + r9[5]).replace(/\s+/g, ' ').replace(/^./, function (c) { return c.toUpperCase(); });
        return { texto: 'Casi. Cuando algo empezó en el pasado y sigue hasta hoy (con «' + r9[4] + '»), en inglés se usa el presente perfecto: «' + fb9 + '.» También vale «' + suj9.replace(/^./, function (c) { return c.toUpperCase(); }) + ' ' + aux9 + ' ' + (r9[2] === 'living' ? 'lived' : r9[2] === 'working' ? 'worked' : r9[2] === 'studying' ? 'studied' : 'been ' + r9[2]) + r9[3] + r9[4] + r9[5] + '.»', tipo: 'regla', correcta: fb9 + '.' };
      }
      var r5 = /\bpeople (is|was|has)\b/.exec(fr);
      if (r5) { var x4 = ix.l.filter(function (x) { return x.e[0] === 4; })[0]; var ok5 = { is: 'are', was: 'were', has: 'have' }[r5[1]]; if (x4) return { texto: 'Casi. «People» va en plural: «people ' + ok5 + '», no «people ' + r5[1] + '». ' + x4.e[5], ej: [[x4.e[3], x4.e[4]]], tipo: 'libro', n: 4, capitulo: x4.e[1], correcta: x4.e[3] }; }
      // 16 dic 2026: «he don't has» -> «he doesn't have» (antes dejaba «has»). Forma base de un verbo en tercera persona.
      function base3(v) { return ({ has: 'have', does: 'do', goes: 'go', is: 'is' })[v] || v.replace(/ies$/, 'y').replace(/(sh|ch|x|ss|o)es$/, '$1').replace(/([^s])s$/, '$1'); }
      var r4 = /\b(he|she|it|my (?:mother|father|mom|dad|brother|sister|friend|boss|teacher|son|daughter))\s+don't\b/.exec(fr);
      if (r4) { var x65 = ix.l.filter(function (x) { return x.e[0] === 65; })[0]; if (x65) return { texto: 'Casi. Con he, she o it se usa «doesn\'t»: «' + r4[1] + ' doesn\'t», no «' + r4[1] + ' don\'t». Y después de doesn\'t el verbo va sin -s: «' + finF(fr.slice(r4.index).replace(/don't/, "doesn't").replace(/doesn't (\w+)/, function (m0, v) { return "doesn't " + base3(v); })) + '» ' + x65.e[5], ej: [[x65.e[3], x65.e[4]]], tipo: 'libro', n: 65, capitulo: x65.e[1], correcta: x65.e[3] }; }
      if (r1) { var x5 = ix.l.filter(function (x) { return x.e[0] === 5; })[0]; if (x5) { var art = /^[aeiou]/.test(r1[2]) ? 'an' : 'a'; return { texto: 'Casi. Con profesiones se necesita a o an: «' + r1[0].replace(r1[2], art + ' ' + r1[2]).replace(/^./, function (c) { return c.toUpperCase(); }) + '». ' + x5.e[5] + ' Se usa «an» cuando la profesión empieza con sonido de vocal (an engineer, an architect).', ej: [[x5.e[3], x5.e[4]]], tipo: 'libro', n: 5, capitulo: x5.e[1], correcta: x5.e[3] }; } }
      if (/\bhow many years\b/.test(fr) && /\b(have|has)\b/.test(fr)) { var x1 = ix.l.filter(function (x) { return x.e[0] === 1; })[0]; if (x1) return { texto: 'Para preguntar la edad se dice «How old are you?» (o «How old is he?»), no «How many years do you have?». ' + x1.e[5] + ' Y se responde igual: «I\'m 30 years old.»', ej: [['How old are you? I\'m 25.', '¿Cuántos años tienes? Tengo 25.']], tipo: 'libro', n: 1, capitulo: x1.e[1], correcta: 'How old are you?' }; }
    }
    // 16 dic 2026: un error del libro que es una pregunta («When you arrived?») solo se compara con preguntas: «I was sleeping when you arrived.» está bien.
    var citaTxt = cita ? cita[1] : raw, esPreg = /\?\s*$/.test(citaTxt.trim()) || (!cita && /^\W*(what|where|when|who|why|how|do|does|did|is|are|was|were|have|has|can|will)\b/i.test(en.join(' ')));
    if (esIngles) ix.l.forEach(function (x) {
      if (/\?\s*$/.test(x.e[2]) && (!esPreg || en[0] !== x.no[0])) return;
      var pNo = parecido(en, x.no), pSi = parecido(en, x.si);
      var p = Math.max(pNo, pSi);
      // La misma equivocación en otra frase («she have a car» ~ «She have two cats»): están las palabras incorrectas y
      // al menos una de sus combinaciones.
      if (p < 0.9 && en[0] !== (pNo >= pSi ? x.no[0] : x.si[0])) return;   // parecida pero con otro sujeto: no es el mismo error
      // 3 dic 2026: para decir «tu frase tiene un error» tiene que aparecer la palabra equivocada del libro. Sin esto,
      // «I look forward to hearing from you» (correcta) se parecía a «I look forward to see you» y Riso la marcaba mal.
      var soloMal = x.no.filter(function (t) { return x.si.indexOf(t) < 0; });
      if (p < 0.9 && pNo >= pSi && soloMal.length && !soloMal.some(function (t) { return en.indexOf(t) >= 0; })) return;
      if (p > ms && p >= 0.6 && (x.no.length <= en.length + 3)) { ms = p; mejor = x; modo = pNo >= pSi ? 'no' : 'si'; mejor.exacta = p >= 0.9; }
    });
    // 2) diferencia entre dos palabras corregidas por el libro
    if (!mejor && /\b(diferencia|diferencias|vs|versus|o|cual uso|cuando uso|se usa)\b/.test(n)) {
      var w = n.split(' ');
      var FUNC = /^(in|on|at|to|of|for|by|with|from|the|a|an|is|are|am|was|were|do|does|did|have|has|i|you|he|she|it|we|they|my|your|me)$/;
      ix.l.forEach(function (x) {
        var hits = x.dif.filter(function (d) { return w.indexOf(d) >= 0; }), h = hits.length;
        // 9 dic 2026: si solo coinciden preposiciones o palabras funcionales («at» / «in»), el ejemplo del libro tiene que
        // compartir además una palabra de contenido con la pregunta; si no, «at night o in the night» acababa en «good at».
        if (h >= 2 && hits.every(function (d) { return FUNC.test(d); }) && !x.si.concat(x.no).some(function (t) { return !FUNC.test(t) && t.length > 2 && w.indexOf(t) >= 0; })) return;
        if (h >= 2 && h > ms) { ms = h; mejor = x; modo = 'par'; }
      });
    }
    // 3) frase en español del libro
    if (!mejor && /\b(como se dice|como digo|como le digo|traduce|traduceme|en ingles)\b/.test(n)) {
      var obj = n.replace(/^.*?(como se dice|como digo|como le digo|traduceme|traduce)\s+/, '').replace(/\s+en ingles$/, '').replace(/\d+/g, '#').split(' ').filter(Boolean);
      if (obj.length >= 2) ix.l.forEach(function (x) {
        var hit = obj.filter(function (t) { return x.es.indexOf(t) >= 0; }).length, cov = hit / Math.max(x.es.length, obj.length);
        if (cov >= 0.75 && cov > ms) { ms = cov; mejor = x; modo = 'es'; }
      });
    }
    // Frases correctas que se parecen a un error del libro (9 dic 2026): «married with two kids» (casado y con hijos),
    // «we arrived to find the door locked» (llegamos y encontramos...).
    var frS = en.join(' ');
    if (mejor && mejor.e && salvedadLibro(mejor.e[0], frS)) mejor = null;
    if (!mejor) return null;
    var e = mejor.e.slice(), txt;
    var numQ = (/\d+/.exec(raw) || [])[0];
    if (numQ && /\d/.test(e[3])) { numU = numQ; }
    if (numU && /\d/.test(e[3])) { var nb = (/\d+/.exec(e[4]) || [])[0]; if (nb) { e[3] = e[3].replace(nb, numU); e[4] = e[4].replace(nb, numU); e[2] = e[2].replace(nb, numU); } }
    if (modo === 'si' && !mejor.exacta) { var suya = en.join(' ').replace(/\bi\b/g, 'I').replace(/^./, function (c) { return c.toUpperCase(); }).replace(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)s?\b/g, function (c) { return c.charAt(0).toUpperCase() + c.slice(1); }); txt = 'Sí, tu frase «' + suya + (/[.!?]$/.test(suya) ? '' : '.') + '» está bien en ese punto. Ojo con el error más común con esta estructura: decir «' + e[2] + '». ' + e[5]; }
    else if (modo === 'si') txt = 'Sí, «' + e[3] + '» está bien dicho. Ojo con el error más común aquí: decir «' + e[2] + '». ' + e[5];
    else if (modo === 'es') txt = '«' + e[4] + '» se dice «' + e[3] + '». Un error muy común es decir «' + e[2] + '». ' + e[5];
    else if (modo === 'par') txt = 'El Profe Leo lo explica con este ejemplo: se dice «' + e[3] + '» y no «' + e[2] + '». ' + e[5];
    else if (mejor.exacta) txt = 'Casi. Lo correcto es «' + e[3] + '» y no «' + e[2] + '». ' + e[5];
    else txt = 'Tu frase tiene un error muy común. Mira el ejemplo del Profe Leo: se dice «' + e[3] + '» y no «' + e[2] + '». ' + e[5];
    if (e[6]) txt += ' Truco: ' + e[6];
    return { texto: txt, ej: [[e[3], e[4]]], tipo: 'libro', n: e[0], capitulo: e[1], correcta: e[3] };
  }

  // 7 dic 2026 (batería 7): «se dice "he go" o "he goes"», «es correcto "more better"», «I didn't went», «two childs»,
  // «embarrassed es embarazada?». Envoltura de errorLibroBase: varias opciones entre comillas, fragmentos cortos sin palabras
  // funcionales (por la combinación equivocada del libro), did/didn't + pasado y falsos amigos del capítulo «Palabras confundidas».
  var PASADOS = { went: 'go', saw: 'see', ate: 'eat', bought: 'buy', did: 'do', had: 'have', made: 'make', took: 'take', came: 'come', gave: 'give', got: 'get', said: 'say', told: 'tell', knew: 'know', thought: 'think', found: 'find', left: 'leave', felt: 'feel', wrote: 'write', ran: 'run', began: 'begin', drank: 'drink', slept: 'sleep', spoke: 'speak', met: 'meet', paid: 'pay', sent: 'send', brought: 'bring', taught: 'teach', sat: 'sit', stood: 'stand', heard: 'hear', lost: 'lose', won: 'win', forgot: 'forget', understood: 'understand', drove: 'drive', flew: 'fly', swam: 'swim', sang: 'sing', woke: 'wake', worked: 'work', played: 'play', watched: 'watch', wanted: 'want', called: 'call', liked: 'like', lived: 'live', studied: 'study', finished: 'finish', arrived: 'arrive', cooked: 'cook', visited: 'visit', needed: 'need', used: 'use', tried: 'try', cried: 'cry', stopped: 'stop', opened: 'open', closed: 'close', danced: 'dance', listened: 'listen', talked: 'talk', walked: 'walk' };
  // ---------- Preposiciones de tiempo (9 dic 2026): «at night o in the night», «in monday o on monday» ----------
  // Tabla revisada: la palabra de tiempo decide la preposición. Solo responde si la pregunta nombra la palabra y duda entre
  // in, on y at; si no la reconoce, no responde (sigue el resto de Riso).
  var PREP_T = [
    [/\b(night|nights)\b/, 'at night', 'La noche en general va con «at»: at night. Pero una noche concreta va con «on»: on Friday night.'],
    [/\bmidnight\b/, 'at midnight', 'Las horas y los momentos puntuales van con «at»: at midnight, at noon, at 5 o\'clock.'],
    [/\bnoon\b/, 'at noon', 'Los momentos puntuales van con «at»: at noon, at midnight.'],
    [/\b(morning|afternoon|evening)\b/, 'in the $1', 'Las partes del día van con «in the»: in the morning, in the afternoon, in the evening (pero at night).'],
    [/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)s?\b/, 'on $1', 'Los días de la semana van con «on»: on Monday, on Fridays.'],
    [/\bweekends?\b/, 'on the weekend', '«On the weekend» es lo normal en Estados Unidos; en el Reino Unido se dice «at the weekend». Las dos son correctas.'],
    [/\b(january|february|march|april|may|june|july|august|september|october|november|december)\b/, 'in $1', 'Los meses van con «in»: in December. Una fecha exacta va con «on»: on December 25th.'],
    [/\b(summer|winter|spring|fall|autumn)\b/, 'in $1', 'Las estaciones van con «in»: in summer, in the winter.'],
    [/\bbirthday\b/, 'on my birthday', 'Un día concreto, como tu cumpleaños, va con «on»: on my birthday.'],
    [/\bchristmas day\b/, 'on Christmas Day', 'Un día concreto va con «on»: on Christmas Day. Las fiestas en general van con «at»: at Christmas.'],
    [/\bchristmas\b/, 'at Christmas', 'Las fiestas como periodo van con «at»: at Christmas. El día exacto va con «on»: on Christmas Day.'],
    [/\b(\d{1,2}) ?(o ?clock|am|pm)\b/, 'at $1 $2', 'Las horas van con «at»: at 5 o\'clock, at 7 pm.']
  ];
  function prepTiempo(q) {
    var n = norm(q).replace(/o clock/g, 'oclock');
    var dudas = (n.match(/\b(in|on|at)\b/g) || []);
    var pidePrep = /\bpreposicion(es)?\b/.test(n);
    if (!pidePrep && (dudas.length < 2 || !/\b(o|or|cual|se dice|es|correcto|uso|va)\b/.test(n))) return null;
    n = n.replace(/oclock/g, 'o clock');
    for (var i = 0; i < PREP_T.length; i++) {
      var m = PREP_T[i][0].exec(n); if (!m) continue;
      var bien = n.replace(/[\s\S]*/, '') + PREP_T[i][1].replace(/\$1/g, function () { var w = m[1] || ''; return /^(monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december)$/.test(w) ? w.charAt(0).toUpperCase() + w.slice(1) : w; }).replace(/\$2/g, m[2] === 'o clock' ? "o'clock" : (m[2] || ''));
      return { texto: (/weekend/.test(bien) ? '' : 'Se dice «' + bien + '». ') + PREP_T[i][2], tipo: 'regla', correcta: bien };
    }
    return null;
  }
  function errorLibro(q, E) {
    E = E || root.RISO_ERRORES; if (!E) return null;
    // 23 dic 2026: frases correctas que se parecen a un error del libro («20 years of experience», «I saw her leave», «How much is left?»)
    if (/\byears of (experience|work|study|practice|age|school|service)\b|\b(?:saw|see|heard|hear|watched|let|made|make|helped|help) (?:me|you|him|her|it|us|them) (?!goed|went|left)[a-z]+ (?:the|a|an|my|your|his|her|home|to|in|out)\b|\bhow much (?:is|was) (?:left|it|this|that|the)\b/i.test(String(q || ''))) return null;
    var raw = String(q || ''), n = norm(raw), ix = indiceErrores(E);
    var citas = [], rc = /[«"“]([^»"”]{2,140})[»"”]/g, mc;
    while ((mc = rc.exec(raw))) citas.push(mc[1]);
    if (citas.length >= 2) {
      var buenas = [];
      for (var c = 0; c < citas.length; c++) {
        var rr = errorLibro('esta bien "' + citas[c] + '"', E);
        if (rr && /^(Casi|Tu frase)/.test(rr.texto)) return rr;
        if (rr) buenas.push(rr);
      }
      if (buenas.length) return buenas[0];
    }
    var pt = prepTiempo(q); if (pt) return pt;
    var base = errorLibroBase(q, E);
    if (base) return base;
    var en = tokEn(citas.length ? citas[0] : raw.replace(/^[^a-zA-Z]*?(?:(?:está|esta|es) (?:bien|correcto|correcta)(?: (?:decir|dicho))?|se dice|puedo decir|se puede decir)\s*/i, ''));
    var pideCorreccion = CORRIGE.test(n) || citas.length > 0 || /\?\s*$/.test(raw) && /\b(esta bien|es correcto|se dice)\b/.test(n);
    // did/didn't + verbo en pasado («I didn't went», «did you saw»): el verbo vuelve a la forma base.
    var fr = en.join(' '), rd = /\b(did|didn't|did not)\s+(?:(i|you|he|she|it|we|they)\s+)?([a-z]+)\b/.exec(fr);
    if (rd && PASADOS[rd[3]] && !/^(did|had)$/.test(rd[3])) {
      var nLib = /^did$/.test(rd[1]) ? 60 : 66, xd = ix.l.filter(function (x) { return x.e[0] === nLib; })[0];
      var mal = rd[0], bien = rd[0].replace(new RegExp('\\b' + rd[3] + '\\b'), PASADOS[rd[3]]);
      if (xd) return { texto: 'Casi. Después de did o didn\'t el verbo va en su forma base: «' + bien + '», no «' + mal + '». ' + xd.e[5] + (xd.e[6] ? ' Truco: ' + xd.e[6] : ''), ej: [[xd.e[3], xd.e[4]]], tipo: 'libro', n: xd.e[0], capitulo: xd.e[1], correcta: bien };
    }
    // Marcador de pasado + verbo en presente («yesterday I go to the park», «last week she buy a car»): el verbo va en pasado
    // simple (9 dic 2026). Solo con pedido de corrección y verbos de la tabla; nada de will, can o did en medio.
    if (pideCorreccion) {
      var MARCA_P = /\b(yesterday|last (?:night|week|month|year|weekend|summer|winter|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|(?:\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten|a few) (?:days?|weeks?|months?|years?|hours?) ago)\b/;
      if (MARCA_P.test(fr) && !/\b(will|would|can|could|should|must|did|didn't|going to|used to|am|is|are)\b/.test(fr)) {
        var BASE_P = {}; Object.keys(PASADOS).forEach(function (pp) { if (!/^(did|had)$/.test(pp)) BASE_P[PASADOS[pp]] = pp; });
        var mp2 = /\b(i|you|he|she|it|we|they)\s+([a-z]+)\b/.exec(fr), vb = mp2 && mp2[2], base3 = vb && vb.replace(/(?:ies)$/, 'y').replace(/(?:ches|shes|sses|xes|oes)$/, function (m) { return m.slice(0, -2); }).replace(/([^s])s$/, '$1');
        var vbase = vb && (BASE_P[vb] ? vb : (BASE_P[base3] ? base3 : null));
        if (vbase) {
          var marca = MARCA_P.exec(fr)[1], frBien = fr.replace(/^(?:corrige(?:me)?|revisa|correct)\s*/, '').replace(new RegExp('\\b' + mp2[1] + '\\s+' + vb + '\\b'), mp2[1] + ' ' + BASE_P[vbase]);
          frBien = frBien.replace(/^i\b/, 'I').replace(/ i /g, ' I ');
          return { texto: 'Casi. Con «' + marca + '» hablas del pasado, así que el verbo va en pasado simple (' + vbase + ' → ' + BASE_P[vbase] + '). Bien dicha: «' + frBien.charAt(0).toUpperCase() + frBien.slice(1).replace(/[.?!]*$/, '') + '.»', tipo: 'libro', tema: 'pasado-simple' };
        }
      }
    }
    // Fragmento corto sin palabras funcionales («more better», «two childs»): la combinación equivocada exacta del libro.
    if (pideCorreccion && en.length >= 2 && en.length <= 6) {
      var ben = bigramas(en), hallado = null;
      var PRONF = /^(i|you|he|she|it|we|they)$/;   // «i dont know» no es el error de «He don't know» (9 dic 2026)
      // 16 dic 2026: la frase tiene que traer TODAS las palabras equivocadas del libro (si son pocas): «I knew her name» no es «a friend that her name».
      ix.l.forEach(function (x) { if (!hallado && !(x.malas.length && x.malas.length <= 3 && !x.malas.every(function (w) { return en.indexOf(w) >= 0; })) && !salvedadLibro(x.e[0], en.join(' ')) && !(PRONF.test(en[0]) && PRONF.test(x.no[0]) && en[0] !== x.no[0]) && x.bMalos.some(function (b) { return ben.indexOf(b) >= 0 && b.split(' ').every(function (w) { return !/^(is|are|am|was|were|be|the|a|an|to|of|in|on|at|for|i|you|he|she|it|we|they|my|your|this|that|and|or|do|does|did|have|has)$/.test(w); }); })) hallado = x; });
      // 16 dic 2026: un pasado correcto («I saw him leave») no es el error «I haven't saw him» si no hay have/has delante.
      if (hallado && hallado.malas.length && hallado.malas.every(function (w) { return PASADOS[w]; }) && /\b(have|has|haven't|hasn't|havent|hasnt|had)\b/.test(hallado.no.join(' ')) && !/\b(have|has|haven't|hasn't|havent|hasnt|had)\b/.test(en.join(' '))) hallado = null;
      if (hallado) { var eh = hallado.e; return { texto: 'Casi. Lo correcto es «' + eh[3] + '» y no «' + eh[2] + '». ' + eh[5] + (eh[6] ? ' Truco: ' + eh[6] : ''), ej: [[eh[3], eh[4]]], tipo: 'libro', n: eh[0], capitulo: eh[1], correcta: eh[3] }; }
    }
    // Falsos amigos: «embarrassed es embarazada?», «library es libreria?», «actually significa actualmente?».
    // Solo cuando se pregunta por una palabra («¿embarrassed es embarazada?»), no por el significado de una frase completa
    // («¿qué significa "I lost my keys"?», 15 dic 2026): ahí el alumno no confundió nada.
    if (/\b(es|significa|quiere decir|seria|equivale a)\b/.test(n) && n.split(' ').length <= 6 && !/[«"“][^»"”]*\b(i|you|he|she|we|they|it)\b[^»"”]*\s\w+\s\w+/i.test(raw)) {
      var palabras = n.split(' '), ff = null;
      ix.l.forEach(function (x) { if (!ff && x.e[1] === 'Palabras confundidas' && x.malas.some(function (w) { return w.length > 3 && palabras.indexOf(w) >= 0 && palabras.indexOf(w) < palabras.length - 1; })) ff = x; });
      if (ff) { var ef = ff.e; return { texto: 'Ojo, es un falso amigo. ' + ef[5] + ' Por ejemplo: «' + ef[3] + '» (' + ef[4] + ') y no «' + ef[2] + '».' + (ef[6] ? ' Truco: ' + ef[6] : ''), ej: [[ef[3], ef[4]]], tipo: 'libro', n: ef[0], capitulo: ef[1], correcta: ef[3] }; }
    }
    return null;
  }


  // ---------- 4i. Las clases del Profe Leo (riso/tutor/clases.js): sus preguntas frecuentes y sus secciones ----------
  var VACIAS_C = ' que como cual cuales cuando donde por porque para con sin del las los una uno unos unas el la lo le les se es son esta estan mi tu su en de y o a al un ingles english hay tiene tienen puedo puede debo hago hacer decir dice usar uso usa usan the to of and is are diferencia entre explicame explica sobre ';
  function tokC(s) { return norm(s).split(' ').filter(function (t) { return t.length > 1 && VACIAS_C.indexOf(' ' + t + ' ') < 0; }).map(function (t) { return t.length > 4 ? t.replace(/(es|s)$/, '') : t; }); }
  var IDX_C = null, CALIF = ['continuo', 'progresivo', 'perfecto', 'participio', 'pluscuamperfecto'];
  function indiceClases(C) {
    if (IDX_C && IDX_C.C === C) return IDX_C;
    var docs = [], df = {};
    (C.faq || []).forEach(function (f) { docs.push({ tipo: 'faq', d: f, tk: tokC(f[0]) }); });
    (C.sec || []).forEach(function (s0) { docs.push({ tipo: 'sec', d: s0, tk: tokC(s0[0] + ' ' + s0[2].replace(/^articulo-|\.html.*$/g, '').replace(/-/g, ' ')) }); });
    docs.forEach(function (x) { x.tk = x.tk.filter(function (t, i, a) { return a.indexOf(t) === i; }); x.tk.forEach(function (t) { df[t] = (df[t] || 0) + 1; }); });
    var N = docs.length || 1;
    IDX_C = { C: C, docs: docs, idf: function (t) { return Math.log(1 + N / (df[t] || 0.5)); } };
    return IDX_C;
  }
  // Devuelve la pregunta frecuente o la sección que mejor responde, solo si la coincidencia es clara.
  function clases(q, C) {
    C = C || root.RISO_CLASES; if (!C) return null;
    var ix = indiceClases(C), qt = tokC(q).filter(function (t, i, a) { return a.indexOf(t) === i; });
    if (!qt.length) return null;
    var mejor = null, ms = 0;
    ix.docs.forEach(function (x) {
      var tot = 0, hit = 0, nh = 0;
      x.tk.forEach(function (t) { var v = ix.idf(t); tot += v; if (qt.indexOf(t) >= 0) { hit += v; nh++; } });
      if (!nh) return;
      var qtot = qt.reduce(function (a, t) { return a + ix.idf(t); }, 0);
      var sc = 0.6 * (hit / tot) + 0.4 * (hit / qtot);   // cubre la pregunta del documento y lo que escribió la persona
      if (x.tipo === 'faq') sc += 0.05;
      var clave = x.tk.reduce(function (b, t) { return !b || ix.idf(t) > ix.idf(b) ? t : b; }, null);   // la palabra que distingue a este documento
      if (qt.indexOf(clave) < 0) return;
      if (CALIF.some(function (c) { return x.tk.indexOf(c) >= 0 && qt.indexOf(c) < 0; })) return;   // «el pasado» no es «el pasado continuo»
      if (x.tk.length === 1 && qt.length > 1) return;
      if ((nh >= 2 || x.tk.length <= 2) && sc > ms) { ms = sc; mejor = x; }
    });
    if (!mejor || ms < 0.62) return null;
    var d = mejor.d;
    if (mejor.tipo === 'faq') return { texto: d[1], ref: d[2], refTexto: 'Ver la clase completa', tipo: 'clase-faq', pregunta: d[0], puntaje: +ms.toFixed(2) };
    return { texto: 'En la clase del Profe Leo, «' + d[0] + '»: ' + d[1], ej: d[3] ? [[d[3], d[4]]] : [], ref: d[2], refTexto: 'Seguir leyendo en la clase', tipo: 'clase-seccion', puntaje: +ms.toFixed(2) };
  }


  // Del tema a la parte de su clase que responde: la pregunta frecuente o la sección de ESA clase que mejor coincide
  // (o la primera sección), para explicar algo de verdad y no solo dar enlaces.
  function claseDeTema(t, q, C) {
    C = C || root.RISO_CLASES;
    if (t && !t.art && t.glo) {   // sin clase larga: la explicación rápida del glosario
      var K = root.RISO_CONOCIMIENTO, g = K && (K.glosario || []).filter(function (x) { return x.s === t.glo; })[0];
      return g ? { texto: g.r, ej: g.ej ? [g.ej] : [], ref: 'glosario/' + g.s + '/', refTexto: 'Ver la explicación rápida', tipo: 'glosario-tema' } : null;
    }
    if (!C || !t || !t.art) return null;
    var qt = tokC(q), pal = (norm(q).match(/\b[a-z]{2,}\b/g) || []), mejor = null, ms = -1;
    (C.faq || []).concat(C.sec || []).forEach(function (d) {
      var url = d.length === 3 ? d[2] : d[2]; if (url.split('#')[0] !== t.art) return;
      var titulo = d[0], tk = tokC(titulo), h = tk.filter(function (x) { return qt.indexOf(x) >= 0; }).length;
      var crudas = norm(titulo).split(' '); h += pal.filter(function (w) { return w.length <= 5 && crudas.indexOf(w) >= 0 && VACIAS_C.indexOf(' ' + w + ' ') >= 0 && /^[a-z]+$/.test(w) && ['the', 'an', 'a', 'to', 'of', 'is', 'are'].indexOf(w) >= 0; }).length * 0.5;
      var sc = h + (d.length === 3 ? 0.3 : 0);
      if (sc > ms) { ms = sc; mejor = d; }
    });
    if (!mejor) return null;
    if (mejor.length === 3) return { texto: mejor[1], ref: mejor[2], refTexto: 'Ver la clase completa', tipo: 'clase-faq', pregunta: mejor[0] };
    return { texto: 'En la clase del Profe Leo, «' + mejor[0] + '»: ' + mejor[1], ej: mejor[3] ? [[mejor[3], mejor[4]]] : [], ref: mejor[2], refTexto: 'Seguir leyendo en la clase', tipo: 'clase-seccion' };
  }

  // ---------- 3c. Dudas básicas con respuesta exacta (3 dic 2026) ----------
  // Las preguntas de gramática que más hace un principiante, con la regla completa y un ejemplo, antes que cualquier
  // búsqueda aproximada (la batería 5 mostró «cómo se forma el pasado» respondido con el pasado continuo).
  var NUCLEO = [
    { re: /\b(participio|past participle)\b/, pide: /(que es|explica|ayuda|ayudas|ayudame|para que|cuando|como funciona|como se usa|uso|regla|entiendo|no se)/, no: /\b(de|del verbo) [a-z]+$|\b[a-z]+ en participio\b/,
      texto: 'El participio pasado es la tercera forma del verbo: go → went → gone. En los verbos regulares termina en -ed, igual que el pasado: work → worked → worked. En los irregulares hay que aprenderlo: eat → ate → eaten, write → wrote → written. Se usa sobre todo con have o has, en el presente perfecto («I have eaten» = he comido), y en la voz pasiva («It was written» = fue escrito). Es como «comido» o «escrito» en español.',
      ej: ['I have written three emails today.', 'He escrito tres correos hoy.'], ref: 'articulo-presente-perfecto.html', refTexto: 'Guía del presente perfecto', tema: 'present-perfect-vs-past' },
    { re: /\b(is|es)\b.*\bare\b|\bare\b.*\bis\b|\bam\b.*\b(is|are)\b/, pide: /(cuando|diferencia|uso|usa|como|explica|regla)/, no: /\bthere\b|\bwas\b|\bwere\b/,
      texto: 'Am va solo con I: I am. Is va con he, she, it y con una sola persona o cosa: she is, the car is. Are va con you, we, they y con varias personas o cosas: they are, the cars are.',
      ej: ['My sister is a nurse and my brothers are doctors.', 'Mi hermana es enfermera y mis hermanos son médicos.'], ref: 'articulo-verbo-to-be.html', refTexto: 'Guía del verbo to be', tema: 'to-be-presente' },
    { re: /\b(a )?few\b.*\blittle\b|\blittle\b.*\bfew\b/, pide: /./,
      texto: 'Few y a few van con cosas que se cuentan, en plural: a few friends. Little y a little van con lo que no se cuenta: a little water. Con «a» la idea es positiva (un poco, algo): a few friends = unos amigos. Sin «a» es negativa (casi nada): few friends = casi ningún amigo.',
      ej: ['I have a few friends here and a little money.', 'Tengo unos amigos aquí y un poco de dinero.'], ref: 'articulo-sustantivos-contables-incontables.html', refTexto: 'Contables e incontables', tema: 'little-few' },
    { re: /\bpasado\b/, pide: /^(?:(?:oye|hola|riso|profe)\s+)*(?:como|cmo)\s+(?:se\s+)?(?:forma|hace|hago|armo|construye|usa|uso)\s+(?:el\s+)?(?:tiempo\s+)?pasado(?:\s+simple)?(?:\s+en ingles)?$|^(?:que|cual) es (?:el )?(?:tiempo )?pasado(?: simple)?(?: en ingles)?$|^(?:explicame|explica) el pasado(?: simple)?$/,
      texto: 'El pasado simple habla de acciones que ya terminaron (yesterday, last week). Los verbos regulares agregan -ed: work, worked. Los irregulares cambian: go, went; eat, ate. Para negar y preguntar se usa did y el verbo vuelve a su forma base: I didn\'t go. Did you go?',
      ej: ['Yesterday I worked and then I went home.', 'Ayer trabajé y luego me fui a casa.'], ref: 'articulo-pasado-simple.html', refTexto: 'Guía del pasado simple', tema: 'pasado-regulares' },
    // «¿cuándo va la s en los verbos?» (3 dic 2026): la -s de he, she, it en presente simple.
    { re: /\b(la|una) (s|es)\b.*\bverbos?\b|\b(s|es) (a|en|de) (los |el |un )?verbos?\b/, pide: /\b(cuando|como|por que|porque|regla|explica|explicame|pone|pongo|ponen|va|van|lleva|llevan|agrega|agrego|uso|usa|se usa)\b/, no: /\b(pasado|plural|plurales|sustantivos?)\b/,
      texto: 'En presente simple, con he, she e it (o con una sola persona o cosa) el verbo lleva -s: I work, she works. Con I, you, we y they no se agrega nada. Si el verbo termina en -o, -s, -sh, -ch o -x, se agrega -es: go, goes; watch, watches. Si termina en consonante + y, cambia a -ies: study, studies. Have cambia a has. Ojo: al negar o preguntar con does, el verbo vuelve a su forma base: She doesn\'t work. Does she work?',
      ej: ['My brother works in a bank and watches TV at night.', 'Mi hermano trabaja en un banco y ve televisión en la noche.'], ref: 'articulo-presente-simple.html', refTexto: 'Guía del presente simple', tema: 'presente-simple' }
  ];
  // ---------- 4g. Contracciones, sinónimos, antónimos, modismos y frases de situaciones (8 dic 2026, batería 13 a ciegas) ----------
  // Tablas cortas y revisadas a mano: si la palabra no está, no se adivina (sigue el flujo normal y, si nada sabe, «no sé» honesto).
  var CONTRAE = { 'i am': "I'm", 'you are': "you're", 'he is': "he's", 'she is': "she's", 'it is': "it's", 'we are': "we're", 'they are': "they're",
    'i have': "I've", 'you have': "you've", 'we have': "we've", 'they have': "they've", 'i will': "I'll", 'you will': "you'll", 'he will': "he'll", 'she will': "she'll",
    'we will': "we'll", 'they will': "they'll", 'i would': "I'd", 'you would': "you'd", 'do not': "don't", 'does not': "doesn't", 'did not': "didn't", 'is not': "isn't",
    'are not': "aren't", 'was not': "wasn't", 'were not': "weren't", 'have not': "haven't", 'has not': "hasn't", 'can not': "can't", 'cannot': "can't",
    'could not': "couldn't", 'should not': "shouldn't", 'would not': "wouldn't", 'will not': "won't", 'must not': "mustn't", 'let us': "let's", 'that is': "that's",
    'what is': "what's", 'there is': "there's", 'where is': "where's" };
  var SINONIMOS = { big: [['large', 'grande'], ['huge', 'enorme'], ['enormous', 'enorme']], small: [['little', 'pequeño'], ['tiny', 'diminuto']],
    happy: [['glad', 'contento'], ['cheerful', 'alegre']], sad: [['unhappy', 'infeliz'], ['upset', 'molesto, afectado']], good: [['great', 'genial'], ['fine', 'bien'], ['nice', 'agradable']],
    bad: [['awful', 'horrible'], ['terrible', 'terrible']], fast: [['quick', 'rápido'], ['rapid', 'rápido']], begin: [['start', 'empezar']], end: [['finish', 'terminar']],
    smart: [['intelligent', 'inteligente'], ['clever', 'listo']], pretty: [['beautiful', 'hermoso'], ['lovely', 'precioso']], tired: [['exhausted', 'agotado'], ['sleepy', 'con sueño']],
    angry: [['mad', 'enojado'], ['upset', 'molesto']], hard: [['difficult', 'difícil'], ['tough', 'duro, difícil']], easy: [['simple', 'sencillo']], buy: [['purchase', 'comprar (más formal)']],
    help: [['assist', 'ayudar (más formal)']], job: [['work', 'trabajo'], ['position', 'puesto']], rich: [['wealthy', 'adinerado']], scared: [['afraid', 'asustado'], ['frightened', 'asustado']] };
  var ANTONIMOS = { big: 'small', small: 'big', happy: 'sad', sad: 'happy', good: 'bad', bad: 'good', fast: 'slow', slow: 'fast', hot: 'cold', cold: 'hot', old: 'new', new: 'old',
    young: 'old', tall: 'short', long: 'short', rich: 'poor', poor: 'rich', easy: 'difficult', difficult: 'easy', hard: 'easy', open: 'close', early: 'late', late: 'early',
    expensive: 'cheap', cheap: 'expensive', clean: 'dirty', dirty: 'clean', full: 'empty', empty: 'full', light: 'heavy', heavy: 'light', strong: 'weak', weak: 'strong',
    always: 'never', never: 'always', buy: 'sell', sell: 'buy', win: 'lose', lose: 'win', begin: 'end', start: 'finish', arrive: 'leave', remember: 'forget', forget: 'remember',
    love: 'hate', hate: 'love', up: 'down', down: 'up', in: 'out', true: 'false', right: 'wrong', safe: 'dangerous', quiet: 'loud', loud: 'quiet', friend: 'enemy' };
  var ES_EN_ADJ = { grande: 'big', pequeno: 'small', chico: 'small', feliz: 'happy', triste: 'sad', bueno: 'good', malo: 'bad', rapido: 'fast', lento: 'slow', caliente: 'hot',
    frio: 'cold', viejo: 'old', nuevo: 'new', joven: 'young', alto: 'tall', largo: 'long', rico: 'rich', pobre: 'poor', facil: 'easy', dificil: 'difficult', temprano: 'early',
    tarde: 'late', caro: 'expensive', barato: 'cheap', limpio: 'clean', sucio: 'dirty', lleno: 'full', vacio: 'empty', pesado: 'heavy', fuerte: 'strong', debil: 'weak',
    siempre: 'always', nunca: 'never', comprar: 'buy', vender: 'sell', ganar: 'win', perder: 'lose', recordar: 'remember', olvidar: 'forget', amar: 'love', odiar: 'hate',
    cansado: 'tired', enojado: 'angry', inteligente: 'smart', bonito: 'pretty', ayudar: 'help', empezar: 'begin', terminar: 'end', trabajo: 'job', asustado: 'scared' };
  var MODISMOS = { 'break a leg': ['¡mucha suerte! (se le dice a alguien antes de actuar o de una presentación)', 'Break a leg at your interview tomorrow!', '¡Mucha suerte en tu entrevista de mañana!'],
    'piece of cake': ['algo muy fácil, «pan comido»', 'The test was a piece of cake.', 'El examen fue pan comido.'],
    'under the weather': ['sentirse un poco enfermo o mal', "I'm feeling a bit under the weather today.", 'Hoy me siento un poco mal.'],
    'hit the books': ['ponerse a estudiar en serio', 'I have an exam on Monday, so I need to hit the books.', 'Tengo examen el lunes, así que tengo que ponerme a estudiar.'],
    'call it a day': ['terminar por hoy, dejar de trabajar en algo', "It's late. Let's call it a day.", 'Es tarde. Dejémoslo por hoy.'],
    'once in a blue moon': ['muy de vez en cuando, casi nunca', 'I eat fast food once in a blue moon.', 'Como comida rápida muy de vez en cuando.'],
    'cost an arm and a leg': ['costar muy caro, «costar un ojo de la cara»', 'That phone cost an arm and a leg.', 'Ese teléfono costó un ojo de la cara.'],
    'spill the beans': ['revelar un secreto, «soltar la sopa»', 'Come on, spill the beans! What happened?', '¡Vamos, suelta la sopa! ¿Qué pasó?'],
    'get cold feet': ['echarse para atrás por nervios antes de algo importante', 'He got cold feet before the wedding.', 'Le dio miedo y se echó para atrás antes de la boda.'],
    'its raining cats and dogs': ['está lloviendo muchísimo, «llueve a cántaros»', "Take an umbrella. It's raining cats and dogs.", 'Lleva paraguas. Está lloviendo a cántaros.'],
    'raining cats and dogs': ['lloviendo muchísimo, «a cántaros»', "It's raining cats and dogs.", 'Está lloviendo a cántaros.'],
    'the ball is in your court': ['ahora te toca decidir o actuar a ti', "I sent the offer. The ball is in your court now.", 'Ya mandé la oferta. Ahora te toca a ti.'],
    'better late than never': ['más vale tarde que nunca', 'You finished the course? Better late than never!', '¿Terminaste el curso? ¡Más vale tarde que nunca!'],
    'no pain no gain': ['sin esfuerzo no hay resultados', 'Keep practicing. No pain, no gain.', 'Sigue practicando. Sin esfuerzo no hay resultados.'],
    'its up to you': ['tú decides, depende de ti', "Pizza or tacos? It's up to you.", '¿Pizza o tacos? Tú decides.'] };
  var COLOQ_ES = { 'que onda': '¿Qué onda?', 'que pasa': '¿Qué pasa?', 'que tal': '¿Qué tal?', 'no manches': '¡No manches!', 'que padre': '¡Qué padre!', 'que chido': '¡Qué chido!', 'ni modo': 'Ni modo', 'que pena': '¡Qué pena!', 'buena onda': 'Buena onda', 'de nada': 'De nada', 'con permiso': 'Con permiso', 'buen provecho': '¡Buen provecho!' };
  var COLOQ = { 'que onda': ['What\'s up?', 'Es la forma más común e informal. También: «How\'s it going?»'], 'que pasa': ['What\'s up?', 'Informal. Si preguntas qué está pasando: «What\'s going on?»'],
    'que tal': ['How\'s it going?', 'También: «How are you doing?»'], 'no manches': ['No way!', 'Para sorpresa o incredulidad. También: «Are you kidding me?»'],
    'que padre': ['That\'s awesome!', 'También: «That\'s so cool!»'], 'que chido': ['That\'s cool!', 'También: «That\'s awesome!»'], 'ni modo': ['Oh well.', 'Cuando aceptas algo que no puedes cambiar. También: «It is what it is.»'],
    'que pena': ['What a shame!', 'Si es vergüenza propia: «How embarrassing!»'], 'buena onda': ['nice / cool', '«He\'s really nice.» (Es muy buena onda.)'],
    'de nada': ['You\'re welcome.', 'Informal: «No problem.» o «Sure.»'], 'con permiso': ['Excuse me.', 'Para pasar entre la gente o retirarte.'], 'buen provecho': ['Enjoy your meal!', 'No hay una frase fija tan común como en español.'] };
  var SITUACION = [
    [/\b(hotel|habitacion|cuarto|reserva(cion)?|hospedaje|check ?in)\b/, 'En un hotel puedes decir:', [['I have a reservation under the name Pérez.', 'Tengo una reservación a nombre de Pérez.'], ['Do you have a room available for tonight?', '¿Tienen una habitación disponible para esta noche?'], ['I\'d like a double room, please.', 'Quisiera una habitación doble, por favor.'], ['What time is check-out?', '¿A qué hora es la salida?']], 'articulo-problemas-hotel-ingles.html'],
    [/\b(restaurante|mesero|mesera|cuenta|ordenar|pedir (la )?comida|menu)\b/, 'En un restaurante puedes decir:', [['A table for two, please.', 'Una mesa para dos, por favor.'], ['Can I see the menu, please?', '¿Me puede traer el menú, por favor?'], ['I\'d like the chicken, please.', 'Quisiera el pollo, por favor.'], ['Can we have the check, please?', '¿Nos trae la cuenta, por favor?']], 'articulo-ingles-restaurante.html'],
    [/\b(aeropuerto|vuelo|avion|maleta|equipaje|migracion|aduana|pasaporte)\b/, 'En el aeropuerto puedes decir:', [['Where is the check-in counter?', '¿Dónde está el mostrador para documentar?'], ['I have one bag to check.', 'Tengo una maleta para documentar.'], ['Is this the gate for the flight to Miami?', '¿Esta es la puerta del vuelo a Miami?'], ['I\'m here on vacation.', 'Estoy aquí de vacaciones.']], null],
    [/\b(telefono|llamada|llamadas|celular)\b/, 'Al contestar el teléfono en el trabajo en inglés:', [['Good morning, [empresa], this is Ana speaking. How can I help you?', 'Buenos días, [empresa], habla Ana. ¿En qué le puedo ayudar?'], ['May I ask who\'s calling?', '¿De parte de quién?'], ['Could you hold, please?', '¿Puede esperar un momento, por favor?'], ['I\'ll put you through.', 'Le comunico (le paso la llamada).'], ['Could you repeat that, please?', '¿Podría repetirlo, por favor?'], ['Thank you for calling. Have a nice day.', 'Gracias por llamar. Que tenga buen día.']], 'articulo-ingles-llamadas-telefonicas-trabajo.html'],
    [/\b(correo|email|mail)\b/, 'En un correo formal en inglés:', [['Dear Ms. Smith,', 'Estimada Sra. Smith: (saludo)'], ['Dear Hiring Manager,', 'Estimado/a responsable de contratación: (si no sabes el nombre)'], ['I hope you are well.', 'Espero que se encuentre bien.'], ['Best regards,', 'Saludos cordiales, (despedida)'], ['Thank you for your time.', 'Gracias por su tiempo.']], null],
    [/\b(direccion|como llego|perdido|perdida|calle|ubicar|donde queda)\b/, 'Para pedir direcciones puedes decir:', [['Excuse me, how do I get to the train station?', 'Disculpe, ¿cómo llego a la estación de tren?'], ['Is it far from here?', '¿Está lejos de aquí?'], ['Can you show me on the map?', '¿Me lo puede mostrar en el mapa?']], null] ];
  // Palabras inglesas escritas «de oído» (8 dic 2026): solo las que no se confunden con una palabra española.
  var OIDO = { tuf: ['tough', 'difícil, duro'], taf: ['tough', 'difícil, duro'], inof: ['enough', 'suficiente'], inaf: ['enough', 'suficiente'], bicos: ['because', 'porque'], bicoz: ['because', 'porque'],
    jaus: ['house', 'casa'], gud: ['good', 'bueno'], laik: ['like', 'gustar; como'], guat: ['what', 'qué'], juat: ['what', 'qué'], wat: ['what', 'qué'], tenkiu: ['thank you', 'gracias'], tenkyu: ['thank you', 'gracias'],
    plis: ['please', 'por favor'], sori: ['sorry', 'perdón, lo siento'], beibi: ['baby', 'bebé'], bebi: ['baby', 'bebé'], ruf: ['rough', 'áspero; difícil'], uorc: ['work', 'trabajo; trabajar'], guork: ['work', 'trabajo; trabajar'],
    gorl: ['girl', 'chica'], guerl: ['girl', 'chica'], uater: ['water', 'agua'], guater: ['water', 'agua'], bleis: ['place', 'lugar'], frend: ['friend', 'amigo'], frends: ['friends', 'amigos'], tiket: ['ticket', 'boleto'], yu: ['you', 'tú, usted'] };
  // Frases de supervivencia muy comunes (8 dic 2026): «cómo digo que no entiendo», «necesito decir que llego tarde».
  // Claves sin acentos; la primera traducción es la más natural.
  var FRASES = { 'mi vuelo se retraso': ['My flight was delayed.', 'Si todavía no sale: «My flight is delayed.»'], 'mi vuelo esta retrasado': ['My flight is delayed.', ''], 'el vuelo se retraso': ['The flight was delayed.', ''],
    'ayer trabaje mucho': ['I worked a lot yesterday.', 'También: «I worked really hard yesterday.»'], 'hoy trabaje mucho': ['I worked a lot today.', ''], 'no entiendo': ["I don't understand.", 'Más amable: «Sorry, I don\'t understand.»'], 'no te entiendo': ["I don't understand you.", ''],
    'no hablo mucho ingles': ["I don't speak much English.", 'También: «My English isn\'t very good.»'], 'no hablo ingles': ["I don't speak English.", ''],
    'puede repetir': ['Could you repeat that, please?', 'Más corto: «Sorry?» o «Pardon?»'], 'repita por favor': ['Could you repeat that, please?', ''],
    'mas despacio': ['Could you speak more slowly, please?', ''], 'hable mas despacio': ['Could you speak more slowly, please?', ''],
    'llego tarde': ["I'm going to be late.", 'Si ya vas tarde: «I\'m running late.»'], 'voy a llegar tarde': ["I'm going to be late.", 'También: «I\'m running late.»'],
    'llegue tarde': ['I was late.', 'Para disculparte: «Sorry I\'m late.»'], 'perdon por llegar tarde': ["Sorry I'm late.", ''],
    'estoy perdido': ["I'm lost.", 'En femenino es igual: «I\'m lost.»'], 'estoy perdida': ["I'm lost.", ''], 'necesito ayuda': ['I need help.', 'Más amable: «Could you help me, please?»'],
    'donde esta el bano': ['Where is the bathroom?', 'En un lugar público también: «restroom». En Reino Unido: «toilet».'], 'cuanto cuesta': ['How much is it?', 'También: «How much does it cost?»'],
    'tengo una cita': ['I have an appointment.', 'Para una cita romántica: «I have a date.»'], 'estoy enfermo': ["I'm sick.", 'En Reino Unido: «I\'m ill.»'],
    'estoy enferma': ["I'm sick.", 'En Reino Unido: «I\'m ill.»'], 'no me siento bien': ["I don't feel well.", 'También: «I\'m not feeling well.»'],
    'no puedo ir a trabajar': ["I can't go to work.", 'Para avisar a tu jefe: «I won\'t be able to come to work today.»'], 'no puedo ir': ["I can't go.", ''], 'no puedo ir hoy': ["I can't go today.", ''],
    'necesito un dia libre': ['I need a day off.', 'Para pedirlo a tu jefe: «Could I take a day off on Friday?»'], 'necesito el dia libre': ['I need the day off.', ''],
    'espere un momento': ['Just a moment, please.', 'En el teléfono: «Please hold on a moment.»'], 'un momento por favor': ['One moment, please.', ''],
    'tengo fiebre': ['I have a fever.', ''], 'me duele la cabeza': ['I have a headache.', 'Literal sería «my head hurts», que también se usa.'], 'me duele el estomago': ['I have a stomachache.', 'También: «My stomach hurts.»'],
    'donde esta la salida': ['Where is the exit?', ''], 'a que hora abren': ['What time do you open?', ''], 'a que hora cierran': ['What time do you close?', ''],
    'cuanto cuesta esto': ['How much is this?', ''], 'donde esta la parada del autobus': ['Where is the bus stop?', 'En Reino Unido también: «the bus stop».'], 
    'no se': ["I don't know.", ''], 'no estoy de acuerdo': ["I don't agree.", 'También: «I disagree.» Más suave: «I\'m not sure I agree.»'], 'estoy de acuerdo': ['I agree.', ''], 'quiero la cuenta': ['Can I have the check, please?', 'En Reino Unido se dice «bill»: «Can I have the bill, please?»'], 'la cuenta por favor': ['The check, please.', 'En Reino Unido: «The bill, please.»'], 'me trae la cuenta': ['Can I have the check, please?', 'En Reino Unido: «Can I have the bill, please?»'], 'no hablo bien ingles': ["I don't speak English very well.", 'También: «My English isn\'t very good.»'], 'tengo una entrevista': ['I have an interview.', 'De trabajo: «I have a job interview.»'], 'no estoy seguro': ["I'm not sure.", ''], 'me puede ayudar': ['Could you help me, please?', ''] };
  // Sustantivo español → inglés con el diccionario (con plural). Devuelve null si no lo conoce: así no inventa.
  var PRESTADAS = /^(wifi|wi fi|internet|parking|email|software|laptop|router|hotel|taxi|bar|menu|pizza|sandwich|hamburger)$/;
  function sustEn(x) {
    var dic = root.RISO_DICCIONARIO; if (!dic || !x) return null;
    x = String(x).trim(); if (!/^[a-z]+( [a-z]+)?$/.test(x)) return null;
    if (PRESTADAS.test(x)) return x === 'wi fi' ? 'wifi' : x;   // «wifi», «internet»: ya son palabras inglesas (8 dic)
    var pl = false, cand = [x];
    if (/s$/.test(x)) { pl = true; cand.push(x.replace(/es$/, ''), x.replace(/s$/, '')); }
    for (var c = 0; c < cand.length; c++) for (var i = 0; i < dic.length; i++) if (dic[i][0] === cand[c]) {
      var en = String(dic[i][1]).split('|')[0].toLowerCase().replace(/^(to|the|a|an) /, '');
      if (!/^[a-z]+( [a-z]+)?$/.test(en)) return null;
      if (c > 0 || (pl && cand[c] !== x)) { var p = pluralDe(en.split(' ').pop()); en = en.replace(/[a-z]+$/, p ? p.p : en + 's'); }
      return en;
    }
    return null;
  }
  var ART_EN = function (w) { return /^[aeiou]/.test(w) ? 'an ' : 'a '; };
  var INCONT = /^(cash|money|water|information|advice|wifi|wi-fi|internet|furniture|luggage|baggage|homework|bread|milk|coffee|tea|rice|sugar|salt|music|news|work|traffic|weather|paper|food|time|parking|electricity|gas|insurance|help)$/;
  var esPlural = function (es) { return /s$/.test(es); };
  function compuesta(r) {
    var m, en;
    if ((m = /^(?:perdi|se me perdio|se me perdieron) (?:mi|mis|el|la|los|las) (?!vuelo|avion|tren|autobus|bus|camion|metro|clase|cita|oportunidad)(.+)$/.exec(r)) && (en = sustEn(m[1]))) return ['I lost my ' + en + '.', 'Si todavía lo estás buscando: «I can\'t find my ' + en + '.»'];
    if ((m = /^no encuentro (?:mi|mis|el|la|los|las) (.+)$/.exec(r)) && (en = sustEn(m[1]))) return ['I can\'t find my ' + en + '.', ''];
    if ((m = /^(?:tengo|tenemos) (?:un|una) (.+?)(?: (?:hoy|manana|el lunes|el martes|el miercoles|el jueves|el viernes))?$/.exec(r)) && (en = sustEn(m[1]))) {
      var cuando = /manana$/.test(r) ? ' tomorrow' : /hoy$/.test(r) ? ' today' : '';
      return ['I have ' + ART_EN(en) + en + cuando + '.', ''];
    }
    if ((m = /^(?:si )?(?:aceptan|reciben) (.+)$/.exec(r)) && (en = sustEn(m[1].replace(/^(?:pago con )/, '')))) {
      var ult = en.split(' ').pop(), incA = INCONT.test(ult), sg = en.replace(/s$/, '');
      var enp = incA || /s$/.test(en) ? en : en.replace(/[a-z]+$/, (pluralDe(ult) || { p: ult + 's' }).p);
      var pagar = ult === 'cash' ? 'Can I pay in cash?' : /^(dollar|euro|pound|peso|yen)$/.test(sg) ? 'Can I pay in ' + sg + 's?' : incA ? 'Can I pay with ' + en + '?' : 'Can I pay with ' + ART_EN(sg) + sg + '?';
      return ['Do you accept ' + enp + '?', 'También: «' + pagar + '»'];
    }
    if ((m = /^(?:si )?(?:hay|tienen) (.+)$/.exec(r)) && (en = sustEn(m[1]))) {
      var inc = INCONT.test(en.split(' ').pop()), pl = esPlural(m[1]) && !inc;
      var obj = inc || pl ? en : ART_EN(en) + en;
      return ['Do you have ' + obj + '?', 'O, si preguntas si existe en un lugar: «' + (pl ? 'Are there ' + en : 'Is there ' + obj) + ' here?»'];
    }
    return null;
  }
  function frase(n) {
    var r = n.replace(/^.*?\b(?:como (?:se )?(?:dice|digo|le digo|decir|puedo decir)|necesito decir|quiero decir|tengo que decir|como le explico(?: a alguien)?|como le aviso(?: a alguien)?|como se dice en ingles)\s+(?:a alguien\s+|a (?:mi|tu|su|un|una|el|la|los|las|mis|mis) [a-z]+\s+|al [a-z]+\s+|en ingles\s+)?(?:que\s+)?/, '');
    if (r === n) {   // «¿cómo pregunto dónde está el baño?»: la pregunta misma es la frase (8 dic)
      var mp = /^.*?\bcomo (?:pregunto|le pregunto|se pregunta|puedo preguntar)(?: a alguien)?\s+((?:donde|cuando|cuanto|cuanta|a que hora|que hora|por que|si) .+)$/.exec(n);
      if (!mp) return null; r = mp[1];
    }
    r = r.replace(/\s+en ingles$/, '').replace(/^(yo|ya)\s+/, '').trim();
    var una = function (x) {
      x = x.replace(/^(yo|ya|que)\s+/, '').trim();
      if (FRASES[x]) return x;
      var x2 = x.replace(/\s+(?:al trabajo|a la escuela|a clase|a la clase|a la oficina|a la reunion|a casa|hoy|manana|otra vez|de nuevo|un poco)$/, '');   // «llego tarde al trabajo» (8 dic)
      return FRASES[x2] ? x2 : null;
    };
    var k = una(r);
    if (k) return { clave: k, f: FRASES[k] };
    // Frase conocida + «con el/la/mi X»: «tengo una cita con el doctor» → «I have an appointment with the doctor.» (8 dic)
    var mcon = /^(.+?)\s+con (el|la|los|las|mi|mis|tu|tus|un|una) ([a-z]+(?: [a-z]+)?)$/.exec(r);
    if (mcon) {
      var kb = una(mcon[1]), base = kb ? FRASES[kb] : compuesta(mcon[1]), enc = base && sustEn(mcon[3]);   // base compuesta: «tengo una reunión con mi jefe» (R8)
      if (base && enc) {
        var DET = { el: 'the', la: 'the', los: 'the', las: 'the', mi: 'my', mis: 'my', tu: 'your', tus: 'your', un: 'a', una: 'a' };
        var det = DET[mcon[2]]; if (det === 'a' && /^[aeiou]/.test(enc)) det = 'an';
        return { clave: r, f: [base[0].replace(/[.!?]$/, '') + ' with ' + det + ' ' + enc + '.', base[1]] };
      }
    }
    var cmp = compuesta(r);   // «perdí mis llaves», «tengo una reunión», «¿aceptan tarjeta?» (8 dic): se arma con el diccionario
    if (cmp) return { clave: r, f: cmp };
    // Dos ideas unidas con «y» o «pero»: se traduce cada parte que conozco y se unen (8 dic 2026).
    var mu = /^(.+?)\s+(y|pero)\s+(.+)$/.exec(r);
    if (mu) {
      var a = una(mu[1]), b = una(mu[3]);
      if (a && b) {
        var ea = FRASES[a][0].replace(/[.!?]$/, ''), eb = FRASES[b][0].replace(/[.!?]$/, '');
        if (!/^I\b/.test(eb)) eb = eb.charAt(0).toLowerCase() + eb.slice(1);
        return { clave: a + ' ' + mu[2] + ' ' + b, f: [ea + (mu[2] === 'pero' ? ', but ' : ' and ') + eb + '.', 'Son dos frases unidas con «' + (mu[2] === 'pero' ? 'but' : 'and') + '». Cada parte también sirve sola.'] };
      }
    }
    return null;
  }
  // Palabras inglesas con un significado que engaña (8 dic 2026). Se usan solo si el libro del Profe Leo no tiene la palabra.
  var ENGANAN = { bank: ['banco (donde se guarda el dinero)', 'banco para sentarse', 'bench'], carpet: ['alfombra', 'carpeta', 'folder'], exit: ['salida', 'éxito', 'success'],
    sensible: ['sensato, razonable', 'sensible', 'sensitive'], realize: ['darse cuenta', 'realizar (hacer)', 'carry out'], assist: ['ayudar', 'asistir (ir a algo)', 'attend'],
    attend: ['asistir, ir a', 'atender (a un cliente)', 'serve / help'], parents: ['padres (papá y mamá)', 'parientes', 'relatives'], fabric: ['tela', 'fábrica', 'factory'],
    discussion: ['conversación, debate', 'discusión (pelea)', 'argument'], lecture: ['conferencia, clase', 'lectura', 'reading'], record: ['grabar / registro', 'recordar', 'remember'],
    constipated: ['estreñido', 'constipado (resfriado)', 'to have a cold'], success: ['éxito', 'suceso', 'event'], college: ['universidad', 'colegio (escuela)', 'school'] };
  // Plurales (8 dic 2026): irregulares conocidos y reglas de ortografía. Explica la regla, no solo la palabra.
  var PLUR_IRR = { child: 'children', man: 'men', woman: 'women', person: 'people', foot: 'feet', tooth: 'teeth', mouse: 'mice', goose: 'geese', ox: 'oxen',
    fish: 'fish', sheep: 'sheep', deer: 'deer', knife: 'knives', wife: 'wives', life: 'lives', leaf: 'leaves', half: 'halves', wolf: 'wolves', shelf: 'shelves', thief: 'thieves',
    potato: 'potatoes', tomato: 'tomatoes', hero: 'heroes', echo: 'echoes' };
  function pluralDe(w) {
    w = String(w || '').toLowerCase(); if (!/^[a-z]+$/.test(w)) return null;
    if (PLUR_IRR[w]) return { p: PLUR_IRR[w], regla: w === PLUR_IRR[w] ? 'Es igual en singular y en plural.' : 'Es un plural irregular: hay que aprenderlo de memoria.' };
    if (/[^aeiou]y$/.test(w)) return { p: w.slice(0, -1) + 'ies', regla: 'Si termina en consonante + y, la y cambia a -ies.' };
    if (/(s|x|z|ch|sh)$/.test(w)) return { p: w + 'es', regla: 'Si termina en s, x, z, ch o sh, se agrega -es.' };
    return { p: w + 's', regla: 'La mayoría de las palabras solo agregan -s.' };
  }
  // Phrasal verbs con un significado principal que el diccionario español→inglés no muestra primero (8 dic 2026).
  var PHRASAL_PRINC = { 'hang out': ['pasar el rato, salir con amigos', 'También significa «tender» (la ropa): hang out the laundry.', 'I like to hang out with my friends.', 'Me gusta pasar el rato con mis amigos.'],
    'pick up': ['recoger (a alguien o algo)', 'También: levantar algo del suelo, o aprender algo sin estudiarlo («pick up some English»).', 'I\'ll pick you up at 6.', 'Paso por ti a las 6.'],
    'get up': ['levantarse (de la cama)', null, 'I get up at 7.', 'Me levanto a las 7.'],
    'find out': ['averiguar, enterarse', null, 'I found out the truth.', 'Me enteré de la verdad.'],
    'run out of': ['quedarse sin algo', null, 'We ran out of milk.', 'Se nos acabó la leche.'],
    'look after': ['cuidar (a alguien)', null, 'She looks after her grandmother.', 'Ella cuida a su abuela.'],
    'take off': ['despegar (un avión) o quitarse (ropa)', null, 'The plane took off at noon.', 'El avión despegó al mediodía.'],
    'work out': ['hacer ejercicio', 'También: resolver o salir bien («it worked out»).', 'I work out every morning.', 'Hago ejercicio todas las mañanas.'],
    'look for': ['buscar', null, 'I\'m looking for my keys.', 'Estoy buscando mis llaves.', 'She is looking for a new job.', 'Ella está buscando un trabajo nuevo.'],
    'look at': ['mirar, ver (algo)', null, 'Look at this photo.', 'Mira esta foto.', 'He looked at the clock.', 'Él miró el reloj.'],
    'turn on': ['encender, prender', null, 'Can you turn on the light?', '¿Puedes prender la luz?', 'I turned on the TV.', 'Prendí la tele.'],
    'turn off': ['apagar', null, 'Please turn off your phone.', 'Por favor, apaga tu teléfono.', 'Don\'t forget to turn off the stove.', 'No olvides apagar la estufa.'],
    'put on': ['ponerse (ropa)', null, 'Put on your jacket. It\'s cold.', 'Ponte la chamarra. Hace frío.', 'She put on her shoes.', 'Ella se puso los zapatos.'],
    'come back': ['regresar, volver', null, 'I\'ll come back tomorrow.', 'Regreso mañana.', 'When did you come back?', '¿Cuándo regresaste?'],
    'call back': ['devolver la llamada', null, 'Can you call me back later?', '¿Me puedes devolver la llamada más tarde?', 'I\'ll call you back in five minutes.', 'Te devuelvo la llamada en cinco minutos.'],
    'check in': ['registrarse (en un hotel o en el aeropuerto)', null, 'We checked in at 3 p.m.', 'Nos registramos a las 3 p. m.', 'You can check in online.', 'Puedes registrarte en línea.'],
    'turn down': ['rechazar (una oferta) o bajar (el volumen)', null, 'She turned down the job offer.', 'Ella rechazó la oferta de trabajo.', 'Can you turn down the music?', '¿Puedes bajarle a la música?'],
    'put off': ['posponer, dejar para después', null, "Don't put off your homework.", 'No dejes la tarea para después.', 'They put off the meeting until Monday.', 'Pospusieron la reunión hasta el lunes.'],
    'get along': ['llevarse bien (con alguien)', null, 'I get along with my coworkers.', 'Me llevo bien con mis compañeros de trabajo.', 'Do you get along with your sister?', '¿Te llevas bien con tu hermana?'],
    'show up': ['llegar, presentarse (a un lugar)', null, "He didn't show up to the meeting.", 'No se presentó a la reunión.', 'She showed up late.', 'Llegó tarde.'],
    'set up': ['instalar, configurar u organizar', null, 'I set up my new phone.', 'Configuré mi teléfono nuevo.', "Let's set up a meeting.", 'Organicemos una reunión.'],
    'take care of': ['cuidar (a alguien) o encargarse (de algo)', null, 'I take care of my little brother.', 'Cuido a mi hermano menor.', "I'll take care of it.", 'Yo me encargo.'],
    'fill out': ['llenar (un formulario)', null, 'Please fill out this form.', 'Por favor, llene este formulario.', 'I filled out the application.', 'Llené la solicitud.'],
    'figure out': ['entender o resolver algo después de pensarlo', null, "I can't figure out this problem.", 'No logro resolver este problema.', 'She figured out how to fix the printer.', 'Ella descubrió cómo arreglar la impresora.'],
    'give up': ['rendirse o dejar (un hábito)', null, "Don't give up!", '¡No te rindas!', 'He gave up smoking last year.', 'Dejó de fumar el año pasado.'],
    'come up with': ['ocurrírsele algo, proponer (una idea o solución)', null, 'She came up with a great idea.', 'A ella se le ocurrió una gran idea.', 'We need to come up with a plan.', 'Tenemos que idear un plan.'],
    'get over': ['superar (una enfermedad, un problema o una pérdida)', null, 'It took me a week to get over the flu.', 'Tardé una semana en recuperarme de la gripe.', "You'll get over it.", 'Lo vas a superar.'],
    'break down': ['descomponerse (una máquina o un coche)', 'También: derrumbarse emocionalmente.', 'My car broke down on the highway.', 'Mi coche se descompuso en la autopista.', 'The elevator broke down again.', 'El elevador se descompuso otra vez.'],
    'look up': ['buscar (una palabra o un dato)', null, 'Look up the word in the dictionary.', 'Busca la palabra en el diccionario.', 'I looked up the address online.', 'Busqué la dirección en internet.'],
    'carry on': ['continuar, seguir', null, 'Carry on, please.', 'Continúe, por favor.', 'We carried on working after lunch.', 'Seguimos trabajando después del almuerzo.'] };
  // Letras que no se pronuncian (8 dic 2026): se agrega a la pronunciación del glosario.
  var MUDAS = { island: 's', knife: 'k', know: 'k', knee: 'k', knock: 'k', knowledge: 'k', write: 'w', wrong: 'w', wrist: 'w', answer: 'w', two: 'w', listen: 't', castle: 't', often: 't (casi siempre)',
    hour: 'h', honest: 'h', honor: 'h', wednesday: 'primera d', debt: 'b', doubt: 'b', climb: 'b', comb: 'b', thumb: 'b', lamb: 'b', psychology: 'p', receipt: 'p', half: 'l', walk: 'l', talk: 'l', could: 'l', would: 'l', should: 'l', calm: 'l', salmon: 'l', foreign: 'g', sign: 'g', design: 'g', night: 'gh', light: 'gh', daughter: 'gh', muscle: 'c', scissors: 'c', guitar: 'u', guess: 'u', build: 'u' };
  // «¿Cómo se pronuncia X?» (15 dic 2026): IPA de EE. UU. del CMU Pronouncing Dictionary (riso/tutor/pronunciacion.js,
  // generado por tools/tutor/generar_pronunciacion.py) para el vocabulario del sitio y palabras difíciles para hispanohablantes.
  // La aproximación en español solo existe donde el Profe Leo la escribió (artículo de pronunciación).
  function pronunciacion(w) {
    var P = root.RISO_PRONUNCIACION; w = String(w || '').toLowerCase().replace(/[¿?¡!.,"«»]/g, '').replace(/^(la palabra|el verbo|la frase)\s+/, '').trim();
    if (!P || !/^[a-z']{1,30}$/.test(w) || !P[w]) return null;
    var e = P[w], fuerte = e.i.indexOf('ˈ') >= 0;
    var t = '«' + w + '» se pronuncia ' + e.i + ' (inglés de Estados Unidos, en el alfabeto fonético internacional' + (fuerte ? '; la marca ˈ va antes de la sílaba fuerte' : '') + ').';
    if (e.a) t += ' Suena aproximadamente «' + e.a + '», como lo explica el Profe Leo.';
    var lm = letraMuda(w); if (lm) t += ' ' + lm;
    t += ' Tócale a «Escuchar» para oírla.';
    return { texto: t, tipo: 'pronunciacion', termino: w, ref: e.a ? 'articulo-pronunciacion-ingles.html' : null, refTexto: e.a ? 'Guía de pronunciación' : null };
  }
  // Sustantivos incontables mal pluralizados («informations», «advices»), 15 dic 2026. Solo las palabras que explica el
  // artículo del Profe Leo sobre contables e incontables (articulo-sustantivos-contables-incontables.html).
  var INCONTABLES = { informations: ['information', 'a piece of information'], advices: ['advice', 'a piece of advice'], furnitures: ['furniture', 'a piece of furniture'],
    moneys: ['money', ''], musics: ['music', ''], rices: ['rice', ''], waters: ['water', 'a glass of water'] };
  function incontable(q) {
    var n = norm(q), m = n.match(/\b(informations|advices|furnitures|moneys|musics|rices)\b/) || (/\b(se dice|esta bien|es correcto|plural)\b/.test(n) && n.match(/\b(waters)\b/));
    if (!m) return null;
    var e = INCONTABLES[m[1]];
    return { tipo: 'incontable', texto: 'En inglés «' + e[0] + '» es un sustantivo incontable: no lleva -s ni «a/an». Lo correcto es «' + e[0] + '», nunca «' + m[1] + '».' +
      (e[1] ? ' Para hablar de una sola, se dice «' + e[1] + '».' : ''), termino: e[0], ref: 'articulo-sustantivos-contables-incontables.html', refTexto: 'Contables e incontables' };
  }
  function letraMuda(w) { w = String(w || '').toLowerCase().trim(); var l = MUDAS[w]; return l ? 'Ojo: en «' + w + '» la ' + l + ' no se pronuncia.' : null; }
  // Contracciones (8 dic): «¿es mejor i am o i'm?», «¿es lo mismo don't que do not?».
  var CONTR_LARGA = { "i'm": 'i am', "you're": 'you are', "he's": 'he is', "she's": 'she is', "it's": 'it is', "we're": 'we are', "they're": 'they are',
    "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "isn't": 'is not', "aren't": 'are not', "can't": 'cannot', "won't": 'will not', "i'll": 'i will', "i've": 'i have' };
  var EJ_CONTR = { "i'm": ["I'm ready.", 'Estoy listo.'], "you're": ["You're right.", 'Tienes razón.'], "he's": ["He's my brother.", 'Él es mi hermano.'], "she's": ["She's at work.", 'Ella está en el trabajo.'],
    "it's": ["It's cold today.", 'Hoy hace frío.'], "we're": ["We're late.", 'Llegamos tarde.'], "they're": ["They're here.", 'Ya están aquí.'], "don't": ["Don't worry.", 'No te preocupes.'],
    "doesn't": ["She doesn't drink coffee.", 'Ella no toma café.'], "didn't": ["I didn't see it.", 'No lo vi.'], "isn't": ["It isn't easy.", 'No es fácil.'], "aren't": ["We aren't ready.", 'No estamos listos.'],
    "can't": ["I can't swim.", 'No sé nadar.'], "won't": ["I won't be late.", 'No voy a llegar tarde.'], "i'll": ["I'll call you.", 'Te llamo.'], "i've": ["I've finished.", 'Ya terminé.'] };
  function contraccion(q) {
    var t = String(q || '').toLowerCase().replace(/[’`´]/g, "'"), sinAp = t.replace(/'/g, '');
    for (var c in CONTR_LARGA) {
      var larga = CONTR_LARGA[c], corta = c.replace(/'/g, '');
      var tieneCorta = t.indexOf(c) >= 0 || new RegExp('\\b' + corta + '\\b').test(sinAp), tieneLarga = sinAp.indexOf(larga) >= 0;
      if (tieneCorta && tieneLarga && /\b(o|y|que|vs|mejor|mismo|igual|diferencia|correcto|bien)\b/.test(t))
        return { texto: '«' + c + '» es la contracción de «' + larga + '»: significan lo mismo y las dos son correctas. La contracción es lo normal al hablar y en mensajes; la forma completa se usa en textos formales o para dar énfasis (' + (/ not$/.test(larga) ? '«I do not agree.»' : '«I am sure!»') + ').', ej: EJ_CONTR[c] ? [EJ_CONTR[c]] : [], ref: 'articulo-contracciones-ingles.html', refTexto: 'Contracciones en inglés', tipo: 'contraccion' };
    }
    return null;
  }
  // Abreviaturas de chat (8 dic). Solo las de uso general y seguro.
  var SIGLAS = { bff: ['best friend forever', 'mejor amigo o amiga'], asap: ['as soon as possible', 'lo antes posible'], btw: ['by the way', 'por cierto'], lol: ['laughing out loud', 'me muero de risa (jaja)'],
    omg: ['oh my God', '¡Dios mío!'], fyi: ['for your information', 'para tu información'], idk: ["I don't know", 'no sé'], brb: ['be right back', 'ahorita vuelvo'], tbh: ['to be honest', 'para ser honesto'],
    imo: ['in my opinion', 'en mi opinión'], dm: ['direct message', 'mensaje directo'], eta: ['estimated time of arrival', 'hora estimada de llegada'], aka: ['also known as', 'también conocido como'], diy: ['do it yourself', 'hazlo tú mismo'], tbd: ['to be determined', 'por definir'] };
  function extras(q) {
    var sg0 = /^(?:que|q|k|ke)\s+(?:significa|quiere decir|es)\s+([a-z]{2,4})$|^significado de ([a-z]{2,4})$/.exec(norm(q));
    if (sg0 && SIGLAS[sg0[1] || sg0[2]]) { var sg1 = SIGLAS[sg0[1] || sg0[2]], ab = (sg0[1] || sg0[2]).toUpperCase(); return { texto: '«' + ab + '» es una abreviatura de «' + sg1[0] + '»: ' + sg1[1] + '. Se usa en mensajes y redes; en un correo formal es mejor escribirlo completo.', tipo: 'sigla', palabra: { en: sg1[0] } }; }
    var ct = contraccion(q); if (ct) return ct;
    var nc = norm(q);   // «contracciones de to be», «contracciones negativas», «contracciones en inglés» (16 dic 2026)
    if (/\bcontraccion(es)?\b/.test(nc) && nc.split(' ').length <= 8 && !/[«"']/.test(q)) {
      var G = [['to be', /\b(to be|ser|estar|am|is|are|verbo ser)\b/, "I'm, you're, he's, she's, it's, we're, they're; en negativo: I'm not, isn't, aren't"],
        ['have', /\b(have|has|haber|tener)\b/, "I've, you've, he's (he has), we've, they've; en negativo: haven't, hasn't"],
        ['will y would', /\b(will|would|futuro)\b/, "I'll, you'll, she'll (will) y I'd, you'd (would); en negativo: won't, wouldn't"],
        ['do', /\b(do|does|did|negativas?|negativo)\b/, "don't, doesn't, didn't; también can't, isn't, aren't, wasn't, weren't"]];
      var pedidas = G.filter(function (g) { return g[1].test(nc); }); if (!pedidas.length) pedidas = G;
      return { texto: 'Contracciones' + (pedidas.length === 1 ? ' con ' + pedidas[0][0] : ' más usadas') + ': ' + pedidas.map(function (g) { return (pedidas.length > 1 ? g[0] + ': ' : '') + g[2]; }).join('. ') + '. Son normales al hablar y en mensajes; en textos formales se usa más la forma completa.', ref: 'articulo-contracciones-ingles.html', refTexto: 'Guía de contracciones', tipo: 'contracciones' };
    }
    var npl = norm(q), mpl = /^(?:cual es el |como es el |como se dice el |el )?plural de ([a-z]+)$/.exec(npl);
    if (mpl) { var pl = pluralDe(mpl[1]); if (pl) return { texto: 'El plural de «' + mpl[1] + '» es «' + pl.p + '». ' + pl.regla, tipo: 'plural' }; }
    var mph = /^(?:que|q|k|ke)\s+(?:significa|quiere decir)\s+([a-z]+ [a-z]+(?: [a-z]+)?)$/.exec(npl);
    if (mph && PHRASAL_PRINC[mph[1]]) { var ph = PHRASAL_PRINC[mph[1]]; return { texto: '«' + mph[1] + '» significa ' + ph[0] + '.' + (ph[1] ? ' ' + ph[1] : ''), ej: [[ph[2], ph[3]]], tipo: 'phrasal', palabra: { en: mph[1] } }; }
    var mo = /^(?:que|q|k|ke)\s+(?:significa|signifika|sinifica|significado|quiere decir|es)\s+([a-z]+)$|^(?:significado de)\s+([a-z]+)$/.exec(norm(q).replace(/signifika/g, 'significa'));
    if (mo && OIDO[mo[1] || mo[2]]) { var oi = OIDO[mo[1] || mo[2]]; return { texto: '«' + (mo[1] || mo[2]) + '» no es una palabra en inglés, pero suena como «' + oi[0] + '». Si es esa, significa ' + oi[1] + '. Si quisiste decir otra, escríbeme la frase completa donde la viste o la escuchaste y la busco.', tipo: 'oido' }; }
    var n = norm(q).replace(/'/g, ''), m;
    var fe = /^(?:que |q |k )?(?:significa |es )?([a-z]+) (?:significa|es|quiere decir|seria|equivale a)\b/.exec(n);
    if (fe && ENGANAN[fe[1]] && !errorLibro(q)) { var g = ENGANAN[fe[1]]; return { texto: 'Ojo: «' + fe[1] + '» significa ' + g[0] + '. Para decir «' + g[1] + '» se usa «' + g[2] + '».', ej: [], tipo: 'falso_amigo' }; }
    var fr = frase(n.replace(/\bq\b/g, 'que'));
    if (fr) return { texto: 'Se dice «' + fr.f[0] + '»' + (/[.?!]$/.test(fr.f[0]) ? '' : '.') + (fr.f[1] ? ' ' + fr.f[1] : ''), ej: [], tipo: 'frase' };
    if (/\ben (?:el )?ingles (britanico|americano|de estados unidos|del reino unido|de inglaterra)$/.test(norm(q))) { var tv = traducir(q); if (tv) return tv; }
    // contracciones: «contracción de they are», «cómo se contrae do not», «forma corta de I am»
    if ((m = /\b(?:contraccion|forma corta|forma contraida|abreviacion|contraer|se contrae|contrae)\s*(?:de|del|para)?\s+([a-z]+ ?[a-z]*)$/.exec(n)) && CONTRAE[m[1].trim()]) {
      var full = m[1].trim(), c = CONTRAE[full];
      return { texto: 'La contracción de «' + full.replace(/^i /, 'I ') + '» es «' + c + '». Se usa muchísimo al hablar y en textos informales; en textos formales puedes escribir la forma completa.', ej: [], ref: 'articulo-contracciones-ingles.html', refTexto: 'Contracciones en inglés', tipo: 'contraccion' };
    }
    // sinónimos y antónimos (en inglés o en español)
    var pal = function (s) { s = s.replace(/^(la palabra |el |la )/, '').replace(/ en ingles$/, '').trim(); return SINONIMOS[s] || ANTONIMOS[s] ? s : ES_EN_ADJ[s] || null; };
    if ((m = /\b(?:sinonimos?|otra palabra|otras palabras)\s+(?:de|para|como)\s+(.+)$/.exec(n)) && pal(m[1]) && SINONIMOS[pal(m[1])]) {
      var w = pal(m[1]);
      return { texto: 'Sinónimos de «' + w + '»: ' + SINONIMOS[w].map(function (x) { return '«' + x[0] + '» (' + x[1] + ')'; }).join(', ') + '. Ojo: los sinónimos casi nunca son idénticos; cambia un poco el tono o el uso.', tipo: 'sinonimos' };
    }
    if ((m = /\b(?:lo contrario|el contrario|el opuesto|lo opuesto|antonimos?|contrario|opuesto)\s+(?:de|del|a)\s+(.+)$/.exec(n)) && pal(m[1]) && ANTONIMOS[pal(m[1])]) {
      var a = pal(m[1]);
      var esIn = m[1].replace(/^(la palabra |el |la )/, '').replace(/ en ingles$/, '').trim(); return { texto: 'Lo contrario de «' + a + '»' + (esIn !== a ? ' (' + esIn + ')' : '') + ' es «' + ANTONIMOS[a] + '».', tipo: 'antonimo' };
    }
    // modismos: «qué significa break a leg»
    var md = n.replace(/^(que significa|que quiere decir|que es|significado de|que es la expresion)\s+/, '').replace(/\s+en espanol$/, '').trim();
    if (md !== n && MODISMOS[md]) { var x = MODISMOS[md]; var mdT = md.replace(/^its /, "it's "); return { texto: '«' + mdT.charAt(0).toUpperCase() + mdT.slice(1) + '» es una expresión: significa ' + x[0] + '. No se traduce palabra por palabra.', ej: [[x[1], x[2]]], tipo: 'modismo' }; }
    // expresiones coloquiales en español: «cómo digo qué onda en inglés»
    if ((m = /\b(?:como (?:se )?(?:dice|digo|le digo)|como se dice)\s+(.+?)(?: en ingles)?$/.exec(n)) && COLOQ[m[1].trim()]) {
      var co = COLOQ[m[1].trim()];
      return { texto: '«' + COLOQ_ES[m[1].trim()] + '» en inglés se dice «' + co[0] + '»' + (/[.!?]$/.test(co[0]) ? ' ' : '. ') + co[1], tipo: 'coloquial' };
    }
    // situaciones de viaje: «cómo pido una habitación en un hotel»
    if (/\b(como (pido|digo|hago|me registro|reservo|pregunto|saludo|me despido|empiezo|termino|inicio|cierro|firmo|contesto|respondo|atiendo)|que (digo|le digo)|frases (para|en)|(frases|expresiones) (me sirven|que me sirvan|utiles)|que frases|para (contestar|atender|responder) (el|la|las|una|un)? ?(telefono|llamada|llamadas|celular))\b/.test(n)) {
      var CLAVE = [[/\bcuenta\b/, /check|bill/i], [/\bmenu\b/, /menu/i], [/\bmesa\b/, /table/i], [/\breserva/, /reservation/i], [/\bsalida|check ?out\b/, /check-out/i], [/\bmaleta|equipaje\b/, /bag/i], [/\bpuerta\b/, /gate/i], [/\blejos\b/, /far/i], [/\bmapa\b/, /map/i]];
      var priorizar = function (lst) { var c = CLAVE.filter(function (k) { return k[0].test(n); })[0]; if (!c) return lst; var a = lst.filter(function (x) { return c[1].test(x[0]); }); return a.concat(lst.filter(function (x) { return !c[1].test(x[0]); })); };
      for (var i = 0; i < SITUACION.length; i++) if (SITUACION[i][0].test(n)) { var s = SITUACION[i]; s = [s[0], s[1], priorizar(s[2]), s[3]]; return { texto: s[1], ej: s[2], ref: s[3], refTexto: s[3] ? 'Más frases útiles' : null, tipo: 'situacion' }; }
    }
    // «cómo digo que soy puntual», «que estoy disponible (el lunes)»: adjetivo del diccionario (8 dic 2026).
    if ((m = /\b(?:como (?:se )?(?:digo|dice|le digo)|necesito decir|quiero decir)\s+(?:a alguien\s+)?que (soy|estoy) (?:muy )?([a-z]+)(?: (el|la|los|este|esta|hoy|manana|lunes|martes|miercoles|jueves|viernes|sabado|domingo)[a-z ]*)?$/.exec(n)) && !/\b(entrevista|cv|curriculum)\b/.test(n)) {
      var dd = (root.RISO_DICCIONARIO || []).filter(function (r) { return r[0] === m[2]; })[0];
      if (dd) { var aj = String(dd[1]).split('|')[0].toLowerCase(), muy = /que (?:soy|estoy) muy /.test(n) ? 'very ' : '';
        // «soy estudiante», «soy enfermera»: con profesiones el inglés pide a/an (9 dic 2026).
        if (m[1] === 'soy' && !muy && PROFESIONES_EN.indexOf(aj) >= 0) return { texto: 'Se dice «I\'m ' + (/^[aeiou]/.test(aj) ? 'an ' : 'a ') + aj + '.» Ojo: en inglés la profesión o la ocupación lleva «a» o «an», aunque en español no se diga «un» ni «una».', tipo: 'frase', palabra: { en: 'I\'m ' + (/^[aeiou]/.test(aj) ? 'an ' : 'a ') + aj }, correcta: 'I\'m ' + (/^[aeiou]/.test(aj) ? 'an ' : 'a ') + aj + '.' };
        if (/^[a-z -]+$/.test(aj) && aj.split(' ').length <= 2) return { texto: 'Se dice «I\'m ' + muy + aj + '.»' + (muy ? ' «Muy» se dice «very» y va antes del adjetivo.' : '') + (m[1] === 'soy' ? ' Con «soy» y «estoy» se usa el mismo verbo en inglés: to be.' : '') + (m[3] ? (function () { var DIAS = { lunes: 'Monday', martes: 'Tuesday', miercoles: 'Wednesday', jueves: 'Thursday', viernes: 'Friday', sabado: 'Saturday', domingo: 'Sunday' }; var dm = /\b(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b/.exec(n); if (dm) return ' Con el día: «I\'m ' + aj + ' on ' + DIAS[dm[1]] + '.» (los días van con on).'; if (/\bhoy\b/.test(n)) return ' Con «hoy»: «I\'m ' + aj + ' today.»'; if (/\bmanana\b/.test(n)) return ' Con «mañana»: «I\'m ' + aj + ' tomorrow.»'; return ''; })() : ''), ej: [], tipo: 'frase' }; }
    }
    // «cómo digo que tengo hambre / sed / frío / sueño / miedo / prisa / razón»: en inglés se usa TO BE, no «have» (8 dic 2026).
    if ((m = /\b(?:como (?:se )?(?:digo|dice|le digo)|necesito decir|quiero decir|como se dice)\s+(?:a alguien\s+)?(?:que )?(?:yo )?(tengo|tienes|tiene|tenemos|tienen) (?:mucha |mucho |muchisima |muchisimo )?(hambre|sed|frio|calor|sueno|miedo|prisa|razon|suerte)\b/.exec(n))) {
      var TEN = { hambre: 'hungry', sed: 'thirsty', frio: 'cold', calor: 'hot', sueno: 'sleepy', miedo: 'scared', prisa: 'in a hurry', razon: 'right', suerte: 'lucky' };
      var SUJ = { tengo: ['I\'m', 'Tengo'], tienes: ['You\'re', 'Tienes'], tiene: ['He\'s / She\'s', 'Tiene'], tenemos: ['We\'re', 'Tenemos'], tienen: ['They\'re', 'Tienen'] };
      var mu = /\b(?:mucha|mucho|muchisima|muchisimo) /.test(n) ? 'very ' : '', en2 = TEN[m[2]], sj = SUJ[m[1]];
      var fr = sj[0] + ' ' + (m[2] === 'prisa' ? (mu ? 'in a big hurry' : 'in a hurry') : mu + en2) + '.', muEs = mu ? (/^(frio|calor|sueno|miedo)$/.test(m[2]) ? 'mucho ' : 'mucha ') : '';
      return { texto: 'Se dice «' + fr + '» En inglés no se «tiene» hambre o sed: se «es/está» (verbo to be + adjetivo). Por eso no se dice «I have hungry».', ej: [[fr, sj[1] + ' ' + muEs + m[2].replace('sueno', 'sueño').replace('frio', 'frío').replace('razon', 'razón') + '.']], tipo: 'frase' };
    }
    // entrevista: «cómo digo en una entrevista que soy responsable»
    if ((m = /\b(?:entrevista|trabajo|cv|curriculum)\b.*\bque soy (?:muy |una persona |alguien )?([a-z]+)$/.exec(n))) {
      var d = (root.RISO_DICCIONARIO || []).filter(function (r) { return r[0] === m[1]; })[0];
      if (d) { var adj = String(d[1]).split('|')[0].toLowerCase();
        return { texto: 'En una entrevista suena natural: «I\'m a very ' + adj + ' person.» Mejor aún si das un ejemplo concreto después.', ej: [['I\'m a very ' + adj + ' person.', 'Soy una persona muy ' + m[1] + '.']], ref: 'articulo-entrevista-trabajo-ingles.html', refTexto: 'Inglés para entrevistas de trabajo', tipo: 'entrevista'}; }
    }
    return null;
  }

  // «dame un ejemplo» después de un verbo o una palabra (8 dic 2026): busca una frase REAL del diccionario que use alguna de
  // sus formas (go, went, gone, going, goes). Nunca inventa frases.
  function ejemploDe(en, K, usadas) {
    en = String(en || '').toLowerCase(); if (!/^[a-z]+( [a-z]+)?$/.test(en)) return null;
    // Phrasal verb («look for»): las formas se aplican al verbo y se conserva la partícula («looking for», «looked for»).
    var par = en.split(' '), base = par[0], cola = par[1] ? ' ' + par[1] : '';
    var formas = [base, base + 's', base + 'es', base + 'ed', base + 'd', base + 'ing', base.replace(/e$/, '') + 'ing'];
    var vb = K && K.verbos ? K.verbos.filter(function (f) { return f[0] === base; })[0] : null;
    if (vb) [vb[1], vb[2]].forEach(function (x) { String(x || '').split(' / ').forEach(function (y) { if (y) formas.push(y.toLowerCase()); }); });
    formas = formas.map(function (f) { return f + cola; });
    var re = new RegExp('\\b(' + formas.map(function (f) { return f.replace(/[^a-z ]/g, ''); }).filter(Boolean).join('|') + ')\\b', 'i');
    var dic = root.RISO_DICCIONARIO || [];
    for (var i = 0; i < dic.length; i++) { var ex = dic[i][3] || []; for (var j = 0; j < ex.length; j++) if (ex[j] && re.test(ex[j][0]) && !(usadas && usadas.indexOf(ex[j][0]) >= 0)) return ex[j]; }
    // Los phrasal verbs principales tienen su propio ejemplo.
    var phx = PHRASAL_PRINC[en]; if (phx) for (var pi = 2; pi + 1 < phx.length; pi += 2) if (!(usadas && usadas.indexOf(phx[pi]) >= 0)) return [phx[pi], phx[pi + 1]];
    // También los ejemplos del glosario y de las preguntas frecuentes del Profe Leo (8 dic 2026).
    var libre = function (e) { return e && e[0] && re.test(e[0]) && !(usadas && usadas.indexOf(e[0]) >= 0); };
    var gl = (K && K.glosario) || [];
    for (var g = 0; g < gl.length; g++) if (Array.isArray(gl[g].ej) && libre(gl[g].ej)) return [gl[g].ej[0], gl[g].ej[1]];
    var fq = (K && K.faq) || [];
    for (var q = 0; q < fq.length; q++) { var fe = fq[q].ej || []; for (var z = 0; z < fe.length; z++) { var e2 = Array.isArray(fe[z]) ? fe[z] : (fe[z] && fe[z].en ? [fe[z].en, fe[z].es] : null); if (libre(e2)) return e2; } }
    // Y los ejemplos de los ejercicios y explicaciones de la academia (riso/tutor/ejemplos.js, generado desde data.js).
    var EJ = root.RISO_EJEMPLOS || [];
    for (var y = 0; y < EJ.length; y++) if (libre(EJ[y])) return EJ[y];
    return null;
  }

  function nucleo(q) {
    var ext = extras(q); if (ext) { ext.ej = ext.ej || []; return ext; }
    var n = norm(q);
    for (var i = 0; i < NUCLEO.length; i++) {
      var x = NUCLEO[i];
      if (x.re.test(n) && x.pide.test(n) && !(x.no && x.no.test(n))) return { texto: x.texto, ej: [x.ej], ref: x.ref, refTexto: x.refTexto, tipo: 'nucleo', tema: x.tema || null };
    }
    return null;
  }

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
    var links = [], extra = '';
    if (ingles) {
      // 15 dic 2026 (Leo): un solo asistente, Riso AI. Sin IA en esta parte, reconoce el límite con amabilidad y, sin
      // insistir, cuenta qué más puede hacer con inteligencia artificial. Nunca promete respuestas infalibles.
      var base = opts.texto || 'Por ahora no tengo una respuesta precisa para esa pregunta. ¡Sigo aprendiendo!';
      if (guia && guia.u) links.push({ label: guia.t ? guia.t : 'Ver la guía', href: guia.u });
      if (opts.practica) links.push(opts.practica);
      if (plan === 'miembro') {
        extra = opts.iaDisponible === false ? ' Hoy ya usaste tus respuestas con inteligencia artificial; mañana se renuevan.'
          : ' Como miembro, puedes preguntármela con mis capacidades de inteligencia artificial en «Pregúntale a Riso AI», en tu Inicio.';
        if (opts.iaDisponible !== false) links.push({ label: 'Pregúntale a Riso AI', href: 'miembros.html?riso=1' });
      } else {
        if (opts.ofrecerMembresia !== false) extra = ' Con tu membresía de Inglés con Leo, puedes acceder a todas mis capacidades de inteligencia artificial para resolver dudas más avanzadas y recibir explicaciones personalizadas.';
        if (!opts.practica) links.push({ label: plan === 'visitante' ? 'Practicar gratis' : 'Practicar', href: 'practica.html' });
        links.push({ label: 'Descubre todo lo que puedo hacer', to: 'leoAi' });
      }
      return { texto: base + extra, links: links.slice(0, 3), soporte: false };
    }
    var baseA = NO_SE[cuenta++ % NO_SE.length];
    if (guia && guia.u) { extra = ' Te dejo la guía que más se acerca a tu pregunta.'; links.push({ label: guia.t ? guia.t : 'Ver la guía', href: guia.u }); }
    if (plan === 'visitante') {
      extra += ' Si quieres, puedes practicar gratis, ver los cursos o escribirle al equipo de Soporte.';
      links.push({ label: 'Practicar gratis', href: 'practica.html' }, { label: 'Ver los cursos', href: 'academia-de-ingles.html' });
    } else if (plan === 'gratis') {
      extra += ' Puedes seguir con tu práctica o con tus cursos gratis, o escribirle al equipo de Soporte.';
      links.push({ label: 'Practicar', href: 'practica.html' }, { label: 'Mis cursos', href: 'academia.html' });
    } else {
      extra += ' Puedes revisar las guías de Aprende inglés o escribirle al equipo de Soporte.';
      links.push({ label: 'Aprende inglés', href: 'articulos.html' });
    }
    return { texto: baseA + extra, links: links.slice(0, 3), soporte: true };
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


  // ---------- 4y. Respuestas escritas por el Profe Leo (riso/riso-leo.js, que sale de tools/tutor/respuestas-leo.txt) ----------
  // Son la palabra del Profe Leo: si una coincide bien, gana sobre todo lo demás (después de la seguridad).
  var VACIAS_L = ' que como cual el la los las un una unos unas de del en y o a al es se me mi tu lo le por para con hay puedo quiero necesito tengo tienen ustedes riso hola oye favor ';
  function tokL(s) { return norm(s).split(' ').filter(function (t) { return t.length > 1 && VACIAS_L.indexOf(' ' + t + ' ') < 0; }).map(function (t) { return t.length > 4 ? t.replace(/(es|s)$/, '') : t; }); }
  function igualL(a, b) { return a === b || (a.length >= 5 && b.length >= 5 && dist(a, b, 1) <= 1); }
  var PIDE_TRAD_L = /^(como se dice|como digo|como le digo|como se escribe|que significa|que quiere decir|traduce|traduceme|how do you say)\b/;
  function respuestaLeo(q, plan) {
    var L = root.RISO_LEO; if (!L || !L.length) return null;
    var n = norm(q); if (!n || PIDE_TRAD_L.test(n)) return null;
    var qt = tokL(q), qn = ' ' + n + ' '; if (!qt.length) return null;
    var mejor = null, ms = 0;
    L.forEach(function (e) {
      if (e[3] && e[3].length && e[3].indexOf(plan || 'visitante') < 0) return;   // respuesta solo para ciertas cuentas
      e[0].forEach(function (p) {
        var pt = tokL(p), s = 0; if (!pt.length) return;
        if (pt.length >= 2 && qn.indexOf(' ' + norm(p) + ' ') >= 0 && qt.length <= pt.length + 1) s = 3 + pt.length / 100;   // 15 dic 2026: entre dos frases exactas gana la más específica (la más larga)   // la frase de Leo casi sola, no dentro de otra pregunta   // la frase de Leo, tal cual, dentro de la pregunta
        else {
          // Una comparación («during y for») solo vale si el alumno nombró las DOS palabras: con una sola es otra pregunta (22 dic 2026).
          var par = /(?:entre|uso|usa|^) ?([a-z']+) (?:y|o) (?:cuando )?(?:uso |usa )?([a-z']+)$/.exec(norm(p)); if (par && (qn.indexOf(' ' + par[1] + ' ') < 0 || qn.indexOf(' ' + par[2] + ' ') < 0)) return;
          var hit = pt.filter(function (t) { return qt.some(function (x) { return igualL(x, t); }); }).length;
          var cubre = hit / pt.length, sobra = qt.filter(function (x) { return pt.some(function (t) { return igualL(x, t); }); }).length / qt.length;
          if (cubre >= 0.8 && sobra >= 0.6) s = cubre + sobra;   // está casi toda la pregunta de Leo y la del alumno no habla de otra cosa
        }
        if (s > ms) { ms = s; mejor = e; }
      });
    });
    if (!mejor) return null;
    // La respuesta de Leo se queda; el recurso exacto, si lo hay, va primero (23 dic 2026).
    var rx = recurso(q, plan), ls = (mejor[2] || []).slice();
    if (rx) ls = rx.links.concat(ls.filter(function (l) { return !rx.links.some(function (x) { return x.href === l.href; }); })).slice(0, 4);
    return { texto: mejor[1], links: ls };
  }

  // ---------- 4z. El mapa de Inglés con Leo (riso/riso-mapa.js): todos los enlaces juntos y «llévame a...» ----------
  var PIDE_MAPA = /\b(todos los (links|enlaces|recursos|articulos)|todas las (paginas|secciones|guias|clases|lecciones)|mapa del sitio|mapa de la (pagina|academia|web)|mapa del (sitio|curso)|^mapa$|todo lo que (hay|tienen|ofrecen|tiene)|que (secciones|paginas|cosas) (hay|tiene|tienen)|ver todo|mostrar todo|muestrame todo|ensename todo|^indice$|indice del sitio|directorio|(lista|listado) de (links|enlaces|paginas|guias|articulos|clases)|los links|los enlaces|todo el sitio|toda la pagina|toda la academia|todo lo del sitio)\b/;
  var GRUPO_PAL = [['academia', /\b(curso|cursos|academia)\b/], ['trabajo', /\b(trabajo|entrevista|entrevistas|laboral|oficina)\b/], ['viajar', /\b(viaje|viajes|viajar|turismo)\b/],
    ['examenes', /\b(examen|examenes|toefl|ielts|toeic|cambridge)\b/], ['gramatica', /\bgramatica\b/], ['vocabulario', /\b(vocabulario|pronunciacion|conversacion)\b/], ['practicar', /\b(practicar|practica|ejercicios)\b/]];
  var PIDE_IR = /^(?:(?:oye|hola|riso|disculpa|por favor|ayudame)\s+)*(?:llevame(?: a| al| hasta)?|quiero ir(?: a| al)|ir a|ir al|abre(?:me)?|abrir|donde (?:esta|estan|encuentro|consigo|veo|hay|queda|puedo ver|puedo encontrar)|en donde (?:esta|estan|encuentro)|(?:dame|pasame|mandame|me das|me pasas|comparteme|enviame|me mandas)(?: el| los)? (?:link|links|enlace|enlaces|url)|(?:link|enlace|url)|busco(?: el| la| los| las)? (?:link|enlace|pagina|seccion|guia|articulo|clase|curso))\s+(?:(?:de|del|para|a|al|sobre)\s+)?(.+)$/;
  var VACIAS_M = ' que como cual cuando donde por para con sin del las los una uno unos unas el la lo le se es son esta estan mi tu su en de y o a al un ingles english hay pagina paginas seccion secciones link links enlace enlaces guia guias articulo articulos clase clases sobre tema temas quiero ver todo toda ';
  function tokM(s) { return norm(s).split(' ').filter(function (t) { return t.length > 1 && VACIAS_M.indexOf(' ' + t + ' ') < 0; }).map(function (t) { return t.length > 4 ? t.replace(/(es|s)$/, '') : t; }); }
  function igualM(a, b) { if (/^condicional/.test(a) !== /^condicional/.test(b) && /^condic/.test(a) && /^condic/.test(b)) return false;   // «condicionales» no son los términos y condiciones
    return a === b || (a.length >= 6 && b.length >= 6 && (a.slice(0, 6) === b.slice(0, 6) && Math.abs(a.length - b.length) <= 3 || dist(a, b, 1) <= 1)); }
  var cacheMapa = {};
  function docsMapa(plan) {
    var M = root.RISO_MAPA; if (!M) return [];
    plan = plan || 'visitante';
    if (cacheMapa[plan]) return cacheMapa[plan];
    var miembro = plan === 'miembro', docs = [];
    M.paginas.forEach(function (p) {
      if (p[5] && !miembro) return;                       // páginas de miembros: nunca a quien no lo es
      if (miembro && p[0] === 'practica.html') return;     // el miembro practica en su propia sección
      var t = p[2];
      if (p[0] === 'miembros.html' && plan !== 'visitante') t = 'Tu panel de miembros';
      docs.push({ u: p[0], g: p[1], t: t, d: p[3], k: p[4] });
    });
    if (plan === 'visitante') {
      docs.push({ u: 'miembros.html', g: 'academia', t: 'Crea tu cuenta gratis: TO BE y Pasado simple completos', d: '', k: 'cuenta gratis cursos gratis to be pasado simple', ex: 1 });
      M.cursos.forEach(function (c) { docs.push({ u: 'academia-de-ingles.html', g: 'academia', t: 'Curso ' + c[1], d: c[2], k: 'curso ' + c[0].replace(/-/g, ' '), nota: c[3] ? 'gratis con cuenta' : 'membresía', oculto: 1 }); });
    } else {
      M.cursos.forEach(function (c) { docs.push({ u: 'academia.html#/curso/' + c[0], g: 'academia', t: 'Curso ' + c[1], d: c[2], k: 'curso ' + c[0].replace(/-/g, ' '), nota: miembro ? '' : (c[3] ? 'gratis con tu cuenta' : 'membresía') }); });
    }
    // Índice para buscar: palabras del título (valen doble), descripción, palabras clave y la dirección.
    var df = {};
    docs.forEach(function (d) {
      d.tt = tokM(d.t); d.tk = d.tt.concat(tokM(d.k + ' ' + d.u.replace(/\.html.*$/, '').replace(/[-/#]/g, ' '))); d.td = tokM(d.d); d.tok = d.tk.concat(d.td);
      d.tok.filter(function (t, i, a) { return a.indexOf(t) === i; }).forEach(function (t) { df[t] = (df[t] || 0) + 1; });
    });
    docs.df = df; docs.N = docs.length;
    return (cacheMapa[plan] = docs);
  }
  function buscarPaginas(q, plan, min, max) {
    var docs = docsMapa(plan); if (!docs.length) return [];
    var qt = tokM(q).filter(function (t, i, a) { return a.indexOf(t) === i; }); if (!qt.length) return [];
    function idf(t) { var c = 0; Object.keys(docs.df).forEach(function (k) { if (igualM(t, k) && docs.df[k] > c) c = docs.df[k]; }); return Math.log(1 + docs.N / (c || 0.5)); }
    var pesos = qt.map(idf), total = pesos.reduce(function (a, b) { return a + b; }, 0);
    var res = docs.map(function (d) {
      var s = 0, ti = 0;
      qt.forEach(function (t, i) {
        if (d.tk.some(function (x) { return igualM(t, x); })) s += pesos[i];
        else if (d.td.some(function (x) { return igualM(t, x); })) s += pesos[i] * 0.5;   // la descripción cuenta, pero menos
        if (d.tt.some(function (x) { return igualM(t, x); })) ti++;
      });
      return { d: d, s: s / total + ti * 0.04 };
    }).filter(function (x) { return x.s >= (min || 0.6); }).sort(function (a, b) { return b.s - a.s; });
    var vistos = {}, out = [];
    res.forEach(function (x) { if (out.length < (max || 3) && !vistos[x.d.u] && (!out.length || x.s >= res[0].s - 0.35)) { vistos[x.d.u] = 1; out.push(x.d); } });
    return out;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mapaHtml(plan, solo) {
    var M = root.RISO_MAPA, docs = docsMapa(plan), h = '';
    M.grupos.forEach(function (g) {
      if (solo && g[0] !== solo) return;
      var ps = docs.filter(function (d) { return d.g === g[0] && !d.oculto; });
      if (!ps.length) return;
      h += '<details class="riso-mapa-g"' + (solo ? ' open' : '') + '><summary>' + g[1] + ' ' + esc(g[2]) + ' <span class="riso-mapa-n">' + ps.length + '</span></summary><ul>' +
        ps.map(function (d) { return '<li><a href="/' + esc(d.u) + '">' + esc(d.t) + '</a>' + (d.nota ? ' <small>(' + esc(d.nota) + ')</small>' : '') + '</li>'; }).join('') + '</ul></details>';
    });
    return h;
  }
  // ---------- 4y. El recurso exacto (23 dic 2026): preguntas que piden una página concreta del sitio y antes recibían la general ----------
  // [pregunta, no si..., texto, enlaces para todos, enlaces propios del miembro]. Los enlaces son páginas publicadas (lo comprueba
  // tools/tests/riso-conecta64.js); las de solo miembros van en la última columna, nunca a quien no lo es.
  var E_ = function (l, h) { return { label: l, href: h }; };
  var RECURSOS = [
    [/\btest rapido\b|\b(test|prueba|examen) (corto|corta|de (5|cinco) preguntas)\b/, null, 'Sí: el test rápido tiene 5 preguntas y te dice por dónde empezar. Si quieres un resultado más completo, está el test de nivel.', [E_('Test rápido de 5 preguntas', 'test-rapido.html'), E_('Test de nivel de inglés', 'test-de-nivel-de-ingles.html')]],
    [/\b(que (significa|es|quiere decir)( ser| tener| el)?( nivel)?|que nivel es|nivel|niveles) (a1|a2|b1|b2|c1|c2)\b(?!.*\b(examen|practica|practicar|test|ejercicios)\b)/, /\bexamen|test|prueba|practic|ejercicio|curso|soy|tengo\b/, 'A1, A2, B1, B2, C1 y C2 son los niveles del marco europeo, del más básico al más avanzado. En esta guía ves qué puedes hacer en cada uno, y con el test sabes cuál es el tuyo.', [E_('Niveles de inglés A1 a C1', 'articulo-niveles-de-ingles.html'), E_('Test de nivel de inglés', 'test-de-nivel-de-ingles.html')]],
    [/\b(examen|prueba|test|simulacro)\b.*\bb1\b|\bb1\b.*\b(examen|prueba|test|simulacro)\b|\bb1 preliminary\b/, null, 'Este examen B1 es gratis: 20 preguntas con respuestas explicadas.', [E_('Examen de inglés B1 gratis', 'examen-ingles-b1.html')], [E_('Práctica Cambridge (B1, B2, C1)', 'cambridge.html')]],
    [/\b(practica|practicar|preparar|prepararme|preparo|preparacion|ejercicios|estudiar|simulacro)\b.*\btoeic\b/, null, 'Para el TOEIC empieza por la guía: cómo es el examen y cómo prepararte. Los miembros tienen además su práctica.', [E_('Guía del examen TOEIC', 'articulo-examen-toeic.html')], [E_('Práctica TOEIC', 'toeic.html')]],
    [/\b(practica|practicar|preparar|prepararme|preparo|preparacion|ejercicios|estudiar|simulacro)\b.*\btoefl\b/, null, 'Para el TOEFL empieza por la guía: cómo es el examen y cómo prepararte. Los miembros tienen además su práctica.', [E_('Guía del examen TOEFL', 'articulo-examen-toefl.html')], [E_('Práctica TOEFL', 'toefl.html')]],
    [/\b(practica|practicar|preparar|prepararme|preparo|preparacion|ejercicios|estudiar|simulacro)\b.*\bielts\b/, null, 'Para el IELTS empieza por la guía: cómo es el examen y cómo prepararte. Los miembros tienen además su práctica.', [E_('Guía del examen IELTS', 'articulo-examen-ielts.html')], [E_('Práctica IELTS', 'ielts.html')]],
    [/\b(simulacro|prueba|examen|test)\b.*\bcall center\b/, /\bentrevista\b/, 'Puedes hacer un simulacro gratis con las tareas de esas pruebas, y en la guía ves cómo son por dentro.', [E_('Simulacro de prueba para call center', 'simulacro-prueba-ingles-call-center.html'), E_('Cómo es el examen de inglés de un call center', 'articulo-examen-ingles-call-center.html')]],
    [/\b(examen|test|prueba) (de ingles )?(para (el |un )?|de |en el )(trabajo|empleo|oficina)\b|\b(examen|test|prueba) de ingles (laboral|para trabajar)\b/, null, 'Este examen es gratis y sin registro: 20 preguntas de entrevista, correos, llamadas, reuniones y oficina, con las respuestas explicadas.', [E_('Examen de inglés para trabajo', 'examen-ingles-para-trabajo.html')]],
    [/\bentrevista\b.*\b(programador|programadora|desarrollador|desarrolladora|developer|software|sistemas|it)\b|\b(programador|programadora|desarrollador|desarrolladora|developer)\b.*\bentrevista\b/, null, 'Para una entrevista de programador hay una guía propia, con las preguntas que más se repiten y cómo contestarlas.', [E_('Entrevista de programador en inglés', 'articulo-entrevista-programador-ingles.html')]],
    [/\bentrevista\b.*\b(ventas|vendedor|vendedora)\b|\b(vendedor|vendedora)\b.*\bentrevista\b/, null, 'Para una entrevista de ventas hay una guía propia, con las preguntas que más se repiten y cómo contestarlas.', [E_('Entrevista de ventas en inglés', 'articulo-entrevista-ventas-ingles.html')]],
    [/\bentrevista\b.*\b(servicio al cliente|atencion al cliente|customer service)\b/, null, 'Para una entrevista de servicio al cliente hay una guía propia, con las preguntas que más se repiten y cómo contestarlas.', [E_('Entrevista de servicio al cliente', 'articulo-entrevista-servicio-cliente-ingles.html')]],
    [/\b(crucero|cruceros|cruise)\b/, /\b(de vacaciones|significa)\b/, 'Para trabajar en cruceros hay una guía con el inglés de a bordo.', [E_('Inglés para trabajar en cruceros', 'ingles-para-trabajar-en-cruceros.html')]],
    [/\b(soy|trabajo|trabajar|empleo|ingles|frases|vocabulario)\b.*\b(cocina|cocinero|cocinera|chef|ayudante de cocina)\b/, null, 'Para trabajar en una cocina hay una guía con lo que se dice y se escucha ahí.', [E_('Inglés para cocina', 'ingles-para-cocina.html')]],
    [/\b(atiendo|atender|contesto|contestar|respondo|recibo|hago|hacer|tomo)\b.*\b(llamadas|telefono)\b.*\b(trabajo|oficina|empresa|clientes)\b|\bllamadas (de trabajo|telefonicas|laborales)\b/, /\bcall center\b/, 'Para las llamadas del trabajo hay una guía con las frases para contestar, transferir, pedir que repitan y tomar un mensaje.', [E_('Llamadas telefónicas en el trabajo', 'articulo-ingles-llamadas-telefonicas-trabajo.html'), E_('Inglés para atención al cliente', 'articulo-ingles-atencion-cliente.html')]],
    [/\b(problema|problemas|queja|quejarme|quejo|no sirve|no funciona|no hay|esta sucia|sucio|roto|rota)\b.*\b(hotel|habitacion)\b|\b(hotel|habitacion)\b.*\b(problema|problemas|queja|no sirve|no funciona|no hay|esta sucia|sucio|roto|rota)\b/, /\b(trabajo en|recepcionista)\b/, 'En esta guía están las frases para avisar de un problema en el hotel (aire, ducha, llave, ruido) y pedir que lo resuelvan.', [E_('Problemas en el hotel en inglés', 'articulo-problemas-hotel-ingles.html')]],
    [/\b(sonido|sonidos|fonetica|fonemas)\b.*\b(ingles|tabla|practic\w*|vocales)\b|\b(tabla|practic\w*|vocales|estudi\w*|aprend\w*)\b.*\b(sonidos|fonetica|fonemas)\b/, /\b(no (se )?(escucha|oye|suena|funciona|carga|hay)|sin sonido|problema|falla)\b/, 'Para los sonidos del inglés empieza por la guía de pronunciación: los que no existen en español y cómo hacerlos.', [E_('Pronunciación en inglés', 'articulo-pronunciacion-ingles.html'), E_('Letras mudas', 'articulo-letras-mudas-ingles.html')]],
    [/\b(para imprimir|imprimir|imprimible|imprimibles|hojas de (trabajo|ejercicios)|worksheets?|materiales?( gratis| en pdf| pdf)|pdf (gratis|de verbos|de ejercicios))\b/, /\b(libro|constancia|certificado|recibo|factura)\b|\b(como se dice|significa)\b/, 'Sí: hay hojas en PDF para imprimir gratis, con errores comunes, verbos irregulares y la guía de entrevista.', [E_('Material para imprimir (PDF)', 'materiales.html')]],
    [/\bletras? [a-z]\b.*\b(ingles|pronuncia|suena|deletre\w*|llama|dice|abecedario|alfabeto)\b|\b(pronuncia|pronuncio|pronunciar|suena|llama|dice) la letra [a-z]\b/, /\b(muda|mudas|palabra|escrib\w*|por que|porque|no suena|no se pronuncia)\b/, 'El nombre de cada letra en inglés, con su audio, está en la guía del abecedario. Ojo con la A, la E y la I, que son las que más se confunden.', [E_('El abecedario en inglés', 'articulo-abecedario-ingles.html')]],
    [/^(?:oye |hola |riso )*(como )?(se )?(dice|digo|decir|doy|dar|leo|leer|lee) (la|las) horas?( en ingles)?$|\baprender (a decir )?(la|las) horas?\b/, null, 'Para decir la hora se usa It\'s: «It\'s three o\'clock» (son las tres). La palabra «hora» sola es hour. En la guía están y media, y cuarto y las demás.', [E_('La hora en inglés', 'articulo-hora-en-ingles.html')]],
    [/\b(no se nada (de ingles|cero)|(empezar|empiezo|aprender|aprendo|comenzar|arrancar)\b.*\bdesde cero|desde cero)\b/, /\bcuanto\b/, 'Empieza por la ruta desde cero: qué aprender primero y un plan de 30 días. Si ya sabes algo, haz antes el test de nivel. Para probar sin cuenta, está la práctica gratis.', [E_('Cómo aprender inglés desde cero', 'articulo-como-aprender-ingles-desde-cero.html'), E_('Test de nivel de inglés', 'test-de-nivel-de-ingles.html'), E_('Practicar gratis', 'practica.html')]],
    [/\b(leer|lecturas?|reading)\b.*\b(textos?|ingles|historias|cuentos|practic\w*)\b|\b(textos|lecturas|historias)\b.*\b(leer|ingles)\b/, /\b(como se|precio|fecha|numero|hora|significa|escribe\w*)\b/, 'En Lectura lees un texto corto en inglés y respondes preguntas sobre lo que entendiste.', [E_('Practicar gratis', 'practica.html')], [E_('Practicar lectura', 'lectura.html')], 1],
    [/\b(practic\w*|ejercicios?|repasar)\b.*\bvocabulario\b.*\b(viajes?|viajar|aeropuerto|hotel)\b/, null, 'Aquí tienes la práctica de vocabulario de viajes.', [E_('Practicar vocabulario: viajes', 'practica.html?skill=vocabulary&tema=vocab-viajes')]],
    [/\b(practic\w*|ejercicios?|repasar)\b.*\bvocabulario\b.*\b(trabajo|negocios|oficina)\b/, null, 'Aquí tienes la práctica de vocabulario de trabajo.', [E_('Practicar vocabulario: trabajo y negocios', 'practica.html?skill=vocabulary&tema=vocab-trabajo')]],
    [/\b(practic\w*|ejercicios?|repasar)\b.*\bvocabulario\b.*\b(compras|tienda|pagos)\b/, null, 'Aquí tienes la práctica de vocabulario de compras.', [E_('Practicar vocabulario: compras y pagos', 'practica.html?skill=vocabulary&tema=vocab-compras')]],
    [/\b(practic\w*|ejercicios?|repasar)\b.*\bvocabulario\b.*\b(casa|vida diaria|cotidiano)\b/, null, 'Aquí tienes la práctica de vocabulario de la vida diaria.', [E_('Practicar vocabulario: vida diaria y casa', 'practica.html?skill=vocabulary&tema=vocab-vida-diaria')]]
  ];
  // «¿qué estudio después de to be?», «terminé do y does, ¿qué sigue?»: el curso que sigue en la ruta de la academia.
  function cursoSiguiente(n, plan) {
    if (!/\b(despues de|luego de|termine|acabe|complete|ya hice)\b/.test(n) || !/\b(que|cual|ahora|sigue|siguiente)\b/.test(n) || !/\b(estudio|estudiar|sigue|sigo|siguiente|aprendo|aprender|hago|curso|viene|tomo)\b/.test(n)) return null;
    if (/\b(va|uso|usa|pongo|pone|verbo|escribe|palabra|oracion|frase)\b/.test(n)) return null;   // «¿qué va después de to?» es gramática
    var C = (root.RISO_MAPA || {}).cursos || [], T = (root.RISO_CONOCIMIENTO || {}).temas || [], m = /\b(?:despues de|luego de|termine|acabe|complete|ya hice)\s+(.*)$/.exec(n), obj = m ? m[1] : n, id = null;
    for (var i = 0; i < CURSO_ALIAS.length && !id; i++) if (CURSO_ALIAS[i][1].test(obj)) { var t = T.filter(function (x) { return x.id === CURSO_ALIAS[i][0]; })[0]; id = t && t.c ? t.c[0] : null; }
    if (!id) return null;
    for (var j = 0; j < C.length; j++) if (C[j][0] === id) {
      var s = C[j + 1]; if (!s) return { texto: 'Con «' + C[j][1] + '» terminas la ruta. Ahora te conviene repasar con la práctica mixta.', links: [E_('Practicar', plan === 'miembro' ? 'mixto.html' : 'practica.html')] };
      var abre = plan === 'miembro' || (plan !== 'visitante' && s[3]);
      return { texto: (/\b(termine|acabe|complete)\b/.test(n) ? '¡Bien hecho! ' : '') + 'Después de «' + C[j][1] + '» sigue «' + s[1] + '»' + (s[2] ? ': ' + s[2].charAt(0).toLowerCase() + s[2].slice(1) : '.') + (abre ? '' : ' Los cursos son parte de la membresía; TO BE y Pasado simple son gratis con una cuenta.'), links: [abre ? E_('Curso: ' + s[1], 'academia.html#/curso/' + s[0]) : E_('Ver la ruta de cursos', 'academia-de-ingles.html')] };
    }
    return null;
  }
  function recurso(q, plan) {
    var n = norm(q); if (!n || n.length > 160) return null;
    var sig = cursoSiguiente(n, plan); if (sig) return sig;
    if (/\b(que significa (?!([abc][12]|ser|nivel))|traduce|traduceme|como se escribe|corrige)\b/.test(n) || ORACION_EN.test(n) || frase(n)) return null;   // si hay una frase exacta para eso, vale más que un enlace
    for (var i = 0; i < RECURSOS.length; i++) {
      var r = RECURSOS[i];
      if (!r[0].test(n) || (r[1] && r[1].test(n))) continue;
      var propios = plan === 'miembro' && r[4] || [];
      return { texto: r[2], links: r[5] && propios.length ? propios.slice() : propios.concat(r[3]) };
    }
    return null;
  }

  function mapa(q, plan) {
    if (!root.RISO_MAPA) return null;
    var n = norm(q); if (!n || n.length > 160) return null;
    if (PIDE_MAPA.test(n) && n.split(' ').length <= 12) {
      var solo = null; GRUPO_PAL.forEach(function (g) { if (!solo && g[1].test(n)) solo = g[0]; });
      var nombre = solo ? root.RISO_MAPA.grupos.filter(function (g) { return g[0] === solo; })[0][2] : '';
      return { tipo: 'mapa', grupo: solo, texto: solo ? 'Aquí tienes todo lo de «' + nombre + '» en Inglés con Leo:' : 'Aquí tienes todo Inglés con Leo en un solo lugar. Toca una sección para ver sus enlaces:', html: mapaHtml(plan, solo) };
    }
    var rx = recurso(q, plan); if (rx) return { tipo: 'ir', texto: rx.texto, links: rx.links };
    var m = PIDE_IR.exec(n);
    if (m && /\b(cursos|guias|articulos|lecciones|clases|todas|todos|recursos)\b/.test(n)) {   // «¿dónde están los cursos / las guías de trabajo?»: la sección completa
      var g2 = null; GRUPO_PAL.forEach(function (g) { if (!g2 && g[1].test(m[1])) g2 = g[0]; });
      if (g2) { var nom = root.RISO_MAPA.grupos.filter(function (g) { return g[0] === g2; })[0][2]; return { tipo: 'mapa', grupo: g2, texto: 'Aquí tienes todo lo de «' + nom + '» en Inglés con Leo:', html: mapaHtml(plan, g2) }; }
    }
    if (m) {
      var r = buscarPaginas(m[1], plan, 0.6, 3);
      if (r.length) return { tipo: 'ir', texto: r.length === 1 ? 'Aquí lo tienes:' : 'Esto es lo que encontré en el sitio:', links: r.map(function (d) { return { label: d.t + (d.nota ? ' (' + d.nota + ')' : ''), href: d.u }; }) };
    }
    return null;
  }

  // ---------- 4w. Frase corta que no está completa en el diccionario: sus palabras, una por una (con aviso honesto) ----------
  var VACIAS_P = ' de del el la los las un una y o a al en con para por mi tu su que se es ';
  // ---------- 5c. Frases simples en primera persona (9 dic 2026) ----------
  // «¿Cómo digo que trabajo en un hospital?», «cómo se dice estoy aprendiendo inglés», «cómo digo que tengo un perro».
  // Regla general, no frases aprendidas: verbo de uso diario en primera persona + un solo sustantivo del diccionario, con su
  // artículo y su preposición. Si falta cualquier palabra, o la frase es más larga, devuelve null (no inventa).
  var VERBO_1P = { 'trabajo': 'work', 'vivo': 'live', 'estudio': 'study', 'tengo': 'have', 'quiero': 'want', 'necesito': 'need', 'hablo': 'speak',
    'juego': 'play', 'leo': 'read', 'escribo': 'write', 'estoy aprendiendo': "'m learning", 'aprendo': 'learn', 'me gusta': 'like', 'me gustan': 'like', 'compro': 'buy', 'busco': 'am looking for', 'cocino': 'cook', 'manejo': 'drive' };
  var IDIOMAS_1P = { 'ingles': 'English', 'espanol': 'Spanish', 'frances': 'French', 'aleman': 'German', 'italiano': 'Italian', 'portugues': 'Portuguese', 'chino': 'Chinese', 'japones': 'Japanese' };
  var CUANDO_1P = { 'todos los dias': 'every day', 'hoy': 'today', 'ahora': 'now', 'manana': 'tomorrow', 'los fines de semana': 'on weekends', 'en la manana': 'in the morning', 'en la noche': 'at night', 'los lunes': 'on Mondays' };
  var PROFESIONES_EN = ['doctor', 'nurse', 'teacher', 'engineer', 'lawyer', 'student', 'waiter', 'waitress', 'chef', 'cook', 'driver', 'pilot', 'dentist', 'architect', 'accountant', 'programmer', 'developer', 'designer', 'manager', 'firefighter', 'farmer', 'mechanic', 'secretary', 'journalist', 'actor', 'actress', 'singer', 'writer', 'painter', 'police officer', 'salesperson', 'cashier', 'receptionist', 'baker', 'plumber', 'electrician', 'carpenter', 'veterinarian', 'scientist', 'artist', 'musician', 'photographer', 'translator', 'housewife', 'soldier'];
  var PAISES_1P = { 'mexico': 'Mexico', 'colombia': 'Colombia', 'espana': 'Spain', 'argentina': 'Argentina', 'peru': 'Peru', 'chile': 'Chile', 'ecuador': 'Ecuador', 'venezuela': 'Venezuela', 'guatemala': 'Guatemala', 'honduras': 'Honduras', 'bolivia': 'Bolivia', 'uruguay': 'Uruguay', 'paraguay': 'Paraguay', 'cuba': 'Cuba', 'panama': 'Panama', 'canada': 'Canada', 'inglaterra': 'England', 'estados unidos': 'the United States', 'el salvador': 'El Salvador', 'costa rica': 'Costa Rica', 'republica dominicana': 'the Dominican Republic', 'puerto rico': 'Puerto Rico', 'nicaragua': 'Nicaragua' };
  function fraseSimple(q, dic) {
    dic = dic || root.RISO_DICCIONARIO; if (!dic) return null;
    var nq = norm(q);
    // «¿Cómo pido una mesa para dos?», «cómo pido un café»: pedir algo con cortesía = «Can I have ..., please?».
    var mp = /^(?:(?:oye|hola|riso)\s+)*como\s+(?:pido|le pido|puedo pedir|se pide)\s+(un|una|el|la|dos|tres|cuatro)\s+([a-z]+)(?:\s+de\s+([a-z]+))?(?:\s+para\s+(dos|tres|cuatro|cinco|seis|uno|una persona))?(?:\s+en ingles)?$/.exec(nq);
    if (mp) {
      var NUM = { uno: 'one', 'una persona': 'one', dos: 'two', tres: 'three', cuatro: 'four', cinco: 'five', seis: 'six' };
      // «un jugo de naranja»: si la frase completa está en el diccionario («orange juice»), manda la frase; «de» solo se
      // traduce como «of» con recipientes y porciones (un vaso de agua, una taza de té). Sin eso, no se arriesga.
      var frasePlena = mp[3] ? dic.filter(function (d) { return d[0] === mp[2] + ' de ' + mp[3]; })[0] : null;
      if (frasePlena) { mp = [mp[0], mp[1], mp[2] + ' de ' + mp[3], null, mp[4]]; }
      else if (mp[3] && !/^(vaso|vasos|taza|tazas|botella|botellas|plato|platos|pedazo|pedazos|rebanada|rebanadas|copa|copas|lata|latas|kilo|kilos|litro|litros|bolsa|bolsas|caja|cajas)$/.test(mp[2])) mp = null;
    }
    if (mp) {
      var ep = mp[2].indexOf(' de ') > 0 ? { palabra: { es: mp[2], en: dic.filter(function (d) { return d[0] === mp[2]; })[0][1] } } : (buscarPalabra(mp[2], dic) || (mp[2].length > 4 ? buscarPalabra(mp[2].replace(/(es|s)$/, ''), dic) : null));
      if (ep && ep.palabra) { var esP = norm(String(ep.palabra.es || '')).split(/[|,;/]/).map(function (x) { return x.trim(); }); if (esP.indexOf(mp[2]) < 0 && esP.indexOf(mp[2].replace(/es$/, '')) < 0 && esP.indexOf(mp[2].replace(/s$/, '')) < 0) ep = null; }
      var np = ep && ep.palabra && String(ep.palabra.en).split('|')[0].trim().toLowerCase();
      var deY = null;   // «un vaso de agua»: el contenido también con palabra exacta del diccionario
      if (mp[3]) { var ey = buscarPalabra(mp[3], dic); if (ey && ey.palabra && norm(String(ey.palabra.es || '')).split(/[|,;/]/).map(function (x) { return x.trim(); }).indexOf(mp[3]) >= 0) deY = String(ey.palabra.en).split('|')[0].trim().toLowerCase(); else np = null; }
      if (np && np.split(' ').length <= 2) {
        var cant = NUM[mp[1]] ? NUM[mp[1]] + ' ' + (/(s|x|ch|sh)$/.test(np) ? np + 'es' : np + 's') : /^(el|la)$/.test(mp[1]) ? 'the ' + np : (/^[aeiou]/.test(np) ? 'an ' : 'a ') + np;
        if (deY) cant += ' of ' + deY;
        var fp = 'Can I have ' + cant + (mp[4] ? ' for ' + NUM[mp[4]] : '') + ', please?';
        return { texto: 'Para pedirlo con cortesía se dice: «' + fp + '» También sirve «I\'d like ' + cant + (mp[4] ? ' for ' + NUM[mp[4]] : '') + ', please.»', tipo: 'frase', palabra: { en: fp }, correcta: fp };
      }
    }
    // «¿Cómo pregunto si hablas español?», «cómo pregunto dónde vives», «a qué hora trabajas» (9 dic 2026): verbo en «tú»
    // del diccionario (hablas -> hablar -> speak) y pregunta con «do you». Si el verbo o el objeto no son exactos, no se arma.
    var mq = /^(?:(?:oye|hola|riso)\s+)*como\s+(?:pregunto|le pregunto|se pregunta|puedo preguntar)(?: a alguien)?\s+(si|donde|cuando|a que hora|que|por que)\s+([a-z]+)(?:\s+([a-z]+))?(?:\s+en ingles)?$/.exec(nq);
    if (mq) {
      var tu = mq[2], infs = /as$/.test(tu) ? [tu.slice(0, -2) + 'ar'] : /es$/.test(tu) ? [tu.slice(0, -2) + 'er', tu.slice(0, -2) + 'ir'] : [];
      var IRREG_TU = { tienes: 'tener', quieres: 'querer', puedes: 'poder', vienes: 'venir', vas: 'ir', haces: 'hacer', sabes: 'saber', prefieres: 'preferir', duermes: 'dormir', juegas: 'jugar', piensas: 'pensar', empiezas: 'empezar', vuelves: 'volver' };
      if (IRREG_TU[tu]) infs = [IRREG_TU[tu]];
      var vq = null; infs.some(function (x) { var d = dic.filter(function (r) { return r[0] === x; })[0]; if (d) { vq = String(d[1]).split('|')[0].trim().toLowerCase().replace(/^to /, ''); return true; } return false; });
      if (vq && /^[a-z]+( [a-z]+)?$/.test(vq) && !/^(be|can|poder)$/.test(vq)) {
        var oq = '';
        if (mq[3]) { if (IDIOMAS_1P[mq[3]]) oq = ' ' + IDIOMAS_1P[mq[3]]; else { var dq = dic.filter(function (r) { return r[0] === mq[3]; })[0]; if (!dq) return null; oq = ' ' + String(dq[1]).split('|')[0].trim().toLowerCase(); } }
        var WH = { donde: 'Where', cuando: 'When', 'a que hora': 'What time', que: 'What', 'por que': 'Why' };
        var pq = mq[1] === 'si' ? 'Do you ' + vq + oq + '?' : WH[mq[1]] + ' do you ' + vq + oq + '?';
        return { texto: 'Se pregunta: «' + pq + '» En presente, las preguntas con tú llevan «do» antes de «you» y el verbo sin cambios.', tipo: 'frase', palabra: { en: pq.replace(/\?$/, '') }, correcta: pq };
      }
    }
    var m = /^(?:(?:oye|hola|riso)\s+)*(?:como\s+(?:digo|le digo|se dice|puedo decir|diria)|how do you say)\s+(?:que\s+)?(?:yo\s+)?(.+?)(?:\s+en ingles)?$/.exec(nq);
    if (!m) return null;
    // «soy enfermera», «ella es doctora», «él es alto»: ser + profesión (con a/an) o + adjetivo. Palabra exacta del diccionario;
    // para el femenino se prueba también la forma en -o o sin -a (doctora -> doctor).
    var ms = /^(soy|el es|ella es)\s+(?:(un|una)\s+)?([a-z]+)$/.exec(m[1]);
    if (ms) {
      var cands = [ms[3], ms[3].replace(/a$/, 'o'), ms[3].replace(/a$/, '')], ens = null;
      cands.some(function (w) { var e = buscarPalabra(w, dic); if (!e || !e.palabra) return false; var esN = norm(String(e.palabra.es || '')).split(/[|,;/]/).map(function (x) { return x.trim(); }); if (esN.indexOf(w) < 0) return false; ens = String(e.palabra.en).split('|')[0].trim().toLowerCase(); return true; });
      if (ens && ens.split(' ').length <= 2) {
        var prof = PROFESIONES_EN.indexOf(ens) >= 0, suj = ms[1] === 'soy' ? 'I am' : ms[1] === 'el es' ? 'He is' : 'She is';
        if (!prof && ms[2]) return null;   // «es un ...» que no es profesión: puede ser otra cosa; no se arriesga
        var fr2 = suj + ' ' + (prof ? (/^[aeiou]/.test(ens) ? 'an ' : 'a ') : '') + ens + '.';
        return { texto: 'Se dice: «' + fr2 + '»' + (prof ? ' Ojo: en inglés la profesión lleva «a» o «an», aunque en español no se diga «una».' : ''), tipo: 'frase', palabra: { en: fr2.replace(/\.$/, '') }, correcta: fr2 };
      }
      return null;
    }
    var cl = m[1], verbo = null;
    Object.keys(VERBO_1P).sort(function (a, b) { return b.length - a.length; }).some(function (v) { if (cl === v || cl.indexOf(v + ' ') === 0) { verbo = v; return true; } return false; });
    if (!verbo) return null;
    var resto = cl.slice(verbo.length).trim(), cuando = '';
    Object.keys(CUANDO_1P).forEach(function (c) { var re = new RegExp('(^|\\s)' + c + '$'); if (!cuando && re.test(resto)) { cuando = CUANDO_1P[c]; resto = resto.replace(re, '').trim(); } });
    Object.keys(PAISES_1P).sort(function (a, b) { return b.length - a.length; }).some(function (p) { var re = new RegExp('(^|\\s)' + p + '$'); if (re.test(resto)) { resto = resto.replace(re, '$1__pais__' + p.replace(/ /g, '_')); return true; } return false; });
    var t = resto.split(' ').filter(Boolean), en = [], i = 0, sust = 0;
    // «me gusta leer», «quiero aprender inglés», «necesito estudiar»: verbo en infinitivo -> «to + verbo» (9 dic 2026).
    if (t.length && /^(me gustan?|quiero|necesito)$/.test(verbo) && /(ar|er|ir)$/.test(t[0])) {
      var dv = dic.filter(function (d) { return d[0] === t[0]; })[0], ven = dv && String(dv[1]).split('|')[0].trim().toLowerCase().replace(/^to /, '');
      if (!ven || !/^[a-z]+$/.test(ven)) return null;
      var obj = t.slice(1), objEn = '';
      if (obj.length === 1 && IDIOMAS_1P[obj[0]]) objEn = ' ' + IDIOMAS_1P[obj[0]];
      else if (obj.length) return null;   // más palabras: no se arriesga
      var f1 = 'I ' + VERBO_1P[verbo] + ' to ' + ven + objEn + (cuando ? ' ' + cuando : '') + '.';
      return { texto: 'Se dice: «' + f1 + '»' + (/^me gusta/.test(verbo) && !/[^aeiou][aeiou][bdgmnprt]$/.test(ven) && !/ie$/.test(ven) ? ' También se dice «I like ' + (/[^e]e$/.test(ven) ? ven.slice(0, -1) : ven) + 'ing' + objEn + '.»' : ''), tipo: 'frase', palabra: { en: f1.replace(/\.$/, '') }, correcta: f1 };
    }
    if (!t.length) return null;
    var PREP = { en: verbo === 'trabajo' || verbo === 'estudio' ? 'at' : 'in', con: 'with', para: 'for', de: 'from' };
    var ART = { un: 'a', una: 'a', el: 'the', la: 'the', los: 'the', las: 'the', mi: 'my', mis: 'my', tu: 'your', su: 'his' };
    if (t[0] === 'a' || t[0] === 'al') return null;   // «quiero a mi mamá», «voy al trabajo»: otros sentidos y expresiones fijas
    while (i < t.length) {
      var w = t[i];
      if (PREP[w] && i === 0) { en.push(w === 'en' && t[1] && t[1].indexOf('__pais__') === 0 ? 'in' : PREP[w]); i++; continue; }   // con países siempre «in»
      if (ART[w]) { if (w === 'su') return null; en.push(ART[w]); i++; continue; }
      if (IDIOMAS_1P[w]) { en.push(IDIOMAS_1P[w]); sust++; i++; continue; }
      if (w.indexOf('__pais__') === 0) { en.push(PAISES_1P[w.slice(8).replace(/_/g, ' ')]); sust++; i++; continue; }
      var e = buscarPalabra(w, dic) || (w.length > 4 ? buscarPalabra(w.replace(/(es|s)$/, ''), dic) : null);
      // Solo la palabra EXACTA del diccionario (o su plural): buscarPalabra tolera faltas de ortografía y «mexico» se
      // parecía a «médico». Aquí no se adivina: si no es la misma palabra, no se arma la frase.
      if (e && e.palabra) { var esN = norm(String(e.palabra.es || '')).split(/[|,;/]/).map(function (x) { return x.trim(); }); if (esN.indexOf(w) < 0 && esN.indexOf(w.replace(/es$/, '')) < 0 && esN.indexOf(w.replace(/s$/, '')) < 0) e = null; }
      var pal = e && e.palabra && String(e.palabra.en).split('|')[0].trim();
      if (!pal || /\s/.test(pal) && pal.split(' ').length > 2) return null;
      var plural = /s$/.test(w) && !/s$/.test(e.palabra.es || '') && w.replace(/(es|s)$/, '') !== w;
      if (plural) pal = /(s|x|ch|sh)$/.test(pal) ? pal + 'es' : /[^aeiou]y$/.test(pal) ? pal.slice(0, -1) + 'ies' : pal + 's';
      en.push(pal.toLowerCase()); sust++; i++;
    }
    // «me gustan los gatos» = «I like cats»: en inglés lo general va sin «the».
    if (/^me gustan?$/.test(verbo) && en[0] === 'the') en.shift();
    if (sust !== 1) return null;   // una sola cosa: con dos palabras de contenido el orden puede cambiar (adjetivos) y no se arriesga
    if (/^(tengo|quiero|necesito|compro|busco)$/.test(verbo) && !/^(a|the|my|your)$/.test(en[0])) return null;   // «tengo hambre», «tengo frío»: son otras expresiones
    var ai = en.indexOf('a'); if (ai >= 0 && en[ai + 1] && /^[aeiou]/.test(en[ai + 1]) && !/^(uni|use|eu|one)/.test(en[ai + 1])) en[ai] = 'an';
    var frase = (verbo === 'estoy aprendiendo' ? "I'm learning" : verbo === 'busco' ? "I'm looking for" : 'I ' + VERBO_1P[verbo]) + ' ' + en.join(' ') + (cuando ? ' ' + cuando : '') + '.';
    return { texto: 'Se dice: «' + frase + '»', tipo: 'frase', palabra: { en: frase.replace(/\.$/, '') }, correcta: frase };
  }

  function porPartes(q, dic) {
    dic = dic || root.RISO_DICCIONARIO; if (!dic) return null;
    var m = PIDE_TRAD.exec(norm(q)); if (!m) return null;
    var obj = m[1].replace(/^(el|la|los|las|un|una|mi)\s+/, ''), ws = obj.split(' ').filter(Boolean);
    if (ws.length < 2 || ws.length > 5) return null;
    var partes = [], falta = 0;
    ws.forEach(function (w) {
      if (VACIAS_P.indexOf(' ' + w + ' ') >= 0) return;
      var e = buscarPalabra(w, dic) || (w.length > 4 ? buscarPalabra(w.replace(/(es|s)$/, ''), dic) : null);
      if (e && e.palabra) partes.push('«' + e.palabra.es.toLowerCase() + '» = «' + e.palabra.en + '»'); else falta++;
    });
    if (partes.length < 2 || falta) return null;
    return { texto: 'No tengo «' + obj + '» como frase completa, pero estas son sus palabras: ' + partes.join('; ') + '. Ojo: en inglés el orden suele cambiar (la palabra que describe va antes: «a red car», no «a car red»), así que tómalo como pista, no como traducción final.', tipo: 'partes' };
  }


  // ---------- 6. Riso AI conoce al alumno (3 dic 2026) ----------
  // Perfil de aprendizaje del servidor (public.my_learning_profile: una sola lógica, la misma de los correos). Se pide UNA vez
  // y se guarda en la sesión del navegador (15 min). Si no hay sesión, no hay backend o falla: null, en silencio.
  // Reglas del servidor: dificultad = tema con 2 o más fallos, 40 % o más de fallos en 30 días y sus 2 últimas respuestas
  // no son aciertos. Aquí se vuelve a exigir la evidencia mínima (2 fallos y 40 %) antes de decir nada.
  var PERFIL_KEY = 'riso.perfil.v1', PERFIL_TTL = 15 * 60e3, perfilProm = null, perfilHora = 0;
  function backend() { try { return typeof LeoBackend !== 'undefined' ? LeoBackend : root.LeoBackend; } catch (e) { return root.LeoBackend; } }   // eslint-disable-line no-undef
  // Solo lo que Riso usa (nada de texto libre). free_practice: solo true si el servidor lo dice (nunca se supone).
  function lista(a, n) { return Array.isArray(a) ? a.slice(0, n) : []; }
  function resumenPerfil(p) {
    if (!p || typeof p !== 'object') return null;
    return { level: p.level || null, objetivo: typeof p.objetivo === 'string' ? p.objetivo : null, member: p.member === true, days_since_practice: p.days_since_practice, last_practice_at: p.last_practice_at || null,
      practiced_today: p.practiced_today === true, active_days_30: +p.active_days_30 || 0, answers_30: +p.answers_30 || 0, badges: +p.badges || 0,
      difficulties: lista(p.difficulties, 12).map(function (x) { return { tema: x.tema, label: x.label, fails: +x.fails || 0, answers: +x.answers || 0, free_practice: x.free_practice === true, article: x.article || null, glossary: x.glossary || null, course: x.course || null, course_free: x.course_free === true }; }),
      strengths: lista(p.strengths, 12).map(function (x) { return { tema: x.tema, label: x.label, pct: +x.pct || 0 }; }),
      recent: lista(p.recent, 12).map(function (x) { return { tema: x.tema, label: x.label, answers: +x.answers || 0 }; }),   // answers: para que la memoria de Riso compruebe si se practicó un tema
      courses: lista(p.courses, 20).map(function (x) { return { course: x.course, title: x.title || null, free: x.free === true, lessons_done: +x.lessons_done || 0, updated_at: x.updated_at || null }; }),
      mastered_7d: lista(p.mastered_7d, 12).filter(function (x) { return typeof x === 'string'; }),
      // 15 dic 2026: errores sin corregir de las lecciones de la Academia (mistake_stats), por curso; antes Riso solo veía la práctica.
      academia_dificultades: lista(p.academia_dificultades, 3).filter(function (x) { return x && typeof x.tema === 'string'; }).map(function (x) { return { tema: x.tema, label: x.label || null, course: x.course || null, errores: +x.errores || 0 }; }),
      // 15 dic 2026: alta de la membresía y herramientas usadas (servidor, todos los dispositivos): «Tu primera semana» y recomendaciones.
      member_since: typeof p.member_since === 'string' ? p.member_since : null,
      usos: p.usos && typeof p.usos === 'object' ? p.usos : {},
      // 15 dic 2026: cursos con insignia, para que Riso proponga la evaluación igual que el Inicio (null = el servidor aún no lo envía).
      badge_courses: Array.isArray(p.badge_courses) ? p.badge_courses.filter(function (x) { return typeof x === 'string'; }).slice(0, 40) : null };
  }
  function perfilAlumno(o) {
    o = o || {};
    try {
      var LB = backend();
      if (!LB || typeof LB.getClient !== 'function' || typeof LB.getSession !== 'function') return Promise.resolve(null);
      if (perfilProm && !o.fresco && Date.now() - perfilHora < PERFIL_TTL) return perfilProm;
      perfilHora = Date.now();
      perfilProm = Promise.resolve().then(function () { return LB.getSession(); }).then(function (ses) {
        var uid = ses && ses.user && ses.user.id; if (!uid || !ses.access_token) return null;
        try { var c = JSON.parse(root.sessionStorage.getItem(PERFIL_KEY) || 'null'); if (!o.fresco && c && c.uid === uid && c.v === 7 && Date.now() - c.t < PERFIL_TTL) return c.p; } catch (e) {}   // v3: perfil completo con las respuestas de los temas recientes
        var sb = LB.getClient(); if (!sb || typeof sb.rpc !== 'function') return null;
        return Promise.resolve(sb.rpc('my_learning_profile')).then(function (r) {
          var pr = r && !r.error ? resumenPerfil(r.data) : null;
          if (pr) { try { root.sessionStorage.setItem(PERFIL_KEY, JSON.stringify({ uid: uid, t: Date.now(), v: 7, p: pr })); } catch (e) {} }
          return pr;
        });
      }).then(function (pr) { if (!pr) perfilHora = Date.now() - PERFIL_TTL + 60e3; return pr; }, function () { perfilHora = Date.now() - PERFIL_TTL + 60e3; return null; });   // sin perfil: reintenta en 1 min
      return perfilProm;
    } catch (e) { return Promise.resolve(null); }
  }
  function dificultadDe(perfil, temaId) {
    if (!perfil || !temaId || !Array.isArray(perfil.difficulties)) return null;
    var d0 = perfil.difficulties.filter(function (x) { return x && x.tema === temaId; })[0];
    if (!d0 || !(d0.answers > 0) || d0.fails < 2 || d0.fails / d0.answers < 0.4) return null;   // sin evidencia suficiente no se dice nada
    return d0;
  }
  function nombreTema(t) { return String(t.l || '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim(); }
  function skillTema(id) { return /^vocab-/.test(id) ? 'vocabulary' : /^listening-/.test(id) ? 'listening' : 'grammar'; }
  // ¿Ya se acabaron los ejercicios gratis de hoy? Solo se sabe con certeza en el navegador del visitante (contador global de
  // app.js) o en una cuenta gratis cuando app.js ya tiene su contador; si no se sabe, no se supone nada.
  function limiteGratisHoy(plan) {
    try {
      if (plan === 'miembro') return false;
      if (plan === 'gratis' && typeof root.getFreeAcctExerciseCount === 'function' && root._leoAccessTier === 'free') return root.getFreeAcctExerciseCount() >= (root.FREE_USER_DAILY_LIMIT || 6);
      if (plan !== 'visitante') return false;
      var d0 = new Date(), hoy = d0.getFullYear() + '-' + String(d0.getMonth() + 1).padStart(2, '0') + '-' + String(d0.getDate()).padStart(2, '0');
      return (parseInt(root.localStorage.getItem('leoLocalDailyCount:' + hoy), 10) || 0) >= (root.GUEST_EXERCISE_LIMIT || 3);
    } catch (e) { return false; }
  }
  // UNA práctica del tema según la cuenta. practica.html ya aplica los límites gratis y lleva al miembro a su Plan enfocado
  // en ese tema. Cursos: TO BE y Pasado simple son gratis con cuenta; los demás, solo miembros.
  function practicaTema(t, plan, o) {
    if (!t) return null; o = o || {};
    var nom = nombreTema(t), hayPractica = t.f || /^(vocab|listening)-/.test(t.id);
    if (hayPractica && !o.limite) return { label: 'Practicar ' + nom + (plan === 'miembro' ? '' : ' gratis'), href: 'practica.html?skill=' + skillTema(t.id) + '&tema=' + encodeURIComponent(t.id), tipo: 'practica' };
    if (t.c && (plan === 'miembro' || (t.c[2] && plan !== 'visitante'))) return { label: 'Curso: ' + t.c[1], href: 'academia.html#/curso/' + t.c[0], tipo: 'curso' };
    if (t.art) return { label: 'Repasar la clase: ' + nom, href: t.art, tipo: 'clase' };
    if (t.glo) return { label: 'Explicación rápida: ' + nom, href: 'glosario/' + t.glo + '/', tipo: 'clase' };
    return null;
  }
  // La frase final de una explicación: una sola sugerencia. Si el perfil muestra (con evidencia) que ese tema le cuesta, lo dice.
  function cierreTema(t, plan, perfil, o) {
    o = o || {};
    if (!t) return null;
    var limite = o.limite != null ? !!o.limite : limiteGratisHoy(plan), link = practicaTema(t, plan, { limite: limite });
    if (!link) return null;
    var dif = plan === 'visitante' ? null : dificultadDe(perfil, t.id), nom = '«' + nombreTema(t) + '»', texto = '';
    if (dif) texto = 'Vi en tus ejercicios de los últimos 30 días que ' + nom + ' te está costando: ' + dif.fails + ' de tus ' + dif.answers + ' respuestas tuvieron error. ';
    if (link.tipo === 'practica') texto += dif ? 'Te dejo una práctica corta solo de este tema para que lo afiances.' : 'Para fijarlo, te dejo una práctica corta de ' + nom + '.';
    else if (limite) texto += 'Hoy ya usaste tus ejercicios gratis; mañana puedes practicarlo. Mientras, ' + (link.tipo === 'curso' ? 'puedes seguir con el curso.' : 'puedes repasar la clase.');
    else texto += link.tipo === 'curso' ? 'Si quieres verlo paso a paso, aquí está el curso del Profe Leo.' : 'Si quieres repasarlo con calma, aquí está la clase completa del Profe Leo.';
    return { texto: texto, link: link, personal: !!dif, tema: t.id };
  }


  // «¿En qué estoy fallando?», «¿qué tema debo repasar?»: lo dice el perfil del servidor, nunca se inventa.
  var PIDE_DIF = /\b(en que|que) (estoy fallando|fallo|me equivoco|me va mal|debo mejorar|tengo que mejorar|necesito mejorar|me conviene mejorar)\b|\bque (tema|temas) (debo|tengo que|me conviene|necesito) (repasar|practicar|reforzar|mejorar|estudiar)\b|\bmis (puntos debiles|dificultades|temas dificiles|debilidades)\b|\bque (es lo que )?(mas )?(se me dificulta|se me complica|me cuesta mas)\b/;
  function pideDificultades(q) { return PIDE_DIF.test(norm(q)); }
  function respuestaDificultades(perfil, plan, K) {
    K = K || root.RISO_CONOCIMIENTO;
    if (plan === 'visitante') return { texto: 'Para saberlo necesito ver tus ejercicios. Con una cuenta gratis guardo tu progreso y te digo qué tema te está costando más. No pide tarjeta.', link: { label: 'Crear mi cuenta gratis', href: 'miembros.html' } };
    if (!perfil) return { texto: 'Ahora no pude revisar tus ejercicios. En tu panel ves tu progreso y lo que te conviene practicar hoy.', link: { label: 'Ir a mi panel', href: 'miembros.html' } };
    var temas = (K && K.temas) || [], lista = (perfil.difficulties || []).filter(function (x) { return dificultadDe(perfil, x.tema) && temas.some(function (t) { return t.id === x.tema; }); });
    if (!lista.length) {   // 15 dic 2026: si la práctica no muestra nada claro, se miran los errores sin corregir de las lecciones de la Academia
      var ac = (perfil.academia_dificultades || []).filter(function (x) { return x.errores >= 2 && temas.some(function (t) { return t.id === x.tema; }); })[0];
      if (ac) {
        var ta = temas.filter(function (t) { return t.id === ac.tema; })[0], noma = '«' + nombreTema(ta) + '»', lim = limiteGratisHoy(plan), lk = practicaTema(ta, plan, { limite: lim });
        return { texto: 'En tus lecciones de la Academia de los últimos 30 días, lo que más te está costando es ' + noma + ': tienes ' + ac.errores + ' respuestas sin corregir.' + (lk && lk.tipo === 'practica' ? ' Te sugiero repasarlo con una práctica corta de ese tema.' : ' Te sugiero repasar la clase y volver a la lección.'), link: lk, temaObj: ta, personal: true };
      }
    }
    if (!lista.length) return { texto: 'Por ahora no veo un tema que te esté costando de forma clara. Para decirlo con seguridad necesito al menos un par de errores repetidos en el mismo tema. Sigue practicando y aquí te lo digo.', link: { label: plan === 'miembro' ? 'Practicar' : 'Practicar gratis', href: 'practica.html' } };
    var x0 = lista[0], t0 = temas.filter(function (t) { return t.id === x0.tema; })[0], nom = '«' + nombreTema(t0) + '»';
    var texto = 'Según tus ejercicios de los últimos 30 días, lo que más te está costando es ' + nom + ': ' + x0.fails + ' de tus ' + x0.answers + ' respuestas tuvieron error.';
    if (lista[1]) { var t1 = temas.filter(function (t) { return t.id === lista[1].tema; })[0]; texto += ' Después viene «' + nombreTema(t1) + '».'; }
    var limite = limiteGratisHoy(plan), link = practicaTema(t0, plan, { limite: limite });
    texto += link && link.tipo === 'practica' ? ' Te sugiero empezar por ' + nom + ' con una práctica corta.' : limite ? ' Hoy ya usaste tus ejercicios gratis; mañana puedes practicarlo. Mientras, repasa la clase.' : '';
    return { texto: texto, link: link, temaObj: t0, personal: true };
  }
  // ---------- 7. Seguimientos sobre un tema: «¿y en negativo?», «otro ejemplo» (clases del Profe Leo, sin IA) ----------
  var ART_REL = { 'do-does': ['articulo-presente-simple.html'], 'presente-simple': ['articulo-do-vs-does.html'], 'was-were': ['articulo-did-was-were.html'], 'pasado-regulares': ['articulo-did-was-were.html'], 'verbos-irregulares': ['articulo-pasado-simple.html'] };
  var FORMA_RE = { negativa: /negativ|negaci|don't|doesn't|isn't|not\b/i, pregunta: /pregunta|interrogativ/i, afirmativa: /afirmativ/i, pasado: /pasado|\bwas\b|\bdid\b/i };
  var PASADO_DE = { 'presente-simple': 'pasado-regulares', 'do-does': 'pasado-regulares', 'presente-continuo': 'pasado-continuo', 'to-be-presente': 'was-were', 'there-is-are': 'was-were' };
  function formaTema(t, forma, C, K) {
    C = C || root.RISO_CLASES; K = K || root.RISO_CONOCIMIENTO;
    if (!t || !FORMA_RE[forma]) return null;
    if (forma === 'pasado' && PASADO_DE[t.id] && K && K.temas) {
      var tp = K.temas.filter(function (x) { return x.id === PASADO_DE[t.id]; })[0];
      if (tp) return { temaNuevo: tp };
    }
    if (!C || !t.art) return null;
    var arts = [t.art].concat(ART_REL[t.id] || []), re = FORMA_RE[forma], mejor = null, ms = -1, claves = norm(nombreTema(t)).split(' ').filter(function (w) { return w.length > 1 && VACIAS_T.indexOf(' ' + w + ' ') < 0; });
    (C.faq || []).concat(C.sec || []).forEach(function (d0) {
      var a = String(d0[2]).split('#')[0], ia = arts.indexOf(a); if (ia < 0 || !re.test(d0[0])) return;
      var txt = String(d0[1] || ''); if (txt.length < 40) return;
      var sc = (d0.length === 3 ? 2 : 0) + (/\bforma\b/i.test(d0[0]) ? 1.5 : 0) + (ia === 0 ? 1 : 0) + (claves.some(function (w) { return new RegExp('\\b' + w + '\\b', 'i').test(d0[0]); }) ? 0.5 : 0) + (d0[3] ? 0.5 : 0)
        - (/:\s*$/.test(txt) ? 3 : 0) - (/\b(revisa|consulta|si quieres ver|tenemos un art|mira c[oó]mo)\b/i.test(txt) ? 3 : 0);   // sin tablas cortadas ni textos que solo mandan a otra página
      if (sc > ms) { ms = sc; mejor = d0; }
    });
    if (!mejor || ms < 0) return null;
    if (mejor.length === 3) return { texto: mejor[1], ref: String(mejor[2]), refTexto: 'Ver la clase completa', tipo: 'clase-forma' };
    return { texto: mejor[1], ej: mejor[3] ? [[mejor[3], mejor[4]]] : [], ref: String(mejor[2]), refTexto: 'Seguir leyendo en la clase', tipo: 'clase-forma' };
  }
  // Ejemplos revisados del tema (las clases del Profe Leo y la regla exacta), para «dame otro ejemplo».
  function ejemplosTema(t, C) {
    C = C || root.RISO_CLASES; if (!t) return [];
    var out = [], visto = {};
    NUCLEO.forEach(function (x) { if (x.tema === t.id && x.ej && !visto[x.ej[0]]) { visto[x.ej[0]] = 1; out.push(x.ej); } });
    if (C && t.art) (C.sec || []).forEach(function (d0) { if (String(d0[2]).split('#')[0] === t.art && d0[3] && !visto[d0[3]]) { visto[d0[3]] = 1; out.push([d0[3], d0[4] || '']); } });
    return out;
  }

  var api = { recurso: recurso, RECURSOS: RECURSOS, sinCurso: sinCurso, aAn: aAn, comparativos: comparativos, gradoAdj: gradoAdj, cursoPedido: cursoPedido, incontable: incontable, pronunciacion: pronunciacion, letraMuda: letraMuda, esFrase: function (q) { return !!frase(norm(q)); }, ejemploDe: ejemploDe, temaAlias: temaAlias, pideDificultades: pideDificultades, respuestaDificultades: respuestaDificultades, formaPedida: formaPedida, perfilAlumno: perfilAlumno, dificultadDe: dificultadDe, practicaTema: practicaTema, cierreTema: cierreTema, limiteGratisHoy: limiteGratisHoy, formaTema: formaTema, ejemplosTema: ejemplosTema, nombreTema: nombreTema, nucleo: nucleo, responder: responder, traducir: traducir, numeros: numeros, clases: clases, claseDeTema: claseDeTema, errorLibro: errorLibro, verboEspanol: verboEspanol, significado: significado, continuoEn: function (q) { var nq = norm(q); return continuoEn(nq) || serEn(nq); }, serEn: function (q) { return serEn(norm(q)); }, buscarPalabra: buscarPalabra, temaDe: temaDe, recomendar: recomendar, enlacesTema: enlacesTema, seguimiento: seguimiento, dispositivo: dispositivo, social: social, noSe: noSe, registrarSinRespuesta: registrarSinRespuesta, respuestaLeo: respuestaLeo, mapa: mapa, buscarPaginas: buscarPaginas, mapaHtml: mapaHtml, porPartes: porPartes, fraseSimple: fraseSimple, _int: { norm: norm, dist: dist, conceptos: conceptos, LENGUA: LENGUA, INTENCIONES: I } };
  root.RisoSaber = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
