-- 5 dic 2026 (bloque 8; ya aplicada en Supabase por Claude; este archivo es el registro).
-- Agrega al embudo semanal el regreso: cuentas que practicaron en 2 o mas dias distintos (mide el "segundo dia" del 4 dic).
create or replace view public.embudo_cuentas_semanal with (security_invoker = true) as
with dias as (select user_id, count(distinct date) as dias from public.progress_sessions group by user_id)
select date_trunc('week', p.created_at)::date as semana,
  count(*) as registros,
  count(*) filter (where p.free_first_exercise_at is not null or p.last_practice_at is not null or p.free_last_practice_at is not null) as practicaron,
  count(*) filter (where p.free_daily_limit_reached_at is not null) as llegaron_al_limite,
  count(*) filter (where p.checkout_started_at is not null) as abrieron_pago,
  count(*) filter (where p.is_member or p.member_since is not null) as miembros,
  count(*) filter (where p.origen is not null) as con_origen,
  count(*) filter (where p.origen->>'s' = 'facebook') as desde_facebook,
  count(*) filter (where p.origen->>'s' = 'google') as desde_google,
  count(*) filter (where coalesce(d.dias, 0) >= 2) as practicaron_2_dias_o_mas
from public.profiles p left join dias d on d.user_id = p.id
group by 1;
revoke all on public.embudo_cuentas_semanal from anon, authenticated, public;
comment on view public.embudo_cuentas_semanal is 'Embudo de cuentas por semana de registro (5 dic 2026; regreso agregado en bloque 8). Solo service_role.';
