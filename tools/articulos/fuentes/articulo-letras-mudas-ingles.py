from ayudas import ex, tabla, mal_bien, g, a, resumen
ARTICULO = dict(
    slug='articulo-letras-mudas-ingles',
    title='Letras mudas en inglés: lista, reglas y pronunciación',
    desc='Las letras mudas en inglés se escriben y no se dicen: doubt, know, island, Wednesday. Reglas por letra, tabla con pronunciación y ejercicios gratis.',
    h1='Letras mudas en inglés: cuáles son y cómo se pronuncian',
    crumb='Letras mudas', badge='Pronunciación', min=8,
    about=[{"@type": "Thing", "name": "Letras mudas en inglés"}, {"@type": "Thing", "name": "Pronunciación del inglés"}],
    intro='<p>Las letras mudas son letras que se escriben pero no se pronuncian, como la B de <em>doubt</em> o la K de <em>know</em>. En español tenemos muy pocas, como la H de <em>hola</em> o la U de <em>queso</em>, y por eso cuesta tanto no leer las del inglés. No hace falta memorizar cientos de palabras: muchas siguen unos pocos patrones que se repiten.</p>',
    cta_t='Practica tu pronunciación ahora, gratis', cta_p='Escucha, repite y compara tu voz con frases cortas, sin registrarte.',
    cta_href='practica.html?skill=speaking', cta_dest='speaking',
    rapida=ex('doubt = <em>daut</em> · know = <em>nou</em> · answer = <em>ánser</em><br>listen = <em>lísen</em> · island = <em>áiland</em> · hour = <em>áuer</em>', 'duda · saber · respuesta · escuchar · isla · hora'),
    cuerpo=(
        '<h2>Los patrones que sí puedes aprender</h2>'
        '<p>Estos grupos son muy regulares. Si reconoces el patrón, sabes leer la palabra aunque sea la primera vez que la ves. La pronunciación está escrita de forma aproximada, como la leería alguien que habla español.</p>'
        + tabla(['Patrón', 'Letra muda', 'Ejemplos'], [
            ['KN al inicio', 'K', 'know <em>(nou)</em>, knee <em>(ni)</em>, knife <em>(naif)</em>, knock <em>(nak)</em>'],
            ['WR al inicio', 'W', 'write <em>(rait)</em>, wrong <em>(rong)</em>, wrist <em>(rist)</em>'],
            ['MB al final', 'B', 'climb <em>(cláim)</em>, lamb <em>(lam)</em>, thumb <em>(tham, con la TH de think)</em>'],
            ['STLE y STEN', 'T', 'castle <em>(cásol)</em>, ' + g('whistle', 'whistle') + ' <em>(uísol)</em>, listen <em>(lísen)</em>'],
            ['GN al inicio o al final', 'G', 'gnome <em>(nóum)</em>, sign <em>(sain)</em>, design <em>(disáin)</em>, foreign <em>(fóren)</em>'],
            ['MN al final', 'N', 'autumn <em>(ótom)</em>, column <em>(cálom)</em>'],
            ['PS al inicio', 'P', 'psychology <em>(saicáloyi)</em>'],
            ['LK, LF y LD en algunas palabras', 'L', 'walk <em>(uok)</em>, talk <em>(tok)</em>, half <em>(jaf)</em>, could <em>(cud)</em>'],
        ])
        + ex('I know what is wrong with my knee.', 'Sé qué tiene mi rodilla.') + ex('Listen before you write.', 'Escucha antes de escribir.')
        + '<p>El último patrón tiene excepciones: en <em>cold</em>, <em>milk</em> y <em>self</em> la L sí suena. Las palabras más útiles con L muda son <em>walk, talk, half, could, would</em> y <em>should</em>.</p>'
        + '<h2>Palabras sueltas que conviene memorizar</h2>'
        '<p>Aquí no hay un patrón claro, pero son palabras frecuentes. Cada enlace lleva al glosario, con audio y más ejemplos.</p>'
        + tabla(['Palabra', 'No se dice', 'Suena', 'Significa'], [
            [g('doubt', 'doubt'), 'B', '<em>daut</em>', 'duda, dudar'],
            [g('debt', 'debt'), 'B', '<em>det</em>', 'deuda'],
            [g('answer', 'answer'), 'W', '<em>ánser</em>', 'respuesta, responder'],
            [g('sword', 'sword'), 'W', '<em>sord</em>', 'espada'],
            [g('island', 'island'), 'S', '<em>áiland</em>', 'isla'],
            [g('hour', 'hour'), 'H', '<em>áuer</em>', 'hora'],
            [g('honest', 'honest'), 'H', '<em>ánest</em>', 'honesto, sincero'],
            [g('wednesday', 'Wednesday'), 'la primera D', '<em>uénsdei</em>', 'miércoles'],
            ['receipt', 'P', '<em>risít</em>', 'recibo'],
            [g('salmon', 'salmon'), 'L', '<em>sámon</em>', 'salmón'],
            ['muscle', 'C', '<em>másol</em>', 'músculo'],
        ])
        + ex('I doubt the receipt is right.', 'Dudo que el recibo esté bien.') + ex('Can we talk on Wednesday? I only need half an hour.', '¿Podemos hablar el miércoles? Solo necesito media hora.')
        + '<h2>La H al inicio casi siempre suena</h2>'
        '<p>En español la H nunca suena, así que es fácil olvidarla en inglés, donde casi siempre se dice como una J muy suave: <em>house, help, happy</em>. Al inicio de palabra es muda en muy pocas: <em>hour, honest, honor, heir</em> (heredero) y, en Estados Unidos, <em>herb</em> (hierba). Como empiezan con sonido de vocal, llevan <em>an</em>: <em>an hour, an honest person</em>. Lo explicamos en ' + a('articulo-articulos-a-an-the.html', 'a, an y the') + '.</p>'
        '<h2>¿Por qué existen las letras mudas?</h2>'
        '<p>Muchas se pronunciaban hace siglos. La K de <em>knife</em> sonaba en inglés antiguo: la pronunciación cambió y la K se siguió escribiendo. Otras se añadieron después para parecerse al latín: la B de <em>doubt</em> se puso por <em>dubitare</em>, la misma familia de nuestra palabra «duda».</p>'
        '<h2>Errores comunes de hispanohablantes</h2>'
        + mal_bien('Decir <em>dobt</em> o <em>daubt</em>.', '<em>Doubt</em> rima con <em>out</em>: daut.')
        + mal_bien('Decir <em>uálk</em> pronunciando la L.', '<em>Walk</em> suena uok, sin L.')
        + mal_bien('Decir <em>a hour</em>.', 'Se dice <em>an hour</em>, porque la H no suena.')
        + mal_bien('Decir <em>Ued-nes-dei</em> en tres partes.', '<em>Wednesday</em> tiene dos sílabas: uéns-dei.')
        + '<p>La combinación GH también suele ser muda (<em>night, daughter</em>), aunque en <em>enough</em> suena como F. Tiene su propia guía: ' + a('articulo-palabras-con-ough-ingles.html', 'palabras con OUGH') + '.</p>'
    ),
    quiz_t='Ejercicios: letras mudas en inglés',
    quiz=[
        ('¿Qué letra no suena en <em>doubt</em>?', ['La D', 'La B', 'La T'], 1, 'La B es muda: doubt suena daut.'),
        ('¿En qué palabra sí suena la H?', ['hour', 'honest', 'house'], 2, 'En house la H suena como una J suave. En hour y honest es muda.'),
        ('¿Cómo suena <em>write</em>?', ['Igual que right', 'Igual que wait', 'Igual que white'], 0, 'La W de WR es muda, así que write y right suenan igual.'),
        ('Completa: <em>The class takes ___ hour.</em>', ['a', 'an', 'no lleva nada'], 1, 'Hour empieza con sonido de vocal porque la H es muda: an hour.'),
        ('¿Qué letra es muda en <em>listen</em>?', ['La L', 'La S', 'La T'], 2, 'En listen, castle y whistle la T no suena.'),
        ('¿En qué palabra sí suena la L?', ['cold', 'talk', 'half'], 0, 'En cold la L suena. En talk y half es muda.'),
        ('¿Cuántas sílabas se dicen en <em>Wednesday</em>?', ['Dos', 'Tres', 'Cuatro'], 0, 'Se dice uéns-dei: la primera D y la segunda E no suenan.'),
        ('¿Qué grupo tiene la misma letra muda?', ['climb, thumb, lamb', 'climb, cold, lamb', 'thumb, talk, table'], 0, 'Las tres terminan en MB y la B no suena.'),
    ],
    resumen=resumen(['Una letra muda se escribe y no se pronuncia.', 'Aprende patrones, no listas: KN, WR, MB al final, STLE, GN.', 'Al inicio de palabra, la H casi siempre suena. Es muda en hour, honest, honor y heir.', 'Doubt, answer, island, Wednesday y receipt se memorizan una por una.']),
    cta2_t='¿Quieres dejar de leer letra por letra?', cta2_p='Escucha frases cortas y repítelas en voz alta. Es gratis y no necesitas registrarte.',
    faq=[
        ('¿Qué son las letras mudas en inglés?', 'Son letras que aparecen al escribir la palabra pero no se pronuncian, como la K de know, la B de climb o la S de island.'),
        ('¿Cuáles son las letras mudas más comunes?', 'La K en KN (know), la W en WR (write), la B en MB al final (thumb), la T en STLE (castle), la L en palabras como walk y could, y la combinación GH en night.'),
        ('¿La H es muda en inglés?', 'Al inicio de palabra, casi nunca. Se pronuncia en house, help o happy. Es muda en hour, honest, honor y heir.'),
        ('¿Cómo se pronuncia Wednesday?', 'Uénsdei, en dos sílabas. La primera D no suena.'),
        ('¿La T de often es muda?', 'Las dos formas son correctas: mucha gente dice ófen, sin T, y otra dice óften.'),
    ],
    rel=[('articulo-pronunciacion-ingles.html', 'Pronunciación en inglés: los sonidos difíciles'), ('articulo-palabras-con-ough-ingles.html', 'Palabras con OUGH: though, thought, through'),
         ('articulo-palabras-que-se-escriben-igual-ingles.html', 'Palabras que se escriben igual y se pronuncian diferente'), ('articulo-abecedario-ingles.html', 'El abecedario en inglés')],
    tarjeta=dict(cat='aprender-ingles', kw='letras mudas silent letters doubt know answer island wednesday pronunciacion', tag='Pronunciación', texto='Por qué no se dice la B de doubt ni la K de know, con patrones fáciles y ejercicios.'),
)
