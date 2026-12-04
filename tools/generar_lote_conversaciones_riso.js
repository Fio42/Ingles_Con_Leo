#!/usr/bin/env node
/* Arma el lote de audios de las conversaciones guiadas de Riso AI para el sistema central tools/audio/audios.py.
   Sale de riso/riso-guia.js (la única fuente): cada línea de Riso con la voz «riso» (Kokoro riso-alex-liam-v1) y cada
   respuesta modelo con las voces del sitio («academia-f» = af_heart, «academia-m» = am_michael), con su ruta en audio/riso/conv/.
   Lo corre Claude cuando cambian los guiones. NO genera audio: eso lo hace Leo en su PC (ver
   private/despliegue/GENERAR_AUDIOS_CONVERSACIONES.md).
   Uso (desde la carpeta inglesconLeo): node tools/generar_lote_conversaciones_riso.js */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const G = require(path.join(root, 'riso', 'riso-guia.js'));
const L = G.loteAudios();
const salida = path.join(root, 'private', 'audio-lotes', L.lote + '.json');
fs.mkdirSync(path.dirname(salida), { recursive: true });
// Mismo formato que private/audio-lotes/prueba-sistema.json: un audio por línea.
fs.writeFileSync(salida, '{"lote":' + JSON.stringify(L.lote) + ',"items":[\n' + L.items.map(i => JSON.stringify(i)).join(',\n') + ']}\n');
const voces = {}; L.items.forEach(i => { voces[i.voz] = (voces[i.voz] || 0) + 1; });
console.log('lote ' + L.lote + ': ' + L.items.length + ' audios ' + JSON.stringify(voces) + ' -> ' + path.relative(root, salida));
