/* =========================================================
   Riso en la academia · la identidad visible de toda la ayuda educativa.
   - Profe Leo es el profesor y creador del método. Riso es la mascota y el asistente inteligente: presenta las
     correcciones que YA calcula la plataforma y está disponible cuando el alumno quiere más ayuda.
   - Solo se activa si el SERVIDOR dice que Riso está habilitado para esta cuenta (leo-ai, modo chat_status: sin IA,
     0 neuronas). Hoy eso es solo la cuenta del piloto. Para todos los demás la academia queda exactamente igual.
   - Corrección de ejercicios: la presenta PROFE LEO, con su firma e imagen, exactamente como siempre (app.js y v2-fx.js).
     Riso no firma la corrección: aparece debajo, en su propio espacio («Pregúntale a Riso»). Cero llamadas a Gemma por corregir.
   - «Pregúntale a Riso»: abre la conversación con el contexto del ejercicio (pregunta, respuesta, correcta, si
     acertó, explicación que ya vio, tema). «¿Por qué?» usa la explicación de Leo AI de siempre (no repite lo que el
     alumno ya leyó); lo demás lo responde Riso por capas (herramientas, glosario, fichas aprobadas, IA).
   - Privacidad: las métricas son contadores sin texto (riso_metricas_lote). Solo si la persona toca «No me ayudó» se guarda esa
     pregunta y esa respuesta para revisarlas, sin datos de la cuenta (riso_reportar; lo cubre privacidad.html).
   ========================================================= */
