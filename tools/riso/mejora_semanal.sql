-- Riso AI: qué mejorar esta semana (solo lectura, sin correos ni nombres). Se corre dentro del reporte de los lunes.
-- Cómo usar el resultado: tools/riso/RISO_MOTOR.md, sección «Mejora de cada semana».
with u as (select * from public.riso_uso where day > (now() at time zone 'America/Bogota')::date - 7)
select jsonb_pretty(jsonb_build_object(
  'consultas', (select coalesce(sum(n), 0) from u),
  'por_plan', (select jsonb_object_agg(plan, j) from (select plan, jsonb_build_object('total', sum(n), 'sin_respuesta', coalesce(sum(n) filter (where resultado = 'nose'), 0),
      'votos_si', sum(votos_si), 'votos_no', sum(votos_no)) j from u group by plan) x),
  'intenciones_con_voto_negativo', (select jsonb_agg(x) from (select resultado, intencion, sum(votos_no) no, sum(votos_si) si from u group by 1, 2 having sum(votos_no) > 0 order by 3 desc limit 10) x),
  'preguntas_sin_respuesta', (select jsonb_agg(x) from (select public.riso_limpiar_texto(texto, 160) texto, plan, tipo, veces from public.riso_sin_respuesta where not coalesce(revisada, false) order by veces desc, ultima desc limit 25) x),
  'reportes_por_tema', (select jsonb_agg(x) from (select capa, intencion, tema, count(*) n from public.riso_reportes where not revisado group by 1, 2, 3 order by 4 desc limit 10) x),
  'ia_miembros_7d', (select jsonb_build_object('llamadas', coalesce(sum(requests), 0), 'neuronas', coalesce(round(sum(neurons), 1), 0)) from public.ai_usage_daily where provider = 'cloudflare:riso' and day > (now() at time zone 'utc')::date - 7)
)) as riso;
