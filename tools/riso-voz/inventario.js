#!/usr/bin/env node
/* Inventario de todo el inglés que Riso puede mostrar y que se puede pregrabar con su voz (2 dic 2026).
   Fuentes: riso/tutor/diccionario.js (palabras y ejemplos), riso/tutor/errores.js (frases correctas del libro),
   riso/tutor/conocimiento.js (verbos irregulares). Sin duplicados: una entrada por texto en inglés
   (y por significado cuando la palabra cambia de pronunciación según el significado).
   Uso: node tools/riso-voz/inventario.js [--piloto]  → tools/riso-voz/inventario.json (lo corre Claude) */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
global.window = global;
require(path.join(root, 'riso/tutor/diccionario.js'));
require(path.join(root, 'riso/tutor/errores.js'));
require(path.join(root, 'riso/tutor/conocimiento.js'));
const HETERO = new Set(['close', 'live', 'use', 'tear', 'present', 'record', 'resume', 'graduate', 'increase', 'separate', 'read', 'lead', 'wind', 'bow', 'row', 'desert', 'contract', 'minute', 'wound', 'project', 'produce', 'subject', 'upset', 'address', 'perfect', 'reject', 'import', 'discount']);
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
const items = new Map();
function poner(texto, tipo, significado) {
  texto = String(texto || '').trim(); if (!texto || !/[a-z]/i.test(texto)) return;
  const t = norm(texto), sig = HETERO.has(t) ? (significado || '') : '';
  const k = t + '|' + sig;
  if (!items.has(k)) items.set(k, { texto, tipo, significado: sig || undefined });
}
for (const d of RISO_DICCIONARIO) {
  String(d[1]).split('|').forEach(w => poner(w, 'palabra', d[0]));
  (Array.isArray(d[3]) ? d[3] : []).forEach(x => x && poner(x[0], 'ejemplo'));
}
for (const e of RISO_ERRORES) poner(e[3], 'libro');
const V = RISO_CONOCIMIENTO.verbos || [];
(Array.isArray(V) ? V : Object.values(V)).forEach(v => {
  const f = Array.isArray(v) ? v.slice(0, 3) : [v.base || v.b, v.pasado || v.p, v.participio || v.pp];
  if (f.every(Boolean)) poner(f.join(', '), 'verbo');
});
let lista = [...items.values()];
const resumen = {}; lista.forEach(x => resumen[x.tipo] = (resumen[x.tipo] || 0) + 1);
if (process.argv.includes('--piloto')) {
  // Casos difíciles completos + una muestra fija del resto (siempre la misma, para poder comparar).
  const dificil = x => (x.significado) || /\b(read|close|use|live|tear)\b/i.test(x.texto) || /^[A-Z]{2,}|Wi-Fi|Mr\.|'/.test(x.texto);
  const pick = (arr, n) => arr.filter((_, i) => i % Math.max(1, Math.floor(arr.length / n)) === 0).slice(0, n);
  const pal = lista.filter(x => x.tipo === 'palabra' && !dificil(x));
  const conSignificado = lista.filter(x => x.significado), otrosDificiles = lista.filter(x => !x.significado && dificil(x));
  lista = [...conSignificado, ...pick(otrosDificiles, 30),
    ...pick(pal.filter(x => x.texto.split(' ').length === 1), 25), ...pick(pal.filter(x => x.texto.split(' ').length > 1), 15),
    ...pick(lista.filter(x => x.tipo === 'ejemplo' && !dificil(x)), 12), ...pick(lista.filter(x => x.tipo === 'libro' && !dificil(x)), 12),
    ...pick(lista.filter(x => x.tipo === 'verbo' && !dificil(x)), 10), ...lista.filter(x => x.tipo === 'verbo' && /\bread\b/.test(x.texto))];
  lista = lista.filter((x, i, a) => a.indexOf(x) === i);
}
fs.writeFileSync(path.join(__dirname, 'inventario.json'), JSON.stringify(lista, null, 1));
console.log('total sin duplicados:', items.size, JSON.stringify(resumen), process.argv.includes('--piloto') ? '| piloto: ' + lista.length : '');
