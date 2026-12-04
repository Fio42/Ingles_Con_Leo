/* Mini práctica de cada ficha del glosario (2 o 3 preguntas, 30 segundos).
   Se arma SOLO con el contenido de la propia ficha, sin inventar frases:
     - "elige": en un ejemplo se tapan las palabras del par (since vs for, borrow vs lend...).
       Solo si cada hueco es exactamente una de las palabras del par; si no, no hay pregunta.
     - "bien": la frase incorrecta y la correcta del "Error común" de la ficha.
     - "ordena": las palabras de un ejemplo corto, desordenadas, para armarlo.
   Si salen menos de 2 preguntas la ficha no muestra mini práctica (queda la invitación normal).
   El orden de opciones y fichas se mezcla en el navegador (glosario.js), nunca queda fijo. */
'use strict';

const limpiar = s => String(s).replace(/_([^_]+)_/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').trim();
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function miembrosDelPar(t) {
  const txt = String(t.t).toLowerCase();
  let partes = null;
  if (/ vs /.test(txt)) partes = txt.split(/ vs /);
  else if (t.tipo === 'diferencia' && /[\/,]/.test(txt)) partes = txt.split(/\s*[\/,]\s*/);
  if (!partes) return null;
  partes = partes.map(p => p.replace(/\(.*?\)/g, '').trim()).filter(Boolean);
  // Solo palabras o frases cortas reales (letras, apóstrofo, espacio, guion).
  if (partes.length < 2 || partes.length > 3 || partes.some(p => !/^[a-z' -]+$/.test(p) || p.split(' ').length > 3)) return null;
  return partes;
}

/* Hueco(s) en un ejemplo. Devuelve { s, o, a } o null. */
function preguntaElige(t, ej) {
  const par = miembrosDelPar(t);
  if (!par) return null;
  const frase = limpiar(ej[0]);
  // Se buscan los miembros más largos primero para que "some time" no lo capture "sometime".
  const orden = par.slice().sort((a, b) => b.length - a.length);
  const re = new RegExp('\\b(' + orden.map(escRe).join('|') + ')\\b', 'gi');
  const hallados = [];
  const s = frase.replace(re, (m) => { hallados.push(m.toLowerCase()); return '___'; });
  if (!hallados.length || hallados.length > 2) return null;
  // Con mayúscula inicial la respuesta se delataría: solo frases donde el hueco no empieza la oración.
  if (/^___/.test(s)) return null;
  // Un solo hueco. Dos huecos en la misma frase se descartan: casi siempre ambas versiones suenan posibles.
  if (hallados.length !== 1) return null;
  const o = par.slice();
  const a = o.indexOf(hallados[0]);
  if (a < 0) return null;
  return { k: 'elige', s, es: limpiar(ej[1]), o, a };
}

function preguntaBien(t) {
  if (!t.err || !t.err[0] || !t.err[1]) return null;
  const mal = limpiar(t.err[0]), bien = limpiar(t.err[1]);
  if (mal === bien) return null;
  return { k: 'bien', o: [bien, mal], a: 0, x: t.err[2] ? limpiar(t.err[2]) : '' };
}

function preguntaOrdena(ej) {
  const frase = limpiar(ej[0]);
  const fin = (frase.match(/[.?!]$/) || [''])[0];
  const palabras = frase.replace(/[.?!]$/, '').split(/\s+/);
  if (palabras.length < 4 || palabras.length > 8) return null;
  if (/[;:,"“”()]/.test(frase)) return null;                     // frases simples: una sola respuesta clara
  const bajas = palabras.map(w => w.toLowerCase());
  if (new Set(bajas).size !== bajas.length) return null;          // sin fichas repetidas
  return { k: 'ordena', w: palabras, fin, es: limpiar(ej[1]) };
}

const MANUAL = require('./mini-manual.js');
function desdeManual(lista) {
  return lista.map(m => {
    if (m[0] === 'e') return { k: 'elige', s: m[1], es: m[2], o: m[3].slice(), a: m[4] };
    if (m[0] === 'o') return preguntaOrdena([m[1], m[2]]);
    return null;
  });
}

function construir(t) {
  if (MANUAL[t.slug]) {
    const qs = desdeManual(MANUAL[t.slug]);
    if (qs.some(q => !q)) throw new Error('mini-manual.js: pregunta inválida en ' + t.slug);
    return { r: limpiar(t.resp), q: qs };
  }
  const ejemplos = (t.ej || []).filter(e => Array.isArray(e) && e[0] && e[1]);
  const qs = [];
  // 1) Elegir la palabra: solo en fichas con varios ejemplos (cada uno ilustra una palabra del par).
  if (ejemplos.length >= 2) for (const e of ejemplos) { const q = preguntaElige(t, e); if (q) { qs.push(q); break; } }
  // 2) Error común.
  const b = preguntaBien(t); if (b) qs.push(b);
  // 3) Ordenar: un ejemplo distinto del usado en "elige" cuando se pueda.
  const usado = qs.length && qs[0].k === 'elige' ? qs[0].es : null;
  const candidatos = ejemplos.filter(e => limpiar(e[1]) !== usado).concat(ejemplos);
  for (const e of candidatos) { const q = preguntaOrdena(e); if (q) { qs.push(q); break; } }
  if (qs.length < 2) return null;
  return { r: limpiar(t.resp), q: qs.slice(0, 3) };
}

module.exports = { construir, miembrosDelPar, preguntaElige, preguntaBien, preguntaOrdena };
