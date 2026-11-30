/* =========================================================
   Inglés con Leo · Sonidos del inglés (PILOTO, Fase 8) · datos
   10 pares mínimos para hispanohablantes, transcripción de inglés estadounidense (sin marcas de duración:
   la diferencia de ship/sheep o pull/pool es de CALIDAD de la vocal, no solo de longitud).
   Audios: voces naturales del sitio (Kokoro af_heart = f, am_michael = m), generados con tools/sonidos/generar_audios_sonidos.py.
   No son la voz del Profe Leo. Las explicaciones grabadas por Leo, cuando existan, irán en «leo».
   ========================================================= */
var SONIDOS = {
  audio: 'audio/sonidos/',
  /* Frases portadoras NEUTRAS: las dos palabras del par caben igual, así el contexto no delata la respuesta. */
  carriers: ['I said {w}.', 'The next word is {w}.'],
  pairs: [
    { id: 'ship-sheep', a: { w: 'ship', ipa: '/ʃɪp/' }, b: { w: 'sheep', ipa: '/ʃip/' }, sonidos: '/ɪ/ y /i/',
      a_how: 'Una i relajada y corta. La boca casi no sonríe y el sonido queda entre la i y la e del español.',
      b_how: 'Una i tensa, como la i del español pero más larga, con los labios estirados en una sonrisa.',
      tip: 'No es solo más corta o más larga: cambia la forma de la boca. Relaja la cara para ship y sonríe para sheep.' },
    { id: 'sit-seat', a: { w: 'sit', ipa: '/sɪt/' }, b: { w: 'seat', ipa: '/sit/' }, sonidos: '/ɪ/ y /i/',
      a_how: 'La misma i relajada de ship: boca suelta, casi una e.',
      b_how: 'La i tensa de sheep: labios estirados y el sonido se mantiene.',
      tip: 'Si dices sit con la i del español, se entiende seat. Afloja la boca.' },
    { id: 'cat-cut', a: { w: 'cat', ipa: '/kæt/' }, b: { w: 'cut', ipa: '/kʌt/' }, sonidos: '/æ/ y /ʌ/',
      a_how: 'Abre mucho la boca y baja la mandíbula, con la lengua adelante, como si dijeras una a con la boca de la e.',
      b_how: 'Una a corta y relajada, con la boca a medio abrir, como un «ah» rápido.',
      tip: 'Ninguna de las dos es la a del español. Cat es más abierta y va hacia la e; cut es más cerrada y neutra.' },
    { id: 'bed-bad', a: { w: 'bed', ipa: '/bɛd/' }, b: { w: 'bad', ipa: '/bæd/' }, sonidos: '/ɛ/ y /æ/',
      a_how: 'Casi como la e del español, con la boca a media altura.',
      b_how: 'Baja la mandíbula mucho más: el sonido queda entre la e y la a.',
      tip: 'Pon un dedo bajo la barbilla: con bad debe bajar bastante más que con bed.' },
    { id: 'pull-pool', a: { w: 'pull', ipa: '/pʊl/' }, b: { w: 'pool', ipa: '/pul/' }, sonidos: '/ʊ/ y /u/',
      a_how: 'Una u relajada y corta, con los labios poco redondeados; suena cerca de una o.',
      b_how: 'Una u tensa como la del español, con los labios bien redondeados hacia adelante.',
      tip: 'Igual que ship y sheep: cambia la forma de la boca, no solo la duración.' },
    { id: 'walk-work', a: { w: 'walk', ipa: '/wɔk/' }, b: { w: 'work', ipa: '/wɝk/' }, sonidos: '/ɔ/ y /ɝ/',
      a_how: 'Una vocal abierta entre la o y la a (muchos estadounidenses dicen /wɑk/). La l no se pronuncia.',
      b_how: 'Aquí no hay o: la lengua se recoge hacia atrás por la r y la vocal suena como «er».',
      tip: 'Walk no tiene r. Work sí, y la r cambia toda la vocal.' },
    { id: 'very-berry', a: { w: 'very', ipa: '/ˈvɛri/' }, b: { w: 'berry', ipa: '/ˈbɛri/' }, sonidos: '/v/ y /b/',
      a_how: 'Los dientes de arriba tocan el labio de abajo y el aire sale con vibración.',
      b_how: 'Los dos labios se juntan y se abren de golpe.',
      tip: 'En español la v y la b suenan igual. En inglés, la v se hace con los dientes.' },
    { id: 'think-sink', a: { w: 'think', ipa: '/θɪŋk/' }, b: { w: 'sink', ipa: '/sɪŋk/' }, sonidos: '/θ/ y /s/',
      a_how: 'La punta de la lengua va entre los dientes y sale aire, sin vibración.',
      b_how: 'La lengua se queda detrás de los dientes: es una s normal.',
      tip: 'Si en tu país no usas la z de España, practica sacando un poco la lengua para think.' },
    { id: 'shoes-choose', a: { w: 'shoes', ipa: '/ʃuz/' }, b: { w: 'choose', ipa: '/tʃuz/' }, sonidos: '/ʃ/ y /tʃ/',
      a_how: 'Un sonido continuo, como cuando pides silencio: shhh.',
      b_how: 'Empieza con un pequeño golpe de la lengua, como la ch de «chocolate».',
      tip: 'Las dos terminan en una z que vibra, no en s.' },
    { id: 'yet-jet', a: { w: 'yet', ipa: '/jɛt/' }, b: { w: 'jet', ipa: '/dʒɛt/' }, sonidos: '/j/ y /dʒ/',
      a_how: 'Suave, como la i de «hielo», sin roce.',
      b_how: 'Con un pequeño golpe y vibración, como una ch que vibra.',
      tip: 'En español la y cambia según el país. En inglés, yet es suave y jet empieza con golpe.' }
  ]
};
