-- 23 dic 2026 · Riso: el informe contaba solo las respuestas con IA del CHAT (riso_metricas_diarias) y dejaba fuera las explicaciones
-- de ejercicios (ai_usage_daily). Se suman las dos al LEER; no se escribe ni se cambia ningún dato histórico. Los días de ai_usage_daily son UTC.
-- Revertir: volver a crear la vista de 20261215120000_riso_medicion.sql (sin la última columna: drop view y create) y riso_informe de esa misma migración.
create or replace view public.riso_metricas_dia with (security_invoker = true) as
select d.day,
  coalesce((select sum(u.n) from public.riso_uso u where u.day = d.day), 0)::bigint as preguntas_sin_ia,
  coalesce((select sum(u.n) from public.riso_uso u where u.day = d.day and u.resultado = 'nose'), 0)::bigint as sin_respuesta,
  coalesce((select sum(u.votos_si) from public.riso_uso u where u.day = d.day), 0)::bigint as votos_si,
  coalesce((select sum(u.votos_no) from public.riso_uso u where u.day = d.day), 0)::bigint as votos_no,
  (coalesce((select sum(m.n) from public.riso_metricas_diarias m where m.day = d.day and m.capa = 'ia'), 0)
   + coalesce((select sum(a.requests) from public.ai_usage_daily a where a.day = d.day and a.provider not like '%reserved%' and a.provider not like 'fail:%' and a.provider not like '%:riso'), 0))::bigint as respuestas_ia,
  (select count(*) from public.riso_sin_respuesta s where s.primera::date = d.day) as sin_respuesta_nuevas,
  (select count(*) from public.riso_uso_alumno a where a.day = d.day and not public.es_cuenta_prueba(a.user_id)) as alumnos_con_cuenta,
  coalesce((select sum(a.requests) from public.ai_usage_daily a where a.day = d.day and a.provider not like '%reserved%' and a.provider not like 'fail:%' and a.provider not like '%:riso'), 0)::bigint as ia_fuera_del_chat
from (select day from public.riso_uso union select day from public.ai_usage_daily where day >= date '2026-12-15') d;
revoke all on public.riso_metricas_dia from anon, authenticated;

do $m$
declare f text := pg_get_functiondef('public.riso_informe(date,date)'::regprocedure); a text; b text;
begin
  if position('ia_fuera_del_chat' in f) > 0 then return; end if;
  a := $a$'respuestas', (select coalesce(sum(n), 0) from public.riso_metricas_diarias where day between p_desde and p_hasta and capa = 'ia'),
      'neuronas', (select coalesce(sum(neuronas), 0) from public.riso_metricas_diarias where day between p_desde and p_hasta),$a$;
  b := $b$'respuestas', (select coalesce(sum(n), 0) from public.riso_metricas_diarias where day between p_desde and p_hasta and capa = 'ia') + (select coalesce(sum(requests), 0) from public.ai_usage_daily where day between p_desde and p_hasta and provider not like '%reserved%' and provider not like 'fail:%' and provider not like '%:riso'),
      'en_el_chat', (select coalesce(sum(n), 0) from public.riso_metricas_diarias where day between p_desde and p_hasta and capa = 'ia'),
      'ia_fuera_del_chat', (select coalesce(jsonb_object_agg(x.provider, x.pedidos), '{}') from (select provider, sum(requests) pedidos from public.ai_usage_daily where day between p_desde and p_hasta and provider not like '%reserved%' and provider not like 'fail:%' and provider not like '%:riso' group by provider) x),
      'fallos', (select coalesce(sum(requests), 0) from public.ai_usage_daily where day between p_desde and p_hasta and provider like 'fail:%'),
      'neuronas', (select coalesce(sum(neurons), 0) from public.ai_usage_daily where day between p_desde and p_hasta and provider not like '%reserved%'),$b$;
  if position(a in f) = 0 then raise exception 'texto esperado no encontrado'; end if;
  execute replace(f, a, b);
end $m$;
