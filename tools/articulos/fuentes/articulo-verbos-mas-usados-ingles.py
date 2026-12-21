# Fuente del artículo publicado el 20 dic 2026. Sirve de ejemplo para escribir uno nuevo.
import os
RAIZ = os.environ.get("LEO_RAIZ", ".")
from ayudas import ex, tabla, mal_bien, g, a, resumen

VERBOS = [
    ('be', 'ser, estar', 'was / were', 'been', 'I was tired yesterday.', 'Ayer estaba cansado.'),
    ('have', 'tener', 'had', 'had', 'We have two kids.', 'Tenemos dos hijos.'),
    ('do', 'hacer', 'did', 'done', 'I do my homework at night.', 'Hago mi tarea en la noche.'),
    ('say', 'decir', 'said', 'said', 'She said yes.', 'Ella dijo que sí.'),
    ('go', 'ir', 'went', 'gone', 'We went to the beach.', 'Fuimos a la playa.'),
    ('get', 'conseguir, llegar, ponerse', 'got', 'got / gotten', 'I got a new job.', 'Conseguí un trabajo nuevo.'),
    ('make', 'hacer, fabricar', 'made', 'made', 'She made a cake.', 'Ella hizo un pastel.'),
    ('know', 'saber, conocer', 'knew', 'known', 'I know the answer.', 'Sé la respuesta.'),
    ('think', 'pensar, creer', 'thought', 'thought', 'I think it is a good idea.', 'Creo que es una buena idea.'),
    ('take', 'tomar, llevar', 'took', 'taken', 'Take an umbrella.', 'Lleva un paraguas.'),
    ('see', 'ver', 'saw', 'seen', 'I saw your message.', 'Vi tu mensaje.'),
    ('come', 'venir', 'came', 'come', 'Come with me.', 'Ven conmigo.'),
    ('want', 'querer', 'wanted', 'wanted', 'I want a coffee.', 'Quiero un café.'),
    ('look', 'mirar, parecer', 'looked', 'looked', 'You look happy.', 'Te ves feliz.'),
    ('use', 'usar', 'used', 'used', 'I use my phone to study.', 'Uso mi teléfono para estudiar.'),
    ('find', 'encontrar', 'found', 'found', "I can't find my keys.", 'No encuentro mis llaves.'),
    ('give', 'dar', 'gave', 'given', 'Give me a minute.', 'Dame un minuto.'),
    ('tell', 'decir, contar', 'told', 'told', 'Tell me the truth.', 'Dime la verdad.'),
    ('work', 'trabajar, funcionar', 'worked', 'worked', "The app doesn't work.", 'La aplicación no funciona.'),
    ('call', 'llamar', 'called', 'called', "I'll call you later.", 'Te llamo más tarde.'),
    ('try', 'intentar, probar', 'tried', 'tried', 'Try again.', 'Inténtalo otra vez.'),
    ('ask', 'preguntar, pedir', 'asked', 'asked', 'Can I ask a question?', '¿Puedo hacer una pregunta?'),
    ('need', 'necesitar', 'needed', 'needed', 'I need help.', 'Necesito ayuda.'),
    ('feel', 'sentir', 'felt', 'felt', 'I feel better today.', 'Hoy me siento mejor.'),
    ('become', 'convertirse, llegar a ser', 'became', 'become', 'She became a doctor.', 'Ella se convirtió en doctora.'),
    ('leave', 'irse, dejar', 'left', 'left', 'I left my bag at home.', 'Dejé mi bolso en casa.'),
    ('put', 'poner', 'put', 'put', 'Put it on the table.', 'Ponlo en la mesa.'),
    ('mean', 'significar, querer decir', 'meant', 'meant', 'What does this word mean?', '¿Qué significa esta palabra?'),
    ('keep', 'mantener, guardar, seguir', 'kept', 'kept', 'Keep going.', 'Sigue adelante.'),
    ('let', 'dejar, permitir', 'let', 'let', 'Let me help you.', 'Déjame ayudarte.'),
]
import os as _os
_li = []
for i, (v, es, p, pp, e, ee) in enumerate(VERBOS, 1):
    irr = not p.endswith('ed')
    formas = '<b>%s</b><span>→</span><b>%s</b><span>→</span><b>%s</b>' % (v, p, pp)
    audio = ''
    if irr and _os.path.exists(os.path.join(RAIZ, 'audio/articulos/verbos-irregulares/verbo-%s.mp3' % v)):
        audio = ('<button type="button" class="say-btn audio-pending" data-audio="audio/articulos/verbos-irregulares/verbo-%s.mp3" aria-label="Escuchar: %s, %s, %s">'
                 '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M3 2l9 5-9 5V2z" fill="currentColor"/></svg></button>') % (v, v, p.replace(' / ', ', '), pp.split(' / ')[0] if v == 'get' else pp.replace(' / ', ', '))
    _li.append('<li><div><div class="verb-forms"><span>%d.</span>%s%s</div><div class="verb-es">%s · <em>%s</em> (%s)</div></div>%s</li>' % (
        i, formas, ' <span>(irregular)</span>' if irr else '', es, e, ee, audio))
