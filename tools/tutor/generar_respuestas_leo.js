#!/usr/bin/env node
/* Genera riso/riso-leo.js desde tools/tutor/respuestas-leo.txt (las respuestas que el Profe Leo le enseña a Riso).
   Comprueba que cada botón apunte a una página que existe o a una respuesta de la ayuda (NODES de chatbot.js),
   que no haya rayas largas en el texto y que dos respuestas no compartan la misma pregunta.
   Uso (desde la carpeta inglesconLeo): node tools/tutor/generar_respuestas_leo.js   (lo hace Claude) */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const src = fs.readFileSync(path.join(__dirname, 'respuestas-leo.txt'), 'utf8');
const chatbot = fs.readFileSync(path.join(root, 'chatbot.js'), 'utf8');
const nodos = new Set([...chatbot.matchAll(/\n {4}([A-Za-z_]+): \{/g)].map(m => m[1]));
const PLANES = ['visitante', 'gratis', 'miembro'];
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const errores = [], lista = [], vistas = new Map();
src.split(/\r?\n\s*\r?\n/).forEach((bloque, i) => {
  const lineas = bloque.split(/\r?\n/).map(l => l.trim()).filter(l => l && l[0] !== '#');
  if (!lineas.length) return;
  const P = [], R = [], L = []; let para = [];
  for (const l of lineas) {
    const m = /^(P|R|L|PARA)\s*:\s*(.*)$/i.exec(l);
    if (!m) { errores.push('Línea sin P:, R:, L: o PARA: → «' + l + '»'); continue; }
    const k = m[1].toUpperCase(), v = m[2].trim();
    if (k === 'P') P.push(v); else if (k === 'R') R.push(v);
    else if (k === 'PARA') para = v.split(',').map(x => norm(x)).filter(Boolean);
    else {
      const [label, destino] = v.split('|').map(x => (x || '').trim());
      if (!label || !destino) { errores.push('Botón incompleto (usa «texto | página»): ' + v); continue; }
      if (/^nodo:/.test(destino)) { if (!nodos.has(destino.slice(5))) errores.push('No existe la respuesta de ayuda ' + destino); L.push({ label, to: destino.slice(5) }); }
      else { if (!fs.existsSync(path.join(root, destino.split(/[?#]/)[0]))) errores.push('No existe la página ' + destino); L.push({ label, href: destino }); }
    }
  }
  if (!P.length && !R.length) return;
  if (!P.length || !R.length) { errores.push('Bloque ' + (i + 1) + ' sin P: o sin R: («' + (P[0] || R[0]) + '»)'); return; }
  const texto = R.join(' ');
  if (/—/.test(texto)) errores.push('Raya larga (—) en: ' + texto.slice(0, 60));
  para.forEach(p => { if (!PLANES.includes(p)) errores.push('PARA desconocido: ' + p + ' (usa visitante, gratis o miembro)'); });
  if (L.length > 3) errores.push('Más de 3 botones en: ' + P[0]);
  P.forEach(p => { const k = norm(p); if (vistas.has(k)) errores.push('Pregunta repetida en dos respuestas: «' + p + '»'); vistas.set(k, 1); });
  lista.push([P.map(norm), texto, L.slice(0, 3), para]);
});
if (errores.length) { console.error('respuestas-leo.txt tiene problemas:\n- ' + errores.join('\n- ')); process.exit(1); }
const out = '/* Generado por tools/tutor/generar_respuestas_leo.js desde tools/tutor/respuestas-leo.txt. No editar a mano.\n' +
  '   [preguntas normalizadas, respuesta, botones, cuentas (vacío = todas)] */\n' +
  '(function(r){ r.RISO_LEO = ' + JSON.stringify(lista) + '; })(typeof window !== \'undefined\' ? window : globalThis);\n';
fs.writeFileSync(path.join(root, 'riso', 'riso-leo.js'), out);
console.log('riso-leo.js: ' + lista.length + ' respuestas, ' + lista.reduce((a, x) => a + x[0].length, 0) + ' formas de preguntar, ' + Math.round(out.length / 1024) + ' KB');
