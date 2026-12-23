/* ============================================================
   ACADEMIA INGLES CON LEO: contenido del curso piloto "Domina el verbo TO BE".

   Esto es una PLANTILLA para los demas cursos. Para crear otro curso se copia el
   objeto del curso, se cambian lecciones y banco, y se agrega a ACADEMIA.courses.

   PILOTO: el avance se guarda solo en este navegador (leo_academia_piloto_v1).
   No se conecta con recordSession, leo_micro_stats_v1, mistake_stats ni Supabase.
   La evaluacion es de PRACTICA y no da insignias ni certificados.

   Tipos de actividad (todas se corrigen en el navegador solo en el piloto):
     choice     elegir una opcion         { q, options:[...], answer:<indice>, why }
     type       escribir una respuesta    { q, source?, accepted:[...], show, why }
     order      ordenar palabras          { q, tokens:[...en orden correcto], why }
     match      relacionar parejas        { q, pairs:[[izq, der],...], why }
     error      encontrar el error        { q, options:[...], wrong:<indice>, fix, why }
     write      escritura guiada          { q, example, checks:[{re, flags?, msg}], why }

   Pantalla de explicacion:
     title, text (string o lista de parrafos), chips, table, compare, items, big, note
     audio  mp3 de la voz de Leo para esa pantalla (si no hay, no se muestra boton)
     items[].audio  mp3 de una frase de ejemplo ya publicada en el articulo del verbo To be

   Reglas de contenido (las del sitio): sin rayas largas, sin negritas sueltas, una idea por pantalla.
   ============================================================ */
var ACADEMIA_CONFIG = {
  passPct: 80,        // porcentaje para superar la evaluacion (configurable)
  examSize: 15,       // preguntas por intento
  examPerTopic: 3,    // cuantas preguntas de cada tema entran en cada intento
  weeklyGoals: [2, 3, 5]
};

/* Instrucciones guiadas: cada actividad dice QUE HACER y muestra un EJEMPLO corto.
   item.how y item.ex (opcionales) reemplazan estos valores por defecto. */
var ACADEMIA_HOWTO = {
  choice: { t: 'Toca la opción correcta y luego toca Comprobar.', ex: 'She ___ happy.  →  is' },
  error:  { t: 'Una de las tres frases está mal. Toca la que tiene el error.', ex: 'I am tired. / He are here. (error) / We are ready.' },
  type:   { t: 'Escribe la respuesta en inglés y toca Comprobar.', ex: 'He ___ happy.  →  is' },
  order:  { t: 'Toca las palabras en orden para formar la frase.', ex: 'am, I, happy.  →  I am happy.' },
  match:  { t: 'Une cada palabra con su pareja.', ex: 'I  →  am' },
  write:  { t: 'Escribe tu respuesta en inglés. Puedes usar el ejemplo como guía.', ex: null }
};

