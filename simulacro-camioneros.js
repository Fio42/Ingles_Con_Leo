/* Simulacro de inglés para camioneros (piloto, 31 dic 2026). Generado por construir.py a partir del motor de
   simulacro-call-center.js. Práctica propia: no es la evaluación oficial ni la predice. */
(function(){
  'use strict';
  var root = document.getElementById('sim');
  if(!root) return;
  var AUD = root.getAttribute('data-audio') || 'audio/simulacro-camioneros/';

  var PARTES = [
 {
  "id": "entender",
  "titulo": "Parte 1. Entiende la pregunta del oficial",
  "tipo": "elegir",
  "intro": "Escucha la pregunta una vez y elige qué te preguntó.",
  "items": [
   {
    "a": [
     "oficial-1.mp3"
    ],
    "q": "¿Qué te preguntó el oficial?",
    "o": [
     "¿De dónde viene?",
     "¿A dónde va?",
     "¿Dónde vive?"
    ],
    "c": 0,
    "t": "Where are you coming from?"
   },
   {
    "a": [
     "oficial-2.mp3"
    ],
    "q": "¿Qué te preguntó el oficial?",
    "o": [
     "¿A dónde se dirige hoy?",
     "¿Qué hizo hoy?",
     "¿Dónde durmió hoy?"
    ],
    "c": 0,
    "t": "Where are you headed today?"
   },
   {
    "a": [
     "oficial-3.mp3"
    ],
    "q": "¿Qué te preguntó el oficial?",
    "o": [
     "¿Qué carga transporta?",
     "¿Cuánto pesa su camión?",
     "¿Para quién llama?"
    ],
    "c": 0,
    "t": "What are you hauling?"
   },
   {
    "a": [
     "oficial-4.mp3"
    ],
    "q": "¿Qué te preguntó el oficial?",
    "o": [
     "¿Cuánto tiempo lleva manejando hoy?",
     "¿Cuántas millas faltan?",
     "¿Cuántos años tiene de chofer?"
    ],
    "c": 0,
    "t": "How long have you been driving today?"
   },
   {
    "a": [
     "oficial-5.mp3"
    ],
    "q": "¿Qué te preguntó el oficial?",
    "o": [
     "¿Cuándo tomó su último descanso?",
     "¿Cuándo revisó los frenos?",
     "¿Cuándo empezó en esta empresa?"
    ],
    "c": 0,
    "t": "When did you take your last break?"
   },
   {
    "a": [
     "oficial-6.mp3"
    ],
    "q": "¿Qué te preguntó el oficial?",
    "o": [
     "¿Puedo ver su licencia de conducir?",
     "¿Puede mover su camión?",
     "¿Tiene permiso para estacionar aquí?"
    ],
    "c": 0,
    "t": "May I see your driver's license?"
   },
   {
    "a": [
     "oficial-7.mp3"
    ],
    "q": "¿Qué te preguntó el oficial?",
    "o": [
     "¿Tiene su certificado médico?",
     "¿Necesita un médico?",
     "¿Toma algún medicamento?"
    ],
    "c": 0,
    "t": "Do you have your medical certificate?"
   },
   {
    "a": [
     "oficial-8.mp3"
    ],
    "q": "¿Qué te preguntó el oficial?",
    "o": [
     "¿Para quién trabaja?",
     "¿Quién lo está esperando?",
     "¿Con quién viaja?"
    ],
    "c": 0,
    "t": "Who do you work for?"
   }
  ]
 },
 {
  "id": "responder",
  "titulo": "Parte 2. Responde en voz alta",
  "tipo": "llamada",
  "intro": "Escucha y contesta con tus propios datos. La respuesta modelo es un ejemplo: no la memorices, di la verdad de tu viaje.",
  "items": [
   {
    "a": "oficial-1.mp3",
    "cliente": "Where are you coming from?",
    "tarea": "Responde en una o dos frases cortas.",
    "modelo": "I am coming from Dallas, Texas.",
    "es": "Vengo de Dallas, Texas.",
    "m": "chofer-1.mp3",
    "re": "\\b(from|coming|left)\\b"
   },
   {
    "a": "oficial-2.mp3",
    "cliente": "Where are you headed today?",
    "tarea": "Responde en una o dos frases cortas.",
    "modelo": "I am headed to Atlanta, Georgia.",
    "es": "Voy a Atlanta, Georgia.",
    "m": "chofer-2.mp3",
    "re": "\\b(head(ed|ing)?|going|on my way|deliver(ing)?)\\b|^\\s*to\\b|\\bdriving to\\b"
   },
   {
    "a": "oficial-3.mp3",
    "cliente": "What are you hauling?",
    "tarea": "Responde en una o dos frases cortas.",
    "modelo": "I am hauling frozen food.",
    "es": "Transporto comida congelada.",
    "m": "chofer-3.mp3",
    "re": "\\b(haul\\w*|carry\\w*|load\\w*|food|freight|cargo|produce|furniture|pallets|parts|lumber|steel|empty)\\b"
   },
   {
    "a": "oficial-4.mp3",
    "cliente": "How long have you been driving today?",
    "tarea": "Responde en una o dos frases cortas.",
    "modelo": "I have been driving for five hours.",
    "es": "Llevo cinco horas manejando.",
    "m": "chofer-4.mp3",
    "re": "^(?!.*\\bago\\b).*\\b(hours?|minutes?|since)\\b"
   },
   {
    "a": "oficial-5.mp3",
    "cliente": "When did you take your last break?",
    "tarea": "Responde en una o dos frases cortas.",
    "modelo": "I took a break two hours ago.",
    "es": "Descansé hace dos horas.",
    "m": "chofer-5.mp3",
    "re": "\\bago\\b|\\bat (\\d|noon|midnight|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)|\\bo.?clock\\b|\\bthis (morning|afternoon|evening)\\b|\\bnoon\\b|\\bhave ?n.?t\\b"
   },
   {
    "a": "oficial-6.mp3",
    "cliente": "May I see your driver's license?",
    "tarea": "Responde en una o dos frases cortas.",
    "modelo": "Yes, officer. Here is my license.",
    "es": "Sí, oficial. Aquí está mi licencia.",
    "m": "chofer-6.mp3",
    "re": "^(?!.*\\b(no|not|don[o'’]?t)\\b).*\\b(yes|here|sure|of course)\\b"
   },
   {
    "a": "oficial-7.mp3",
    "cliente": "Do you have your medical certificate?",
    "tarea": "Responde en una o dos frases cortas.",
    "modelo": "Yes, I have it right here.",
    "es": "Sí, lo tengo aquí mismo.",
    "m": "chofer-7.mp3",
    "re": "^(?!.*\\b(no|not|don[o'’]?t)\\b).*\\b(yes|here|sure|of course|i do|i have)\\b"
   },
   {
    "a": "oficial-8.mp3",
    "cliente": "Who do you work for?",
    "tarea": "Responde en una o dos frases cortas.",
    "modelo": "I work for a company in Houston.",
    "es": "Trabajo para una empresa de Houston.",
    "m": "chofer-8.mp3",
    "re": "\\b(work(ing)? for|company|drive for|myself|self.employed|owner|my own|trucking|transport|logistics)\\b"
   }
  ]
 },
 {
  "id": "instrucciones",
  "titulo": "Parte 3. Sigue la instrucción",
  "tipo": "elegir",
  "intro": "Escucha la instrucción y elige lo que tendrías que hacer.",
  "items": [
   {
    "a": [
     "instruccion-1.mp3"
    ],
    "q": "¿Qué te pide?",
    "o": [
     "Apagar el motor",
     "Encender las luces",
     "Abrir el cofre"
    ],
    "c": 0,
    "t": "Please turn off your engine."
   },
   {
    "a": [
     "instruccion-2.mp3"
    ],
    "q": "¿Qué te pide?",
    "o": [
     "Bajarse del camión",
     "Quedarse sentado",
     "Mover el camión hacia atrás"
    ],
    "c": 0,
    "t": "Step out of the truck, please."
   },
   {
    "a": [
     "instruccion-3.mp3"
    ],
    "q": "¿Qué te pide?",
    "o": [
     "Encender las luces delanteras",
     "Tocar la bocina",
     "Activar el freno"
    ],
    "c": 0,
    "t": "Turn on your headlights."
   },
   {
    "a": [
     "instruccion-4.mp3"
    ],
    "q": "¿Qué te pide?",
    "o": [
     "Pisar el freno y mantenerlo",
     "Soltar el freno",
     "Acelerar despacio"
    ],
    "c": 0,
    "t": "Press the brake pedal and hold it."
   },
   {
    "a": [
     "instruccion-5.mp3"
    ],
    "q": "¿Qué te pide?",
    "o": [
     "Llevar el camión detrás del edificio",
     "Retroceder a la carretera",
     "Estacionar en la entrada"
    ],
    "c": 0,
    "t": "Pull around to the back of the building."
   },
   {
    "a": [
     "instruccion-6.mp3"
    ],
    "q": "¿Qué te pide?",
    "o": [
     "Esperar en el camión hasta que vuelva",
     "Seguir su camino",
     "Ir a la oficina ahora"
    ],
    "c": 0,
    "t": "Wait in your truck until I come back."
   }
  ]
 },
 {
  "id": "senales",
  "titulo": "Parte 4. Lee las señales",
  "tipo": "elegir",
  "intro": "Son ejemplos de texto de señales y letreros electrónicos. En la carretera las señales también tienen formas, colores y símbolos: repasa el manual de CDL de tu estado.",
  "items": [
   {
    "senal": "WEIGH STATION NEXT RIGHT",
    "sa": "senal-1.mp3",
    "q": "¿Qué significa?",
    "o": [
     "La báscula está en la próxima salida a la derecha",
     "Zona de descanso a la izquierda",
     "Prohibido el paso de camiones"
    ],
    "c": 0
   },
   {
    "senal": "LOW CLEARANCE 12 FT 6 IN",
    "sa": "senal-2.mp3",
    "q": "¿Qué significa?",
    "o": [
     "Altura máxima limitada: 12 pies 6 pulgadas",
     "Peso máximo de 12 toneladas",
     "Faltan 12 millas"
    ],
    "c": 0
   },
   {
    "senal": "NO TRUCKS IN LEFT LANE",
    "sa": "senal-3.mp3",
    "q": "¿Qué significa?",
    "o": [
     "Los camiones no pueden usar el carril izquierdo",
     "No hay camiones a la izquierda",
     "Camiones solo por la izquierda"
    ],
    "c": 0
   },
   {
    "senal": "RIGHT LANE CLOSED AHEAD",
    "sa": "senal-4.mp3",
    "q": "¿Qué significa?",
    "o": [
     "Más adelante está cerrado el carril derecho",
     "El carril derecho es solo para salir",
     "Manténgase a la derecha"
    ],
    "c": 0
   },
   {
    "senal": "RUNAWAY TRUCK RAMP 1 MILE",
    "sa": "senal-5.mp3",
    "q": "¿Qué significa?",
    "o": [
     "Rampa de emergencia para camiones sin frenos a 1 milla",
     "Rampa de carga a 1 milla",
     "Camiones en fuga, deténgase"
    ],
    "c": 0
   },
   {
    "senal": "ROAD WORK AHEAD REDUCE SPEED",
    "sa": "senal-6.mp3",
    "q": "¿Qué significa?",
    "o": [
     "Obras adelante: reduzca la velocidad",
     "Camino en buen estado",
     "Fin de las obras"
    ],
    "c": 0
   },
   {
    "senal": "BRIDGE ICES BEFORE ROAD",
    "sa": "senal-7.mp3",
    "q": "¿Qué significa?",
    "o": [
     "El puente se congela antes que la carretera",
     "Puente cerrado por hielo",
     "Se vende hielo antes del puente"
    ],
    "c": 0
   },
   {
    "senal": "ALL TRUCKS MUST EXIT",
    "sa": "senal-8.mp3",
    "q": "¿Qué significa?",
    "o": [
     "Todos los camiones deben salir",
     "Ningún camión puede salir",
     "Salida solo para autos"
    ],
    "c": 0
   }
  ]
 },
 {
  "id": "ordenar",
  "titulo": "Parte 5. Arma tu respuesta",
  "tipo": "ordenar",
  "intro": "Toca los tres pedazos en orden y después di la frase en voz alta.",
  "items": [
   {
    "w": [
     "My logbook",
     "is on",
     "this device."
    ],
    "es": "Mi registro de horas está en este dispositivo.",
    "a": "orden-1.mp3"
   },
   {
    "w": [
     "I picked up",
     "the load",
     "in Laredo."
    ],
    "es": "Recogí la carga en Laredo.",
    "a": "orden-2.mp3"
   },
   {
    "w": [
     "The delivery",
     "is scheduled",
     "for tomorrow morning."
    ],
    "es": "La entrega está programada para mañana en la mañana.",
    "a": "orden-3.mp3"
   },
   {
    "w": [
     "I checked",
     "my tires",
     "before the trip."
    ],
    "es": "Revisé las llantas antes del viaje.",
    "a": "orden-4.mp3"
   },
   {
    "w": [
     "The papers",
     "for the load",
     "are in the folder."
    ],
    "es": "Los papeles de la carga están en la carpeta.",
    "a": "orden-5.mp3"
   },
   {
    "w": [
     "One of my lights",
     "stopped working",
     "this afternoon."
    ],
    "es": "Una de mis luces dejó de funcionar esta tarde.",
    "a": "orden-6.mp3"
   }
  ]
 },
 {
  "id": "pedir",
  "titulo": "Parte 6. Pide que te repitan",
  "tipo": "repetir",
  "intro": "Si no entendiste, es mejor decirlo que adivinar. Escucha y repite.",
  "items": [
   {
    "a": "repetir-1.mp3",
    "en": "Could you repeat that, please?",
    "es": "¿Podría repetirlo, por favor?"
   },
   {
    "a": "repetir-2.mp3",
    "en": "Could you speak more slowly, please?",
    "es": "¿Podría hablar más despacio, por favor?"
   },
   {
    "a": "repetir-3.mp3",
    "en": "I am sorry, I did not understand the last part.",
    "es": "Perdón, no entendí la última parte."
   },
   {
    "a": "repetir-4.mp3",
    "en": "Do you mean the trailer or the tractor?",
    "es": "¿Se refiere al remolque o al tractocamión?"
   }
  ]
 }
];

  /* ---------- utilidades ---------- */
  var KEY = 'icl_simulacro_cam_v1';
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
  function hablar(caja, meta, alTerminar){
    var zona = el('div', 'sim-voz');
    function manual(){
      var si = el('button', 'btn btn-primary', 'Lo dije completo'); si.type = 'button';
      var no = el('button', 'btn btn-ghost', 'Me trabé o me faltaron palabras'); no.type = 'button';
      si.addEventListener('click', function(){ alTerminar('', true); });
      no.addEventListener('click', function(){ alTerminar('', false); });
      var fila = el('div', 'sim-acciones'); fila.appendChild(si); fila.appendChild(no); zona.appendChild(fila);
    }
    if(window.VozICL && VozICL.soportado()){
      var b = el('button', 'btn btn-primary sim-mic', '🎤 Habla ahora'); b.type = 'button';
      var host = el('div'), seguir = el('button', 'btn btn-ghost sim-seguir', 'Seguir sin micrófono'); seguir.type = 'button'; seguir.hidden = true;
      b.addEventListener('click', function(){
        b.hidden = true; seguir.hidden = true;
        VozICL.escuchar(host, { maxMs: meta ? 15000 : 40000, alCancelar: function(){ b.hidden = false; }, alTerminar: function(r){
          b.hidden = false; b.textContent = '🎤 Intentar otra vez';
          if(r.ok) alTerminar(r.texto); else seguir.hidden = false;   // un fallo técnico no se califica ni muestra la respuesta
        } });
      });
      seguir.addEventListener('click', function(){ seguir.remove(); b.remove(); host.remove(); zona.appendChild(el('p', 'sim-nota', 'Dilo en voz alta y marca cómo te fue.')); manual(); });
      zona.appendChild(b); zona.appendChild(host); zona.appendChild(seguir);
    } else {
      zona.appendChild(el('p', 'sim-nota', 'Tu navegador no reconoce voz (funciona en Chrome o Edge). Dilo en voz alta y después marca cómo te fue.'));
      manual();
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
      } else {
        res = { p: auto ? 1 : 0.5, auto:true };
        fb.appendChild(el('p', 'sim-nota', auto ? 'Bien. Compara con el texto y fíjate en las palabras largas.' : 'Vuelve a intentarlo más despacio: primero las palabras difíciles solas, luego la frase completa.'));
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
      fb.appendChild(audioBtn(it.a, '▶ Oír la frase'));
      cont.appendChild(fb); siguiente(cont, parte, idx, { p: ok ? 1 : 0 });
    });
    cont.appendChild(linea); cont.appendChild(banco); cont.appendChild(comprobar);
  }
  function itemElegir(cont, parte, it, idx){
    if(it.a){
      var play = audioBtn(it.a, '▶ Escuchar'); cont.appendChild(play);
      play.addEventListener('sinaudio', function(){ if(tr){ tr.hidden = false; tr.open = true; } });
    }
    if(it.senal){ cont.appendChild(el('p', 'sim-senal', it.senal)); cont.appendChild(audioBtn(it.sa, '▶ Oír cómo se lee')); }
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
    var play = audioBtn(it.a, '▶ Escuchar al oficial'); cont.appendChild(play);
    var cli = el('p', 'sim-en', 'Oficial: «' + it.cliente + '»'); cli.hidden = true; cont.appendChild(cli);
    play.addEventListener('sinaudio', function(){ cli.hidden = false; });
    play.addEventListener('escuchado', function(){ cli.hidden = false; });
    cont.appendChild(el('p', 'sim-q', 'Tu tarea: ' + it.tarea));
    hablar(cont, null, function(texto, auto){
      cont.querySelectorAll('.sim-fb, .sim-sig').forEach(function(n){ n.remove(); });
      var fb = el('div', 'sim-fb'), hechos = 0;
      if(texto){
        fb.appendChild(el('p', 'sim-dicho', 'Lo que entendió tu navegador: «' + texto + '»'));
        var limpio = function(x){ return x.toLowerCase().replace(/[.,?!]/g, ' ').replace(/\s+/g, ' ').trim(); };
        hechos = new RegExp(it.re, 'i').test(limpio(texto).split(limpio(it.cliente)).join(' ').trim()) ? 1 : 0;   // repetir la pregunta del oficial no cuenta
        fb.appendChild(el('p', 'sim-medida ' + (hechos ? 'ok' : 'no'), hechos ? 'Se reconoció una palabra clave de la respuesta.' : 'No se reconoció la palabra clave. Compara con el ejemplo.'));
        fb.appendChild(el('p', 'sim-nota', 'Es una pista automática por palabras, puede fallar y no es una calificación.'));
      } else {
        fb.appendChild(el('p', 'sim-nota', 'Compara tu respuesta con el ejemplo: ¿contestaste justo lo que preguntó?'));
      }
      var m = el('div', 'sim-modelo'); m.appendChild(el('p', 'sim-q', 'Una respuesta modelo:')); m.appendChild(el('p', 'sim-en', it.modelo));
      m.appendChild(el('p', 'sim-es', it.es)); m.appendChild(audioBtn(it.m, '▶ Oír el ejemplo')); fb.appendChild(m); cli.hidden = false;
      cont.appendChild(fb); siguiente(cont, parte, idx, { p: texto ? hechos : (auto ? 1 : 0.5), abierta:true });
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
      if(!st.ev){ st.ev = 1; estado[parte.id] = st; guardar(); ev('simulacro_cam_parte', { parte: parte.id, resultado: pct }); }
      return;
    }
    box.appendChild(el('p', 'sim-n', 'Pregunta ' + (idx + 1) + ' de ' + parte.items.length));
    var it = parte.items[idx];
    if(parte.tipo === 'leer') itemLeer(box, parte, it, idx, false);
    else if(parte.tipo === 'repetir') itemRepetir(box, parte, it, idx);
    else if(parte.tipo === 'ordenar') itemOrdenar(box, parte, it, idx);
    else if(parte.tipo === 'elegir') itemElegir(box, parte, it, idx);
    else itemLlamada(box, parte, it, idx);
  }

  var RECOM = {
    entender: { t:'Preguntas en inglés', h:'academia.html?curso=wh', l:'Curso de preguntas con WH' },
    responder: { t:'Hablar de lo que haces', h:'academia.html?curso=presente-continuo', l:'Curso de presente continuo' },
    instrucciones: { t:'Escuchar instrucciones', h:'practica.html?skill=listening', l:'Práctica de listening' },
    senales: { t:'Lectura de señales', h:'practica.html?skill=vocabulary', l:'Práctica gratis de vocabulario' },
    ordenar: { t:'Frases básicas y orden', h:'academia.html?curso=to-be', l:'Curso TO BE (gratis)' },
    pedir: { t:'Pronunciación', h:'sonidos.html', l:'Practica los sonidos del inglés' }
  };
  function pintarResumen(){
    var r = document.getElementById('sim-resumen'); if(!r) return;
    var hechas = PARTES.filter(function(p){ var s = estado[p.id]; return s && s.i >= p.items.length; });
    if(hechas.length < PARTES.length){ r.hidden = true; return; }
    r.hidden = false; r.innerHTML = '';
    r.appendChild(el('h2', null, 'Tu resumen orientativo'));
    r.appendChild(el('p', 'sim-nota', 'No es una evaluación oficial ni dice si pasarías una inspección: es una guía para saber qué practicar primero.'));
    var flojas = [];
    var ul = el('ul', 'sim-res');
    PARTES.forEach(function(p){
      var s = estado[p.id], ok = 0; (s.r || []).forEach(function(x){ ok += x && x.p ? x.p : 0; });
      var pct = Math.round(100 * ok / p.items.length);
      if(pct < 75) flojas.push(p.id);
      ul.appendChild(el('li', pct >= 75 ? 'ok' : 'no', p.titulo.replace(/^Parte \d\. /, '') + ': ' + (p.tipo === 'llamada' ? 'revisada con el ejemplo' : pct + '%')));
    });
    r.appendChild(ul);
    if(flojas.length){
      r.appendChild(el('p', 'sim-q', 'Practica primero:'));
      var lis = el('ul');
      flojas.forEach(function(id){ var x = RECOM[id], li = el('li'); var a = el('a', 'inline-link', x.l); a.href = x.h; li.appendChild(document.createTextNode(x.t + ': ')); li.appendChild(a); lis.appendChild(li); });
      r.appendChild(lis);
    } else r.appendChild(el('p', null, 'Vas muy bien en todas las partes. Repite el simulacro otro día con calma y cambia tus datos en la parte 2.'));
    var cta = el('div', 'article-cta');
    cta.appendChild(el('h3', null, '¿Quieres practicar cada día con un plan a tu nivel?'));
    cta.appendChild(el('p', null, 'Con tu cuenta gratis guardas tu progreso y Riso AI, el asistente del Profe Leo, te ayuda a repasar.'));
    var a = el('a', 'btn btn-primary', 'Practicar gratis →'); a.href = 'practica.html'; a.style.width = 'fit-content';
    a.addEventListener('click', function(){ ev('simulacro_cam_cta'); });
    cta.appendChild(a); r.appendChild(cta);
  }

  // Desde el 31 dic 2026 «inicio» es el primer toque dentro del simulador, una vez por navegador. Antes se enviaba al cargar la
  // página: las cifras de antes y de después no se comparan.
  root.addEventListener('click', function(e){ if(!estado.empezo && e.target.closest('button')){ estado.empezo = 1; guardar(); ev('simulacro_cam_inicio'); } }, true);
  PARTES.forEach(function(p){
    var sec = el('section', 'sim-parte'); sec.setAttribute('data-parte', p.id); sec.id = 'parte-' + p.id;
    sec.appendChild(el('h2', null, p.titulo)); sec.appendChild(el('p', null, p.intro));
    sec.appendChild(el('div', 'sim-box')); root.appendChild(sec); pintarParte(p);
  });
  var res = el('section', 'sim-resumen'); res.id = 'sim-resumen'; res.hidden = true; root.appendChild(res); pintarResumen();
  window.__simulacroCam = { PARTES: PARTES, coincidencia: coincidencia };
})();
