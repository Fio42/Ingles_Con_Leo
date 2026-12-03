/* Batería 6 «a ciegas» (3 dic 2026, noche): escrita ANTES de correrla. Incluye las preguntas reales que Riso no supo
   responder (riso_sin_respuesta, sin datos personales) y formas incompletas, con errores de escritura o dichas de otra
   manera, sobre los temas que más se preguntan (explicación, traducción, pronunciación). Perfil: visitante.
   Cada línea: [pregunta, lo que debe aparecer en «destino|texto|botones»]. «^nose\|» = dijo con honestidad que no sabe. */
module.exports = [
  // Reales (riso_sin_respuesta, 2 y 3 dic 2026)
  ['Cómo dices vaso', /glass/],
  ['cmo s dice vaso', /glass/],
  ['cmo se dice 15 mil en ingles', /fifteen thousand/i],
  // Explicaciones con errores de escritura o incompletas
  ['kuando uso does', /does/i],
  ['presente perfeto', /have|has/i],
  ['pasado simpel', /pasado|-ed|did/i],
  ['verbo tobe', /\bam\b|\bis\b|\bare\b/],
  ['explicame el presente continuo porfa', /-ing|ing\b/],
  ['diferensia entre much y many', /much/i],
  ['cuando va la s en los verbos', /he|she|it/i],
  ['como niego en presente', /don't|doesn't/],
  ['am is are', /\bam\b/],
  ['cuando uso was y cuando were', /\bwas\b/i],
  ['preposiciones', /\bin\b|\bon\b|\bat\b/],
  ['como comparo cosas en ingles', /-er|more|than/i],
  ['some y any', /some/i],
  ['since o for', /since/i],
  ['will o going to cual uso', /will|going to/i],
  ['que es un phrasal', /phrasal|verbo/i],
  ['condicional 1', /if/i],
  // Traducción y significado dichas de otra manera
  ['vaso en ingles', /glass/],
  ['como le digo a mi jefe que llegare tarde', /late|^nose\|/i],
  ['que quiere decir however', /sin embargo/i],
  ['significado de awesome', /increíble|genial|impresionante/i],
  ['como se escribe 2500', /two thousand five hundred/i],
  // Verbos
  ['pasado de go', /went/],
  ['el pasado de comprar', /bought/],
  ['participio de write', /written/],
  ['conjugar to be', /\bam\b/],
  // Pronunciación
  ['como pronuncio the', /the|pronun/i],
  ['como se pronuncia world', /world|pronun|^nose\|/i],
  // Correcciones
  ['esta bien dicho she dont like coffee', /doesn't/],
  ['I have 25 years esta bien?', /I'm 25|I am 25/],
  ['se dice people is o people are', /are/],
  // Preguntas de la academia con errores
  ['kuanto vale la membrecia', /pricing|precio|\$/i],
  ['tienen apk', /app/i],
  ['no me carga el audio', /audio/i],
  // Fuera de tema y ambiguas: no inventa
  ['quien gano el mundial', /^nose\||ingl[eé]s/i],
  ['ayuda', /ayud|puedo/i],
  ['ok', /.+/]
];
