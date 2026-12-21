# Fuente del artículo publicado el 20 dic 2026. Sirve de ejemplo para escribir uno nuevo.
import os
RAIZ = os.environ.get("LEO_RAIZ", ".")
from ayudas import ex, tabla, mal_bien, g, a, resumen

ARTICULO = dict(
    publicado='2026-12-20',
    slug='articulo-palabras-con-ough-ingles',
    title='Palabras con OUGH en inglés: cómo se pronuncian (though, thought, through)',
    desc='OUGH se pronuncia de 6 formas en inglés. Aprende a decir though, thought, through, tough, enough y cough con una tabla por sonido, trucos y ejercicios.',
    h1='Palabras con OUGH en inglés: cómo se pronuncian',
    crumb='Palabras con OUGH',
    badge='Pronunciación', min=8,
    about=[{"@type": "Thing", "name": "Pronunciación del inglés"}, {"@type": "Thing", "name": "Combinación de letras OUGH"}],
    intro='<p>La combinación OUGH no tiene una sola pronunciación en inglés: suena de seis formas distintas según la palabra. Por eso <em>though</em>, <em>thought</em>, <em>through</em> y <em>tough</em> se escriben casi igual y suenan muy diferente. La buena noticia es que las palabras que usas todos los días se agrupan en pocos sonidos, y basta con aprender esos grupos.</p>',
    cta_t='Practica tu pronunciación ahora, gratis',
    cta_p='Escucha, repite y compara tu voz con frases cortas, sin registrarte.',
    cta_href='practica.html?skill=speaking', cta_dest='speaking',
    rapida=ex('though = <em>dou</em> · thought = <em>zot</em> · through = <em>zru</em><br>tough = <em>taf</em> · enough = <em>inaf</em> · cough = <em>cof</em>',
              'aunque · pensé / pensamiento · a través de · difícil · suficiente · tos'),
    cuerpo=(
        '<h2>Los 6 sonidos de OUGH</h2>'
        '<p>La pronunciación aproximada está escrita como la leería alguien que habla español. La <em>z</em> representa el sonido TH, que se hace con la lengua entre los dientes, como la z de España.</p>'
        + tabla(['Sonido', 'Palabras', 'Se dice más o menos'], [
            ['«o» larga', 'thought, bought, brought, fought, ought', '<em>zot, bot, brot, fot, ot</em>'],
            ['«af»', 'tough, rough, enough', '<em>taf, raf, inaf</em>'],
            ['«of»', 'cough', '<em>cof</em>'],
            ['«ou»', 'though, although, dough', '<em>dou, oldóu, dou</em>'],
            ['«u» larga', 'through, throughout', '<em>zru, zruáut</em>'],
            ['«au»', 'drought, bough', '<em>draut, bau</em>'],
        ]) +
        '<p>Las tres primeras filas cubren la mayoría de las palabras con OUGH que vas a oír en conversaciones, series y en el trabajo. Las palabras con «o» larga son casi todas pasados de verbos irregulares: <em>think → thought</em>, <em>buy → bought</em>, <em>bring → brought</em>, <em>fight → fought</em>. Si ya conoces la lista de ' + a('articulo-verbos-irregulares.html', 'verbos irregulares') + ', ya conoces este grupo.</p>'
        + ex('I thought you bought the tickets.', 'Pensé que habías comprado los boletos.')
        + ex("It's tough, but it's not enough.", 'Es difícil, pero no es suficiente.')
        + '<h2>Las 5 palabras que más se confunden</h2>'
        '<p>Estas cinco se parecen mucho al escribirlas. Cambia una letra y cambia el sonido y el significado.</p>'
        + tabla(['Palabra', 'Suena', 'Significa'], [
            [g('though', 'though'), '<em>dou</em>', 'aunque, sin embargo'],
            [g('thought', 'thought'), '<em>zot</em>', 'pensé, pensamiento'],
            [g('through', 'through'), '<em>zru</em>', 'a través de, por'],
            [g('tough', 'tough'), '<em>taf</em>', 'difícil, duro'],
            ['thorough', '<em>zérou</em>', 'minucioso, completo'],
        ]) +
        '<p>Un truco para no mezclarlas: <em>though</em> empieza con el sonido suave de <em>the</em>, mientras que <em>thought</em>, <em>through</em> y <em>thorough</em> empiezan con el TH de <em>think</em>. Cada palabra de la tabla tiene su página en el glosario con audio y más ejemplos.</p>'
        + ex('Though it was late, we walked through the park.', 'Aunque era tarde, caminamos por el parque.')
        + ex('She did a thorough job. I thought it was tough.', 'Hizo un trabajo minucioso. Pensé que era difícil.')
        + '<h2>Errores comunes de hispanohablantes</h2>'
        + mal_bien('Decir <em>tro-ug</em> o <em>tou-gu</em> leyendo letra por letra.', 'En inglés, la G y la H de OUGH no se pronuncian como letras separadas: forman un solo sonido.')
        + mal_bien('Pronunciar <em>thought</em> igual que <em>though</em>.', '<em>Thought</em> termina en T: <em>zot</em>. <em>Though</em> no tiene T: <em>dou</em>.')
        + mal_bien('Pronunciar <em>enough</em> como <em>inou</em>.', '<em>Enough</em> termina en sonido F: <em>inaf</em>.')
        + '<p>En inglés estadounidense informal verás a veces <em>thru</em> en lugar de <em>through</em> (por ejemplo, <em>drive-thru</em>), y <em>tho</em> en mensajes. En textos formales, usa la forma completa.</p>'
        + '<h2>Cómo practicar estos sonidos en 5 minutos al día</h2>'
        '<ul><li><strong>Agrupa:</strong> repite en voz alta los grupos de la tabla, no palabras sueltas. Tu oído aprende el patrón.</li>'
        '<li><strong>Frases cortas:</strong> di tres veces <em>I thought it was enough</em> y <em>Go through it, though</em>.</li>'
        '<li><strong>Grábate:</strong> la práctica de speaking gratuita te deja escuchar el modelo y tu voz, una después de la otra.</li></ul>'
        '<p>Si quieres repasar otros sonidos difíciles, como la TH o las vocales cortas y largas, mira la guía de ' + a('articulo-pronunciacion-ingles.html', 'pronunciación en inglés') + '.</p>'
    ),
    quiz_t='Ejercicios: palabras con OUGH',
    quiz=[
        ('¿Cómo suena <em>tough</em>?', ['<em>tou</em>', '<em>taf</em>', '<em>tof</em>'], 1, 'Tough pertenece al grupo «af», igual que rough y enough: taf.'),
        ('¿Qué palabra rima con <em>thought</em>?', ['bought', 'though', 'through'], 0, 'Thought y bought tienen la «o» larga: zot, bot.'),
        ('¿Qué palabra significa «a través de»?', ['though', 'thought', 'through'], 2, 'Through es a través de, y suena zru.'),
        ('¿Cómo termina el sonido de <em>enough</em>?', ['Con sonido F', 'Con sonido G', 'Con sonido U'], 0, 'Enough suena inaf: el grupo GH suena como F.'),
        ('¿Qué palabra suena <em>dou</em>?', ['dough y though', 'tough y rough', 'cough y bought'], 0, 'Dough y though tienen el sonido «ou».'),
        ('Completa: <em>I ___ you were at home.</em> (pensé)', ['though', 'thought', 'tough'], 1, 'Thought es el pasado de think: pensé.'),
        ('¿Cuál es el pasado de <em>bring</em>?', ['brought', 'bought', 'brough'], 0, 'Bring → brought (traer). Bought es el pasado de buy (comprar).'),
        ('¿Cuál de estas palabras NO suena con «af»?', ['rough', 'enough', 'cough'], 2, 'Cough suena cof. Rough y enough suenan con «af».'),
    ],
    resumen=resumen(['OUGH tiene seis pronunciaciones, pero tres grupos cubren casi todo: «o» larga, «af» y «ou».',
                     'Thought, bought y brought son pasados de verbos irregulares y suenan con «o» larga.',
                     'Though (aunque) no tiene T al final. Thought (pensé) sí.',
                     'Practica por grupos y en frases cortas, no palabra por palabra.']),
    cta2_t='¿Quieres decir estas palabras con seguridad?',
    cta2_p='Practica pronunciación con frases cortas y escucha la diferencia. Es gratis y no necesitas registrarte.',
    faq=[
        ('¿Cómo se pronuncia OUGH en inglés?', 'Depende de la palabra. Hay seis pronunciaciones: «o» larga (thought), «af» (tough), «of» (cough), «ou» (though), «u» larga (through) y «au» (drought).'),
        ('¿Cuál es la diferencia entre though, thought y through?', '<em>Though</em> significa aunque y suena dou. <em>Thought</em> es el pasado de think y suena zot. <em>Through</em> significa a través de y suena zru.'),
        ('¿Por qué OUGH tiene tantas pronunciaciones?', 'Porque la ortografía del inglés se fijó hace siglos y la pronunciación siguió cambiando después. La escritura conserva sonidos antiguos que ya no se dicen.'),
        ('¿Cómo se pronuncia enough?', 'Se dice inaf: la primera sílaba es corta y las letras GH suenan como F.'),
        ('¿Se puede escribir thru en lugar de through?', 'Solo en inglés informal de Estados Unidos, como en drive-thru. En correos, exámenes y textos formales escribe through.'),
    ],
    rel=[('articulo-pronunciacion-ingles.html', 'Pronunciación en inglés: los sonidos difíciles'),
         ('articulo-palabras-que-se-escriben-igual-ingles.html', 'Palabras que se escriben igual y se pronuncian diferente'),
         ('articulo-verbos-irregulares.html', 'Verbos irregulares en inglés'),
         ('glosario/enough/', 'Enough en el glosario, con audio')],
)
