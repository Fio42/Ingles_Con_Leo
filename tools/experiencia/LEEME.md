# Experiencia y Nivel de práctica

Diseño aprobado por Leo el 14 dic 2026. Rama `experiencia-niveles`. **Nada de esto está publicado ni aplicado en la base real.**

«Todo tu esfuerzo suma. Tu progreso nunca se pierde.»

## Piezas

| Archivo | Qué hace |
|---|---|
| `supabase/migrations/20261215000000_experiencia_niveles.sql` | Libro de movimientos (solo inserción, idempotente), contadores por día, saldo con nivel máximo, reglas v1, disparadores, carga histórica, resumen e importación de invitado. |
| `experiencia.js` | Solo muestra: avatar con nivel, Inicio, Perfil, Progreso, Academia, resumen al terminar («¡Subiste de nivel!» y +XP) e invitado. El objetivo («¡Estás a 28 XP del nivel 5!») va primero, con una acción directa cuando corresponde. Las cifras bajo la barra son las del nivel actual («12 de 40 XP del nivel 4»), igual que la barra. |
| `origen.js` (bloque final) | Carga `experiencia.js` solo en las páginas de la academia. |
| `supabase/functions/upgrade-nudge-emails/experiencia-email-core.mjs` + `index.ts` | Línea de experiencia en 6 correos existentes. Apagada hasta el secreto `EMAILS_XP=1`. Nunca en correos de pago ni en variantes de experimento. |

## Reglas v1 (por día, hora de Bogotá)

- Practicar: 10. Volver otro día: 10.
- Ejercicio respondido: 1, con tope de 20. Cada ejercicio cuenta una vez por día y vale lo mismo aciertes o falles.
- Bono de 6 ejercicios: 15. Es distinto de la meta diaria en minutos que eligen los miembros; esa meta no cambia ni da XP por sí sola.
- Lección nueva: 10, con tope de 3.
- Error corregido: 5, con tope de 6.
- Tema mejorado: 15, con tope de 2.
- Examen de curso aprobado: 40, una vez por curso.
- Respuestas muy rápidas (menos de 2 s de promedio) son una señal, no una prueba: solo se cuenta 1 ejercicio por cada 2 s de duración. Queda registrado en `xp_dia.rapidas` para revisar.
- Escala: hasta el nivel 30, umbral 5n(n-1); desde el 30, 300 por nivel. No hay nivel máximo.

## Garantías

- No hay movimientos negativos y el nivel mostrado es el mayor entre el nivel del total y el máximo guardado, así que nadie baja de nivel.
- Reprocesar o volver a cargar el historial no duplica nada, gracias a la clave única por alumno, origen e identificador.
- Invitado: la transferencia funciona aunque la cuenta pida confirmar el correo. Se acepta durante 7 días desde que se crea la cuenta y cada día de invitado se reconoce una sola vez, así que llamar de nuevo o desde otro navegador no duplica, y un día nuevo sí se suma. No repite bonos que la cuenta ya recibió ese día y tiene un tope total de 161 XP.
- Abrir la academia no suma: solo cuentan las lecciones terminadas por primera vez.
- El navegador no puede escribir experiencia (RLS y permisos). Las fechas fuera de la ventana creíble no suman: menos de 15 días atrás, nunca antes de la cuenta ni en el futuro.
- La carga histórica se usa una vez y después se cierra con `xp_cerrar_historial()`.
- Los disparadores nunca rompen el guardado original; si algo falla, queda un aviso y se recupera con `xp_reprocesar_usuario`.

## Publicación (solo con autorización de Leo), en este orden

1. Volver a correr `metricas_base.sql` (métricas de referencia por cohortes comparables) y guardar el resultado.
2. Aplicar la migración en Supabase.
3. Carga histórica por lotes, como servicio, hasta que `procesados = 0`:
   `select * from xp_cargar_historial(200, <ultimo>);`
4. `select xp_cerrar_historial();`
5. Publicar `experiencia.js` y `origen.js` (fases 1 y 2).
6. Fase 3: desplegar `upgrade-nudge-emails` y, solo después de la lectura de los experimentos de correo, poner el secreto `EMAILS_XP=1`.

## Pruebas

- Base local: `DATOS=<datos anonimizados>.sql tools/experiencia/correr_pruebas.sh` (Postgres 16 local, puerto 5499). Cubre contabilidad, topes, azar, repetición, historial inventado, idempotencia, permanencia, academia, invitado, privacidad y seguridad.
- Carga: `tools/experiencia/carga/*.sql` con pgbench sobre 1 millón de alumnos sintéticos.
- Pantallas: `tools/experiencia/pantallas/captura.js` e `invitado.js` (Playwright con nube falsa).
- Correos: `node tools/experiencia/prueba_correos.mjs`.
