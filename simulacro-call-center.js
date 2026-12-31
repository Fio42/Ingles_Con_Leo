/* Simulacro de prueba de inglés para call center (4 dic 2026).
   Imita el TIPO de tareas de pruebas automáticas como Versant (Pearson) y SVAR (SHL): leer en voz alta, escuchar y
   repetir, ordenar frases, conversaciones, elegir la frase correcta y responder una llamada.
   Honestidad: no es la prueba oficial ni usa su calificación. En las tareas habladas, el número es cuánto coincidió lo
   que entendió el reconocimiento de voz del navegador con el texto, nada más. El progreso queda en este navegador.
   Las opciones y las fichas se mezclan en cada intento. */
(function(){
  'use strict';
  var root = document.getElementById('sim');
  if(!root) return;
  var AUD = 'audio/simulacro-call-center/';

  var PARTES = [
    { id:'leer', titulo:'Parte 1. Lee en voz alta', tipo:'leer',
      intro:'Lee cada frase en voz alta, completa y con calma. En la prueba real tienes unos segundos para prepararte y una sola oportunidad.',
      items:[
        { en:'Thank you for calling customer support. My name is Alex, and I will be helping you today.', es:'Gracias por llamar a soporte. Me llamo Alex y hoy le voy a ayudar.' },
        { en:'I understand how frustrating this must be, and I am going to do everything I can to fix it.', es:'Entiendo lo frustrante que debe ser y voy a hacer todo lo posible por resolverlo.' },
        { en:'Your new card will arrive within five to seven business days.', es:'Su nueva tarjeta llegará en cinco a siete días hábiles.' }
      ] },
    { id:'repetir', titulo:'Parte 2. Escucha y repite', tipo:'repetir',
      intro:'Escucha la frase una sola vez y repítela igual. La frase escrita aparece después, para que compares.',
      items:[
        { a:'repetir-1.mp3', en:'Could you spell your last name for me?', es:'¿Podría deletrearme su apellido?' },
        { a:'repetir-2.mp3', en:'I am going to transfer you to the billing department.', es:'Le voy a transferir al departamento de facturación.' },
        { a:'repetir-3.mp3', en:'Please hold while I check that information.', es:'Por favor, espere mientras reviso esa información.' },
        { a:'repetir-4.mp3', en:'Your payment was received this morning.', es:'Su pago se recibió esta mañana.' },
        { a:'repetir-5.mp3', en:'I apologize for the inconvenience.', es:'Le pido disculpas por las molestias.' },
        { a:'repetir-6.mp3', en:'We can offer you a replacement or a full refund.', es:'Podemos ofrecerle un reemplazo o el reembolso completo.' }
      ] },
    { id:'ordenar', titulo:'Parte 3. Ordena la frase', tipo:'ordenar',
      intro:'Toca los tres pedazos en el orden correcto. En la prueba real los oyes y dices la frase completa: después de armarla, dila en voz alta.',
      items:[
        { w:['I can help you', 'with that', 'right away'], es:'Le puedo ayudar con eso de inmediato.' },
        { w:['Could you', 'confirm your', 'email address?'], es:'¿Podría confirmar su correo electrónico?' },
        { w:['The technician', 'will visit', 'your home'], es:'El técnico visitará su casa.' },
        { w:['Let me', 'check', 'your account'], es:'Permítame revisar su cuenta.' },
        { w:['Is there', 'anything else', 'I can do?'], es:'¿Hay algo más que pueda hacer?' }
      ] },
    { id:'conversar', titulo:'Parte 4. Conversaciones', tipo:'elegir',
      intro:'Escucha una conversación corta entre un cliente y un agente, y responde la pregunta. Intenta escuchar una sola vez.',
      items:[
        { a:['conversacion-1-1.mp3', 'conversacion-1-2.mp3'], q:'What is the customer\'s problem?', o:['The laptop has not arrived.', 'The laptop is broken.', 'The customer wants a refund.'], c:0,
          t:'Customer: Hi, I ordered a laptop last week, but it still hasn\'t arrived.\nAgent: I\'m sorry about that. Let me check the tracking number.' },
        { a:['conversacion-2-1.mp3', 'conversacion-2-2.mp3', 'conversacion-2-3.mp3'], q:'How much will the customer pay every three months?', o:['Thirty dollars', 'Ninety dollars', 'Sixty dollars'], c:1,
          t:'Agent: Your plan costs thirty dollars a month.\nCustomer: Can I pay every three months instead?\nAgent: Yes, that would be ninety dollars.' },
        { a:['conversacion-3-1.mp3', 'conversacion-3-2.mp3'], q:'What will the agent send?', o:['A new password', 'A link to reset the password', 'A new account'], c:1,
          t:'Customer: I can\'t log in. It says my password is wrong.\nAgent: No problem. I\'ll send you a link to reset it.' },
        { a:['conversacion-4-1.mp3', 'conversacion-4-2.mp3', 'conversacion-4-3.mp3'], q:'When is the new appointment?', o:['Friday morning', 'Monday morning', 'Monday afternoon'], c:1,
          t:'Customer: I\'d like to cancel my appointment on Friday.\nAgent: Of course. Would you like to move it to Monday instead?\nCustomer: Yes, Monday morning is perfect.' }
      ] },
    { id:'correcta', titulo:'Parte 5. ¿Cuál está bien dicha?', tipo:'elegir',
      intro:'Algunas pruebas, como SVAR, te piden reconocer la frase correcta. Elige la única que está bien.',
      items:[
        { q:'Elige la frase correcta.', o:['She doesn\'t work on weekends.', 'She don\'t work on weekends.', 'She not works on weekends.'], c:0, x:'Con she va doesn\'t + verbo base.' },
        { q:'Elige la frase correcta.', o:['I have been working here for two years.', 'I am working here since two years.', 'I work here since two years.'], c:0, x:'Algo que empezó y sigue: presente perfecto con for + cantidad de tiempo.' },
        { q:'Elige la frase correcta.', o:['Can you tell me where the office is?', 'Can you tell me where is the office?', 'Can you tell me where the office are?'], c:0, x:'En una pregunta indirecta el verbo va al final: where the office is.' },
        { q:'Elige la frase correcta.', o:['If you call before noon, we will process it today.', 'If you will call before noon, we process it today.', 'If you called before noon, we will process it today.'], c:0, x:'Condición real: if + presente, y will en la otra parte.' },
        { q:'Elige la frase correcta.', o:['The customer asked me to call back later.', 'The customer asked me call back later.', 'The customer asked to me call back later.'], c:0, x:'Se dice ask someone to do something: asked me to call.' }
      ] },
    { id:'llamada', titulo:'Parte 6. Responde una llamada', tipo:'llamada',
      intro:'Escucha al cliente y responde como agente, en voz alta, en unos 30 segundos. Aquí no hay una sola respuesta correcta: al final ves una respuesta modelo y una lista para revisarte.',
      items:[
        { a:'llamada-1.mp3', cliente:'Hi, I was charged twice for my last order, and I need the money back.',
          tarea:'Discúlpate, pide un dato para verificar la cuenta y explica qué vas a hacer.',
          modelo:'I\'m so sorry for the trouble. May I have the email on your account to verify it? Then I\'ll cancel the duplicate charge right away, and you\'ll see the money back on your card.' },
        { a:'llamada-2.mp3', cliente:'Hello, my internet has been very slow since yesterday.',
          tarea:'Muestra empatía, haz una pregunta para entender el problema y ofrece una solución.',
          modelo:'I understand, that must be frustrating. Are you using Wi-Fi or a cable? Let me restart your connection from here, and I\'ll stay on the line while you test it.' }
      ] }
  ];
  var PISTAS = [
    { k:'Mostraste empatía o pediste disculpas', re:/\b(sorry|apologi[sz]e|understand|frustrating|unfortunately)\b/ },
    { k:'Hiciste una pregunta al cliente', re:/\b(could you|can you|may i|could i|can i|are you|do you|did you|is it|what|which|when|how)\b/ },
    { k:'Dijiste lo que vas a hacer', re:/\b(i'll|i will|let me|i can|i'm going to|i am going to)\b/ },
    { k:'Cerraste con amabilidad', re:/\b(anything else|thank you|thanks|have a (great|nice|good) day)\b/ }
  ];

  /* ---------- utilidades ---------- */
  var KEY = 'icl_simulacro_cc_v1';
  var estado = (function(){ try{ return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; }catch(e){ return {}; } })();
  function guardar(){ try{ localStorage.setItem(KEY, JSON.stringify(estado)); }catch(e){} }
  function el(tag, cls, txt){ var n = document.createElement(tag); if(cls) n.className = cls; if(txt != null) n.textContent = txt; return n; }
  function mezclar(a){ a = a.slice(); for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function ev(n, p){ try{ if(typeof gtag === 'function') gtag('event', n, p || {}); }catch(e){} }
  var CONTR = { im:'i am', ill:'i will', ive:'i have', youre:'you are', youll:'you will', dont:'do not', doesnt:'does not', cant:'can not', cannot:'can not', wont:'will not', isnt:'is not', arent:'are not', hasnt:'has not', havent:'have not', thats:'that is', lets:'let us' };
  var NUM = { '2':'two', '3':'three', '5':'five', '7':'seven', '30':'thirty', '90':'ninety' };
  function palabras(s){
    return String(s).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean)
      .map(function(w){ return CONTR[w] || NUM[w] || w; }).join(' ').split(' ');
  }
  // Palabras del texto que aparecen en lo reconocido, en el mismo orden (subsecuencia común más larga).
  function coincidencia(meta, dicho){
    var a = palabras(meta), b = palabras(dicho), m = a.length, n = b.length, d = [];
    for(var i = 0; i <= m; i++) d.push(new Array(n + 1).fill(0));
    for(var x = 1; x <= m; x++) for(var y = 1; y <= n; y++) d[x][y] = a[x - 1] === b[y - 1] ? d[x - 1][y - 1] + 1 : Math.max(d[x - 1][y], d[x][y - 1]);
    return { ok: d[m][n], total: m };
  }
  // Un audio o una conversación (lista de audios, una voz por turno) que suenan seguidos, con una pausa breve.
  function audioBtn(src, texto){
    var b = el('button', 'sim-play', texto || '▶ Escuchar'); b.type = 'button';
    var lista = [].concat(src), au = null, turno = 0;
    function tocar(){
      au = new Audio(AUD + lista[turno]);
      au.addEventListener('error', function(){ b.textContent = 'Audio no disponible'; b.disabled = true; b.dispatchEvent(new CustomEvent('sinaudio')); }, { once:true });
      au.addEventListener('ended', function(){ turno++; if(turno < lista.length) setTimeout(tocar, 450); else b.dispatchEvent(new CustomEvent('escuchado')); }, { once:true });
      var p = au.play(); if(p && p.catch) p.catch(function(){});
    }
    b.addEventListener('click', function(){ if(au){ au.pause(); } turno = 0; tocar(); });
    return b;
  }

  /* ---------- voz: reconocimiento del navegador, o grabarse y escucharse ---------- */
  var Rec = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  function hablar(caja, meta, alTerminar){
    var zona = el('div', 'sim-voz');
    if(Rec){
      var b = el('button', 'btn btn-primary sim-mic', '🎤 Habla ahora'); b.type = 'button';
      var est = el('p', 'sim-estado');
      b.addEventListener('click', function(){
        var r; try{ r = new Rec(); }catch(e){ return; }
        r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 1;
        var texto = '', fin = false;
        b.disabled = true; est.textContent = 'Escuchando… habla con claridad.';
        r.onresult = function(e){ texto = ''; for(var i = 0; i < e.results.length; i++) texto += e.results[i][0].transcript + ' '; };
        var terminar = function(){ if(fin) return; fin = true; b.disabled = false; b.textContent = '🎤 Intentar otra vez'; est.textContent = ''; alTerminar(texto.trim() || null); };
        r.onerror = function(e){ if(e && e.error === 'not-allowed') est.textContent = 'El navegador no tiene permiso para usar el micrófono.'; terminar(); };
        r.onend = terminar;
        try{ r.start(); }catch(e){ terminar(); }
        setTimeout(function(){ try{ r.stop(); }catch(e){} }, meta ? 15000 : 40000);
      });
      zona.appendChild(b); zona.appendChild(est);
    } else {
      zona.appendChild(el('p', 'sim-nota', 'Tu navegador no reconoce voz (funciona en Chrome o Edge). Dilo en voz alta y después marca cómo te fue.'));
      var si = el('button', 'btn btn-primary', 'Lo dije completo'); si.type = 'button';
      var no = el('button', 'btn btn-ghost', 'Me trabé o me faltaron palabras'); no.type = 'button';
      si.addEventListener('click', function(){ alTerminar('', true); });
      no.addEventListener('click', function(){ alTerminar('', false); });
      var fila = el('div', 'sim-acciones'); fila.appendChild(si); fila.appendChild(no); zona.appendChild(fila);
    }
    caja.appendChild(zona);
  }

  /* ---------- render de cada parte ---------- */
  function siguiente(cont, parte, idx, res){
    var b = el('button', 'btn btn-primary sim-sig', idx + 1 < parte.items.length ? 'Siguiente →' : 'Terminar esta parte →'); b.type = 'button';
    b.addEventListener('click', function(){ estado[parte.id] = estado[parte.id] || { r:[] }; estado[parte.id].r[idx] = res; estado[parte.id].i = idx + 1; guardar(); pintarParte(parte); });
    cont.appendChild(b); b.focus({ preventScroll:true });
  }
  function itemLeer(cont, parte, it, idx, oculto){
    var frase = el('p', 'sim-en', it.en); if(oculto) frase.hidden = true;
    cont.appendChild(frase);
    var es = el('p', 'sim-es', it.es); if(oculto) es.hidden = true; cont.appendChild(es);
    hablar(cont, it.en, function(texto, auto){
      cont.querySelectorAll('.sim-fb, .sim-sig').forEach(function(n){ n.remove(); });
      frase.hidden = false; es.hidden = false;
      var fb = el('div', 'sim-fb'), res;
      if(texto){
        var c = coincidencia(it.en, texto);
        res = { p: c.ok / c.total };
        fb.appendChild(el('p', 'sim-dicho', 'Lo que entendió tu navegador: «' + texto + '»'));
        fb.appendChild(el('p', 'sim-medida ' + (res.p >= 0.85 ? 'ok' : 'no'), 'Coincidencia con el texto: ' + c.ok + ' de ' + c.total + ' palabras.'));
        if(res.p < 0.85) fb.appendChild(el('p', 'sim-nota', 'Repite las palabras que faltaron, despacio y separando bien cada una. Con ruido o mala conexión el navegador también se equivoca.'));
      } else if(auto !== undefined){
        res = { p: auto ? 1 : 0.5, auto:true };
        fb.appendChild(el('p', 'sim-nota', auto ? 'Bien. Compara con el texto y fíjate en las palabras largas.' : 'Vuelve a intentarlo más despacio: primero las palabras difíciles solas, luego la frase completa.'));
      } else {
        res = { p: 0 };
        fb.appendChild(el('p', 'sim-nota', 'No se escuchó nada. Revisa que el micrófono esté permitido y habla un poco más cerca.'));
      }
      cont.appendChild(fb); siguiente(cont, parte, idx, res);
    });
  }
  function itemRepetir(cont, parte, it, idx){
    var play = audioBtn(it.a, '▶ Escuchar la frase');
    cont.appendChild(play);
    play.addEventListener('sinaudio', function(){
      // Sin audio todavía: se muestra la frase 4 segundos y se oculta, para practicar de memoria.
      var t = el('p', 'sim-en', it.en); cont.insertBefore(t, play.nextSibling);
      setTimeout(function(){ t.remove(); }, 4000);
    });
    itemLeer(cont, parte, it, idx, true);
  }
  function itemOrdenar(cont, parte, it, idx){
    cont.appendChild(el('p', 'sim-es', it.es));
    var linea = el('div', 'sim-linea'), banco = el('div', 'sim-banco');
    var orden = mezclar(it.w);
    for(var k = 0; k < 4 && orden.join(' ') === it.w.join(' '); k++) orden = mezclar(it.w);
    var comprobar = el('button', 'btn btn-primary', 'Comprobar'); comprobar.type = 'button'; comprobar.disabled = true;
    orden.forEach(function(w){
      var f = el('button', 'sim-ficha', w); f.type = 'button';
      f.addEventListener('click', function(){ (f.parentNode === banco ? linea : banco).appendChild(f); comprobar.disabled = banco.children.length > 0; });
      banco.appendChild(f);
    });
    comprobar.addEventListener('click', function(){
      var armado = Array.prototype.map.call(linea.children, function(n){ return n.textContent; }).join(' ');
      var ok = armado === it.w.join(' ');
      Array.prototype.forEach.call(linea.children, function(n){ n.disabled = true; });
      comprobar.remove(); linea.classList.add(ok ? 'ok' : 'no');
      var fb = el('div', 'sim-fb');
      fb.appendChild(el('p', 'sim-medida ' + (ok ? 'ok' : 'no'), ok ? '¡Bien! Ahora dila en voz alta, de corrido.' : 'Así va: ' + it.w.join(' ')));
      cont.appendChild(fb); siguiente(cont, parte, idx, { p: ok ? 1 : 0 });
    });
    cont.appendChild(linea); cont.appendChild(banco); cont.appendChild(comprobar);
  }
  function itemElegir(cont, parte, it, idx){
    if(it.a){
      var play = audioBtn(it.a, '▶ Escuchar la conversación'); cont.appendChild(play);
      play.addEventListener('sinaudio', function(){ if(tr){ tr.hidden = false; tr.open = true; } });
    }
    cont.appendChild(el('p', 'sim-q', it.q));
    var opts = el('div', 'sim-opts');
    var orden = mezclar(it.o.map(function(_, i){ return i; }));
    orden.forEach(function(i){
      var b = el('button', 'option sim-opt', it.o[i]); b.type = 'button';
      b.addEventListener('click', function(){
        Array.prototype.forEach.call(opts.children, function(x){ x.disabled = true; });
        var ok = i === it.c; b.classList.add(ok ? 'correct' : 'wrong');
        if(!ok) opts.children[orden.indexOf(it.c)].classList.add('correct');
        var fb = el('div', 'sim-fb');
        fb.appendChild(el('p', 'sim-medida ' + (ok ? 'ok' : 'no'), ok ? '¡Correcto!' : 'La respuesta es: ' + it.o[it.c]));
        if(it.x) fb.appendChild(el('p', 'sim-nota', it.x));
        if(tr) tr.hidden = false;
        cont.appendChild(fb); siguiente(cont, parte, idx, { p: ok ? 1 : 0 });
      });
      opts.appendChild(b);
    });
    cont.appendChild(opts);
    var tr = null;
    if(it.t){
      tr = el('details', 'sim-tr'); tr.hidden = true;
      tr.appendChild(el('summary', null, 'Ver la transcripción'));
      it.t.split('\n').forEach(function(l){ tr.appendChild(el('p', 'sim-en sim-small', l)); });
      cont.appendChild(tr);
    }
  }
  function itemLlamada(cont, parte, it, idx){
    var play = audioBtn(it.a, '▶ Escuchar al cliente'); cont.appendChild(play);
    var cli = el('p', 'sim-en', 'Cliente: «' + it.cliente + '»'); cli.hidden = true; cont.appendChild(cli);
    play.addEventListener('sinaudio', function(){ cli.hidden = false; });
    play.addEventListener('escuchado', function(){ cli.hidden = false; });
    cont.appendChild(el('p', 'sim-q', 'Tu tarea: ' + it.tarea));
    hablar(cont, null, function(texto, auto){
      cont.querySelectorAll('.sim-fb, .sim-sig').forEach(function(n){ n.remove(); });
      var fb = el('div', 'sim-fb'), hechos = 0;
      if(texto){
        fb.appendChild(el('p', 'sim-dicho', 'Lo que entendió tu navegador: «' + texto + '»'));
        var t = ' ' + texto.toLowerCase() + ' ';
        var ul = el('ul', 'sim-check');
        PISTAS.forEach(function(p){ var si = p.re.test(t); if(si) hechos++; ul.appendChild(el('li', si ? 'ok' : 'no', (si ? '✓ ' : '○ ') + p.k)); });
        fb.appendChild(el('p', 'sim-nota', 'Pistas automáticas por palabras clave (pueden fallar, no es una calificación):'));
        fb.appendChild(ul);
      } else {
        fb.appendChild(el('p', 'sim-nota', 'Revisa tu respuesta con esta lista: ¿mostraste empatía, hiciste una pregunta, dijiste qué vas a hacer y cerraste con amabilidad?'));
      }
      var m = el('div', 'sim-modelo'); m.appendChild(el('p', 'sim-q', 'Una respuesta modelo:')); m.appendChild(el('p', 'sim-en', it.modelo));
      fb.appendChild(m); cli.hidden = false;
      cont.appendChild(fb); siguiente(cont, parte, idx, { p: texto ? hechos / PISTAS.length : (auto ? 1 : 0.5), abierta:true });
    });
  }

  function pintarParte(parte){
    var sec = root.querySelector('[data-parte="' + parte.id + '"]');
    var box = sec.querySelector('.sim-box'); box.innerHTML = '';
    var st = estado[parte.id] || { r:[], i:0 }, idx = st.i || 0;
    if(idx >= parte.items.length){
      var ok = 0; (st.r || []).forEach(function(r){ ok += r && r.p ? r.p : 0; });
      var pct = Math.round(100 * ok / parte.items.length);
      box.appendChild(el('p', 'sim-hecho', parte.tipo === 'llamada' ? '✓ Parte terminada. Repítela con otras palabras cuando quieras.' : '✓ Parte terminada: ' + pct + '% ' + (parte.tipo === 'leer' || parte.tipo === 'repetir' ? 'de coincidencia promedio.' : 'de aciertos.')));
      var otra = el('button', 'sim-otra', 'Repetir esta parte'); otra.type = 'button';
      otra.addEventListener('click', function(){ estado[parte.id] = { r:[], i:0 }; guardar(); pintarParte(parte); });
      box.appendChild(otra);
      pintarResumen();
      if(!st.ev){ st.ev = 1; estado[parte.id] = st; guardar(); ev('simulacro_cc_parte', { parte: parte.id, resultado: pct }); }
      return;
    }
    if(idx === 0 && !st.inicio){ st.inicio = 1; estado[parte.id] = st; guardar(); }
    box.appendChild(el('p', 'sim-n', 'Pregunta ' + (idx + 1) + ' de ' + parte.items.length));
    var it = parte.items[idx];
    if(parte.tipo === 'leer') itemLeer(box, parte, it, idx, false);
    else if(parte.tipo === 'repetir') itemRepetir(box, parte, it, idx);
    else if(parte.tipo === 'ordenar') itemOrdenar(box, parte, it, idx);
    else if(parte.tipo === 'elegir') itemElegir(box, parte, it, idx);
    else itemLlamada(box, parte, it, idx);
  }

  var RECOM = {
    leer: { t:'Pronunciación y fluidez al leer', h:'sonidos.html', l:'Practica los sonidos del inglés' },
    repetir: { t:'Escuchar y repetir', h:'articulo-listening-a1.html', l:'Listening con audio' },
    ordenar: { t:'Orden de la frase y preguntas corteses', h:'articulo-como-hacer-preguntas-en-ingles.html', l:'Cómo hacer preguntas en inglés' },
    conversar: { t:'Comprensión de llamadas', h:'articulo-examen-ingles-call-center.html#listening', l:'Listening de call center' },
    correcta: { t:'Gramática de atención al cliente', h:'articulo-examen-ingles-call-center.html#gramatica', l:'Gramática de call center' },
    llamada: { t:'Responder llamadas', h:'articulo-ingles-atencion-cliente.html', l:'Frases de atención al cliente' }
  };
  function pintarResumen(){
    var r = document.getElementById('sim-resumen'); if(!r) return;
    var hechas = PARTES.filter(function(p){ var s = estado[p.id]; return s && s.i >= p.items.length; });
    if(hechas.length < PARTES.length){ r.hidden = true; return; }
    r.hidden = false; r.innerHTML = '';
    r.appendChild(el('h2', null, 'Tu resumen orientativo'));
    r.appendChild(el('p', 'sim-nota', 'No es una nota de Versant ni de SVAR: es una guía para saber qué practicar primero.'));
    var flojas = [];
    var ul = el('ul', 'sim-res');
    PARTES.forEach(function(p){
      var s = estado[p.id], ok = 0; (s.r || []).forEach(function(x){ ok += x && x.p ? x.p : 0; });
      var pct = Math.round(100 * ok / p.items.length);
      if(pct < 75) flojas.push(p.id);
      ul.appendChild(el('li', pct >= 75 ? 'ok' : 'no', p.titulo.replace(/^Parte \d\. /, '') + ': ' + (p.tipo === 'llamada' ? 'revisada con la lista' : pct + '%')));
    });
    r.appendChild(ul);
    if(flojas.length){
      r.appendChild(el('p', 'sim-q', 'Practica primero:'));
      var lis = el('ul');
      flojas.forEach(function(id){ var x = RECOM[id], li = el('li'); var a = el('a', 'inline-link', x.l); a.href = x.h; li.appendChild(document.createTextNode(x.t + ': ')); li.appendChild(a); lis.appendChild(li); });
      r.appendChild(lis);
    } else r.appendChild(el('p', null, 'Vas muy bien en todas las partes. Repite el simulacro otro día con calma y graba tus respuestas de la parte 6.'));
    var cta = el('div', 'article-cta');
    cta.appendChild(el('h3', null, '¿Quieres practicar cada día con un plan a tu nivel?'));
    cta.appendChild(el('p', null, 'Con tu cuenta gratis guardas tu progreso y Riso AI te prepara repasos con tus errores.'));
    var a = el('a', 'btn btn-primary', 'Practicar gratis →'); a.href = 'practica.html'; a.style.width = 'fit-content';
    a.addEventListener('click', function(){ ev('simulacro_cc_cta'); });
    cta.appendChild(a); r.appendChild(cta);
  }

  // Desde el 31 dic 2026 «inicio» es el primer toque dentro del simulador, una vez por navegador. Antes se enviaba al cargar la
  // página: las cifras de antes y de después no se comparan.
  root.addEventListener('click', function(e){ if(!estado.empezo && e.target.closest('button')){ estado.empezo = 1; guardar(); ev('simulacro_cc_inicio'); } }, true);
  PARTES.forEach(function(p){
    var sec = el('section', 'sim-parte'); sec.setAttribute('data-parte', p.id); sec.id = 'parte-' + p.id;
    sec.appendChild(el('h2', null, p.titulo)); sec.appendChild(el('p', null, p.intro));
    sec.appendChild(el('div', 'sim-box')); root.appendChild(sec); pintarParte(p);
  });
  var res = el('section', 'sim-resumen'); res.id = 'sim-resumen'; res.hidden = true; root.appendChild(res); pintarResumen();
  window.__simulacroCC = { PARTES: PARTES, coincidencia: coincidencia };
})();