(function (root) {
  'use strict';
  if (root.RisoAcademia) return;
  var d = document, V = '20261223f';
  var BASE = (function () { try { var s = d.currentScript && d.currentScript.src; return s ? s.replace(/riso-academia\.js(\?.*)?$/, '') : 'riso/'; } catch (e) { return 'riso/'; } })();
  var IMG = { neutro: BASE + 'img/riso-neutro.webp', guino: BASE + 'img/riso-guino-cuerpo.webp' };
  var CLAVE = 'riso_estado_v1', VIDA_ON = 30 * 60e3, VIDA_OFF = 6 * 3600e3;
  var ESTADO = null;

  function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function avatar(cls, tipo) { var i = el('img', cls); i.src = IMG[tipo] || IMG.neutro; i.alt = ''; i.decoding = 'async'; i.width = 40; i.height = 48; return i; }
  /* Riso vivo (riso.js, por capas: respira, parpadea, saluda, piensa y celebra). Se carga solo cuando hace falta, una vez.
     Si no carga, se queda la imagen fija de siempre. Con «reducir movimiento» riso.js lo deja quieto. */
  var VIVO = null;
  function vivo() {
    if (VIVO) return VIVO;
    VIVO = new Promise(function (ok, ko) {
      if (root.Riso && root.Riso.montar) return ok(root.Riso);
      var css = el('link'); css.rel = 'stylesheet'; css.href = BASE + 'riso.css?v=' + V; d.head.appendChild(css);
      var sc = el('script'); sc.src = BASE + 'riso.js?v=' + V; sc.async = true;
      sc.onload = function () { root.Riso && root.Riso.montar ? ok(root.Riso) : ko(); }; sc.onerror = ko; d.head.appendChild(sc);
    });
    VIVO.catch(function () {});
    return VIVO;
  }
  function animar(host, alto, estado, fijo) {
    return vivo().then(function (R) { var api = R.montar(host, { estado: estado || 'neutro', alto: alto, etiqueta: 'Riso AI' }); if (fijo) fijo.remove(); return api; });
  }
  function texto(html) { var t = d.createElement('div'); t.innerHTML = String(html == null ? '' : html); return (t.textContent || '').replace(/\s+/g, ' ').trim(); }

  // ---------- 1. ¿Riso está habilitado para esta cuenta? (lo decide el servidor) ----------
  function leerCache(uid) {
    // Solo de la MISMA cuenta, del MISMO día UTC (los cupos se renuevan a las 00:00 UTC) y reciente. Si no, se pregunta al servidor.
    try { var j = JSON.parse(sessionStorage.getItem(CLAVE) || 'null'); if (j && j.uid === uid && diaUTC(j.t) === diaUTC(Date.now()) && Date.now() - j.t < (j.st && j.st.enabled ? VIDA_ON : VIDA_OFF)) return j.st; } catch (e) {}
    return null;
  }
  function diaUTC(ms) { return new Date(ms).toISOString().slice(0, 10); }
  function guardarCache(uid, st) { try { sessionStorage.setItem(CLAVE, JSON.stringify({ uid: uid, t: Date.now(), st: st })); } catch (e) {} }
  function consultarEstado(fresco) {
    if (typeof LeoBackend === 'undefined' || typeof LeoBackend.getSession !== 'function' || typeof SUPABASE_URL === 'undefined') return Promise.resolve(null);
    return Promise.resolve().then(function () { return LeoBackend.getSession(); }).then(function (s) {
      if (!s || !s.access_token) return null;
      var uid = (s.user && s.user.id) || 'x', c = fresco ? null : leerCache(uid);
      if (c) return c;
      if (ESTADO && ESTADO.__uid && ESTADO.__uid !== uid) return null;   // cambió la cuenta en esta pestaña: nada de la anterior
      return fetch(SUPABASE_URL + '/functions/v1/leo-ai', { method: 'POST', headers: { 'Authorization': 'Bearer ' + s.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'chat_status' }) })
        .then(function (r) { return r.json(); }).then(function (j) { var st = j && j.riso ? j.riso : { enabled: false }; st.__uid = uid; guardarCache(uid, st); return st; });
    }).catch(function () { return null; });
  }

  // ---------- 2. La corrección principal es de Profe Leo ----------
  // Inglés con Leo enseña, Riso acompaña: la corrección (acierto o error, respuesta correcta, explicación, ejemplos y firma
  // de Profe Leo) queda exactamente como la muestra la academia. Riso no la toca.
  function decorar(host, ctx) {
    // Sin cambios visuales: recuerda el ejercicio cuya corrección está en pantalla (y registra el intento en el servidor),
    // para que Riso sepa de qué se habla si el alumno abre la conversación. Devuelve { item, respuesta } o null.
    try {
      if (!ESTADO || !host || !ctx || typeof root.buildLeoAiPayload !== 'function') return null;
      var payload = root.buildLeoAiPayload(ctx); if (!payload) return null;
      var c = contextoDe(ctx, payload); c.respuestaServidor = registrarIntento(c);
      ULTIMO = { ejercicio: c, payload: payload, ctx: ctx, host: host, n: ++NCORR };
      if (P && !P.raiz.hidden && P.ejercicio) seguirEjercicioActual();
      // Lo que «Explícame más» añade a la petición de Leo AI para que el servidor compruebe el ejercicio contra su índice.
      if (c.itemId && c.respuestaServidor) return { item: c.itemId, respuesta: String(c.respuestaServidor).slice(0, 400) };
    } catch (e) {}
    return null;
  }

  // Lo que la conversación necesita saber del ejercicio: el MISMO resumen con el que Leo AI explica (buildLeoAiPayload en
  // app.js: pregunta, opciones, respuesta, correcta, explicación que ya vio, tema). No se recalcula nada.
  function contextoDe(ctx, payload) {
    var it = ctx.item || {}, pl = payload || {};
    var error = ctx.kind === 'grammar' && it.type === 'error';
    return {
      itemId: it.id || '', tipo: ctx.kind, tipoItem: it.type || '', tema: texto(pl.topic || '').replace(/^Palabra: /, '').slice(0, 120),
      enunciado: texto(pl.question).slice(0, 200), respuestaAlumno: texto(error ? ctx.userAnswer : pl.studentAnswer).slice(0, ctx.kind === 'writing' ? 400 : 120),
      respuestaCorrecta: texto(error ? (it.wrongWord ? 'la palabra incorrecta es «' + it.wrongWord + '»; frase correcta: ' + (it.right || '') : pl.correctAnswer) : pl.correctAnswer).slice(0, 200),
      acerto: ctx.isCorrect === true, explicacion: texto(pl.baseExplanation).slice(0, 400), palabraIdx: typeof ctx.pickedIdx === 'number' ? ctx.pickedIdx : null,
      clave: ctx.kind === 'vocab' && it.word ? texto(it.word) : ctx.kind === 'writing' ? '' : claveDe(error, it, texto(pl.correctAnswer), texto(error ? ctx.userAnswer : pl.studentAnswer))
    };
  }
  // Lo que el alumno querrá pronunciar: la palabra correcta del ejercicio (en «encuentra el error», la corregida; si la
  // opción correcta es una frase, las palabras que la distinguen de la que eligió). Sale de los datos, no se inventa.
  function claveDe(error, it, correcta, elegida) {
    var limpia = function (t) { return String(t || '').replace(/[.,!?;:"“”«»()]/g, ' ').replace(/\s+/g, ' ').trim(); };
    if (error) return limpia(it.rightWord || '');
    var c = limpia(correcta), e = limpia(elegida);
    if (!c) return '';
    if (c.split(' ').length <= 3) return c;
    var ee = e.toLowerCase().split(' '), dif = c.split(' ').filter(function (w) { return ee.indexOf(w.toLowerCase()) < 0; });
    return dif.length && dif.length <= 3 ? dif.join(' ') : '';
  }

  // Intento del alumno, para que el servidor acepte el contexto (solo práctica de gramática, la que está en su índice).
  // Todos los ejercicios de práctica (gramática, vocabulario, listening, lectura y Writing) están en el índice del servidor.
  // Devuelve lo que viaja como respuesta del alumno: el índice de la palabra tocada, la opción elegida o, en Writing, la
  // frase completa (se registra solo su huella, porque la frase entera no cabe en el registro).
  var CON_INDICE = { grammar: 1, vocab: 1, listening: 1, reading: 1, writing: 1 };
  // Registro de cada respuesta (por ejercicio y respuesta). «Explícame más» espera a que termine antes de pedir la
  // explicación, para que el servidor lo encuentre: true si quedó registrado, false si no se pudo.
  var REGISTROS = {};
  function registro(marca) { var r = marca && REGISTROS[marca.item + '|' + marca.respuesta]; return r || Promise.resolve(false); }
  function registrarIntento(c) {
    if (!CON_INDICE[c.tipo] || !c.itemId) return null;
    var resp = c.tipoItem === 'error' ? (c.palabraIdx == null ? null : String(c.palabraIdx)) : c.respuestaAlumno, registro = resp;
    if (!resp) return null;
    if (c.tipo === 'writing') registro = claveEscritura(resp);
    try {
      var llamar = function () {
        return Promise.resolve(LeoBackend.getClient().rpc('riso_registrar_intento', { p_item: c.itemId, p_respuesta: registro }))
          .then(function (r) { return !(r && r.error); }, function () { return false; });
      };
      // Un reintento si falla; como máximo 8 s en total (después, «Explícame más» sigue sin esperar más).
      var pr = llamar().then(function (ok) { return ok || llamar(); });
      REGISTROS[c.itemId + '|' + String(resp).slice(0, 400)] = Promise.race([pr, new Promise(function (ok) { setTimeout(function () { ok(false); }, 8000); })]);
    } catch (e) {}
    return resp;
  }
  // Misma función que el servidor (claveEscritura en riso-chat.mjs).
  function claveEscritura(frase) {
    var n = String(frase || '').toLowerCase().replace(/\s+/g, ' ').trim(), h = 2166136261;
    for (var i = 0; i < n.length; i++) { h ^= n.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return 'w:' + h.toString(36);
  }

  // ---------- Flujo: corrección de Profe Leo → «Explícame más» → «Seguir conversando con Riso» ----------
  // app.js (leoAiAttach) pone debajo de la corrección el MISMO botón de Leo AI de siempre, con el texto «Explícame más»;
  // aquí solo se presenta a Riso encima del botón y, cuando llega la explicación, se ofrece seguir conversando.
  // La explicación es la de Leo AI (sus instrucciones, controles de calidad, reintentos acotados, cuota e idempotencia).
  function presentar(box) {
    if (!ESTADO || !box || box.querySelector('.rsa-intro')) return;
    var p = el('div', 'rsa-intro'); p.appendChild(avatar('rsa-intro__av', 'neutro'));
    var t = el('span', 'rsa-intro__t'); t.appendChild(el('b', null, 'Riso AI')); t.appendChild(el('span', null, 'El asistente de Inglés con Leo'));
    p.appendChild(t); box.classList.add('rsa-flujo'); box.insertBefore(p, box.firstChild);
  }
  function textoDeRespuesta(payload, a) {
    if (!a) return '';
    if (payload.mode === 'writing') return [a.corrected ? 'Frase corregida: ' + String(a.corrected).replace(/[.!?\s]+$/, '') + '.' : '', a.explanation || ''].concat(a.tips || []).filter(Boolean).join(' ');
    return a.explanation || '';
  }
  function trasExplicar(box, payload, res, ctx) {
    try {
      if (!ESTADO || !box || !box.isConnected || box.querySelector('.rsa-sigue')) return;
      if (res && !res.ok && res.final) return;   // límite del día u otro motivo definitivo: no se ofrece nada más
      var c = ULTIMO && ULTIMO.ctx === ctx ? ULTIMO.ejercicio : null;
      if (!c) { c = contextoDe(ctx, payload); c.respuestaServidor = registrarIntento(c); ULTIMO = { ejercicio: c, payload: payload, ctx: ctx, host: box.parentNode, n: ++NCORR }; }
      var a = res && res.ok ? res.answer : null, explicacion = a ? { texto: textoDeRespuesta(payload, a), ej: a.example_en ? [[a.example_en, a.example_es || '']] : [] } : null;
      if (ULTIMO && ULTIMO.ejercicio === c) ULTIMO.explicacion = explicacion;
      // Con el chat abierto en ESTE ejercicio (llegó con el panel abierto), la explicación entra a la conversación.
      if (P && !P.raiz.hidden && P.ejercicio === c && P.tutor) sembrar(c, explicacion);
      var s = el('div', 'rsa-sigue'); s.appendChild(el('span', 'rsa-sigue__t', '¿Todavía tienes dudas?'));
      var b = el('button', 'leo-ai-btn rsa-sigue__btn', explicacion ? 'Seguir conversando con Riso AI' : 'Pregúntale a Riso AI'); b.type = 'button';
      b.addEventListener('click', function () { abrir({ ejercicio: c, payload: payload, ctx: ctx, explicacion: explicacion }); });
      s.appendChild(b); box.appendChild(s);
    } catch (e) {}
  }

  // ---------- 3. La conversación (un solo panel para toda la academia) ----------
  var ULTIMO = null; // última corrección mostrada { ejercicio, payload, ctx, host, n, explicacion }
  var NCORR = 0;     // número de corrección: el chat solo sigue a una corrección NUEVA, no a una que el alumno dejó atrás
  var P = null; // { raiz, msgs, chips, q, ctxTxt, tutor, ejercicio, payload, explicado, ocupado, lote }
  function cargar(src) { return new Promise(function (ok, mal) { var s = d.createElement('script'); s.src = src; s.onload = ok; s.onerror = mal; d.body.appendChild(s); }); }
  function motorListo() {
    var saber = root.RisoSaber ? Promise.resolve() : cargar(BASE + 'riso-saber.js?v=' + V).catch(function () {});   // opcional: si falla, todo sigue igual
    if (!root.RISO_DICCIONARIO) saber = Promise.all([saber, cargar(BASE + 'tutor/diccionario.js?v=' + V).catch(function () {})]);
    if (!root.RISO_EJEMPLOS) saber = Promise.all([saber, cargar(BASE + 'tutor/ejemplos.js?v=' + V).catch(function () {})]);   // opcional: más ejemplos
    if (!root.RISO_REGLAS) saber = Promise.all([saber, cargar(BASE + 'tutor/reglas.js?v=' + V).catch(function () {})]);   // opcional: reglas rápidas
    if (!root.RisoGuia) saber = Promise.all([saber, cargar(BASE + 'riso-guia.js?v=' + V).catch(function () {})]);   // opcional: recomendaciones y conversaciones (sin IA)
    if (!root.RisoRepaso) saber = Promise.all([saber, cargar(BASE + 'riso-repaso.js?v=' + V).catch(function () {})]);   // opcional: repasar mis errores (sin IA)
    if (!root.RisoMemoria) saber = Promise.all([saber, cargar(BASE + 'riso-memoria.js?v=' + V).catch(function () {})]); // opcional: recuerda entre días (local, por cuenta)
    if (!root.RisoTiempos) saber = Promise.all([saber, cargar(BASE + 'riso-tiempos.js?v=' + V).catch(function () {})]);   // opcional: tiempos verbales sin IA (15 dic 2026)
    if (!root.RisoTraductor) saber = Promise.all([saber, cargar(BASE + 'riso-traductor.js?v=' + V).catch(function () {})]);   // opcional: frases sencillas ES↔EN sin IA
    if (!root.RISO_CLASES) saber = Promise.all([saber, cargar(BASE + 'tutor/clases.js?v=' + V).catch(function () {})]);   // opcional: secciones exactas de las clases
    if (root.RisoTutor && root.RISO_CONOCIMIENTO) return saber;
    return Promise.all([saber, cargar(BASE + 'tutor/conocimiento.js?v=' + V).then(function () { return cargar(BASE + 'tutor/riso-tutor.js?v=' + V); })]);
  }

  function prefijo(c) {
    if (!c) return '';
    return ('Sobre el ejercicio «' + c.enunciado.slice(0, 110) + '» (' + (c.tipo === 'grammar' && c.tipoItem === 'error' ? 'toqué «' + c.respuestaAlumno + '»' : 'respondí «' + c.respuestaAlumno + '»') +
      ', ' + (c.tipoItem === 'error' ? c.respuestaCorrecta.slice(0, 90) : 'la respuesta correcta es «' + c.respuestaCorrecta.slice(0, 80) + '»') + ', ' + (c.acerto ? 'acerté' : 'fallé') + '): ');
  }
  // Capa 5 (IA): primero con el contexto verificado por el servidor; si el ejercicio no está en su índice, se describe en la pregunta.
  function generar(p) {
    // Solo si el motor mandó la pregunta CON el ejercicio (p.contexto); las que se entienden solas van sin él.
    var c = p.contexto && P ? P.ejercicio : null, conCtx = c && c.respuestaServidor ? { itemId: c.itemId, respuestaAlumno: c.respuestaServidor } : null;
    var insistir = !!(P && P.insistir);
    if (P) P.ultimoBreve = false;
    function pedir(pregunta, contexto) {
      var b = { mode: 'chat', pregunta: pregunta, historial: p.historial, contexto: contexto };
      if (insistir) b.insistencia = true;
      return LeoBackend.askLeoAI(b);
    }
    var primero = conCtx ? pedir(p.pregunta, conCtx) : pedir(((c ? prefijo(c) : '') + p.pregunta).slice(0, 400), null);
    return primero.then(function (r) {
      if (r && !r.ok && r.reason === 'bad_context' && c) return pedir((prefijo(c) + p.pregunta).slice(0, 400), null);
      return r;
    }).then(function (r) {
      if (!r || !r.ok || !r.answer || typeof r.answer.texto !== 'string') throw new Error((r && r.reason) || 'error');
      var a = r.answer;
      if (P) P.ultimoBreve = a.breve === true;
      return { texto: a.texto, ej: a.ejemplo_en ? [[a.ejemplo_en, a.ejemplo_es || '']] : [], metrica: a.metrica || null };
    });
  }

  function enviarLote() {
    if (!P || !P.lote.length) return;
    var l = P.lote.splice(0, 50);
    try { LeoBackend.getClient().rpc('riso_metricas_lote', { p_lote: l }).then(function () {}, function () {}); } catch (e) {}
  }

  function crearPanel() {
    var raiz = el('div', 'rsa k-scope'); raiz.hidden = true; raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-modal', 'true'); raiz.setAttribute('aria-labelledby', 'rsaT');
    raiz.innerHTML = '<div class="rsa__fondo" data-cerrar></div><div class="rsa__panel">' +
      '<div class="rsa__cab"><span class="rsa__cab-av"></span><div class="rsa__cab-t"><div class="rsa__titulo" id="rsaT">Riso AI</div><div class="rsa__sub">El asistente de Inglés con Leo</div></div>' +
      '<button type="button" class="rsa__cerrar" data-cerrar aria-label="Cerrar">×</button></div>' +
      '<div class="rsa__ctx" hidden><span class="rsa__ctx-t"></span><button type="button" class="rsa__ctx-q">Quitar</button></div>' +
      '<div class="rsa__msgs" aria-live="polite"></div><div class="rsa__chips"></div>' +
      '<form class="rsa__form" autocomplete="off"><textarea rows="1" maxlength="400" placeholder="Escribe tu pregunta: inglés, tu cuenta o la academia" enterkeyhint="send" aria-label="Tu pregunta para Riso AI"></textarea>' +
      '<button type="submit" class="rsa__enviar k-btn k-btn--sm" disabled>Enviar</button></form></div>';
    d.body.appendChild(raiz);
    var cav = raiz.querySelector('.rsa__cab-av'), fijo = avatar('rsa__av', 'neutro'); cav.appendChild(fijo);
    animar(cav, 50, 'neutro', fijo).then(function (api) { P.riso = api; }, function () {});
    P = { raiz: raiz, msgs: raiz.querySelector('.rsa__msgs'), chips: raiz.querySelector('.rsa__chips'), q: raiz.querySelector('textarea'), env: raiz.querySelector('.rsa__enviar'),
      ctx: raiz.querySelector('.rsa__ctx'), ctxTxt: raiz.querySelector('.rsa__ctx-t'), tutor: null, ejercicio: null, payload: null, ctxApp: null, explicados: {}, pasosVistos: {}, sembrado: {}, convs: {}, clave: '', conv: 0, ocupado: false, lote: [], ultimo: null };
    raiz.addEventListener('click', function (e) { if (e.target && e.target.hasAttribute('data-cerrar')) cerrar(); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !raiz.hidden) cerrar(); });
    raiz.querySelector('.rsa__ctx-q').addEventListener('click', function () { ULTIMO = null; cambiarConversacion(null, null); });
    raiz.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); enviar(P.q.value); });
    P.q.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); enviar(P.q.value); } });
    P.q.addEventListener('input', ajustar);
    d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'hidden') enviarLote(); });
    return P;
  }
  function ajustar() { var q = P.q; q.style.height = 'auto'; q.style.height = Math.min(q.scrollHeight, 120) + 'px'; P.env.disabled = P.ocupado || !q.value.trim(); if (P.ocupado) P.env.setAttribute('aria-busy', 'true'); else P.env.removeAttribute('aria-busy'); }
  // Si la última respuesta de Riso no cabe entera, se ve desde su comienzo (con la pregunta encima si es corta), no desde el final
  function bajar() {
    var c = P.msgs, fin = c.scrollHeight - c.clientHeight, m = c.lastElementChild;
    while (m && m.classList.contains('rsa-m--ops')) m = m.previousElementSibling;
    if (m && m.classList.contains('rsa-m--ri') && !m.classList.contains('rsa-m--form')) {
      var q = m.previousElementSibling; if (q && q.classList.contains('rsa-m--al') && q.offsetHeight < c.clientHeight * .3) m = q;
      fin = Math.min(fin, c.scrollTop + m.getBoundingClientRect().top - c.getBoundingClientRect().top - 10);
    }
    c.scrollTop = Math.max(0, fin);
  }
  function msgAlumno(t) { P.msgs.appendChild(el('div', 'rsa-m rsa-m--al', t)); bajar(); }
  function msgRiso(r) {
    var m = el('div', 'rsa-m rsa-m--ri' + (r.tipo === 'error' ? ' is-error' : ''));
    m.appendChild(el('div', /\n/.test(r.texto || '') ? 'rsa-lineas' : null, r.texto));
    (r.ej || []).slice(0, (r.ej || []).length > 2 && r.metrica && r.metrica.c === 'codigo' ? 5 : 2).forEach(function (e) { if (!e || !e[0]) return; var b = el('div', 'rsa-ej'); b.appendChild(el('div', 'example-en', e[0])); if (e[1]) b.appendChild(el('div', 'example-es', e[1])); m.appendChild(b); });
    if (r.ref) { var a = el('a', 'rsa-ref', r.refTexto || ('Lee la guía' + (r.refTitulo ? ': ' + r.refTitulo.split('(')[0].split(':')[0].trim() : ''))); a.href = r.ref; m.appendChild(a); }
    if (r.soporte) {
      // Ayuda oficial de la academia (el árbol de respuestas de siempre, sin IA): Riso la muestra aquí mismo, en la conversación.
      oficial(m, r.soporte);
    } else if (r.enlace) { var s = el('a', 'rsa-ref', 'Ir a Soporte'); s.href = r.enlace; m.appendChild(s); }
    if (r.opciones) r.opciones.forEach(function (o) {
      var ob = el('button', 'rsa-ref rsa-ref--btn rsa-opcion', o.label); ob.type = 'button';
      ob.onclick = function () { if (o.fn) o.fn(); else if (o.nodo) { msgAlumno(o.label); mostrarNodo(o.nodo); } else if (o.enviar) enviar(o.enviar); };
      m.appendChild(ob);
    });
    if (r.aviso) m.appendChild(el('div', 'rsa-aviso', r.aviso));
    if (r.pasos) {
      // Los pasos siguientes de siempre (leoAiNextSteps en app.js): mismos textos y destinos; Riso solo los presenta.
      if (r.pasos.intro) m.appendChild(el('div', 'rsa-pasos__intro', r.pasos.intro));
      r.pasos.links.forEach(function (l) { var a = el('a', 'rsa-ref rsa-paso', l.text); a.href = l.href; if (l.key) a.setAttribute('data-ai-next', l.key); m.appendChild(a); });
      if (r.pasos.note) m.appendChild(el('div', 'rsa-aviso', r.pasos.note));
      m.addEventListener('click', function (ev) { var a = ev.target && ev.target.closest && ev.target.closest('[data-ai-next]'); if (a) { try { trackLeoEvent('leo_ai_next_clicked', { tipo: a.getAttribute('data-ai-next') }); } catch (e) {} } });
    }
    var mt = r.metrica;
    if (mt && /^(codigo|biblioteca|faq|cache|ia|sitio)$/.test(mt.c)) {
      var v = el('button', 'rsa-voto', 'No me ayudó'); v.type = 'button';
      var preguntaVoto = P.ultimo || '';
      v.onclick = function () {
        v.disabled = true; v.textContent = 'Gracias, lo revisaremos.';
        // Texto de la respuesta sin los botones; se guarda para revisarlo, sin datos de la cuenta (RPC riso_reportar, 4 dic 2026).
        var copia = m.cloneNode(true); Array.prototype.forEach.call(copia.querySelectorAll('button'), function (b) { b.remove(); });
        try {
          var c = LeoBackend.getClient();
          if (/^(codigo|biblioteca|faq|cache|ia)$/.test(mt.c)) c.rpc('riso_valorar', { p_capa: mt.c, p_intencion: mt.i, p_tema: mt.t }).then(function () {}, function () {});
          c.rpc('riso_reportar', { p_origen: 'chat', p_capa: mt.c, p_intencion: mt.i || '', p_tema: mt.t || '', p_item: '', p_pregunta: preguntaVoto, p_respuesta: (copia.textContent || '').replace(/\s+/g, ' ').trim() }).then(function () {}, function () {});
        } catch (e) {}
      };
      m.appendChild(v);
    }
    if (r.reintentar) { var b2 = el('button', 'rsa-voto', 'Reintentar'); b2.type = 'button'; b2.onclick = function () { m.remove(); enviar(P.ultimo, true); }; m.appendChild(b2); }
    P.msgs.appendChild(m); bajar();
    return m;
  }
  // ---------- Riso AI conoce al alumno (3 dic 2026) ----------
  // Perfil de aprendizaje del servidor (my_learning_profile, una sola llamada guardada en la sesión, vía RisoSaber). Al final
  // de una explicación de un tema: UNA práctica de ese tema y, si el perfil lo muestra con evidencia, que ese tema le cuesta.
  // Sin IA y sin tokens: se agrega debajo de la respuesta cuando llega el perfil; si falla, la respuesta queda igual.
  function planRiso() { return ESTADO && ESTADO.member ? 'miembro' : 'gratis'; }
  function perfilRiso() { try { return root.RisoSaber && root.RisoSaber.perfilAlumno ? root.RisoSaber.perfilAlumno() : Promise.resolve(null); } catch (e) { return Promise.resolve(null); } }
  function marcaDescubre(id){ try{ var s = typeof LeoScope !== 'undefined' && LeoScope.store; if(!s) return; var o = JSON.parse(s.getItem('icl_descubre_v1') || '{}'); o.usadas = o.usadas || {}; if(o.usadas[id]) return; o.usadas[id] = new Date().toISOString().slice(0, 10); s.setItem('icl_descubre_v1', JSON.stringify(o)); }catch(e){} }   // «Te puede servir» (descubre.js)
  // ---------- Riso guía al alumno (riso/riso-guia.js, sin IA, 0 tokens) ----------
  // «¿Qué practico hoy?», «¿cómo voy?», «¿en qué estoy fallando?»: perfil real + SiguientePaso + permisos de la cuenta.
  var RAIZ = BASE.replace(/riso\/$/, '');
  function datosGuia(fresco) {
    var S = root.RisoSaber, G = root.RisoGuia;
    var pf = fresco && S && S.perfilAlumno ? S.perfilAlumno({ fresco: true }) : perfilRiso();
    return Promise.all([G ? G.dependencias(RAIZ, V) : false, Promise.race([pf.catch(function () { return null; }), new Promise(function (ok) { setTimeout(function () { ok(null); }, 4000); })])])
      .then(function (x) { var plan = planRiso(), lim = false; try { lim = S && S.limiteGratisHoy ? S.limiteGratisHoy(plan) : false; } catch (e) {} return { perfil: x[1] || null, plan: plan, limite: lim }; });
  }
  function pasosBoton(b) { return b && b.href ? { intro: '', links: [{ text: b.label, href: b.href, key: 'riso-guia' }], note: '' } : null; }
  function opcionesBoton(b) { return b && b.to ? [{ label: b.label, nodo: b.to }] : null; }
  // La recomendación que Riso acaba de dar queda en la memoria de la cuenta (riso/riso-memoria.js).
  function recordarRecomendacion(dd) {
    try { var M = root.RisoMemoria, G = root.RisoGuia; if (M && G && dd && dd.perfil) M.anotarRecomendacion(G.recomendacion(dd.perfil, dd.plan, { limite: dd.limite }), dd.perfil); } catch (e) {}
  }
  function recordarTema(t) { try { if (root.RisoMemoria && t) root.RisoMemoria.anotarTema(t); } catch (e) {} }
  function borrarMemoria() {
    var ok = false; try { ok = !!(root.RisoMemoria && root.RisoMemoria.borrar()); } catch (e) {}
    try { trackLeoEvent('riso_memoria_borrar', {}); } catch (e) {}
    return ok ? 'Listo: borré lo que recordaba de nuestras conversaciones en este equipo. Desde ahora empiezo de cero.' : 'No tenía nada guardado de nuestras conversaciones en este equipo.';
  }
  // Al abrir otro día: UN seguimiento breve y real. Sin memoria o sin datos: nada (saludo normal).
  function saludoMemoria() {
    var M = root.RisoMemoria; if (!M || !M.leer()) return Promise.resolve(false);
    return datosGuia().then(function (dd) {
      if (!P || P.raiz.hidden || P.ejercicio || P.ocupado || P.guionEscribir) return false;
      var sig = null; try { sig = dd.perfil && root.RisoGuia ? root.RisoGuia.recomendacion(dd.perfil, dd.plan, { limite: dd.limite }) : null; } catch (e) {}
      var sa = M.saludo(dd.perfil, { siguiente: sig });
      if (!sa) return false;
      if (sa.siguio === true && sig) M.anotarRecomendacion(sig, dd.perfil);
      var ops = [], b = sa.boton;
      if (b && b.to) ops.push({ label: b.label, nodo: b.to }); else if (b && b.enviar) ops.push({ label: b.label, enviar: b.enviar });
      ops.push({ label: sa.borrar.label, fn: function () { msgAlumno(sa.borrar.label); msgRiso({ capa: 1, texto: borrarMemoria() }); } });
      msgRiso({ capa: 1, texto: sa.texto, aviso: sa.privacidad, pasos: b && b.href ? pasosBoton(b) : null, opciones: ops });
      try { trackLeoEvent('riso_memoria_saludo', { siguio: sa.siguio === true ? 'si' : sa.siguio === false ? 'no' : 'tema' }); } catch (e) {}
      return true;
    }).catch(function () { return false; });
  }
  // «Repasar mis errores» dentro de este panel: los mismos ejercicios guardados, con los mensajes y botones de Riso AI.
  function repasar() {
    var R = root.RisoRepaso; if (!R) return Promise.resolve(false);
    var ui = uiGuion({ plan: planRiso() });
    ui.fin = function (rs) { try { if (rs) trackLeoEvent('riso_repaso_fin', { bien: rs.bien, total: rs.total, guardado: rs.guardado ? 1 : 0 }); } catch (e) {} };
    try { trackLeoEvent('riso_repaso', { plan: planRiso() }); } catch (e) {}
    return R.correr(ui, { plan: planRiso(), backend: (typeof LeoBackend !== 'undefined' ? LeoBackend : null), base: RAIZ }).then(function () { return true; }, function () { return false; });
  }
  function responderGuia(tipo) {
    return datosGuia().then(function (dd) {
      var G = root.RisoGuia, rg = G[tipo === 'recomendar' ? 'recomendacion' : tipo](dd.perfil, dd.plan, { limite: dd.limite });
      recordarRecomendacion(dd);
      var out = { capa: 1, texto: rg.texto, pasos: pasosBoton(rg.boton), opciones: opcionesBoton(rg.boton) };
      if (tipo !== 'recomendar' || dd.plan !== 'miembro') return out;
      // 7 dic 2026 · «También te puede servir» (descubre.js): UNA herramienta que todavía no usa, con el porqué. Sin datos, nada.
      return (root.Descubre ? Promise.resolve() : cargar(RAIZ + 'descubre.js?v=' + V).catch(function () {})).then(function () {
        var D = root.Descubre; if (!D) return out;
        var ses = []; try { ses = typeof loadProgress === 'function' ? (loadProgress().sessions || []) : []; } catch (e) {}
        var obj = ''; try { obj = (typeof LeoScope !== 'undefined' && LeoScope.store ? LeoScope.store.getItem('icl_objetivo') : '') || ''; } catch (e) {}
        var sg = null; try { sg = D.elegir({ member: true, sesiones: ses, objetivo: obj }); } catch (e) {}
        if (!sg) return out;
        out.texto += ' También te puede servir: ' + sg.titulo.charAt(0).toLowerCase() + sg.titulo.slice(1) + ', porque ' + sg.porque + '.';
        if (sg.href) { out.pasos = out.pasos || { intro: '', links: [], note: '' }; out.pasos.links.push({ text: sg.titulo, href: RAIZ + sg.href, key: 'riso-descubre' }); }
        else if (sg.riso) { out.opciones = (out.opciones || []).concat([{ label: sg.titulo, enviar: sg.riso }]); }
        try { D.marcarVista(sg.id); trackLeoEvent('descubre_mostrada', { id: sg.id, donde: 'riso' }); } catch (e) {}
        return out;
      });
    });
  }
  // Conversaciones guiadas dentro de este panel: las mismas de riso-guia.js, con los mensajes y botones de Riso AI.
  function uiGuion(ctx) {
    var ui = {
      decir: function (r) {
        var m = msgRiso({ capa: 1, texto: r.texto, ej: r.ej });
        // «Escuchar a Riso AI» / «Escuchar la respuesta»: solo al tocarlo; si el mp3 falta o falla, la voz del navegador (sin errores visibles).
        if (r.audio && m) { var a = r.audio, b = el('button', 'rsa-ref rsa-ref--btn rsa-opcion rsa-escuchar', '🔊 ' + (a.label || 'Escuchar')); b.type = 'button'; b.setAttribute('data-audio', a.src || '');
          b.onclick = function () { try { root.RisoGuia.escuchar(a, RAIZ); } catch (e) {} try { trackLeoEvent('riso_escuchar', { quien: a.quien || '' }); } catch (e) {} }; m.appendChild(b); }
      },
      alumno: function (t) { msgAlumno(t); },
      lista: function (l) {   // menú de conversaciones dentro del chat: una por fila (cabe a 320 px); las de miembros, con candado
        var m = msgRiso({ capa: 1, texto: l.texto }), usado = false;
        (l.items || []).forEach(function (it) {
          var b = el('button', 'rsa-ref rsa-ref--btn rsa-opcion rsa-guion', (it.bloqueado ? '🔒 ' : '') + it.label + ' (' + (it.etiqueta || it.nivel) + ')'); b.type = 'button'; b.setAttribute('data-guion', it.id);
          b.onclick = function () { if (usado || P.ocupado) return; usado = true; Array.prototype.forEach.call(m.querySelectorAll('.rsa-guion'), function (x) { x.disabled = true; }); it.fn(); };
          m.appendChild(b);
        });
        bajar();
      },
      opciones: function (ops) {
        if (P.guionOps) { P.guionOps.remove(); P.guionOps = null; }
        if (!ops.length) return;
        var m = el('div', 'rsa-m rsa-m--ri rsa-m--ops'); P.guionOps = m;
        ops.forEach(function (o) {
          if (o.href) { var a = el('a', 'rsa-ref rsa-paso', o.label); a.href = o.href; a.setAttribute('data-ai-next', 'riso-guia'); m.appendChild(a); return; }
          boton(m, o.label, function () { if (P.ocupado) return; if (o.fn) { if (P.guionOps === m) { m.remove(); P.guionOps = null; } o.fn(); } else if (o.to) { msgAlumno(o.label); mostrarNodo(o.to); } }).classList.add('rsa-opcion');
        });
        P.msgs.appendChild(m); bajar();
      },
      escribir: function (fn) { P.guionEscribir = fn || null; P.q.placeholder = fn ? 'Escribe tu respuesta en inglés' : 'Escribe tu pregunta: inglés, tu cuenta o la academia'; },
      fin: function (rs) { try { if (rs) trackLeoEvent('riso_conversacion_fin', { bien: rs.bien, total: rs.total }); } catch (e) {} marcaDescubre('conversacion'); },
      iniciar: function (g) { try { trackLeoEvent('riso_conversacion', { guion: g.id }); } catch (e) {} return root.RisoGuia.correr(ui, g, ctx); }
    };
    return ui;
  }
  function conversar(pedido) {
    return datosGuia().then(function (dd) { var ctx = { plan: dd.plan, perfil: dd.perfil, limite: dd.limite }; root.RisoGuia.elegirGuion(uiGuion(ctx), ctx, null, pedido); });
  }
  // Acompañamiento: al abrir a Riso en una práctica o lección, o justo después de una sesión, UNA sugerencia (una vez por sesión).
  function acompanar() {
    try { if (sessionStorage.getItem('riso_acomp_v1') === '1') return; } catch (e) { return; }
    var G = root.RisoGuia; if (!G) return;
    var pag = location.pathname.split('/').pop() || 'index.html', termino = G.sesionReciente(20);
    if (!termino && !G.esPaginaPractica(pag)) return;
    datosGuia(termino).then(function (dd) {
      if (!P || P.raiz.hidden || P.ejercicio || P.ocupado || P.guionEscribir) return;
      var a = G.acompanar(dd.perfil, dd.plan, { contexto: termino ? 'termino' : 'practica', pagina: pag, limite: dd.limite });
      if (!a) return;
      try { sessionStorage.setItem('riso_acomp_v1', '1'); } catch (e) {}
      recordarRecomendacion(dd);
      msgRiso({ capa: 1, texto: a.texto, pasos: pasosBoton(a.boton), opciones: opcionesBoton(a.boton) });
      try { trackLeoEvent('riso_acompanar', { contexto: termino ? 'termino' : 'practica', tipo: a.kind || '' }); } catch (e) {}
    }).catch(function () {});
  }
  function practicaTrasExplicar(m, pregunta, r) {
    try {
      var S = root.RisoSaber, R = root.RisoTutor && root.RisoTutor._int, K = root.RISO_CONOCIMIENTO;
      if (!m || !S || !S.cierreTema || !R || !K || P.ejercicio || !r || r.tipo === 'error' || r.capa === 0 || R.tienePII(pregunta)) return;
      var tipo = R.intencion(R.norm(pregunta), false).tipo;
      if (!/^(explicacion|otra|seguimiento|correccion)$/.test(tipo)) return;   // traducir, conjugar o pronunciar no es «explicar un tema»
      var t = S.temaDe(pregunta, K); if (!t) return;
      recordarTema(t);
      P.practicaVista = P.practicaVista || {};
      var conv = P.conv;
      Promise.race([perfilRiso(), new Promise(function (ok) { setTimeout(function () { ok(null); }, 2500); })]).then(function (perfil) {
        if (conv !== P.conv || !m.isConnected) return;
        var c = S.cierreTema(t, planRiso(), perfil);
        if (!c || (P.practicaVista[t.id] && !(c.personal && !P.practicaVista[t.id + '|p']))) return;   // una sola vez por tema (y lo personal, una vez)
        P.practicaVista[t.id] = 1; if (c.personal) P.practicaVista[t.id + '|p'] = 1;
        m.appendChild(el('div', 'rsa-pasos__intro', c.texto));
        var a = el('a', 'rsa-ref rsa-paso', c.link.label); a.href = c.link.href; a.setAttribute('data-ai-next', 'practica-tema'); m.appendChild(a);
        a.addEventListener('click', function () { try { trackLeoEvent('leo_ai_next_clicked', { tipo: 'practica-tema', personal: c.personal ? 1 : 0 }); } catch (e) {} });
        bajar();
      });
    } catch (e) {}
  }
  // ---------- Ayuda oficial dentro de la conversación (chatbot.js: NODES, sin IA) ----------
  // Precios, membresía, cancelación, problemas de pago o de audio, «Explícame esta página»: el texto y las opciones oficiales
  // de siempre, en el panel de Riso. Los formularios (reportes y contacto) son los de siempre: se abren en su ventana.
  var FORM = { reportBug: 'Abrir el formulario de reportes', contact: 'Escribir a Soporte' };
  function oficial(m, id) {
    var cont = el('div', 'rsa-oficial'); m.appendChild(cont);
    return cargarAyuda().then(function (ok) {
      var n = ok && root.LeoBotAPI && root.LeoBotAPI.nodo ? root.LeoBotAPI.nodo(id) : null;
      if (!n) { var a0 = el('a', 'rsa-ref', 'Ir a Soporte'); a0.href = 'index.html#contacto'; cont.appendChild(a0); return; }
      if (n.formulario) { boton(cont, FORM[id] || 'Abrir el formulario', function () { formulario(id, this.textContent); }); return; }
      var t = el('div', 'rsa-oficial__txt'); t.innerHTML = n.texto; cont.appendChild(t);   // texto fijo del sitio (chatbot.js), no del alumno ni de la IA
      n.opciones.forEach(function (o) {
        if (o.to) { var dest = root.LeoBotAPI.nodo(o.to); boton(cont, o.label.replace(/\s*→\s*$/, ''), function () { if (dest && dest.formulario) { formulario(o.to, o.label.replace(/\s*→\s*$/, '')); } else { msgAlumno(o.label.replace(/\s*→\s*$/, '')); mostrarNodo(o.to); } }); }
        else { var a = el('a', 'rsa-ref rsa-paso', o.label); a.href = o.href; if (o.external) { a.target = '_blank'; a.rel = 'noopener'; } cont.appendChild(a); }
      });
    }).then(bajar);
  }
  // Reportes y contacto: los formularios de siempre (mismos campos, validación y envío), dentro de esta conversación.
  function formulario(id, etiqueta) {
    if (P.formAbierto) { try { P.formAbierto.scrollIntoView({ block: 'nearest' }); } catch (e) {} return; }
    if (etiqueta) msgAlumno(etiqueta);
    var m = el('div', 'rsa-m rsa-m--ri rsa-m--form'); P.msgs.appendChild(m);
    return cargarAyuda().then(function (ok) {
      var n = ok && root.LeoBotAPI && root.LeoBotAPI.formulario ? root.LeoBotAPI.nodo(id) : null;
      if (!n) { m.appendChild(el('div', null, 'No pude cargar el formulario.')); var a0 = el('a', 'rsa-ref', 'Ir a Soporte'); a0.href = 'index.html#contacto'; m.appendChild(a0); return; }
      var t = el('div', 'rsa-oficial__txt'); t.innerHTML = n.texto; m.appendChild(t);   // texto fijo del sitio (chatbot.js)
      var caja = el('div', 'rsa-form leobot-scope'); m.appendChild(caja); P.formAbierto = m;
      var cancelar = boton(m, 'Ahora no', function () { P.formAbierto = null; m.remove(); });
      cancelar.classList.add('rsa-form__cancelar');
      root.LeoBotAPI.formulario(id, caja, function (enviado, texto, extra) {
        P.formAbierto = null; caja.remove(); cancelar.remove();
        var r = el('div', 'rsa-m rsa-m--ri' + (enviado ? '' : ' is-error')); r.appendChild(el('div', null, texto));
        (extra || []).forEach(function (o) { if (o.href) { var a = el('a', 'rsa-ref rsa-paso', o.label); a.href = o.href; if (o.external) { a.target = '_blank'; a.rel = 'noopener'; } r.appendChild(a); } });
        P.msgs.appendChild(r); bajar();
      });
      bajar();
      var f = caja.querySelector('select, textarea'); if (f) try { f.focus({ preventScroll: true }); } catch (e) {}
    });
  }
  function boton(cont, txt, fn) { var b = el('button', 'rsa-ref rsa-ref--btn', txt); b.type = 'button'; b.onclick = fn; cont.appendChild(b); return b; }
  function mostrarNodo(id) { var m = el('div', 'rsa-m rsa-m--ri'); P.msgs.appendChild(m); oficial(m, id); bajar(); }
  function chips() {
    var c = P.ejercicio, lista = c
      ? ['¿Por qué?', 'Dame otro ejemplo', 'Explícamelo más fácil', '¿Cómo se pronuncia?']
      : ['¿Cuándo uso do y does?', { t: 'Explícame esta página', nodo: 'explainPage' }, { t: 'Precios y pagos', nodo: 'pricing' }, { t: 'Reportar un problema', nodo: 'reportBug' }, { t: 'Hablar con Soporte', nodo: 'contact' }, 'Pasado de go'];
    if (!c && planRiso() === 'miembro') lista.splice(1, 0, 'Repasar mis errores');   // 5 errores guardados de verdad (riso/riso-repaso.js)
    P.chips.innerHTML = '';
    lista.forEach(function (x) {
      var t = x.t || x, b = el('button', 'rsa-chip k-btn k-btn--chip' + (x.nodo ? ' rsa-chip--ayuda' : ''), t); b.type = 'button';
      b.onclick = x.nodo ? function () { if (P.ocupado) return; if (FORM[x.nodo]) { formulario(x.nodo, t); } else { msgAlumno(t); mostrarNodo(x.nodo); } } : function () { enviar(t); };
      P.chips.appendChild(b);
    });
  }
  function ponerEjercicio(c, payload, ctxApp) {
    P.ejercicio = c; P.payload = payload; P.ctxApp = ctxApp || null;
    P.ctx.hidden = !c;
    if (c) P.ctxTxt.textContent = 'Hablando del ejercicio: «' + c.enunciado + '»' + (c.respuestaAlumno ? ' · tu respuesta: «' + c.respuestaAlumno + '»' : '');
    chips();
  }

  // «¿Por qué?» de un ejercicio: la explicación de Leo AI de siempre (no repite lo que ya leyó, calidad revisada). Una vez por ejercicio.
  var PORQUE = /^\s*¿?\s*(y\s+)?por\s*qu[eé](?![a-záéíóúñ]).{0,40}$/i; // sin \b: en JavaScript la «é» no cuenta como letra
  function explicarPorQue(q) {
    var c = P.ejercicio, clave = c && (c.itemId + '|' + c.respuestaAlumno);
    // La primera vez, la explicación complementaria de Leo AI (la de siempre: recibe la explicación y los ejemplos de Profe
    // Leo, no los repite, y tiene sus controles de calidad y su segundo intento). Writing no tiene «explain»: va a Riso.
    if (!c || !P.payload || P.payload.mode !== 'explain' || P.explicados[clave] || !PORQUE.test(q)) return null;
    P.explicados[clave] = 1;
    return Promise.resolve().then(function () { return LeoBackend.askLeoAI(P.payload); }).catch(function () { return { ok: false }; }).then(function (res) {
      var a = res && res.ok && res.answer;
      if (!a || typeof a.explanation !== 'string') {
        // Fallo pasajero: Riso responde con el mismo contexto (verificado por el servidor). Fallo definitivo (por ejemplo
        // el límite del día): se avisa, sin insistir.
        // Sin reintentos encadenados: Leo AI ya reintentó por su cuenta (con un tope de 2 llamadas reales). El alumno decide.
        delete P.explicados[clave];
        if (res && res.final) return { capa: 0, tipo: 'error', texto: (typeof leoAiFailText === 'function' ? leoAiFailText(res.reason) : 'No pude responder ahora.') };
        return { capa: 0, tipo: 'error', reintentar: true, texto: 'No pude preparar la explicación ahora. Toca «Reintentar» en unos segundos, o pregúntame de otra forma.' };
      }
      return { capa: 5, tipo: 'explicacion', texto: a.explanation, ej: a.example_en ? [[a.example_en, a.example_es || '']] : [], aviso: 'Generada con IA. Puede tener errores.', metrica: { c: 'ia', i: 'ejercicio', t: 'explicar' } };
    });
  }
  // La clase del tema del ejercicio: el MISMO enlace «Ver la clase» que muestra la corrección (sin IA, sin otro motor).
  function pasosClase() {
    try {
      var a = ULTIMO && ULTIMO.host && ULTIMO.ejercicio === P.ejercicio ? ULTIMO.host.querySelector('a[href*="via=rec"], a[href*="articulo-"], a[href*="/glosario/"]') : null;
      return a ? { intro: '', links: [{ href: a.getAttribute('href'), text: a.textContent.replace(/\s*↗\s*$/, '').trim() }], note: '' } : null;
    } catch (e) { return null; }
  }
  function pasosSiguientes() {
    var c = P.ejercicio, k = c && (c.itemId + '|' + c.respuestaAlumno);
    if (!c || !P.ctxApp || P.pasosVistos[k]) return null;
    // Si esos mismos pasos ya están a la vista debajo de la corrección, no se repiten dentro del chat.
    try { if (ULTIMO && ULTIMO.ejercicio === c && ULTIMO.host && ULTIMO.host.querySelector('[data-ai-next]')) { P.pasosVistos[k] = 1; return null; } } catch (e) {}
    try {
      var ns = typeof root.leoAiNextSteps === 'function' ? root.leoAiNextSteps(P.ctxApp) : null;
      if (ns && ns.links && ns.links.length) {
        P.pasosVistos[k] = 1;
        try { trackLeoEvent('leo_ai_next_shown', { tier: root.__leoMemberVerified === true ? 'member' : 'free', links: ns.links.length }); } catch (e) {}
        return { intro: ns.intro, links: ns.links, note: ns.note || '' };
      }
      var rp = typeof root.leoAiRepeatPractice === 'function' ? root.leoAiRepeatPractice(P.ctxApp) : null;
      if (rp) { P.pasosVistos[k] = 1; return { intro: '', links: [{ href: rp.href, text: rp.text }], note: '' }; }
    } catch (e) {}
    return null;
  }

  // «¿Cómo se pronuncia?» en un ejercicio: la palabra clave del ejercicio. Primero la pronunciación verificada del glosario
  // (con su ficha y su audio); si la expresión no está, prueba sus palabras; si ninguna está, Riso la explica sin inventar audios.
  function verificada(w) {
    var R = root.RisoTutor && root.RisoTutor._int, K = root.RISO_CONOCIMIENTO;
    if (!R || !K || !w) return false;
    try { return !!R.herramientaGlosario({ tipo: 'pronunciacion', objeto: w }, R.norm(w), K); } catch (e) { return false; }
  }
  function palabraParaPronunciar(c) {
    var w = c && c.clave;
    if (!w) return '';
    if (verificada(w)) return w;
    var partes = w.split(' ').filter(function (x) { return x.length > 1; }).sort(function (a, b) { return b.length - a.length; });
    for (var i = 0; i < partes.length; i++) if (verificada(partes[i])) return partes[i];
    return w;
  }
  var MAS_FACIL = /^¿?\s*expl[ií]camelo m[aá]s f[aá]cil\s*\??$/i;
  function concretar(q) {
    var c = P.ejercicio;
    if (c && /^¿?\s*c[oó]mo se pronuncia\s*\??$/i.test(q.trim())) {
      var w = palabraParaPronunciar(c);
      if (w) return { texto: '¿Cómo se pronuncia «' + w + '»?', sinContexto: true };
    }
    if (c && MAS_FACIL.test(q.trim())) return { texto: 'Explícamelo más fácil, con palabras sencillas pero sin perder exactitud.', sinContexto: false };
    // Traducir, conjugar, significado o pronunciación no dependen del ejercicio: primero las capas sin IA (herramientas,
    // glosario, fichas aprobadas). Solo si ninguna responde va a Gemma, y sin contexto, porque la pregunta se entiende sola.
    var R = root.RisoTutor && root.RisoTutor._int, tipo = R ? R.intencion(R.norm(q), false).tipo : '';
    return { texto: q, sinContexto: /^(traduccion|conjugacion|significado|pronunciacion)$/.test(tipo) };
  }

  function enviar(t, reintento) {
    t = String(t || '').trim(); if (!t || P.ocupado) return;
    t = t.replace(/\d(?:[ .-]?\d){12,18}/g, '[dato oculto]').replace(/\b(cvv2?|cvc2?|c[oó]digo de seguridad)(\s*(?:es|:|=)?\s*)\d{3,4}\b/gi, '$1$2[dato oculto]');   // nunca se muestra ni sale un número de tarjeta
    if (P.guionEscribir && !reintento) { var fg = P.guionEscribir; if (P.guionOps) { P.guionOps.remove(); P.guionOps = null; } P.q.value = ''; ajustar(); fg(t); return; }   // respuesta en la conversación guiada
    seguirEjercicioActual();
    P.ultimo = t; P.ocupado = true; ajustar();
    if (P.hola && !P.hola.__fuera) {   // la bienvenida grande deja espacio a la conversación: se recoge y se libera
      var h = P.hola; h.__fuera = true; h.style.height = h.offsetHeight + 'px'; void h.offsetHeight; h.classList.add('is-fuera');
      setTimeout(function () { if (P.holaApi) { P.holaApi.destruir(); P.holaApi = null; } h.remove(); }, 320);
    }
    if (!reintento) msgAlumno(t);
    P.q.value = ''; ajustar();
    var pensando = el('div', 'rsa-pensando', 'Riso AI está pensando…'), timer = setTimeout(function () { P.msgs.appendChild(pensando); bajar(); }, 250);
    if (P.riso) P.riso.estado('pensando');
    var reposo = function () { if (P.riso) P.riso.estado('neutro'); };
    // «¿Por qué?» otra vez sobre el mismo ejercicio: el alumno insiste porque todavía no lo entiende. No se supone que la
    // explicación anterior bastó: Riso lo explica desde otra perspectiva (insistencia), con el contexto del ejercicio.
    var kq = P.ejercicio && PORQUE.test(t) ? P.ejercicio.itemId + '|' + P.ejercicio.respuestaAlumno : null;
    P.insistir = !!(kq && P.porqueDado && P.porqueDado[kq]);
    // Al insistir, la pregunta que viaja dice que la anterior no sirvió (y no puede tomarse por la misma pregunta repetida).
    var conc = P.insistir ? { texto: '¿Por qué? Explícamelo de otra forma.', sinContexto: false } : concretar(t);
    function conRiso(texto, sinCtx) {
      return P.tutor.preguntar(texto, sinCtx || !P.ejercicio ? null : { itemId: P.ejercicio.itemId, fuente: 'academia', tema: P.ejercicio.tema, enunciado: P.ejercicio.enunciado, respuestaAlumno: P.ejercicio.respuestaAlumno, respuestaCorrecta: P.ejercicio.respuestaCorrecta });
    }
    // Preguntas de la academia (precios, cuenta, app, cursos...), escritas como sea: la respuesta oficial, sin IA (0 tokens).
    // Solo en la conversación libre y sin datos personales (esos los frena el motor con su aviso de siempre).
    var R0 = root.RisoTutor && root.RisoTutor._int;
    // «¿Qué practico hoy?», «¿cómo voy?», «¿en qué estoy fallando?», «practicar conversación»: riso-guia.js (sin IA, nunca inventado).
    // «Repasar mis errores» (riso/riso-repaso.js) y «olvida lo que hablamos» (riso/riso-memoria.js): sin IA.
    if (!P.ejercicio && !reintento && R0 && !R0.tienePII(t) && root.RisoRepaso && root.RisoRepaso.intencion(t)) {
      clearTimeout(timer); pensando.remove(); reposo(); P.ocupado = false; ajustar();
      return repasar();
    }
    if (!P.ejercicio && !reintento && root.RisoMemoria && root.RisoMemoria.pideBorrar(t)) {
      clearTimeout(timer); pensando.remove(); reposo();
      msgRiso({ capa: 1, texto: borrarMemoria() }); P.ocupado = false; ajustar(); return Promise.resolve();
    }
    var gi = (!P.ejercicio && !reintento && root.RisoGuia && R0 && !R0.tienePII(t)) ? root.RisoGuia.intencion(t) : null;
    if (gi) {
      return (gi.tipo === 'conversacion' ? conversar(gi.guion).then(function () { return null; }) : responderGuia(gi.tipo)).then(function (r) {
        clearTimeout(timer); pensando.remove(); reposo();
        if (r) msgRiso(r);
        if (r && P.tutor && P.tutor.anotar) P.tutor.anotar(t, r.texto);
      }).catch(function () { clearTimeout(timer); pensando.remove(); reposo(); }).then(function () { P.ocupado = false; ajustar(); });
    }
    // «¿En qué estoy fallando?», «¿qué tema debo repasar?»: lo dice el perfil del servidor (sin IA, nunca inventado).
    if (!P.ejercicio && !reintento && root.RisoSaber && root.RisoSaber.pideDificultades && R0 && !R0.tienePII(t) && root.RisoSaber.pideDificultades(t)) {
      return Promise.race([perfilRiso(), new Promise(function (ok) { setTimeout(function () { ok(null); }, 4000); })]).then(function (perfil) {
        clearTimeout(timer); pensando.remove(); reposo();
        var rd = root.RisoSaber.respuestaDificultades(perfil, planRiso(), root.RISO_CONOCIMIENTO);
        msgRiso({ capa: 1, texto: rd.texto, pasos: rd.link ? { intro: '', links: [{ text: rd.link.label, href: rd.link.href, key: 'practica-tema' }], note: '' } : null });
        if (P.tutor && P.tutor.anotar) P.tutor.anotar(t, rd.texto);
      }).catch(function () {}).then(function () { P.ocupado = false; ajustar(); });
    }
    // El cerebro completo sin IA (chatbot.js, LeoBotAPI.resolver; 22 dic 2026): libro de errores, cursos, tiempos, vocabulario,
    // práctica y seguimientos, el mismo que usa el chat gratis. Si no está seguro devuelve null y sigue el camino de siempre
    // hasta la IA. Con un ejercicio en pantalla, solo las preguntas que se entienden solas.
    if (!reintento && R0 && !R0.tienePII(t) && (!P.ejercicio || SOLA.test(R0.norm(t)))) {
      var convL = P.conv, tL = Date.now(), enEj = !!P.ejercicio;
      return resolverSinIA(t, enEj).then(function (r) {
        if (convL !== P.conv) { clearTimeout(timer); pensando.remove(); return; }
        if (!r || r.ia) {
          if (root.LeoBotAPI && root.LeoBotAPI.olvidar) root.LeoBotAPI.olvidar();
          if (!r || enEj) return resto();
          P.tiempoCtx = null; P.saberCtx = null; directo = true; return seguir();
        }
        clearTimeout(timer); pensando.remove(); reposo();
        P.tiempoCtx = null; P.saberCtx = null;
        if (r.nodo) { if (root.LeoBotAPI.dispositivo) root.LeoBotAPI.dispositivo(r.dispositivo); mostrarNodo(r.nodo); }
        else {
          var tm0 = String((r.tema && r.tema.id) || r.intencion || '').toLowerCase().replace(/[^a-z0-9:-]/g, '-').slice(0, 60);
          var m = msgRiso({ capa: 2, texto: r.texto, ej: r.ej, ref: r.ref, refTexto: r.refTexto, opciones: r.nodos.length ? r.nodos : null, pasos: r.links.length ? { intro: '', links: r.links, note: '' } : null, metrica: { c: 'codigo', i: 'explicacion', t: tm0 } });
          if (r.html && m) { var mp = el('div', 'riso-mapa'); mp.innerHTML = r.html; m.appendChild(mp); bajar(); }
          P.lote.push({ c: 'codigo', i: 'explicacion', t: tm0, ms: Date.now() - tL });
          if (P.tutor && P.tutor.anotar) P.tutor.anotar(t, r.texto + (r.ej && r.ej[0] ? ' Ejemplo mostrado: ' + r.ej[0][0] : ''));
        }
        P.ocupado = false; ajustar();
      });
    }
    var directo = false;   // true: el cerebro sin IA ya la vio y no estaba seguro, así que va a la IA sin pasar por capas menos exigentes
    return resto();
    function resto() {
    // Tiempos verbales (riso/riso-tiempos.js, 15 dic 2026): reglas revisadas, sin IA. Lo que aún no está aprobado no se
    // responde aquí: sigue a las capas de siempre (con IA si la cuenta la tiene).
    var TT = (!P.ejercicio && !reintento && root.RisoTiempos && R0 && !R0.tienePII(t)) ? root.RisoTiempos : null;
    var tm = TT ? ((P.tiempoCtx && TT.seguimiento(t, P.tiempoCtx)) || TT.responder(t, { verboEspanol: root.RisoSaber && root.RisoSaber.verboEspanol })) : null;
    if (!tm && TT && root.RisoTraductor) { var trd = root.RisoTraductor.responder(t); if (trd && !trd.noSe) tm = { texto: trd.texto, ej: trd.ej, tema: trd.tema, tiempo: null }; }
    if (tm && !tm.pendiente) {
      clearTimeout(timer); pensando.remove(); reposo();
      P.tiempoCtx = !tm.tiempo ? null : { tiempo: tm.tiempo, pide: tm.pide || null, verbo: tm.verbo || null, usados: tm.usados || (tm.ej || []).map(function (e) { return e[0]; }) };
      msgRiso({ capa: 2, texto: tm.texto, ej: tm.ej, ref: tm.ref, refTexto: tm.refTexto, metrica: { c: 'codigo', i: 'tiempo', t: tm.tema || '' } });
      if (P.tutor && P.tutor.anotar) P.tutor.anotar(t, tm.texto);
      P.ocupado = false; ajustar(); return Promise.resolve();
    }
    if (TT) P.tiempoCtx = null;
    // «¿y para Android?» justo después de una respuesta de la academia: se completa con ese contexto (sin IA).
    var sg = (!P.ejercicio && !reintento && root.RisoSaber && R0 && !R0.tienePII(t) && P.saberCtx) ? root.RisoSaber.seguimiento(t, P.saberCtx) : null;
    var tq = sg && sg.texto ? sg.texto : t;
    var sab = (!P.ejercicio && !reintento && root.RisoSaber && R0 && !R0.tienePII(t)) ? root.RisoSaber.responder(tq) : null;
    P.saberCtx = sab ? { nodo: sab.nodo } : null;
    if (sab) {
      clearTimeout(timer); pensando.remove(); reposo();
      return cargarAyuda().then(function (ok) {
        if (ok && root.LeoBotAPI.nodo(sab.nodo)) { if (root.LeoBotAPI.dispositivo) root.LeoBotAPI.dispositivo(root.RisoSaber.dispositivo(tq)); mostrarNodo(sab.nodo); }
        else msgRiso({ capa: 1, texto: 'No pude abrir esa respuesta ahora. Inténtalo de nuevo en un momento.' });
      }).then(function () { P.ocupado = false; ajustar(); });
    }
    // «¿Cómo se dice gato?»: si la palabra está en el vocabulario del sitio, se responde sin IA.
    var trad = (!P.ejercicio && !reintento && root.RisoSaber && R0 && !R0.tienePII(t)) ? root.RisoSaber.traducir(t) : null;
    if (trad) {
      clearTimeout(timer); pensando.remove(); reposo();
      msgRiso({ capa: 2, texto: trad.texto, ej: trad.ej });
      if (P.tutor && P.tutor.anotar) P.tutor.anotar(t, trad.texto);
      P.ocupado = false; ajustar(); return Promise.resolve();
    }
    // «Sabe todo el sitio» (riso/riso-sitio.js, sin IA, 0 tokens): si lo que sigue iría a la IA, primero las clases y el glosario
    // del Profe Leo, solo con una coincidencia clara. Si no hay, la pregunta sigue a la IA del servidor como siempre.
    if (!P.ejercicio && !reintento && R0 && !R0.tienePII(t)) {
      var convS = P.conv;
      return sitioPrimero(t).then(function (rs) {
        if (!rs || convS !== P.conv) return seguir();
        clearTimeout(timer); pensando.remove(); reposo();
        msgRiso({ capa: 2, texto: rs.texto, ej: rs.ej, ref: rs.ref, refTexto: rs.refTexto });
        recordarTema({ id: rs.ref, l: rs.titulo });
        if (P.tutor && P.tutor.anotar) P.tutor.anotar(t, rs.texto + (rs.ej && rs.ej[0] ? ' Ejemplo mostrado: ' + rs.ej[0][0] : ''));
        P.lote.push({ c: 'biblioteca', i: 'explicacion', t: 'sitio', ms: 0 });   // «biblioteca»: contenido revisado del sitio, sin IA (el servidor ya acepta esa capa)
        try { trackLeoEvent('riso_sitio', { fuente: rs.fuente || '' }); } catch (e) {}
        P.ocupado = false; ajustar();
      });
    }
    return seguir();
    }
    function seguir() {
    var porque = P.insistir ? null : explicarPorQue(t);
    // Si la explicación de Leo AI falló por algo pasajero, la misma pregunta la responde Riso (recuperación).
    var tarea = directo ? P.tutor.preguntar(conc.texto, {}).then(function (x) {   // {}: contexto vacío, salta las capas fijas
      return x && x.capa === 0 && /^(cuota|limite_servidor|frecuencia|presupuesto)$/.test(x.tipo || '') ? conRiso(conc.texto, true) : x;   // sin cupo: mejor una respuesta revisada que ninguna
    }) : porque || conRiso(conc.texto, conc.sinContexto);
    var conv = P.conv;
    return Promise.resolve(tarea).then(function (r) {
      clearTimeout(timer); pensando.remove(); reposo();
      if (conv !== P.conv) return;   // llegó tarde: el alumno ya está en otro ejercicio u otra conversación
      if (porque && r.capa === 5 && P.tutor.anotar) P.tutor.anotar(t, r.texto + (r.ej && r.ej[0] ? ' Ejemplo mostrado: ' + r.ej[0][0] : ''));
      if (kq && r.capa === 5) { P.porqueDado = P.porqueDado || {}; P.porqueDado[kq] = 1; }
      // Respuesta breve de respaldo (no había nada nuevo sin repetir): se ofrece la clase del tema, el mismo enlace de la corrección.
      if (kq && r.capa === 5 && !porque && P.ultimoBreve) { var cl = pasosClase(); if (cl) r = Object.assign({}, r, { pasos: cl }); }
      if (P.ejercicio && PORQUE.test(t) && r.capa === 5 && !r.pasos) { var ps = pasosSiguientes(); if (ps) r = Object.assign({}, r, { pasos: ps }); }
      var mr = msgRiso(r);
      if (!P.ejercicio && !r.pasos) practicaTrasExplicar(mr, t, r);
    }).catch(function () { clearTimeout(timer); pensando.remove(); reposo(); if (conv === P.conv) msgRiso({ capa: 0, tipo: 'error', reintentar: true, texto: 'No pude responder ahora. Toca «Reintentar» en unos segundos.' }); })
      .then(function () { if (conv === P.conv) { P.ocupado = false; P.insistir = false; ajustar(); } });
    }
  }
  // Con un ejercicio en pantalla, solo estas se entienden sin él: una frase entre comillas, un curso, una forma de una palabra.
  var SOLA = /^(?:(?:hay|tienen|donde esta|llevame a|quiero (?:el|un)) .*\bcursos?\b|(?:cual es )?(?:el )?(?:comparativo|superlativo|plural|pasado|participio|gerundio|tercera persona) de |conjuga |que significa |como se dice )/;
  function resolverSinIA(t, solo) {
    return Promise.race([cargarAyuda().then(function (ok) {
      if (!ok || !root.LeoBotAPI.resolver) return null;
      if (solo) root.LeoBotAPI.olvidar();
      return root.LeoBotAPI.resolver(t);
    }).catch(function () { return null; }), new Promise(function (ok) { setTimeout(function () { ok(null); }, 6000); })]);
  }
  // ¿La respondería el motor sin IA? Se prueba con un motor local SIN modelo (cupo 0): si contesta (herramientas, glosario,
  // fichas) o la frena un filtro, va por el camino de siempre. Solo lo que iría a la IA se busca en el sitio. Nunca con
  // seguimientos («¿y en negativo?»), correcciones de frases ni preguntas compuestas: esas dependen de la conversación.
  var SITIO = null;
  function sitioPrimero(t) {
    try {
      var R = root.RisoTutor._int, n = R.norm(t), conHist = !!(P.tutor && P.tutor.historialEnviable && P.tutor.historialEnviable().length);
      var tipo = R.intencion(n, conHist).tipo;
      if (/^(seguimiento|correccion)$/.test(tipo) || (R.esCompuesta && R.esCompuesta(t, n))) return Promise.resolve(null);
      P.tutorLocal = P.tutorLocal || root.RisoTutor.crear({ plan: 'visitante' });
      return P.tutorLocal.preguntar(t).then(function (r) {
        if (!r || r.capa !== 0 || r.tipo !== 'cuota') return null;
        if (!SITIO) SITIO = (root.RisoSitio ? Promise.resolve(true) : cargar(BASE + 'riso-sitio.js?v=' + V).then(function () { return !!root.RisoSitio; }, function () { SITIO = null; return false; }));
        return Promise.race([SITIO.then(function (ok) { return ok ? root.RisoSitio.responder(t, RAIZ, V) : null; }), new Promise(function (ok) { setTimeout(function () { ok(null); }, 4000); })]);
      }).catch(function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }

  // Una conversación por ejercicio e intento (o la conversación libre): su historial para el modelo y sus mensajes en
  // pantalla. Al abrir el chat desde otro ejercicio se guarda la actual y se recupera la de ese ejercicio si ya existía;
  // si no, empieza una limpia. Nunca viaja el contexto de otro ejercicio. Sin preguntar al alumno.
  var MAX_CONVS = 8;
  function claveConv(c) { return c ? String(c.itemId || c.enunciado || '') + '|' + String(c.respuestaAlumno || '') : 'general'; }
  function cambiarConversacion(c, payload, ctxApp) {
    var k = claveConv(c);
    if (P.tutor && P.clave === k) { ponerEjercicio(c, payload, ctxApp); return false; }
    if (P.tutor) {
      var nodos = Array.prototype.slice.call(P.msgs.childNodes);
      nodos.forEach(function (n) { n.remove(); });
      P.convs[P.clave] = { tutor: P.tutor, nodos: nodos, porqueDado: P.porqueDado, usado: Date.now() };
      var ks = Object.keys(P.convs);
      if (ks.length > MAX_CONVS) { ks.sort(function (a, b) { return P.convs[a].usado - P.convs[b].usado; }); delete P.convs[ks[0]]; }
    }
    var g = P.convs[k]; delete P.convs[k];
    P.clave = k;
    if (root.LeoBotAPI && root.LeoBotAPI.olvidar) root.LeoBotAPI.olvidar();
    if (g) {
      var usadas = P.tutor ? P.tutor.metricas().usadasHoy : 0;
      P.conv++; P.ocupado = false; P.insistir = false;   // una respuesta pendiente de otra conversación ya no se mostrará
      P.tutor = g.tutor; P.porqueDado = g.porqueDado || {};
      if (P.tutor.sincronizarUso) P.tutor.sincronizarUso(usadas);
      g.nodos.forEach(function (n) { P.msgs.appendChild(n); });
    } else nuevoTutor();
    ponerEjercicio(c, payload, ctxApp);
    bajar();
    return !g;
  }
  // Si con el panel abierto aparece la corrección de OTRO ejercicio (por ejemplo, con el teclado detrás del panel), la
  // conversación pasa a ese ejercicio antes de enviar nada: nunca se pregunta con el ejercicio anterior.
  function seguirEjercicioActual() {
    if (!P || !P.ejercicio || !ULTIMO || !ULTIMO.host || !ULTIMO.host.isConnected || ULTIMO.ejercicio === P.ejercicio) return;
    if ((ULTIMO.n || 0) <= (P.vistoN || 0) || claveConv(ULTIMO.ejercicio) === P.clave) return;   // no es una corrección nueva
    entrarEjercicio({ ejercicio: ULTIMO.ejercicio, payload: ULTIMO.payload, ctx: ULTIMO.ctx, explicacion: ULTIMO.explicacion }, true);
  }
  // La explicación que el alumno YA recibió debajo de la corrección entra a la conversación de ese ejercicio tal cual: no se
  // vuelve a generar (sin llamada nueva) y Riso la tiene en cuenta en lo que sigue. Una sola vez por ejercicio e intento.
  function sembrar(c, explicacion) {
    var k = c.itemId + '|' + c.respuestaAlumno;
    if (!explicacion || !explicacion.texto || P.sembrado[k]) return false;
    P.sembrado[k] = 1; P.explicados[k] = 1; P.porqueDado[k] = 1;
    msgRiso({ capa: 1, texto: explicacion.texto, ej: explicacion.ej, aviso: 'Es la explicación que te di debajo del ejercicio.' });
    if (P.tutor.anotar) P.tutor.anotar('Explícame más', explicacion.texto + (explicacion.ej[0] ? ' Ejemplo mostrado: ' + explicacion.ej[0][0] : ''));
    return true;
  }
  // Entrar a la conversación de un ejercicio: la suya (o una nueva) y, si Riso ya lo explicó debajo de la corrección, esa
  // explicación entra tal cual (sin pedirla otra vez). aviso: el cambio fue automático (se dice en una línea).
  function entrarEjercicio(opts, aviso) {
    P.vistoN = ULTIMO ? (ULTIMO.n || 0) : 0;
    var nuevo = cambiarConversacion(opts.ejercicio, opts.payload, opts.ctx);
    var k = opts.ejercicio.itemId + '|' + opts.ejercicio.respuestaAlumno;
    if (aviso && nuevo) msgRiso({ capa: 1, texto: 'Ahora hablamos del ejercicio «' + opts.ejercicio.enunciado.slice(0, 90) + '».' });
    if (sembrar(opts.ejercicio, opts.explicacion)) {
      if (!aviso) msgRiso({ capa: 1, texto: '¿Qué parte no te quedó clara? Puedo explicártelo de otra forma, darte más ejemplos o resolver otra duda.' });
    } else if (nuevo && !aviso) msgRiso({ capa: 1, texto: opts.ejercicio.acerto ? '¡Bien hecho! Si quieres, te doy otro ejemplo, un truco para recordarlo o resolvemos otra duda.' : '¿Qué parte no te quedó clara? Puedo explicarte por qué, darte otro ejemplo o ayudarte con la pronunciación.' });
  }
  // Cupo real del servidor (modo chat_status: sin IA, 0 neuronas). Una sola petición aunque la pidan varias conversaciones a
  // la vez. Lo usa el motor solo cuando el cupo guardado dice «límite».
  var REVISANDO = null;
  function revisarCupo() {
    if (REVISANDO) return REVISANDO;
    REVISANDO = consultarEstado(true).then(function (st) {
      if (!st || st.enabled !== true) return null;
      ESTADO = st;
      return { cupo: st.cupo || 0, usadas: st.usadas || 0 };
    }).catch(function () { return null; }).then(function (r) { REVISANDO = null; return r; });
    return REVISANDO;
  }
  // Un motor por conversación: el historial que viaja al modelo y las respuestas ya dadas pertenecen a UN ejercicio (o a la
  // conversación libre). El uso del día se conserva.
  function nuevoTutor() {
    var plan = ESTADO.member ? 'miembro' : 'gratis', usadas = P.tutor ? P.tutor.metricas().usadasHoy : (ESTADO.usadas || 0);
    root.RisoTutor.CONFIG.cuotaDiaria[plan] = ESTADO.cupo || 0;
    P.porqueDado = {};
    P.conv++; P.ocupado = false; P.insistir = false;   // una respuesta pendiente de la conversación anterior ya no se mostrará
    P.tiempos = P.tiempos || [];
    P.tutor = root.RisoTutor.crear({ plan: plan, usadasHoy: usadas, generar: generar, revisarCupo: revisarCupo, tiempos: P.tiempos,
      medir: function (m) { P.lote.push(m); if (P.lote.length >= 20) enviarLote(); } });
  }
  var foco = null;
  function abrir(opts) {
    opts = opts || {};
    if (!ESTADO) return;
    if (!P) crearPanel();
    foco = d.activeElement;
    P.raiz.hidden = false; d.documentElement.classList.add('rsa-abierto');
    if (P.riso) { P.riso.estado('bienvenida'); clearTimeout(P.tRep); P.tRep = setTimeout(function () { if (P.riso && !P.ocupado) P.riso.estado('neutro'); }, 2600); }
    if (!P.hola && !P.msgs.childNodes.length) { P.hola = el('div', 'rsa-hola'); P.hola.setAttribute('aria-hidden', 'true'); P.msgs.appendChild(P.hola); animar(P.hola, 128, 'bienvenida').then(function (api) { P.holaApi = api; setTimeout(function () { api.estado('neutro'); }, 3200); }, function () { P.hola.remove(); }); }
    return motorListo().then(function () {
      perfilRiso();   // se pide una vez al abrir (queda guardado en la sesión); nunca retrasa la conversación
      // El saludo solo abre una conversación general; en la de un ejercicio, Riso va directo al grano.
      if (!P.tutor) { nuevoTutor(); P.clave = 'general'; if (!opts.ejercicio && !(ULTIMO && ULTIMO.host && ULTIMO.host.isConnected)) msgRiso({ capa: 1, texto: root.RisoTutor.CONFIG.saludo }); }
      // Desde la barra superior o Inicio: si en pantalla sigue la corrección de un ejercicio, la conversación es sobre ese
      // ejercicio; si no (pasó al siguiente, o no hay ejercicio), es una conversación libre. Nunca la del ejercicio anterior.
      if (!opts.ejercicio && ULTIMO && ULTIMO.host && ULTIMO.host.isConnected) opts = { ejercicio: ULTIMO.ejercicio, payload: ULTIMO.payload, ctx: ULTIMO.ctx, explicacion: ULTIMO.explicacion };
      if (opts.ejercicio) {
        // Otro ejercicio (o intento): su propia conversación, la que ya tenía o una nueva. Nada del ejercicio anterior.
        entrarEjercicio(opts, false);
      } else if (P.ejercicio || !P.chips.childNodes.length) {
        P.vistoN = ULTIMO ? (ULTIMO.n || 0) : 0;
        // conversación libre: la general (sin el contexto de ningún ejercicio); si empieza ahora, Riso saluda
        if (cambiarConversacion(null, null) && !P.msgs.childNodes.length) msgRiso({ capa: 1, texto: root.RisoTutor.CONFIG.saludo });
      }
      if (!opts.ejercicio && !P.ejercicio) saludoMemoria().then(function (dicho) { if (!dicho) acompanar(); });
      setTimeout(function () { try { P.q.focus({ preventScroll: true }); } catch (e) {} }, 60);
    }).catch(function () { msgRiso({ capa: 0, tipo: 'error', texto: 'No pude abrir a Riso AI. Revisa tu conexión e inténtalo de nuevo.' }); });
  }
  function cerrar() { if (!P) return; P.raiz.hidden = true; d.documentElement.classList.remove('rsa-abierto'); enviarLote(); try { if (foco && foco.focus) foco.focus({ preventScroll: true }); } catch (e) {} }

  // ---------- 4. Acceso desde toda la academia: barra superior e Inicio ----------
  // La ayuda oficial (chatbot.js: árbol, contacto y reportes). En las páginas que no la cargan (la academia), se carga solo
  // cuando hace falta, con su hoja de estilos. Devuelve una promesa que se cumple cuando LeoBotAPI está lista.
  var AYUDA = null;
  function cargarAyuda() {
    if (root.LeoBotAPI) return Promise.resolve(true);
    if (AYUDA) return AYUDA;
    if (!d.querySelector('link[href^="chatbot.css"]')) { var l = el('link'); l.rel = 'stylesheet'; l.href = 'chatbot.css?v=' + V; d.head.appendChild(l); }
    AYUDA = cargar('chatbot.js?v=' + V).then(function () {
      return new Promise(function (ok) { var n = 0; (function esperar() { if (root.LeoBotAPI || ++n > 40) return ok(!!root.LeoBotAPI); setTimeout(esperar, 50); })(); });
    }).catch(function () { AYUDA = null; return false; });
    return AYUDA;
  }
  function abrirAyuda(nodo) { return cargarAyuda().then(function (ok) { if (ok) root.LeoBotAPI.abrir(nodo || 'root'); else location.href = 'index.html#contacto'; }); }
  function botonBarra() {
    if (d.getElementById('risoTop')) return;
    var help = d.getElementById('v2Help'); if (!help || !help.parentNode) return;
    // Un solo panel: con Riso activo, el botón de ayuda abre a Riso (inglés, cuenta, pagos, reportes y navegación en la misma
    // conversación). La ayuda oficial se carga solo cuando hace falta mostrar una respuesta suya.
    if (!help.dataset.riso) {
      help.dataset.riso = '1';
      help.addEventListener('click', function (e) { e.stopImmediatePropagation(); abrir({ ayuda: true }); }, true);
    }
    // Un solo asistente visible: la ayuda de la barra (la de siempre, con el árbol oficial y los reportes) se presenta como
    // Riso y desde ella se abre también el chat de inglés. No se agrega un segundo botón.
    help.setAttribute('aria-label', 'Ayuda: abrir a Riso AI'); help.title = 'Riso AI';
    if (!help.querySelector('.rsa-top__av')) { help.innerHTML = ''; help.appendChild(avatar('rsa-top__av', 'neutro')); help.classList.add('rsa-top'); }
  }
  function tarjetaInicio() {
    var hoy = d.getElementById('v2HoyT'); if (!hoy) return;
    var cont = hoy.parentNode; if (!cont || cont.querySelector('.rsa-tarea')) return;
    var a = el('button', 'v2-task rsa-tarea'); a.type = 'button';
    var ic = el('span', 'v2-task__ic rsa-tarea__ic'), fijoI = avatar('rsa-tarea__av', 'neutro'); ic.appendChild(fijoI); a.appendChild(ic);
    var hoyK = 'icl.riso.saludo', hoyV = new Date().toDateString(), saluda = false; try { saluda = localStorage.getItem(hoyK) !== hoyV; if (saluda) localStorage.setItem(hoyK, hoyV); } catch (e) {}
    animar(ic, 72, saluda ? 'bienvenida' : 'neutro', fijoI).then(function (api) { if (saluda) setTimeout(function () { api.estado('neutro'); }, 3000); }, function () {});
    var t = el('span'); t.appendChild(el('b', null, 'Pregúntale a Riso AI')); t.appendChild(el('small', null, 'Tus dudas de inglés, cuando las tengas')); a.appendChild(t);
    a.addEventListener('click', function () { abrir(); });
    var meta = d.getElementById('v2Goal');
    if (meta && meta.parentNode === cont) cont.insertBefore(a, meta); else cont.appendChild(a);
  }
  // ---------- 5. Riso presenta las recomendaciones automáticas de la plataforma ----------
  // No hay otro motor ni IA: los diagnósticos, textos, enlaces y destinos son los que ya calcula app.js con los resultados
  // reales del alumno (sessionInsight, «Para reforzar», «Hoy te conviene», patrones de error, el porqué de la sesión
  // recomendada). Riso solo firma el bloque, una vez. Cero llamadas a Gemma, cero neuronas.
  var RECOMENDACIONES = [
    ['.session-summary .sess-insight', 'Lo que noté en tu sesión'],
    ['.diag-today-card', 'Según tus resultados'],
    ['.mistake-patterns', 'Lo que noté en tus errores']
  ];
  function firma(caption) {
    var f = el('div', 'rsa-rec'); f.appendChild(avatar('rsa-rec__av', 'neutro')); f.appendChild(el('b', null, 'Riso AI'));
    if (caption) f.appendChild(el('span', null, caption));
    return f;
  }
  function firmarRecomendaciones() {
    RECOMENDACIONES.forEach(function (r) {
      d.querySelectorAll(r[0]).forEach(function (b) {
        if (b.closest('.rsa') || b.querySelector(':scope > .rsa-rec') || b.parentElement.closest('.rsa-firmado')) return;
        b.classList.add('rsa-firmado'); b.insertBefore(firma(r[1]), b.firstChild);
      });
    });
    // «Lo que vemos en tus respuestas» (diagnóstico del progreso): la tarjeta que contiene la lista de hallazgos.
    d.querySelectorAll('.diag-card > .diag-insights').forEach(function (l) {
      var b = l.parentElement; if (b.closest('.rsa-firmado') || b.querySelector(':scope > .rsa-rec')) return;
      b.classList.add('rsa-firmado'); b.insertBefore(firma('Lo que noté en tus respuestas'), b.firstChild);
    });
    // Botones de análisis creados antes de que Riso se activara («Analizar mi sesión con Leo AI»): mismo botón, con su nombre.
    d.querySelectorAll('.leo-ai-btn span').forEach(function (t) { if (/ con Leo AI$/.test(t.textContent)) t.textContent = t.textContent.replace(/ con Leo AI$/, ' con Riso AI'); });
    // El porqué de la recomendación principal (Inicio y Practicar): la misma línea, con Riso al lado.
    d.querySelectorAll('.v2-next__why').forEach(function (w) {
      if (w.querySelector('.rsa-why__av') || w.closest('.v2-home')) return;   // en Inicio, Riso ya tiene su tarjeta: una sola aparición
      w.classList.add('rsa-why'); w.insertBefore(avatar('rsa-why__av', 'neutro'), w.firstChild);
    });
  }
  function vigilar() {
    var pendiente = false;
    new MutationObserver(function () { if (pendiente) return; pendiente = true; requestAnimationFrame(function () { pendiente = false; botonBarra(); tarjetaInicio(); firmarRecomendaciones(); }); })
      .observe(d.body, { childList: true, subtree: true });
    botonBarra(); tarjetaInicio(); firmarRecomendaciones();
  }

  function activar(st) {
    ESTADO = st; root.__risoActivo = true; d.documentElement.classList.add('riso-on');
    var css = el('link'); css.rel = 'stylesheet'; css.href = BASE + 'riso-academia.css?v=' + V; d.head.appendChild(css);
    vigilar();
    try { root.dispatchEvent(new CustomEvent('riso:activo')); } catch (e) {}
    if (/[?&#]riso=1\b/.test(location.search + location.hash)) abrir();
  }

  root.RisoAcademia = { registro: registro, presentar: presentar, trasExplicar: trasExplicar, decorar: decorar, abrir: abrir, cerrar: cerrar, _int: { contextoDe: contextoDe, prefijo: prefijo, PORQUE: PORQUE, claveDe: claveDe, firmarRecomendaciones: firmarRecomendaciones } };
  consultarEstado().then(function (st) { if (st && st.enabled === true) activar(st); });
})(typeof window !== 'undefined' ? window : this);
