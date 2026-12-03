# Pruebas retiradas (3 dic 2026)

`inicio-alumno.e2e.js` e `inicio-alumno-recorridos.e2e.js` probaban el Inicio ANTERIOR a la versión 2.0 (#dashAcademia,
#dashPracticar, .mobile-nav, la demo de TO BE). Ese Inicio sigue en miembros.html pero oculto: ningún alumno lo ve desde el
26 nov 2026, y la demo de TO BE se retiró el 29 nov (TO BE es gratis con cuenta). Sus fallos eran de elementos ocultos, no del sitio.

Las reemplaza `tools/tests/inicio-v2.e2e.js` (Inicio 2.0): primera clase, retomar curso, 8 anchos sin desbordes ni errores,
botones de 32 px o más, barra inferior con sus 5 destinos y sus recorridos, enlaces que existen y Riso AI visible.
Se guardan aquí por si algún día se quita el Inicio anterior de miembros.html y se quieren revisar.
