-- Academia Ingles con Leo: curso 12, Pasado simple: cuenta lo que pasó (Fase 8).
-- NO APLICADA EN PRODUCCION AL ESCRIBIR ESTO. El curso nace APAGADO (enabled=false) y NO se enciende sin autorizacion de Leo.
-- SOLO agrega una fila (curso APAGADO) a academia_courses, con la misma configuracion de evaluacion que los demas cursos de miembros:
-- 15 preguntas por intento (3 por tema, de un banco de 50), 80 % para aprobar, 3 intentos al dia. No crea tablas ni funciones,
-- no toca otros cursos ni datos de alumnos.
-- Despues hay que cargar el banco del examen y el contenido (privados, no estan en git): node tools/academia_seed_examen.js / academia_seed_contenido.js.
-- 30-nov (decisión de Leo): curso GRATIS para cuentas registradas, como TO BE (members_only = false). Apagado, no abre nada.
-- El contenido protegido y el audio privado se abren con 20261130130000_academia_pasado_simple_gratis.sql.
-- Solo cuando Leo lo autorice: update public.academia_courses set enabled = true where course_id = 'pasado-simple';
insert into public.academia_courses (course_id, title, enabled, members_only, pass_pct, exam_size, per_topic, max_attempts_day, engine_topic, demo_items)
values ('pasado-simple', 'Pasado simple: cuenta lo que pasó', false, false, 80, 15, 3, 3, 'Pasado simple con verbos regulares (-ed)', '{}')
on conflict (course_id) do nothing;
