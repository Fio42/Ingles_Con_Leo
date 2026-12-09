-- 9 dic 2026: informe_semanal e informe_herramientas usan es_cuenta_prueba() en lugar del filtro por patrón de correo
-- (así también excluyen las cuentas marcadas a mano en cuentas_prueba, como claudeprueba).
do $$
declare f text; d text; n int;
begin
  foreach f in array array['informe_semanal(integer)','informe_herramientas(integer)'] loop
    d := pg_get_functiondef(('public.' || f)::regprocedure);
    n := (length(d) - length(replace(d, 'email not ilike ''%fiocc%''', ''))) / length('email not ilike ''%fiocc%''');
    if n <> 1 then raise exception 'filtro inesperado en % (%)', f, n; end if;
    d := replace(d, 'email not ilike ''%inglesconleo%'' and email not ilike ''%fiocc%'' and email not ilike ''%+%''', 'not public.es_cuenta_prueba(id)');
    if d ilike '%fiocc%' then raise exception 'no se reemplazo el filtro en %', f; end if;
    execute d;
  end loop;
end $$;
