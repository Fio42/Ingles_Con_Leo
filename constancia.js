/* ============================================================
   Inglés con Leo · Constancias de finalización de curso (7 dic 2026, aprobado por Leo).
   - Sin ?c=: el alumno ve las constancias de los cursos que APROBÓ (insignias de la academia: evaluación calificada en el
     servidor). Escribe su nombre como quiere que aparezca, la crea, la descarga en PDF y decide si la comparte.
   - Con ?c=CODIGO: verificación pública. Solo muestra datos si el alumno activó «compartir»; si no, dice que es privada.
   Privacidad: nada se publica solo; el código es aleatorio (96 bits); el nombre lo escribe el alumno.
   No es una certificación oficial de nivel: lo dice la constancia, la página y la verificación.
   ============================================================ */
(function () {
  'use strict';
  function marcaDescubre(id){ try{ var s = typeof LeoScope !== 'undefined' && LeoScope.store; if(!s) return; var o = JSON.parse(s.getItem('icl_descubre_v1') || '{}'); o.usadas = o.usadas || {}; if(o.usadas[id]) return; o.usadas[id] = new Date().toISOString().slice(0, 10); s.setItem('icl_descubre_v1', JSON.stringify(o)); }catch(e){} }
  var BASE = 'https://inglesconleo.com/constancia.html';
  var AVISO = 'Constancia de finalización de un curso de Inglés con Leo. No es una certificación oficial de nivel de inglés.';
  var root = document.getElementById('cnsApp');
  if (!root) return;
  var params = new URLSearchParams(location.search);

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
  function track(ev, p) { try { if (typeof gtag === 'function') gtag('event', ev, p || {}); } catch (e) {} }
  function fecha(iso) {
    try { return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso)); } catch (e) { return String(iso).slice(0, 10); }
  }
  function agrupar(c) { return String(c || '').replace(/(.{4})(?=.)/g, '$1-'); }
  function urlDe(c) { return BASE + '?c=' + encodeURIComponent(c); }
  function cliente() { try { return LeoBackend.getClient(); } catch (e) { return null; } }
  function mensaje(t, cls) { return el('p', { class: 'cns-msg' + (cls ? ' ' + cls : ''), text: t }); }

  // ---------- QR (qrcode-generator, MIT) ----------
  function qrDe(texto) { var q = qrcode(0, 'M'); q.addData(texto); q.make(); return q; }
  function qrSvg(texto) {
    var q = qrDe(texto), n = q.getModuleCount(), r = [];
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (q.isDark(y, x)) r.push('M' + x + ' ' + y + 'h1v1h-1z');
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '-2 -2 ' + (n + 4) + ' ' + (n + 4)); s.setAttribute('class', 'cns-qr'); s.setAttribute('role', 'img');
    s.setAttribute('aria-label', 'Código QR para verificar la constancia');
    var bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); bg.setAttribute('x', '-2'); bg.setAttribute('y', '-2'); bg.setAttribute('width', n + 4); bg.setAttribute('height', n + 4); bg.setAttribute('fill', '#fff');
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', r.join('')); p.setAttribute('fill', '#1B2333');
    s.appendChild(bg); s.appendChild(p); return s;
  }

  // ---------- Vista previa (HTML) ----------
  function vista(k) {
    return el('div', { class: 'cns-doc', role: 'img', 'aria-label': 'Constancia de ' + k.nombre + ', curso ' + k.curso }, [
      el('div', { class: 'cns-doc-top' }, [
        el('div', { class: 'cns-brand' }, [el('img', { src: 'icon-192.png', alt: '' }), el('span', {}, ['Inglés con ', el('b', { text: 'Leo' })])]),
        el('p', { class: 'cns-kind', text: 'Constancia de finalización' })
      ]),
      el('p', { class: 'cns-small', text: 'Se otorga a' }),
      el('p', { class: 'cns-name', text: k.nombre }),
      el('p', { class: 'cns-small', text: 'por completar y aprobar el curso' }),
      el('p', { class: 'cns-course', text: k.curso }),
      el('p', { class: 'cns-small', text: 'con ' + k.score_pct + ' % en la evaluación final · ' + fecha(k.aprobada_at) }),
      el('div', { class: 'cns-doc-foot' }, [
        el('div', { class: 'cns-sign' }, [el('span', { class: 'cns-line' }), el('b', { text: 'Profe Leo' }), el('span', { text: 'Fundador y profesor, Inglés con Leo' })]),
        el('div', { class: 'cns-verify' }, [qrSvg(urlDe(k.codigo)), el('span', { text: 'Código ' + agrupar(k.codigo) })])
      ]),
      el('p', { class: 'cns-legal', text: AVISO })
    ]);
  }

  // ---------- PDF (jsPDF, MIT; se carga solo al descargar) ----------
  var pdfLib = null;
  function cargar(src) { return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
  function imagen(src) {
    return fetch(src).then(function (r) { return r.blob(); }).then(function (b) {
      return new Promise(function (ok) { var fr = new FileReader(); fr.onload = function () { ok(fr.result); }; fr.readAsDataURL(b); });
    }).catch(function () { return null; });
  }
  function pdf(k) {
    pdfLib = pdfLib || cargar('assets/vendor/jspdf.umd.min.js?v=252');
    return Promise.all([pdfLib, imagen('icon-512.png')]).then(function (x) {
      var logo = x[1], J = window.jspdf.jsPDF, d = new J({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      var W = 297, H = 210, AZUL = [53, 84, 240], TINTA = [27, 35, 51], SUAVE = [91, 100, 114], ORO = [184, 134, 11];
      d.setProperties({ title: 'Constancia: ' + k.curso, author: 'Inglés con Leo', subject: AVISO });
      d.setFillColor(251, 248, 242); d.rect(0, 0, W, H, 'F');
      d.setDrawColor(AZUL[0], AZUL[1], AZUL[2]); d.setLineWidth(1.2); d.rect(10, 10, W - 20, H - 20);
      d.setDrawColor(ORO[0], ORO[1], ORO[2]); d.setLineWidth(0.4); d.rect(13, 13, W - 26, H - 26);
      if (logo) d.addImage(logo, 'PNG', 22, 20, 18, 18);
      d.setFont('helvetica', 'bold'); d.setFontSize(17); d.setTextColor(TINTA[0], TINTA[1], TINTA[2]); d.text('Inglés con Leo', 43, 31.5);
      d.setFont('helvetica', 'normal'); d.setFontSize(10); d.setTextColor(SUAVE[0], SUAVE[1], SUAVE[2]); d.text('Inglés sin miedo.', 43, 36.5);
      d.setFont('helvetica', 'bold'); d.setFontSize(11); d.setTextColor(AZUL[0], AZUL[1], AZUL[2]); d.text('CONSTANCIA DE FINALIZACIÓN', W - 22, 31.5, { align: 'right' });
      d.setFont('helvetica', 'normal'); d.setFontSize(13); d.setTextColor(SUAVE[0], SUAVE[1], SUAVE[2]); d.text('Se otorga a', W / 2, 66, { align: 'center' });
      d.setFont('helvetica', 'bold'); var fs = k.nombre.length > 34 ? 26 : 32; d.setFontSize(fs); d.setTextColor(TINTA[0], TINTA[1], TINTA[2]); d.text(k.nombre, W / 2, 82, { align: 'center', maxWidth: W - 60 });
      d.setDrawColor(ORO[0], ORO[1], ORO[2]); d.setLineWidth(0.5); d.line(W / 2 - 60, 88, W / 2 + 60, 88);
      d.setFont('helvetica', 'normal'); d.setFontSize(13); d.setTextColor(SUAVE[0], SUAVE[1], SUAVE[2]); d.text('por completar y aprobar el curso', W / 2, 100, { align: 'center' });
      d.setFont('helvetica', 'bold'); d.setFontSize(20); d.setTextColor(AZUL[0], AZUL[1], AZUL[2]); d.text(k.curso, W / 2, 113, { align: 'center', maxWidth: W - 60 });
      d.setFont('helvetica', 'normal'); d.setFontSize(12); d.setTextColor(SUAVE[0], SUAVE[1], SUAVE[2]);
      d.text('con ' + k.score_pct + ' % en la evaluación final, el ' + fecha(k.aprobada_at) + '.', W / 2, 124, { align: 'center' });
      // Firma (texto; cuando Leo entregue su firma en imagen, se agrega encima de la línea)
      d.setDrawColor(TINTA[0], TINTA[1], TINTA[2]); d.setLineWidth(0.3); d.line(40, 162, 110, 162);
      d.setFont('helvetica', 'bold'); d.setFontSize(12); d.setTextColor(TINTA[0], TINTA[1], TINTA[2]); d.text('Profe Leo', 75, 168, { align: 'center' });
      d.setFont('helvetica', 'normal'); d.setFontSize(9.5); d.setTextColor(SUAVE[0], SUAVE[1], SUAVE[2]); d.text('Fundador y profesor, Inglés con Leo', 75, 173, { align: 'center' });
      // QR de verificación
      var q = qrDe(urlDe(k.codigo)), n = q.getModuleCount(), lado = 32, m = lado / n, qx = W - 21 - lado, qy = 138;
      d.setFillColor(255, 255, 255); d.rect(qx - 2, qy - 2, lado + 4, lado + 4, 'F'); d.setFillColor(TINTA[0], TINTA[1], TINTA[2]);
      for (var yy = 0; yy < n; yy++) for (var xx = 0; xx < n; xx++) if (q.isDark(yy, xx)) d.rect(qx + xx * m, qy + yy * m, m + 0.02, m + 0.02, 'F');
      d.setFontSize(8); d.setTextColor(SUAVE[0], SUAVE[1], SUAVE[2]);
      d.setFontSize(7.5);
      d.text('Verifica en inglesconleo.com/constancia.html', W - 19, qy + lado + 6, { align: 'right' });
      d.text('Código ' + agrupar(k.codigo), W - 19, qy + lado + 10, { align: 'right' });
      d.setFontSize(8.5); d.text(AVISO, W / 2, H - 17, { align: 'center' });
      d.save('Constancia-Ingles-con-Leo-' + (k.course_id || 'curso') + '.pdf');
      track('constancia_pdf', { curso: k.course_id });
    });
  }

  // ---------- Alumno: mis constancias ----------
  function tarjeta(k, nombreSugerido, foco) {
    var card = el('section', { class: 'cns-card', id: 'c-' + k.course_id });
    function pintar() {
      card.textContent = '';
      card.appendChild(el('h2', { class: 'cns-h2', text: k.curso }));
      card.appendChild(el('p', { class: 'cns-sub', text: 'Aprobaste la evaluación con ' + k.score_pct + ' % el ' + fecha(k.aprobada_at) + '.' }));
      if (!k.codigo || card._editando) return formulario();
      card.appendChild(vista(k));
      var compartir = el('input', { type: 'checkbox', id: 'sh-' + k.course_id });
      compartir.checked = !!k.compartida;
      var estadoComp = el('p', { class: 'cns-hint', text: k.compartida ? 'Quien tenga el enlace o escanee el QR verá tu nombre, el curso, la fecha y tu calificación.' : 'Privada: el enlace solo dirá que la constancia es privada. Actívalo si quieres mostrarla, por ejemplo en tu CV o en LinkedIn.' });
      var link = el('input', { type: 'text', readonly: 'readonly', value: urlDe(k.codigo), class: 'cns-link', 'aria-label': 'Enlace de verificación' });
      compartir.addEventListener('change', function () {
        compartir.disabled = true;
        cliente().rpc('constancia_compartir', { p_codigo: k.codigo, p_compartir: compartir.checked }).then(function (r) {
          compartir.disabled = false;
          if (r.error || !r.data || !r.data.ok) { compartir.checked = !compartir.checked; estadoComp.textContent = 'No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.'; return; }
          k.compartida = compartir.checked; track('constancia_compartir', { curso: k.course_id, compartida: k.compartida ? 1 : 0 }); pintar();
        });
      });
      card.appendChild(el('div', { class: 'cns-actions' }, [
        el('button', { type: 'button', class: 'btn btn-primary btn-sm', text: 'Descargar PDF', onclick: function (ev) {
          var b = ev.currentTarget; b.disabled = true; b.textContent = 'Preparando…';
          pdf(k).catch(function () { alert('No se pudo crear el PDF. Inténtalo de nuevo.'); }).then(function () { b.disabled = false; b.textContent = 'Descargar PDF'; });
        } }),
        el('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: 'Corregir mi nombre', onclick: function () { card._editando = true; pintar(); } })
      ]));
      card.appendChild(el('label', { class: 'cns-switch', for: 'sh-' + k.course_id }, [compartir, el('span', { text: 'Permitir que se verifique con el enlace o el QR' })]));
      card.appendChild(estadoComp);
      if (k.compartida) {
        var acc = [el('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: 'Copiar enlace', onclick: function (ev) {
          var b = ev.currentTarget; try { navigator.clipboard.writeText(urlDe(k.codigo)).then(function () { b.textContent = 'Enlace copiado'; }); } catch (e) { link.select(); }
        } })];
        if (navigator.share) acc.push(el('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: 'Compartir', onclick: function () {
          navigator.share({ title: 'Mi constancia de Inglés con Leo', text: 'Completé el curso «' + k.curso + '» en Inglés con Leo.', url: urlDe(k.codigo) }).catch(function () {});
        } }));
        card.appendChild(link); card.appendChild(el('div', { class: 'cns-actions' }, acc));
      }
    }
    function formulario() {
      var inp = el('input', { type: 'text', id: 'nm-' + k.course_id, maxlength: '60', autocomplete: 'name', value: k.nombre || nombreSugerido || '', class: 'cns-input' });
      var err = el('p', { class: 'cns-hint', role: 'alert' });
      card.appendChild(el('label', { for: 'nm-' + k.course_id, class: 'cns-label', text: 'Tu nombre completo, tal como quieres que aparezca en la constancia' }));
      card.appendChild(inp);
      card.appendChild(el('p', { class: 'cns-hint', text: 'Revísalo con cuidado: es el nombre que verá quien reciba tu constancia. Puedes corregirlo después.' }));
      card.appendChild(err);
      card.appendChild(el('div', { class: 'cns-actions' }, [
        el('button', { type: 'button', class: 'btn btn-primary btn-sm', text: k.codigo ? 'Guardar nombre' : 'Crear mi constancia', onclick: function (ev) {
          var b = ev.currentTarget; b.disabled = true; err.textContent = '';
          cliente().rpc('constancia_emitir', { p_course: k.course_id, p_nombre: inp.value }).then(function (r) {
            b.disabled = false;
            var d = r && r.data;
            if (r.error || !d || !d.ok) {
              err.textContent = d && d.motivo === 'nombre' ? 'Escribe tu nombre con letras (entre 3 y 60), sin números ni símbolos.' : 'No se pudo crear la constancia. Inténtalo de nuevo en un momento.';
              return;
            }
            var nuevo = !k.codigo; Object.assign(k, d); card._editando = false;
            if (nuevo) track('constancia_emitida', { curso: k.course_id });
            pintar();
          });
        } }),
        k.codigo ? el('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: 'Cancelar', onclick: function () { card._editando = false; pintar(); } }) : null
      ]));
      if (foco) setTimeout(function () { inp.focus(); }, 50);
    }
    pintar();
    return card;
  }

  function alumno() {
    root.textContent = '';
    root.appendChild(el('h1', { class: 'cns-h1', text: 'Mis constancias' }));
    root.appendChild(el('p', { class: 'cns-lead', text: 'Cuando apruebas la evaluación final de un curso de la Academia, puedes crear tu constancia de finalización, descargarla en PDF y, si quieres, compartirla con un enlace verificable.' }));
    var cont = el('div', { class: 'cns-list' }, [mensaje('Cargando tus cursos aprobados…')]);
    root.appendChild(cont);
    root.appendChild(el('p', { class: 'cns-legal-page', text: AVISO }));
    var sb = cliente();
    if (!sb) { cont.textContent = ''; cont.appendChild(mensaje('No se pudo conectar. Recarga la página.')); return; }
    LeoBackend.getSession().then(function (s) {
      if (!s) {
        cont.textContent = '';
        cont.appendChild(mensaje('Inicia sesión para ver tus constancias.'));
        cont.appendChild(el('a', { class: 'btn btn-primary btn-sm', href: 'miembros.html?volver=' + encodeURIComponent('constancia.html' + location.search), text: 'Iniciar sesión' }));
        return;
      }
      return Promise.all([sb.rpc('constancia_mias'), LeoBackend.getMemberProfile().catch(function () { return null; })]).then(function (x) {
        var r = x[0], perfil = x[1] || {}, lista = (r && r.data) || [];
        cont.textContent = '';
        if (r.error) { cont.appendChild(mensaje('No se pudieron cargar tus constancias. Inténtalo de nuevo en un momento.')); return; }
        if (lista.length) marcaDescubre('constancia');   // «Te puede servir» (descubre.js) ya no la sugiere
        lista = lista.filter(function (k) { return !k.revocada; });
        if (!lista.length) {
          cont.appendChild(mensaje('Todavía no apruebas la evaluación final de ningún curso. Cuando lo hagas, tu constancia aparecerá aquí.'));
          cont.appendChild(el('a', { class: 'btn btn-primary btn-sm', href: 'academia.html', text: 'Ir a la Academia' }));
          return;
        }
        var pedido = params.get('curso');
        lista.forEach(function (k) { cont.appendChild(tarjeta(k, perfil.display_name || '', pedido === k.course_id)); });
        if (pedido) { var t = document.getElementById('c-' + pedido); if (t) t.scrollIntoView({ block: 'start' }); }
      });
    });
  }

  // ---------- Verificación pública ----------
  function verificar(codigo) {
    root.textContent = '';
    root.appendChild(el('h1', { class: 'cns-h1', text: 'Verificar una constancia' }));
    var cont = el('div', { class: 'cns-list' }, [mensaje('Comprobando…')]);
    root.appendChild(cont);
    root.appendChild(el('p', { class: 'cns-legal-page', text: AVISO }));
    var sb = cliente();
    if (!sb) { cont.textContent = ''; cont.appendChild(mensaje('No se pudo conectar. Recarga la página.')); return; }
    sb.rpc('constancia_verificar', { p_codigo: codigo }).then(function (r) {
      cont.textContent = '';
      var d = r && r.data;
      track('constancia_verificar', { estado: (d && d.estado) || 'error' });
      if (r.error || !d) { cont.appendChild(mensaje('No se pudo comprobar ahora. Inténtalo de nuevo en un momento.')); return; }
      if (d.estado === 'valida') {
        cont.appendChild(el('section', { class: 'cns-card cns-ok' }, [
          el('p', { class: 'cns-badge', text: 'Constancia válida' }),
          el('p', { class: 'cns-sub', text: 'Emitida por Inglés con Leo a:' }),
          el('p', { class: 'cns-name-sm', text: d.nombre }),
          el('p', { class: 'cns-sub', text: 'Curso aprobado: ' + d.curso }),
          el('p', { class: 'cns-sub', text: 'Calificación en la evaluación final: ' + d.score_pct + ' %' }),
          el('p', { class: 'cns-sub', text: 'Fecha: ' + fecha(d.aprobada_at) }),
          el('p', { class: 'cns-hint', text: 'Código ' + agrupar(d.codigo) })
        ]));
        // 7 dic 2026: invitación sin datos personales; el enlace lleva su origen para medir recomendaciones.
        cont.appendChild(el('section', { class: 'cns-card' }, [
          el('p', { class: 'cns-sub', text: '¿Tú también quieres aprender inglés con explicaciones en español? Practica gratis cada día, sin tarjeta.' }),
          el('a', { class: 'btn btn-primary btn-sm', href: 'practica.html?utm_source=compartido&utm_medium=alumno&utm_campaign=constancia', text: 'Practicar gratis', onclick: function () { track('constancia_invitacion', {}); } })
        ]));
      } else if (d.estado === 'privada') {
        cont.appendChild(mensaje('Esta constancia existe, pero su titular no la ha hecho pública. Si te la enviaron, pídele que active la opción de verificación.'));
      } else {
        cont.appendChild(mensaje('No encontramos una constancia con este código. Revisa que el enlace esté completo.', 'cns-bad'));
      }
    });
  }

  var c = params.get('c');
  if (c) verificar(c); else alumno();
})();
