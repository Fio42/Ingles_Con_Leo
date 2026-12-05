-- 5 dic 2026 (ya aplicada en Supabase por Claude; este archivo es el registro).
-- Embudo REAL de cuentas por semana de registro (mismas personas, paso a paso). Solo conteos, ningun dato personal.
-- Complementa a Google Analytics, que da usuarios unicos por evento pero no el recorrido de las mismas personas.
create or replace view public.embudo_cuentas_semanal with (security_invoker = true) as
select date_trunc('week', created_at)::date as semana,
  count(*) as registros,
  count(*) filter (where free_first_exercise_at is not null or last_practice_at is not null or free_last_practice_at is not null) as practicaron,
  count(*) filter (where free_daily_limit_reached_at is not null) as llegaron_al_limite,
  count(*) filter (where checkout_started_at is not null) as abrieron_pago,
  count(*) filter (where is_member or member_since is not null) as miembros,
  count(*) filter (where origen is not null) as con_origen,
  count(*) filter (where origen->>'s' = 'facebook') as desde_facebook,
  count(*) filter (where origen->>'s' = 'google') as desde_google
from public.profiles
group by 1;
revoke all on public.embudo_cuentas_semanal from anon, authenticated, public;
comment on view public.embudo_cuentas_semanal is 'Embudo de cuentas por semana de registro (5 dic 2026). Solo service_role.';
