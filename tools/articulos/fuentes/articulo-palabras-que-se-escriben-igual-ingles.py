# Fuente del artículo publicado el 20 dic 2026. Sirve de ejemplo para escribir uno nuevo.
import os
RAIZ = os.environ.get("LEO_RAIZ", ".")
from ayudas import ex, tabla, mal_bien, g, a, resumen

ARTICULO = dict(
    publicado='2026-12-20',
    slug='articulo-palabras-que-se-escriben-igual-ingles',
    title='Palabras que se escriben igual en inglés pero se pronuncian diferente',
    desc='Read, live, lead, tear, record, present: palabras en inglés que se escriben igual pero cambian de sonido y significado. Tabla, regla del acento y ejercicios.',
    h1='Palabras que se escriben igual en inglés pero se pronuncian diferente',
    crumb='Palabras que se escriben igual',
    badge='Pronunciación', min=8,
    about=[{"@type": "Thing", "name": "Heterónimos en inglés"}, {"@type": "Thing", "name": "Pronunciación del inglés"}],
    intro='<p>En inglés hay palabras que se escriben exactamente igual pero se pronuncian distinto según lo que significan. Se llaman heterónimos. <em>Read</em> suena <em>riid</em> en presente y <em>red</em> en pasado. <em>Live</em> suena <em>liv</em> cuando es «vivir» y <em>laiv</em> cuando es «en vivo». Para saber cuál es, el truco es mirar la frase completa: el contexto siempre te dice qué palabra es.</p>',
    cta_t='Entrena tu oído ahora, gratis',
    cta_p='Ejercicios de listening cortos con la explicación de cada respuesta, sin registrarte.',
    cta_href='practica.html?skill=listening', cta_dest='listening',
    rapida=ex('read: <em>riid</em> (leer) / <em>red</em> (leí)<br>live: <em>liv</em> (vivir) / <em>laiv</em> (en vivo)<br>record: <em>RÉcord</em> (un récord) / <em>reCÓRD</em> (grabar)',
              'Misma escritura, distinto sonido y significado.'),
    cuerpo=(
        '<h2>Las palabras más comunes que cambian de sonido</h2>'
        + tabla(['Palabra', 'Sonido 1', 'Sonido 2'], [
            [g('read', 'read'), '<em>riid</em>: leer (presente)', '<em>red</em>: leí, leído (pasado)'],
            [g('live', 'live'), '<em>liv</em>: vivir', '<em>laiv</em>: en vivo, vivo'],
            ['lead', '<em>liid</em>: guiar, dirigir', '<em>led</em>: plomo'],
            ['tear', '<em>tir</em>: lágrima', '<em>ter</em>: rasgar, romper'],
            ['wind', '<em>wind</em>: viento', '<em>waind</em>: dar cuerda, serpentear'],
            ['close', '<em>clous</em> (con s): cerca', '<em>clouz</em> (con z): cerrar'],
            ['use', '<em>ius</em> (con s): uso', '<em>iuz</em> (con z): usar'],
            ['bow', '<em>bau</em>: inclinarse, reverencia', '<em>bou</em>: moño, arco'],
            ['wound', '<em>wund</em>: herida', '<em>waund</em>: pasado de wind'],
            ['minute', '<em>mínit</em>: minuto', '<em>mainiút</em>: diminuto'],
        ])
        + ex('I read a book every month. I read this one last week.', 'Leo un libro cada mes. Este lo leí la semana pasada.')
        + ex('They live near a live music bar.', 'Viven cerca de un bar de música en vivo.')
        + ex('Please close the door. The station is close.', 'Por favor cierra la puerta. La estación está cerca.')
        + '<h2>La regla del acento: sustantivo o verbo</h2>'
        '<p>Hay un grupo grande de palabras de dos sílabas que cambian solo el acento. Cuando son sustantivo, el acento va en la primera sílaba. Cuando son verbo, va en la segunda. Esta regla te sirve para decenas de palabras.</p>'
        + tabla(['Palabra', 'Sustantivo (acento al inicio)', 'Verbo (acento al final)'], [
            [g('record', 'record'), '<em>RÉcord</em>: un récord, un registro', '<em>reCÓRD</em>: grabar, registrar'],
            ['present', '<em>PRÉsent</em>: un regalo, el presente', '<em>preSÉNT</em>: presentar'],
            ['object', '<em>ÓBject</em>: un objeto', '<em>obJÉCT</em>: objetar'],
            ['permit', '<em>PÉRmit</em>: un permiso', '<em>perMÍT</em>: permitir'],
            ['produce', '<em>PRÓduce</em>: productos del campo', '<em>proDÚCE</em>: producir'],
            ['increase', '<em>ÍNcrease</em>: un aumento', '<em>inCRÉASE</em>: aumentar'],
            ['desert', '<em>DÉsert</em>: desierto', '<em>deSÉRT</em>: abandonar'],
        ])
        + ex("Let's record a video. It's a new world record.", 'Grabemos un video. Es un nuevo récord mundial.')
        + ex('I want to present you with a present.', 'Quiero darte un regalo.')
        + '<p>Ojo con <em>desert</em> (desierto) y <em>dessert</em> (postre): se escriben distinto, pero el postre suena igual que el verbo «abandonar». Tienes la comparación en ' + g('desert-vs-dessert', 'desert vs dessert') + '.</p>'
        + '<h2>Cómo saber cuál es en una frase</h2>'
        '<ul><li><strong>Mira la palabra anterior:</strong> si va después de <em>a</em>, <em>the</em> o <em>my</em>, casi siempre es sustantivo (<em>a record</em>). Si va después de <em>to</em>, <em>I</em> o <em>you</em>, suele ser verbo (<em>to record</em>).</li>'
        '<li><strong>Busca el tiempo verbal:</strong> con <em>read</em>, palabras como <em>yesterday</em> o <em>last week</em> te dicen que es pasado y suena <em>red</em>.</li>'
        '<li><strong>Escucha el acento:</strong> en las palabras de la segunda tabla, la sílaba fuerte te dice si es cosa o acción.</li></ul>'
        + '<h2>Errores comunes</h2>'
        + mal_bien('Decir <em>I riid it yesterday</em>.', 'I read (<em>red</em>) it yesterday.')
        + mal_bien('Decir <em>a laiv in Lima</em> para «vivo en Lima».', 'I live (<em>liv</em>) in Lima.')
        + mal_bien('Decir <em>reCÓRD</em> cuando hablas de un récord.', 'A world record se dice <em>RÉcord</em>, con acento al inicio.')
        + '<p>Si te interesan las palabras que se escriben parecido y suenan muy distinto, mira también ' + a('articulo-palabras-con-ough-ingles.html', 'las palabras con OUGH') + '.</p>'
    ),
    quiz_t='Ejercicios: palabras que se escriben igual',
    quiz=[
        ('<em>I read the news yesterday.</em> ¿Cómo suena read aquí?', ['<em>riid</em>', '<em>red</em>', '<em>raid</em>'], 1, 'Yesterday indica pasado, así que read suena red.'),
        ('<em>We watched a live concert.</em> ¿Cómo suena live?', ['<em>liv</em>', '<em>laiv</em>', '<em>lif</em>'], 1, 'Live como adjetivo (en vivo) suena laiv.'),
        ('<em>She has a tear in her eye.</em> ¿Qué significa tear?', ['lágrima', 'rasgadura', 'té'], 0, 'En el ojo es una lágrima, y suena tir.'),
        ('En <em>a world record</em>, ¿dónde va el acento?', ['RÉcord', 'reCÓRD', 'en las dos sílabas igual'], 0, 'Record como sustantivo lleva el acento al inicio: RÉcord.'),
        ('<em>Can you close the window?</em> ¿Cómo termina close aquí?', ['con sonido s', 'con sonido z', 'con sonido d'], 1, 'Close como verbo (cerrar) termina con sonido z: clouz.'),
        ('<em>I want to record a video.</em> ¿Dónde va el acento?', ['RÉcord', 'reCÓRD', 'no tiene acento'], 1, 'Record como verbo (grabar) lleva el acento al final: reCÓRD.'),
        ('¿Qué significa <em>lead</em> cuando suena <em>led</em>?', ['guiar', 'plomo', 'leer'], 1, 'Lead suena led cuando es el metal: plomo. Liid es guiar.'),
        ('¿Cómo dices «vivo en Bogotá»?', ['I live (<em>liv</em>) in Bogotá.', 'I live (<em>laiv</em>) in Bogotá.', 'I am live in Bogotá.'], 0, 'Live como verbo vivir suena liv, y no lleva am.'),
    ],
    resumen=resumen(['Los heterónimos se escriben igual pero cambian de sonido y significado.',
                     'Read suena riid en presente y red en pasado.',
                     'Muchas palabras de dos sílabas llevan el acento al inicio si son sustantivo y al final si son verbo.',
                     'El contexto (a, the, to, yesterday) te dice cuál es.']),
    cta2_t='¿Quieres reconocerlas cuando te hablan?',
    cta2_p='Practica listening con frases cortas y la explicación de cada respuesta. Es gratis.',
    faq=[
        ('¿Cómo se llaman las palabras que se escriben igual pero se pronuncian diferente?', 'Se llaman heterónimos (en inglés, <em>heteronyms</em>). Por ejemplo, <em>read</em> en presente y en pasado, o <em>live</em> como verbo y como adjetivo.'),
        ('¿Cómo se pronuncia read en pasado?', 'En pasado y participio, <em>read</em> suena <em>red</em>, igual que el color rojo. En presente suena <em>riid</em>.'),
        ('¿Cuál es la diferencia entre live (liv) y live (laiv)?', 'Con <em>liv</em> es el verbo vivir: <em>I live here</em>. Con <em>laiv</em> es adjetivo: en vivo o vivo, como en <em>live music</em>.'),
        ('¿Por qué record se pronuncia de dos formas?', 'Porque en muchas palabras de dos sílabas el sustantivo lleva el acento al inicio (<em>RÉcord</em>) y el verbo al final (<em>reCÓRD</em>).'),
        ('¿Cómo sé cuál pronunciación usar?', 'Fíjate en el contexto: artículos como <em>a</em> o <em>the</em> anuncian un sustantivo, <em>to</em> o un pronombre anuncian un verbo, y palabras como <em>yesterday</em> indican pasado.'),
    ],
    rel=[('articulo-palabras-con-ough-ingles.html', 'Palabras con OUGH: cómo se pronuncian'),
         ('articulo-pronunciacion-ingles.html', 'Pronunciación en inglés: los sonidos difíciles'),
         ('articulo-verbos-irregulares.html', 'Verbos irregulares en inglés'),
         ('glosario/read/', 'Read en el glosario, con audio')],
)
