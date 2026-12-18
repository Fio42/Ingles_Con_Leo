-- 18 dic 2026 (pedido de Leo): medir el uso real por plataforma: app de Android de Google Play, PWA instalada y navegador.
-- Sin tocar la academia: el sitio (pwa.js) anota UNA fila por alumno, día y plataforma; la actividad ya existente
-- (xp_movimientos: ejercicios, práctica, lecciones) se atribuye a la plataforma de ese día.
create table if not exists public.uso_plataforma (
  user_id uuid not null references auth.users(id) on delete cascade,
  dia date not null,
  plataforma text not null check (plataforma in ('android_app','pwa','web')),
  creado timestamptz not null default now(),
  primary key (user_id, dia, plataforma)
);
alter table public.uso_plataforma enable row level security;   -- sin políticas: solo se escribe por la función
revoke all on public.uso_plataforma from anon, authenticated;

-- El navegador manda su día local (el mismo criterio que xp_movimientos.dia); se acepta solo ±1 día del día de Bogotá.
create or replace function public.registrar_plataforma(p_plataforma text, p_dia date default null)
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); hoy date := (now() at time zone 'America/Bogota')::date; d date;
begin
  if u is null or p_plataforma not in ('android_app','pwa','web') then return false; end if;
  d := coalesce(p_dia, hoy);
  if d < hoy - 1 or d > hoy + 1 then d := hoy; end if;
  insert into public.uso_plataforma(user_id, dia, plataforma) values (u, d, p_plataforma) on conflict do nothing;
  return true;
end $$;
revoke all on function public.registrar_plataforma(text, date) from public, anon;
grant execute on function public.registrar_plataforma(text, date) to authenticated;

-- Informe (solo lectura, para el reporte semanal). Cuentas reales (profiles_reales). Un día con varias plataformas cuenta como «varias».
create or replace function public.informe_plataformas(p_desde date, p_hasta date)
returns jsonb language sql stable security definer set search_path to 'public' as $$
with uso as (
  select u.user_id, u.dia, case when count(distinct u.plataforma) > 1 then 'varias' else min(u.plataforma) end as plataforma
  from public.uso_plataforma u join public.profiles_reales r on r.id = u.user_id
  where u.dia between p_desde and p_hasta group by u.user_id, u.dia
),
act as (
  select x.user_id, x.dia,
         count(*) filter (where x.origen = 'ejercicios') as ejercicios,
         count(*) filter (where x.origen = 'practica') as practicas,
         count(*) filter (where x.origen = 'leccion') as lecciones
  from public.xp_movimientos x join public.profiles_reales r on r.id = x.user_id
  where x.dia between p_desde and p_hasta group by x.user_id, x.dia
),
dias as (
  select coalesce(u.user_id, a.user_id) as user_id, coalesce(u.dia, a.dia) as dia,
         coalesce(u.plataforma, 'sin_dato') as plataforma,
         coalesce(a.ejercicios,0) ejercicios, coalesce(a.practicas,0) practicas, coalesce(a.lecciones,0) lecciones
  from uso u full join act a on a.user_id = u.user_id and a.dia = u.dia
),
primera as (   -- primer día de cada alumno en cada plataforma (desde que existe la medición)
  select user_id, plataforma, min(dia) as d0 from public.uso_plataforma group by 1, 2
),
cohorte as (
  select p.plataforma, p.user_id, p.d0,
         exists (select 1 from public.uso_plataforma v where v.user_id = p.user_id and v.dia = p.d0 + 1)
           or exists (select 1 from public.xp_movimientos x where x.user_id = p.user_id and x.dia = p.d0 + 1) as d1,
         exists (select 1 from public.uso_plataforma v where v.user_id = p.user_id and v.dia = p.d0 + 7)
           or exists (select 1 from public.xp_movimientos x where x.user_id = p.user_id and x.dia = p.d0 + 7) as d7
  from primera p join public.profiles_reales r on r.id = p.user_id
  where p.d0 between p_desde and p_hasta
)
select jsonb_build_object(
  'desde', p_desde, 'hasta', p_hasta,
  'nota', 'usuarios = alumnos con cuenta; «varias» = el mismo día en más de una plataforma; «sin_dato» = actividad sin registro de plataforma (antes de la medición o páginas sin sesión)',
  'por_plataforma', coalesce((select jsonb_agg(t order by t.plataforma) from (
     select plataforma, count(distinct user_id) as usuarios_activos, count(*) as dias_usuario,
            sum(ejercicios) as ejercicios, sum(practicas) as practicas, sum(lecciones) as lecciones
     from dias group by plataforma) t), '[]'::jsonb),
  'por_dia', coalesce((select jsonb_agg(t order by t.dia, t.plataforma) from (
     select dia, plataforma, count(distinct user_id) as usuarios_activos, sum(ejercicios) as ejercicios, sum(lecciones) as lecciones
     from dias group by dia, plataforma) t), '[]'::jsonb),
  'retencion', coalesce((select jsonb_agg(t order by t.plataforma) from (
     select plataforma, count(*) as nuevos,
            count(*) filter (where d0 + 1 <= p_hasta) as elegibles_d1, count(*) filter (where d1 and d0 + 1 <= p_hasta) as volvieron_d1,
            count(*) filter (where d0 + 7 <= p_hasta) as elegibles_d7, count(*) filter (where d7 and d0 + 7 <= p_hasta) as volvieron_d7
     from cohorte group by plataforma) t), '[]'::jsonb)
) $$;
revoke all on function public.informe_plataformas(date, date) from public, anon, authenticated;
