/* =========================================================
   Riso AI · «Repasa mis errores» (dic 2026). Sin IA y sin costo.
   Una mini charla con 5 errores GUARDADOS de verdad del alumno (tabla mistake_stats, la misma de «Mis errores» y del
   repaso del Plan): Riso muestra el ejercicio tal cual está en el sitio, la persona responde (botones en orden aleatorio
   o escribiendo), Riso corrige con la explicación del propio ejercicio y, al final, un resumen y el repaso del Plan.
   - Solo miembros con sesión. Cuenta gratis: se explica que es de la membresía, sin presión. Sin errores: se dice.
   - El progreso se marca con el MISMO mecanismo del sitio: LeoBackend.applyMistakeResults (RPC apply_mistake_results,
     con los permisos que el alumno ya tiene; el servidor decide «recuperado» con sus reglas de siempre). Nada nuevo en
     el servidor. Si no se puede guardar, se dice con honestidad.
   - Ejercicios que se pueden hacer en el chat: gramática (elegir, completar, encontrar el error) y vocabulario (quiz).
     Listening y Writing se repasan en su página («Mis errores»), porque necesitan audio o texto libre.
   ========================================================= */
(function (root) {
  'use strict';
  if (root.RisoRepaso) return;
  var N_ITEMS = 5;
  var DATA_V = '20261219na';   // la versión de data.js que cargan las páginas (lo comprueba tools/tests/riso-repaso.test.js)
  var ENL = { repaso: 'errores.html?modo=rapido', hoy: 'plan-estudio.html?empezar=1', gratis: 'practica.html', cuenta: 'miembros.html' };

  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`´]/g, '\'').replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  // «repasar mis errores», «quiero repasar mis errores», «repaso de mis errores», «practicar mis errores», «mis fallos»...
  var RE_INT = /\b(repas\w*|practic\w*|revis\w*|corregir|trabajar|hacer|ver)\b.{0,25}\b(mis|los|de mis)?\s*(errores|errore|erores|fallos|equivocaciones)\b|^(mis )?(errores|erores) guardados$|^repaso de (mis )?errores$|^repasa mis errores$/;
  // 9 dic 2026: «quiero repasar lo que fallé ayer», «practicar en lo que me equivoqué».
  var RE_INT2 = /\b(repas\w*|practic\w*|revis\w*)\b.{0,20}\b(lo que|las que|los que|en lo que|donde)\s+(falle|falles|me equivoque|me equivoco|me sale mal|fallo)\b/;
  function intencion(q) { var n = norm(q); return n.length <= 80 && (RE_INT.test(n) || RE_INT2.test(n)) && !/\b(comunes|tipicos|frecuentes de|que cometen|del libro)\b/.test(n) && !/^(como|cuando|por que|porque|donde) /.test(n); }

  function mezclar(arr, rnd) { var a = arr.slice(), r = rnd || Math.random; for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function bancos(ctx) {
    var B = ctx && ctx.bancos;
    if (B) return B;
    try { if (typeof GRAMMAR_BANK !== 'undefined' && typeof VOCAB_BANK !== 'undefined') return { grammar: GRAMMAR_BANK, vocab: VOCAB_BANK }; } catch (e) {}   // eslint-disable-line no-undef
    return null;
  }
  // Los bancos de práctica (data.js) solo se descargan si la página no los tiene y la persona pidió el repaso.
  var CARGA = null;
  function cargarBancos(ctx) {
    if (bancos(ctx)) return Promise.resolve(true);
    if (CARGA) return CARGA;
    CARGA = new Promise(function (ok) {
      try {
        var ya = document.querySelector('script[src*="data.js"]:not([src*="-data.js"])');
        if (ya && !bancos(ctx)) { ya.addEventListener('load', function () { ok(!!bancos(ctx)); }); setTimeout(function () { ok(!!bancos(ctx)); }, 8000); return; }
        var s = document.createElement('script'); s.src = (ctx.base || '') + 'data.js?v=' + DATA_V; s.async = true;
        s.onload = function () { ok(!!bancos(ctx)); }; s.onerror = function () { CARGA = null; ok(false); };
        document.head.appendChild(s);
      } catch (e) { CARGA = null; ok(false); }
    });
    return CARGA;
  }
  // Índice id -> { kind, item, topic } (igual que getMistakesItemIndex de app.js, solo gramática y vocabulario).
  function indice(B) {
    var ix = {};
    Object.keys(B.grammar || {}).forEach(function (lv) { (B.grammar[lv] || []).forEach(function (v) { v.forEach(function (g) { (g.items || []).forEach(function (it) { ix[it.id] = { kind: 'grammar', item: it, topic: g.topic || null }; }); }); }); });
    Object.keys(B.vocab || {}).forEach(function (lv) { (B.vocab[lv] || []).forEach(function (v) { v.forEach(function (it) { ix[it.id] = { kind: 'vocab', item: it, topic: null }; }); }); });
    return ix;
  }
  function enChat(f) {
    if (!f || !f.item) return false;
    var it = f.item;
    if (f.kind === 'vocab') return !!(it.quiz && it.quiz.options && it.quiz.options.length >= 2 && typeof it.quiz.correct === 'number');
    if (it.type === 'choice') return !!(it.options && it.options.length >= 2 && typeof it.correct === 'number');
    if (it.type === 'fill') return !!(it.sentence && it.bank && it.correct);
    if (it.type === 'error') return !!(it.wrong && it.right && it.wrongWord);
    return false;
  }
  // Errores activos, los más fallados primero y, a igualdad, los más recientes. Solo los que se pueden hacer aquí.
  function elegir(filas, ix, n) {
    var activos = (filas || []).filter(function (s) { return s && s.status === 'active'; });
    activos.sort(function (a, b) { return ((+b.fail_count || 0) - (+a.fail_count || 0)) || (String(b.last_seen_at || '') > String(a.last_seen_at || '') ? 1 : String(b.last_seen_at || '') < String(a.last_seen_at || '') ? -1 : 0); });
    var out = [];
    activos.forEach(function (s) { if (out.length < (n || N_ITEMS) && enChat(ix[s.item_id])) out.push({ id: s.item_id, f: ix[s.item_id] }); });
    return { lista: out, activos: activos.length };
  }
  // El ejercicio en forma de pregunta del chat: texto, frase de ejemplo y opciones (con cuál es la correcta).
  function pregunta(x, rnd) {
    var it = x.f.item;
    if (x.f.kind === 'vocab') {
      var q = it.quiz, ops = q.options.map(function (o, i) { return { label: String(o), ok: i === q.correct }; });
      return { instr: 'Vocabulario. Elige la opción correcta.', ej: [[q.prompt, '']], ops: mezclar(ops, rnd), correcta: q.options[q.correct], explain: q.explain || '', ejemplo: (it.examples || [])[0] };
    }
    if (it.type === 'choice') {
      var o2 = it.options.map(function (o, i) { return { label: String(o), ok: i === it.correct }; });
      return { instr: 'Elige la opción correcta.', ej: [[it.prompt, it.translation || '']], ops: mezclar(o2, rnd), correcta: it.options[it.correct], explain: it.explain || '', ejemplo: (it.examples || [])[0] };
    }
    if (it.type === 'fill') {
      var frase = it.sentence.map(function (w, i) { return i === it.blankIndex ? '___' : w; }).join(' ').replace(/\s+([.,?!])/g, '$1');
      var o3 = it.bank.map(function (w) { return { label: String(w), ok: w === it.correct }; });
      return { instr: 'Completa la frase.', ej: [[frase, it.translation || '']], ops: mezclar(o3, rnd), correcta: it.correct, explain: it.explain || '', ejemplo: (it.examples || [])[0] };
    }
    // error: las palabras de la frase en su orden (como en el sitio: «toca la palabra incorrecta»)
    var tk = it.wrong.split(' '), limpio = tk.map(function (w) { return w.replace(/[.,?!]/g, ''); }), malas = it.wrongWord.split(' '), ini = -1;
    for (var i = 0; i <= limpio.length - malas.length; i++) if (limpio.slice(i, i + malas.length).join(' ') === it.wrongWord) { ini = i; break; }
    var o4 = limpio.map(function (w, k) { return { label: w, ok: ini >= 0 && k >= ini && k < ini + malas.length }; });
    return { instr: 'Encuentra el error: toca la palabra incorrecta.', ej: [[it.wrong, it.translation || '']], ops: o4, correcta: it.right, explain: it.explain || '', ejemplo: (it.examples || [])[0], error: true };
  }
  function evaluarEscrito(p, txt) {
    var n = norm(txt);
    if (!n) return null;
    var op = p.ops.filter(function (o) { return norm(o.label) === n; })[0];
    if (op) return op;
    if (p.error && norm(p.correcta) === n) return { label: txt, ok: true };   // escribió la frase ya corregida
    return { label: txt, ok: false };
  }

  // ui: { decir({texto, ej}), alumno(t), opciones([{label, fn}|{label, href}|{label, to}]), escribir(fn|null), fin(rs) }
  // ctx: { plan: 'miembro'|'gratis'|'cuenta'|'visitante', backend: LeoBackend, base, rnd, bancos (pruebas) }
  function correr(ui, ctx) {
    ctx = ctx || {};
    var plan = ctx.plan;
    if (plan === 'cuenta') {   // hay sesión, pero esta página no puede consultar la cuenta: no se supone nada
      ui.decir({ texto: 'Desde esta página no puedo ver tus errores guardados. Ábreme desde tu panel y los repasamos juntos.' });
      ui.opciones([{ label: 'Ir a mi panel', href: ENL.cuenta }]);
      ui.fin(null); return Promise.resolve({ estado: 'cuenta' });
    }
    if (plan === 'visitante' || !plan) {
      ui.decir({ texto: 'Para repasar tus errores necesito saber cuáles son, y eso solo lo guardo con una cuenta. Repasarlos aquí conmigo es parte de la membresía; con una cuenta gratis ya guardo tu progreso. No pide tarjeta.' });
      ui.opciones([{ label: 'Crear mi cuenta gratis', href: ENL.cuenta }, { label: 'Practicar gratis', href: ENL.gratis }]);
      ui.fin(null); return Promise.resolve({ estado: 'visitante' });
    }
    if (plan !== 'miembro') {
      ui.decir({ texto: 'Repasar tus errores aquí conmigo es parte de la membresía. Con tu cuenta gratis puedes seguir con tu práctica de hoy, y cuando quieras te cuento qué incluye la membresía.' });
      ui.opciones([{ label: 'Practicar gratis', href: ENL.gratis }, { label: '¿Qué incluye la membresía?', to: 'members' }]);
      ui.fin(null); return Promise.resolve({ estado: 'gratis' });
    }
    var LB = ctx.backend;
    if (!LB || typeof LB.getMistakeStats !== 'function') { sinDatos(); return Promise.resolve({ estado: 'sin-datos' }); }
    function sinDatos() {
      ui.decir({ texto: 'Ahora no pude revisar tus errores guardados, así que no te voy a inventar ejercicios. Inténtalo en un momento. Mientras, tu sesión de hoy ya incluye repaso de errores.' });
      ui.opciones([{ label: 'Empezar mi sesión de hoy', href: ENL.hoy }]); ui.fin(null);
    }
    return Promise.all([Promise.resolve().then(function () { return LB.getMistakeStats(); }).catch(function () { return null; }), cargarBancos(ctx)]).then(function (x) {
      var filas = x[0], B = bancos(ctx);
      if (filas === null || !B) { sinDatos(); return { estado: 'sin-datos' }; }
      var sel = elegir(filas, indice(B), N_ITEMS);
      if (!sel.activos) {
        ui.decir({ texto: 'Ahora mismo no tienes errores guardados pendientes de repasar. Eso significa que los que tenías ya los superaste o que todavía no fallaste nada que guardar. ¿Hacemos tu sesión de hoy?' });
        ui.opciones([{ label: 'Empezar mi sesión de hoy', href: ENL.hoy }]); ui.fin(null);
        return { estado: 'sin-errores' };
      }
      if (!sel.lista.length) {
        ui.decir({ texto: 'Tus errores guardados son de ejercicios con audio o de escribir, y esos se repasan mejor en su página, con el audio y el corrector. Te llevo a tu repaso de errores.' });
        ui.opciones([{ label: 'Ir a mi repaso de errores', href: ENL.repaso }]); ui.fin(null);
        return { estado: 'solo-otros' };
      }
      return charla(ui, ctx, sel.lista, sel.activos, LB);
    });
  }
  function charla(ui, ctx, lista, activos, LB) {
    var i = 0, res = [], vivo = true, total = lista.length;
    return new Promise(function (listo) {
      function salir() {
        if (!vivo) return; vivo = false; ui.escribir(null);
        cerrar(true);
      }
      function opSalir() { return { label: 'Terminar el repaso', fn: function () { ui.alumno('Terminar el repaso'); salir(); } }; }
      function turno() {
        var x = lista[i], p = pregunta(x, ctx.rnd);
        ui.decir({ texto: 'Error ' + (i + 1) + ' de ' + total + '. ' + p.instr, ej: p.ej });
        var hecho = false;
        function responder(op, escrito) {
          if (!vivo || hecho) return; hecho = true;
          ui.escribir(null);
          ui.alumno(escrito ? escrito : op.label);
          res.push({ item_id: x.id, kind: x.f.kind, topic: x.f.topic || null, is_correct: !!op.ok });
          var porque = p.explain ? ' ' + p.explain : '';
          var txt = op.ok ? '¡Bien! Esta vez sí.' + porque : 'Casi. La respuesta correcta es «' + p.correcta + '».' + porque;
          ui.decir({ texto: txt, ej: p.ejemplo && p.ejemplo.en ? [[p.ejemplo.en, p.ejemplo.es || '']] : [] });
          i++;
          if (i < total) turno(); else { vivo = false; cerrar(false); }
        }
        ui.escribir(function (t) { var op = evaluarEscrito(p, t); if (op) responder(op, t); });
        ui.opciones(p.ops.map(function (o) { return { label: o.label, fn: function () { responder(o, null); } }; }).concat([opSalir()]));
      }
      function cerrar(antes) {
        var bien = res.filter(function (r) { return r.is_correct; }).length, n = res.length;
        var guardar = n ? Promise.resolve().then(function () { return LB.applyMistakeResults(res); }).then(function (r) { return !!(r && r.ok); }, function () { return false; }) : Promise.resolve(null);
        guardar.then(function (ok) {
          var t;
          if (!n) t = 'Listo, dejamos el repaso aquí. Cuando quieras, escribe «repasar mis errores» y seguimos.';
          else {
            t = (antes ? 'Listo, dejamos el repaso aquí. ' : '¡Terminaste el repaso! ') + 'Repasaste ' + n + (n === 1 ? ' error' : ' errores') + ' y acertaste ' + bien + '. ';
            t += bien === n ? 'Muy bien: así se superan. ' : bien ? 'Lo que acertaste ya suma; lo otro volverá en tu repaso para que lo practiques de nuevo. ' : 'No pasa nada: estos errores volverán en tu repaso para que los practiques de nuevo. ';
            t += ok ? 'Ya guardé tus respuestas en tu repaso de errores (un error queda superado cuando lo aciertas varias veces seguidas).' : 'Esta vez no pude guardar tus respuestas en tu repaso; la práctica igual te sirvió.';
            if (activos > n) t += ' Te quedan más errores guardados en tu repaso del Plan.';
          }
          ui.decir({ texto: t });
          ui.opciones([{ label: 'Ir a mi repaso de errores', href: ENL.repaso }, { label: 'Empezar mi sesión de hoy', href: ENL.hoy }]);
          var rs = { estado: 'hecho', total: n, bien: bien, guardado: ok };
          ui.fin(rs); listo(rs);
        });
      }
      ui.decir({ texto: 'Repasemos ' + (total === 1 ? 'el error guardado que tienes' : total + ' de tus errores guardados') + '. Te muestro cada ejercicio como lo viste: responde con los botones o escribiendo, y te digo por qué.' });
      turno();
    });
  }

  var api = { intencion: intencion, correr: correr, cargarBancos: cargarBancos, DATA_V: DATA_V, ENL: ENL, _int: { indice: indice, elegir: elegir, pregunta: pregunta, enChat: enChat, evaluarEscrito: evaluarEscrito, norm: norm } };
  root.RisoRepaso = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
