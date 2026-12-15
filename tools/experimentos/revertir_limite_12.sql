-- Revierte el experimento 6 contra 12: vuelve a poner el límite fijo en las 3 funciones y borra lo creado.
do $$
declare d text;
begin
  d := pg_get_functiondef('public.academia_free_count(uuid,date,integer)'::regprocedure);
  execute replace(d, 'public.limite_gratis(p_uid)', 'public.academia_free_daily_limit()');
  d := pg_get_functiondef('public.free_count_bump(date)'::regprocedure);
  execute replace(d, 'public.limite_gratis(uid)', 'public.academia_free_daily_limit()');
  d := pg_get_functiondef('public.academia_access(text,date,integer)'::regprocedure);
  execute replace(d, 'lim int := public.limite_gratis(auth.uid());', 'lim int := public.academia_free_daily_limit();');
end $$;
drop view if exists public.experimento_limite_resultados;
drop function if exists public.my_limite_gratis();
drop function if exists public.limite_gratis(uuid);
drop function if exists public.limite_grupo(uuid);
drop table if exists public.experimento_limite_config;
