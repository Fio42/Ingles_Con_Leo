-- Lecturas de experimentos listas para correr (Supabase, proyecto iviksyhzhiygkuaojply). Solo lectura.
-- Uso: copiar el bloque de la lectura que toca y correrlo tal cual (execute_sql). Cada bloque dice qué comparar.
-- Siempre profiles_reales (sin cuentas de prueba). Con menos de 30 personas por grupo: «muestra chica, no concluir».
-- Calendario y contexto: private/EXPERIMENTOS_ACTIVOS.md (fuente única).

-- =====================================================================
-- 1) «Tu primera semana» (encendida el 19 dic 2026 19:58 Bogotá). Lectura: 26 dic y luego semanal.
--    Línea base (miembros con alta del 9 sep al 12 dic, n=32): 2,31 días de práctica en sus días 1-7;
--    11 de 32 con 3+ días; 13 de 32 con 0-1 días; 29 de 32 practicaron al menos 1 día.
--    Esta consulta reproduce exactamente esa línea base (comprobado el 21 dic) y mide a los nuevos con la misma regla.
--    Solo cuentan los miembros que ya cumplieron sus 7 días.
-- =====================================================================
with m as (
  select id, member_since,
         case when member_since < timestamptz '2026-12-13 00:00-05' then 'base 9 sep-12 dic'
              when member_since >= timestamptz '2026-12-19 19:58-05' then 'con Tu primera semana' end grupo
  from profiles_reales
  where member_since >= timestamptz '2026-09-09 00:00-05' and member_since <= now() - interval '7 days'
), d as (
  select m.grupo, m.id, count(distinct (ps.created_at at time zone 'America/Bogota')::date) dias
  from m left join progress_sessions ps on ps.user_id = m.id and ps.created_at >= m.member_since and ps.created_at < m.member_since + interval '7 days'
  where m.grupo is not null group by m.grupo, m.id
)
select grupo, count(*) n, round(avg(dias), 2) dias_promedio, count(*) filter (where dias >= 3) con_3_o_mas,
       count(*) filter (where dias <= 1) con_0_o_1, count(*) filter (where dias >= 1) practicaron
from d group by grupo order by grupo;

-- =====================================================================
-- 2) Reactivación de miembros inactivos, tanda _b (aprobada el 19 dic). Lectura: 26 dic.
--    Volvió = practicó después del envío. Siguió = sigue siendo miembro hoy. Nunca escribir correos ni nombres.
-- =====================================================================
select s.estado, count(*) n,
       count(*) filter (where exists (select 1 from progress_sessions ps where ps.user_id = s.user_id and ps.created_at > s.enviado_at)) volvieron,
       count(*) filter (where p.is_member) siguen_miembros
from seguimientos s left join profiles_reales p on p.id = s.user_id
where s.campana = 'miembros_inactivos_2026_12_b'
group by s.estado order by s.estado;

-- =====================================================================
-- 3) Publicidad #1: Imagen C (publicada 21 dic ~08:30) contra Imagen 1 (4-18 dic). Lectura: 4 ene.
--    Antes de leer: anotar el gasto de cada anuncio en publicidad_gasto (desde, hasta, campana, gasto_mxn) leyendo Ads Manager.
--    Referencia Imagen 1 (4-18 dic): 284,30 MXN, 15 cuentas (18,95 MXN cada una), 1 miembro.
-- =====================================================================
select campana, registros, practicaron, miembros, siguen_activos, gasto_mxn, costo_por_registro_mxn, costo_por_miembro_mxn
from publicidad_resultados where campana in ('registro-gratis-1', 'registro-imagen-c') order by campana;

-- =====================================================================
-- 4) Abandono del pago (medición de 2 semanas desde el 19 dic, sin cambios en el pago). Lectura: 2 ene.
--    Inicios de pago sin compra, rechazos de tarjeta y compras por semana. checkout_started_at guarda solo el último intento.
--    Completar con GA4 (inapp_aviso_pago, inapp_copiar_enlace, compras en navegador interno) y con diagnostico-checkout {"dias":14}.
-- =====================================================================
select date_trunc('week', checkout_started_at at time zone 'America/Bogota')::date semana,
       count(*) iniciaron_pago,
       count(*) filter (where member_since >= checkout_started_at - interval '1 hour') pagaron,
       count(*) filter (where member_since is null or member_since < checkout_started_at - interval '1 hour') sin_pagar
from profiles_reales where checkout_started_at >= timestamptz '2026-12-05 00:00-05'
group by 1 order by 1;
select date_trunc('week', creado at time zone 'America/Bogota')::date semana, causa, count(*) n
from pagos_rechazados where creado >= timestamptz '2026-12-05 00:00-05' group by 1, 2 order by 1, 3 desc;
