# Fuente del artículo publicado el 20 dic 2026. Sirve de ejemplo para escribir uno nuevo.
import os
RAIZ = os.environ.get("LEO_RAIZ", ".")
from ayudas import ex, tabla, mal_bien, g, a, resumen

ARTICULO = dict(
    publicado='2026-12-20',
    slug='articulo-falsos-amigos-ingles',
    title='Falsos amigos en inglés: 20 palabras que no significan lo que crees',
    desc='Los falsos amigos más comunes en inglés para hispanohablantes: actually, embarrassed, library, realize, carpet y más, con su traducción real, ejemplos y ejercicios.',
    h1='Falsos amigos en inglés: 20 palabras que no significan lo que crees',
    crumb='Falsos amigos en inglés',
    badge='Vocabulario', min=9,
    about=[{"@type": "Thing", "name": "Falsos amigos"}, {"@type": "Thing", "name": "Vocabulario en inglés"}],
    intro='<p>Los falsos amigos son palabras en inglés que se parecen a una palabra en español pero significan otra cosa. <em>Embarrassed</em> no es «embarazada», sino «avergonzado». <em>Actually</em> no es «actualmente», sino «en realidad». Son de los errores más frecuentes de quienes hablan español, porque el cerebro confía en el parecido. Aquí tienes los 20 que más vas a encontrar, con la traducción correcta y la palabra que sí debes usar.</p>',
    cta_t='Practica vocabulario ahora, gratis',
    cta_p='Ejercicios cortos con la explicación de cada respuesta, sin registrarte.',
    cta_href='practica.html?skill=vocabulary', cta_dest='vocabulary',
    rapida=ex('actually = en realidad (actualmente = currently)<br>embarrassed = avergonzado (embarazada = pregnant)<br>library = biblioteca (librería = bookstore)',
              'Si una palabra en inglés se parece mucho al español, confirma su significado antes de usarla.'),
    cuerpo=(
        '<h2>Los 20 falsos amigos más comunes</h2>'
        + tabla(['En inglés', 'Significa', 'No es', 'Para decir eso usa'], [
            [g('actually', 'actually'), 'en realidad', 'actualmente', 'currently, nowadays'],
            ['embarrassed', 'avergonzado', 'embarazada', 'pregnant'],
            [g('library-vs-bookstore', 'library'), 'biblioteca', 'librería', 'bookstore'],
            [g('realize', 'realize'), 'darse cuenta', 'realizar', 'carry out, do'],
            ['carpet', 'alfombra', 'carpeta', 'folder'],
            ['exit', 'salida', 'éxito', 'success'],
            [g('attend-vs-assist', 'assist'), 'ayudar', 'asistir (ir)', 'attend'],
            [g('sensible-vs-sensitive', 'sensible'), 'sensato', 'sensible', 'sensitive'],
            [g('college-vs-university', 'college'), 'universidad, instituto superior', 'colegio', 'school'],
            [g('parents-vs-relatives', 'parents'), 'padres (papá y mamá)', 'parientes', 'relatives'],
            [g('eventually', 'eventually'), 'finalmente, con el tiempo', 'eventualmente', 'possibly, occasionally'],
            ['fabric', 'tela', 'fábrica', 'factory'],
            ['lecture', 'conferencia, clase', 'lectura', 'reading'],
            [g('record', 'record'), 'grabar, registro', 'recordar', 'remember'],
            ['constipated', 'estreñido', 'constipado (resfriado)', 'have a cold'],
            [g('sympathetic-vs-friendly', 'sympathetic'), 'comprensivo', 'simpático', 'nice, friendly'],
            ['large', 'grande', 'largo', 'long'],
            ['support', 'apoyar', 'soportar (aguantar)', 'stand, put up with'],
            ['argument', 'discusión, pelea', 'argumento (de una película)', 'plot'],
            ['success', 'éxito', 'suceso', 'event'],
        ]) +
        '<p>Las palabras con enlace tienen su página en el glosario, con audio y más ejemplos. La última columna es la que te salva: es la palabra que debes usar cuando quieres decir lo que dice el español.</p>'
        + ex('I borrowed this book from the library.', 'Saqué este libro de la biblioteca.')
        + ex('I bought it at a bookstore.', 'Lo compré en una librería.')
        + '<h2>Los 5 que causan más malentendidos</h2>'
        '<p>Algunos falsos amigos solo suenan raros. Otros cambian por completo lo que la otra persona entiende. Estos cinco son los que más situaciones incómodas provocan.</p>'
        + ex("I'm so embarrassed. I forgot her name.", 'Me da mucha vergüenza. Olvidé su nombre.')
        + ex("Actually, I'm not from Mexico. I'm from Peru.", 'En realidad, no soy de México. Soy de Perú.')
        + ex("I didn't realize it was so late.", 'No me di cuenta de que era tan tarde.')
        + ex('Can you assist me with this form?', '¿Puedes ayudarme con este formulario?')
        + ex('We had an argument about money.', 'Tuvimos una discusión por dinero.')
        + '<h2>Errores típicos en frases reales</h2>'
        + mal_bien('I am embarrassed. We are going to have a baby.', "I'm pregnant. We're going to have a baby.")
        + mal_bien('Actually I work in a bank. (queriendo decir «actualmente»)', 'Currently, I work in a bank.')
        + mal_bien('I assisted the meeting yesterday.', 'I attended the meeting yesterday.')
        + mal_bien('I bought this book in a library.', 'I bought this book in a bookstore.')
        + '<p>Fíjate en que el error casi siempre es traducir palabra por palabra desde el español. Para más errores de este tipo, mira los ' + a('articulo-errores-comunes.html', 'errores comunes en inglés') + '.</p>'
        + '<h2>También hay amigos verdaderos</h2>'
        '<p>No todas las palabras parecidas engañan. Muchas significan lo mismo: <em>important</em>, <em>family</em>, <em>information</em>, <em>possible</em>, <em>hospital</em>. La regla práctica es esta: si una palabra parecida es muy frecuente y la vas a usar en algo importante, como un correo de trabajo o una entrevista, confirma su significado antes.</p>'
        + '<h2>Cómo aprenderlos sin memorizar una lista</h2>'
        '<ul><li><strong>Aprende la pareja:</strong> guarda cada falso amigo junto a la palabra correcta, por ejemplo <em>library</em> y <em>bookstore</em>.</li>'
        '<li><strong>Usa una frase tuya:</strong> escribe una oración real con cada uno, sobre tu vida o tu trabajo.</li>'
        '<li><strong>Repasa en días distintos:</strong> cinco palabras hoy, cinco mañana. Repasar en días separados ayuda a recordar mejor que repasar todo de una vez.</li></ul>'
    ),
    quiz_t='Ejercicios: falsos amigos',
    quiz=[
        ('¿Qué significa <em>embarrassed</em>?', ['embarazada', 'avergonzado', 'enojado'], 1, 'Embarrassed es avergonzado. Embarazada se dice pregnant.'),
        ('¿Cómo dices «actualmente trabajo en casa»?', ['Actually I work from home.', 'Currently I work from home.', 'Actual I work from home.'], 1, 'Actualmente se dice currently o nowadays. Actually significa en realidad.'),
        ('Compras libros en una...', ['bookstore', 'library', 'librery'], 0, 'Bookstore es librería. Library es biblioteca: ahí se prestan libros.'),
        ('Completa: <em>I ___ the conference last week.</em> (asistí)', ['assisted', 'attended', 'assisted to'], 1, 'Asistir a un evento es attend. Assist significa ayudar.'),
        ('¿Qué significa <em>carpet</em>?', ['carpeta', 'alfombra', 'cartera'], 1, 'Carpet es alfombra. Carpeta se dice folder.'),
        ('<em>My parents live in Bogotá.</em> ¿Quiénes viven en Bogotá?', ['mis padres', 'mis parientes', 'mis primos'], 0, 'Parents son papá y mamá. Parientes se dice relatives.'),
        ('¿Qué significa <em>I didn\'t realize</em>?', ['No lo realicé', 'No me di cuenta', 'No lo recordé'], 1, 'Realize significa darse cuenta.'),
        ('Tu jefe es <em>sensible</em>. ¿Qué quiere decir?', ['que es sensato', 'que se ofende fácil', 'que es simpático'], 0, 'Sensible es sensato. Sensible en español se dice sensitive.'),
        ('¿Cómo dices «tengo un resfriado»?', ["I'm constipated.", 'I have a cold.', "I'm costiped."], 1, 'Resfriado es have a cold. Constipated significa estreñido.'),
        ('<em>The exit is on the left.</em> ¿Qué está a la izquierda?', ['el éxito', 'la salida', 'el ascensor'], 1, 'Exit es salida. Éxito se dice success.'),
    ],
    resumen=resumen(['Los falsos amigos se parecen al español pero significan otra cosa.',
                     'Los más delicados: embarrassed, actually, realize, assist y argument.',
                     'Aprende cada uno junto a la palabra correcta (library y bookstore).',
                     'Muchas palabras parecidas sí son correctas; confirma solo las que te generen duda.']),
    cta2_t='¿Quieres que no se te olviden?',
    cta2_p='Practica vocabulario con ejercicios cortos y explicación en español de cada respuesta. Es gratis.',
    faq=[
        ('¿Qué son los falsos amigos en inglés?', 'Son palabras que se escriben o suenan parecido a una palabra en español pero tienen otro significado. Por ejemplo, <em>embarrassed</em> significa avergonzado, no embarazada.'),
        ('¿Cuál es el falso amigo más común?', 'Uno de los más comunes es <em>actually</em>, que significa en realidad y no actualmente. Para decir actualmente usa <em>currently</em> o <em>nowadays</em>.'),
        ('¿Cómo se dice embarazada en inglés?', 'Se dice <em>pregnant</em>: <em>She is pregnant</em>. <em>Embarrassed</em> significa avergonzado.'),
        ('¿Library significa librería?', 'No. <em>Library</em> es biblioteca. Una librería, donde compras libros, es una <em>bookstore</em>.'),
        ('¿Cómo evito usar falsos amigos?', 'Aprende cada uno junto a su traducción correcta, úsalo en frases sobre tu vida y repásalo en días distintos.'),
    ],
    rel=[('articulo-errores-comunes.html', 'Errores comunes en inglés'),
         ('articulo-vocabulario-basico.html', 'Vocabulario básico en inglés'),
         ('articulo-verbos-mas-usados-ingles.html', 'Los 30 verbos más usados en inglés'),
         ('glosario/actually/', 'Actually en el glosario')],
)