var ACADEMIA = {
  route: {
    id: 'fundamentos',
    title: 'Fundamentos del inglés',
    courses: [
      { id: 'pronombres', title: 'Pronombres personales', soon: false, blurb: 'I, you, he, she, it, we, they.' },
      { id: 'to-be', title: 'TO BE completo', pilot: true },
      { id: 'articulos', title: 'Artículos y plurales', blurb: 'A, an, the y cómo formar plurales.' },
      { id: 'posesivos', title: 'Posesivos y demostrativos', blurb: 'My, your, this, that.' },
      { id: 'there-is-are', title: 'THERE IS / THERE ARE', blurb: 'Decir qué hay y dónde.' },
      { id: 'can', title: "CAN / CAN'T", blurb: 'Habilidades y permisos.' },
      { id: 'presente-simple', title: 'Presente simple', blurb: 'Rutinas y hábitos.' },
      { id: 'do-does', title: 'DO / DOES', blurb: 'Preguntas y negaciones en presente.' },
      { id: 'in-on-at', title: 'IN / ON / AT', blurb: 'Lugar y tiempo.' },
      { id: 'wh', title: 'WH-QUESTIONS', blurb: 'Preguntar con what, where, when, who, why y how.' },
      { id: 'presente-continuo', title: 'PRESENTE CONTINUO', blurb: 'Lo que pasa ahora.' },
      /* Curso 12 (Fase 8): lanzado el 30-nov con autorización de Leo. Gratis con cuenta registrada (servidor: members_only = false). */
      { id: 'pasado-simple', title: 'PASADO SIMPLE', blurb: 'Contar lo que pasó.' },
      /* Etapa 4 (curso 13): lanzado el 4-dic-2026 con autorización de Leo. Solo miembros. */
      { id: 'much-many', title: 'MUCH / MANY', blurb: 'Cuánto y cuántos: cantidades y precios.' },
      /* Etapa 4 (curso 14): lanzado el 4-dic-2026 con autorización de Leo. Solo miembros. */
      { id: 'comparativos', title: 'COMPARATIVOS Y SUPERLATIVOS', blurb: 'Comparar y decir cuál es el mejor.' },
      /* Etapa 5: lanzado el 2026-12-16 con autorización de Leo. Solo miembros. */
      { id: 'futuro', title: 'FUTURO', blurb: 'Will y going to: planes, decisiones y promesas.' },
      /* Etapa 5: lanzado el 2026-12-16 con autorización de Leo. Solo miembros. */
      { id: 'should-must', title: 'SHOULD / MUST / HAVE TO', blurb: 'Consejos, reglas y obligaciones.' },
      /* Etapa 5: lanzado el 2026-12-16 con autorización de Leo. Solo miembros. */
      { id: 'pasado-continuo', title: 'PASADO CONTINUO', blurb: 'Was y were + -ing: lo que estaba pasando.' },
      /* Etapa 5: lanzado el 2026-12-16 con autorización de Leo. Solo miembros. */
      { id: 'presente-perfecto', title: 'PRESENTE PERFECTO', blurb: 'Have y has + participio: experiencias y cambios.' },
      /* Etapa 5: lanzado el 2026-12-21 con autorización de Leo. Solo miembros. */
      { id: 'condicionales', title: 'CONDICIONALES', blurb: 'If: lo que siempre pasa, lo posible y lo imaginario.' },
      /* Etapa 5: lanzado el 2026-12-21 con autorización de Leo. Solo miembros. */
      { id: 'used-to', title: 'USED TO', blurb: 'Lo que hacías antes y ya no.' },
      /* Etapa 5: oculto (soon + oculto) hasta que Leo lo apruebe. */
      { id: 'voz-pasiva', title: 'VOZ PASIVA', blurb: 'Lo que se hace y lo que se hizo.', soon: true, oculto: true },
      /* Etapa 5: oculto (soon + oculto) hasta que Leo lo apruebe. */
      { id: 'gerundio-infinitivo', title: 'Gerundio e infinitivo', blurb: 'Enjoy doing, want to do.', soon: true, oculto: true },
      /* Etapa 5: oculto (soon + oculto) hasta que Leo lo apruebe. */
      { id: 'phrasal-verbs', title: 'PHRASAL VERBS', blurb: 'Verbos de dos palabras para todos los días.', soon: true, oculto: true },
      /* Etapa 5: oculto (soon + oculto) hasta que Leo lo apruebe. */
      { id: 'relativos', title: 'WHO, WHICH Y THAT', blurb: 'Une dos ideas en una sola frase.', soon: true, oculto: true }
    ]
  },

  courses: {
    'to-be': {
      id: 'to-be',
      title: 'Domina el verbo TO BE',
      name: 'TO BE',
      gratis: true,   // completo con una cuenta gratis (el servidor lo decide: academia_courses.members_only = false)
      short: 'Am, is y are',
      tagline: 'Aprende a decir quién eres, cómo estás y dónde estás.',
      ideal: 'Ideal para empezar desde cero.',
      goal: 'Al terminar podrás presentarte, hablar de otras personas y hacer y contestar preguntas con am, is y are.',
      topics: {
        forma: 'Elegir am, is o are',
        afirm: 'Frases afirmativas y formas cortas',
        neg: 'Negaciones',
        preg: 'Preguntas y respuestas cortas',
        vida: 'To be en situaciones reales'
      },

      lessons: [
        /* ------------------------------------------------------------ 1 */
        {
          id: 'am-is-are', n: 1, minutes: 5, topic: 'forma',
          title: 'Am, is y are',
          summary: 'Qué palabra usar con cada persona.',
          canSay: ['I am from Colombia.', 'She is my friend.', 'We are at home.'],
          screens: [
            {
              title: 'Am, is y are: ser o estar',
              text: 'En inglés, ser y estar se dicen igual: to be. Solo cambia según quién habla.',
              chips: [
                { a: 'I', b: 'am' },
                { a: 'he · she · it', b: 'is' },
                { a: 'you · we · they', b: 'are' }
              ],
              audio: 'audio/aprender/to-be/exp-01.mp3'
            },
            {
              title: 'Escucha tres ejemplos',
              text: 'La misma palabra sirve para ser y para estar.',
              items: [
                { en: 'I am from Mexico.', es: 'Soy de México.' },
                { en: 'She is tired today.', es: 'Ella está cansada hoy.' },
                { en: 'They are at school.', es: 'Ellos están en la escuela.' }
              ],
              audio: 'audio/aprender/to-be/exp-02.mp3'
            },
            {
              title: 'También sirve para preguntar',
              text: 'Para hacer una pregunta, pasa is al inicio de la frase. Lo veremos con calma en la lección 4.',
              change: { a: { label: 'Afirmación', text: 'She is a nurse.', es: 'Ella es enfermera.' }, b: { label: 'Pregunta', text: 'Is she a nurse?', es: '¿Ella es enfermera?' } },
              listen: ['She is a nurse.', 'Is she a nurse?'],
              items: [
                { en: 'He is my brother.', es: 'Él es mi hermano.' },
                { en: 'We are ready.', es: 'Estamos listos.' }
              ],
              audio: 'audio/aprender/to-be/exp-03.mp3'
            },
            {
              title: 'Truco para recordarlo',
              big: 'I → am',
              text: 'Solo I va con am. Una persona o una cosa (he, she, it) va con is. Varias personas, o tú, van con are.',
              note: "Al hablar se acorta: I'm, she's, they're. Las formas cortas completas están en la lección 2.",
              items: [
                { en: "I'm not sure.", es: 'No estoy seguro.' }
              ],
              audio: 'audio/aprender/to-be/exp-04.mp3'
            }
          ],
          activities: [
            { id: 'l1-a1', type: 'choice', topic: 'forma', q: 'I ___ from Colombia.', options: ['am', 'is', 'are'], answer: 0,
              why: 'Con I siempre usamos am: I am.' },
            { id: 'l1-a2', type: 'choice', topic: 'forma', q: 'She ___ a teacher.', options: ['am', 'is', 'are'], answer: 1,
              why: 'She es una sola persona, así que va con is.' },
            { id: 'l1-a3', type: 'choice', topic: 'forma', q: 'My brothers ___ at home.', options: ['is', 'am', 'are'], answer: 2,
              why: 'My brothers son varias personas, equivale a they. Con they usamos are.' },
            { id: 'l1-a4', type: 'match', topic: 'forma', q: 'Relaciona cada persona con su palabra.',
              pairs: [['I', 'am'], ['she', 'is'], ['they', 'are']],
              why: 'I va con am; he, she e it van con is; you, we y they van con are.' },
            { id: 'l1-a5', type: 'type', topic: 'forma', q: 'Escribe la palabra que falta.', ex: "He ___ happy.  →  is", source: 'You ___ my friend.',
              accepted: ['are'], show: 'are', why: 'Con you siempre usamos are, aunque hables con una sola persona.' },
            { id: 'l1-a6', type: 'error', topic: 'forma', q: 'Una de estas frases tiene un error. Tócala.',
              options: ['We are in Lima.', 'She are a doctor.', 'It is cold.'], wrong: 1, fix: 'She is a doctor.',
              why: 'She va con is, no con are.' },
            { id: 'l1-a7', type: 'order', topic: 'forma', q: 'Ordena las palabras para formar una frase.',
              tokens: ['My', 'mother', 'is', 'at', 'home.'],
              why: 'Primero quién (my mother), luego is, luego dónde (at home).' },
            { id: 'l1-a8', type: 'choice', topic: 'forma', q: '¿Cómo se dice "Ella es mi amiga"?',
              options: ['She are my friend.', 'She is my friend.', 'She am my friend.'], answer: 1,
              why: 'She es una persona: she is.' }
          ]
        },

        /* ------------------------------------------------------------ 2 */
        {
          id: 'afirmaciones', n: 2, minutes: 6, topic: 'afirm',
          title: 'Afirmaciones',
          summary: 'Frases completas y formas cortas como I\'m y she\'s.',
          canSay: ["I'm hungry.", "She's twenty-five.", "They're from Peru."],
          screens: [
            {
              title: 'Una frase afirmativa',
              audio: 'audio/aprender/to-be/exp-05.mp3',
              listen: ['I am Ana.', 'She is happy.', 'We are at home.', 'They are from Peru.'],
              text: 'Después de am, is o are va la información: quién eres, cómo estás, dónde estás o de dónde eres.',
              table: {
                head: ['Para decir', 'Ejemplo'],
                rows: [
                  ['Quién eres', 'I am Ana.'],
                  ['Cómo estás', 'She is happy.'],
                  ['Dónde estás', 'We are at home.'],
                  ['De dónde eres', 'They are from Peru.']
                ]
              }
            },
            {
              title: 'Con nombres y cosas',
              audio: 'audio/aprender/to-be/exp-06.mp3',
              text: 'Piensa en el pronombre que reemplaza al nombre. Si equivale a he, she o it, va con is. Si equivale a we o they, va con are.',
              note: 'La palabra you sirve para una persona (tú) o varias (ustedes) y siempre va con are.',
              table: {
                head: ['Dices', 'Piensas', 'Usas'],
                rows: [
                  ['Carlos', 'he', 'is'],
                  ['my phone', 'it', 'is'],
                  ['Ana and I', 'we', 'are'],
                  ['my shoes', 'they', 'are']
                ]
              },
              items: [
                { en: 'My phone is new.', es: 'Mi teléfono es nuevo.' },
                { en: 'My shoes are new.', es: 'Mis zapatos son nuevos.' }
              ]
            },
            {
              title: 'Las formas cortas',
              audio: 'audio/aprender/to-be/exp-07.mp3',
              listen: ["I'm Ana.", "You're kind.", "He's tall.", "She's happy.", "It's cold.", "We're ready.", "They're at home."],
              text: "Al hablar usamos la forma corta. El apóstrofe (') ocupa el lugar de las letras que faltan.",
              table: {
                head: ['Completa', 'Corta'],
                rows: [
                  ['I am', "I'm"],
                  ['you are', "you're"],
                  ['he is', "he's"],
                  ['she is', "she's"],
                  ['it is', "it's"],
                  ['we are', "we're"],
                  ['they are', "they're"]
                ]
              },
              note: "Se escribe junto: I'm. La forma completa también es correcta, sobre todo al escribir con cuidado.",
              items: [
                { en: 'You are very kind.', es: 'Eres muy amable.' }
              ]
            },
            {
              title: 'Con hambre, frío o años: usa to be',
              audio: 'audio/aprender/to-be/exp-08.mp3',
              listen: ['I am hungry.', 'I am cold.', 'I am afraid.', 'I am 25 years old.'],
              text: 'En español muchas veces decimos tener. En inglés estas ideas llevan to be.',
              compare: { wrong: 'I have hungry.', right: 'I am hungry.' },
              table: {
                head: ['Español', 'Inglés'],
                rows: [
                  ['Tengo hambre', 'I am hungry'],
                  ['Tengo frío', 'I am cold'],
                  ['Tengo miedo', 'I am afraid'],
                  ['Tengo 25 años', 'I am 25 (years old)']
                ]
              }
            }
          ],
          activities: [
            { id: 'l2-a1', type: 'choice', topic: 'afirm', q: 'My parents ___ at work.', options: ['is', 'are', 'am'], answer: 1,
              why: 'My parents son varias personas (they), así que usamos are.' },
            { id: 'l2-a2', type: 'choice', topic: 'afirm', q: 'The book ___ on the table.', options: ['are', 'am', 'is'], answer: 2,
              why: 'The book es una sola cosa (it), así que usamos is.' },
            { id: 'l2-a3', type: 'type', topic: 'afirm', q: 'Escribe la forma corta.', ex: "I am  →  I'm", source: 'she is →',
              accepted: ["she's"], show: "she's", why: "She is se acorta como she's: la i de is se reemplaza por el apóstrofe." },
            { id: 'l2-a4', type: 'type', topic: 'afirm', q: 'Escribe la forma corta.', ex: "I am  →  I'm", source: 'we are →',
              accepted: ["we're"], show: "we're", why: "We are se acorta como we're: la a de are se reemplaza por el apóstrofe." },
            { id: 'l2-a5', type: 'choice', topic: 'afirm', q: '¿Cómo se dice "Tengo hambre"?',
              options: ['I have hungry.', 'I am hungry.', 'I has hungry.'], answer: 1,
              why: 'Hambre, frío y miedo se dicen con to be: I am hungry.' },
            { id: 'l2-a6', type: 'order', topic: 'afirm', q: 'Ordena las palabras para formar una frase.',
              tokens: ['She', 'is', '25', 'years', 'old.'],
              why: 'La edad también se dice con to be: she is 25 years old.' },
            { id: 'l2-a7', type: 'error', topic: 'afirm', q: 'Una de estas frases tiene un error. Tócala.',
              options: ["He's a doctor.", "They's at home.", "It's cold."], wrong: 1, fix: "They're at home.",
              why: "They va con are, así que la forma corta es they're." },
            { id: 'l2-a8', type: 'write', topic: 'afirm', q: "Escribe una frase sobre ti con I am o I'm. Puedes decir tu nombre, de dónde eres o cómo estás.",
              example: "I'm Leo. I'm from Colombia.",
              checks: [
                { re: "\\b(i am|i'm)\\s+\\S+", flags: 'i', msg: "Usa I am o I'm y sigue con tu nombre, tu país o cómo estás. Por ejemplo: I'm Ana." },
                { re: "\\b(i am|i'm)\\b(?!\\s+not)", flags: 'i', msg: 'Escribe una frase afirmativa, sin not.' }
              ],
              why: 'Con I usamos am. Después puedes decir quién eres, de dónde eres o cómo estás.' }
          ]
        },

        /* ------------------------------------------------------------ 3 */
        {
          id: 'negaciones', n: 3, minutes: 5, topic: 'neg',
          title: 'Negaciones',
          summary: 'Cómo decir que no con not.',
          canSay: ["I'm not tired.", "She isn't here.", "We aren't late."],
          screens: [
            {
              title: 'Para decir que no, agrega not',
              audio: 'audio/aprender/to-be/exp-09.mp3',
              listen: ['I am not tired.', 'She is not here.', 'They are not ready.'],
              text: 'Pon not justo después de am, is o are. No cambia nada más en la frase.',
              table: {
                head: ['Persona', 'Negación'],
                rows: [
                  ['I', 'I am not tired.'],
                  ['he · she · it', 'She is not here.'],
                  ['you · we · they', 'They are not ready.']
                ]
              }
            },
            {
              title: 'Las formas cortas de la negación',
              audio: 'audio/aprender/to-be/exp-10.mp3',
              listen: ["I'm not tired.", "She isn't here.", "She's not here.", "They aren't ready.", "We're not ready."],
              text: 'Al hablar usamos formas cortas. Mira cuál va con cada persona.',
              table: {
                head: ['Persona', 'Forma corta'],
                rows: [
                  ['I', "I'm not"],
                  ['he · she · it', "isn't  (también: she's not)"],
                  ['you · we · they', "aren't  (también: we're not)"]
                ]
              },
              note: "Con I, la forma corta que usamos es I'm not."
            },
            {
              title: 'Cuidado con el español',
              audio: 'audio/aprender/to-be/exp-11.mp3',
              text: 'En español el no va antes del verbo. En inglés not va después de am, is o are.',
              compare: { wrong: 'I no am ready.', right: 'I am not ready.' },
              items: [
                { en: "My brother isn't at home.", es: 'Mi hermano no está en casa.' },
                { en: "The shops aren't open.", es: 'Las tiendas no están abiertas.' }
              ]
            }
          ],
          activities: [
            { id: 'l3-a1', type: 'choice', topic: 'neg', q: 'He ___ at work today. (negativo)', options: ["aren't", "isn't", "doesn't"], answer: 1,
              wrongWhy: {"aren't": "Aren't va con you, we y they. He va con is.", "doesn't": "Doesn't no se usa con to be. Con to be solo cambia is por isn't."}, why: "He va con is, y en negativo es isn't. Doesn't no se usa con to be." },
            { id: 'l3-a2', type: 'choice', topic: 'neg', q: 'Quiero decir "No tengo hambre": I ___ hungry.', options: ['not am', 'am not', 'no am'], answer: 1,
              wrongWhy: {"not am": "Not va después del verbo, no antes.", "no am": "En inglés no usamos no antes del verbo. Usamos not después de am."}, why: 'Not va después del verbo: I am not hungry.' },
            { id: 'l3-a3', type: 'type', topic: 'neg', q: 'Escríbela en negativo.', ex: "He is tall.  →  He isn't tall.", source: 'They are ready.',
              accepted: ["they aren't ready", "they're not ready", "they are not ready"],
              show: "They aren't ready.", why: "Con they sirven they are not, they aren't y they're not. Todas están bien." },
            { id: 'l3-a4', type: 'type', topic: 'neg', q: 'Escríbela en negativo.', ex: "He is tall.  →  He isn't tall.", source: 'She is a nurse.',
              accepted: ["she isn't a nurse", "she is not a nurse", "she's not a nurse"],
              show: "She isn't a nurse.", why: "Agrega not después de is. Sirven she is not, she isn't y she's not." },
            { id: 'l3-a5', type: 'error', topic: 'neg', q: 'Una de estas frases tiene un error. Tócala.',
              options: ['I no am tired.', "She isn't here.", "We aren't late."], wrong: 0, fix: 'I am not tired.',
              why: 'En inglés not va después de am.' },
            { id: 'l3-a6', type: 'order', topic: 'neg', q: 'Ordena las palabras para formar una frase.',
              tokens: ['We', 'are', 'not', 'in', 'the', 'office.'],
              why: 'Sujeto, are, not y luego el lugar.' },
            { id: 'l3-a7', type: 'choice', topic: 'neg', q: '¿Cómo se dice "Mi hermano no está en casa"?',
              options: ['My brother no is at home.', "My brother aren't at home.", "My brother isn't at home."], answer: 2,
              wrongWhy: {"My brother no is at home.": "En inglés not va después de is, no antes.", "My brother aren't at home.": "My brother es una persona (he). Aren't se usa con you, we y they."}, why: "My brother es una persona (he), así que usamos isn't." },
            { id: 'l3-a8', type: 'type', topic: 'neg', q: 'Escribe la forma corta de I am not.', ex: "she is not  →  she isn't", source: 'I am not →',
              accepted: ["i'm not"], show: "I'm not", why: "Con I, la forma corta que usamos es I'm not." }
          ]
        },

        /* ------------------------------------------------------------ 4 */
        {
          id: 'preguntas', n: 4, minutes: 6, topic: 'preg',
          title: 'Preguntas',
          summary: 'Preguntar y responder en corto.',
          canSay: ['Are you ready?', 'Where are you from?', 'Yes, I am.'],
          screens: [
            {
              title: 'Para preguntar, cambia el orden',
              audio: 'audio/aprender/to-be/exp-12.mp3',
              listen: ['You are ready.', 'Are you ready?', 'She is tired.', 'Is she tired?', 'I am late.', 'Am I late?'],
              text: 'Am, is o are pasa al inicio y el sujeto va después.',
              table: {
                head: ['Afirmación', 'Pregunta'],
                rows: [
                  ['You are ready.', 'Are you ready?'],
                  ['She is tired.', 'Is she tired?'],
                  ['I am late.', 'Am I late?']
                ]
              },
              note: 'En inglés el signo de pregunta va solo al final.'
            },
            {
              title: 'Respuestas cortas',
              audio: 'audio/aprender/to-be/exp-13.mp3',
              listen: ["Are you ready?", "Yes, I am.", "No, I'm not.", "Is she a doctor?", "Yes, she is.", "No, she isn't.", "Are they here?", "Yes, they are.", "No, they aren't."],
              text: 'Contesta con yes o no, el sujeto y am, is o are según ese sujeto: Are you ready? Yes, I am. En el sí no se usa la forma corta.',
              table: {
                head: ['Pregunta', 'Sí', 'No'],
                rows: [
                  ['Are you ready?', 'Yes, I am.', "No, I'm not."],
                  ['Is she a doctor?', 'Yes, she is.', "No, she isn't."],
                  ['Are they here?', 'Yes, they are.', "No, they aren't."]
                ]
              },
              note: "Se dice Yes, I am. Nunca Yes, I'm."
            },
            {
              title: 'Preguntas con what, where, who y how',
              audio: 'audio/aprender/to-be/exp-14.mp3',
              listen: ['What is your name?', 'Where are you from?', 'Who is she?', 'How are you?'],
              text: 'Primero la palabra de pregunta, luego am, is o are, luego el sujeto.',
              table: {
                head: ['Palabra', 'Ejemplo'],
                rows: [
                  ['what (qué)', 'What is your name?'],
                  ['where (dónde)', 'Where are you from?'],
                  ['who (quién)', 'Who is she?'],
                  ['how (cómo)', 'How are you?']
                ]
              },
              note: "Con is se acorta mucho: What's your name? Where's the bank? Con are casi no se acorta al escribir."
            },
            {
              title: 'El verbo va con el sujeto',
              audio: 'audio/aprender/to-be/exp-15.mp3',
              listen: ['Are you ready?', 'How old is your sister?', 'Am I late?'],
              text: 'Elige am, is o are según el sujeto, al preguntar y al responder. Are you ready? Yes, I am. Is she ready? Yes, she is.',
              compare: { wrong: 'Is you ready?', right: 'Are you ready?' },
              note: 'You siempre va con are, también en preguntas. Por eso es Are you, nunca Is you.',
              items: [
                { en: 'How old is your sister?', es: '¿Cuántos años tiene tu hermana?' },
                { en: 'Am I late?', es: '¿Voy tarde?' }
              ]
            }
          ],
          activities: [
            { id: 'l4-a1', type: 'choice', topic: 'preg', q: '___ you from Chile?', options: ['Is', 'Are', 'Am'], answer: 1,
              why: 'Con you usamos are, también al preguntar.' },
            { id: 'l4-a2', type: 'order', topic: 'preg', q: 'Ordena las palabras para formar una pregunta.',
              tokens: ['Is', 'your', 'brother', 'at', 'home?'],
              why: 'Is va primero, luego el sujeto.' },
            { id: 'l4-a3', type: 'type', topic: 'preg', q: 'Conviértela en pregunta.', ex: "He is happy.  →  Is he happy?", source: 'They are tired.',
              accepted: ['are they tired', 'are they tired?'], show: 'Are they tired?',
              why: 'Pasa are al inicio: Are they tired?' },
            { id: 'l4-a4', type: 'choice', topic: 'preg', q: 'Is she a doctor? Yes, ___.', options: ["she's", 'she am', 'she is'], answer: 2,
              wrongWhy: {"she's": "En una respuesta corta afirmativa no se acorta. Se dice Yes, she is.", "she am": "Am solo va con I. Con she usamos is."}, why: "En una respuesta corta afirmativa no se usa la forma corta: Yes, she is." },
            { id: 'l4-a5', type: 'choice', topic: 'preg', q: 'Are they at school? No, ___.', options: ["they aren't", 'they not', "they don't"], answer: 0,
              wrongWhy: {"they not": "No basta con not. Falta el verbo: aren't.", "they don't": "Don't no se usa con to be. Con they va aren't."}, why: "En el no, usas el verbo de they con n't: No, they aren't." },
            { id: 'l4-a6', type: 'choice', topic: 'preg', q: 'Where ___ your keys?', options: ['is', 'are', 'am'], answer: 1,
              why: 'Your keys son varias cosas (they), así que usamos are.' },
            { id: 'l4-a7', type: 'type', topic: 'preg', q: 'Completa la pregunta.', ex: "___ you happy?  →  Are", source: 'How old ___ you?',
              accepted: ['are'], show: 'are', why: 'Con you se usa are: How old are you?' },
            { id: 'l4-a8', type: 'match', topic: 'preg', q: 'Relaciona cada palabra de pregunta con su significado.',
              pairs: [['what', 'qué'], ['where', 'dónde'], ['who', 'quién'], ['how', 'cómo']],
              why: 'What, where, who y how van al inicio de la pregunta.' },
            { id: 'l4-a9', type: 'error', topic: 'preg', q: 'Una de estas frases tiene un error. Tócala.',
              options: ['Is you ready?', 'Are they here?', 'Am I late?'], wrong: 0, fix: 'Are you ready?',
              why: 'You siempre va con are.' }
          ]
        },

        /* ------------------------------------------------------------ 5 */
        {
          id: 'vida-real', n: 5, minutes: 6, topic: 'vida',
          title: 'To be en la vida real',
          summary: 'Presentarte, preguntar y responder en una conversación.',
          canSay: ["Hi! I'm Sofia.", "Where's the bathroom?", "I'm not a student, I'm an engineer."],
          screens: [
            {
              title: 'Una presentación completa',
              audio: 'audio/aprender/to-be/exp-16.mp3',
              listen: [{"t": "Hi! I'm Sofia. What's your name?", "v": "f"}, {"t": "I'm Daniel. Nice to meet you.", "v": "m"}, {"t": "Where are you from?", "v": "f"}, {"t": "I'm from Peru. And you?", "v": "m"}, {"t": "I'm from Chile. Are you a student?", "v": "f"}, {"t": "No, I'm not. I'm an engineer.", "v": "m"}],
              text: 'Mira cómo dos personas usan to be en una conversación real.',
              table: {
                head: ['Frase', 'Significado'],
                rows: [
                  ["Hi! I'm Sofia. What's your name?", '¡Hola! Soy Sofía. ¿Cómo te llamas?'],
                  ["I'm Daniel. Nice to meet you.", 'Soy Daniel. Mucho gusto.'],
                  ['Where are you from?', '¿De dónde eres?'],
                  ["I'm from Peru. And you?", 'Soy de Perú. ¿Y tú?'],
                  ["I'm from Chile. Are you a student?", 'Soy de Chile. ¿Eres estudiante?'],
                  ["No, I'm not. I'm an engineer.", 'No. Soy ingeniero.']
                ]
              },
              note: "Fíjate: las preguntas usan is y are. Cuando hablas de ti, respondes con I'm."
            },
            {
              title: 'Frases que usarás cada día',
              audio: 'audio/aprender/to-be/exp-17.mp3',
              listen: ["How are you?", "I'm fine, thanks.", "She's a teacher.", "We're Colombian.", "I'm tired.", "Where's the bathroom?"],
              text: 'Con to be puedes hablar de casi todo lo básico.',
              table: {
                head: ['Para...', 'Di...'],
                rows: [
                  ['Saludar', "How are you? I'm fine, thanks."],
                  ['Decir tu trabajo', "She's a teacher."],
                  ['Decir tu nacionalidad', "We're Colombian."],
                  ['Decir cómo te sientes', "I'm tired."],
                  ['Preguntar por un lugar', "Where's the bathroom?"]
                ]
              }
            },
            {
              title: 'Resumen del curso',
              audio: 'audio/aprender/to-be/exp-18.mp3',
              text: 'Estas son las tres formas que ya dominas.',
              table: {
                head: ['Persona', 'Afirmar', 'Negar', 'Preguntar'],
                rows: [
                  ['I', 'I am', "I'm not", 'Am I...?'],
                  ['he · she · it', 'is', "isn't", 'Is...?'],
                  ['you · we · they', 'are', "aren't", 'Are...?']
                ]
              },
              note: 'Si dudas, piensa primero en el pronombre y después elige am, is o are.'
            }
          ],
          activities: [
            { id: 'l5-a1', type: 'choice', topic: 'vida', q: 'A: Where are you from? B: ___ from Spain.', options: ["I'm", "He's", 'Is'], answer: 0,
              why: "Respondes sobre ti, así que usas I'm." },
            { id: 'l5-a2', type: 'choice', topic: 'vida', q: 'A: Is Ana at home? B: No, ___. She is at work.', options: ["she isn't", "she aren't", "she's not is"], answer: 0,
              wrongWhy: {"she aren't": "Ana es she, así que no va con aren't. Va con isn't.", "she's not is": "Esa forma mezcla dos veces el verbo. Con she sirve isn't."}, why: "Ana es she. Respuesta corta negativa: No, she isn't." },
            { id: 'l5-a3', type: 'order', topic: 'vida', q: 'Ordena las palabras para formar una pregunta.',
              tokens: ['Where', 'is', 'the', 'bathroom?'],
              why: 'Palabra de pregunta, is, y luego el sujeto.' },
            { id: 'l5-a4', type: 'type', topic: 'vida', q: 'Completa con am, is o are.', ex: "He ___ happy.  →  is", source: 'My neighbors ___ very friendly.',
              accepted: ['are'], show: 'are', why: 'My neighbors son varias personas (they), así que usamos are.' },
            { id: 'l5-a5', type: 'error', topic: 'vida', q: 'Una de estas frases tiene un error. Tócala.',
              options: ["She's from Italy.", "I'm not a teacher.", 'Where is you from?'], wrong: 2, fix: 'Where are you from?',
              why: 'Con you se usa are: Where are you from?' },
            { id: 'l5-a6', type: 'type', topic: 'vida', q: 'Escribe la pregunta.', ex: "He is happy.  →  Is he happy?", source: 'He is your boss.',
              accepted: ['is he your boss', 'is he your boss?'], show: 'Is he your boss?',
              why: 'Pasa is al inicio: Is he your boss?' },
            { id: 'l5-a7', type: 'choice', topic: 'vida', q: "It's very hot today. I ___ thirsty.", options: ['have', 'am', 'is'], answer: 1,
              why: 'Sed se dice con to be: I am thirsty.' },
            { id: 'l5-a8', type: 'write', topic: 'vida', q: 'Escribe dos frases sobre ti: una afirmativa y una negativa.',
              example: "I'm a student. I'm not tired.",
              checks: [
                { re: "\\b(i am|i'm)\\s+(?!not\\b)\\w+", flags: 'i', msg: "Falta una frase afirmativa con I am o I'm. Por ejemplo: I'm a student." },
                { re: "\\b(i am not|i'm not)\\b", flags: 'i', msg: "Falta una frase negativa con I'm not. Por ejemplo: I'm not tired." }
              ],
              why: "Una afirmativa usa I'm y una negativa usa I'm not." }
          ]
        }
      ],

      /* ---------------------------------------------------------- Evaluación */
      exam: {
        id: 'to-be-final', n: 6,
        title: 'Evaluación final (práctica)',
        bank: [
          /* forma */
          { id: 'x-f1', type: 'choice', topic: 'forma', q: 'My cousin ___ a pilot.', options: ['are', 'is', 'am'], answer: 1, why: 'My cousin es una persona (he): is.' },
          { id: 'x-f2', type: 'choice', topic: 'forma', q: 'You and I ___ neighbors.', options: ['are', 'is', 'am'], answer: 0, why: 'You and I equivale a we: are.' },
          { id: 'x-f3', type: 'choice', topic: 'forma', q: 'I ___ a little nervous.', options: ['is', 'am', 'are'], answer: 1, why: 'Con I siempre usamos am.' },
          { id: 'x-f4', type: 'choice', topic: 'forma', q: 'The windows ___ open.', options: ['is', 'am', 'are'], answer: 2, why: 'The windows son varias cosas (they): are.' },
          { id: 'x-f5', type: 'error', topic: 'forma', q: 'Una de estas frases tiene un error. Tócala.', options: ['Mario is Italian.', 'My friends is here.', 'I am ready.'], wrong: 1, fix: 'My friends are here.', why: 'My friends son varias personas: are.' },
          { id: 'x-f6', type: 'type', topic: 'forma', q: 'Completa con am, is o are.', ex: "He ___ happy.  →  is", source: 'It ___ a beautiful day.', accepted: ['is'], show: 'is', why: 'It va con is.' },
          /* afirm */
          { id: 'x-a1', type: 'type', topic: 'afirm', q: 'Escribe la forma corta.', ex: "I am  →  I'm", source: 'you are →', accepted: ["you're"], show: "you're", why: "You are se acorta como you're." },
          { id: 'x-a2', type: 'choice', topic: 'afirm', q: '¿Cómo se dice "Tengo sed"?', options: ['I have thirsty.', 'I am thirsty.', 'I has thirst.'], answer: 1, why: 'Sed se dice con to be: I am thirsty.' },
          { id: 'x-a3', type: 'choice', topic: 'afirm', q: '¿Qué pronombre reemplaza a "the children"?', options: ['he', 'it', 'they'], answer: 2, why: 'The children son varias personas: they.' },
          { id: 'x-a4', type: 'order', topic: 'afirm', q: 'Ordena las palabras para formar una frase.', tokens: ['My', 'keys', 'are', 'on', 'the', 'table.'], why: 'My keys son varias cosas, así que usamos are.' },
          { id: 'x-a5', type: 'error', topic: 'afirm', q: 'Una de estas frases tiene un error. Tócala.', options: ["He's 40 years old.", "She's tired.", "We's late."], wrong: 2, fix: "We're late.", why: "We are se acorta como we're." },
          { id: 'x-a6', type: 'choice', topic: 'afirm', q: '¿Cómo se dice "Tengo 18 años"?', options: ['I have 18.', 'I am have 18.', 'I am 18.'], answer: 2, why: 'La edad se dice con to be: I am 18.' },
          /* neg */
          { id: 'x-n1', type: 'choice', topic: 'neg', q: 'We ___ late. (negativo)', options: ["isn't", "aren't", "amn't"], answer: 1, wrongWhy: {"isn't": "Isn't va con he, she e it. We va con aren't.", "amn't": "Con we no se usa am: we va con aren't."}, why: "We va con are: aren't." },
          { id: 'x-n2', type: 'type', topic: 'neg', q: 'Escríbela en negativo.', ex: "He is tall.  →  He isn't tall.", source: 'It is open.', accepted: ["it isn't open", "it is not open", "it's not open"], show: "It isn't open.", why: "Agrega not después de is." },
          { id: 'x-n3', type: 'error', topic: 'neg', q: 'Una de estas frases tiene un error. Tócala.', options: ['She not is here.', "He isn't ready.", "I'm not hungry."], wrong: 0, fix: 'She is not here.', why: 'Not va después de is.' },
          { id: 'x-n4', type: 'type', topic: 'neg', q: 'Escribe la forma corta negativa.', ex: "she is not  →  she isn't", source: 'you are not →', accepted: ["you aren't", "you're not", "you are not"], show: "you aren't", why: "Con you sirven you aren't y you're not." },
          { id: 'x-n5', type: 'order', topic: 'neg', q: 'Ordena las palabras para formar una frase.', tokens: ['They', 'are', 'not', 'from', 'Brazil.'], why: 'Sujeto, are, not y luego el origen.' },
          { id: 'x-n6', type: 'choice', topic: 'neg', q: '¿Cómo se dice "No estoy cansado"?', options: ["I amn't tired.", "I'm not tired.", 'I no tired.'], answer: 1, wrongWhy: {"I amn't tired.": "Con I, la forma corta que usamos es I'm not.", "I no tired.": "Falta el verbo. En inglés se dice I'm not tired."}, why: "Con I la negación es I'm not." },
          /* preg */
          { id: 'x-p1', type: 'type', topic: 'preg', q: 'Conviértela en pregunta.', ex: "He is happy.  →  Is he happy?", source: 'She is your teacher.', accepted: ['is she your teacher', 'is she your teacher?'], show: 'Is she your teacher?', why: 'Pasa is al inicio.' },
          { id: 'x-p2', type: 'choice', topic: 'preg', q: 'Is Tom at work? No, ___.', options: ["he isn't", 'he not', "he don't"], answer: 0, wrongWhy: {"he not": "No basta con not. Falta el verbo: isn't.", "he don't": "Don't no se usa con to be. Con he va isn't."}, why: "Respuesta corta negativa: No, he isn't." },
          { id: 'x-p3', type: 'choice', topic: 'preg', q: '___ old are you?', options: ['What', 'How', 'Who'], answer: 1, why: 'How old are you? es la pregunta por la edad.' },
          { id: 'x-p4', type: 'order', topic: 'preg', q: 'Ordena las palabras para formar una pregunta.', tokens: ['Am', 'I', 'late?'], why: 'Am va primero en la pregunta.' },
          { id: 'x-p5', type: 'error', topic: 'preg', q: 'Una de estas frases tiene un error. Tócala.', options: ['Are you tired?', 'Is your parents at home?', 'Where is she?'], wrong: 1, fix: 'Are your parents at home?', why: 'Your parents son varias personas: are.' },
          { id: 'x-p6', type: 'choice', topic: 'preg', q: 'Are you a student? Yes, ___.', options: ["I'm", 'I am', 'I is'], answer: 1, wrongWhy: {"I'm": "En una respuesta corta afirmativa no se acorta. Se dice Yes, I am.", "I is": "Is no va con I. Con I usamos am."}, why: "En una respuesta corta afirmativa no se acorta: Yes, I am." },
          /* vida */
          { id: 'x-v1', type: 'choice', topic: 'vida', q: 'Nice to meet you. ___ Carla.', options: ["I'm", "He's", "You're"], answer: 0, why: "Hablas de ti: I'm Carla." },
          { id: 'x-v2', type: 'choice', topic: 'vida', q: 'How ___ you today?', options: ['is', 'am', 'are'], answer: 2, why: 'How are you? Con you usamos are.' },
          { id: 'x-v3', type: 'type', topic: 'vida', q: 'Completa con am, is o are.', ex: "He ___ happy.  →  is", source: 'Where ___ the keys?', accepted: ['are'], show: 'are', why: 'The keys son varias cosas: are.' },
          { id: 'x-v4', type: 'error', topic: 'vida', q: 'Una de estas frases tiene un error. Tócala.', options: ["She's a nurse.", "They're from Japan.", "I'm have a car."], wrong: 2, fix: 'I have a car.', why: "Con have no se usa to be: I have a car." },
          { id: 'x-v5', type: 'type', topic: 'vida', q: 'Escribe la pregunta.', ex: "He is happy.  →  Is he happy?", source: 'You are ready.', accepted: ['are you ready', 'are you ready?'], show: 'Are you ready?', why: 'Pasa are al inicio.' },
          { id: 'x-v6', type: 'choice', topic: 'vida', q: 'A: Is he your brother? B: ___ He is my cousin.', options: ["No, he isn't.", 'Yes, he is.', "No, he aren't."], answer: 0, wrongWhy: {"No, he aren't.": "He es una persona. Aren't se usa con you, we y they.", "Yes, he is.": "Es tu primo, no tu hermano. La respuesta es no."}, why: 'Es tu primo, así que la respuesta es No, he isn\'t.' }
        ]
      },

      /* ---------------------------------------------------------- Demostración gratuita
         Una sola vez por cuenta. Cuesta 3 ejercicios del limite diario gratis (el servidor lo cobra).
         Las frases ya tienen audio publicado; los ids d1..d3 deben coincidir con academia_courses.demo_items. */
      demo: {
        title: 'Prueba TO BE gratis',
        intro: 'Una prueba corta: una explicación y tres ejercicios.',
        screen: {
          title: 'Am, is y are: ser o estar',
          text: 'En inglés, ser y estar se dicen igual: to be. Solo cambia según quién habla.',
          chips: [
            { a: 'I', b: 'am' },
            { a: 'he · she · it', b: 'is' },
            { a: 'you · we · they', b: 'are' }
          ],
          audio: 'audio/aprender/to-be/exp-01.mp3'
        },
        activities: [
          { id: 'd1', type: 'choice', topic: 'forma', q: 'I ___ Ana.', options: ['am', 'is', 'are'], answer: 0,
            why: 'Con I siempre usamos am: I am.' },
          { id: 'd2', type: 'choice', topic: 'forma', q: 'She ___ happy.', options: ['am', 'is', 'are'], answer: 1,
            why: 'She es una sola persona, así que va con is.' },
          { id: 'd3', type: 'choice', topic: 'forma', q: 'They ___ from Peru.', options: ['is', 'am', 'are'], answer: 2,
            why: 'They son varias personas, así que va con are.' }
        ]
      }
    },

    // CURSO PROTEGIDO (Curso 2, protegido el 2 dic 2026): solo esqueleto publico. El contenido se entrega desde el servidor a miembros.
    'pronombres': {
      "id": "pronombres",
      "title": "Pronombres personales",
      "name": "Pronombres personales",
      "short": "I, you, he, she, it, we, they",
      "tagline": "Aprende a decir quién eres tú, quién es otra persona y quiénes son varios.",
      "goal": "Al terminar podrás elegir el pronombre correcto, cambiar nombres por pronombres y armar frases básicas sobre ti y sobre otras personas.",
      "protected": true,
      "topics": {
        "yotu": "I y you",
        "hesheit": "He, she e it",
        "plural": "We, they y you en plural",
        "sustituir": "Cambiar nombres por pronombres",
        "vida": "Pronombres en situaciones reales"
      },
      "lessons": [
        {
          "id": "i-you",
          "n": 1,
          "minutes": 5,
          "topic": "yotu",
          "title": "I y you",
          "summary": "Hablar de ti y hablar con otra persona.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "he-she-it",
          "n": 2,
          "minutes": 5,
          "topic": "hesheit",
          "title": "He, she e it",
          "summary": "Hablar de un hombre, una mujer o una cosa.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "we-they-you",
          "n": 3,
          "minutes": 5,
          "topic": "plural",
          "title": "We, they y you en plural",
          "summary": "Hablar de varias personas o cosas.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "cambiar-nombres",
          "n": 4,
          "minutes": 6,
          "topic": "sustituir",
          "title": "Cambiar nombres por pronombres",
          "summary": "Elegir el pronombre y armar frases completas.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "vida-real",
          "n": 5,
          "minutes": 6,
          "topic": "vida",
          "title": "Pronombres en la vida real",
          "summary": "Presentarte, hablar de tu familia y de las cosas.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "pronombres-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-y1",
            "topic": "yotu"
          },
          {
            "id": "x-y2",
            "topic": "yotu"
          },
          {
            "id": "x-y3",
            "topic": "yotu"
          },
          {
            "id": "x-y4",
            "topic": "yotu"
          },
          {
            "id": "x-y5",
            "topic": "yotu"
          },
          {
            "id": "x-y6",
            "topic": "yotu"
          },
          {
            "id": "x-h1",
            "topic": "hesheit"
          },
          {
            "id": "x-h2",
            "topic": "hesheit"
          },
          {
            "id": "x-h3",
            "topic": "hesheit"
          },
          {
            "id": "x-h4",
            "topic": "hesheit"
          },
          {
            "id": "x-h5",
            "topic": "hesheit"
          },
          {
            "id": "x-h6",
            "topic": "hesheit"
          },
          {
            "id": "x-p1",
            "topic": "plural"
          },
          {
            "id": "x-p2",
            "topic": "plural"
          },
          {
            "id": "x-p3",
            "topic": "plural"
          },
          {
            "id": "x-p4",
            "topic": "plural"
          },
          {
            "id": "x-p5",
            "topic": "plural"
          },
          {
            "id": "x-p6",
            "topic": "plural"
          },
          {
            "id": "x-s1",
            "topic": "sustituir"
          },
          {
            "id": "x-s2",
            "topic": "sustituir"
          },
          {
            "id": "x-s3",
            "topic": "sustituir"
          },
          {
            "id": "x-s4",
            "topic": "sustituir"
          },
          {
            "id": "x-s5",
            "topic": "sustituir"
          },
          {
            "id": "x-s6",
            "topic": "sustituir"
          },
          {
            "id": "x-v1",
            "topic": "vida"
          },
          {
            "id": "x-v2",
            "topic": "vida"
          },
          {
            "id": "x-v3",
            "topic": "vida"
          },
          {
            "id": "x-v4",
            "topic": "vida"
          },
          {
            "id": "x-v5",
            "topic": "vida"
          },
          {
            "id": "x-v6",
            "topic": "vida"
          }
        ]
      }
    },

    // CURSO PROTEGIDO: aqui solo el esqueleto publico (temario comercial). El contenido se entrega desde el servidor a miembros.
    'articulos': {
      "id": "articulos",
      "title": "Artículos y plurales",
      "name": "Artículos y plurales",
      "short": "A, an, the y plurales",
      "tagline": "Aprende cuándo usar a, an, the o ningún artículo, y cómo formar el plural.",
      "goal": "Al terminar podrás elegir entre a, an, the o ningún artículo, y formar plurales regulares e irregulares con seguridad.",
      "protected": true,
      "topics": {
        "aan": "A y an",
        "the": "The",
        "general": "A, an, the o ningún artículo",
        "plurales": "Plurales regulares",
        "irregulares": "Plurales irregulares"
      },
      "lessons": [
        {
          "id": "a-an",
          "n": 1,
          "minutes": 6,
          "topic": "aan",
          "title": "A y an",
          "summary": "Decir \"un\" o \"una\" y elegir entre a y an.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "the",
          "n": 2,
          "minutes": 6,
          "topic": "the",
          "title": "The: el, la, los y las",
          "summary": "Hablar de algo concreto: el, la, los y las.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "a-an-the-nada",
          "n": 3,
          "minutes": 7,
          "topic": "general",
          "title": "A, an, the o ningún artículo",
          "summary": "Elegir bien entre las tres opciones, incluida la de no poner artículo.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "plurales-regulares",
          "n": 4,
          "minutes": 7,
          "topic": "plurales",
          "title": "Plurales regulares",
          "summary": "Formar el plural con -s, -es y -ies, y los casos con -o y -f.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "plurales-irregulares",
          "n": 5,
          "minutes": 7,
          "topic": "irregulares",
          "title": "Plurales irregulares y repaso",
          "summary": "Los plurales que cambian de forma y un repaso de todo el curso.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "articulos-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-a1",
            "topic": "aan"
          },
          {
            "id": "x-a2",
            "topic": "aan"
          },
          {
            "id": "x-a3",
            "topic": "aan"
          },
          {
            "id": "x-a4",
            "topic": "aan"
          },
          {
            "id": "x-a5",
            "topic": "aan"
          },
          {
            "id": "x-a6",
            "topic": "aan"
          },
          {
            "id": "x-t1",
            "topic": "the"
          },
          {
            "id": "x-t2",
            "topic": "the"
          },
          {
            "id": "x-t3",
            "topic": "the"
          },
          {
            "id": "x-t4",
            "topic": "the"
          },
          {
            "id": "x-t5",
            "topic": "the"
          },
          {
            "id": "x-t6",
            "topic": "the"
          },
          {
            "id": "x-g1",
            "topic": "general"
          },
          {
            "id": "x-g2",
            "topic": "general"
          },
          {
            "id": "x-g3",
            "topic": "general"
          },
          {
            "id": "x-g4",
            "topic": "general"
          },
          {
            "id": "x-g5",
            "topic": "general"
          },
          {
            "id": "x-g6",
            "topic": "general"
          },
          {
            "id": "x-p1",
            "topic": "plurales"
          },
          {
            "id": "x-p2",
            "topic": "plurales"
          },
          {
            "id": "x-p3",
            "topic": "plurales"
          },
          {
            "id": "x-p4",
            "topic": "plurales"
          },
          {
            "id": "x-p5",
            "topic": "plurales"
          },
          {
            "id": "x-p6",
            "topic": "plurales"
          },
          {
            "id": "x-i1",
            "topic": "irregulares"
          },
          {
            "id": "x-i2",
            "topic": "irregulares"
          },
          {
            "id": "x-i3",
            "topic": "irregulares"
          },
          {
            "id": "x-i4",
            "topic": "irregulares"
          },
          {
            "id": "x-i5",
            "topic": "irregulares"
          },
          {
            "id": "x-i6",
            "topic": "irregulares"
          }
        ]
      }
    },

    // CURSO PROTEGIDO (Curso 4, OCULTO hasta que Leo lo autorice): solo esqueleto publico.
    'posesivos': {
      "id": "posesivos",
      "title": "Posesivos y demostrativos",
      "name": "Posesivos y demostrativos",
      "short": "My, your, this, that",
      "tagline": "Di de quién es algo y señala lo que está cerca o lejos: my, your, this, that, these y those.",
      "goal": "Al terminar podrás usar my, your, his, her, its, our y their, y señalar cosas con this, that, these y those en frases completas.",
      "protected": true,
      "topics": {
        "my": "My, your, his, her",
        "our": "Its, our, their",
        "this": "This y that",
        "plural": "These y those",
        "juntos": "Posesivos y demostrativos juntos"
      },
      "lessons": [
        {
          "id": "my-your-his-her",
          "n": 1,
          "minutes": 6,
          "topic": "my",
          "title": "My, your, his, her",
          "summary": "Decir de quién es algo: mi, tu, su de él y su de ella.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "its-our-their",
          "n": 2,
          "minutes": 6,
          "topic": "our",
          "title": "Its, our, their",
          "summary": "Hablar de cosas nuestras, de ellos y de animales, y no confundir its con it's.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "this-that",
          "n": 3,
          "minutes": 6,
          "topic": "this",
          "title": "This y that",
          "summary": "Señalar una cosa cerca (this) o lejos (that).",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "these-those",
          "n": 4,
          "minutes": 6,
          "topic": "plural",
          "title": "These y those",
          "summary": "Señalar varias cosas cerca (these) o lejos (those), con are.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "posesivos-y-demostrativos",
          "n": 5,
          "minutes": 7,
          "topic": "juntos",
          "title": "Posesivos y demostrativos juntos",
          "summary": "Armar frases completas como This is my book y Those are their bags.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "posesivos-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-m1",
            "topic": "my"
          },
          {
            "id": "x-m2",
            "topic": "my"
          },
          {
            "id": "x-m3",
            "topic": "my"
          },
          {
            "id": "x-m4",
            "topic": "my"
          },
          {
            "id": "x-m5",
            "topic": "my"
          },
          {
            "id": "x-m6",
            "topic": "my"
          },
          {
            "id": "x-o1",
            "topic": "our"
          },
          {
            "id": "x-o2",
            "topic": "our"
          },
          {
            "id": "x-o3",
            "topic": "our"
          },
          {
            "id": "x-o4",
            "topic": "our"
          },
          {
            "id": "x-o5",
            "topic": "our"
          },
          {
            "id": "x-o6",
            "topic": "our"
          },
          {
            "id": "x-t1",
            "topic": "this"
          },
          {
            "id": "x-t2",
            "topic": "this"
          },
          {
            "id": "x-t3",
            "topic": "this"
          },
          {
            "id": "x-t4",
            "topic": "this"
          },
          {
            "id": "x-t5",
            "topic": "this"
          },
          {
            "id": "x-t6",
            "topic": "this"
          },
          {
            "id": "x-p1",
            "topic": "plural"
          },
          {
            "id": "x-p2",
            "topic": "plural"
          },
          {
            "id": "x-p3",
            "topic": "plural"
          },
          {
            "id": "x-p4",
            "topic": "plural"
          },
          {
            "id": "x-p5",
            "topic": "plural"
          },
          {
            "id": "x-p6",
            "topic": "plural"
          },
          {
            "id": "x-j1",
            "topic": "juntos"
          },
          {
            "id": "x-j2",
            "topic": "juntos"
          },
          {
            "id": "x-j3",
            "topic": "juntos"
          },
          {
            "id": "x-j4",
            "topic": "juntos"
          },
          {
            "id": "x-j5",
            "topic": "juntos"
          },
          {
            "id": "x-j6",
            "topic": "juntos"
          }
        ]
      }
    },

    // CURSO PROTEGIDO (Curso 5, OCULTO hasta que Leo lo autorice): solo esqueleto publico.
    'there-is-are': {
      "id": "there-is-are",
      "title": "THERE IS / THERE ARE",
      "name": "There is / There are",
      "short": "Hay y no hay",
      "tagline": "Di qué hay y dónde está: there is, there are, there isn't, there aren't y las preguntas con is there y are there.",
      "goal": "Al terminar podrás decir qué hay en un lugar, decir qué no hay, preguntar si hay algo y contestar con respuestas cortas, usando in, on, under, next to, behind e in front of.",
      "protected": true,
      "topics": {
        "is": "There is",
        "are": "There are",
        "neg": "There isn't y there aren't",
        "preg": "Is there? Are there?",
        "juntos": "Hay y dónde está"
      },
      "lessons": [
        {
          "id": "there-is",
          "n": 1,
          "minutes": 6,
          "topic": "is",
          "title": "There is",
          "summary": "Decir que hay una cosa o algo que no se cuenta, y dónde está.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "there-are",
          "n": 2,
          "minutes": 6,
          "topic": "are",
          "title": "There are",
          "summary": "Decir que hay dos o más cosas, con el nombre en plural.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "there-isnt-arent",
          "n": 3,
          "minutes": 6,
          "topic": "neg",
          "title": "There isn't y there aren't",
          "summary": "Decir que no hay algo, con any, y no confundir isn't con aren't.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "is-there-are-there",
          "n": 4,
          "minutes": 7,
          "topic": "preg",
          "title": "Is there? Are there?",
          "summary": "Preguntar si hay algo, contestar corto y preguntar cuántos hay.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "there-is-are-lugares",
          "n": 5,
          "minutes": 7,
          "topic": "juntos",
          "title": "Hay y dónde está",
          "summary": "Usar there is y there are con in, on, under, next to, behind e in front of, y distinguirlos de it is y they are.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "there-is-are-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-i1",
            "topic": "is"
          },
          {
            "id": "x-i2",
            "topic": "is"
          },
          {
            "id": "x-i3",
            "topic": "is"
          },
          {
            "id": "x-i4",
            "topic": "is"
          },
          {
            "id": "x-i5",
            "topic": "is"
          },
          {
            "id": "x-i6",
            "topic": "is"
          },
          {
            "id": "x-a1",
            "topic": "are"
          },
          {
            "id": "x-a2",
            "topic": "are"
          },
          {
            "id": "x-a3",
            "topic": "are"
          },
          {
            "id": "x-a4",
            "topic": "are"
          },
          {
            "id": "x-a5",
            "topic": "are"
          },
          {
            "id": "x-a6",
            "topic": "are"
          },
          {
            "id": "x-n1",
            "topic": "neg"
          },
          {
            "id": "x-n2",
            "topic": "neg"
          },
          {
            "id": "x-n3",
            "topic": "neg"
          },
          {
            "id": "x-n4",
            "topic": "neg"
          },
          {
            "id": "x-n5",
            "topic": "neg"
          },
          {
            "id": "x-n6",
            "topic": "neg"
          },
          {
            "id": "x-p1",
            "topic": "preg"
          },
          {
            "id": "x-p2",
            "topic": "preg"
          },
          {
            "id": "x-p3",
            "topic": "preg"
          },
          {
            "id": "x-p4",
            "topic": "preg"
          },
          {
            "id": "x-p5",
            "topic": "preg"
          },
          {
            "id": "x-p6",
            "topic": "preg"
          },
          {
            "id": "x-j1",
            "topic": "juntos"
          },
          {
            "id": "x-j2",
            "topic": "juntos"
          },
          {
            "id": "x-j3",
            "topic": "juntos"
          },
          {
            "id": "x-j4",
            "topic": "juntos"
          },
          {
            "id": "x-j5",
            "topic": "juntos"
          },
          {
            "id": "x-j6",
            "topic": "juntos"
          }
        ]
      }
    },

    // CURSO PROTEGIDO (Curso 6, OCULTO hasta que Leo lo autorice): solo esqueleto publico.
    'can': {
      "id": "can",
      "title": "CAN / CAN'T",
      "name": "Can / Can't",
      "short": "Puedo y no puedo",
      "tagline": "Di lo que sabes y no sabes hacer, pregunta si alguien puede y pide permiso con can y can't.",
      "goal": "Al terminar podrás decir lo que puedes y no puedes hacer, preguntar si alguien puede, contestar con respuestas cortas y pedir permiso con Can I.",
      "protected": true,
      "topics": {
        "can": "Can: puedo, sé",
        "neg": "Can't y errores frecuentes",
        "preg": "Can en preguntas",
        "ask": "Can para pedir permiso",
        "juntos": "Todo con can"
      },
      "lessons": [
        {
          "id": "can-habilidad",
          "n": 1,
          "minutes": 6,
          "topic": "can",
          "title": "Can: puedo, sé",
          "summary": "Decir lo que puedes o sabes hacer, con el verbo sin cambios.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "cant-errores",
          "n": 2,
          "minutes": 6,
          "topic": "neg",
          "title": "Can't y errores frecuentes",
          "summary": "Decir lo que no puedes o no sabes hacer y evitar la s, el to y el ing.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "can-preguntas",
          "n": 3,
          "minutes": 6,
          "topic": "preg",
          "title": "Can en preguntas",
          "summary": "Preguntar si alguien puede y contestar con respuestas cortas.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "can-permiso",
          "n": 4,
          "minutes": 6,
          "topic": "ask",
          "title": "Can para pedir permiso",
          "summary": "Pedir permiso con Can I, darlo o negarlo y distinguirlo de la habilidad.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "can-repaso",
          "n": 5,
          "minutes": 7,
          "topic": "juntos",
          "title": "Todo con can",
          "summary": "Repasar can, can't, preguntas y permisos, y unirlos con but.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "can-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-c1",
            "topic": "can"
          },
          {
            "id": "x-c2",
            "topic": "can"
          },
          {
            "id": "x-c3",
            "topic": "can"
          },
          {
            "id": "x-c4",
            "topic": "can"
          },
          {
            "id": "x-c5",
            "topic": "can"
          },
          {
            "id": "x-c6",
            "topic": "can"
          },
          {
            "id": "x-n1",
            "topic": "neg"
          },
          {
            "id": "x-n2",
            "topic": "neg"
          },
          {
            "id": "x-n3",
            "topic": "neg"
          },
          {
            "id": "x-n4",
            "topic": "neg"
          },
          {
            "id": "x-n5",
            "topic": "neg"
          },
          {
            "id": "x-n6",
            "topic": "neg"
          },
          {
            "id": "x-p1",
            "topic": "preg"
          },
          {
            "id": "x-p2",
            "topic": "preg"
          },
          {
            "id": "x-p3",
            "topic": "preg"
          },
          {
            "id": "x-p4",
            "topic": "preg"
          },
          {
            "id": "x-p5",
            "topic": "preg"
          },
          {
            "id": "x-p6",
            "topic": "preg"
          },
          {
            "id": "x-a1",
            "topic": "ask"
          },
          {
            "id": "x-a2",
            "topic": "ask"
          },
          {
            "id": "x-a3",
            "topic": "ask"
          },
          {
            "id": "x-a4",
            "topic": "ask"
          },
          {
            "id": "x-a5",
            "topic": "ask"
          },
          {
            "id": "x-a6",
            "topic": "ask"
          },
          {
            "id": "x-j1",
            "topic": "juntos"
          },
          {
            "id": "x-j2",
            "topic": "juntos"
          },
          {
            "id": "x-j3",
            "topic": "juntos"
          },
          {
            "id": "x-j4",
            "topic": "juntos"
          },
          {
            "id": "x-j5",
            "topic": "juntos"
          },
          {
            "id": "x-j6",
            "topic": "juntos"
          }
        ]
      }
    },

    // CURSO PROTEGIDO (Curso 7, OCULTO hasta que Leo lo autorice): solo esqueleto publico.
    'presente-simple': {
      "id": "presente-simple",
      "title": "Presente simple",
      "name": "Presente simple",
      "short": "Lo que haces siempre",
      "tagline": "Habla de tus rutinas y de lo que haces siempre, y aprende cuándo el verbo lleva s, es o ies.",
      "goal": "Al terminar podrás hablar de tus rutinas, usar el verbo con I, you, we y they y con he, she e it, escribir bien la s, es e ies, y decir con qué frecuencia haces las cosas.",
      "protected": true,
      "topics": {
        "uso": "Qué es el presente simple",
        "base": "I, you, we y they",
        "tercera": "He, she, it: la s",
        "reglas": "Reglas de s, es e ies",
        "frec": "Frecuencia y repaso"
      },
      "lessons": [
        {
          "id": "presente-uso",
          "n": 1,
          "minutes": 6,
          "topic": "uso",
          "title": "Presente simple: lo que haces siempre",
          "summary": "Hablar de rutinas y hechos con el verbo sin cambios.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "presente-base",
          "n": 2,
          "minutes": 6,
          "topic": "base",
          "title": "I, you, we y they",
          "summary": "Decir lo que hacen yo, tú, nosotros y ellos sin agregar nada al verbo.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "presente-tercera",
          "n": 3,
          "minutes": 6,
          "topic": "tercera",
          "title": "He, she, it: la s",
          "summary": "Agregar la s al verbo con él, ella y eso.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "presente-reglas",
          "n": 4,
          "minutes": 7,
          "topic": "reglas",
          "title": "Reglas de s, es e ies",
          "summary": "Escribir bien watches, studies, goes y has.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "presente-frecuencia",
          "n": 5,
          "minutes": 7,
          "topic": "frec",
          "title": "Frecuencia y repaso",
          "summary": "Decir cuántas veces haces algo con always, usually, often, sometimes y never.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "presente-simple-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-u1",
            "topic": "uso"
          },
          {
            "id": "x-u2",
            "topic": "uso"
          },
          {
            "id": "x-u3",
            "topic": "uso"
          },
          {
            "id": "x-u4",
            "topic": "uso"
          },
          {
            "id": "x-u5",
            "topic": "uso"
          },
          {
            "id": "x-u6",
            "topic": "uso"
          },
          {
            "id": "x-b1",
            "topic": "base"
          },
          {
            "id": "x-b2",
            "topic": "base"
          },
          {
            "id": "x-b3",
            "topic": "base"
          },
          {
            "id": "x-b4",
            "topic": "base"
          },
          {
            "id": "x-b5",
            "topic": "base"
          },
          {
            "id": "x-b6",
            "topic": "base"
          },
          {
            "id": "x-t1",
            "topic": "tercera"
          },
          {
            "id": "x-t2",
            "topic": "tercera"
          },
          {
            "id": "x-t3",
            "topic": "tercera"
          },
          {
            "id": "x-t4",
            "topic": "tercera"
          },
          {
            "id": "x-t5",
            "topic": "tercera"
          },
          {
            "id": "x-t6",
            "topic": "tercera"
          },
          {
            "id": "x-r1",
            "topic": "reglas"
          },
          {
            "id": "x-r2",
            "topic": "reglas"
          },
          {
            "id": "x-r3",
            "topic": "reglas"
          },
          {
            "id": "x-r4",
            "topic": "reglas"
          },
          {
            "id": "x-r5",
            "topic": "reglas"
          },
          {
            "id": "x-r6",
            "topic": "reglas"
          },
          {
            "id": "x-f1",
            "topic": "frec"
          },
          {
            "id": "x-f2",
            "topic": "frec"
          },
          {
            "id": "x-f3",
            "topic": "frec"
          },
          {
            "id": "x-f4",
            "topic": "frec"
          },
          {
            "id": "x-f5",
            "topic": "frec"
          },
          {
            "id": "x-f6",
            "topic": "frec"
          }
        ]
      }
    },

    // CURSO PROTEGIDO (Curso 8, OCULTO hasta que Leo lo autorice): solo esqueleto publico.
    'do-does': {
      "id": "do-does",
      "title": "DO / DOES: preguntas y negaciones",
      "name": "DO / DOES",
      "short": "Preguntas y negaciones",
      "tagline": "Aprende a preguntar y a decir que no en presente simple con do, does, don't y doesn't.",
      "goal": "Al terminar podrás hacer preguntas con do y does, responder con respuestas cortas, decir que no con don't y doesn't, y evitar los errores más comunes como Does she works.",
      "protected": true,
      "topics": {
        "que": "Qué son do y does",
        "do": "Preguntas con do",
        "hes": "Preguntas con does",
        "neg": "Don't y doesn't",
        "rep": "Repaso y situaciones reales"
      },
      "lessons": [
        {
          "id": "dd-que",
          "n": 1,
          "minutes": 6,
          "topic": "que",
          "title": "¿Qué son do y does?",
          "summary": "Entender los ayudantes do y does y cuál va con cada persona.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "dd-do",
          "n": 2,
          "minutes": 7,
          "topic": "do",
          "title": "Preguntas con do",
          "summary": "Preguntar con I, you, we y they, y responder Yes, I do o No, I don't.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "dd-hes",
          "n": 3,
          "minutes": 7,
          "topic": "hes",
          "title": "Preguntas con does",
          "summary": "Preguntar con he, she e it, y entender por qué el verbo pierde la s.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "dd-neg",
          "n": 4,
          "minutes": 7,
          "topic": "neg",
          "title": "Negaciones con don't y doesn't",
          "summary": "Decir lo que no haces con don't y doesn't, sin errores comunes.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "dd-rep",
          "n": 5,
          "minutes": 7,
          "topic": "rep",
          "title": "Repaso y situaciones reales",
          "summary": "Mezclar preguntas, frases afirmativas y negaciones en situaciones de todos los días.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "do-does-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-q1",
            "topic": "que"
          },
          {
            "id": "x-q2",
            "topic": "que"
          },
          {
            "id": "x-q3",
            "topic": "que"
          },
          {
            "id": "x-q4",
            "topic": "que"
          },
          {
            "id": "x-q5",
            "topic": "que"
          },
          {
            "id": "x-q6",
            "topic": "que"
          },
          {
            "id": "x-d1",
            "topic": "do"
          },
          {
            "id": "x-d2",
            "topic": "do"
          },
          {
            "id": "x-d3",
            "topic": "do"
          },
          {
            "id": "x-d4",
            "topic": "do"
          },
          {
            "id": "x-d5",
            "topic": "do"
          },
          {
            "id": "x-d6",
            "topic": "do"
          },
          {
            "id": "x-h1",
            "topic": "hes"
          },
          {
            "id": "x-h2",
            "topic": "hes"
          },
          {
            "id": "x-h3",
            "topic": "hes"
          },
          {
            "id": "x-h4",
            "topic": "hes"
          },
          {
            "id": "x-h5",
            "topic": "hes"
          },
          {
            "id": "x-h6",
            "topic": "hes"
          },
          {
            "id": "x-n1",
            "topic": "neg"
          },
          {
            "id": "x-n2",
            "topic": "neg"
          },
          {
            "id": "x-n3",
            "topic": "neg"
          },
          {
            "id": "x-n4",
            "topic": "neg"
          },
          {
            "id": "x-n5",
            "topic": "neg"
          },
          {
            "id": "x-n6",
            "topic": "neg"
          },
          {
            "id": "x-r1",
            "topic": "rep"
          },
          {
            "id": "x-r2",
            "topic": "rep"
          },
          {
            "id": "x-r3",
            "topic": "rep"
          },
          {
            "id": "x-r4",
            "topic": "rep"
          },
          {
            "id": "x-r5",
            "topic": "rep"
          },
          {
            "id": "x-r6",
            "topic": "rep"
          }
        ]
      }
    },

    // CURSO PROTEGIDO (Curso 11, OCULTO hasta que Leo lo autorice): solo esqueleto publico.
    'in-on-at': {
      "id": "in-on-at",
      "title": "IN / ON / AT: lugar y tiempo",
      "name": "IN / ON / AT",
      "short": "Lugar y tiempo",
      "tagline": "Aprende a usar in, on y at para decir dónde están las cosas y cuándo pasan.",
      "goal": "Al terminar podrás elegir in, on o at para hablar de lugares y de tiempo, y evitar errores comunes como in Monday o in home.",
      "protected": true,
      "topics": {
        "que": "Qué son in, on y at",
        "lug": "Lugar",
        "tie": "Tiempo",
        "mez": "Mezcla y excepciones",
        "rep": "Repaso y situaciones reales"
      },
      "lessons": [
        {
          "id": "ioa-que",
          "n": 1,
          "minutes": 6,
          "topic": "que",
          "title": "¿Qué son in, on y at?",
          "summary": "Entender la idea de cada palabra: dentro, sobre y en un punto.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "ioa-lug",
          "n": 2,
          "minutes": 7,
          "topic": "lug",
          "title": "Lugar: in, on y at",
          "summary": "Decir dónde estás con cuartos, ciudades, calles, pisos, casa y trabajo.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "ioa-tie",
          "n": 3,
          "minutes": 7,
          "topic": "tie",
          "title": "Tiempo: in, on y at",
          "summary": "Decir cuándo pasa algo con meses, días, fechas y horas.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "ioa-mez",
          "n": 4,
          "minutes": 7,
          "topic": "mez",
          "title": "Mezcla y excepciones",
          "summary": "In the morning pero at night, on Monday morning, in the car pero on the plane.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "ioa-rep",
          "n": 5,
          "minutes": 7,
          "topic": "rep",
          "title": "Repaso y situaciones reales",
          "summary": "Mezclar lugar y tiempo en situaciones de todos los días.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "in-on-at-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-q1",
            "topic": "que"
          },
          {
            "id": "x-q2",
            "topic": "que"
          },
          {
            "id": "x-q3",
            "topic": "que"
          },
          {
            "id": "x-q4",
            "topic": "que"
          },
          {
            "id": "x-q5",
            "topic": "que"
          },
          {
            "id": "x-q6",
            "topic": "que"
          },
          {
            "id": "x-l1",
            "topic": "lug"
          },
          {
            "id": "x-l2",
            "topic": "lug"
          },
          {
            "id": "x-l3",
            "topic": "lug"
          },
          {
            "id": "x-l4",
            "topic": "lug"
          },
          {
            "id": "x-l5",
            "topic": "lug"
          },
          {
            "id": "x-l6",
            "topic": "lug"
          },
          {
            "id": "x-t1",
            "topic": "tie"
          },
          {
            "id": "x-t2",
            "topic": "tie"
          },
          {
            "id": "x-t3",
            "topic": "tie"
          },
          {
            "id": "x-t4",
            "topic": "tie"
          },
          {
            "id": "x-t5",
            "topic": "tie"
          },
          {
            "id": "x-t6",
            "topic": "tie"
          },
          {
            "id": "x-m1",
            "topic": "mez"
          },
          {
            "id": "x-m2",
            "topic": "mez"
          },
          {
            "id": "x-m3",
            "topic": "mez"
          },
          {
            "id": "x-m4",
            "topic": "mez"
          },
          {
            "id": "x-m5",
            "topic": "mez"
          },
          {
            "id": "x-m6",
            "topic": "mez"
          },
          {
            "id": "x-r1",
            "topic": "rep"
          },
          {
            "id": "x-r2",
            "topic": "rep"
          },
          {
            "id": "x-r3",
            "topic": "rep"
          },
          {
            "id": "x-r4",
            "topic": "rep"
          },
          {
            "id": "x-r5",
            "topic": "rep"
          },
          {
            "id": "x-r6",
            "topic": "rep"
          }
        ]
      }
    },

    // CURSO PROTEGIDO (Curso 9, OCULTO hasta que Leo lo autorice): solo esqueleto publico.
    'wh': {
      "id": "wh",
      "title": "WH-QUESTIONS: What, Where, When, Who, Why, How",
      "name": "WH-QUESTIONS",
      "short": "Preguntas con wh",
      "tagline": "Aprende a preguntar por información con what, where, when, who, why y how.",
      "goal": "Al terminar podrás hacer preguntas con what, where, who, when, why y how, usar is, are, do y does en el orden correcto y evitar errores como Where you live.",
      "protected": true,
      "topics": {
        "bas": "What, where y who",
        "tim": "When, why y how",
        "ser": "Wh con is y are",
        "aux": "Wh con do y does",
        "mix": "Repaso y situaciones reales"
      },
      "lessons": [
        {
          "id": "wh-bas",
          "n": 1,
          "minutes": 6,
          "topic": "bas",
          "title": "¿Qué son las preguntas con wh?",
          "summary": "Preguntar por una cosa, un lugar o una persona con what, where y who.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "wh-tim",
          "n": 2,
          "minutes": 7,
          "topic": "tim",
          "title": "When, why y how",
          "summary": "Preguntar cuándo, por qué y cómo, también la hora y la edad.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "wh-ser",
          "n": 3,
          "minutes": 7,
          "topic": "ser",
          "title": "Wh con is y are",
          "summary": "Preguntar con where is, what are, who is y how are, sin do ni does.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "wh-aux",
          "n": 4,
          "minutes": 7,
          "topic": "aux",
          "title": "Wh con do y does",
          "summary": "Preguntar con where do, what does y when do, con el verbo sin s.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "wh-mix",
          "n": 5,
          "minutes": 7,
          "topic": "mix",
          "title": "Repaso y situaciones reales",
          "summary": "Mezclar todas las preguntas en situaciones de todos los días.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "wh-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-b1",
            "topic": "bas"
          },
          {
            "id": "x-b2",
            "topic": "bas"
          },
          {
            "id": "x-b3",
            "topic": "bas"
          },
          {
            "id": "x-b4",
            "topic": "bas"
          },
          {
            "id": "x-b5",
            "topic": "bas"
          },
          {
            "id": "x-b6",
            "topic": "bas"
          },
          {
            "id": "x-t1",
            "topic": "tim"
          },
          {
            "id": "x-t2",
            "topic": "tim"
          },
          {
            "id": "x-t3",
            "topic": "tim"
          },
          {
            "id": "x-t4",
            "topic": "tim"
          },
          {
            "id": "x-t5",
            "topic": "tim"
          },
          {
            "id": "x-t6",
            "topic": "tim"
          },
          {
            "id": "x-s1",
            "topic": "ser"
          },
          {
            "id": "x-s2",
            "topic": "ser"
          },
          {
            "id": "x-s3",
            "topic": "ser"
          },
          {
            "id": "x-s4",
            "topic": "ser"
          },
          {
            "id": "x-s5",
            "topic": "ser"
          },
          {
            "id": "x-s6",
            "topic": "ser"
          },
          {
            "id": "x-a1",
            "topic": "aux"
          },
          {
            "id": "x-a2",
            "topic": "aux"
          },
          {
            "id": "x-a3",
            "topic": "aux"
          },
          {
            "id": "x-a4",
            "topic": "aux"
          },
          {
            "id": "x-a5",
            "topic": "aux"
          },
          {
            "id": "x-a6",
            "topic": "aux"
          },
          {
            "id": "x-m1",
            "topic": "mix"
          },
          {
            "id": "x-m2",
            "topic": "mix"
          },
          {
            "id": "x-m3",
            "topic": "mix"
          },
          {
            "id": "x-m4",
            "topic": "mix"
          },
          {
            "id": "x-m5",
            "topic": "mix"
          },
          {
            "id": "x-m6",
            "topic": "mix"
          }
        ]
      }
    },

    // CURSO PROTEGIDO (Curso 10, OCULTO hasta que Leo lo autorice): solo esqueleto publico.
    'presente-continuo': {
      "id": "presente-continuo",
      "title": "Presente continuo: lo que pasa ahora",
      "name": "Presente continuo",
      "short": "Lo que pasa ahora",
      "tagline": "Habla de lo que está pasando ahora mismo con am, is, are y el verbo con ing.",
      "goal": "Al terminar podrás decir lo que pasa ahora con am, is y are más el verbo con ing, escribir bien el ing, hacer negaciones con not, preguntar y responder, y saber cuándo usar el presente simple o el continuo.",
      "protected": true,
      "topics": {
        "ing": "Am, is, are + verbo con ing",
        "afi": "Frases afirmativas ahora",
        "neg": "Negaciones con not",
        "pre": "Preguntas y respuestas cortas",
        "vs": "Simple o continuo"
      },
      "lessons": [
        {
          "id": "pc-ing",
          "n": 1,
          "minutes": 7,
          "topic": "ing",
          "title": "Am, is, are + verbo con ing",
          "summary": "Formar el presente continuo y escribir bien el ing.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "pc-afi",
          "n": 2,
          "minutes": 7,
          "topic": "afi",
          "title": "Frases afirmativas: lo que pasa ahora",
          "summary": "Decir lo que pasa ahora con I, you, he, she, it, we y they, y usar las formas cortas.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "pc-neg",
          "n": 3,
          "minutes": 7,
          "topic": "neg",
          "title": "Negaciones: I'm not, isn't, aren't",
          "summary": "Decir lo que no pasa ahora con am not, isn't y aren't.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "pc-pre",
          "n": 4,
          "minutes": 7,
          "topic": "pre",
          "title": "Preguntas y respuestas cortas",
          "summary": "Preguntar con am, is y are, y responder Yes, I am o No, he isn't.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "pc-vs",
          "n": 5,
          "minutes": 7,
          "topic": "vs",
          "title": "Presente simple o presente continuo",
          "summary": "Elegir entre lo que haces siempre y lo que pasa ahora, y usarlo en situaciones reales.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "presente-continuo-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-i1",
            "topic": "ing"
          },
          {
            "id": "x-i2",
            "topic": "ing"
          },
          {
            "id": "x-i3",
            "topic": "ing"
          },
          {
            "id": "x-i4",
            "topic": "ing"
          },
          {
            "id": "x-i5",
            "topic": "ing"
          },
          {
            "id": "x-i6",
            "topic": "ing"
          },
          {
            "id": "x-a1",
            "topic": "afi"
          },
          {
            "id": "x-a2",
            "topic": "afi"
          },
          {
            "id": "x-a3",
            "topic": "afi"
          },
          {
            "id": "x-a4",
            "topic": "afi"
          },
          {
            "id": "x-a5",
            "topic": "afi"
          },
          {
            "id": "x-a6",
            "topic": "afi"
          },
          {
            "id": "x-n1",
            "topic": "neg"
          },
          {
            "id": "x-n2",
            "topic": "neg"
          },
          {
            "id": "x-n3",
            "topic": "neg"
          },
          {
            "id": "x-n4",
            "topic": "neg"
          },
          {
            "id": "x-n5",
            "topic": "neg"
          },
          {
            "id": "x-n6",
            "topic": "neg"
          },
          {
            "id": "x-p1",
            "topic": "pre"
          },
          {
            "id": "x-p2",
            "topic": "pre"
          },
          {
            "id": "x-p3",
            "topic": "pre"
          },
          {
            "id": "x-p4",
            "topic": "pre"
          },
          {
            "id": "x-p5",
            "topic": "pre"
          },
          {
            "id": "x-p6",
            "topic": "pre"
          },
          {
            "id": "x-v1",
            "topic": "vs"
          },
          {
            "id": "x-v2",
            "topic": "vs"
          },
          {
            "id": "x-v3",
            "topic": "vs"
          },
          {
            "id": "x-v4",
            "topic": "vs"
          },
          {
            "id": "x-v5",
            "topic": "vs"
          },
          {
            "id": "x-v6",
            "topic": "vs"
          }
        ]
      }
    },
    /* Curso 12 (Fase 8): BORRADOR construido, oculto y apagado. Contenido y evaluación solo en el servidor (privado). */
    'pasado-simple': {
      "id": "pasado-simple",
      "title": "Pasado simple: cuenta lo que pasó",
      "name": "Pasado simple",
      "gratis": true,
      "vocesLeo": 25,
      "ideal": "Ideal si ya tienes conocimientos básicos.",
      "short": "Lo que pasó",
      "tagline": "Cuenta lo que hiciste ayer, el fin de semana o hace años.",
      "goal": "Al terminar podrás usar was y were, escribir y pronunciar los verbos con -ed, usar los irregulares más frecuentes, negar y preguntar con did y contar una historia corta en orden.",
      "protected": true,
      "topics": {
        "ww": "Was y were",
        "ed": "Verbos regulares con -ed",
        "irr": "Verbos irregulares frecuentes",
        "did": "Didn't y preguntas con did",
        "vida": "Cuenta lo que hiciste"
      },
      "lessons": [
        {
          "id": "ps-ww",
          "n": 1,
          "minutes": 7,
          "topic": "ww",
          "title": "Was y were",
          "summary": "El pasado de am, is y are: decir dónde estabas y cómo estabas.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "ps-ed",
          "n": 2,
          "minutes": 7,
          "topic": "ed",
          "title": "Verbos regulares con -ed",
          "summary": "Agregar -ed, escribirlo bien y pronunciarlo.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "ps-irr",
          "n": 3,
          "minutes": 8,
          "topic": "irr",
          "title": "Verbos irregulares frecuentes",
          "summary": "Los 10 verbos que más vas a usar al contar algo.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "ps-did",
          "n": 4,
          "minutes": 8,
          "topic": "did",
          "title": "Didn't y preguntas con did",
          "summary": "Negar y preguntar en pasado: el verbo vuelve a su forma base.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "ps-vida",
          "n": 5,
          "minutes": 8,
          "topic": "vida",
          "title": "Cuenta lo que hiciste",
          "summary": "Contar tu día, ordenar la historia y preguntar por el fin de semana.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "pasado-simple-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-w1",
            "topic": "ww"
          },
          {
            "id": "x-w2",
            "topic": "ww"
          },
          {
            "id": "x-w3",
            "topic": "ww"
          },
          {
            "id": "x-w4",
            "topic": "ww"
          },
          {
            "id": "x-w5",
            "topic": "ww"
          },
          {
            "id": "x-w6",
            "topic": "ww"
          },
          {
            "id": "x-e1",
            "topic": "ed"
          },
          {
            "id": "x-e2",
            "topic": "ed"
          },
          {
            "id": "x-e3",
            "topic": "ed"
          },
          {
            "id": "x-e4",
            "topic": "ed"
          },
          {
            "id": "x-e5",
            "topic": "ed"
          },
          {
            "id": "x-e6",
            "topic": "ed"
          },
          {
            "id": "x-i1",
            "topic": "irr"
          },
          {
            "id": "x-i2",
            "topic": "irr"
          },
          {
            "id": "x-i3",
            "topic": "irr"
          },
          {
            "id": "x-i4",
            "topic": "irr"
          },
          {
            "id": "x-i5",
            "topic": "irr"
          },
          {
            "id": "x-i6",
            "topic": "irr"
          },
          {
            "id": "x-d1",
            "topic": "did"
          },
          {
            "id": "x-d2",
            "topic": "did"
          },
          {
            "id": "x-d3",
            "topic": "did"
          },
          {
            "id": "x-d4",
            "topic": "did"
          },
          {
            "id": "x-d5",
            "topic": "did"
          },
          {
            "id": "x-d6",
            "topic": "did"
          },
          {
            "id": "x-v1",
            "topic": "vida"
          },
          {
            "id": "x-v2",
            "topic": "vida"
          },
          {
            "id": "x-v3",
            "topic": "vida"
          },
          {
            "id": "x-v4",
            "topic": "vida"
          },
          {
            "id": "x-v5",
            "topic": "vida"
          },
          {
            "id": "x-v6",
            "topic": "vida"
          }
        ]
      }
    },
    /* Etapa 4: curso de MIEMBROS, APAGADO hasta que Leo lo apruebe (ruta soon + oculto, motor open:false, fila enabled=false).
       Contenido, audio y evaluacion solo en el servidor (privado). */
    'much-many': {
      "id": "much-many",
      "title": "MUCH / MANY: cuánto y cuántos",
      "name": "MUCH / MANY",
      "short": "Cantidades",
      "nivel": "A1-A2",
      "tagline": "Aprende a decir cuánto hay de algo y a preguntar cantidades y precios.",
      "goal": "Al terminar podrás distinguir lo que se cuenta de lo que no, usar much, many y a lot of sin errores, y preguntar con how much y how many, también por precios.",
      "protected": true,
      "topics": {
        "cont": "Contables e incontables",
        "mm": "Much y many",
        "lot": "A lot of",
        "how": "How much y how many",
        "rep": "Todo junto"
      },
      "lessons": [
        {
          "id": "mm-cont",
          "n": 1,
          "minutes": 6,
          "topic": "cont",
          "title": "Lo que se cuenta y lo que no",
          "summary": "Contables e incontables: one book, two books, pero water y money.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "mm-mm",
          "n": 2,
          "minutes": 7,
          "topic": "mm",
          "title": "Much y many",
          "summary": "Many con lo que se cuenta, much con lo que no, en preguntas y negaciones.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "mm-lot",
          "n": 3,
          "minutes": 7,
          "topic": "lot",
          "title": "A lot of",
          "summary": "La forma natural de decir mucho o muchos en frases afirmativas.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "mm-how",
          "n": 4,
          "minutes": 7,
          "topic": "how",
          "title": "How much y how many",
          "summary": "Preguntar cantidades y precios, y responder corto.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "mm-rep",
          "n": 5,
          "minutes": 8,
          "topic": "rep",
          "title": "Todo junto: compras, comida y tiempo",
          "summary": "Usar todo en situaciones reales: el supermercado, la cocina y tu semana.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "much-many-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-c1",
            "topic": "cont"
          },
          {
            "id": "x-c2",
            "topic": "cont"
          },
          {
            "id": "x-c3",
            "topic": "cont"
          },
          {
            "id": "x-c4",
            "topic": "cont"
          },
          {
            "id": "x-c5",
            "topic": "cont"
          },
          {
            "id": "x-c6",
            "topic": "cont"
          },
          {
            "id": "x-m1",
            "topic": "mm"
          },
          {
            "id": "x-m2",
            "topic": "mm"
          },
          {
            "id": "x-m3",
            "topic": "mm"
          },
          {
            "id": "x-m4",
            "topic": "mm"
          },
          {
            "id": "x-m5",
            "topic": "mm"
          },
          {
            "id": "x-m6",
            "topic": "mm"
          },
          {
            "id": "x-l1",
            "topic": "lot"
          },
          {
            "id": "x-l2",
            "topic": "lot"
          },
          {
            "id": "x-l3",
            "topic": "lot"
          },
          {
            "id": "x-l4",
            "topic": "lot"
          },
          {
            "id": "x-l5",
            "topic": "lot"
          },
          {
            "id": "x-l6",
            "topic": "lot"
          },
          {
            "id": "x-h1",
            "topic": "how"
          },
          {
            "id": "x-h2",
            "topic": "how"
          },
          {
            "id": "x-h3",
            "topic": "how"
          },
          {
            "id": "x-h4",
            "topic": "how"
          },
          {
            "id": "x-h5",
            "topic": "how"
          },
          {
            "id": "x-h6",
            "topic": "how"
          },
          {
            "id": "x-r1",
            "topic": "rep"
          },
          {
            "id": "x-r2",
            "topic": "rep"
          },
          {
            "id": "x-r3",
            "topic": "rep"
          },
          {
            "id": "x-r4",
            "topic": "rep"
          },
          {
            "id": "x-r5",
            "topic": "rep"
          },
          {
            "id": "x-r6",
            "topic": "rep"
          }
        ]
      }
    },
    /* Etapa 4: curso de MIEMBROS, APAGADO hasta que Leo lo apruebe (ruta soon + oculto, motor open:false, fila enabled=false).
       Contenido, audio y evaluacion solo en el servidor (privado). */
    'comparativos': {
      "id": "comparativos",
      "title": "Comparativos y superlativos: compara y elige",
      "name": "COMPARATIVOS Y SUPERLATIVOS",
      "short": "Comparar",
      "nivel": "A2",
      "tagline": "Aprende a comparar personas, lugares y cosas, y a decir cuál es el mejor.",
      "goal": "Al terminar podrás comparar dos cosas con -er y con more ... than, elegir la mejor de un grupo con the -est y the most, y usar bien better, best, worse y worst.",
      "protected": true,
      "topics": {
        "er": "Comparar con -er y than",
        "more": "More para palabras largas",
        "sup": "Superlativos: el más",
        "irr": "Good y bad: better, best, worse, worst",
        "todo": "Todo junto"
      },
      "lessons": [
        {
          "id": "cmp-er",
          "n": 1,
          "minutes": 6,
          "topic": "er",
          "title": "Comparar con -er y than",
          "summary": "Palabras cortas: tall, taller than. Y cómo se escribe -er.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "cmp-more",
          "n": 2,
          "minutes": 7,
          "topic": "more",
          "title": "More para palabras largas",
          "summary": "More expensive, more interesting: cuándo se usa more y cuándo -er.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "cmp-sup",
          "n": 3,
          "minutes": 7,
          "topic": "sup",
          "title": "Superlativos: el más",
          "summary": "The tallest, the most expensive: elegir el número uno de un grupo.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "cmp-irr",
          "n": 4,
          "minutes": 7,
          "topic": "irr",
          "title": "Good y bad: better, best, worse, worst",
          "summary": "Los irregulares que más se usan.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "cmp-todo",
          "n": 5,
          "minutes": 8,
          "topic": "todo",
          "title": "Todo junto: compara y elige",
          "summary": "Comparar dos cosas o elegir la mejor en situaciones reales.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "comparativos-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-e1",
            "topic": "er"
          },
          {
            "id": "x-e2",
            "topic": "er"
          },
          {
            "id": "x-e3",
            "topic": "er"
          },
          {
            "id": "x-e4",
            "topic": "er"
          },
          {
            "id": "x-e5",
            "topic": "er"
          },
          {
            "id": "x-e6",
            "topic": "er"
          },
          {
            "id": "x-m1",
            "topic": "more"
          },
          {
            "id": "x-m2",
            "topic": "more"
          },
          {
            "id": "x-m3",
            "topic": "more"
          },
          {
            "id": "x-m4",
            "topic": "more"
          },
          {
            "id": "x-m5",
            "topic": "more"
          },
          {
            "id": "x-m6",
            "topic": "more"
          },
          {
            "id": "x-s1",
            "topic": "sup"
          },
          {
            "id": "x-s2",
            "topic": "sup"
          },
          {
            "id": "x-s3",
            "topic": "sup"
          },
          {
            "id": "x-s4",
            "topic": "sup"
          },
          {
            "id": "x-s5",
            "topic": "sup"
          },
          {
            "id": "x-s6",
            "topic": "sup"
          },
          {
            "id": "x-i1",
            "topic": "irr"
          },
          {
            "id": "x-i2",
            "topic": "irr"
          },
          {
            "id": "x-i3",
            "topic": "irr"
          },
          {
            "id": "x-i4",
            "topic": "irr"
          },
          {
            "id": "x-i5",
            "topic": "irr"
          },
          {
            "id": "x-i6",
            "topic": "irr"
          },
          {
            "id": "x-t1",
            "topic": "todo"
          },
          {
            "id": "x-t2",
            "topic": "todo"
          },
          {
            "id": "x-t3",
            "topic": "todo"
          },
          {
            "id": "x-t4",
            "topic": "todo"
          },
          {
            "id": "x-t5",
            "topic": "todo"
          },
          {
            "id": "x-t6",
            "topic": "todo"
          }
        ]
      }
    },
    /* Etapa 5: curso de MIEMBROS, APAGADO hasta que Leo lo apruebe (ruta soon + oculto, motor open:false, fila enabled=false).
       Contenido, audio y evaluacion solo en el servidor (privado). */
    'futuro': {
      "id": "futuro",
      "title": "FUTURO: will y going to",
      "name": "FUTURO",
      "short": "Lo que viene",
      "nivel": "A2",
      "tagline": "Habla de tus planes, toma decisiones, haz promesas y di lo que va a pasar.",
      "goal": "Al terminar podrás usar will y going to sin errores de forma, decidir cuál de los dos usar en los casos claros, hacer preguntas y negaciones en futuro y contar tus planes.",
      "protected": true,
      "vocesLeo": 5,
      "topics": {
        "will": "Will + verbo",
        "dec": "Decisiones, ofertas y promesas",
        "go": "Going to: planes",
        "comp": "Will o going to",
        "rep": "Todo junto"
      },
      "lessons": [
        {
          "id": "fu-will",
          "n": 1,
          "minutes": 7,
          "topic": "will",
          "title": "Will + verbo",
          "summary": "Will antes del verbo, la forma corta ’ll, won’t y las preguntas con will.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "fu-dec",
          "n": 2,
          "minutes": 7,
          "topic": "dec",
          "title": "Decisiones, ofertas y promesas",
          "summary": "Will para decidir en el momento, ofrecer ayuda, prometer y pedir algo.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "fu-go",
          "n": 3,
          "minutes": 7,
          "topic": "go",
          "title": "Going to: planes",
          "summary": "Am, is o are + going to + verbo para los planes que ya decidiste.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "fu-comp",
          "n": 4,
          "minutes": 8,
          "topic": "comp",
          "title": "Will o going to",
          "summary": "Cuándo se usa cada uno: plan o decisión del momento, señal u opinión.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "fu-todo",
          "n": 5,
          "minutes": 8,
          "topic": "rep",
          "title": "Todo junto: habla de tu futuro",
          "summary": "Planes, decisiones, promesas y señales en conversaciones reales.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "futuro-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-w1",
            "topic": "will"
          },
          {
            "id": "x-w2",
            "topic": "will"
          },
          {
            "id": "x-w3",
            "topic": "will"
          },
          {
            "id": "x-w4",
            "topic": "will"
          },
          {
            "id": "x-w5",
            "topic": "will"
          },
          {
            "id": "x-w6",
            "topic": "will"
          },
          {
            "id": "x-d1",
            "topic": "dec"
          },
          {
            "id": "x-d2",
            "topic": "dec"
          },
          {
            "id": "x-d3",
            "topic": "dec"
          },
          {
            "id": "x-d4",
            "topic": "dec"
          },
          {
            "id": "x-d5",
            "topic": "dec"
          },
          {
            "id": "x-d6",
            "topic": "dec"
          },
          {
            "id": "x-g1",
            "topic": "go"
          },
          {
            "id": "x-g2",
            "topic": "go"
          },
          {
            "id": "x-g3",
            "topic": "go"
          },
          {
            "id": "x-g4",
            "topic": "go"
          },
          {
            "id": "x-g5",
            "topic": "go"
          },
          {
            "id": "x-g6",
            "topic": "go"
          },
          {
            "id": "x-c1",
            "topic": "comp"
          },
          {
            "id": "x-c2",
            "topic": "comp"
          },
          {
            "id": "x-c3",
            "topic": "comp"
          },
          {
            "id": "x-c4",
            "topic": "comp"
          },
          {
            "id": "x-c5",
            "topic": "comp"
          },
          {
            "id": "x-c6",
            "topic": "comp"
          },
          {
            "id": "x-r1",
            "topic": "rep"
          },
          {
            "id": "x-r2",
            "topic": "rep"
          },
          {
            "id": "x-r3",
            "topic": "rep"
          },
          {
            "id": "x-r4",
            "topic": "rep"
          },
          {
            "id": "x-r5",
            "topic": "rep"
          },
          {
            "id": "x-r6",
            "topic": "rep"
          }
        ]
      }
    },
    /* Etapa 5: curso de MIEMBROS, APAGADO hasta que Leo lo apruebe (ruta soon + oculto, motor open:false, fila enabled=false).
       Contenido, audio y evaluacion solo en el servidor (privado). */
    'should-must': {
      "id": "should-must",
      "title": "SHOULD, MUST y HAVE TO: consejos y obligaciones",
      "name": "SHOULD / MUST / HAVE TO",
      "short": "Consejos y reglas",
      "nivel": "A2",
      "tagline": "Da consejos, explica reglas y di lo que tienes que hacer y lo que no hace falta.",
      "goal": "Al terminar podrás dar y pedir consejos con should, explicar reglas con must y mustn’t, usar have to y has to en afirmativo, negativo y preguntas, y distinguir lo prohibido de lo que no es necesario.",
      "protected": true,
      "vocesLeo": 5,
      "topics": {
        "should": "Should: consejos",
        "must": "Must: reglas",
        "have": "Have to y has to",
        "neg": "Mustn't o don't have to",
        "rep": "Todo junto"
      },
      "lessons": [
        {
          "id": "sm-should",
          "n": 1,
          "minutes": 7,
          "topic": "should",
          "title": "Should: dar consejos",
          "summary": "Should y shouldn’t para aconsejar, y Should I...? para pedir un consejo.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "sm-must",
          "n": 2,
          "minutes": 7,
          "topic": "must",
          "title": "Must: reglas y obligaciones",
          "summary": "Must para reglas y obligaciones fuertes, y mustn’t para lo que está prohibido.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "sm-have",
          "n": 3,
          "minutes": 7,
          "topic": "have",
          "title": "Have to y has to",
          "summary": "Have to y has to según la persona, preguntas con do y does, y had to para el pasado.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "sm-neg",
          "n": 4,
          "minutes": 8,
          "topic": "neg",
          "title": "Mustn't o don't have to",
          "summary": "Dos negativos muy distintos: prohibido o no es necesario.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "sm-todo",
          "n": 5,
          "minutes": 8,
          "topic": "rep",
          "title": "Todo junto: consejos, reglas y obligaciones",
          "summary": "Elige la forma correcta en situaciones reales: en el médico, en el trabajo y en casa.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "should-must-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-s1",
            "topic": "should"
          },
          {
            "id": "x-s2",
            "topic": "should"
          },
          {
            "id": "x-s3",
            "topic": "should"
          },
          {
            "id": "x-s4",
            "topic": "should"
          },
          {
            "id": "x-s5",
            "topic": "should"
          },
          {
            "id": "x-s6",
            "topic": "should"
          },
          {
            "id": "x-m1",
            "topic": "must"
          },
          {
            "id": "x-m2",
            "topic": "must"
          },
          {
            "id": "x-m3",
            "topic": "must"
          },
          {
            "id": "x-m4",
            "topic": "must"
          },
          {
            "id": "x-m5",
            "topic": "must"
          },
          {
            "id": "x-m6",
            "topic": "must"
          },
          {
            "id": "x-h1",
            "topic": "have"
          },
          {
            "id": "x-h2",
            "topic": "have"
          },
          {
            "id": "x-h3",
            "topic": "have"
          },
          {
            "id": "x-h4",
            "topic": "have"
          },
          {
            "id": "x-h5",
            "topic": "have"
          },
          {
            "id": "x-h6",
            "topic": "have"
          },
          {
            "id": "x-n1",
            "topic": "neg"
          },
          {
            "id": "x-n2",
            "topic": "neg"
          },
          {
            "id": "x-n3",
            "topic": "neg"
          },
          {
            "id": "x-n4",
            "topic": "neg"
          },
          {
            "id": "x-n5",
            "topic": "neg"
          },
          {
            "id": "x-n6",
            "topic": "neg"
          },
          {
            "id": "x-r1",
            "topic": "rep"
          },
          {
            "id": "x-r2",
            "topic": "rep"
          },
          {
            "id": "x-r3",
            "topic": "rep"
          },
          {
            "id": "x-r4",
            "topic": "rep"
          },
          {
            "id": "x-r5",
            "topic": "rep"
          },
          {
            "id": "x-r6",
            "topic": "rep"
          }
        ]
      }
    },
    /* Etapa 5: curso de MIEMBROS, APAGADO hasta que Leo lo apruebe (ruta soon + oculto, motor open:false, fila enabled=false).
       Contenido, audio y evaluacion solo en el servidor (privado). */
    'pasado-continuo': {
      "id": "pasado-continuo",
      "title": "PASADO CONTINUO: lo que estaba pasando",
      "name": "PASADO CONTINUO",
      "short": "Lo que estaba pasando",
      "nivel": "A2",
      "tagline": "Cuenta lo que estaba pasando, describe una escena y di qué te interrumpió.",
      "goal": "Al terminar podrás formar el pasado continuo con was y were, negar y preguntar, hablar de un momento del pasado y combinarlo con el pasado simple usando when y while.",
      "protected": true,
      "vocesLeo": 5,
      "topics": {
        "form": "Was / were + -ing",
        "neg": "Negativo y preguntas",
        "mom": "Un momento del pasado",
        "wh": "When y while",
        "rep": "Todo junto"
      },
      "lessons": [
        {
          "id": "pc-form",
          "n": 1,
          "minutes": 7,
          "topic": "form",
          "title": "Was / were + -ing",
          "summary": "Was o were y el verbo con -ing para contar lo que estaba pasando.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "pc-neg",
          "n": 2,
          "minutes": 7,
          "topic": "neg",
          "title": "Negativo y preguntas",
          "summary": "Wasn’t, weren’t y las preguntas con was y were.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "pc-mom",
          "n": 3,
          "minutes": 7,
          "topic": "mom",
          "title": "Un momento del pasado",
          "summary": "A una hora exacta, toda la mañana y para describir una escena.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "pc-wh",
          "n": 4,
          "minutes": 8,
          "topic": "wh",
          "title": "When y while",
          "summary": "Una acción larga interrumpida por una corta, y dos acciones al mismo tiempo.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "pc-todo",
          "n": 5,
          "minutes": 8,
          "topic": "rep",
          "title": "Todo junto",
          "summary": "Contar una historia con el pasado continuo y el pasado simple.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "pasado-continuo-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-f1",
            "topic": "form"
          },
          {
            "id": "x-f2",
            "topic": "form"
          },
          {
            "id": "x-f3",
            "topic": "form"
          },
          {
            "id": "x-f4",
            "topic": "form"
          },
          {
            "id": "x-f5",
            "topic": "form"
          },
          {
            "id": "x-f6",
            "topic": "form"
          },
          {
            "id": "x-n1",
            "topic": "neg"
          },
          {
            "id": "x-n2",
            "topic": "neg"
          },
          {
            "id": "x-n3",
            "topic": "neg"
          },
          {
            "id": "x-n4",
            "topic": "neg"
          },
          {
            "id": "x-n5",
            "topic": "neg"
          },
          {
            "id": "x-n6",
            "topic": "neg"
          },
          {
            "id": "x-m1",
            "topic": "mom"
          },
          {
            "id": "x-m2",
            "topic": "mom"
          },
          {
            "id": "x-m3",
            "topic": "mom"
          },
          {
            "id": "x-m4",
            "topic": "mom"
          },
          {
            "id": "x-m5",
            "topic": "mom"
          },
          {
            "id": "x-m6",
            "topic": "mom"
          },
          {
            "id": "x-w1",
            "topic": "wh"
          },
          {
            "id": "x-w2",
            "topic": "wh"
          },
          {
            "id": "x-w3",
            "topic": "wh"
          },
          {
            "id": "x-w4",
            "topic": "wh"
          },
          {
            "id": "x-w5",
            "topic": "wh"
          },
          {
            "id": "x-w6",
            "topic": "wh"
          },
          {
            "id": "x-r1",
            "topic": "rep"
          },
          {
            "id": "x-r2",
            "topic": "rep"
          },
          {
            "id": "x-r3",
            "topic": "rep"
          },
          {
            "id": "x-r4",
            "topic": "rep"
          },
          {
            "id": "x-r5",
            "topic": "rep"
          },
          {
            "id": "x-r6",
            "topic": "rep"
          }
        ]
      }
    },
    /* Etapa 5: curso de MIEMBROS, APAGADO hasta que Leo lo apruebe (ruta soon + oculto, motor open:false, fila enabled=false).
       Contenido, audio y evaluacion solo en el servidor (privado). */
    'presente-perfecto': {
      "id": "presente-perfecto",
      "title": "PRESENTE PERFECTO: experiencias y cambios",
      "name": "PRESENTE PERFECTO",
      "short": "Experiencias y cambios",
      "nivel": "A2-B1",
      "tagline": "Habla de tus experiencias, de lo que acaba de pasar y de lo que empezó antes y sigue hoy.",
      "goal": "Al terminar podrás formar el presente perfecto con have y has y los participios más usados, hablar de experiencias con ever y never, usar just, already, yet, for y since, y saber cuándo va el pasado simple.",
      "protected": true,
      "vocesLeo": 5,
      "topics": {
        "form": "Have / has + participio",
        "ever": "Experiencias: ever y never",
        "just": "Just, already y yet",
        "since": "For y since",
        "past": "Perfecto o pasado simple"
      },
      "lessons": [
        {
          "id": "pp-form",
          "n": 1,
          "minutes": 8,
          "topic": "form",
          "title": "Have / has + participio",
          "summary": "Have o has y el participio: formas cortas, negativo y preguntas.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "pp-ever",
          "n": 2,
          "minutes": 7,
          "topic": "ever",
          "title": "Experiencias: ever y never",
          "summary": "Have you ever...?, never y la diferencia entre been y gone.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "pp-just",
          "n": 3,
          "minutes": 8,
          "topic": "just",
          "title": "Just, already y yet",
          "summary": "Lo que acaba de pasar, lo que ya pasó y lo que todavía no.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "pp-since",
          "n": 4,
          "minutes": 8,
          "topic": "since",
          "title": "For y since",
          "summary": "Cuánto tiempo lleva algo y desde cuándo; How long...?",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "pp-todo",
          "n": 5,
          "minutes": 8,
          "topic": "past",
          "title": "Perfecto o pasado simple",
          "summary": "Cuando dices cuándo pasó va el pasado simple; todo junto.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "presente-perfecto-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-f1",
            "topic": "form"
          },
          {
            "id": "x-f2",
            "topic": "form"
          },
          {
            "id": "x-f3",
            "topic": "form"
          },
          {
            "id": "x-f4",
            "topic": "form"
          },
          {
            "id": "x-f5",
            "topic": "form"
          },
          {
            "id": "x-f6",
            "topic": "form"
          },
          {
            "id": "x-e1",
            "topic": "ever"
          },
          {
            "id": "x-e2",
            "topic": "ever"
          },
          {
            "id": "x-e3",
            "topic": "ever"
          },
          {
            "id": "x-e4",
            "topic": "ever"
          },
          {
            "id": "x-e5",
            "topic": "ever"
          },
          {
            "id": "x-e6",
            "topic": "ever"
          },
          {
            "id": "x-j1",
            "topic": "just"
          },
          {
            "id": "x-j2",
            "topic": "just"
          },
          {
            "id": "x-j3",
            "topic": "just"
          },
          {
            "id": "x-j4",
            "topic": "just"
          },
          {
            "id": "x-j5",
            "topic": "just"
          },
          {
            "id": "x-j6",
            "topic": "just"
          },
          {
            "id": "x-s1",
            "topic": "since"
          },
          {
            "id": "x-s2",
            "topic": "since"
          },
          {
            "id": "x-s3",
            "topic": "since"
          },
          {
            "id": "x-s4",
            "topic": "since"
          },
          {
            "id": "x-s5",
            "topic": "since"
          },
          {
            "id": "x-s6",
            "topic": "since"
          },
          {
            "id": "x-p1",
            "topic": "past"
          },
          {
            "id": "x-p2",
            "topic": "past"
          },
          {
            "id": "x-p3",
            "topic": "past"
          },
          {
            "id": "x-p4",
            "topic": "past"
          },
          {
            "id": "x-p5",
            "topic": "past"
          },
          {
            "id": "x-p6",
            "topic": "past"
          }
        ]
      }
    },
    /* Etapa 5: curso de MIEMBROS, APAGADO hasta que Leo lo apruebe (ruta soon + oculto, motor open:false, fila enabled=false).
       Contenido, audio y evaluacion solo en el servidor (privado). */
    'condicionales': {
      "id": "condicionales",
      "title": "CONDICIONALES 0, 1 y 2: si pasa, si pasara",
      "name": "CONDICIONALES",
      "short": "Si pasa, si pasara",
      "nivel": "A2-B1",
      "tagline": "Habla de lo que siempre pasa, de lo que puede pasar y de lo que imaginas.",
      "goal": "Al terminar podrás usar el condicional cero para hechos y rutinas, el condicional 1 para algo posible, el condicional 2 para algo imaginario, elegir entre el 1 y el 2 según la situación y usar unless.",
      "protected": true,
      "vocesLeo": 5,
      "topics": {
        "zero": "Condicional cero",
        "first": "Condicional 1: algo posible",
        "second": "Condicional 2: algo imaginario",
        "choose": "Posible o imaginario",
        "rep": "Todo junto"
      },
      "lessons": [
        {
          "id": "cd-zero",
          "n": 1,
          "minutes": 7,
          "topic": "zero",
          "title": "Condicional cero",
          "summary": "If + presente para lo que siempre pasa: hechos, reglas y rutinas.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "cd-first",
          "n": 2,
          "minutes": 7,
          "topic": "first",
          "title": "Condicional 1: algo posible",
          "summary": "If + presente y will para algo que puede pasar en el futuro.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "cd-second",
          "n": 3,
          "minutes": 8,
          "topic": "second",
          "title": "Condicional 2: algo imaginario",
          "summary": "If + pasado y would para algo imaginario o poco probable.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "cd-choose",
          "n": 4,
          "minutes": 8,
          "topic": "choose",
          "title": "Posible o imaginario",
          "summary": "Elegir entre el condicional 1 y el 2, la posición de if y unless.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "cd-todo",
          "n": 5,
          "minutes": 8,
          "topic": "rep",
          "title": "Todo junto",
          "summary": "Los tres condicionales en conversaciones, en el trabajo y en tu propia frase.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "condicionales-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-z1",
            "topic": "zero"
          },
          {
            "id": "x-z2",
            "topic": "zero"
          },
          {
            "id": "x-z3",
            "topic": "zero"
          },
          {
            "id": "x-z4",
            "topic": "zero"
          },
          {
            "id": "x-z5",
            "topic": "zero"
          },
          {
            "id": "x-z6",
            "topic": "zero"
          },
          {
            "id": "x-f1",
            "topic": "first"
          },
          {
            "id": "x-f2",
            "topic": "first"
          },
          {
            "id": "x-f3",
            "topic": "first"
          },
          {
            "id": "x-f4",
            "topic": "first"
          },
          {
            "id": "x-f5",
            "topic": "first"
          },
          {
            "id": "x-f6",
            "topic": "first"
          },
          {
            "id": "x-s1",
            "topic": "second"
          },
          {
            "id": "x-s2",
            "topic": "second"
          },
          {
            "id": "x-s3",
            "topic": "second"
          },
          {
            "id": "x-s4",
            "topic": "second"
          },
          {
            "id": "x-s5",
            "topic": "second"
          },
          {
            "id": "x-s6",
            "topic": "second"
          },
          {
            "id": "x-c1",
            "topic": "choose"
          },
          {
            "id": "x-c2",
            "topic": "choose"
          },
          {
            "id": "x-c3",
            "topic": "choose"
          },
          {
            "id": "x-c4",
            "topic": "choose"
          },
          {
            "id": "x-c5",
            "topic": "choose"
          },
          {
            "id": "x-c6",
            "topic": "choose"
          },
          {
            "id": "x-r1",
            "topic": "rep"
          },
          {
            "id": "x-r2",
            "topic": "rep"
          },
          {
            "id": "x-r3",
            "topic": "rep"
          },
          {
            "id": "x-r4",
            "topic": "rep"
          },
          {
            "id": "x-r5",
            "topic": "rep"
          },
          {
            "id": "x-r6",
            "topic": "rep"
          }
        ]
      }
    },
    /* Etapa 5: curso de MIEMBROS, APAGADO hasta que Leo lo apruebe (ruta soon + oculto, motor open:false, fila enabled=false).
       Contenido, audio y evaluacion solo en el servidor (privado). */
    'used-to': {
      "id": "used-to",
      "title": "USED TO: lo que hacías antes",
      "name": "USED TO",
      "short": "Lo que hacías antes",
      "nivel": "A2",
      "tagline": "Cuenta lo que hacías antes y ya no, y di a qué ya estás acostumbrado.",
      "goal": "Al terminar podrás contar costumbres y situaciones del pasado con used to, negar y preguntar con use to, distinguirlo del pasado simple y no confundirlo con be used to y get used to.",
      "protected": true,
      "vocesLeo": 5,
      "topics": {
        "form": "Used to + verbo",
        "neg": "Negativo y preguntas",
        "past": "Used to o pasado simple",
        "be": "Be used to y get used to",
        "rep": "Todo junto"
      },
      "lessons": [
        {
          "id": "ut-form",
          "n": 1,
          "minutes": 7,
          "topic": "form",
          "title": "Used to + verbo",
          "summary": "Used to y el verbo para lo que hacías antes y ya no.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "ut-neg",
          "n": 2,
          "minutes": 7,
          "topic": "neg",
          "title": "Negativo y preguntas",
          "summary": "Didn’t use to, never used to y did you use to.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "ut-past",
          "n": 3,
          "minutes": 7,
          "topic": "past",
          "title": "Used to o pasado simple",
          "summary": "Used to para costumbres que ya no tienes; pasado simple para una sola vez.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "ut-be",
          "n": 4,
          "minutes": 8,
          "topic": "be",
          "title": "Be used to y get used to",
          "summary": "Estar acostumbrado y acostumbrarse: con un sustantivo o un verbo con -ing.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "ut-todo",
          "n": 5,
          "minutes": 8,
          "topic": "rep",
          "title": "Todo junto",
          "summary": "Used to, be used to y get used to en conversaciones, en el trabajo y en tu propia frase.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "used-to-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-f1",
            "topic": "form"
          },
          {
            "id": "x-f2",
            "topic": "form"
          },
          {
            "id": "x-f3",
            "topic": "form"
          },
          {
            "id": "x-f4",
            "topic": "form"
          },
          {
            "id": "x-f5",
            "topic": "form"
          },
          {
            "id": "x-f6",
            "topic": "form"
          },
          {
            "id": "x-n1",
            "topic": "neg"
          },
          {
            "id": "x-n2",
            "topic": "neg"
          },
          {
            "id": "x-n3",
            "topic": "neg"
          },
          {
            "id": "x-n4",
            "topic": "neg"
          },
          {
            "id": "x-n5",
            "topic": "neg"
          },
          {
            "id": "x-n6",
            "topic": "neg"
          },
          {
            "id": "x-p1",
            "topic": "past"
          },
          {
            "id": "x-p2",
            "topic": "past"
          },
          {
            "id": "x-p3",
            "topic": "past"
          },
          {
            "id": "x-p4",
            "topic": "past"
          },
          {
            "id": "x-p5",
            "topic": "past"
          },
          {
            "id": "x-p6",
            "topic": "past"
          },
          {
            "id": "x-b1",
            "topic": "be"
          },
          {
            "id": "x-b2",
            "topic": "be"
          },
          {
            "id": "x-b3",
            "topic": "be"
          },
          {
            "id": "x-b4",
            "topic": "be"
          },
          {
            "id": "x-b5",
            "topic": "be"
          },
          {
            "id": "x-b6",
            "topic": "be"
          },
          {
            "id": "x-r1",
            "topic": "rep"
          },
          {
            "id": "x-r2",
            "topic": "rep"
          },
          {
            "id": "x-r3",
            "topic": "rep"
          },
          {
            "id": "x-r4",
            "topic": "rep"
          },
          {
            "id": "x-r5",
            "topic": "rep"
          },
          {
            "id": "x-r6",
            "topic": "rep"
          }
        ]
      }
    },
    /* Etapa 5: curso de MIEMBROS, APAGADO hasta que Leo lo apruebe (ruta soon + oculto, motor open:false, fila enabled=false).
       Contenido, audio y evaluacion solo en el servidor (privado). */
    'voz-pasiva': {
      "id": "voz-pasiva",
      "title": "VOZ PASIVA: lo que se hace y lo que se hizo",
      "name": "VOZ PASIVA",
      "short": "Se hace, se hizo",
      "nivel": "B1",
      "tagline": "Di qué se hace o qué se hizo, aunque no sepas quién fue.",
      "goal": "Al terminar podrás usar la voz pasiva en presente y pasado, negar y preguntar, decidir cuándo decir quién lo hizo con by y reconocerla con will, can y has been.",
      "protected": true,
      "topics": {
        "form": "Be + participio en presente",
        "past": "Pasiva en pasado",
        "neg": "Negativo y preguntas",
        "by": "By, activa o pasiva",
        "rep": "Todo junto"
      },
      "lessons": [
        {
          "id": "vp-form",
          "n": 1,
          "minutes": 7,
          "topic": "form",
          "title": "Be + participio en presente",
          "summary": "Is made, are sold: lo que se hace siempre.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "vp-past",
          "n": 2,
          "minutes": 7,
          "topic": "past",
          "title": "La pasiva en pasado",
          "summary": "Was built, were sold: lo que se hizo.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "vp-neg",
          "n": 3,
          "minutes": 7,
          "topic": "neg",
          "title": "Negativo y preguntas",
          "summary": "Isn’t made, wasn’t sent y ¿was it sent?",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "vp-by",
          "n": 4,
          "minutes": 8,
          "topic": "by",
          "title": "By: ¿activa o pasiva?",
          "summary": "Cuándo decir quién lo hizo, cuándo no, y cómo decir «se habla español».",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "vp-todo",
          "n": 5,
          "minutes": 8,
          "topic": "rep",
          "title": "Todo junto",
          "summary": "Presente, pasado, will be, can be y un vistazo a has been.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "voz-pasiva-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-f1",
            "topic": "form"
          },
          {
            "id": "x-f2",
            "topic": "form"
          },
          {
            "id": "x-f3",
            "topic": "form"
          },
          {
            "id": "x-f4",
            "topic": "form"
          },
          {
            "id": "x-f5",
            "topic": "form"
          },
          {
            "id": "x-f6",
            "topic": "form"
          },
          {
            "id": "x-p1",
            "topic": "past"
          },
          {
            "id": "x-p2",
            "topic": "past"
          },
          {
            "id": "x-p3",
            "topic": "past"
          },
          {
            "id": "x-p4",
            "topic": "past"
          },
          {
            "id": "x-p5",
            "topic": "past"
          },
          {
            "id": "x-p6",
            "topic": "past"
          },
          {
            "id": "x-n1",
            "topic": "neg"
          },
          {
            "id": "x-n2",
            "topic": "neg"
          },
          {
            "id": "x-n3",
            "topic": "neg"
          },
          {
            "id": "x-n4",
            "topic": "neg"
          },
          {
            "id": "x-n5",
            "topic": "neg"
          },
          {
            "id": "x-n6",
            "topic": "neg"
          },
          {
            "id": "x-b1",
            "topic": "by"
          },
          {
            "id": "x-b2",
            "topic": "by"
          },
          {
            "id": "x-b3",
            "topic": "by"
          },
          {
            "id": "x-b4",
            "topic": "by"
          },
          {
            "id": "x-b5",
            "topic": "by"
          },
          {
            "id": "x-b6",
            "topic": "by"
          },
          {
            "id": "x-r1",
            "topic": "rep"
          },
          {
            "id": "x-r2",
            "topic": "rep"
          },
          {
            "id": "x-r3",
            "topic": "rep"
          },
          {
            "id": "x-r4",
            "topic": "rep"
          },
          {
            "id": "x-r5",
            "topic": "rep"
          },
          {
            "id": "x-r6",
            "topic": "rep"
          }
        ]
      }
    },
    /* Etapa 5: curso de MIEMBROS, APAGADO hasta que Leo lo apruebe (ruta soon + oculto, motor open:false, fila enabled=false).
       Contenido, audio y evaluacion solo en el servidor (privado). */
    'gerundio-infinitivo': {
      "id": "gerundio-infinitivo",
      "title": "Gerundio e infinitivo: -ing o to",
      "name": "Gerundio e infinitivo",
      "short": "Enjoy doing, want to do",
      "nivel": "B1",
      "tagline": "Elige bien entre -ing y to: enjoy cooking, want to cook, good at cooking.",
      "goal": "Al terminar podrás elegir entre -ing y to después de los verbos más comunes, usar -ing después de una preposición y como sujeto, decir para qué haces algo y pedir algo a otra persona con want him to call.",
      "protected": true,
      "topics": {
        "ing": "Verbos con -ing",
        "to": "Verbos con to",
        "prep": "-ing con preposición y como sujeto",
        "fin": "To para finalidad, adjetivos y personas",
        "rep": "Todo junto"
      },
      "lessons": [
        {
          "id": "ge-ing",
          "n": 1,
          "minutes": 7,
          "topic": "ing",
          "title": "Verbos con -ing",
          "summary": "Enjoy, finish, avoid, mind, keep, practice y suggest van con -ing.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "ge-to",
          "n": 2,
          "minutes": 7,
          "topic": "to",
          "title": "Verbos con to",
          "summary": "Want, need, decide, hope, plan, learn, promise y would like van con to.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "ge-prep",
          "n": 3,
          "minutes": 7,
          "topic": "prep",
          "title": "-ing con preposición y como sujeto",
          "summary": "Good at cooking, before leaving y Swimming is fun.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "ge-fin",
          "n": 4,
          "minutes": 8,
          "topic": "fin",
          "title": "Para qué, adjetivos y personas",
          "summary": "I came to help, easy to learn y want him to call.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "ge-todo",
          "n": 5,
          "minutes": 8,
          "topic": "rep",
          "title": "Todo junto",
          "summary": "Stop y remember, los verbos que aceptan los dos y tu propia frase.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "gerundio-infinitivo-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-i1",
            "topic": "ing"
          },
          {
            "id": "x-i2",
            "topic": "ing"
          },
          {
            "id": "x-i3",
            "topic": "ing"
          },
          {
            "id": "x-i4",
            "topic": "ing"
          },
          {
            "id": "x-i5",
            "topic": "ing"
          },
          {
            "id": "x-i6",
            "topic": "ing"
          },
          {
            "id": "x-t1",
            "topic": "to"
          },
          {
            "id": "x-t2",
            "topic": "to"
          },
          {
            "id": "x-t3",
            "topic": "to"
          },
          {
            "id": "x-t4",
            "topic": "to"
          },
          {
            "id": "x-t5",
            "topic": "to"
          },
          {
            "id": "x-t6",
            "topic": "to"
          },
          {
            "id": "x-p1",
            "topic": "prep"
          },
          {
            "id": "x-p2",
            "topic": "prep"
          },
          {
            "id": "x-p3",
            "topic": "prep"
          },
          {
            "id": "x-p4",
            "topic": "prep"
          },
          {
            "id": "x-p5",
            "topic": "prep"
          },
          {
            "id": "x-p6",
            "topic": "prep"
          },
          {
            "id": "x-f1",
            "topic": "fin"
          },
          {
            "id": "x-f2",
            "topic": "fin"
          },
          {
            "id": "x-f3",
            "topic": "fin"
          },
          {
            "id": "x-f4",
            "topic": "fin"
          },
          {
            "id": "x-f5",
            "topic": "fin"
          },
          {
            "id": "x-f6",
            "topic": "fin"
          },
          {
            "id": "x-r1",
            "topic": "rep"
          },
          {
            "id": "x-r2",
            "topic": "rep"
          },
          {
            "id": "x-r3",
            "topic": "rep"
          },
          {
            "id": "x-r4",
            "topic": "rep"
          },
          {
            "id": "x-r5",
            "topic": "rep"
          },
          {
            "id": "x-r6",
            "topic": "rep"
          }
        ]
      }
    },
    /* Etapa 5: curso de MIEMBROS, APAGADO hasta que Leo lo apruebe (ruta soon + oculto, motor open:false, fila enabled=false).
       Contenido, audio y evaluacion solo en el servidor (privado). */
    'phrasal-verbs': {
      "id": "phrasal-verbs",
      "title": "PHRASAL VERBS: verbos de dos palabras",
      "name": "PHRASAL VERBS",
      "short": "Verbos de dos palabras",
      "nivel": "B1",
      "tagline": "Entiende y usa los verbos de dos palabras que se oyen todos los días.",
      "goal": "Al terminar podrás usar phrasal verbs de rutina, casa, trabajo y viaje, saber cuáles se separan y poner it, them o me en el lugar correcto.",
      "protected": true,
      "topics": {
        "base": "Rutina, sin objeto",
        "sep": "Separables",
        "pron": "El pronombre en medio",
        "insep": "Inseparables",
        "rep": "Todo junto"
      },
      "lessons": [
        {
          "id": "pv-base",
          "n": 1,
          "minutes": 7,
          "topic": "base",
          "title": "Phrasal verbs de tu rutina",
          "summary": "Wake up, get up, sit down, go out y otros que no llevan objeto.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "pv-sep",
          "n": 2,
          "minutes": 7,
          "topic": "sep",
          "title": "Phrasal verbs separables",
          "summary": "Turn on, turn off, pick up, put on, take off, fill out y throw away.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "pv-pron",
          "n": 3,
          "minutes": 7,
          "topic": "pron",
          "title": "El pronombre va en medio",
          "summary": "Turn it off, pick me up, throw them away: nunca al final.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "pv-insep",
          "n": 4,
          "minutes": 8,
          "topic": "insep",
          "title": "Phrasal verbs inseparables",
          "summary": "Look for, look after, get on, get off, run into y get over: las dos palabras siempre juntas.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "pv-todo",
          "n": 5,
          "minutes": 8,
          "topic": "rep",
          "title": "Trabajo, viaje y todo junto",
          "summary": "Call back, find out, check in, check out, look forward to y run out of.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "phrasal-verbs-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-b1",
            "topic": "base"
          },
          {
            "id": "x-b2",
            "topic": "base"
          },
          {
            "id": "x-b3",
            "topic": "base"
          },
          {
            "id": "x-b4",
            "topic": "base"
          },
          {
            "id": "x-b5",
            "topic": "base"
          },
          {
            "id": "x-b6",
            "topic": "base"
          },
          {
            "id": "x-s1",
            "topic": "sep"
          },
          {
            "id": "x-s2",
            "topic": "sep"
          },
          {
            "id": "x-s3",
            "topic": "sep"
          },
          {
            "id": "x-s4",
            "topic": "sep"
          },
          {
            "id": "x-s5",
            "topic": "sep"
          },
          {
            "id": "x-s6",
            "topic": "sep"
          },
          {
            "id": "x-p1",
            "topic": "pron"
          },
          {
            "id": "x-p2",
            "topic": "pron"
          },
          {
            "id": "x-p3",
            "topic": "pron"
          },
          {
            "id": "x-p4",
            "topic": "pron"
          },
          {
            "id": "x-p5",
            "topic": "pron"
          },
          {
            "id": "x-p6",
            "topic": "pron"
          },
          {
            "id": "x-i1",
            "topic": "insep"
          },
          {
            "id": "x-i2",
            "topic": "insep"
          },
          {
            "id": "x-i3",
            "topic": "insep"
          },
          {
            "id": "x-i4",
            "topic": "insep"
          },
          {
            "id": "x-i5",
            "topic": "insep"
          },
          {
            "id": "x-i6",
            "topic": "insep"
          },
          {
            "id": "x-r1",
            "topic": "rep"
          },
          {
            "id": "x-r2",
            "topic": "rep"
          },
          {
            "id": "x-r3",
            "topic": "rep"
          },
          {
            "id": "x-r4",
            "topic": "rep"
          },
          {
            "id": "x-r5",
            "topic": "rep"
          },
          {
            "id": "x-r6",
            "topic": "rep"
          }
        ]
      }
    },
    /* Etapa 5: curso de MIEMBROS, APAGADO hasta que Leo lo apruebe (ruta soon + oculto, motor open:false, fila enabled=false).
       Contenido, audio y evaluacion solo en el servidor (privado). */
    'relativos': {
      "id": "relativos",
      "title": "WHO, WHICH Y THAT: une dos ideas en una frase",
      "name": "WHO, WHICH Y THAT",
      "short": "Une dos ideas en una frase",
      "nivel": "B1",
      "tagline": "Di de qué persona, cosa o lugar hablas, sin cortar la frase.",
      "goal": "Al terminar podrás unir ideas con who, which, that, where y whose, saber cuándo se puede omitir that y no repetir el pronombre.",
      "protected": true,
      "topics": {
        "people": "Who para personas",
        "things": "Which para cosas y animales",
        "omit": "That y cuándo omitirlo",
        "where": "Where y whose",
        "rep": "Todo junto"
      },
      "lessons": [
        {
          "id": "rl-people",
          "n": 1,
          "minutes": 7,
          "topic": "people",
          "title": "Who para personas",
          "summary": "Who une dos ideas cuando hablas de una persona.",
          "activityIds": [
            "l1-a1",
            "l1-a2",
            "l1-a3",
            "l1-a4",
            "l1-a5",
            "l1-a6",
            "l1-a7",
            "l1-a8"
          ]
        },
        {
          "id": "rl-things",
          "n": 2,
          "minutes": 7,
          "topic": "things",
          "title": "Which para cosas y animales",
          "summary": "Which une dos ideas cuando hablas de una cosa o un animal.",
          "activityIds": [
            "l2-a1",
            "l2-a2",
            "l2-a3",
            "l2-a4",
            "l2-a5",
            "l2-a6",
            "l2-a7",
            "l2-a8"
          ]
        },
        {
          "id": "rl-omit",
          "n": 3,
          "minutes": 8,
          "topic": "omit",
          "title": "That y cuándo omitirlo",
          "summary": "That sirve para personas y cosas, y a veces se puede quitar.",
          "activityIds": [
            "l3-a1",
            "l3-a2",
            "l3-a3",
            "l3-a4",
            "l3-a5",
            "l3-a6",
            "l3-a7",
            "l3-a8"
          ]
        },
        {
          "id": "rl-where",
          "n": 4,
          "minutes": 8,
          "topic": "where",
          "title": "Where y whose",
          "summary": "Where para el lugar donde pasa algo y whose para decir de quién es.",
          "activityIds": [
            "l4-a1",
            "l4-a2",
            "l4-a3",
            "l4-a4",
            "l4-a5",
            "l4-a6",
            "l4-a7",
            "l4-a8"
          ]
        },
        {
          "id": "rl-rep",
          "n": 5,
          "minutes": 8,
          "topic": "rep",
          "title": "Todo junto",
          "summary": "Elige la palabra correcta y no repitas el pronombre.",
          "activityIds": [
            "l5-a1",
            "l5-a2",
            "l5-a3",
            "l5-a4",
            "l5-a5",
            "l5-a6",
            "l5-a7",
            "l5-a8"
          ]
        }
      ],
      "exam": {
        "id": "relativos-final",
        "n": 6,
        "title": "Evaluación final (práctica)",
        "bank": [],
        "practiceIds": [
          {
            "id": "x-p1",
            "topic": "people"
          },
          {
            "id": "x-p2",
            "topic": "people"
          },
          {
            "id": "x-p3",
            "topic": "people"
          },
          {
            "id": "x-p4",
            "topic": "people"
          },
          {
            "id": "x-p5",
            "topic": "people"
          },
          {
            "id": "x-p6",
            "topic": "people"
          },
          {
            "id": "x-t1",
            "topic": "things"
          },
          {
            "id": "x-t2",
            "topic": "things"
          },
          {
            "id": "x-t3",
            "topic": "things"
          },
          {
            "id": "x-t4",
            "topic": "things"
          },
          {
            "id": "x-t5",
            "topic": "things"
          },
          {
            "id": "x-t6",
            "topic": "things"
          },
          {
            "id": "x-o1",
            "topic": "omit"
          },
          {
            "id": "x-o2",
            "topic": "omit"
          },
          {
            "id": "x-o3",
            "topic": "omit"
          },
          {
            "id": "x-o4",
            "topic": "omit"
          },
          {
            "id": "x-o5",
            "topic": "omit"
          },
          {
            "id": "x-o6",
            "topic": "omit"
          },
          {
            "id": "x-w1",
            "topic": "where"
          },
          {
            "id": "x-w2",
            "topic": "where"
          },
          {
            "id": "x-w3",
            "topic": "where"
          },
          {
            "id": "x-w4",
            "topic": "where"
          },
          {
            "id": "x-w5",
            "topic": "where"
          },
          {
            "id": "x-w6",
            "topic": "where"
          },
          {
            "id": "x-r1",
            "topic": "rep"
          },
          {
            "id": "x-r2",
            "topic": "rep"
          },
          {
            "id": "x-r3",
            "topic": "rep"
          },
          {
            "id": "x-r4",
            "topic": "rep"
          },
          {
            "id": "x-r5",
            "topic": "rep"
          },
          {
            "id": "x-r6",
            "topic": "rep"
          }
        ]
      }
    }
  }
};


