-- 7 dic 2026: uso real de las herramientas nuevas para el informe semanal (solo service_role). Mismo filtro de cuentas de prueba
-- que informe_semanal (correos de Leo, de la academia y con «+»). Conversión: constancia obtenida siendo gratis y hoy miembro.
-- Aplicada en producción con apply_migration (informe_herramientas_v3).
create or replace function public.informe_herramientas(p_dias int default 7)
returns jsonb language sql stable security definer set search_path = '' as $$
  with desde as (select now() - make_interval(days => greatest(1, least(coalesce(p_dias, 7), 90))) as t),
  reales as (select id, is_member, member_since from public.profiles where email not ilike '%inglesconleo%' and email not ilike '%fiocc%' and email not ilike '%+%'),
  pa as (select p.* from public.palabras_alumno p join reales r on r.id = p.user_id),
  co as (select c.* from public.academia_constancias c join reales r on r.id = c.user_id),
  pal as (select user_id, min(created_at) as primera from pa group by user_id),
  con as (select user_id, min(emitida_at) as primera from co group by user_id),
  usuarios as (select user_id, min(primera) as primera from (select * from pal union all select * from con) x group by user_id),
  con_gratis as (select con.user_id, coalesce(r.is_member, false) as hoy_miembro from con join reales r on r.id = con.user_id
                 where r.member_since is null or r.member_since > con.primera)
  select jsonb_build_object(
    'dias', greatest(1, least(coalesce(p_dias, 7), 90)),
    'palabras_alumnos_total', (select count(*) from pal),
    'palabras_alumnos_nuevos', (select count(*) from pal, desde where pal.primera >= desde.t),
    'palabras_guardadas_periodo', (select count(*) from pa, desde where pa.created_at >= desde.t),
    'palabras_origen_periodo', (select coalesce(jsonb_object_agg(origen, n), '{}'::jsonb) from (select origen, count(*) n from pa, desde where pa.created_at >= desde.t group by origen) x),
    'repaso_alumnos_periodo', (select count(distinct user_id) from pa, desde where pa.updated_at >= desde.t and pa.aciertos + pa.fallos > 0),
    'palabras_aprendidas_periodo', (select count(*) from pa, desde where pa.aprendida_at >= desde.t),
    'constancias_emitidas_periodo', (select count(*) from co, desde where co.emitida_at >= desde.t),
    'constancias_total', (select count(*) from co),
    'constancias_compartidas', (select count(*) from co where compartida and not revocada),
    'constancias_alumnos_gratis', (select count(*) from con_gratis),
    'constancias_gratis_que_pagaron', (select count(*) from con_gratis where hoy_miembro),
    'usuarios_herramientas', (select count(*) from usuarios),
    'volvieron_a_practicar', (select count(*) from usuarios u where exists (select 1 from public.progress_sessions s where s.user_id = u.user_id and s.date > (u.primera at time zone 'utc')::date))
  );
$$;
revoke execute on function public.informe_herramientas(int) from public, anon, authenticated;
grant execute on function public.informe_herramientas(int) to service_role;
