# Fuente del artículo-estudio publicado el 22 dic 2026 (autorizado por Leo).
# Datos: tools/articulos/estudio-errores/ (consulta y resultados agregados; sin datos personales).
import os
RAIZ = os.environ.get("LEO_RAIZ", ".")
from ayudas import ex, tabla, mal_bien, g, a, resumen

def err(n, titulo, dato, mal, bien, explica, trad, enlaces):
    return ('<h3 id="error-%d">%d. %s</h3>' % (n, n, titulo)
            + '<p class="small" style="color:var(--ink-soft)">%s</p>' % dato
            + mal_bien(mal, bien)
            + '<p>%s</p>' % explica
            + ('<p><em>Traducción:</em> %s</p>' % trad if trad else '')
            + '<p>Practica: %s</p>' % enlaces)

def pr(href, txt, n):
    return ('<a href="%s" class="inline-link" onclick="try{trackLeoEvent(\'articulo_practica_error\',{pagina:\'errores-gramaticales-ingles\',error:%d})}catch(e){}">%s</a>' % (href, n, txt))

LIBRO = ('<div class="ap-callout" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin:28px 0;">'
         '<img src="assets/libro/libro-portada.webp" width="96" height="154" loading="lazy" alt="Portada del libro 100 errores comunes en inglés" style="width:96px;height:auto;border-radius:8px;box-shadow:0 6px 16px rgba(27,35,51,.12);flex:0 0 auto;">'
         '<div style="flex:1 1 220px;min-width:0;">'
         '<p class="ap-course-t" style="margin-top:0;font-weight:700;color:var(--ink)">¿Quieres la guía completa?</p>'
         '<p>Descubre 100 errores comunes en inglés, aprende por qué ocurren y practica con un ejercicio para cada uno. Es un PDF de 45 páginas pensado para leer en el celular, con las respuestas incluidas. $4 USD, pago único, sin suscripción.</p>'
         '<a href="libro-100-errores-comunes-ingles.html" class="btn btn-ghost" style="text-decoration:none" onclick="try{trackLeoEvent(\'articulo_libro_click\',{pagina:\'errores-gramaticales-ingles\',ubicacion:\'%s\'})}catch(e){}">Ver el libro</a>'
         '</div></div>')

