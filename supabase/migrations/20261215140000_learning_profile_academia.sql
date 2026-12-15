-- learning_profile: nueva clave «academia_dificultades» (15 dic 2026, APLICADA con execute_sql). Solo agrega una clave al JSON;
-- las demás quedan idénticas (comprobado con md5 en 5 alumnos). Errores sin corregir de las lecciones de la Academia
-- (mistake_stats kind='academia', status='active', últimos 30 días), por curso, con 2 o más, máximo 3.
-- La definición anterior quedó guardada en public._respaldo_funciones. Revertir:
--   do $$ begin execute (select definicion from public._respaldo_funciones where nombre = 'learning_profile(uuid) antes del 15 dic 2026'); end $$;
create table if not exists public._respaldo_funciones (nombre text not null, definicion text not null, guardado timestamptz not null default now());
alter table public._respaldo_funciones enable row level security;
revoke all on public._respaldo_funciones from anon, authenticated;
do $$
declare d text := pg_get_functiondef('public.learning_profile(uuid)'::regprocedure);
  objetivo text := E'''repaso_preparado'', public.repaso_preparado(p_uid)\n) from p;';
  nuevo text := E'''repaso_preparado'', public.repaso_preparado(p_uid),\n  ''academia_dificultades'', coalesce((select jsonb_agg(jsonb_build_object(''course'', x.course, ''tema'', x.tema_id, ''label'', x.label, ''errores'', x.n, ''article'', x.article) order by x.n desc, x.last_at desc) from (\n      select split_part(m.item_id, '':'', 2) course, count(*) n, max(m.last_seen_at) last_at, lt.tema_id, lt.label, lt.article\n      from public.mistake_stats m\n      left join lateral (select t.tema_id, t.label, t.article from public.learning_temas t where t.course_id = split_part(m.item_id, '':'', 2) order by t.tema_id limit 1) lt on true\n      where m.user_id = p_uid and m.kind = ''academia'' and m.status = ''active'' and m.last_seen_at > now() - interval ''30 days''\n      group by 1, lt.tema_id, lt.label, lt.article having count(*) >= 2 order by count(*) desc limit 3) x), ''[]''::jsonb)\n) from p;';
begin
  if position('academia_dificultades' in d) > 0 then return; end if;   -- ya aplicada
  if position(objetivo in d) = 0 then raise exception 'no encontre el final esperado de learning_profile'; end if;
  insert into public._respaldo_funciones (nombre, definicion) values ('learning_profile(uuid) antes del 15 dic 2026', d);
  execute replace(d, objetivo, nuevo);
end $$;
