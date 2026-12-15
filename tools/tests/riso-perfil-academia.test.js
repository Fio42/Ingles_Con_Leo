#!/usr/bin/env node
/* Riso usa los errores sin corregir de las lecciones de la Academia (learning_profile.academia_dificultades, 15 dic 2026)
   cuando la práctica no muestra un tema claro. Sin evidencia suficiente no dice nada. Uso: node tools/tests/riso-perfil-academia.test.js */
const path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
global.window = global; require(path.join(root, 'riso', 'tutor', 'conocimiento.js'));
const S = require(path.join(root, 'riso', 'riso-saber.js'));
const K = global.RISO_CONOCIMIENTO; let ok = 0;
const t = (n, c) => { assert.ok(c, n); ok++; console.log('  ok   ' + n); };
const base = { difficulties: [], strengths: [], recent: [], courses: [], mastered_7d: [] };
let r = S.respuestaDificultades(Object.assign({}, base, { academia_dificultades: [{ tema: 'pasado-regulares', label: 'Pasado simple', course: 'pasado-simple', errores: 22 }] }), 'gratis', K);
t('con errores de la Academia nombra el tema y la cantidad', /Academia/.test(r.texto) && /22/.test(r.texto) && r.personal === true && r.temaObj && r.temaObj.id === 'pasado-regulares');
r = S.respuestaDificultades(Object.assign({}, base, { academia_dificultades: [{ tema: 'pasado-regulares', errores: 1 }] }), 'gratis', K);
t('con 1 solo error no dice nada', /no veo un tema/.test(r.texto));
r = S.respuestaDificultades(Object.assign({}, base, { academia_dificultades: [{ tema: 'tema-inexistente', errores: 9 }] }), 'miembro', K);
t('tema desconocido: no inventa', /no veo un tema/.test(r.texto));
r = S.respuestaDificultades(Object.assign({}, base, { difficulties: [{ tema: 'presente-simple', label: 'Presente simple', fails: 5, answers: 8 }], academia_dificultades: [{ tema: 'pasado-regulares', errores: 22 }] }), 'miembro', K);
t('la práctica sigue mandando cuando tiene evidencia', /presente simple/i.test(r.texto) && !/Academia/.test(r.texto));
r = S.respuestaDificultades(null, 'visitante', K);
t('visitante: invita a crear cuenta, sin datos', /cuenta gratis/.test(r.texto));
console.log('\n' + ok + ' ok, 0 fallos');