LISTA_VERBOS = '<p class="verb-legend">Verbo → pasado → participio. Toca el botón para escuchar los irregulares.</p><ul class="verb-list">' + ''.join(_li) + '</ul>'

ARTICULO = dict(
    publicado='2026-12-20',
    slug='articulo-verbos-mas-usados-ingles',
    title='Los 30 verbos más usados en inglés: lista con pasado y ejemplos',
    desc='Los 30 verbos más usados en inglés con significado, pasado, participio y un ejemplo de cada uno. Aprende primero los que más vas a escuchar y practica gratis.',
    h1='Los 30 verbos más usados en inglés, con pasado y ejemplos',
    crumb='Verbos más usados en inglés',
    badge='Vocabulario', min=10,
    about=[{"@type": "Thing", "name": "Verbos en inglés"}, {"@type": "Thing", "name": "Vocabulario de alta frecuencia"}],
    intro='<p>Si estás empezando, no necesitas cientos de verbos. Con los 30 de esta lista puedes armar una enorme cantidad de las frases que se dicen a diario. Las listas de frecuencia basadas en grandes colecciones de textos y conversaciones reales del inglés coinciden en que verbos como <em>be</em>, <em>have</em>, <em>do</em>, <em>say</em>, <em>go</em> y <em>get</em> aparecen muchísimo más que el resto. Aquí tienes cada uno con su significado, pasado, participio y un ejemplo.</p>',
    cta_t='Practica los verbos en pasado ahora, gratis',
    cta_p='Ejercicios cortos de verbos irregulares, con la explicación de cada respuesta.',
    cta_href='practica.html?skill=grammar&amp;tema=verbos-irregulares', cta_dest='tema',
    rapida=ex('be, have, do, say, go, get, make, know, think, take<br>see, come, want, look, use, find, give, tell, work, call',
              'Los 20 primeros de la lista. Con ellos ya puedes hablar de tu día, tu trabajo y tus planes.'),
    cuerpo=(
        '<h2>Lista de los 30 verbos más usados</h2>'
        '<p>Los verbos marcados como irregulares no forman el pasado con <em>-ed</em>. El orden es aproximado, porque cada lista de frecuencia da posiciones algo distintas, pero estos 30 aparecen siempre entre los más comunes.</p>'
        + LISTA_VERBOS
        + '<h2>Por qué casi todos son irregulares</h2>'
        '<p>De los 30 verbos de la lista, 22 son irregulares. No es casualidad: los verbos que más se usan son los que conservaron formas antiguas, porque la gente los repite tanto que no cambiaron. Eso significa que aprender bien estos 22 te resuelve la mayoría de los pasados que vas a necesitar al principio. Tienes la tabla completa en ' + a('articulo-verbos-irregulares.html', 'verbos irregulares en inglés') + '.</p>'
        + '<h2>Los 4 verbos comodín: get, make, do y take</h2>'
        '<p>Estos cuatro cambian de significado según la palabra que los acompaña. Vale la pena aprenderlos en combinaciones, no solos.</p>'
        + tabla(['Verbo', 'Combinaciones frecuentes'], [
            [g('get', 'get'), 'get up (levantarse), get home (llegar a casa), get better (mejorar), get married (casarse)'],
            ['make', 'make a mistake (equivocarse), make money (ganar dinero), make a decision (tomar una decisión)'],
            ['do', 'do homework (hacer la tarea), do the dishes (lavar los platos), do your best (hacer lo mejor posible)'],
            ['take', 'take a shower (bañarse), take a photo (tomar una foto), take time (tomar tiempo)'],
        ]) +
        '<p>La diferencia entre <em>make</em> y <em>do</em> confunde mucho porque en español los dos son «hacer». La tienes explicada en ' + g('make-vs-do', 'make vs do') + '.</p>'
        + '<h2>Errores comunes con estos verbos</h2>'
        + mal_bien('I goed to the store.', 'I went to the store.')
        + mal_bien('She say me the answer.', 'She told me the answer. (tell + persona)')
        + mal_bien('I have 25 years.', "I'm 25 years old. (la edad va con be)")
        + mal_bien('Yesterday I make a mistake.', 'Yesterday I made a mistake.')
        + '<p>Si la diferencia entre <em>say</em> y <em>tell</em> te genera dudas, mira ' + g('say-vs-tell', 'say vs tell') + '.</p>'
        + '<h2>Cómo aprenderlos en dos semanas</h2>'
        '<ul><li><strong>Días 1 a 5:</strong> los 10 primeros. Escribe tres frases sobre tu vida con cada uno.</li>'
        '<li><strong>Días 6 a 10:</strong> del 11 al 20, con su pasado. Cuenta en voz alta qué hiciste ayer.</li>'
        '<li><strong>Días 11 a 14:</strong> del 21 al 30 y repaso de los irregulares con ejercicios cortos.</li></ul>'
        '<p>Diez minutos al día rinden más que dos horas el fin de semana, porque tu memoria necesita ver los verbos varias veces en días distintos.</p>'
    ),
    quiz_t='Ejercicios: los verbos más usados',
    quiz=[
        ('¿Cuál es el pasado de <em>go</em>?', ['goed', 'gone', 'went'], 2, 'Go es irregular: go, went, gone.'),
        ('Completa: <em>Yesterday I ___ a mistake.</em>', ['made', 'did', 'maked'], 0, 'Se dice make a mistake, y el pasado de make es made.'),
        ('¿Cómo dices «tengo 30 años»?', ['I have 30 years.', "I'm 30 years old.", 'I do 30 years.'], 1, 'La edad se dice con be: I am 30 years old.'),
        ('Completa: <em>She ___ me the truth.</em>', ['said', 'told', 'say'], 1, 'Tell lleva la persona directamente: told me. Say no: said to me.'),
        ('¿Qué significa <em>get home</em>?', ['comprar una casa', 'llegar a casa', 'salir de casa'], 1, 'Get + lugar significa llegar: get home es llegar a casa.'),
        ('¿Cuál de estos verbos es regular?', ['want', 'think', 'find'], 0, 'Want hace el pasado con -ed: wanted. Think → thought y find → found son irregulares.'),
        ('¿Cuál es el pasado de <em>put</em>?', ['putted', 'put', 'pot'], 1, 'Put no cambia: put, put, put.'),
        ('Completa: <em>Can you ___ me a minute?</em> (dar)', ['give', 'take', 'make'], 0, 'Give es dar: Give me a minute.'),
        ('¿Qué frase usa bien <em>do</em>?', ['I do the dishes after dinner.', 'I do a mistake.', 'I do a cake.'], 0, 'Se dice do the dishes. Con mistake y cake se usa make.'),
        ('¿Cuál es el pasado de <em>feel</em>?', ['feeled', 'fell', 'felt'], 2, 'Feel → felt. Fell es el pasado de fall (caer).'),
    ],
    resumen=resumen(['Con 30 verbos puedes armar una gran parte de las frases del día a día.',
                     '22 de los 30 son irregulares: apréndelos con su pasado.',
                     'Get, make, do y take se aprenden en combinaciones.',
                     'Diez minutos al día, en días distintos, funcionan mejor que una sesión larga.']),
    cta2_t='¿Quieres fijar estos verbos?',
    cta2_p='Practica verbos irregulares con ejercicios cortos y la explicación de cada respuesta. Es gratis.',
    faq=[
        ('¿Cuáles son los verbos más usados en inglés?', 'Los más frecuentes son <em>be, have, do, say, go, get, make, know, think</em> y <em>take</em>. Aparecen en los primeros lugares de casi todas las listas de frecuencia.'),
        ('¿Cuántos verbos necesito para hablar inglés?', 'Para empezar a comunicarte, los 30 más usados te cubren muchas situaciones diarias. Después puedes ir sumando verbos de tu trabajo o tus intereses.'),
        ('¿Por qué los verbos más comunes son irregulares?', 'Porque se usan tanto que conservaron formas antiguas. Los verbos menos frecuentes se fueron regularizando con -ed.'),
        ('¿Cuál es la diferencia entre say y tell?', '<em>Tell</em> lleva a la persona directamente (<em>tell me</em>). <em>Say</em> no la necesita, y si la pones va con to (<em>say to me</em>).'),
        ('¿Got o gotten?', 'En inglés de Estados Unidos el participio suele ser <em>gotten</em> (<em>I have gotten better</em>). En inglés británico se usa <em>got</em>.'),
    ],
    rel=[('articulo-verbos-irregulares.html', 'Verbos irregulares en inglés'),
         ('articulo-phrasal-verbs.html', 'Phrasal verbs'),
         ('articulo-falsos-amigos-ingles.html', 'Falsos amigos en inglés'),
         ('glosario/make-vs-do/', 'Make vs do en el glosario')],
)
