from ayudas import ex, tabla, mal_bien, g, a, resumen
ARTICULO = dict(
    slug='articulo-phrasal-verbs-separables-ingles',
    title='Phrasal verbs separables e inseparables: lista y ejercicios',
    desc='¿Pick it up o pick up it? Aprende qué phrasal verbs se separan y cuáles no, dónde va el pronombre, con listas traducidas, ejemplos y ejercicios.',
    h1='Phrasal verbs separables e inseparables: dónde va el objeto',
    crumb='Phrasal verbs separables', badge='Gramática', min=8,
    about=[{"@type": "Thing", "name": "Phrasal verbs separables e inseparables"}, {"@type": "Thing", "name": "Gramática inglesa"}],
    intro='<p>Un phrasal verb es separable cuando el objeto puede ir en medio: <em>turn down the volume</em> o <em>turn the volume down</em> (bajar el volumen). Es inseparable cuando las dos palabras van siempre juntas: <em>look for a hotel</em>, nunca <em>look a hotel for</em>. La regla más importante es esta: si el verbo es separable y usas un pronombre (<em>it, them, me</em>), el pronombre va siempre en medio.</p>',
    cta_t='Practica phrasal verbs ahora, gratis', cta_p='Ejercicios cortos con la explicación de cada respuesta, sin registrarte.',
    cta_href='practica.html?skill=grammar&amp;tema=phrasal-verbs', cta_dest='phrasal-verbs',
    rapida=ex('Separable: throw <strong>it</strong> away (nunca throw away it)<br>Inseparable: look for <strong>it</strong> (nunca look it for)', 'tíralo a la basura · búscalo'),
    cuerpo=(
        '<h2>La regla del pronombre</h2>'
        '<p>Con los verbos separables tienes dos opciones si el objeto es un sustantivo, y una sola si es un pronombre.</p>'
        + tabla(['Objeto', 'Junto', 'Separado'], [
            ['Sustantivo', '✅ Pick up your shoes.', '✅ Pick your shoes up.'], ['Pronombre', '❌ Pick up them.', '✅ Pick them up.']])
        + ex('Your jacket is on the floor. Pick it up, please.', 'Tu chaqueta está en el suelo. Recógela, por favor.')
        + '<p>Si el objeto es largo, suena mejor dejarlo al final: <em>Turn off the light in the small bedroom</em> (apaga la luz del cuarto pequeño). Los pronombres están en la guía de ' + a('articulo-pronombres-personales-ingles.html', 'pronombres personales') + '.</p>'
        '<h2>Phrasal verbs separables más usados</h2>'
        + tabla(['Verbo', 'Significa', 'Con pronombre'], [
            [g('turn-on', 'turn on'), 'encender, prender', 'I turned it on this morning.'], [g('turn-off', 'turn off'), 'apagar', 'Who turned it off?'], [g('pick-up', 'pick up'), 'recoger, contestar', 'My sister will pick us up.'],
            [g('put-on', 'put on'), 'ponerse (ropa)', 'Your gloves are here. Put them on.'], [g('take-off', 'take off'), 'quitarse (ropa)', 'My ring is tight. I can\'t take it off.'], ['figure out', 'entender, resolver', "I can't figure it out."],
            [g('give-up', 'give up'), 'dejar (un hábito)', 'Smoking? I gave it up.'], [g('wake-up', 'wake up'), 'despertar', 'The noise woke him up.'], ['fill out', 'llenar (un formulario)', 'Fill it out and sign here.'], ['call back', 'devolver la llamada', "I'll call you back tonight."],
        ])
        + '<h2>Phrasal verbs inseparables más usados</h2>'
        '<p>Aquí el objeto va siempre al final, aunque sea un pronombre.</p>'
        + tabla(['Verbo', 'Significa', 'Con pronombre'], [
            [g('look-for', 'look for'), 'buscar', "I'm looking for it."], [g('look-after', 'look after'), 'cuidar', 'She looks after them.'], ['get over', 'superar, recuperarse de', 'It took her months to get over it.'],
            ['run into', 'encontrarse por casualidad con', 'I ran into him yesterday.'], ['go over', 'revisar', "Let's go over it again."], ['look into', 'investigar, revisar', "We'll look into it."],
        ])
        + '<h2>Los de tres palabras no se separan</h2>'
        '<p>Cuando el verbo lleva dos partículas, casi siempre va todo junto y el objeto queda al final.</p>'
        + ex('I look forward to it.', 'Lo espero con ganas.') + ex('We ran out of milk, so we need to buy some.', 'Se nos acabó la leche, así que hay que comprar.')
        + '<p>Mira ' + g('look-forward-to', 'look forward to') + ' y ' + g('run-out-of', 'run out of') + ' en el glosario, con audio.</p>'
        '<h2>Algunos no llevan objeto</h2>'
        '<p>Verbos como ' + g('get-up', 'get up') + ' (levantarse), <em>grow up</em> (crecer) o <em>show up</em> (aparecer) no necesitan objeto, así que no hay nada que separar: <em>She gets up before six</em>.</p>'
        '<h2>¿Cómo saber si un phrasal verb es separable?</h2>'
        '<ul><li>No hay una regla que sirva para todos. Lo seguro es aprender cada verbo con <em>it</em> en su lugar: <em>throw it away</em>, <em>look for it</em>.</li>'
        '<li>Si la partícula es <em>for, after</em> o <em>into</em>, casi siempre es inseparable.</li>'
        '<li>Si la partícula es <em>up, off, on</em> u <em>out</em> y hay un objeto, muchas veces es separable, con excepciones como <em>get on the bus</em>.</li></ul>'
        '<h2>Errores comunes de hispanohablantes</h2>'
        + mal_bien('This milk is bad. Throw away it.', 'This milk is bad. Throw it away. (el pronombre va en medio)')
        + mal_bien("I'm looking my phone for.", "I'm looking for my phone. (look for no se separa)")
        + mal_bien('I look forward it.', 'I look forward to it. (falta la segunda partícula)')
        + mal_bien('Fill out it, please.', 'Fill it out, please.')
        + '<p>Si buscas una lista por situaciones, con los verbos del trabajo y del día a día, está en ' + a('articulo-phrasal-verbs.html', 'phrasal verbs más usados') + '.</p>'
    ),
    quiz_t='Ejercicios: phrasal verbs separables e inseparables',
    quiz=[
        ('Nadie está viendo la televisión. ¿Cómo pides que la apaguen?', ['Turn off it, please.', 'Turn it off, please.', 'Turn it, please, off it.'], 1, 'Turn off es separable y el pronombre va en medio.'),
        ('Completa: <em>I can\'t find my glasses. Can you help me ___?</em>', ['look for them', 'look them for', 'look them'], 0, 'Look for es inseparable: el pronombre va al final.'),
        ('¿Qué opción es correcta?', ['Las dos: put on your coat y put your coat on', 'Solo put on your coat', 'Solo put your coat on'], 0, 'Con un sustantivo, un verbo separable acepta las dos posiciones.'),
        ('Completa: <em>Here is the form. Please ___.</em>', ['fill out it', 'it fill out', 'fill it out'], 2, 'Fill out es separable: fill it out.'),
        ('¿Cuál es inseparable?', ['pick up', 'look after', 'take off'], 1, 'Look after (cuidar) nunca se separa: look after them.'),
        ('Completa: <em>Grandma is taking a nap. Don\'t ___.</em>', ['wake her up', 'wake up her', 'wake up she'], 0, 'Con pronombre, el objeto va en medio: wake her up.'),
        ('Completa: <em>We ___ coffee this morning.</em> (se nos acabó)', ['ran out', 'ran out of', 'ran of out'], 1, 'Con objeto se usa run out of, y no se separa.'),
        ('Completa: <em>I ___ my old teacher at the airport.</em> (me encontré con)', ['ran into', 'ran it into', 'ran on into'], 0, 'Run into es inseparable: ran into my old teacher.'),
    ],
    resumen=resumen(['Separable: el objeto puede ir en medio o al final.', 'Con it, them, me, you, him, her y us, en un separable va siempre en medio.', 'Inseparable: el objeto va al final, aunque sea un pronombre.', 'Aprende cada verbo con «it» en su sitio: throw it away, look for it.']),
    cta2_t='¿Pick it up o pick up it? Que te salga solo', cta2_p='Practica phrasal verbs con ejercicios cortos y explicados. Es gratis.',
    faq=[
        ('¿Qué es un phrasal verb separable?', 'Es el que permite poner el objeto entre el verbo y la partícula: turn the volume down. Si el objeto es un pronombre, tiene que ir ahí: turn it down.'),
        ('¿Cómo sé si un phrasal verb se puede separar?', 'No hay una regla única. Apréndelo con el pronombre it en su lugar: pick it up es separable, look for it es inseparable.'),
        ('¿Look for es separable?', "No. El objeto siempre va al final: look for the exit, look for it."),
        ('¿Give up es separable?', 'Sí, cuando significa dejar algo y lleva objeto: he gave it up. Si significa rendirse, no lleva objeto: don\'t give up.'),
        ('¿Los phrasal verbs de tres palabras se separan?', 'Por lo general no. Look forward to, run out of y put up with llevan el objeto al final.'),
    ],
    rel=[('articulo-phrasal-verbs.html', 'Phrasal verbs más usados'), ('articulo-pronombres-personales-ingles.html', 'Pronombres personales en inglés'),
         ('articulo-verbos-mas-usados-ingles.html', 'Los verbos más usados en inglés'), ('glosario/pick-up/', 'Pick up en el glosario, con audio')],
    tarjeta=dict(cat='gramatica', kw='phrasal verbs separables inseparables turn off pick up look for run out of pronombre', tag='Gramática', texto='¿Pick it up o pick up it? Qué phrasal verbs se separan, cuáles no y dónde va el pronombre.'),
)
