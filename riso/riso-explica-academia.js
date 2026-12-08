/* =========================================================
   Riso AI «Explícame más» dentro de las lecciones de la Academia (7 dic 2026, aprobado por Leo).
   - Solo miembros (la Academia ya sabe si la cuenta es miembro; el servidor lo vuelve a comprobar).
   - Solo tras el SEGUNDO fallo de una actividad, cuando la corrección fija del Profe Leo ya no bastó. Nunca en exámenes.
   - La IA se llama SOLO al tocar el botón, con el mismo servicio y el mismo cupo diario de «Explícame más» de la práctica
     (leo-ai, modo explain). Una sola llamada por actividad en esta página (caché en memoria).
   - Viaja solo el ejercicio: pregunta, opciones, respuesta del alumno, respuesta correcta, explicación ya mostrada y el
     nombre del curso. Nunca datos de la cuenta.
   - Estilos: las mismas clases .leo-ai* de la práctica (style.css, que academia.html ya carga).
   ========================================================= */
(function (root) {
  'use strict';
  if (root.RisoExplicaAcademia) return;
  var TIPOS = { choice: 'Elegir la opción correcta', error: 'Encontrar y corregir el error en la frase', type: 'Escribir la respuesta', order: 'Ordenar las palabras para formar la frase' };
  var FALLO = {
    daily_limit: 'Ya usaste tus explicaciones de Riso AI de hoy. Mañana tendrás más.',
    trial_busy: 'Riso AI sigue con tu pedido anterior. Espera un momento y vuelve a tocar el botón.',
    members_only: 'Riso AI es solo para miembros.',
    default: 'Riso AI no pudo responder ahora. Revisa tu conexión e inténtalo de nuevo en un momento. La explicación de arriba sigue siendo válida.'
  };
  var cache = {};
  function txt(v, max) { return String(v == null ? '' : v).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max || 400); }

  /* c: { tipo, item, mine, right, why, curso, nivel, skill } -> pedido para leo-ai (modo explain) o null */
  function pedido(c) {
    if (!c || !TIPOS[c.tipo]) return null;
    var it = c.item || {};
    var q = txt(it.q, 400);
    if (it.source) q = txt(q + ' Frase: ' + it.source, 400);
    var mine = txt(c.mine, 400), right = txt(c.right, 300);
    if (!q || !mine || !right || mine.toLowerCase() === right.toLowerCase()) return null;
    var p = { mode: 'explain', skill: c.skill === 'vocab' ? 'vocab' : 'grammar', level: txt(c.nivel, 40), isCorrect: false,
      exerciseType: TIPOS[c.tipo], question: q, studentAnswer: mine, correctAnswer: right, topic: txt(c.curso, 120), baseExplanation: txt(c.why, 500) };
    if ((c.tipo === 'choice' || c.tipo === 'error') && Array.isArray(it.options)) p.options = it.options.slice(0, 6).map(function (o) { return txt(o, 120); });
    return p;
  }

  function nodo(d, tag, cls, text) { var e = d.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function pintar(out, res) {
    var d = out.ownerDocument; out.textContent = '';
    out.appendChild(nodo(d, 'div', 'leo-ai-head is-riso', 'Riso AI'));
    var a = res && res.ok && res.answer;
    if (!a || typeof a.explanation !== 'string') { out.classList.add('is-error'); out.appendChild(nodo(d, 'p', 'leo-ai-text', FALLO[res && res.reason] || FALLO.default)); return false; }
    out.appendChild(nodo(d, 'p', 'leo-ai-text', a.explanation));
    if (a.example_en) {
      var ex = nodo(d, 'div', 'leo-ai-example');
      var en = nodo(d, 'div', 'example-en', a.example_en); en.setAttribute('lang', 'en'); ex.appendChild(en);
      if (a.example_es) ex.appendChild(nodo(d, 'div', 'example-es', a.example_es));
      out.appendChild(ex);
    }
    return true;
  }

  /* host: la caja de corrección de la actividad. c: lo de pedido() + { miembro, track }. Devuelve la caja o null. */
  function adjuntar(host, c) {
    try {
      if (!host || !c || c.miembro !== true) return null;
      var LB = root.LeoBackend;
      if (!LB || typeof LB.askLeoAI !== 'function') return null;
      var p = pedido(c); if (!p) return null;
      var d = host.ownerDocument, key = JSON.stringify(p);
      var box = nodo(d, 'div', 'leo-ai ac-riso-explica');
      var btn = nodo(d, 'button', 'leo-ai-btn', 'Explícame más'); btn.type = 'button';
      box.appendChild(btn); host.appendChild(box);
      var ev = function (estado) { try { if (typeof c.track === 'function') c.track('riso_explica_academia', { estado: estado, tipo: c.tipo }); } catch (e) {} };
      ev('mostrada');
      var busy = false;
      btn.addEventListener('click', function () {
        if (busy) return; busy = true; btn.disabled = true;
        var prev = box.querySelector('.leo-ai-answer'); if (prev) box.removeChild(prev);
        var out = nodo(d, 'div', 'leo-ai-answer'); out.setAttribute('aria-live', 'polite');
        out.appendChild(nodo(d, 'p', 'leo-ai-loading', 'Riso AI está pensando…'));
        box.appendChild(out);
        ev('usada');
        var req = cache[key] ? Promise.resolve(cache[key]) : Promise.resolve().then(function () { return LB.askLeoAI(p); }).catch(function () { return { ok: false, reason: 'network' }; });
        req.then(function (res) {
          if (res && res.ok) cache[key] = res;
          if (pintar(out, res)) { if (btn.parentNode) btn.parentNode.removeChild(btn); }
          else { busy = false; btn.disabled = false; btn.textContent = 'Intentar de nuevo'; box.appendChild(btn); }   // sin respuesta: se puede reintentar
        });
      });
      return box;
    } catch (e) { return null; }
  }

  var api = { adjuntar: adjuntar, pedido: pedido, TIPOS: TIPOS };
  root.RisoExplicaAcademia = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
