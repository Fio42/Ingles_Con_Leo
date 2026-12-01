-- Métricas semanales de adquisición y activación (SOLO LECTURA). Correr en Supabase (SQL editor o MCP).
-- Por semana de alta (lunes, hora UTC):
--   nuevas            cuentas creadas esa semana
--   actividad_24h     % que hizo su primera actividad (ejercicio de práctica, sesión guardada o curso de la academia) en sus primeras 24 h
--   volvio_d1_d7      % que tuvo actividad o visita entre el día 1 y el día 7 después de crear la cuenta (aproximado: la visita usa last_seen_at)
--   volvio_d7_plus    % con visita o actividad 7 días o más después de crear la cuenta (aproximado)
--   miembros          cuántas de esas cuentas son miembros hoy
-- Las semanas recientes todavía no tienen 7 días para «volver»: leerlas con cuidado.
with p as (
  select id, created_at, last_seen_at, is_member, free_first_exercise_at from profiles
), act as (
  select user_id, created_at as t from progress_sessions
  union all select user_id, coalesce(demo_started_at, updated_at) from academia_progress
  union all select id, free_first_exercise_at from profiles where free_first_exercise_at is not null
)
select to_char(date_trunc('week', p.created_at), 'YYYY-MM-DD') as semana,
  count(*) as nuevas,
  round(100.0 * count(*) filter (where exists (select 1 from act a where a.user_id = p.id and a.t < p.created_at + interval '24 hours')) / count(*), 0) as actividad_24h,
  round(100.0 * count(*) filter (where exists (select 1 from act a where a.user_id = p.id and a.t >= p.created_at + interval '1 day' and a.t < p.created_at + interval '8 days')
                                  or (p.last_seen_at >= p.created_at + interval '1 day')) / count(*), 0) as volvio_d1_d7,
  round(100.0 * count(*) filter (where p.last_seen_at >= p.created_at + interval '7 days'
                                  or exists (select 1 from act a where a.user_id = p.id and a.t >= p.created_at + interval '7 days')) / count(*), 0) as volvio_d7_plus,
  count(*) filter (where p.is_member) as miembros
from p
where p.created_at > now() - interval '10 weeks'
group by 1 order by 1 desc;
