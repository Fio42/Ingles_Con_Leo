from ayudas import ex, tabla, mal_bien, g, a, resumen
ARTICULO = dict(
    slug='articulo-adjetivos-ed-ing-ingles',
    title='Adjetivos terminados en -ED y -ING: diferencia y ejercicios',
    desc='Bored o boring, tired o tiring: la terminación -ED dice cómo se siente alguien y -ING dice qué lo causa. Lista con traducción, errores y ejercicios.',
    h1='Adjetivos terminados en -ED y -ING en inglés: cuál usar',
    crumb='Adjetivos -ED y -ING', badge='Gramática', min=8,
    about=[{"@type": "Thing", "name": "Adjetivos terminados en -ed y -ing"}, {"@type": "Thing", "name": "Gramática inglesa"}],
    intro='<p>Los adjetivos en -ED dicen cómo se siente alguien: <em>I was bored at the airport</em> (me aburrí en el aeropuerto). Los adjetivos en -ING dicen qué causa ese sentimiento: <em>The wait was boring</em> (la espera fue aburrida). Confundirlos cambia el mensaje: <em>I am boring</em> no dice cómo te sientes, dice que aburres a los demás.</p>',
    cta_t='Practica gramática ahora, gratis', cta_p='Ejercicios cortos con la explicación de cada respuesta, sin registrarte.',
    cta_href='practica.html?skill=grammar', cta_dest='grammar',
    rapida=ex('-ED = lo que sientes: The hikers were <strong>tired</strong>.<br>-ING = lo que lo causa: The hike was <strong>tiring</strong>.', 'Los excursionistas estaban cansados. / La caminata fue agotadora.'),
    cuerpo=(
        '<h2>La regla en una pregunta</h2>'
        '<p>Pregúntate: ¿esta palabra describe un sentimiento o la causa? Si es el sentimiento, usa -ED. Si es la causa, usa -ING.</p>'
        + ex('I was surprised.', 'Me sorprendí. (el sentimiento)') + ex('The ending was surprising.', 'El final fue sorprendente. (la causa)')
        + '<p>Las dos formas pueden aparecer en la misma frase, porque una causa la otra:</p>'
        + ex('The class was so interesting that nobody was bored.', 'La clase fue tan interesante que nadie se aburrió.')
        + '<h2>Lista de adjetivos en -ED y -ING con traducción</h2>'
        '<p>Estas son las parejas que más vas a usar. En español muchas veces no usamos un adjetivo sino un verbo («me aburre», «me confunde»), y por eso conviene aprenderlas dentro de una frase.</p>'
        + tabla(['-ED: cómo te sientes', '-ING: qué lo causa', 'Idea'], [
            ['bored', g('bored-vs-boring', 'boring'), 'aburrimiento'], ['excited', g('excited-vs-exciting', 'exciting'), 'entusiasmo'], ['interested', g('interesting-vs-interested', 'interesting'), 'interés'],
            ['tired', 'tiring', 'cansancio'], ['confused', 'confusing', 'confusión'], ['surprised', 'surprising', 'sorpresa'], ['annoyed', 'annoying', 'molestia'], ['worried', 'worrying', 'preocupación'],
            ['relaxed', 'relaxing', 'relajación'], ['disappointed', 'disappointing', 'decepción'], ['embarrassed', 'embarrassing', 'vergüenza'], ['frightened', 'frightening', 'miedo'],
        ])
        + '<p>Ojo con dos falsos amigos: <em>excited</em> significa emocionado o con muchas ganas, no excitado, y <em>embarrassed</em> significa avergonzado, no embarazada (<em>pregnant</em>). Hay más en ' + a('articulo-falsos-amigos-ingles.html', 'falsos amigos en inglés') + '.</p>'
        '<h2>¿Una persona puede ser -ING?</h2>'
        '<p>Sí, cuando la persona es la causa. Las cosas, en cambio, casi nunca llevan -ED en estas parejas, porque no sienten.</p>'
        + ex('My boss is interesting.', 'Mi jefe es una persona interesante. (causa interés)') + ex('My boss is interested in the idea.', 'A mi jefe le interesa la idea. (siente interés)')
        + '<h2>Qué preposición va después</h2>'
        '<p>Los adjetivos en -ED suelen ir con una preposición determinada. Apréndela junto con la palabra.</p>'
        + tabla(['Con preposición', 'Ejemplo'], [
            ['interested in', "I'm interested in this job. <em>Me interesa este trabajo.</em>"], ['excited about', "She's excited about the trip. <em>Está muy emocionada con el viaje.</em>"],
            ['tired of', "We're tired of waiting. <em>Estamos cansados de esperar.</em>"], ['worried about', "He's worried about the exam. <em>Le preocupa el examen.</em>"], ['bored with', "They're bored with the game. <em>Ya se aburrieron del juego.</em>"],
        ])
        + '<p>Si después va un verbo, ese verbo termina en -ING: <em>interested in learning</em>. La regla está en ' + a('articulo-gerundio-e-infinitivo.html', 'gerundio e infinitivo') + '. Son frases muy útiles en una ' + a('articulo-entrevista-trabajo-ingles.html', 'entrevista de trabajo en inglés') + '.</p>'
        '<h2>Errores comunes de hispanohablantes</h2>'
        + mal_bien("I'm very interesting in the position.", "I'm very interested in the position. (hablas de tu interés)")
        + mal_bien('The instructions are confused.', 'The instructions are confusing. (causan confusión)')
        + mal_bien("I'm exciting for the weekend.", "I'm excited about the weekend. (es lo que sientes)")
        + mal_bien('It was a bored meeting.', 'It was a boring meeting. (la reunión es la causa)')
        + '<h2>¿Cómo suena la terminación -ED?</h2>'
        '<p>Casi nunca se lee «ed». En <em>bored</em> y <em>tired</em> suena como una D corta; en <em>relaxed</em> y <em>embarrassed</em>, como una T. Solo se dice «id» cuando el verbo termina en T o D: <em>excited, interested, disappointed</em>. Practícalo con la guía de ' + a('articulo-pronunciacion-ingles.html', 'pronunciación') + '.</p>'
    ),
    quiz_t='Ejercicios: adjetivos en -ED y -ING',
    quiz=[
        ('Completa: <em>This book is really ___.</em>', ['interesting', 'interested', 'interest'], 0, 'El libro causa interés: interesting.'),
        ('Completa: <em>I slept badly. I feel ___.</em>', ['tiring', 'tire', 'tired'], 2, 'Es lo que sientes: tired.'),
        ('¿Qué significa <em>He is boring</em>?', ['Él aburre a los demás', 'Él siente aburrimiento', 'Él está ocupado'], 0, 'Boring describe la causa. Si él se aburre, se dice he is bored.'),
        ('Completa: <em>The map was ___, so we got lost.</em>', ['confused', 'confusing', 'confuse'], 1, 'El mapa causa la confusión: confusing.'),
        ('Elige la frase correcta para una entrevista.', ["I'm interesting in this job.", "I'm interested in this job.", "I'm interest in this job."], 1, 'Hablas de tu interés: interested in.'),
        ('Completa: <em>The children are excited ___ the party.</em>', ['of', 'in', 'about'], 2, 'Se dice excited about.'),
        ('Completa: <em>The final score was ___. We expected to win.</em>', ['disappointing', 'disappointed', 'disappoint'], 0, 'El resultado causa la decepción: disappointing.'),
        ('¿En cuál se pronuncia «id» al final?', ['bored', 'relaxed', 'excited'], 2, 'Excite termina en sonido T, así que se añade una sílaba: excited.'),
    ],
    resumen=resumen(['-ED: lo que alguien siente. -ING: lo que lo causa.', 'Una persona puede llevar las dos formas, según lo que quieras decir.', 'Aprende la preposición junto con el adjetivo: interested in, excited about, tired of.', 'Para decir que algo te interesa, usa interested in, no interesting in.']),
    cta2_t='¿Quieres que te salga sin pensarlo?', cta2_p='Practica con ejercicios cortos y mira la explicación de cada respuesta. Es gratis.',
    faq=[
        ('¿Cuál es la diferencia entre los adjetivos en -ed y en -ing?', 'Los que terminan en -ed describen cómo se siente alguien (bored). Los que terminan en -ing describen lo que causa ese sentimiento (boring).'),
        ('¿Se dice I am bored o I am boring?', 'Si te sientes aburrido o aburrida, se dice I am bored. I am boring significa que tú aburres a otras personas.'),
        ('¿Cómo se dice «me interesa» en inglés?', "Se dice I'm interested in, seguido de un sustantivo o de un verbo en -ing: I'm interested in learning English."),
        ('¿Todos los adjetivos tienen las dos formas?', 'No. Las tienen los que vienen de verbos que hablan de provocar una sensación, como bore, excite o confuse. Adjetivos como happy, sad o angry tienen una sola forma.'),
        ('¿Excited significa excitado?', 'En general, no. Lo normal es que signifique emocionado o con muchas ganas de algo: I am excited about the concert quiere decir «me emociona el concierto».'),
    ],
    rel=[('articulo-gerundio-e-infinitivo.html', 'Gerundio e infinitivo en inglés'), ('articulo-falsos-amigos-ingles.html', 'Falsos amigos en inglés'),
         ('articulo-errores-gramaticales-ingles.html', 'Los errores gramaticales más comunes'), ('articulo-comparativos-y-superlativos.html', 'Comparativos y superlativos')],
    tarjeta=dict(cat='gramatica', kw='adjetivos ed ing bored boring interested interesting excited exciting tired tiring', tag='Gramática', texto='Bored o boring: aprende a decir lo que sientes y lo que lo causa, con lista y ejercicios.'),
)