ARTICULO = dict(
    publicado='2026-12-22',
    slug='articulo-errores-gramaticales-ingles',
    title='Errores gramaticales en inglés: los 10 más comunes (estudio)',
    desc='Analizamos 8.142 respuestas de alumnos de Inglés con Leo: estos son los 10 errores gramaticales en inglés que más se repiten, con ejemplos y cómo corregirlos.',
    h1='Los 10 errores gramaticales más comunes en inglés, según 8.142 respuestas de nuestros alumnos',
    crumb='Errores gramaticales en inglés',
    badge='Estudio', min=10,
    about=[{"@type": "Thing", "name": "Errores gramaticales en inglés"}, {"@type": "Thing", "name": "Gramática inglesa para hispanohablantes"}],
    intro=('<p>Las listas de errores en inglés suelen salir de la experiencia de un profesor. Esta sale de datos: revisamos las respuestas que dieron los alumnos de Inglés con Leo, una academia en línea para hispanohablantes, en sus ejercicios de gramática, y ordenamos los temas según cuántas respuestas fueron incorrectas.</p>'
           '<p>El resultado más claro: el error más repetido no es un tiempo verbal difícil, sino algo muy básico. Casi la mitad de las respuestas sobre sustantivos en plural fueron incorrectas. Abajo tienes los 10 errores, con un ejemplo, la forma correcta, la explicación en español y una práctica para cada uno.</p>'),
    cta_t='¿Cuántos de estos errores cometes tú?',
    cta_p='Pon a prueba tu inglés con ejercicios gratuitos y explicaciones en español.',
    cta_href='practica.html?skill=grammar&amp;level=facil', cta_dest='grammar',
    rapida=('<ol style="margin:0;padding-left:20px">'
            '<li>Plural con <em>is</em> o <em>it</em> (47,9 %)</li>'
            '<li><em>He</em> o <em>she</em> según la persona (40,0 %)</li>'
            '<li><em>We</em> cuando tú estás en el grupo (37,3 %)</li>'
            '<li>Verbo en pasado después de <em>did</em> (30,8 %)</li>'
            '<li>Pasado de los verbos irregulares (29,2 %)</li>'
            '<li>Comparativos: <em>than</em> y <em>more</em> (23,5 %)</li>'
            '<li><em>There</em>, <em>their</em> y <em>they\'re</em> (22,4 %)</li>'
            '<li><em>Its</em> y <em>it\'s</em> (21,6 %)</li>'
            '<li><em>This</em>, <em>these</em>, <em>that</em> y <em>those</em> (21,5 %)</li>'
            '<li>Preguntas con el verbo <em>to be</em> (20,5 %)</li></ol>'
            '<p style="margin:10px 0 0">El porcentaje es la parte de las respuestas que fueron incorrectas en ejercicios de ese tema.</p>'),
    cuerpo=(
        '<h2>Cómo hicimos el estudio</h2>'
        '<ul>'
        '<li><strong>Datos:</strong> 8.142 respuestas a ejercicios de 242 personas registradas en Inglés con Leo, entre el 9 de septiembre y el 22 de diciembre de 2026. Se excluyeron las cuentas de prueba del equipo.</li>'
        '<li><strong>Qué se midió:</strong> agrupamos los ejercicios que evalúan el mismo punto de gramática y calculamos qué parte de las respuestas fue incorrecta. Medimos si la respuesta fue correcta o no, no cuál opción equivocada se eligió; los ejemplos incorrectos de abajo muestran la confusión que evalúa cada ejercicio.</li>'
        '<li><strong>Regla para entrar en la lista:</strong> al menos 40 respuestas y 12 personas distintas por tema. Por eso quedó fuera, por ejemplo, la confusión de «ustedes» con <em>they</em>: tuvo muchos fallos, pero solo 33 respuestas.</li>'
        '<li><strong>Límites:</strong> la mayoría de los ejercicios son de nivel básico (A1 y A2), las muestras por tema son pequeñas (de 12 a 81 personas) y quienes practican en un sitio web no representan a todos los hispanohablantes. Tómalo como una foto de lo que más cuesta al empezar, no como una verdad para todos.</li>'
        '<li><strong>Privacidad:</strong> solo usamos totales agregados y anónimos. Ninguna persona puede identificarse con estos datos.</li>'
        '</ul>'
        + '<h2>Los 10 errores, uno por uno</h2>'
        + err(1, 'Usar <em>is</em> o <em>it</em> con algo en plural',
              '47,9 % de respuestas incorrectas (190 respuestas de 81 personas).',
              'My brothers is at home.', 'My brothers are at home.',
              'Un sustantivo en plural (<em>brothers</em>, <em>keys</em>, <em>books</em>) equivale a <em>they</em>, y <em>they</em> va con <em>are</em>. Lo mismo al reemplazarlo: <em>the windows</em> no es <em>it</em>, es <em>they</em>. En inglés la única pista suele ser la -s final, y es fácil pasarla por alto.',
              'Mis hermanos están en casa.',
              pr('practica.html?skill=grammar&amp;tema=tobe-am-is-are', 'am, is o are según quién', 1) + ' · ' + a('articulo-verbo-to-be.html', 'guía del verbo to be'))
        + err(2, 'Confundir <em>he</em> y <em>she</em>',
              '40,0 % de respuestas incorrectas (45 respuestas de 15 personas).',
              'She is my uncle.', 'He is my uncle.',
              '<em>He</em> es para un hombre y <em>she</em> para una mujer. El error aparece sobre todo con palabras de familia o de trabajo cuyo género no se ve en la forma: <em>uncle</em> (tío), <em>aunt</em> (tía), <em>nephew</em> (sobrino), <em>niece</em> (sobrina).',
              'Él es mi tío.',
              pr('practica.html?skill=grammar&amp;tema=pron-sujeto-he-she-it', 'he, she o it', 2) + ' · ' + a('articulo-pronombres-personales-ingles.html', 'pronombres personales'))
        + err(3, 'No usar <em>we</em> cuando tú formas parte del grupo',
              '37,3 % de respuestas incorrectas (51 respuestas de 17 personas).',
              'My friend and I are students. They are in class.', 'My friend and I are students. We are in class.',
              'Si el grupo te incluye a ti (<em>my friend and I</em>, <em>my sister and I</em>), el pronombre es <em>we</em>. <em>They</em> es solo para otras personas.',
              'Mi amigo y yo somos estudiantes. Estamos en clase.',
              pr('practica.html?skill=grammar&amp;tema=pronombres', 'pronombres', 3))
        + err(4, 'Poner el verbo en pasado después de <em>did</em> o <em>didn\'t</em>',
              '30,8 % de respuestas incorrectas (104 respuestas de 12 personas).',
              'She didn\'t sent the email.', 'She didn\'t send the email.',
              '<em>Did</em> ya marca que es pasado, así que el verbo vuelve a su forma base. Pasa igual en preguntas: <em>Did he fix the sink?</em>, no <em>Did he fixed</em>.',
              'Ella no envió el correo.',
              g('didnt', 'didn\'t en el glosario') + ' · ' + a('articulo-did-was-were.html', 'did, was y were'))
        + err(5, 'Inventar el pasado de los verbos irregulares',
              '29,2 % de respuestas incorrectas (120 respuestas de 15 personas).',
              'He maked a cake for the party.', 'He made a cake for the party.',
              'Los verbos irregulares no llevan -ed en pasado: <em>make</em> → <em>made</em>, <em>come</em> → <em>came</em>, <em>have</em> → <em>had</em>, <em>buy</em> → <em>bought</em>, <em>think</em> → <em>thought</em>. Hay que aprenderlos, empezando por los más frecuentes.',
              'Él hizo un pastel para la fiesta.',
              pr('practica.html?skill=grammar&amp;tema=verbos-irregulares', 'verbos irregulares', 5) + ' · ' + a('articulo-verbos-irregulares.html', 'lista de verbos irregulares'))
        + (LIBRO % 'medio')
        + err(6, 'Equivocarse en los comparativos',
              '23,5 % de respuestas incorrectas (149 respuestas de 29 personas).',
              'He is taller that his brother.', 'He is taller than his brother.',
              'Para comparar, después del adjetivo va <em>than</em>, no <em>that</em> (el «que» de «más alto que»). Con adjetivos cortos se agrega -er (<em>taller</em>); con los largos se usa <em>more</em> (<em>more interesting</em>), nunca los dos juntos.',
              'Él es más alto que su hermano.',
              pr('practica.html?skill=grammar&amp;tema=comparativos', 'comparativos', 6) + ' · ' + a('articulo-comparativos-y-superlativos.html', 'comparativos y superlativos'))
        + err(7, 'Confundir <em>there</em>, <em>their</em> y <em>they\'re</em>',
              '22,4 % de respuestas incorrectas (49 respuestas de 15 personas).',
              'There house is very big.', 'Their house is very big.',
              'Suenan igual, pero <em>their</em> es «su» (de ellos), <em>there</em> es «ahí» o parte de <em>there is</em>, y <em>they\'re</em> es <em>they are</em>.',
              'Su casa (de ellos) es muy grande.',
              g('their-there-theyre', 'their, there y they\'re en el glosario'))
        + err(8, 'Confundir <em>its</em> y <em>it\'s</em>',
              '21,6 % de respuestas incorrectas (74 respuestas de 16 personas).',
              'The company changed it\'s logo.', 'The company changed its logo.',
              '<em>It\'s</em> siempre significa <em>it is</em> o <em>it has</em>. El posesivo («su», de una cosa o un animal) es <em>its</em>, sin apóstrofo. Truco: si puedes decir <em>it is</em>, lleva apóstrofo.',
              'La empresa cambió su logo.',
              g('its-vs-it-s', 'its o it\'s en el glosario'))
        + err(9, 'Usar <em>this</em> o <em>that</em> con cosas en plural',
              '21,5 % de respuestas incorrectas (65 respuestas de 24 personas).',
              'This shoes are new.', 'These shoes are new.',
              '<em>This</em> (este) y <em>that</em> (ese) son para una cosa. Para varias se usan <em>these</em> (estos, cerca) y <em>those</em> (esos, lejos).',
              'Estos zapatos son nuevos.',
              pr('practica.html?skill=grammar&amp;tema=dem-elegir-demostrativo', 'this, that, these o those', 9) + ' · ' + a('articulo-this-that-these-those.html', 'guía de this, that, these y those'))
        + err(10, 'Hacer preguntas con <em>to be</em> como en español',
              '20,5 % de respuestas incorrectas (468 respuestas de 47 personas).',
              'Your brother is at home?', 'Is your brother at home?',
              'En español basta con la entonación. En inglés, <em>am</em>, <em>is</em> o <em>are</em> pasa delante del sujeto. Con palabras de pregunta va igual: <em>Where are your keys?</em>',
              '¿Tu hermano está en casa?',
              pr('practica.html?skill=grammar&amp;tema=to-be-presente', 'verbo to be', 10) + ' · ' + a('ejercicios-verbo-to-be.html', 'ejercicios del verbo to be'))
        + '<h2>Los que quedaron muy cerca</h2>'
        '<p>Justo debajo de los 10 primeros aparecieron <em>was</em> y <em>were</em> (19,4 %), las negaciones con <em>to be</em> como <em>she isn\'t</em> (17,7 %), <em>some</em> y <em>any</em> (17,6 %) y <em>a</em> o <em>an</em> (16,5 %).</p>'
        '<h2>Qué tienen en común</h2>'
        '<p>Cuatro de los diez tienen que ver con elegir la palabra correcta para referirse a alguien: plural o singular, hombre o mujer, con o sin ti. Son decisiones que en español tomamos sin pensar, pero que en inglés se apoyan en pistas pequeñas, como una -s final o una palabra de familia. Otros tres (<em>did</em>, verbos irregulares y preguntas con <em>to be</em>) vienen de construir la frase como en español.</p>'
        '<p>Si quieres conocer otros errores frecuentes, como las preposiciones o el presente perfecto, lee también los ' + a('articulo-errores-comunes.html', 'errores comunes en inglés de los hispanohablantes') + '.</p>'
    ),
    quiz_t='Práctica: ¿cometes estos errores?',
    quiz=[
        ('The new chairs ___ very comfortable.', ['is', 'are', 'am'], 1, 'The new chairs es plural (equivale a they), así que va con are.'),
        ('Mi tía es enfermera: My aunt is a nurse. ___ starts work at six.', ['She', 'He', 'It'], 0, 'Aunt es una mujer, así que usamos she.'),
        ('My cousin and I love football. ___ play every Saturday.', ['They', 'He', 'We'], 2, 'El grupo te incluye a ti, así que es we.'),
        ('They didn\'t ___ the bus this morning.', ['took', 'take', 'taking'], 1, 'Después de didn\'t va el verbo base: take.'),
        ('Yesterday I ___ my keys at the office.', ['leaved', 'leave', 'left'], 2, 'Leave es irregular: su pasado es left.'),
        ('This book is ___ than the movie.', ['more interesting', 'interestinger', 'more interestinger'], 0, 'Interesting es un adjetivo largo: se usa more, sin -er.'),
        ('The students forgot ___ notebooks.', ['there', 'their', 'they\'re'], 1, 'Their significa su (de ellos).'),
        ('___ raining again. Take an umbrella.', ['Its', 'It is\'s', 'It\'s'], 2, 'It\'s es it is: It is raining again.'),
        ('Can you pass me ___ cups over there?', ['those', 'this', 'that'], 0, 'Cups es plural y están lejos (over there): those.'),
        ('___ your parents at home now?', ['Is', 'Are', 'Do'], 1, 'Your parents es plural y es una pregunta con to be: Are va delante.'),
    ],
    resumen=(resumen(['El error más repetido en nuestros datos fue usar is o it con sustantivos en plural (47,9 % de respuestas incorrectas).',
                      'Le siguen he y she, we, el verbo después de did y los verbos irregulares.',
                      'Muchos errores vienen de pistas pequeñas del inglés (una -s, una palabra de familia) o de construir la frase como en español.',
                      'Los datos son de alumnos de nivel básico de Inglés con Leo y sirven como orientación, no como regla para todos.'])
             + (LIBRO % 'final')),
    cta2_t='¿Cuántos de estos errores cometes tú?',
    cta2_p='Pon a prueba tu inglés con ejercicios gratuitos y explicaciones en español.',
    faq=[
        ('¿Cuál es el error gramatical más común en inglés?', 'En los datos de Inglés con Leo, el más repetido fue usar <em>is</em> o <em>it</em> con algo en plural, como <em>My brothers is at home</em> en vez de <em>My brothers are at home</em>: 47,9 % de las respuestas sobre ese punto fueron incorrectas.'),
        ('¿De dónde salen los datos de este estudio?', 'De 8.142 respuestas a ejercicios de 242 personas registradas en Inglés con Leo entre el 9 de septiembre y el 22 de diciembre de 2026, sin contar cuentas de prueba. Solo se usaron totales anónimos.'),
        ('¿Estos errores los cometen todos los hispanohablantes?', 'No necesariamente. Son los temas que más fallaron los alumnos de la plataforma, en su mayoría de nivel básico. Sirven como guía de qué repasar primero.'),
        ('¿Cómo puedo corregir estos errores?', 'Aprende la regla con un ejemplo claro y practica ese punto con ejercicios cortos varios días. En esta página tienes un enlace de práctica gratis para cada error.'),
        ('¿Cuál es la diferencia entre este estudio y el libro de 100 errores?', 'El estudio muestra los 10 temas que más fallaron nuestros alumnos. El libro reúne 100 errores frecuentes con su corrección, la explicación en español y un ejercicio con respuesta para cada uno.'),
    ],
    rel=[('articulo-errores-comunes.html', 'Errores comunes en inglés de los hispanohablantes'),
         ('articulo-falsos-amigos-ingles.html', 'Falsos amigos en inglés'),
         ('articulo-verbo-to-be.html', 'Verbo to be: am, is, are'),
         ('libro-100-errores-comunes-ingles.html', 'Libro: 100 errores comunes en inglés')],
    tarjeta=dict(cat='gramatica aprender-ingles', kw='errores gramaticales errores comunes estudio datos plural he she we did irregulares comparativos their its these preguntas to be',
                 tag='Estudio', texto='Los 10 temas que más fallaron nuestros alumnos, con datos de 8.142 respuestas, ejemplos y una práctica para cada uno.'),
)
