#!/usr/bin/env node
/* Genera frase-dia.js: la "frase del dia" que recibe el alumno al cumplir su meta diaria.
   Sale del glosario (tools/glosario/terminos.js), solo entradas comunes con audio ya existente en audio/glosario/
   (no se genera audio nuevo). Uso: node tools/generar_frase_dia.js */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const terms = require('./glosario/terminos.js');
const strip = s => String(s || '').replace(/_/g, '').replace(/\s+/g, ' ').trim();
const out = terms
  .filter(t => ['palabra', 'expresion', 'phrasal'].includes(t.tipo) && t.resp && Array.isArray(t.ej) && t.ej[0] && t.ej[0][0] && t.ej[0][1])
  .filter(t => fs.existsSync(path.join(ROOT, 'audio', 'glosario', t.slug + '.mp3')))
  .filter(t => !/[—–]/.test(t.resp + t.ej[0].join(' ')))
  .map(t => ({ s: t.slug, t: strip(t.t), r: strip(t.resp), e: strip(t.ej[0][0]), es: strip(t.ej[0][1]) }));
const js = '/* Generado por tools/generar_frase_dia.js desde el glosario. No editar a mano. */\r\nvar FRASE_DIA = ' + JSON.stringify(out) + ';\r\n';
fs.writeFileSync(path.join(ROOT, 'frase-dia.js'), js);
console.log('frase-dia.js: ' + out.length + ' frases, ' + js.length + ' bytes');
