-- Experimento A/B «6 contra 12 ejercicios gratis al día» (15 dic 2026). PREPARADO Y APAGADO: no está aplicado.
-- Con activo = false (por defecto) limite_gratis() devuelve 6 para todos: el comportamiento es idéntico al actual.
-- Asignación: solo cuentas creadas DESPUÉS de «inicio», no de prueba, 50/50 por hash del id (persistente, sin tabla).
-- Revertir: tools/experimentos/revertir_limite_12.sql
create table if not exists public.experimento_limite_config (
  id boolean primary key default true check (id),
  activo boolean not null default false,
  inicio timestamptz,
  fin timestamptz,
  limite_b integer not null default 12 check (limite_b between 6 and 30)
);
insert into public.experimento_limite_config (id) values (true) on conflict (id) do nothing;
alter table public.experimento_limite_config enable row level security;
revoke all on public.experimento_limite_config from anon, authenticated;

-- Grupo del alumno: null si no participa; 'A' = 6 (control), 'B' = limite_b.
create or replace function public.limite_grupo(p_uid uuid) returns text
language sql stable security definer set search_path = public as $$
  select case when c.activo and c.inicio is not null and p.created_at >= c.inicio and (c.fin is null or p.created_at < c.fin)
                   and not public.es_cuenta_prueba(p.id)
              then case when (('x' || substr(md5(p.id::text || ':limite12'), 1, 8))::bit(32)::int & 1) = 1 then 'B' else 'A' end
         end
  from public.experimento_limite_config c, public.profiles p where c.id and p.id = p_uid;
$$;
create or replace function public.limite_gratis(p_uid uuid) returns integer
language sql stable security definer set search_path = public as $$
  select case when public.limite_grupo(p_uid) = 'B' then (select limite_b from public.experimento_limite_config where id)
              else public.academia_free_daily_limit() end;
$$;
revoke all on function public.limite_grupo(uuid) from public, anon, authenticated;
revoke all on function public.limite_gratis(uuid) from public, anon, authenticated;
-- Para el navegador: solo su propio límite (nunca el de otro).
create or replace function public.my_limite_gratis() returns integer
language sql stable security definer set search_path = public as $$ select case when auth.uid() is null then null else public.limite_gratis(auth.uid()) end $$;
revoke all on function public.my_limite_gratis() from public, anon;
grant execute on function public.my_limite_gratis() to authenticated;

-- Las 3 funciones que cuentan el límite pasan a usar el límite del alumno (6 mientras el experimento esté apagado).
do $$
declare d text;
begin
  d := pg_get_functiondef('public.academia_free_count(uuid,date,integer)'::regprocedure);
  if position('limite_gratis' in d) = 0 then
    if position('public.academia_free_daily_limit()' in d) = 0 then raise exception 'academia_free_count cambió'; end if;
    execute replace(d, 'public.academia_free_daily_limit()', 'public.limite_gratis(p_uid)');
  end if;
  d := pg_get_functiondef('public.free_count_bump(date)'::regprocedure);
  if position('limite_gratis' in d) = 0 then
    if position('public.academia_free_daily_limit()' in d) = 0 then raise exception 'free_count_bump cambió'; end if;
    execute replace(d, 'public.academia_free_daily_limit()', 'public.limite_gratis(uid)');
  end if;
  d := pg_get_functiondef('public.academia_access(text,date,integer)'::regprocedure);
  if position('limite_gratis' in d) = 0 then
    if position('lim int := public.academia_free_daily_limit();' in d) = 0 then raise exception 'academia_access cambió'; end if;
    execute replace(d, 'lim int := public.academia_free_daily_limit();', 'lim int := public.limite_gratis(auth.uid());');
  end if;
end $$;

-- Resultados por grupo (solo servidor). Días activos = libro de XP (práctica, lecciones, exámenes).
create or replace view public.experimento_limite_resultados with (security_invoker = true) as
with c as (
  select p.id, p.created_at, public.limite_grupo(p.id) grupo, p.is_member, p.member_since
  from public.profiles p where public.limite_grupo(p.id) is not null),
act as (select c.id, m.dia from c join public.xp_movimientos m on m.user_id = c.id group by 1, 2),
f as (
  select c.*, (c.created_at at time zone 'America/Bogota')::date d0,
    (select min(dia) from act a where a.id = c.id) d1,
    (select coalesce(sum(m.xp), 0) from public.xp_movimientos m where m.user_id = c.id and m.origen = 'ejercicios') ejercicios
  from c)
select grupo, count(*) cuentas,
  count(*) filter (where d1 is not null and d1 <= d0 + 1) activadas_24h,
  count(*) filter (where now() >= created_at + interval '2 days') eleg_d1,
  count(*) filter (where now() >= created_at + interval '2 days' and exists (select 1 from act a where a.id = f.id and a.dia = d0 + 1)) volvio_d1,
  count(*) filter (where now() >= created_at + interval '14 days') eleg_d7,
  count(*) filter (where now() >= created_at + interval '14 days' and exists (select 1 from act a where a.id = f.id and a.dia between d0 + 7 and d0 + 13)) volvio_d7,
  count(*) filter (where now() >= created_at + interval '28 days') eleg_d14,
  count(*) filter (where now() >= created_at + interval '28 days' and exists (select 1 from act a where a.id = f.id and a.dia between d0 + 14 and d0 + 27)) volvio_d14,
  count(*) filter (where now() >= created_at + interval '42 days') eleg_d30,
  count(*) filter (where now() >= created_at + interval '42 days' and exists (select 1 from act a where a.id = f.id and a.dia between d0 + 28 and d0 + 41)) volvio_d30,
  round(avg(ejercicios), 1) ejercicios_promedio,
  count(*) filter (where is_member and member_since < created_at + interval '30 days') miembros_30d
from f group by grupo;
revoke all on public.experimento_limite_resultados from anon, authenticated;
