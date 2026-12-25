from ayudas import ex, tabla, mal_bien, g, a, resumen
CURSO = ('<div class="ap-callout ap-course ac-live-only" data-art-curso="to-be"><p class="ap-course-t">Practica is y are con el curso gratis TO BE</p>'
         '<p>Lecciones cortas de la Academia con el Profe Leo, ejercicios, evaluación final e insignia. Te sirve para frases como <em>the towels are</em> y <em>is the room clean?</em></p>'
         '<p class="ap-course-note">Gratis con tu cuenta: la creas en un minuto y vuelves directo al curso.</p>'
         '<a href="academia.html?curso=to-be&amp;desde=articulo-ingles-limpieza-housekeeping" class="btn btn-primary ap-course-btn">Empezar curso gratis</a></div>')
RISO = ('<h2>Pregúntale a Riso AI</h2><p>Riso es el asistente del sitio: resuelve dudas de inglés en español y es gratis. Toca una pregunta o escríbele la tuya.</p>'
        '<p style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" class="btn btn-ghost btn-sm" data-riso="¿Qué significa housekeeping?">¿Qué significa housekeeping?</button>'
        '<button type="button" class="btn btn-ghost btn-sm" data-riso="¿Qué digo si el huésped no quiere que limpie?">¿Y si no quieren limpieza?</button>'
        '<button type="button" class="btn btn-ghost btn-sm" data-riso="¿Cuándo uso is y cuándo are?">¿Cuándo uso is y are?</button></p>'
        "<script>(function(){function riso(q,n){if(window.LeoBotAPI&&typeof window.LeoBotAPI.preguntar==='function'){window.LeoBotAPI.preguntar(q);return;}if((n||0)<60)setTimeout(function(){riso(q,(n||0)+1);},150);}"
        "document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-riso]');if(!b)return;try{trackLeoEvent('articulo_riso',{pagina:'ingles-limpieza-housekeeping'});}catch(_){}riso(b.getAttribute('data-riso'));});})();</script>")
