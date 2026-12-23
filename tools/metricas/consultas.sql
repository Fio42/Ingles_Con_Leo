-- CONSULTAS DE NEGOCIO LISTAS PARA CORRER (solo lectura). Supabase, proyecto iviksyhzhiygkuaojply, execute_sql.
-- Copia SOLO el bloque que necesites: se buscan con  grep -n "^-- ##" tools/metricas/consultas.sql
-- Siempre profiles_reales (sin cuentas de prueba), semanas de lunes a domingo en hora de Bogotá. Con n < 30: «muestra chica, no concluir».
-- No crean informes nuevos: resumen los que ya existen (informe_metricas, riso_informe, informe_plataformas, publicidad_resultados).
-- Lo que NO está en Supabase: visitas (GA4 553351647) y búsquedas (Search Console), por Windsor. Experimentos: tools/experimentos/lecturas.sql.

-- ## 1 SEMANA: ventas, registros, activación, retención, actividad y pagos de las 4 últimas semanas completas (una fila por semana)
with w as (select (date_trunc('week', now() at time zone 'America/Bogota')::date - 7 * g) lu from generate_series(1, 4) g),
m as (select lu, public.informe_metricas(lu, lu + 6) j from w)
select lu semana,
  j#>>'{activacion,registros}' registros, j#>>'{activacion,practicaron_dia0}' practicaron_dia0,
  concat_ws('/', j#>>'{retencion,d1,volvieron}', j#>>'{retencion,d1,n}') d1, concat_ws('/', j#>>'{retencion,d7,volvieron}', j#>>'{retencion,d7,n}') d7, concat_ws('/', j#>>'{retencion,d30,volvieron}', j#>>'{retencion,d30,n}') d30,
  j#>>'{constancia,alumnos_activos}' activos, j#>>'{constancia,activos_3_dias_o_mas}' activos_3d,
  (select count(*) from profiles_reales where (member_since at time zone 'America/Bogota')::date between lu and lu + 6) altas,
  (select count(*) from profiles_reales where (checkout_started_at at time zone 'America/Bogota')::date between lu and lu + 6) inicios_pago_aprox,
  (select count(*) from compras where (comprado_at at time zone 'America/Bogota')::date between lu and lu + 6) libros,
  (select count(*) from pagos_rechazados where (creado at time zone 'America/Bogota')::date between lu and lu + 6) rechazos,
  concat_ws('/', j#>>'{aprendizaje,examenes_semana,aprobados_primer_intento}', j#>>'{aprendizaje,examenes_semana,primeros_intentos}') examenes,
  j#>>'{experiencia,xp_total}' xp
from m order by lu desc;

-- ## 2 MIEMBROS: cuántos hay, cuántos practican y qué renovaciones vienen (sin correos ni nombres)
with mi as (select p.*, (select max(created_at) from progress_sessions s where s.user_id = p.id) ult from profiles_reales p where is_member)
select count(*) miembros, count(*) filter (where ult > now() - interval '7 days') practicaron_7d, count(*) filter (where ult is null or ult < now() - interval '14 days') sin_practicar_14d,
  count(*) filter (where next_renewal_at between now() and now() + interval '7 days') renuevan_7d, count(*) filter (where payment_failed_at > now() - interval '30 days') cobro_fallido_30d,
  count(*) filter (where member_since > now() - interval '30 days') altas_30d from mi;

-- ## 3 ORIGEN: de dónde vienen las cuentas y qué hacen (últimos 28 días)
select coalesce(origen->>'s', 'sin dato') fuente, coalesce(origen->>'m', '') medio, coalesce(origen->>'c', '') campana, count(*) registros,
  count(*) filter (where exists (select 1 from progress_sessions s where s.user_id = p.id and s.created_at < p.created_at + interval '1 day')) practico_24h,
  count(*) filter (where checkout_started_at is not null) inicio_pago, count(*) filter (where is_member) miembros
from profiles_reales p where created_at > now() - interval '28 days' group by 1, 2, 3 order by 4 desc limit 20;

-- ## 4 PUBLICIDAD: cuentas y costo por anuncio (si falta gasto, se anota en publicidad_gasto con lo que diga Ads Manager)
select r.*, (select max(hasta) from publicidad_gasto g where g.campana = r.campana) gasto_anotado_hasta from publicidad_resultados r order by registros desc;

-- ## 5 RISO: uso, preguntas sin respuesta y comprobación de 0 IA sin membresía (7 días)
select jsonb_pretty(jsonb_build_object(
  'dias', (select jsonb_agg(to_jsonb(r) order by day desc) from riso_metricas_dia r where day > current_date - 7),
  'ia_sin_membresia', (select count(*) from riso_chat_usage u join profiles p on p.id = u.user_id where u.day > current_date - 7 and u.count > 0 and not coalesce(p.is_member, false)),
  'sin_respuesta', (select jsonb_agg(x) from (select riso_limpiar_texto(texto, 160) texto, plan, veces, ultima::date from riso_sin_respuesta where not coalesce(revisada, false) order by veces desc, ultima desc limit 15) x)));

-- ## 6 APP Y NAVEGADOR: alumnos con cuenta por plataforma, semana pasada
select x->>'plataforma' plataforma, x->>'usuarios_activos' activos, x->>'dias_usuario' dias_usuario, x->>'ejercicios' ejercicios, x->>'practicas' practicas, x->>'lecciones' lecciones
from (select jsonb_array_elements(public.informe_plataformas(date_trunc('week', now() at time zone 'America/Bogota')::date - 7, date_trunc('week', now() at time zone 'America/Bogota')::date - 1)->'por_plataforma') x) z;

-- ## 7 VENTAS CON STRIPE: cobros reales de 7 días. Dos llamadas, con unos 15 segundos entre ellas
select public.revision_diaria(true, 168);
select public.revision_diaria(false, 168);
