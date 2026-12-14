-- 14 dic 2026 (pedido de Leo): D1 y D7 del informe semanal solo cuentan cuentas que ya tuvieron la oportunidad de volver.
-- D1: cuentas cuyo día siguiente ya terminó (registro + 1 < hoy, hora de Bogotá). D7: cuentas con los días 7-13 completos.
-- Se agregan d1_elegibles y d7_elegibles (denominadores). Solo cambia el cálculo del informe; nada más.
do $mig$
declare d text; o text;
begin
  d := pg_get_functiondef('public.informe_semanal(integer)'::regprocedure);
  o := d;
  d := replace(d,
    $a$count(p.id) filter (where exists(select 1 from ses where ses.user_id = p.id and ses.d = (p.created_at at time zone 'America/Bogota')::date + 1)) d1,$a$,
    $b$count(p.id) filter (where (p.created_at at time zone 'America/Bogota')::date + 1 < (now() at time zone 'America/Bogota')::date) d1_elegibles,
    count(p.id) filter (where (p.created_at at time zone 'America/Bogota')::date + 1 < (now() at time zone 'America/Bogota')::date and exists(select 1 from ses where ses.user_id = p.id and ses.d = (p.created_at at time zone 'America/Bogota')::date + 1)) d1,$b$);
  d := replace(d,
    $a$count(p.id) filter (where exists(select 1 from ses where ses.user_id = p.id and ses.d between (p.created_at at time zone 'America/Bogota')::date + 7 and (p.created_at at time zone 'America/Bogota')::date + 13)) d7,$a$,
    $b$count(p.id) filter (where (p.created_at at time zone 'America/Bogota')::date + 13 < (now() at time zone 'America/Bogota')::date) d7_elegibles,
    count(p.id) filter (where (p.created_at at time zone 'America/Bogota')::date + 13 < (now() at time zone 'America/Bogota')::date and exists(select 1 from ses where ses.user_id = p.id and ses.d between (p.created_at at time zone 'America/Bogota')::date + 7 and (p.created_at at time zone 'America/Bogota')::date + 13)) d7,$b$);
  d := replace(d, $a$'d1', c.d1, 'd7', c.d7,$a$, $b$'d1', c.d1, 'd1_elegibles', c.d1_elegibles, 'd7', c.d7, 'd7_elegibles', c.d7_elegibles,$b$);
  if d = o or position('d1_elegibles' in d) = 0 or position('d7_elegibles' in d) = 0 or position($c$'d7_elegibles', c.d7_elegibles$c$ in d) = 0 then
    raise exception 'informe_semanal: el texto esperado no coincide, no se cambia nada';
  end if;
  execute d;
end
$mig$;
