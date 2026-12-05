#!/usr/bin/env node
/* Recuadro de práctica al inicio de los artículos (5 dic 2026).
   Por qué: en Google Analytics (28 días) los artículos reciben ~1/3 de las sesiones de entrada pero casi ninguna pasa a la
   práctica ni al registro (verbo to be: 142 sesiones, 0 eventos clave; presente simple: 92 y 15 s de media). La llamada a
   practicar estaba solo al final. Este script pone UN recuadro corto después de la introducción en los artículos que no
   tenían ninguno arriba. Marca: <!-- practica-articulo:auto -->. Es idempotente: si ya está, lo reemplaza.
   No toca: el artículo de pronombres (experimento desde el 1 ene), los que ya tienen recuadro arriba ni las guías de exámenes
   (su práctica es de miembros).  Uso: node tools/articulos/conectar_practica.js */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const MARCA = '<!-- practica-articulo:auto -->';
const T = (tema, label) => ({ href: 'practica.html?tema=' + tema, t: 'Practica ' + label + ' ahora, gratis', p: 'Ejercicios cortos con la explicación de cada respuesta, sin registrarte.', b: 'Practicar gratis', ev: 'tema' });
const G = (href, t) => ({ href, t: t || 'Practica lo que acabas de leer', p: '6 ejercicios gratis al día, con la explicación de cada respuesta y sin registrarte.', b: 'Practicar gratis', ev: 'general' });
const TRABAJO = { href: 'examen-ingles-para-trabajo.html', t: '¿Tienes una entrevista o una prueba pronto?', p: 'Pon a prueba tu inglés para el trabajo con 20 preguntas y respuestas explicadas, gratis.', b: 'Hacer el examen gratis', ev: 'examen-trabajo' };
const CALL = { href: 'articulo-examen-ingles-call-center.html', t: '¿Vas a una prueba de call center?', p: 'Practica con el examen de inglés para call center: gramática, vocabulario y listening con respuestas explicadas.', b: 'Hacer el examen gratis', ev: 'examen-call-center' };
const PLAN = {
  'articulo-phrasal-verbs.html': T('phrasal-verbs', 'los phrasal verbs'),
  'articulo-presente-perfecto.html': T('present-perfect-vs-past', 'el presente perfecto'),
  'articulo-question-tags-ingles.html': T('question-tags', 'las question tags'),
  'articulo-this-that-these-those.html': T('this-that', 'this, that, these y those'),
  'articulo-voz-pasiva-ingles.html': T('voz-pasiva', 'la voz pasiva'),
  'articulo-will-vs-going-to.html': T('will-going-to', 'will y going to'),
  'articulo-gerundio-e-infinitivo.html': T('gerundios-infinitivos', 'el gerundio y el infinitivo'),
  'articulo-have-y-has-en-ingles.html': T('verbo-have', 'have y has'),
  'articulo-numeros-en-ingles.html': T('vocab-numeros', 'los números'),
  'articulo-condicionales-1-y-2.html': T('condicionales', 'los condicionales'),
  'articulo-conectores-ingles.html': G('practica.html?skill=grammar'),
  'articulo-pasado-continuo.html': G('practica.html?skill=grammar'),
  'articulo-sustantivos-contables-incontables.html': G('practica.html?skill=grammar'),
  'articulo-contracciones-ingles.html': G('practica.html?skill=grammar'),
  'articulo-errores-comunes.html': G('practica.html?skill=grammar'),
  'articulo-hora-en-ingles.html': G('practica.html'),
  'articulo-dias-meses-fechas-ingles.html': G('practica.html?skill=vocabulary'),
  'articulo-abecedario-ingles.html': G('practica.html?skill=listening'),
  'articulo-vocabulario-basico.html': T('vocab-vida-diaria', 'el vocabulario de todos los días'),
  'articulo-rutina-diaria-ingles.html': T('vocab-vida-diaria', 'el vocabulario de todos los días'),
  'articulo-listening-a1.html': G('practica.html?skill=listening', 'Practica listening todos los días'),
  'articulo-preguntas-respuestas-conversar-ingles.html': G('practica.html?skill=listening', 'Practica conversaciones con audio'),
  'articulo-pronunciacion-ingles.html': G('practica.html?skill=speaking', 'Practica tu pronunciación'),
  'articulo-preguntas-migracion-ingles.html': T('vocab-viajes', 'el inglés para viajar'),
  'articulo-problemas-hotel-ingles.html': T('vocab-viajes', 'el inglés para viajar'),
  'articulo-entrevista-call-center-ingles.html': CALL,
  'articulo-ingles-atencion-cliente.html': CALL,
  'articulo-entrevista-programador-ingles.html': TRABAJO,
  'articulo-entrevista-servicio-cliente-ingles.html': TRABAJO,
  'articulo-entrevista-trabajo-ingles.html': TRABAJO,
  'articulo-entrevista-ventas-ingles.html': TRABAJO,
  'articulo-ingles-cajeros-tiendas.html': TRABAJO,
  'articulo-ingles-llamadas-telefonicas-trabajo.html': TRABAJO,
  'articulo-ingles-meseros-camareros.html': TRABAJO,
  'articulo-ingles-recepcionistas-hotel.html': TRABAJO,
  'articulo-ingles-reuniones-de-trabajo.html': TRABAJO,
  'articulo-correo-formal-en-ingles.html': TRABAJO,
  'articulo-correo-seguimiento-ingles.html': TRABAJO,
  'articulo-tell-me-about-yourself-ingles.html': TRABAJO,
  'articulo-why-should-we-hire-you.html': TRABAJO,
};
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function bloque(file, c){
  const pag = file.replace(/^articulo-|\.html$/g, '');
  return '<div class="ap-callout ap-course ap-practica">' + MARCA + '\n      <p class="ap-course-t">' + esc(c.t) + '</p>\n      <p>' + esc(c.p) + '</p>\n      <a href="' + c.href.replace(/&/g, '&amp;') + '" class="btn btn-primary ap-course-btn" onclick="try{trackLeoEvent(\'articulo_practica_arriba\',{pagina:\'' + pag + '\',destino:\'' + c.ev + '\'})}catch(e){}">' + esc(c.b) + '</a>\n    </div>';
}
let n = 0;
for (const [file, c] of Object.entries(PLAN)) {
  const p = path.join(root, file);
  let s = fs.readFileSync(p, 'utf8');
  s = s.replace(/\n?\s*<div class="ap-callout ap-course ap-practica"><!-- practica-articulo:auto -->[\s\S]*?\n    <\/div>/, '');
  const h1 = s.indexOf('<h1'); if (h1 < 0) throw new Error('sin h1: ' + file);
  // después del primer párrafo de introducción (o del resumen) que sigue al h1
  let i = s.indexOf('</p>', s.indexOf('<p', s.indexOf('article-meta', h1)));
  const sum = s.indexOf('</div>', s.indexOf('pp-summary', h1));
  if (s.indexOf('pp-summary', h1) > 0 && s.indexOf('pp-summary', h1) < i) i = s.indexOf('</p>', s.indexOf('<p', sum));
  if (i < 0) throw new Error('sin párrafo: ' + file);
  i += 4;
  s = s.slice(0, i) + '\n    ' + bloque(file, c) + s.slice(i);
  fs.writeFileSync(p, s); n++;
}
console.log('recuadro de práctica en ' + n + ' artículos');
