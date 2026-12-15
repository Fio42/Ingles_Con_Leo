-- Medición del avance real (15 dic 2026, APLICADA con execute_sql). Solo una vista de lectura para el servidor: nivel inicial
-- (test o elegido), nivel de práctica más usado, respuestas, % de acierto y evaluaciones de la Academia aprobadas, por alumno y mes.
-- Reutiliza progress_sessions, academia_exam_attempts y profiles. No es el nivel de experiencia (XP). Revertir: drop view.
create or replace view public.evolucion_alumnos_mensual with (security_invoker = true) as
with r as (
  select s.user_id, date_trunc('month', s.created_at at time zone 'America/Bogota')::date mes, s.level,
         (e.v->>'isCorrect')::boolean ok
  from public.progress_sessions s, jsonb_array_elements(s.results) e(v)
  where jsonb_typeof(e.v->'isCorrect') = 'boolean' and not public.es_cuenta_prueba(s.user_id)),
p as (
  select user_id, mes, count(*) respuestas, round(100.0 * count(*) filter (where ok) / count(*), 1) pct_acierto,
         mode() within group (order by level) nivel_practica
  from r group by 1, 2),
x as (
  select user_id, date_trunc('month', submitted_at at time zone 'America/Bogota')::date mes,
         count(*) filter (where passed) evaluaciones_aprobadas, round(avg(score_pct), 1) nota_media
  from public.academia_exam_attempts where submitted_at is not null and not public.es_cuenta_prueba(user_id) group by 1, 2)
select coalesce(p.user_id, x.user_id) user_id, coalesce(p.mes, x.mes) mes,
       pr.level nivel_inicial, pr.level_source fuente_nivel_inicial,
       p.nivel_practica, coalesce(p.respuestas, 0) respuestas, p.pct_acierto,
       coalesce(x.evaluaciones_aprobadas, 0) evaluaciones_aprobadas, x.nota_media
from p full join x on x.user_id = p.user_id and x.mes = p.mes
left join public.profiles pr on pr.id = coalesce(p.user_id, x.user_id);
revoke all on public.evolucion_alumnos_mensual from anon, authenticated;
