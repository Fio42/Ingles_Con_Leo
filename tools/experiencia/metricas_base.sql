-- Métricas de referencia por cohortes semanales comparables (solo lectura). Volver a correr justo antes del lanzamiento
-- y otra vez 6 y 9 semanas después. Cada métrica solo usa cohortes que ya tuvieron el tiempo completo para medirla.
-- Actividad = cualquier sesión de práctica o lección guardada (progress_sessions). Días en hora de Bogotá.
with c as (
  select id, (created_at at time zone 'America/Bogota')::date d0, created_at,
         date_trunc('week', (created_at at time zone 'America/Bogota')::date)::date semana
    from profiles_reales where created_at >= '2026-10-07'),
a as (select user_id, (created_at at time zone 'America/Bogota')::date d from progress_sessions group by 1, 2),
m as (select c.*,
   exists(select 1 from a where a.user_id = c.id and a.d = c.d0) act,
   exists(select 1 from a where a.user_id = c.id and a.d = c.d0 + 1) d1,
   exists(select 1 from a where a.user_id = c.id and a.d between c.d0 + 7 and c.d0 + 13) d7,
   exists(select 1 from a where a.user_id = c.id and a.d between c.d0 + 28 and c.d0 + 34) d30,
   (select count(*) from a where a.user_id = c.id and a.d between c.d0 and c.d0 + 13) dias14,
   exists(select 1 from profiles p where p.id = c.id and p.member_since > c.created_at and p.member_since <= c.created_at + interval '30 days') miembro30
  from c)
select semana, count(*) cuentas,
  round(100.0 * avg(act::int), 0) activacion_pct,
  case when max(d0) <= current_date - 2  then round(100.0 * avg(d1::int), 0) end d1_pct,
  case when max(d0) <= current_date - 14 then round(100.0 * avg(d7::int), 0) end d7_pct,
  case when max(d0) <= current_date - 35 then round(100.0 * avg(d30::int), 0) end d30_pct,
  case when max(d0) <= current_date - 14 then round(avg(dias14), 2) end dias_activos_14d,
  case when max(d0) <= current_date - 31 then round(100.0 * avg(miembro30::int), 0) end miembros_30d_pct
from m group by semana order by semana;
