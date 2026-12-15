-- 15 dic 2026 · Métricas del reporte semanal con denominadores y tamaños de muestra (solo servidor; lo lee la tarea del lunes).
-- Separa tres cosas que no son lo mismo: EXPERIENCIA (XP ganada), CONSTANCIA (días activos) y DOMINIO (aciertos en ejercicios NUEVOS
-- para el alumno y exámenes). Los ejercicios REPETIDOS se informan aparte: subir ahí puede ser memoria, no dominio.
-- Cuentas reales (profiles_reales), sin miembros desde el día 0 en activación/retención de cuentas gratis. Hora de Bogotá.

-- 1) Aprendizaje individual: + dominio en ejercicios nuevos (primera vez que el alumno ve cada ejercicio, mismo tema y habilidad).
drop view if exists public.aprendizaje_alumno;
create view public.aprendizaje_alumno with (security_invoker = true) as
with r as (
  select s.user_id, s.skill, s.level, coalesce(s.topics->>0, s.level) tema, s.created_at, (x->>'itemId') item, (x->>'isCorrect')::boolean ok
  from public.progress_sessions s join public.profiles_reales p on p.id = s.user_id, jsonb_array_elements(s.results) x
  where x->>'isCorrect' in ('true','false') and s.skill not in ('check')),
it as (
  select user_id, item, (array_agg(ok order by created_at))[1] primero, (array_agg(ok order by created_at desc))[1] ultimo
  from r group by 1, 2 having count(*) >= 2 and max(created_at)::date > min(created_at)::date),
nuevo as (select distinct on (user_id, item) * from r where skill <> 'errores' order by user_id, item, created_at),
nt as (select nuevo.*, row_number() over (partition by user_id, skill, tema order by created_at) i, count(*) over (partition by user_id, skill, tema) n,
              max(created_at::date) over (partition by user_id, skill, tema) - min(created_at::date) over (partition by user_id, skill, tema) span from nuevo),
nu as (select user_id, avg(ok::int) filter (where i <= n / 2) ini, avg(ok::int) filter (where i > n / 2) fin from nt where n >= 8 and span >= 1 group by user_id, skill, tema)
select u.user_id,
  (select count(*) from it where it.user_id = u.user_id) repetidos,
  (select round(100.0 * avg(primero::int), 1) from it where it.user_id = u.user_id) pct_primera_vez,
  (select round(100.0 * avg(ultimo::int), 1) from it where it.user_id = u.user_id) pct_ultima_vez,
  (select count(*) filter (where not primero) from it where it.user_id = u.user_id) fallados,
  (select count(*) filter (where not primero and ultimo) from it where it.user_id = u.user_id) recuperados,
  (select count(*) from nu where nu.user_id = u.user_id) temas_nuevos,
  (select round(100 * avg(ini), 1) from nu where nu.user_id = u.user_id) pct_nuevos_inicio,
  (select round(100 * avg(fin), 1) from nu where nu.user_id = u.user_id) pct_nuevos_reciente
from (select distinct user_id from r) u;
revoke all on public.aprendizaje_alumno from anon, authenticated;

-- 2) Informe semanal: un JSON con cada métrica, su denominador (n) y su ventana.
create or replace function public.informe_metricas(p_desde date, p_hasta date) returns jsonb
language sql stable security definer set search_path = public as $$
with reg as (
  select p.id, p.created_at, (p.created_at at time zone 'America/Bogota')::date d0, p.is_member, p.member_since
  from profiles_reales p where not (p.is_member and p.member_since < p.created_at + interval '1 day')),
act as (select user_id, (created_at at time zone 'America/Bogota')::date d from progress_sessions
        union select user_id, dia from xp_movimientos
        union select user_id, (updated_at at time zone 'America/Bogota')::date from academia_progress),
