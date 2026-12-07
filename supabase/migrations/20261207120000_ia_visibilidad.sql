-- Visibilidad en asistentes de IA para el informe semanal (7 dic 2026). APLICADA en produccion el 7 dic 2026.
-- ia_visibilidad: citas semanales de Bing AI Performance (Copilot y socios), anotadas cada lunes desde Bing Webmaster Tools.
create table if not exists public.ia_visibilidad (
  id bigint generated always as identity primary key,
  desde date not null,
  hasta date not null,
  fuente text not null default 'bing_ai_performance',
  citas integer not null,
  paginas_citadas numeric,
  recomendacion jsonb,      -- consultas de recomendacion de la academia: [{consulta, citas, cuota}]
  nota text,
  creado timestamptz not null default now(),
  unique (fuente, desde, hasta)
);
alter table public.ia_visibilidad enable row level security;
revoke all on public.ia_visibilidad from anon, authenticated;

-- Resumen para el informe: llegadas desde asistentes de IA (origen guardado por origen.js) y ultimas semanas de citas.
create or replace function public.informe_ia()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with llegadas as (
    select coalesce(p.origen->>'s','') canal, p.id, p.is_member,
           greatest(p.last_practice_at, p.free_last_practice_at) is not null practico
    from profiles p
    where p.created_at > now() - interval '28 days'
      and coalesce(p.origen->>'s','') in ('chatgpt','perplexity','asistente-ia')
  )
  select jsonb_build_object(
    'llegadas_28d', coalesce((select jsonb_agg(jsonb_build_object('canal', canal, 'registros', n, 'practicaron', pr, 'miembros', m) order by n desc)
       from (select canal, count(*) n, count(*) filter (where practico) pr, count(*) filter (where is_member) m from llegadas group by canal) x), '[]'::jsonb),
    'citas', coalesce((select jsonb_agg(jsonb_build_object('desde', desde, 'hasta', hasta, 'citas', citas, 'paginas', paginas_citadas, 'recomendacion', recomendacion) order by desde desc)
       from (select * from ia_visibilidad order by desde desc limit 4) y), '[]'::jsonb)
  );
$$;
revoke all on function public.informe_ia() from public, anon, authenticated;
grant execute on function public.informe_ia() to service_role;
-- Datos de linea base (19 oct - 5 dic) cargados a mano el 7 dic desde Bing AI Performance.
