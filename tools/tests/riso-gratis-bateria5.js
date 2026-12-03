/* Batería 5 «a ciegas» (3 dic 2026): escrita ANTES de correrla. Preguntas de alumno principiante, como las escribe
   la gente en el celular (sin tildes, con errores, a medias). Perfil: visitante.
   Cada línea: [pregunta, lo que debe aparecer en «destino|texto|botones»]. «^nose\|» = dijo con honestidad que no sabe. */
module.exports = [
  // Cosas de la casa y la vida diaria
  ['como se dice vaso', /glass/],
  ['como se dice cuchara', /spoon/],
  ['como se dice tenedor', /fork/],
  ['como se dice almohada', /pillow/],
  ['como se dice nevera', /fridge|refrigerator/],
  ['como se dice cobija', /blanket|^nose\|/],
  ['como se dice lavadora', /washing machine|washer/],
  ['como se dice escoba', /broom|^nose\|/],
  ['como se dice toalla', /towel/],
  ['como se dice sarten', /pan|^nose\|/],
  // Personas, trabajo, ciudad
  ['como se dice sobrino', /nephew/],
  ['como se dice suegra', /mother-in-law/],
  ['como se dice jefe', /boss/],
  ['como se dice enfermera', /nurse/],
  ['como se dice farmacia', /pharmacy|drugstore/],
  ['como se dice parada de bus', /bus stop/],
  ['como se dice renta', /rent/],
  // Verbos y expresiones
  ['como se dice despertarse', /wake up/],
  ['como se dice cansado', /tired/],
  ['como se dice tengo hambre', /hungry/],
  ['como se dice tengo frio', /cold/],
  ['como se dice de nada', /welcome/],
  ['como se dice mucho gusto', /nice to meet you|pleased/i],
  ['como se dice buen provecho', /enjoy|^nose\|/i],
  ['como se dice te quiero', /love you/],
  ['como se dice no entiendo', /understand/],
  ['como se dice puedes repetir', /repeat|again/],
  // Formas de preguntar raras
  ['vaso en ingles', /glass/],
  ['como es cuchara en ingles', /spoon/],
  ['q significa spoon', /cuchara/],
  ['traduce: tengo dos hermanos', /brothers|siblings|^nose\|/],
  ['ingles de almohada', /pillow|^nose\|/],
  // Gramática que preguntan los principiantes
  ['cuando uso do y cuando does', /does/i],
  ['diferencia entre a y an', /\ban\b/],
  ['cuando se usa is y cuando are', /are/],
  ['que es el verbo to be', /to be/i],
  ['como hago una pregunta en ingles', /pregunta|do|does/i],
  ['cuando uso in on at', /in|on|at/],
  ['diferencia entre much y many', /many/],
  ['cuando uso a little y a few', /few|little/],
  ['que es el presente continuo', /continuo|ing/i],
  ['como se forma el pasado', /pasado|ed/i],
  // Correcciones
  ['esta bien: he have a car', /has/],
  ['esta bien dicho she dont like', /doesn/],
  ['corrige: i am have 20 years', /years old|20/],
  ['is correct "yesterday i go to school"', /went/],
  // Pronunciación
  ['como se pronuncia water', /water|wó|guá|^nose\|/i],
  ['como se pronuncia the', /the|th/i],
  // Motivación y estudio
  ['por donde empiezo', /empieza|empezar|TO BE|nivel/i],
  ['soy principiante que hago', /empieza|empezar|TO BE|nivel|principiante/i],
  ['cuanto tiempo tardo en aprender ingles', /tiempo|meses|minutos|constancia/i],
  ['quiero hablar ingles rapido', /hablar|practica/i],
  // La academia
  ['cuantos ejercicios gratis hay al dia', /6|seis/],
  ['que incluye la membresia', /membres|incluye|cursos/i],
  ['el riso de miembros es diferente?', /miembro|IA|inteligencia|Riso/i],
  ['quien eres', /Riso/],
  ['quien es leo', /Leo/],
  ['tienen clases en vivo?', /clase|vivo|^nose\|/i],
  ['dan certificado?', /certific|insignia/i],
  // No debe inventar
  ['como se dice electroencefalograma', /^nose\|/],
  ['cuanto mide la torre eiffel', /^nose\||inglés|ingles/i]
];