ARTICULO = dict(
    slug='articulo-ingles-limpieza-housekeeping',
    title='Inglés para limpieza y housekeeping: frases y vocabulario',
    desc='Frases en inglés para trabajar en limpieza de hoteles, casas y oficinas: qué decir al tocar la puerta, vocabulario con pronunciación, entrevista y ejercicios.',
    h1='Inglés para limpieza y housekeeping: frases para hoteles, casas y oficinas',
    crumb='Inglés para limpieza', badge='Inglés para el trabajo', min=9, fecha_visible=False,
    about=[{"@type": "Thing", "name": "Inglés para limpieza y housekeeping"}, {"@type": "Thing", "name": "Inglés para el trabajo"}],
    intro='<p>Para trabajar en limpieza en inglés necesitas pocas frases, pero tienen que salirte sin pensar: anunciarte al tocar la puerta (<em>Housekeeping!</em>), preguntar si puedes limpiar (<em>May I clean your room now?</em>), entender una petición y avisar de un problema. Aquí tienes esas frases, el vocabulario con pronunciación aproximada y las preguntas típicas de una entrevista.</p>',
    cta_t='Practica vocabulario de trabajo ahora, gratis', cta_p='Ejercicios cortos con la explicación de cada respuesta en español, sin registrarte.',
    cta_href='practica.html?skill=vocabulary&amp;tema=vocab-trabajo', cta_dest='vocab-trabajo',
    rapida=ex('Housekeeping! May I clean your room now?', 'Servicio de limpieza. ¿Puedo limpiar su habitación ahora?') + ex('No problem. What time should I come back?', 'No hay problema. ¿A qué hora regreso?'),
    cuerpo=(
        '<h2>¿Cómo se dice «limpieza» en inglés en el trabajo?</h2>'
        '<p>Depende del lugar. En un hotel, el departamento es <em>housekeeping</em> y la persona es <em>room attendant</em> o <em>housekeeper</em>. En una casa se dice <em>house cleaner</em> o <em>housekeeper</em>. En oficinas, escuelas y edificios es común <em>janitor</em> o <em>custodian</em> en Estados Unidos y <em>cleaner</em> en el Reino Unido. <em>Maid</em> existe, pero hoy muchas personas prefieren los otros nombres.</p>'
        '<h2>Qué decir al tocar la puerta de una habitación</h2>'
        '<p>Toca, anúnciate y espera. Si nadie contesta, repite antes de entrar, siguiendo la regla de tu hotel.</p>'
        + tabla(['Si pasa esto', 'Di esto', 'En español'], [
            ['Tocas la puerta', 'Good morning, housekeeping!', 'Buenos días, servicio de limpieza.'],
            ['El huésped abre', 'Would you like me to clean the room now?', '¿Quiere que limpie la habitación ahora?'],
            ['Te pide volver después', 'Of course. Is two o\'clock okay?', 'Claro. ¿Está bien a las dos?'],
            ['No quiere limpieza', 'All right. Do you need anything, like soap or towels?', 'Está bien. ¿Necesita algo, como jabón o toallas?'],
            ['Entras y hay alguien', 'Excuse me, I\'m so sorry. I\'ll come back later.', 'Disculpe, lo siento mucho. Regreso más tarde.'],
            ['Terminas', 'Your room is ready. Enjoy your stay!', 'Su habitación está lista. ¡Que disfrute su estancia!'],
        ])
        + '<h2>Lo que te van a decir los huéspedes</h2>'
        '<p>Entender es la mitad del trabajo. Estas son peticiones frecuentes y una respuesta corta para cada una.</p>'
        + tabla(['El huésped dice', 'Significa', 'Puedes responder'], [
            ['Can you come back later?', '¿Puede volver más tarde?', 'Sure. What time is good for you?<br><em>Claro. ¿A qué hora le queda bien?</em>'],
            ['Could I have two more pillows?', '¿Me puede dar dos almohadas más?', 'Yes, I\'ll bring them right away.<br><em>Sí, se las traigo enseguida.</em>'],
            ['We\'re out of toilet paper.', 'Se nos acabó el papel higiénico.', 'I\'ll get you some now.<br><em>Ahora le traigo.</em>'],
            ['Please don\'t move my papers.', 'Por favor, no mueva mis papeles.', 'I won\'t touch them.<br><em>No los voy a tocar.</em>'],
            ['Is it okay to leave my bags here?', '¿Puedo dejar mis maletas aquí?', 'Let me check with the front desk.<br><em>Déjeme preguntar en recepción.</em>'],
        ])
        + '<h2>Cuando no entiendes</h2>'
        '<p>No digas <em>yes</em> si no entendiste: puede acabar en una queja. Pide que te lo repitan.</p>'
        + ex('Sorry, could you say that again, slowly?', 'Perdón, ¿podría repetirlo despacio?')
        + ex('Can you show me, please?', '¿Me lo puede mostrar, por favor?')
        + ex('One moment. My supervisor can help you.', 'Un momento. Mi supervisora o supervisor le puede ayudar.')
        + '<h2>Vocabulario de limpieza en inglés con pronunciación</h2>'
        '<p>La pronunciación es aproximada, escrita como la leerías en español. La doble i (<em>ii</em>) es una i larga.</p>'
        '<p>Donde veas <em>(th)</em>, no digas t, s ni d: pon la punta de la lengua apenas entre los dientes y sopla sin usar la voz, como en <em>think</em>. En gran parte de España se parece a la z. En palabras como <em>the</em> y <em>them</em> la lengua va igual, pero con voz. Tienes más ayuda en ' + a('articulo-pronunciacion-ingles.html', 'pronunciación en inglés') + '.</p>'
        '<h3>Utensilios y productos</h3>'
        + tabla(['Inglés', 'Suena parecido a', 'Español'], [
            ['broom', 'brum', 'escoba'], ['mop', 'map', 'trapeador, fregona'], ['bucket', 'báket', 'cubeta, balde'],
            ['vacuum cleaner', 'vákium clíiner', 'aspiradora'], ['cloth / rag', 'clo(th) / rag', 'paño / trapo'], ['sponge', 'spanch', 'esponja'],
            ['gloves', 'glavs', 'guantes'], ['bleach', 'bliich', 'cloro, lejía'], ['trash bag', 'trash bag', 'bolsa de basura'], ['cleaning cart', 'clíining cart', 'carrito de limpieza'],
        ])
        + '<h3>La habitación y el baño</h3>'
        + tabla(['Inglés', 'Suena parecido a', 'Español'], [
            ['sheets', 'shiits', 'sábanas'], ['pillowcase', 'pílou-keis', 'funda de almohada'], ['blanket', 'blánket', 'cobija, manta'],
            ['towel', 'táuel', 'toalla'], ['bath mat', 'ba(th) mat', 'tapete de baño'], ['sink', 'sink', 'lavabo, fregadero'],
            ['bathtub', 'bá(th)tab', 'tina, bañera'], ['toilet', 'tóilet', 'inodoro'], ['mirror', 'míror', 'espejo'], ['trash can', 'trash kan', 'bote de basura'],
        ])
        + '<p>Cuida la vocal larga de <em>sheets</em>: alárgala, porque con vocal corta suena a una grosería.</p>'
        '<h3>Verbos para hablar de tus tareas</h3>'
        + tabla(['Verbo', 'Español', 'Ejemplo'], [
            ['make the bed', 'tender la cama', 'I make twelve beds every shift.<br><em>Tiendo doce camas en cada turno.</em>'], ['change the sheets', 'cambiar las sábanas', 'Should I change the sheets today?<br><em>¿Cambio las sábanas hoy?</em>'],
            ['sweep', 'barrer', 'Sweep the hallway first.<br><em>Barre primero el pasillo.</em>'], ['mop', 'trapear, fregar', 'I still need to mop the lobby.<br><em>Todavía me falta trapear el vestíbulo.</em>'], ['dust', 'quitar el polvo', 'Please dust the shelves.<br><em>Quita el polvo de los estantes, por favor.</em>'],
            ['wipe', 'limpiar con un trapo', 'Wipe the counter with a clean cloth.<br><em>Limpia el mostrador con un paño limpio.</em>'], ['take out the trash', 'sacar la basura', 'I took out the trash before lunch.<br><em>Saqué la basura antes del almuerzo.</em>'], ['restock', 'reponer', 'We need to restock the soap.<br><em>Hay que reponer el jabón.</em>'],
        ])
        + '<p>Con <em>take out</em> el pronombre va en medio: <em>take it out</em>. La regla completa está en ' + a('articulo-phrasal-verbs-separables-ingles.html', 'phrasal verbs separables') + '.</p>'
        '<h2>Palabras que verás en tu lista de habitaciones</h2>'
        '<p>Cada hotel usa sus propios códigos, así que pregunta los del tuyo. Estas palabras se repiten mucho.</p>'
        + tabla(['En la lista', 'Qué quiere decir'], [
            ['Vacant', 'La habitación está vacía.'], ['Occupied', 'Hay huéspedes alojados.'], ['Check-out', 'El huésped se va hoy: limpieza completa.'],
            ['Stayover', 'El huésped se queda otra noche.'], ['Do not disturb (DND)', 'No molestar: no toques ni entres.'], ['Out of order', 'Fuera de servicio por una avería.'],
        ])
        + '<h2>Cómo avisar de un problema</h2>'
        '<p>Di primero dónde y después qué pasa. Es corto y se entiende a la primera.</p>'
        + ex('Room 214: the shower is leaking.', 'Habitación 214: la regadera gotea.')
        + ex('In 305, there\'s a stain on the carpet.', 'En la 305 hay una mancha en la alfombra.')
        + ex('I found a phone under the bed in 118.', 'Encontré un teléfono debajo de la cama en la 118.')
        + ex('I\'m running out of clean towels.', 'Se me están acabando las toallas limpias.')
        + '<h2>Inglés para limpiar casas</h2>'
        '<p>En una casa particular hablas directamente con el cliente. Aclara las tareas, los productos y el horario antes de empezar.</p>'
        + ex('Which rooms would you like me to clean first?', '¿Qué cuartos quiere que limpie primero?')
        + ex('Do you have your own cleaning products, or should I bring mine?', '¿Tiene sus propios productos de limpieza o llevo los míos?')
        + ex('Is there anything I shouldn\'t touch?', '¿Hay algo que no deba tocar?')
        + ex('I can come every other Friday, from nine to noon.', 'Puedo venir un viernes sí y otro no, de nueve a doce.')
        + '<p>Para acordar horas y días sin confusiones, repasa ' + a('articulo-hora-en-ingles.html', 'la hora en inglés') + '.</p>'
        '<h2>Avisos de seguridad que debes reconocer</h2>'
        + tabla(['Aviso', 'Qué significa'], [
            ['Caution: wet floor', 'Cuidado: piso mojado'], ['Wear gloves', 'Use guantes'], ['Do not mix with other products', 'No mezcle con otros productos'],
            ['Keep out of reach of children', 'Mantenga fuera del alcance de los niños'], ['Use in a well-ventilated area', 'Use en un lugar bien ventilado'],
        ])
        + '<p>Nunca mezcles cloro (<em>bleach</em>) con amoniaco (<em>ammonia</em>), con ácidos ni con otros limpiadores: puede soltar gases tóxicos. Si no entiendes una etiqueta, pregunta antes de usar el producto:</p>'
        + ex('Is it safe to use this on wood?', '¿Se puede usar esto en madera sin riesgo?')
        + '<h2>Preguntas de entrevista para trabajar en limpieza</h2>'
        '<p>Las respuestas son modelos: cámbialas por tu experiencia real.</p>'
        '<h3>Do you have any cleaning experience?</h3>'
        + ex('Yes. I cleaned offices for two years, and I also clean houses on weekends.', 'Sí. Limpié oficinas durante dos años y también limpio casas los fines de semana.')
        + '<h3>Can you work weekends and holidays?</h3>'
        + ex('Yes, I can work weekends. I\'m also free on most holidays.', 'Sí, puedo trabajar los fines de semana. También tengo libre la mayoría de los días festivos.')
        + '<h3>What would you do if you found money in a room?</h3>'
        + ex('I would leave it there and tell my supervisor immediately.', 'Lo dejaría ahí y avisaría de inmediato a mi supervisor o supervisora.')
        + '<p>Para presentarte al principio, prepara tu respuesta a ' + a('articulo-tell-me-about-yourself-ingles.html', 'tell me about yourself') + '.</p>'
        '<h2>Errores comunes de hispanohablantes</h2>'
        + mal_bien('The towels is in the closet.', 'The towels are in the closet. (towels es plural)')
        + mal_bien('I will do the bed.', 'I will make the bed. (tender la cama es make the bed)')
        + mal_bien('The room is clean? (como pregunta formal)', 'Is the room clean? (en la pregunta, is va primero)')
        + mal_bien('I finished to clean the bathroom.', 'I finished cleaning the bathroom. (finish va con -ing)')
        + '<p>El primero, usar <em>is</em> con un plural, fue el error más frecuente en ' + a('articulo-errores-gramaticales-ingles.html', 'nuestro estudio con respuestas de alumnos') + '.</p>'
        + CURSO + RISO
    ),
    quiz_t='Ejercicios: inglés para limpieza y housekeeping',
    quiz=[
        ('Tocas la puerta de una habitación. ¿Qué dices?', ['Who are you?', 'Good morning, housekeeping!', 'Open the door now.'], 1, 'Te anuncias con cortesía y dices de qué departamento eres.'),
        ('Un huésped dice: <em>Can you come back later?</em> ¿Qué quiere?', ['Que vuelvas más tarde', 'Que limpies ya', 'Que llames a recepción'], 0, 'Come back later significa volver más tarde.'),
        ('Completa: <em>I need to ___ the bed in room 12.</em>', ['do', 'clean up', 'make'], 2, 'Tender la cama se dice make the bed.'),
        ('¿Qué es una <em>pillowcase</em>?', ['Una sábana', 'Una funda de almohada', 'Una cobija'], 1, 'Pillow es almohada y case, en este caso, funda.'),
        ('En tu lista dice <em>stayover</em>. ¿Qué significa?', ['El huésped se queda otra noche', 'La habitación está vacía', 'El huésped ya se fue'], 0, 'Stay es quedarse: la persona sigue alojada.'),
        ('Se acaba el jabón y hay que reponerlo. ¿Qué verbo usas?', ['sweep', 'dust', 'restock'], 2, 'Restock es volver a llenar o reponer. Sweep es barrer y dust, quitar el polvo.'),
        ('Completa: <em>The trash is full. Please ___.</em>', ['take out it', 'take it out', 'it take out'], 1, 'Con un phrasal verb separable, el pronombre va en medio: take it out.'),
        ('¿Cuál es correcta?', ['The sheets are clean.', 'The sheets is clean.', 'The sheets be clean.'], 0, 'Sheets es plural, así que lleva are.'),
        ('Una etiqueta dice <em>Do not mix with other products</em>. ¿Qué haces?', ['Lo mezclo con agua caliente y cloro', 'Lo uso sin guantes', 'No lo combino con ningún otro limpiador'], 2, 'Do not mix es no mezclar. Algunas mezclas sueltan gases tóxicos.'),
        ('Quieres saber si hay algo que no debes tocar en una casa. ¿Qué preguntas?', ['Is there anything I should buy?', 'Is there anything I shouldn\'t touch?', 'Is there anyone at home?'], 1, 'Shouldn\'t touch significa no debería tocar.'),
    ],
    resumen=resumen(['Anúnciate con «Housekeeping!» y pregunta antes de limpiar.', 'Si no entiendes, pide que lo repitan; no contestes «yes» por salir del paso.', 'Para avisar de un problema, di primero el número de habitación.', 'Se dice make the bed, y towels y sheets llevan are.', 'Lee las etiquetas y nunca mezcles cloro con otros limpiadores.']),
    cta2_t='Que las frases te salgan sin pensar', cta2_p='Practica unos minutos al día con ejercicios explicados en español. Es gratis.',
    faq=[
        ('¿Qué significa housekeeping en español?', 'En un hotel es el servicio o departamento de limpieza de habitaciones. En una casa se refiere a las tareas de limpieza y cuidado del hogar.'),
        ('¿Cómo se dice camarista o camarera de piso en inglés?', 'Room attendant es el nombre más habitual en hoteles. También se usa housekeeper.'),
        ('¿Qué digo si el huésped no quiere que limpie?', 'Puedes decir: All right. Do you need anything, like soap or towels? Así respetas su decisión y ofreces ayuda.'),
        ('¿Cuánto inglés necesito para trabajar en limpieza?', 'Depende del empleador. Muchas tareas se resuelven con frases cortas, el vocabulario de tu trabajo y saber pedir que te repitan algo. Consulta el nivel que pide cada oferta.'),
        ('¿Cómo se dice «trapear» y «barrer» en inglés?', 'Trapear o fregar el piso es mop, y barrer es sweep: sweep first, then mop.'),
    ],
    rel=[('ingles-para-trabajar.html', 'Inglés para trabajar: ruta completa'), ('articulo-ingles-recepcionistas-hotel.html', 'Inglés para recepcionistas de hotel'),
         ('ingles-para-trabajar-en-cruceros.html', 'Inglés para trabajar en cruceros'), ('examen-ingles-para-trabajo.html', 'Examen de inglés para trabajo: 20 preguntas gratis')],
    tarjeta=dict(cat='vocabulario aprender-ingles', kw='limpieza housekeeping camarista camarera de piso hotel casas oficinas room attendant house cleaner janitor frases trabajo', tag='Inglés para el trabajo', texto='Qué decir al tocar la puerta, vocabulario de limpieza con pronunciación, entrevista y ejercicios.'),
)