/* ============================================================
   AUDIO: todas las frases en ingles que se pueden escuchar salen de aqui.
   Lo usan la pagina (para saber que boton mostrar), tools/generar_audios_academia.py (para crear los mp3)
   y la prueba (para comprobar que cada texto mostrado tiene su audio). Una sola fuente = el audio siempre
   corresponde al texto.
   Voces (Kokoro, local y gratis): f = af_heart (todas las frases), m = am_michael (solo el segundo hablante de un dialogo).
   Las grabaciones de Leo (screen.audio) se usan donde existan y se rotulan "Escuchar a Leo".
   ============================================================ */
function academiaSentence(item){
  if(item.say) return item.say;
  var clean = function(s){
    s = s.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
    return s.replace(/(^|[.!?]\s+)([a-z])/g, function(m, a, b){ return a + b.toUpperCase(); });   // una frase empieza con mayuscula
  };
  var isEn = function(s){ return /^[A-Za-z0-9'.,?!: _-]+$/.test(s) && !/^[A-B]: /.test(s); };
  if(item.type === 'choice'){
    if(item.q.indexOf('___') !== -1){ var f = clean(item.q.replace('___', item.options[item.answer])); return isEn(f) ? f : null; }
    var o = item.options[item.answer]; return isEn(o) && /[.?!]$/.test(o) ? o : null;
  }
  if(item.type === 'type'){
    if(item.source && item.source.indexOf('___') !== -1){ var g = clean(item.source.replace('___', item.show)); return isEn(g) ? g : null; }
    return item.source && /[.?!]$/.test(item.source) && /[.?!]$/.test(item.show) ? item.show : null;
  }
  if(item.type === 'order') return item.tokens.join(' ');
  if(item.type === 'error') return item.fix;
  return null;
}
function academiaAudioTexts(course){
  var out = {}, add = function(t, v){ if(t && !out[t]) out[t] = v || 'f'; };
  course.lessons.forEach(function(l){
    if(!l.screens) return;      // curso protegido sin hidratar: solo esqueleto
    l.screens.forEach(function(s){
      (s.listen || []).forEach(function(x){ if(typeof x === 'string') add(x, 'f'); else add(x.t, x.v); });
      (s.items || []).forEach(function(i){ add(i.en, 'f'); });
    });
    l.canSay.forEach(function(t){ add(t, 'f'); });
    l.activities.forEach(function(a){ add(academiaSentence(a), 'f'); });
  });
  return Object.keys(out).map(function(t){ return { t: t, v: out[t] }; });
}
