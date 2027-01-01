# Estudio: errores gramaticales más comunes (22 dic 2026)

Datos del artículo articulo-errores-gramaticales-ingles.html. Solo totales agregados; ningún dato personal.

1. Consulta (solo lectura, Supabase): respuestas de progress_sessions (skills gramatica, errores, mixto, reto-diario, vocabulario, writing, listening)
   de perfiles en profiles_reales (sin cuentas de prueba), agrupadas por itemId: n, fallos y personas distintas.
   Total: 8.142 respuestas, 242 personas, 9 sep a 22 dic 2026.
2. analiza.js: une cada itemId con su ejercicio (academia_content, academia-data.js y data.js) y su tema.
3. patrones.js: agrupa ejercicios que evalúan el mismo punto y calcula % de respuestas incorrectas.
   Regla de inclusión: al menos 40 respuestas y 12 personas por grupo.
4. resultados-2026-12-22.json: el resultado usado en el artículo.

Para actualizar el estudio (por ejemplo cada 3 meses): repetir la consulta, correr los scripts, cambiar cifras y fecha en
tools/articulos/fuentes/articulo-errores-gramaticales-ingles.py y regenerar con nuevo_articulo.py.
Limitación: se guarda si la respuesta fue correcta, no qué opción equivocada se eligió.

## Corrección del 31 dic 2026
Dos ejercicios (ac:to-be:l1-a3 y ac:to-be:l4-a6) contaban en dos grupos. Ahora cuentan solo en plurales. Cambian: preguntas con to be, de 20,5 % (468) a 19,7 % (416), corregido en el artículo; formas am/is/are, de 10,4 % (837) a 5,6 % (747), no aparece en el artículo. El orden de los 10 no cambia. Personas: 47 y 112, iguales (recalculadas en la base).
