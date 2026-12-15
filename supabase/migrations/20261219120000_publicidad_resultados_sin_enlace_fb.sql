-- 19 dic 2026 (autorizado por Leo el 15 dic, para aplicar DESPUÉS de la lectura del experimento #1).
-- Corrige la migración 20261214170000: las cuentas con utm_campaign=registro_imagen1 NO vienen del anuncio Imagen 1,
-- sino del enlace corto /fb de los perfiles (fb/index.html llevaba utm_medium=paid por error).
-- Efecto: publicidad_resultados deja de contarlas como publicidad. No se toca profiles.origen (el histórico queda
-- intacto y se puede consultar con origen->>'c' = 'registro_imagen1'), ni publicidad_gasto, ni nada en Meta.
do $mig$
declare d text; o text;
begin
  d := pg_get_viewdef('public.publicidad_resultados'::regclass);
  o := d;
  d := replace(d, $a$CASE
                    WHEN ((pr.origen ->> 'c'::text) = 'registro_imagen1'::text) THEN 'registro-gratis-1'::text
                    ELSE COALESCE(NULLIF((pr.origen ->> 'c'::text), ''::text), 'sin_campana'::text)
                END AS campana$a$,
    $b$COALESCE(NULLIF((pr.origen ->> 'c'::text), ''::text), 'sin_campana'::text) AS campana$b$);
  d := replace(d, $a$((pr.origen ->> 'm'::text) = ANY (ARRAY['paid'::text, 'pagado'::text]))$a$,
    $b$((pr.origen ->> 'm'::text) = ANY (ARRAY['paid'::text, 'pagado'::text])) AND (COALESCE((pr.origen ->> 'c'::text), ''::text) <> 'registro_imagen1'::text)$b$);
  if d = o or position('registro_imagen1' in d) = 0 or position('THEN ''registro-gratis-1''' in d) > 0 then
    raise exception 'publicidad_resultados: texto esperado no encontrado';
  end if;
  execute 'create or replace view public.publicidad_resultados as ' || d;
end
$mig$;
