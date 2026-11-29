/* =========================================================
   Inglés con Leo · Fase 6 · Ilustraciones educativas (PILOTO)
   Misma gramática que las ilustraciones que ya existen en v3-art.js (umbrella, backpack, clock): contorno redondeado
   con --k-illus-outline, colores de la marca en relleno plano, un brillo blanco y una sombra de contacto.
   Sirven para APRENDER (asociar palabra e imagen, ver una posición o una emoción), no para decorar.
   Regla: nunca se ponen junto a una pregunta cuya respuesta revelen, salvo en ejercicios de asociación visual.
   ========================================================= */
(function(){
  var A = window.K_ART = window.K_ART || {};
  var O = 'var(--k-illus-outline)', S = '<ellipse cx="60" cy="110" rx="34" ry="5" fill="var(--k-surface-3)"/>';
  var hi = function(d){ return '<path d="' + d + '" stroke="#fff" stroke-opacity=".55" stroke-width="5" stroke-linecap="round" fill="none"/>'; };
  var svg = function(label, body){ return '<svg class="option__art" viewBox="0 0 120 120" role="img" aria-label="' + label + '">' + body + '</svg>'; };
  var TABLE = '<rect x="18" y="56" width="84" height="12" rx="5" fill="#C98A4B" stroke="' + O + '" stroke-width="4"/><path d="M28 68v34M92 68v34" stroke="' + O + '" stroke-width="6" stroke-linecap="round"/>';
  var BALL = function(cx, cy){ return '<circle cx="' + cx + '" cy="' + cy + '" r="15" fill="var(--k-bad)" stroke="' + O + '" stroke-width="4"/><path d="M' + (cx - 15) + ' ' + cy + 'h30M' + cx + ' ' + (cy - 15) + 'c-7 8-7 22 0 30" stroke="' + O + '" stroke-width="3" fill="none"/>' + hi('M' + (cx - 8) + ' ' + (cy - 7) + 'q3-4 7-5'); };

  var ILLUS6 = {
    /* objetos y comida */
    coffee: svg('Una taza de café', S +
      '<path d="M44 22c-4 6 4 9 0 15M58 18c-4 6 4 9 0 15M72 22c-4 6 4 9 0 15" stroke="var(--k-text-3)" stroke-width="4" stroke-linecap="round" fill="none"/>' +
      '<ellipse cx="58" cy="96" rx="40" ry="9" fill="var(--k-surface)" stroke="' + O + '" stroke-width="4"/>' +
      '<path d="M86 56h6a12 12 0 0 1 0 24h-8" stroke="' + O + '" stroke-width="5" fill="none"/>' +
      '<path d="M28 46h60v26a24 24 0 0 1-24 24h-12a24 24 0 0 1-24-24z" fill="var(--k-brand)" stroke="' + O + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<ellipse cx="58" cy="46" rx="30" ry="6" fill="#6B3E1E" stroke="' + O + '" stroke-width="4"/>' + hi('M36 60v12c0 6 3 11 8 14')),
    apple: svg('Una manzana', S +
      '<path d="M60 34c-10-9-34-6-36 20-2 24 14 48 28 48 4 0 6-2 8-2s4 2 8 2c14 0 30-24 28-48-2-26-26-29-36-20z" fill="var(--k-bad)" stroke="' + O + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M60 34c0-8 2-14 6-18" stroke="' + O + '" stroke-width="5" stroke-linecap="round" fill="none"/>' +
      '<path d="M64 24c6-10 16-12 24-10-2 8-10 14-24 10z" fill="var(--k-ok)" stroke="' + O + '" stroke-width="4" stroke-linejoin="round"/>' + hi('M36 52c1-6 4-10 9-12')),
    book: svg('Un libro', S +
      '<path d="M28 20h56a8 8 0 0 1 8 8v66a8 8 0 0 1-8 8H28z" fill="var(--k-surface)" stroke="' + O + '" stroke-width="4"/>' +
      '<path d="M24 18h56a6 6 0 0 1 6 6v68a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6V24a6 6 0 0 1 6-6z" fill="#7656F5" stroke="' + O + '" stroke-width="4"/>' +
      '<path d="M30 18v80" stroke="' + O + '" stroke-width="3.5"/><rect x="42" y="36" width="32" height="14" rx="4" fill="#fff" stroke="' + O + '" stroke-width="3"/>' +
      '<path d="M62 98v12l5-4 5 4V98" fill="var(--k-xp)" stroke="' + O + '" stroke-width="3.5" stroke-linejoin="round"/>' + hi('M38 64v20')),
    /* emociones y estados (situación comprensible, sin personajes de la marca) */
    hungry: svg('Una persona con hambre que piensa en comida', S +
      '<circle cx="46" cy="66" r="30" fill="var(--k-xp)" stroke="' + O + '" stroke-width="4"/>' +
      '<path d="M34 60q4-4 8 0M50 60q4-4 8 0" stroke="' + O + '" stroke-width="4" stroke-linecap="round" fill="none"/>' +
      '<path d="M36 76q10 8 20 0" stroke="' + O + '" stroke-width="4" stroke-linecap="round" fill="#fff"/><path d="M50 80q2 8-2 12" stroke="var(--k-info)" stroke-width="4" stroke-linecap="round" fill="none"/>' +
      '<circle cx="78" cy="38" r="4" fill="var(--k-surface)" stroke="' + O + '" stroke-width="3"/><circle cx="86" cy="28" r="6" fill="var(--k-surface)" stroke="' + O + '" stroke-width="3"/>' +
      '<rect x="72" y="4" width="42" height="26" rx="13" fill="var(--k-surface)" stroke="' + O + '" stroke-width="3.5"/>' +
      '<path d="M82 17a11 6 0 0 1 22 0z" fill="#E8A24A" stroke="' + O + '" stroke-width="2.5"/><rect x="81" y="17" width="24" height="4" rx="2" fill="#6B3E1E"/><path d="M82 22h22a3 3 0 0 1-3 4H85a3 3 0 0 1-3-4z" fill="#E8A24A" stroke="' + O + '" stroke-width="2.5"/>'),
    /* preposiciones: la MISMA mesa y la misma pelota; solo cambia la posición */
    on: svg('Una pelota sobre la mesa', S + TABLE + BALL(60, 41)),
    under: svg('Una pelota debajo de la mesa', S + TABLE + BALL(60, 92))
  };
  A.ILLUS6 = ILLUS6;
})();
