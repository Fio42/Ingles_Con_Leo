# Cómo funciona y cómo se mantiene Riso AI

Un solo motor para todas las cuentas. Visitantes y cuentas gratis nunca llaman a la IA (lo impide también el servidor: `riso_chat_reserve` responde `not_allowed` sin membresía). El panel de miembros (`riso/riso-academia.js`) pregunta primero a `LeoBotAPI.resolver` y solo va a la IA cuando el motor no tiene una respuesta segura.

## La conversación (`riso/riso-charla.js`)
Va encima de todo lo demás y nunca lo reemplaza: si no reconoce la pregunta, sigue el motor.
- Memoria corta de la pestaña (`memo` en `chatbot.js`): últimos temas, oraciones, ejemplos mostrados, práctica abierta y oficio del alumno. No se guarda ni se envía; se borra al reiniciar o cambiar de cuenta.
- Analiza una oración, la pasa a pasiva o a plural, dice qué tipo de palabra es, arma ejemplos con el oficio del alumno y parte dos dudas en dos respuestas.
- Riso no tiene ejercicios propios ni límites aparte (decisión de Leo, 22 dic 2026). Si alguien quiere practicar, `pidePractica` reconoce el tema y `practicarEnElSitio` (`chatbot.js`) lo lleva a los ejercicios, la clase y el curso que ya existen.
- Respuesta breve primero; el resto sale con «dime más».
- `otraForma` y `ajena`: si la primera lectura no sirve, prueba la pregunta dicha de otra manera; un trozo de clase que no habla de lo preguntado no se muestra.

## Orden de las capas (`responderMotor` en `chatbot.js`)
1. `riso-gramatica.js` `descifrar`: ortografía, sin tildes, mezclas de idiomas.
2. `riso-comprende.js` `seguridad`: se niega a dar respuestas de examen, cambiar progreso o membresías, mostrar datos o instrucciones internas.
3. `riso-comprende.js`: seguimientos («dame otro», «¿por qué la otra está mal?»), transformar frases, preguntas personales (solo con datos reales del perfil), comparar, conceptos y usos.
4. `riso-gramatica.js` `corregir`: corrige una frase o confirma que está bien solo si la entiende completa.
5. El motor anterior: `riso-tutor.js`, `riso-saber.js`, `riso-tiempos.js`, `riso-traductor.js`, mapa del sitio y soporte.
6. Sin certeza: el mensaje de límite (`noSe`) o, para miembros, la IA.

Cada capa nueva va dentro de `prueba()`: si falla o no carga, las demás siguen.

## Dónde se agrega cada cosa
| Falta | Archivo |
|---|---|
| Una regla que ya explica una clase o artículo | `riso/tutor/conceptos.js`, campo `sitio`: título exacto y archivo. El texto sale de `tutor/clases.js`; no se copia |
| Una regla nueva | Ficha aprobada por Leo y después `riso/tutor/conceptos.js`, campo `x` |
| Diferencia entre dos palabras o uso de una palabra | `riso/tutor/usos.js` (`DIF`, `USO`, `TEMA`, `LISTA`), solo con fichas aprobadas |
| Formas de un verbo, plurales, transformar o traducir frases | Se calculan: `riso-tiempos.js`, `riso-comprende.js`, `riso-traductor.js` |
| Traducción de una palabra o frase | `tools/tutor/vocabulario-*.js` y luego `node tools/tutor/generar_diccionario.js` |
| Un error que no corrige | `riso/riso-gramatica.js` (regla con su explicación) |
| Forma nueva de preguntar | `riso/riso-comprende.js` `entender` |
| Preguntas sobre precios, cuenta o app | nodos de `chatbot.js` |
| Curso, artículo o entrada del glosario | `node tools/riso/actualizar.js`: regenera todo, dice qué es nuevo y corre las pruebas |
| Otra forma de pedir lo mismo, un oficio o un ejercicio nuevo | `riso/riso-charla.js` |

Los archivos «Generado por…» no se editan a mano. `riso/riso-guia.js` y `riso/tutor/riso-tutor.js` tienen copia en el servidor: si cambian, correr `tools/riso/verificar-paridad.js` y desplegar `leo-ai`. Los demás no necesitan desplegar nada.

Las versiones (`RISO_V` y los `?v=`) las sube `tools/publicar.js`: no se cambian a mano.

## Fichas pendientes
Una explicación nueva no se sube al repositorio hasta que Leo la aprueba. Las pendientes están en la carpeta de Leo: `private/RISO_FICHAS_POR_APROBAR.md` (para leer) y `private/riso-pendiente/` (listas para agregar).

## Riso después de un error
En la práctica, invitados y cuentas gratis ven «Pregúntale a Riso por esta pregunta» debajo de la corrección (`risoAyudaErrorSinIA` en `app.js`). Usa `LeoBotAPI.explicarEjercicio`, sin IA. Eventos: `riso_ayuda_error_mostrada` y `riso_desde_error`.

## Pruebas antes de publicar
```
node tools/tests/riso-comprende.test.js      # estructura, conceptos, usos, perfiles y límites
node tools/tests/riso-charla.test.js         # práctica, pasiva, plural, fichas y memoria
node tools/tests/riso-gramatica.test.js      # 0 errores inventados en las frases correctas del sitio
node tools/tests/riso-rapido.js todas        # las 60 baterías; también --perfil gratis | miembro
node tools/tests/riso-rapido.js obligatoria53
node tools/tests/riso-rapido.js reservada52  # y ajena54, ajena55
node tools/tests/riso-cobertura.js           # temas del temario que todavía no sabe
node tools/tests/riso-miembro.e2e.js --bateria 51   # cuánta IA gasta un miembro (45 a 51)
node tools/tests/riso-rapido.js obligatoria58 # las diez preguntas del 22 dic y sus seguimientos
node tools/tests/riso-error-gratis.e2e.js    # el botón tras un error, sin IA
node tools/tests/riso-pantallas.e2e.js       # celular, computadora, claro, oscuro y fallos de red
```
Las baterías 52, 54, 55, 57 y 59 ya se usaron para corregir: sirven para detectar retrocesos, no para medir cuánto sabe Riso. Para medirlo hay que escribir preguntas nuevas y anotar la primera corrida, o usar las preguntas reales sin respuesta.

## Agregar conocimiento, en corto
1. Qué falta: bloque «5 RISO» de `tools/metricas/consultas.sql` (preguntas sin respuesta y comprobación de 0 IA sin membresía). Votos negativos y reportes: `tools/riso/mejora_semanal.sql`. El reporte del lunes ya trae lo mismo.
2. Probar cada pregunta con el motor actual. Las que ya responde bien se marcan `revisada`; las de otro tema se dejan.
3. ¿Ya lo explica una clase o un artículo? Se enlaza en `conceptos.js` (campo `sitio`). ¿Es una explicación nueva? Ficha para Leo y esperar su aprobación.
4. `node tools/riso/actualizar.js` (índices, novedades y pruebas rápidas). Sumar la pregunta, reescrita y nunca literal, a una batería.
5. `node tools/tests/riso-rapido.js todas --breve`: debe decir «Llamadas a IA: 0» y no bajar del total anterior (23 dic: 2.224 de 2.291).
6. `node tools/publicar.js` (simula) y `node tools/publicar.js publicar "qué cambia"`.
La práctica siempre es la del sitio: Riso no tiene ejercicios propios.
