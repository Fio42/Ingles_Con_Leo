-- Revisión diaria en una sola consulta (23 dic 2026, pedido de Leo). NO cambia datos: solo lee y resume.
-- La usa la tarea «Revisión diaria Inglés con Leo (nube)»: 1) select public.revision_diaria(true)  pide a Stripe los cobros (diagnostico-stripe, solo lectura)
-- 2) unos segundos después, select public.revision_diaria()  devuelve estado, incidencias y cifras. Sin correos ni nombres.
-- Las reglas son fijas (no opina la IA). Solo la puede llamar el servidor (service_role) o el dueño.
create or replace function public.revision_diaria(p_pedir boolean default false, p_horas integer default 26)
returns jsonb language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  desde timestamptz := now() - make_interval(hours => least(greatest(p_horas, 1), 192));
  s jsonb; inc jsonb := '[]'::jsonb; n int; m int; d text; v_id bigint;
begin
  if p_pedir then
    select net.http_post(url := 'https://iviksyhzhiygkuaojply.supabase.co/functions/v1/diagnostico-stripe',
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-internal-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'internal_functions_secret')),
      body := jsonb_build_object('modo', 'pagos', 'dias', ceil(least(greatest(p_horas, 1), 192) / 24.0)::int), timeout_milliseconds := 30000) into v_id;
    return jsonb_build_object('pedido', v_id, 'siguiente', 'espera 15 segundos y llama: select public.revision_diaria();');
  end if;

  select content::jsonb into s from net._http_response
   where created > now() - interval '30 minutes' and status_code = 200 and content like '{"dias":%"cobros"%' order by id desc limit 1;
  if s is null then inc := inc || jsonb_build_object('nivel', 'revisar', 'que', 'Stripe no respondió: llama primero revision_diaria(true) y espera; si se repite, avisar'); s := '{}'::jsonb; end if;

  -- 1. Seguridad y pagos
  select count(*) into n from app_errors where last_seen > desde and (code ilike '%firma%' or message ilike '%firma_no_coincide%');
  if n > 0 then inc := inc || jsonb_build_object('nivel', 'urgente', 'que', 'Aviso de firma de Stripe', 'n', n); end if;
  select count(*) into n from riso_chat_usage u join profiles p on p.id = u.user_id where u.day >= (desde at time zone 'utc')::date and u.count > 0 and not coalesce(p.is_member, false);
  if n > 0 then inc := inc || jsonb_build_object('nivel', 'urgente', 'que', 'IA de Riso usada por cuentas sin membresía hoy', 'n', n); end if;
  select count(*) into n from profiles_reales where payment_failed_at > desde;
  if n > 0 then inc := inc || jsonb_build_object('nivel', 'urgente', 'que', 'Cobro fallido de un miembro', 'n', n); end if;
  select count(*) into n from profiles_reales where is_member and next_renewal_at < now() - interval '3 days';
  if n > 0 then inc := inc || jsonb_build_object('nivel', 'revisar', 'que', 'Miembros con la renovación vencida hace más de 3 días', 'n', n); end if;
  -- Factura de membresía pagada en Stripe y cuenta sin membresía (el identificador llega recortado: 6 primeras … 4 últimas letras)
  select count(*) into n from jsonb_array_elements(coalesce(s->'facturas', '[]')) f
   where f->>'estado' = 'paid' and f->>'motivo' like 'subscription%' and coalesce((f->>'total')::numeric, 0) > 0
     and not exists (select 1 from profiles p where p.is_member and p.stripe_customer_id is not null and left(p.stripe_customer_id, 6) = left(f->>'cliente', 6) and right(p.stripe_customer_id, 4) = right(f->>'cliente', 4));
  if n > 0 then inc := inc || jsonb_build_object('nivel', 'urgente', 'que', 'Membresía pagada en Stripe sin activar en el sitio', 'n', n); end if;
  -- Clientes con la tarjeta rechazada que no lograron pagar después
  select count(distinct c->>'cliente') into n from jsonb_array_elements(coalesce(s->'cobros', '[]')) c
   where c->>'estado' = 'failed' and not exists (select 1 from jsonb_array_elements(s->'cobros') o where o->>'cliente' = c->>'cliente' and o->>'estado' = 'succeeded');
  if n > 0 then inc := inc || jsonb_build_object('nivel', 'informativo', 'que', 'Personas con la tarjeta rechazada que no completaron el pago', 'n', n); end if;

  -- 2. Errores y procesos automáticos
  for d, n in select coalesce(section, kind) || ' · ' || left(regexp_replace(coalesce(message, code, kind), '[[:alnum:]._%+-]+@[[:alnum:].-]+', '(correo)', 'g'), 110), count from app_errors
    where last_seen > desde and status = 'open' and coalesce(message, '') !~ 'WebViewJavascriptBridge' and (severity = 'critical' or (severity = 'error' and first_seen > desde)) order by severity = 'critical' desc, count desc limit 5
  loop inc := inc || jsonb_build_object('nivel', 'revisar', 'que', 'Error nuevo o crítico: ' || d, 'n', n); end loop;
  for d, n in select j.jobname, count(*) from cron.job_run_details r join cron.job j using (jobid) where r.start_time > desde and r.status = 'failed' group by 1
  loop inc := inc || jsonb_build_object('nivel', 'revisar', 'que', 'Proceso automático con fallos: ' || d, 'n', n); end loop;
  select count(*) into n from cron.job j where j.active and j.jobname in ('inglesconleo-payment-recovery', 'inglesconleo-compras-sincronizar', 'inglesconleo-payment-grace-sweep')
    and not exists (select 1 from cron.job_run_details r where r.jobid = j.jobid and r.status = 'succeeded' and r.start_time > now() - interval '3 hours');
  if n > 0 then inc := inc || jsonb_build_object('nivel', 'urgente', 'que', 'Procesos de pago que no corren hace más de 3 horas', 'n', n); end if;
  select coalesce(max(mail_quota.n), 0) into n from mail_quota where day >= (desde at time zone 'utc')::date;
  if n >= 240 then inc := inc || jsonb_build_object('nivel', 'revisar', 'que', 'Correos del día cerca del límite de 300', 'n', n); end if;
  -- Experiencia: quien practicó ayer debería tener su registro de XP
  select count(distinct ps.user_id), count(distinct x.user_id) into n, m from progress_sessions ps join profiles_reales p on p.id = ps.user_id
    left join xp_dia x on x.user_id = ps.user_id and x.dia = (ps.created_at at time zone 'America/Bogota')::date
   where (ps.created_at at time zone 'America/Bogota')::date = (now() at time zone 'America/Bogota')::date - 1;
  if n >= 5 and m < n / 2.0 then inc := inc || jsonb_build_object('nivel', 'revisar', 'que', 'La experiencia (XP) no se registra: ' || m || ' de ' || n || ' alumnos de ayer', 'n', n - m); end if;

  return jsonb_build_object(
    'estado', case when inc @> '[{"nivel":"urgente"}]' then 'URGENTE' when inc @> '[{"nivel":"revisar"}]' then 'REVISAR' else 'SIN NOVEDAD' end,
    'horas', p_horas, 'incidencias', inc,
    'ventas', jsonb_build_object(
      'altas', (select count(*) from profiles_reales where is_member and member_since > desde),
      'renovaciones', (select count(*) from jsonb_array_elements(coalesce(s->'facturas', '[]')) f where f->>'motivo' = 'subscription_cycle' and f->>'estado' = 'paid'),
      'libro', (select count(*) from compras where comprado_at > desde),
      'cobrado', (select jsonb_object_agg(mo, t) from (select c->>'moneda' mo, sum((c->>'monto')::numeric) t from jsonb_array_elements(coalesce(s->'cobros', '[]')) c where c->>'estado' = 'succeeded' group by 1) z)),
    'alumnos', jsonb_build_object('miembros', (select count(*) from profiles_reales where is_member), 'registros', (select count(*) from profiles_reales where created_at > desde),
      'practicaron', (select count(distinct ps.user_id) from progress_sessions ps join profiles_reales p on p.id = ps.user_id where ps.created_at > desde)),
    'riso_ayer', (select to_jsonb(r) - 'day' from riso_metricas_dia r where r.day = (now() at time zone 'America/Bogota')::date - 1),
    'riso_pendientes', (select count(*) from riso_sin_respuesta where not coalesce(revisada, false)));
end $$;
revoke all on function public.revision_diaria(boolean, integer) from public, anon, authenticated;
grant execute on function public.revision_diaria(boolean, integer) to service_role;
comment on function public.revision_diaria(boolean, integer) is 'Solo lectura. Resumen determinista para la revisión diaria: seguridad, pagos, errores, procesos, ventas, alumnos y Riso.';
