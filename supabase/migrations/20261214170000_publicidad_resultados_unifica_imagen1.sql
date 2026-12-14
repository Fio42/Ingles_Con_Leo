-- 14 dic 2026 (autorizado por Leo): en el informe, los registros de Imagen 1 llegan con dos nombres de campaña
-- (registro-gratis-1 y registro_imagen1). Solo la vista los agrupa como registro-gratis-1 (nombre con el que se anota el gasto).
-- No cambia profiles.origen ni publicidad_gasto ni nada en Meta.
do $mig$
declare d text; o text;
begin
  d := pg_get_viewdef('public.publicidad_resultados'::regclass);
  o := d;
  d := replace(d, $a$COALESCE(NULLIF((pr.origen ->> 'c'::text), ''::text), 'sin_campana'::text) AS campana$a$,
    $b$CASE WHEN (pr.origen ->> 'c'::text) = 'registro_imagen1'::text THEN 'registro-gratis-1'::text ELSE COALESCE(NULLIF((pr.origen ->> 'c'::text), ''::text), 'sin_campana'::text) END AS campana$b$);
  if d = o then raise exception 'publicidad_resultados: texto esperado no encontrado'; end if;
  execute 'create or replace view public.publicidad_resultados as ' || d;
end
$mig$;