sem as (select * from reg where d0 between p_desde and p_hasta),
c1 as (select * from reg where d0 between p_desde - 1 and p_hasta - 1 and d0 + 1 <= p_hasta),
c7 as (select * from reg where d0 between p_desde - 7 and p_hasta - 7),
c30 as (select * from reg where d0 between p_desde - 30 and p_hasta - 30),
activos as (select distinct user_id, d from act where d between p_desde and p_hasta),
ap as (select * from aprendizaje_alumno),
ex as (select e.*, row_number() over (partition by user_id, course_id order by submitted_at) k from academia_exam_attempts e join profiles_reales p on p.id = e.user_id where submitted_at is not null)
select jsonb_build_object(
  'ventana', jsonb_build_object('desde', p_desde, 'hasta', p_hasta),
  'activacion', jsonb_build_object(
    'registros', (select count(*) from sem),
    'practicaron_dia0', (select count(*) from sem where exists (select 1 from act a where a.user_id = sem.id and a.d between sem.d0 and sem.d0 + 1)),
    'nota', 'practicaron_dia0 / registros = activación (día del registro o el siguiente)'),
  'retencion', jsonb_build_object(
    'd1', jsonb_build_object('n', (select count(*) from c1), 'volvieron', (select count(*) from c1 where exists (select 1 from act a where a.user_id = c1.id and a.d = c1.d0 + 1))),
    'd7', jsonb_build_object('n', (select count(*) from c7), 'volvieron', (select count(*) from c7 where exists (select 1 from act a where a.user_id = c7.id and a.d between c7.d0 + 7 and c7.d0 + 13))),
    'd30', jsonb_build_object('n', (select count(*) from c30), 'volvieron', (select count(*) from c30 where exists (select 1 from act a where a.user_id = c30.id and a.d between c30.d0 + 28 and c30.d0 + 41))),
    'nota', 'cohortes por fecha de registro; d7 y d30 miran registros de hace 7 y 30 días'),
  'constancia', jsonb_build_object(
    'alumnos_activos', (select count(distinct user_id) from activos),
    'dias_activos_promedio', (select round(avg(n), 2) from (select count(*) n from activos group by user_id) z),
    'activos_3_dias_o_mas', (select count(*) from (select user_id from activos group by user_id having count(*) >= 3) z)),
  'experiencia', jsonb_build_object(
    'xp_total', (select coalesce(sum(xp), 0) from xp_movimientos where dia between p_desde and p_hasta),
    'alumnos_con_xp', (select count(distinct user_id) from xp_movimientos where dia between p_desde and p_hasta)),
  'aprendizaje', jsonb_build_object(
    'repetidos', jsonb_build_object('alumnos', (select count(*) from ap where repetidos > 0), 'fallados', (select coalesce(sum(fallados), 0) from ap), 'recuperados', (select coalesce(sum(recuperados), 0) from ap),
       'nota', 'acumulado; puede ser memoria del mismo ejercicio'),
    'nuevos', jsonb_build_object('alumnos', (select count(*) from ap where temas_nuevos > 0), 'pct_inicio', (select round(avg(pct_nuevos_inicio), 1) from ap where temas_nuevos > 0),
       'pct_reciente', (select round(avg(pct_nuevos_reciente), 1) from ap where temas_nuevos > 0), 'mejoran', (select count(*) from ap where pct_nuevos_reciente > pct_nuevos_inicio),
       'bajan', (select count(*) from ap where pct_nuevos_reciente < pct_nuevos_inicio), 'nota', 'acumulado; ejercicios que el alumno ve por primera vez = dominio'),
    'examenes_semana', jsonb_build_object('primeros_intentos', (select count(*) from ex where k = 1 and (submitted_at at time zone 'America/Bogota')::date between p_desde and p_hasta),
       'aprobados_primer_intento', (select count(*) from ex where k = 1 and passed and (submitted_at at time zone 'America/Bogota')::date between p_desde and p_hasta),
       'nota_media_primer_intento', (select round(avg(score_pct), 1) from ex where k = 1 and (submitted_at at time zone 'America/Bogota')::date between p_desde and p_hasta))),
  'conversion', jsonb_build_object(
    'nuevos_miembros_semana', (select count(*) from profiles_reales where is_member and (member_since at time zone 'America/Bogota')::date between p_desde and p_hasta),
    'cohorte_30d', jsonb_build_object('n', (select count(*) from c30), 'miembros', (select count(*) from c30 where is_member and member_since < created_at + interval '30 days')),
    'nota', 'cohorte_30d: registros de hace 30 días que pagaron dentro de sus primeros 30 días (no incluye pagos el día 0)'),
  'riso', public.riso_informe(p_desde, p_hasta)
);
$$;
revoke all on function public.informe_metricas(date, date) from public, anon, authenticated;
