-- Mejora individual (15 dic 2026): compara a cada alumno consigo mismo, no promedios de meses con alumnos distintos.
-- Reutiliza progress_sessions (sin tablas nuevas). Solo servidor (informe semanal).
-- a) Ejercicios repetidos en días distintos: ¿lo que falló la primera vez lo acierta después?
-- b) Misma habilidad y nivel (40+ respuestas en 3+ días): 20 primeras contra 20 últimas.
create or replace view public.aprendizaje_alumno with (security_invoker = true) as
with r as (
  select s.user_id, s.skill, s.level, s.created_at, (x->>'itemId') item, (x->>'isCorrect')::boolean ok
  from public.progress_sessions s join public.profiles_reales p on p.id = s.user_id, jsonb_array_elements(s.results) x
  where x->>'isCorrect' in ('true','false')),
it as (
  select user_id, item, (array_agg(ok order by created_at))[1] primero, (array_agg(ok order by created_at desc))[1] ultimo
  from r group by 1, 2 having count(*) >= 2 and max(created_at)::date > min(created_at)::date),
ord as (select *, row_number() over (partition by user_id, skill, level order by created_at) i,
               count(*) over (partition by user_id, skill, level) n from r),
sl as (
  select user_id, avg(ok::int) filter (where i <= 20) ini, avg(ok::int) filter (where i > n - 20) fin
  from ord where n >= 40 group by user_id, skill, level having max(created_at)::date - min(created_at)::date >= 3)
select u.user_id,
  (select count(*) from it where it.user_id = u.user_id) repetidos,
  (select round(100.0 * avg(primero::int), 1) from it where it.user_id = u.user_id) pct_primera_vez,
  (select round(100.0 * avg(ultimo::int), 1) from it where it.user_id = u.user_id) pct_ultima_vez,
  (select count(*) filter (where not primero) from it where it.user_id = u.user_id) fallados,
  (select count(*) filter (where not primero and ultimo) from it where it.user_id = u.user_id) recuperados,
  (select round(100 * avg(ini), 1) from sl where sl.user_id = u.user_id) pct_inicio_nivel,
  (select round(100 * avg(fin), 1) from sl where sl.user_id = u.user_id) pct_reciente_nivel
from (select distinct user_id from r) u;
revoke all on public.aprendizaje_alumno from anon, authenticated;
