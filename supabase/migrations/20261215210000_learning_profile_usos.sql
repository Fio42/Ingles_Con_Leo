-- 15 dic 2026 · Perfil de aprendizaje compartido: + member_since y + usos (primera y última vez que el alumno usó cada herramienta,
-- desde los datos del servidor, en hora de Bogotá). Lo leen «Tu primera semana», Riso y las recomendaciones, en cualquier dispositivo
-- (antes «Tu primera semana» solo veía las marcas locales del navegador). Sin tablas nuevas. Respaldo en public._respaldo_funciones.
do $$
declare d text; agregado text;
begin
  d := pg_get_functiondef('public.learning_profile(uuid)'::regprocedure);
  if position('''usos''' in d) > 0 then return; end if;
  insert into public._respaldo_funciones (nombre, definicion) values ('learning_profile antes de usos 15 dic', d);
  agregado := $a$,
  'member_since', (select pr.member_since from public.profiles pr where pr.id = p_uid),
  'usos', jsonb_strip_nulls(jsonb_build_object(
    'explica', (select jsonb_build_object('primero', min(q.day), 'ultimo', max(q.day)) from public.leo_ai_requests q where q.user_id = p_uid having count(*) > 0),
    'conversacion', (select jsonb_build_object('primero', min(c.day), 'ultimo', max(c.day)) from public.riso_conv_usage c where c.user_id = p_uid having count(*) > 0),
    'palabras', (select jsonb_build_object('primero', min((w.created_at at time zone 'America/Bogota')::date), 'ultimo', max((w.updated_at at time zone 'America/Bogota')::date), 'n', count(*)) from public.palabras_alumno w where w.user_id = p_uid having count(*) > 0),
    'listening', (select jsonb_build_object('primero', min((x.created_at at time zone 'America/Bogota')::date), 'ultimo', max((x.created_at at time zone 'America/Bogota')::date)) from public.progress_sessions x where x.user_id = p_uid and x.skill = 'listening' having count(*) > 0),
    'speaking', (select jsonb_build_object('primero', min((x.created_at at time zone 'America/Bogota')::date), 'ultimo', max((x.created_at at time zone 'America/Bogota')::date)) from public.progress_sessions x where x.user_id = p_uid and x.skill = 'speaking' having count(*) > 0),
    'errores', (select jsonb_build_object('primero', min((x.created_at at time zone 'America/Bogota')::date), 'ultimo', max((x.created_at at time zone 'America/Bogota')::date)) from public.progress_sessions x where x.user_id = p_uid and x.skill = 'errores' having count(*) > 0),
    'pendientes', (select jsonb_build_object('errores', count(*), 'vocab', count(*) filter (where m.kind = 'vocab')) from public.mistake_stats m where m.user_id = p_uid and m.status = 'active')
  ))
) from p;$a$;
  if position(E'\n) from p;' in d) = 0 then raise exception 'learning_profile cambió: revisar'; end if;
  execute replace(d, E'\n) from p;', agregado);
end $$;
