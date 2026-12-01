/* Test rápido de 5 preguntas (opcional). Recomienda UN curso o actividad concreta de la ruta de la academia.
   - Nunca es obligatorio: desde el principio y en cada pregunta se puede practicar ya o elegir curso sin terminarlo.
   - Adaptativo: búsqueda binaria sobre los 12 cursos de la ruta (4 preguntas) + 1 pregunta de confirmación.
   - No guarda nada en la cuenta ni cambia el progreso; solo recomienda. El test completo de 30 preguntas sigue igual.
   - Las opciones se muestran en orden aleatorio cada vez. Cada frase en inglés es única. */
(function (root) {
  'use strict';
  // Ruta de la academia en orden (academia-data.js). gratis = completo con cuenta gratis. tema = práctica gratis del tema
  // (comprobada por tools/tests/test-rapido.test.js: 3 o más ejercicios gratis); null = no hay práctica gratis exacta.
  var CURSOS = [
    { id: 'pronombres', nombre: 'Pronombres personales', tema: null },
    { id: 'to-be', nombre: 'TO BE', gratis: true, tema: 'to-be-presente' },
    { id: 'articulos', nombre: 'Artículos y plurales', tema: 'a-an' },
    { id: 'posesivos', nombre: 'Posesivos y demostrativos', tema: null },
    { id: 'there-is-are', nombre: 'THERE IS / THERE ARE', tema: null },
    { id: 'can', nombre: "CAN / CAN'T", tema: null },
    { id: 'presente-simple', nombre: 'Presente simple', tema: null },
    { id: 'do-does', nombre: 'DO / DOES', tema: 'do-does' },
    { id: 'in-on-at', nombre: 'IN / ON / AT', tema: 'in-on-at' },
    { id: 'wh', nombre: 'WH-QUESTIONS', tema: null },
    { id: 'presente-continuo', nombre: 'Presente continuo', tema: null },
    { id: 'pasado-simple', nombre: 'Pasado simple', gratis: true, tema: null }
  ];
  // Una pregunta por curso, en el mismo orden. La primera opción es la correcta (se mezclan al mostrarlas).
  var PREGUNTAS = [
    { q: 'Ana is my sister. ___ lives in Lima.', op: ['She', 'Her', 'Hers'] },
    { q: 'My parents ___ at home right now.', op: ['are', 'is', 'am'] },
    { q: 'Her cousin is ___ engineer.', op: ['an', 'a', 'any'] },
    { q: 'This is Tom, and that is ___ car.', op: ['his', 'he', 'him'] },
    { q: '___ two banks near my office.', op: ['There are', 'There is', 'It has'] },
    { q: 'My brother ___ swim very well.', op: ['can', 'cans', 'can to'] },
    { q: 'Maria ___ coffee every morning.', op: ['drinks', 'drink', 'drinking'] },
    { q: '___ your cousin work on Saturdays?', op: ['Does', 'Do', 'Is'] },
    { q: 'The meeting is ___ Monday.', op: ['on', 'in', 'at'] },
    { q: '___ do you live? In Medellín.', op: ['Where', 'What', 'Who'] },
    { q: 'Look! The kids ___ in the park.', op: ['are playing', 'play', 'is playing'] },
    { q: 'Last weekend we ___ a great movie.', op: ['watched', 'watch', 'watching'] }
  ];
  var N = CURSOS.length;

  // Estado puro (sin pantalla): se puede probar en Node.
  function nuevo() { return { lo: 0, hi: N, paso: 0, respuestas: [], confirmar: null }; }
  function siguiente(st) {
    if (st.paso >= 5) return null;
    if (st.paso < 4 && st.lo < st.hi) return Math.floor((st.lo + st.hi) / 2);
    // Confirmación: la pregunta del curso que se va a recomendar (o la última si domina todo).
    st.confirmar = Math.min(st.hi, N - 1);
    return st.confirmar;
  }
  function responder(st, idx, correcta) {
    st.respuestas.push({ curso: idx, ok: !!correcta });
    if (st.paso < 4 && st.confirmar === null) { if (correcta) st.lo = idx + 1; else st.hi = idx; }
    st.paso++;
    if (st.paso < 5 && st.lo >= st.hi && st.confirmar === null) st.paso = 4; // ya está ubicado: solo falta confirmar
    return st;
  }
  // Recomendación: el primer curso no dominado. Si la confirmación sale bien, avanza uno (sin pasarse del final).
  function recomendar(st) {
    var i = Math.min(st.hi, N - 1), dominaTodo = st.hi >= N;
    var c = st.confirmar === null ? null : st.respuestas[st.respuestas.length - 1];
    var ok = !!(c && c.ok);
    if (!dominaTodo && ok) i = Math.min(i + 1, N - 1);   // la confirmación muestra que ese curso ya lo sabe
    return { curso: CURSOS[i], indice: i, dominaRuta: dominaTodo && ok, aciertos: st.respuestas.filter(function (r) { return r.ok; }).length };
  }
  function mezclar(arr, rnd) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor((rnd || Math.random)() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  var API = { CURSOS: CURSOS, PREGUNTAS: PREGUNTAS, nuevo: nuevo, siguiente: siguiente, responder: responder, recomendar: recomendar, mezclar: mezclar };
  if (typeof module !== 'undefined') module.exports = API;
  root.TestRapido = API;
  if (typeof document === 'undefined' || !document.getElementById('tr')) return;

  /* ---------- Pantalla ---------- */
  var $ = function (id) { return document.getElementById(id); };
  function ev(n, p) { try { if (typeof root.gtag === 'function') root.gtag('event', n, p || {}); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var st = null, actual = null;

  function pregunta() {
    actual = siguiente(st);
    if (actual === null) return resultado();
    var p = PREGUNTAS[actual], ops = mezclar(p.op).concat(['No lo sé']);
    $('tr').innerHTML = '<p class="paso">Pregunta ' + (st.paso + 1) + ' · máximo 5</p><div class="barra"><i style="width:' + (st.paso * 20) + '%"></i></div>' +
      '<p class="frase" lang="en">' + esc(p.q) + '</p><div class="ops">' +
      ops.map(function (o) { return '<button type="button" class="op" data-o="' + esc(o) + '"' + (o === 'No lo sé' ? ' data-nose="1"' : ' lang="en"') + '>' + esc(o) + '</button>'; }).join('') +
      '</div><p class="salidas"><a href="practica.html?empezar=1" data-salir="practicar">Saltar el test y practicar ya</a></p>';
    $('tr').querySelectorAll('.op').forEach(function (b) {
      b.onclick = function () { responder(st, actual, b.getAttribute('data-o') === p.op[0]); pregunta(); };
    });
    var f = $('tr').querySelector('.op'); if (f) f.focus({ preventScroll: true });
    salidas();
  }
  function resultado() {
    var r = recomendar(st), c = r.curso;
    ev('quick_test_completed', { recomendado: c.id, aciertos: r.aciertos });
    var titulo = r.dominaRuta ? 'Vas muy bien: dominas la ruta inicial' : 'Te recomendamos: ' + c.nombre;
    var porque = r.dominaRuta ? 'Respondiste bien hasta el último curso de la ruta. Repasa Pasado simple o haz el test completo para ver tu nivel exacto.'
      : 'Es el primer tema de la ruta que todavía te cuesta. Empezar ahí te ahorra tiempo.';
    var principal = c.gratis
      ? '<a class="btn" href="academia.html?curso=' + c.id + '&empezar=1" data-cta="curso">Empezar ' + esc(c.nombre) + ' gratis</a><p class="nota">Curso completo gratis con tu cuenta.</p>'
      : '<a class="btn" href="academia.html?curso=' + c.id + '" data-cta="curso">Ver el curso ' + esc(c.nombre) + '</a><p class="nota">Incluido en la membresía.</p>';
    var alterna = c.tema ? '<a class="btn sec" href="practica.html?skill=grammar&tema=' + c.tema + '" data-cta="practica-tema">Practicar este tema gratis ahora</a>'
      : '<a class="btn sec" href="practica.html?empezar=1" data-cta="practica">Practicar gratis ahora</a>';
    $('tr').innerHTML = '<p class="paso">Acertaste ' + r.aciertos + ' de ' + st.respuestas.length + '</p><h2>' + esc(titulo) + '</h2><p>' + esc(porque) + '</p>' + principal + alterna +
      '<p class="salidas"><a href="academia.html" data-salir="elegir">Prefiero elegir yo el curso</a> · <a href="test-de-nivel-de-ingles.html" data-salir="completo">Hacer el test completo (30 preguntas)</a></p>';
    $('tr').querySelectorAll('[data-cta]').forEach(function (a) { a.addEventListener('click', function () { ev('quick_test_cta', { destino: a.getAttribute('data-cta'), recomendado: c.id }); }); });
    salidas();
  }
  function salidas() { $('tr').querySelectorAll('[data-salir]').forEach(function (a) { a.addEventListener('click', function () { ev('quick_test_skip', { a: a.getAttribute('data-salir'), paso: st ? st.paso : 0 }); }); }); }
  $('trEmpezar').onclick = function () { st = nuevo(); ev('quick_test_started', {}); pregunta(); };
  document.querySelectorAll('[data-salir]').forEach(function (a) { a.addEventListener('click', function () { ev('quick_test_skip', { a: a.getAttribute('data-salir'), paso: 0 }); }); });
})(typeof window !== 'undefined' ? window : globalThis);
