/* =========================================================
   Inglés con Leo · Fase 6 · Ilustraciones educativas · Tanda 1 (20): 12 objetos + 8 preposiciones
   Misma gramática que las ilustraciones que ya existían en v3-art.js (umbrella, backpack, clock):
   contorno redondeado con --k-illus-outline, colores de la marca en relleno plano, un brillo blanco y una sombra
   de contacto. Se adaptan solas a claro y oscuro porque usan los tokens del tema.
   Sirven para APRENDER (palabra con su imagen, o la posición de una preposición), no para decorar.
   Regla: nunca se ponen junto a una pregunta cuya respuesta revelen, salvo en ejercicios de asociación visual.
   Uso: K.ART.ILLUS6.coffee (SVG con role="img" y aria-label en español). Peso: todo el archivo pesa menos que una foto pequeña.
   ========================================================= */
(function(){
  var A = window.K_ART = window.K_ART || {};
  var O = 'var(--k-illus-outline)', S = '<ellipse cx="60" cy="110" rx="34" ry="5" fill="var(--k-surface-3)"/>';
  var st = ' stroke="' + O + '" stroke-width="4" stroke-linejoin="round"';
  var hi = function(d){ return '<path d="' + d + '" stroke="#fff" stroke-opacity=".55" stroke-width="5" stroke-linecap="round" fill="none"/>'; };
  var svg = function(label, body){ return '<svg class="option__art ill6" viewBox="0 0 120 120" role="img" aria-label="' + label + '">' + body + '</svg>'; };
  /* piezas de las preposiciones: siempre la MISMA mesa, la MISMA caja y la MISMA pelota; solo cambia la posición */
  var TABLE = '<rect x="18" y="56" width="84" height="12" rx="5" fill="#C98A4B"' + st + '/><path d="M28 68v34M92 68v34" stroke="' + O + '" stroke-width="6" stroke-linecap="round"/>';
  var BOX = function(x){ x = x || 38; return '<path d="M' + x + ' 64h44v40H' + x + 'z" fill="#E8A24A"' + st + '/><path d="M' + x + ' 64l-6-10h44l6 10" fill="#F4C77C"' + st + '/>'; };
  var BALL = function(cx, cy, r){ r = r || 13; return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="var(--k-bad)"' + st + '/><path d="M' + (cx - r) + ' ' + cy + 'h' + (2 * r) + 'M' + cx + ' ' + (cy - r) + 'c-6 7-6 ' + (2 * r - 6) + ' 0 ' + (2 * r) + '" stroke="' + O + '" stroke-width="3" fill="none"/>' + hi('M' + (cx - r * .55) + ' ' + (cy - r * .5) + 'q3-4 6-4'); };

  var ILLUS6 = {
    /* ---------- objetos (12) ---------- */
    coffee: svg('Una taza de café', S +
      '<path d="M44 22c-4 6 4 9 0 15M58 18c-4 6 4 9 0 15M72 22c-4 6 4 9 0 15" stroke="var(--k-text-3)" stroke-width="4" stroke-linecap="round" fill="none"/>' +
      '<ellipse cx="58" cy="96" rx="40" ry="9" fill="var(--k-surface)"' + st + '/><path d="M86 56h6a12 12 0 0 1 0 24h-8" stroke="' + O + '" stroke-width="5" fill="none"/>' +
      '<path d="M28 46h60v26a24 24 0 0 1-24 24h-12a24 24 0 0 1-24-24z" fill="var(--k-brand)"' + st + '/><ellipse cx="58" cy="46" rx="30" ry="6" fill="#6B3E1E"' + st + '/>' + hi('M36 60v12c0 6 3 11 8 14')),
    apple: svg('Una manzana', S +
      '<path d="M60 34c-10-9-34-6-36 20-2 24 14 48 28 48 4 0 6-2 8-2s4 2 8 2c14 0 30-24 28-48-2-26-26-29-36-20z" fill="var(--k-bad)"' + st + '/>' +
      '<path d="M60 34c0-8 2-14 6-18" stroke="' + O + '" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M64 24c6-10 16-12 24-10-2 8-10 14-24 10z" fill="var(--k-ok)"' + st + '/>' + hi('M36 52c1-6 4-10 9-12')),
    book: svg('Un libro', S +
      '<path d="M28 20h56a8 8 0 0 1 8 8v66a8 8 0 0 1-8 8H28z" fill="var(--k-surface)"' + st + '/>' +
      '<path d="M24 18h56a6 6 0 0 1 6 6v68a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6V24a6 6 0 0 1 6-6z" fill="#7656F5"' + st + '/>' +
      '<path d="M30 18v80" stroke="' + O + '" stroke-width="3.5"/><rect x="42" y="36" width="32" height="14" rx="4" fill="#fff" stroke="' + O + '" stroke-width="3"/>' + hi('M38 64v20')),
    phone: svg('Un teléfono móvil', S +
      '<rect x="36" y="10" width="48" height="94" rx="12" fill="#2A3350"' + st + '/><rect x="42" y="22" width="36" height="64" rx="5" fill="var(--k-info)"/>' +
      '<path d="M54 16h12" stroke="#8A95BF" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="95" r="4" fill="#8A95BF"/>' +
      '<path d="M48 34h24M48 44h16" stroke="#fff" stroke-opacity=".8" stroke-width="4" stroke-linecap="round"/>' + hi('M46 60v18')),
    key: svg('Una llave', S +
      '<circle cx="40" cy="58" r="20" fill="var(--k-xp)"' + st + '/><circle cx="40" cy="58" r="7" fill="var(--k-surface)"' + st + '/>' +
      '<path d="M58 54h44v10H92v10H82V64H58z" fill="var(--k-xp)"' + st + '/>' + hi('M28 50q3-6 9-7')),
    chair: svg('Una silla', S +
      '<path d="M36 18h40a6 6 0 0 1 6 6v36H30V24a6 6 0 0 1 6-6z" fill="#C98A4B"' + st + '/>' +
      '<rect x="24" y="58" width="64" height="12" rx="5" fill="#E8A24A"' + st + '/><path d="M32 70v34M80 70v34" stroke="' + O + '" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M42 32h28M42 44h28" stroke="' + O + '" stroke-width="3" stroke-linecap="round" opacity=".5"/>' + hi('M38 26v22')),
    water: svg('Un vaso de agua', S +
      '<path d="M36 22h48l-6 80a6 6 0 0 1-6 6H48a6 6 0 0 1-6-6z" fill="var(--k-surface)"' + st + '/>' +
      '<path d="M39.5 50h41l-3.8 51a3 3 0 0 1-3 3H46.3a3 3 0 0 1-3-3z" fill="var(--k-info)" opacity=".85"/><path d="M40 50q10-5 20 0t20 0" stroke="#fff" stroke-width="3" fill="none" opacity=".8"/>' + hi('M46 60l2 34')),
    bread: svg('Un pan', S +
      '<path d="M18 70c0-24 18-38 42-38s42 14 42 38c0 16-8 26-20 26H38c-12 0-20-10-20-26z" fill="#E8A24A"' + st + '/>' +
      '<path d="M42 50l-6 14M60 46v16M78 50l6 14" stroke="#B76B22" stroke-width="5" stroke-linecap="round"/>' + hi('M30 62q4-14 16-20')),
    pen: svg('Un bolígrafo', S +
      '<g transform="rotate(-38 60 60)"><rect x="52" y="10" width="16" height="74" rx="6" fill="var(--k-brand)"' + st + '/><path d="M52 84h16l-8 20z" fill="#FBE2B5"' + st + '/><path d="M57.5 96h5l-2.5 8z" fill="' + O + '"/>' +
      '<rect x="64" y="16" width="6" height="30" rx="3" fill="#8A95BF" stroke="' + O + '" stroke-width="3"/>' + hi('M56 22v40') + '</g>'),
    laptop: svg('Una computadora portátil', S +
      '<rect x="26" y="22" width="68" height="48" rx="6" fill="#2A3350"' + st + '/><rect x="32" y="28" width="56" height="36" rx="3" fill="var(--k-info)"/>' +
      '<path d="M14 76h92l-6 16a6 6 0 0 1-6 4H26a6 6 0 0 1-6-4z" fill="#AEB8E6"' + st + '/><path d="M50 84h20" stroke="' + O + '" stroke-width="3" stroke-linecap="round"/>' + hi('M38 36h18')),
    bed: svg('Una cama', S +
      '<path d="M16 34v70M104 62v42" stroke="' + O + '" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M16 66h88v22H16z" fill="var(--k-brand)"' + st + '/><rect x="22" y="50" width="28" height="16" rx="7" fill="var(--k-surface)"' + st + '/>' +
      '<path d="M50 56h50a4 4 0 0 1 4 4v6H50z" fill="#7656F5"' + st + '/>' + hi('M24 76h30')),
    door: svg('Una puerta', S +
      '<path d="M32 14h56v92H32z" fill="#C98A4B"' + st + '/><rect x="40" y="22" width="40" height="30" rx="4" fill="#E8A24A" stroke="' + O + '" stroke-width="3"/>' +
      '<rect x="40" y="60" width="40" height="38" rx="4" fill="#E8A24A" stroke="' + O + '" stroke-width="3"/><circle cx="78" cy="58" r="4.5" fill="var(--k-xp)" stroke="' + O + '" stroke-width="3"/>' + hi('M44 28v18')),

    /* ---------- preposiciones (8): mesa, caja y pelota siempre iguales ---------- */
    on: svg('Una pelota sobre la mesa', S + TABLE + BALL(60, 42)),
    under: svg('Una pelota debajo de la mesa', S + TABLE + BALL(60, 92)),
    above: svg('Una pelota encima de la mesa, sin tocarla', S + TABLE + BALL(60, 22) + '<path d="M52 44q8 4 16 0" stroke="var(--k-text-3)" stroke-width="3" stroke-dasharray="3 5" fill="none"/>'),
    in: svg('Una pelota dentro de la caja', S + '<path d="M38 64l8-12h44l-8 12z" fill="#8A5A2B"' + st + '/>' + BALL(62, 62) +
      '<path d="M38 64h44v40H38z" fill="#E8A24A"' + st + '/><path d="M82 64l8-12v40l-8 12" fill="#C98A4B"' + st + '/>'),
    'next-to': svg('Una pelota al lado de la caja', S + BOX(24) + BALL(92, 91)),
    behind: svg('Una pelota detrás de la caja', S + BALL(74, 48, 14) + BOX(38)),
    'in-front-of': svg('Una pelota delante de la caja', S + BOX(38) + BALL(60, 95, 14)),
    between: svg('Una pelota entre dos cajas', S +
      '<path d="M8 70h30v34H8z" fill="#E8A24A"' + st + '/><path d="M8 70l-4-8h30l4 8" fill="#F4C77C"' + st + '/>' +
      '<path d="M82 70h30v34H82z" fill="#E8A24A"' + st + '/><path d="M82 70l-4-8h30l4 8" fill="#F4C77C"' + st + '/>' + BALL(60, 91)),

    /* piloto de emociones (no cuenta en la tanda 1) */
    hungry: svg('Una persona con hambre que piensa en comida', S +
      '<circle cx="46" cy="66" r="30" fill="var(--k-xp)"' + st + '/><path d="M34 60q4-4 8 0M50 60q4-4 8 0" stroke="' + O + '" stroke-width="4" stroke-linecap="round" fill="none"/>' +
      '<path d="M36 76q10 8 20 0" stroke="' + O + '" stroke-width="4" stroke-linecap="round" fill="#fff"/><path d="M50 80q2 8-2 12" stroke="var(--k-info)" stroke-width="4" stroke-linecap="round" fill="none"/>' +
      '<circle cx="78" cy="38" r="4" fill="var(--k-surface)" stroke="' + O + '" stroke-width="3"/><circle cx="86" cy="28" r="6" fill="var(--k-surface)" stroke="' + O + '" stroke-width="3"/>' +
      '<rect x="72" y="4" width="42" height="26" rx="13" fill="var(--k-surface)" stroke="' + O + '" stroke-width="3.5"/>' +
      '<path d="M82 17a11 6 0 0 1 22 0z" fill="#E8A24A" stroke="' + O + '" stroke-width="2.5"/><rect x="81" y="17" width="24" height="4" rx="2" fill="#6B3E1E"/><path d="M82 22h22a3 3 0 0 1-3 4H85a3 3 0 0 1-3-4z" fill="#E8A24A" stroke="' + O + '" stroke-width="2.5"/>')
  };
  A.ILLUS6 = ILLUS6;
  /* Vocabulario de cada dibujo (para ejercicios de asociación y fichas): palabra en inglés y su traducción */
  A.ILLUS6_WORDS = {
    coffee: ['coffee', 'café'], apple: ['apple', 'manzana'], book: ['book', 'libro'], phone: ['phone', 'teléfono'], key: ['key', 'llave'], chair: ['chair', 'silla'],
    water: ['water', 'agua'], bread: ['bread', 'pan'], pen: ['pen', 'bolígrafo'], laptop: ['laptop', 'computadora portátil'], bed: ['bed', 'cama'], door: ['door', 'puerta'],
    on: ['The ball is on the table.', 'sobre'], under: ['The ball is under the table.', 'debajo de'], above: ['The ball is above the table.', 'encima de (sin tocar)'],
    in: ['The ball is in the box.', 'dentro de'], 'next-to': ['The ball is next to the box.', 'al lado de'], behind: ['The ball is behind the box.', 'detrás de'],
    'in-front-of': ['The ball is in front of the box.', 'delante de'], between: ['The ball is between the boxes.', 'entre']
  };
})();
