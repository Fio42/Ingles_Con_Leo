-- 9 dic 2026 (decisión de Leo): las cuentas de prueba no cuentan en ningún informe ni estadística comercial.
-- Fuente única: tabla cuentas_prueba (marcadas a mano) + patrones de correo de prueba (los que ya usaba el informe semanal).
-- No borra cuentas ni datos: solo cambia qué filas leen los informes.
create table if not exists public.cuentas_prueba (
  user_id uuid primary key references auth.users(id) on delete cascade,
  motivo text not null,
  marcada_at timestamptz not null default now()
);
alter table public.cuentas_prueba enable row level security;
revoke all on public.cuentas_prueba from anon, authenticated;

create or replace function public.es_cuenta_prueba(p_user uuid) returns boolean
language sql stable security definer set search_path to public as $$
  select exists (select 1 from public.cuentas_prueba c where c.user_id = p_user)
      or exists (select 1 from public.profiles p where p.id = p_user and (p.email ilike '%inglesconleo%' or p.email ilike '%fiocc%' or p.email ilike '%+%' or p.email ilike '%@example.%'))
$$;
revoke execute on function public.es_cuenta_prueba(uuid) from public, anon, authenticated;

insert into public.cuentas_prueba (user_id, motivo)
select id, 'cuenta de prueba de Claude (octubre), membresía dada a mano' from public.profiles where email ilike 'claudeprueba@%'
on conflict (user_id) do nothing;

create or replace view public.profiles_reales as
  select p.* from public.profiles p where not public.es_cuenta_prueba(p.id);
revoke all on public.profiles_reales from anon, authenticated;

-- Los informes leen profiles_reales en lugar de profiles (mismas columnas y mismos permisos).
do $$
declare v text; d text;
begin
  foreach v in array array['embudo_cuentas_semanal','first_session_report','weekly_activation_report','activation_followup_report','oferta_personal_resultados','seguimientos_resultados','publicidad_resultados'] loop
    d := pg_get_viewdef(('public.' || v)::regclass, true);
    d := regexp_replace(d, '(FROM|JOIN) profiles (p|pr)\M', '\1 profiles_reales \2', 'g');
    execute 'create or replace view public.' || v || ' as ' || d;
  end loop;
end $$;
create or replace view public.pagos_rechazados_resultados as
 SELECT r.id, r.creado, r.tipo, r.causa, r.pais_tarjeta, r.correo_estado, r.enviado_at, p.member_since,
    p.member_since IS NOT NULL AND p.member_since > r.creado AS recuperado,
    CASE WHEN p.member_since > r.creado THEN p.member_since - r.creado ELSE NULL::interval END AS tiempo_a_pago
   FROM pagos_rechazados r
     LEFT JOIN profiles p ON p.id = r.user_id
  WHERE r.user_id IS NULL OR NOT public.es_cuenta_prueba(r.user_id);
