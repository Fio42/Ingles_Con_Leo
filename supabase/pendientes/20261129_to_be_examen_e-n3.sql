-- PENDIENTE DE AUTORIZACION (datos de la evaluacion oficial de TO BE en produccion). No se aplica sola.
-- Coherencia pedagogica (revision de los guiones, 2026-11-29): no ensenar que «amn't no existe»; solo que I'm not es la forma que usamos.
-- Cambia UNICAMENTE la explicacion (why) de la pregunta e-n3. No cambia la pregunta, las opciones ni la respuesta correcta.
-- Antes: «Con I el negativo es I'm not. Amn't no existe.»
update public.academia_exam_items
   set answer = jsonb_set(answer, '{why}', to_jsonb('Con I, la forma corta que usamos es I''m not.'::text))
 where course_id = 'to-be' and id = 'e-n3';
-- Reversion:
-- update public.academia_exam_items set answer = jsonb_set(answer, '{why}', to_jsonb('Con I el negativo es I''m not. Amn''t no existe.'::text)) where course_id = 'to-be' and id = 'e-n3';
