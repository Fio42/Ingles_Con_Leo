-- origen.js (12 dic) guarda un nombre por asistente (gemini, copilot, claude...) en vez de «asistente-ia».
-- informe_ia() solo contaba chatgpt, perplexity y asistente-ia: se amplía la lista (se conserva asistente-ia para registros viejos).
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
      and coalesce(p.origen->>'s','') in ('chatgpt','perplexity','gemini','copilot','claude','deepseek','grok','meta-ai','asistente-ia')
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
