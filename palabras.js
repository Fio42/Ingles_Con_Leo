/* ============================================================
   Inglés con Leo · Mis palabras (vocabulario personal). 7 dic 2026, aprobado por Leo.
   - Las palabras son las del banco de vocabulario del sitio (VOCAB_BANK de data.js): se guardan solo referencias (v-...).
   - Repaso espaciado en el servidor (palabra_repasar): 1, 3, 7, 14 y 30 días; un fallo vuelve a empezar. Caja 5 = aprendida.
   - «Se te suelen olvidar»: vocabulario fallado en la práctica que sigue activo en «Mis errores» (mistake_stats).
   - Audio: voz del navegador SOLO si hay una voz inglesa adecuada (ver vozIngles). Si no la hay, no se ofrece el botón.
   - Glosario: no se toca hasta el 28 dic (experimento de títulos).
   ============================================================ */
(function (root) {
  'use strict';
  var INTERVALOS = [1, 3, 7, 14, 30];

  // ---------- Banco de palabras (mismo de los ejercicios) ----------
  var INDICE = null;
  function indice() {
    if (INDICE) return INDICE;
    INDICE = {};
    var V = root.VOCAB_BANK || (typeof VOCAB_BANK !== 'undefined' ? VOCAB_BANK : null);
    if (!V) return INDICE;
    Object.keys(V).forEach(function (lv) {
      (V[lv] || []).forEach(function (variante) { (variante || []).forEach(function (it) { if (it && it.id) INDICE[it.id] = Object.assign({ nivel: lv }, it); }); });
    });
    return INDICE;
  }
  function palabra(id) { return indice()[id] || null; }
  // «Gato · animal doméstico que dice miau» -> { corta: 'Gato', nota: 'animal doméstico que dice miau' }
  function traduccion(it) {
    var t = String((it && it.translation) || ''), p = t.split(' · ');
    return { corta: p[0], nota: p.slice(1).join(' · ') };
  }

  // ---------- Voz del navegador, solo si suena bien ----------
  // Voces de baja calidad o de efectos (eSpeak, voces «novedad» de macOS, etc.): nunca se usan.
  var MALAS = /espeak|mbrola|fred|albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|junior|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|ralph|kathy|princess|bruce|agnes|vicki|victoria/i;
  // Voces conocidas por sonar naturales (Chrome, Edge, Safari/iOS, Android).
  var BUENAS = /natural|neural|online|google us english|google uk english|samantha|ava|allison|susan|tom|alex|daniel|karen|moira|serena|aria|jenny|guy|zira|david|mark|english united states/i;
  var VOZ = null, VOZ_LISTA = false;
  function cargarVoces() {
    var s = root.speechSynthesis;
    if (!s || typeof s.getVoices !== 'function') { VOZ_LISTA = true; return null; }
    var vs = (s.getVoices() || []).filter(function (v) { return /^en[-_](US|GB|AU|CA)/i.test(v.lang || '') && !MALAS.test(v.name || ''); });
    if (!vs.length) { VOZ = null; VOZ_LISTA = (s.getVoices() || []).length > 0; return null; }
    var NEURAL = /natural|neural|online|premium|enhanced|mejorad/i;
    function rango(x) { return (NEURAL.test(x.name) ? 0 : BUENAS.test(x.name) ? 2 : 4) + (/US/i.test(x.lang) ? 0 : 1); }
    vs.sort(function (a, b) { return rango(a) - rango(b); });
    // Sin una voz conocida como natural, se acepta la inglesa por defecto del sistema solo si viene del propio aparato
    // (iOS, Android y Windows traen voces aceptables); una voz remota desconocida no se usa.
    VOZ = BUENAS.test(vs[0].name) || vs[0].localService ? vs[0] : null;
    VOZ_LISTA = true;
    return VOZ;
  }
  function vozIngles() {
    if (!VOZ_LISTA) cargarVoces();
    return VOZ;
  }
  function alCargarVoces(fn) {
    var s = root.speechSynthesis;
    if (!s) return fn(null);
    if ((s.getVoices() || []).length) return fn(cargarVoces());
    var listo = false;
    var t = setTimeout(function () { if (!listo) { listo = true; fn(cargarVoces()); } }, 1500);
    s.addEventListener && s.addEventListener('voiceschanged', function h() { if (listo) return; listo = true; clearTimeout(t); fn(cargarVoces()); });
  }
  function decir(texto) {
    var v = vozIngles(), s = root.speechSynthesis;
    if (!v || !s) return false;
    try {
      s.cancel();
      var u = new SpeechSynthesisUtterance(String(texto));
      u.voice = v; u.lang = v.lang; u.rate = 0.9;
      s.speak(u); return true;
    } catch (e) { return false; }
  }

  // ---------- Servidor ----------
  function backend() { try { return typeof LeoBackend !== 'undefined' ? LeoBackend : root.LeoBackend; } catch (e) { return root.LeoBackend; } }   // eslint-disable-line no-undef
  function sb() { try { var B = backend(); return B && B.getClient(); } catch (e) { return null; } }
  function rpc(fn, args) {
    var c = sb();
    if (!c) return Promise.resolve({ error: { message: 'sin_cliente' } });
    return c.rpc(fn, args || {}).then(function (r) { return r; }, function (e) { return { error: e }; });
  }
  function track(ev, p) { try { if (typeof root.trackLeoEvent === 'function') root.trackLeoEvent(ev, p || {}); else if (typeof root.gtag === 'function') root.gtag('event', ev, p || {}); } catch (e) {} }

  // ---------- Botón «Guardar palabra» en los ejercicios de vocabulario (solo miembros verificados) ----------
  var GUARDADAS = {};
  // isCorrect === false (9 dic 2026): si la falló, el botón invita a repasarla y se guarda con origen «error».
  function botonGuardar(card, item, isCorrect) {
    if (!card || !item || !/^v-/.test(item.id || '') || !root.__leoMemberVerified || !sb()) return;
    if (card.querySelector('.pal-save')) return;
    var fb = card.querySelector('#fb') || card;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn btn-ghost btn-sm pal-save';
    function pintar(estado) {
      b.textContent = estado === 'ok' ? '✓ Guardada en Mis palabras' : estado === 'error' ? 'No se pudo guardar. Reintentar' : (isCorrect === false ? '☆ Guardarla para repasarla' : '☆ Guardar en Mis palabras');
      b.disabled = estado === 'ok' || estado === 'cargando';
      b.setAttribute('aria-pressed', estado === 'ok' ? 'true' : 'false');
    }
    pintar(GUARDADAS[item.id] ? 'ok' : '');
    b.addEventListener('click', function () {
      pintar('cargando');
      rpc('palabra_guardar', { p_item: item.id, p_origen: isCorrect === false ? 'error' : 'guardada' }).then(function (r) {
        var ok = !r.error && r.data && r.data.ok;
        if (ok) { GUARDADAS[item.id] = true; track('palabra_guardada', { origen: isCorrect === false ? 'ejercicio_error' : 'ejercicio' }); }
        pintar(ok ? 'ok' : 'error');
      });
    });
    var envoltura = document.createElement('div'); envoltura.className = 'pal-save-row';
    envoltura.appendChild(b);
    var link = document.createElement('a'); link.href = 'palabras.html'; link.className = 'pal-save-link'; link.textContent = 'Ver mis palabras';
    envoltura.appendChild(link);
    fb.appendChild(envoltura);
  }

  // ---------- Al terminar una sesión de vocabulario con fallos: una sola sugerencia, sin ventanas ----------
  function sugerenciaFin(container, results) {
    if (!container || !root.__leoMemberVerified || !sb()) return;
    var falladas = (results || []).filter(function (r) { return r && r.isCorrect === false && /^v-/.test(r.itemId || ''); }).map(function (r) { return r.itemId; });
    if (!falladas.length || container.querySelector('.pal-fin')) return;
    var n = falladas.length, box = document.createElement('div');
    box.className = 'session-card pal-fin';
    var p = document.createElement('p');
    p.textContent = n === 1 ? 'Te costó 1 palabra. Guárdala en Mis palabras y repásala con tarjetas: vuelve justo cuando la estás por olvidar.'
      : 'Te costaron ' + n + ' palabras. Guárdalas en Mis palabras y repásalas con tarjetas: vuelven justo cuando las estás por olvidar.';
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-primary btn-sm'; b.textContent = n === 1 ? 'Guardar y repasar' : 'Guardarlas y repasar';
    b.addEventListener('click', function () {
      b.disabled = true; b.textContent = 'Guardando…';
      Promise.all(falladas.map(function (id) { return rpc('palabra_guardar', { p_item: id, p_origen: 'error' }); })).then(function () {
        track('palabra_guardada', { origen: 'fin_sesion', n: n }); location.href = 'palabras.html';
      });
    });
    box.appendChild(p); box.appendChild(b); container.appendChild(box);
  }

  // ---------- Página «Mis palabras» ----------
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'onclick') n.addEventListener('click', attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined) n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function pendientes(est) {
    var hoy = est.hoy;
    return (est.guardadas || []).filter(function (p) { return palabra(p.id) && String(p.proxima) <= String(hoy); });
  }
  function botonAudio(texto) {
    if (!vozIngles()) return null;
    return el('button', { type: 'button', class: 'btn btn-ghost btn-sm pal-audio', 'aria-label': 'Escuchar «' + texto + '»', text: '▶ Escuchar', onclick: function () { decir(texto); } });
  }
  function ejemplos(it) {
    return el('div', { class: 'pal-ex' }, (it.examples || []).slice(0, 2).map(function (x) {
      return el('div', { class: 'example-pair' }, [el('div', { class: 'example-en', text: x.en }), el('div', { class: 'example-es', text: x.es })]);
    }));
  }

  function marcaDescubre(id){ try{ var s = typeof LeoScope !== 'undefined' && LeoScope.store; if(!s) return; var o = JSON.parse(s.getItem('icl_descubre_v1') || '{}'); o.usadas = o.usadas || {}; if(o.usadas[id]) return; o.usadas[id] = new Date().toISOString().slice(0, 10); s.setItem('icl_descubre_v1', JSON.stringify(o)); }catch(e){} }
  function pagina(cont) {
    cont.textContent = '';
    cont.appendChild(el('p', { class: 'pal-msg', text: 'Cargando tus palabras…' }));
    rpc('palabras_estado').then(function (r) {
      cont.textContent = '';
      var est = r && r.data;
      if (r.error || !est) { cont.appendChild(el('p', { class: 'pal-msg', text: 'No se pudieron cargar tus palabras. Revisa tu conexión y recarga la página.' })); return; }
      marcaDescubre('palabras');   // «Te puede servir» (descubre.js) ya no la sugiere
      if (!est.miembro) { cont.appendChild(el('p', { class: 'pal-msg', text: 'Mis palabras es parte de la membresía.' })); return; }
      var guard = (est.guardadas || []).filter(function (p) { return palabra(p.id); });
      var olvid = (est.olvidadas || []).filter(function (p) { return palabra(p.id); });
      var hoy = pendientes(est), aprendidas = guard.filter(function (p) { return p.aprendida; });
      cont.appendChild(el('div', { class: 'pal-stats' }, [
        el('div', { class: 'pal-stat' }, [el('strong', { text: String(guard.length) }), el('span', { text: guard.length === 1 ? 'palabra guardada' : 'palabras guardadas' })]),
        el('div', { class: 'pal-stat' }, [el('strong', { text: String(hoy.length) }), el('span', { text: 'para repasar hoy' })]),
        el('div', { class: 'pal-stat' }, [el('strong', { text: String(aprendidas.length) }), el('span', { text: aprendidas.length === 1 ? 'aprendida' : 'aprendidas' })])
      ]));
      if (hoy.length) {
        cont.appendChild(el('button', { type: 'button', class: 'btn btn-primary', text: 'Repasar ahora (' + Math.min(hoy.length, 20) + ')', onclick: function () { repaso(cont, hoy.slice(0, 20)); } }));
      } else if (guard.length) {
        var prox = guard.filter(function (p) { return !p.aprendida; }).map(function (p) { return String(p.proxima); }).sort()[0];
        cont.appendChild(el('p', { class: 'pal-msg', text: 'Hoy no tienes palabras pendientes.' + (prox ? ' Tu próximo repaso es el ' + fechaCorta(prox) + '.' : '') }));
      }
      if (olvid.length) {
        var sec = el('section', { class: 'pal-sec' }, [
          el('h2', { class: 'home-h', text: 'Palabras que se te suelen olvidar' }),
          el('p', { class: 'home-hint', text: 'Las fallaste en la práctica y todavía no las recuperas. Agrégalas para repasarlas con tarjetas.' })
        ]);
        sec.appendChild(el('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: 'Agregar todas (' + olvid.length + ')', onclick: function (ev) {
          ev.currentTarget.disabled = true;
          Promise.all(olvid.map(function (p) { return rpc('palabra_guardar', { p_item: p.id, p_origen: 'error' }); })).then(function () { track('palabra_guardada', { origen: 'olvidadas', n: olvid.length }); pagina(cont); });
        } }));
        sec.appendChild(lista(olvid.map(function (p) { return { id: p.id, olvidada: true }; }), cont));
        cont.appendChild(sec);
      }
      var grupos = [['Aprendiendo', guard.filter(function (p) { return !p.aprendida; })], ['Aprendidas', aprendidas]];
      grupos.forEach(function (g) {
        if (!g[1].length) return;
        cont.appendChild(el('section', { class: 'pal-sec' }, [el('h2', { class: 'home-h', text: g[0] + ' (' + g[1].length + ')' }), lista(g[1], cont)]));
      });
      if (!guard.length && !olvid.length) {
        cont.appendChild(el('p', { class: 'pal-msg', text: 'Todavía no tienes palabras. En los ejercicios de vocabulario, después de responder, toca «Guardar en Mis palabras». También aparecerán aquí las palabras que falles en la práctica.' }));
        cont.appendChild(el('a', { class: 'btn btn-primary', href: 'vocabulario.html', text: 'Practicar vocabulario' }));
      }
    });
  }
  function fechaCorta(iso) { try { return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long' }).format(new Date(iso + 'T12:00:00')); } catch (e) { return iso; } }
  function lista(items, cont) {
    var ul = el('ul', { class: 'pal-list' });
    items.forEach(function (p) {
      var it = palabra(p.id); if (!it) return;
      var tr = traduccion(it);
      var acciones = [];
      if (p.olvidada) acciones.push(el('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: 'Agregar', onclick: function (ev) {
        ev.currentTarget.disabled = true; rpc('palabra_guardar', { p_item: p.id, p_origen: 'error' }).then(function () { track('palabra_guardada', { origen: 'olvidada' }); pagina(cont); });
      } }));
      else acciones.push(el('button', { type: 'button', class: 'pal-quitar', 'aria-label': 'Quitar «' + it.word + '» de mis palabras', text: 'Quitar', onclick: function (ev) {
        ev.currentTarget.disabled = true; rpc('palabra_quitar', { p_item: p.id }).then(function () { pagina(cont); });
      } }));
      var au = botonAudio(it.word); if (au) acciones.unshift(au);
      var nivel = p.olvidada ? null : el('span', { class: 'pal-nivel', 'aria-label': 'Avance ' + (p.caja || 0) + ' de 5', title: p.aprendida ? 'Aprendida' : 'Avance ' + (p.caja || 0) + ' de 5' },
        [0, 1, 2, 3, 4].map(function (i) { return el('i', { class: i < (p.caja || 0) ? 'on' : '' }); }));
      ul.appendChild(el('li', { class: 'pal-item' }, [
        el('div', { class: 'pal-txt' }, [el('strong', { text: it.word }), el('span', { text: tr.corta })]),
        nivel, el('div', { class: 'pal-acc' }, acciones)
      ]));
    });
    return ul;
  }

  // Sesión de tarjetas: la palabra; «Mostrar significado»; luego «La recordaba» o «No la recordaba».
  function repaso(cont, cola) {
    var i = 0, bien = 0, mal = 0;
    track('palabras_repaso', { n: cola.length });
    function tarjeta() {
      cont.textContent = '';
      if (i >= cola.length) return fin();
      var p = cola[i], it = palabra(p.id), tr = traduccion(it);
      var card = el('div', { class: 'session-card pal-card' });
      card.appendChild(el('p', { class: 'session-count', text: 'Tarjeta ' + (i + 1) + ' de ' + cola.length }));
      card.appendChild(el('p', { class: 'pal-word', text: it.word }));
      var au = botonAudio(it.word); if (au) card.appendChild(au);
      var reverso = el('div', { class: 'pal-back', hidden: 'hidden' }, [
        el('p', { class: 'pal-tr', text: tr.corta }), tr.nota ? el('p', { class: 'pal-note', text: tr.nota }) : null, ejemplos(it)
      ]);
      var mostrar = el('button', { type: 'button', class: 'btn btn-primary', text: 'Mostrar significado', onclick: function () {
        reverso.hidden = false; mostrar.remove();
        card.appendChild(el('p', { class: 'pal-q', text: '¿La recordabas?' }));
        card.appendChild(el('div', { class: 'pal-btns' }, [
          el('button', { type: 'button', class: 'btn btn-ghost', text: 'No la recordaba', onclick: function (ev) { responder(ev, false); } }),
          el('button', { type: 'button', class: 'btn btn-primary', text: 'La recordaba', onclick: function (ev) { responder(ev, true); } })
        ]));
      } });
      function responder(ev, ok) {
        [].forEach.call(card.querySelectorAll('button'), function (b) { b.disabled = true; });
        if (ok) bien++; else mal++;
        rpc('palabra_repasar', { p_item: p.id, p_ok: ok }).then(function () { i++; tarjeta(); });
      }
      card.appendChild(reverso); card.appendChild(mostrar);
      cont.appendChild(card);
    }
    function fin() {
      track('palabras_repaso_fin', { bien: bien, mal: mal });
      cont.appendChild(el('div', { class: 'session-card pal-card' }, [
        el('p', { class: 'pal-word', text: '¡Repaso terminado!' }),
        el('p', { class: 'pal-msg', text: 'Recordaste ' + bien + ' de ' + (bien + mal) + '. ' + (mal ? 'Las que no recordaste vuelven mañana; las demás, cada vez más espaciadas hasta quedar aprendidas.' : 'Cada palabra vuelve más adelante, cada vez más espaciada, hasta quedar aprendida.') }),
        el('button', { type: 'button', class: 'btn btn-primary', text: 'Volver a Mis palabras', onclick: function () { pagina(cont); } })
      ]));
    }
    tarjeta();
  }

  var api = { sugerenciaFin: sugerenciaFin, indice: indice, palabra: palabra, traduccion: traduccion, botonGuardar: botonGuardar, pagina: pagina, vozIngles: vozIngles, alCargarVoces: alCargarVoces, _malas: MALAS, _buenas: BUENAS, INTERVALOS: INTERVALOS };
  root.LeoPalabras = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
