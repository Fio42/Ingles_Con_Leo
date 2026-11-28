-- Cuenta de pruebas del administrador SIN límites individuales (decisión de Leo, 2026-11-28).
-- Solo quita, y solo a las cuentas de public.ai_limit_exempt:
--   * Leo AI: el límite diario por alumno (user_daily_limit).
--   * Riso: el cupo diario por alumno (chat_member_daily) y el tope acumulado del piloto (chat_pilot_total).
-- Se mantiene TODO lo demás, también para esa cuenta: tope global diario de Leo AI y de Riso, presupuestos de neuronas
-- (neuron_budget, riso_neuron_budget, techo compartido dentro del nivel gratis; allow_paid sigue igual), Riso solo para
-- el piloto, idempotencia por request_id, candados de concurrencia y liberación de pedidos colgados.
-- La excepción vive en el servidor: la tabla no se puede leer ni escribir desde el navegador (RLS sin políticas y sin
-- permisos para anon ni authenticated) y las funciones solo las ejecuta el servidor (service_role).

create table if not exists public.ai_limit_exempt (
  user_id uuid primary key references auth.users(id) on delete cascade,
  motivo text not null,
  added_at timestamptz not null default now()
);
alter table public.ai_limit_exempt enable row level security;
revoke all on public.ai_limit_exempt from public, anon, authenticated;

-- La cuenta del administrador es la única del piloto de Riso (sin escribir su id en el repositorio).
insert into public.ai_limit_exempt (user_id, motivo)
select t.user_id, 'Cuenta de pruebas del administrador (piloto de Riso)'
from public.riso_pilot_testers t
where (select count(*) from public.riso_pilot_testers) = 1
on conflict (user_id) do nothing;

create or replace function public.ai_sin_limite_individual(p_user uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.ai_limit_exempt e where e.user_id = p_user)
$$;
revoke all on function public.ai_sin_limite_individual(uuid) from public, anon, authenticated;
grant execute on function public.ai_sin_limite_individual(uuid) to service_role;

-- Leo AI: igual que antes; solo el límite por alumno se salta para la cuenta exenta (se sigue contando su uso).
CREATE OR REPLACE FUNCTION public.leo_ai_reserve(p_user uuid, p_day date)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  cfg public.leo_ai_config%rowtype;
  reserved int;
  used_neurons numeric;
  user_count int;
  v_member boolean;
  t_used int;
  t_inflight int;
  t_pool int;
  t_neurons numeric;
begin
  select * into cfg from public.leo_ai_config where id;
  if not found or not cfg.enabled then return 'disabled'; end if;
  select coalesce(is_member, false) into v_member from public.profiles where id = p_user;
  if not found then return 'not_allowed'; end if;
  if not cfg.public and not exists (select 1 from public.leo_ai_testers t where t.user_id = p_user) then
    return 'not_allowed';
  end if;
  if not v_member then
    if not cfg.trial_enabled then return 'trial_disabled'; end if;
    if not exists (select 1 from auth.users u where u.id = p_user and u.email_confirmed_at is not null) then
      return 'trial_unverified';
    end if;
  end if;

  insert into public.ai_usage_daily (day, provider) values (p_day, 'reserved') on conflict do nothing;
  select requests into reserved from public.ai_usage_daily where day = p_day and provider = 'reserved' for update;

  if not v_member then
    t_used := coalesce((select used from public.leo_ai_trial where user_id = p_user), 0);
    if t_used >= cfg.trial_credits then return 'trial_exhausted'; end if;
    select count(*) into t_inflight from public.leo_ai_requests
      where user_id = p_user and trial and status = 'processing' and updated_at > now() - interval '45 seconds';
    if t_used + t_inflight > cfg.trial_credits then return 'trial_busy'; end if;
  end if;

  if reserved >= cfg.global_daily_limit then return 'global_limit'; end if;
  select coalesce(sum(neurons), 0) into used_neurons from public.ai_usage_daily where day = p_day and provider <> 'reserved';
  if used_neurons >= cfg.neuron_budget then return 'neuron_budget'; end if;

  if v_member then
    select count into user_count from public.ai_usage where user_id = p_user and day = p_day;
    if coalesce(user_count, 0) >= cfg.user_daily_limit and not public.ai_sin_limite_individual(p_user) then return 'user_limit'; end if;
    insert into public.ai_usage (user_id, day, count) values (p_user, p_day, 1)
      on conflict (user_id, day) do update set count = public.ai_usage.count + 1;
  else
    insert into public.ai_usage_daily (day, provider) values (p_day, 'trial_reserved') on conflict do nothing;
    select requests into t_pool from public.ai_usage_daily where day = p_day and provider = 'trial_reserved';
    if t_pool >= cfg.trial_daily_pool then return 'trial_pool'; end if;
    select coalesce(neurons, 0) into t_neurons from public.ai_usage_daily where day = p_day and provider = 'cloudflare:trial';
    if coalesce(t_neurons, 0) >= cfg.trial_neuron_budget then return 'trial_pool'; end if;
    update public.ai_usage_daily set requests = requests + 1 where day = p_day and provider = 'trial_reserved';
  end if;

  update public.ai_usage_daily set requests = requests + 1 where day = p_day and provider = 'reserved';
  return 'ok';
end;
$function$;

-- Riso: igual que antes; la cuenta exenta no tiene cupo diario propio ni tope acumulado del piloto.
CREATE OR REPLACE FUNCTION public.riso_chat_reserve(p_user uuid, p_request text, p_est_neurons numeric)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  cfg public.leo_ai_config%rowtype;
  v_day date := (now() at time zone 'utc')::date;
  v_member boolean;
  v_req public.riso_chat_requests%rowtype;
  v_mine int; v_cupo int; v_today int; v_total int;
  v_riso numeric; v_all numeric; v_inflight numeric; v_ceiling numeric;
  v_est numeric := greatest(coalesce(p_est_neurons, 0), 1);
  v_exento boolean := public.ai_sin_limite_individual(p_user);
begin
  if p_request is null or p_request !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('status', 'bad_request'); end if;
  if v_est > 60 then return jsonb_build_object('status', 'too_long'); end if;

  select * into cfg from public.leo_ai_config where id;
  if not found or not cfg.enabled or not cfg.chat_enabled then return jsonb_build_object('status', 'disabled'); end if;
  select coalesce(is_member, false) into v_member from public.profiles where id = p_user;
  if not found then return jsonb_build_object('status', 'not_allowed'); end if;
  if cfg.chat_pilot_only and not exists (select 1 from public.riso_pilot_testers t where t.user_id = p_user) then
    return jsonb_build_object('status', 'not_allowed');
  end if;
  if not v_member and not exists (select 1 from auth.users u where u.id = p_user and u.email_confirmed_at is not null) then
    return jsonb_build_object('status', 'unverified');
  end if;

  insert into public.ai_usage_daily (day, provider) values (v_day, 'riso_reserved') on conflict do nothing;
  perform 1 from public.ai_usage_daily where day = v_day and provider = 'riso_reserved' for update;

  update public.riso_chat_requests set status = 'failed', updated_at = now()
    where status = 'processing' and updated_at < now() - interval '180 seconds';
  delete from public.riso_chat_requests where updated_at < now() - interval '15 minutes';

  select * into v_req from public.riso_chat_requests where user_id = p_user and request_id = p_request;
  if found then
    if v_req.status = 'completed' then return jsonb_build_object('status', 'duplicate', 'day', v_req.day, 'answer', v_req.answer); end if;
    if v_req.status = 'processing' then return jsonb_build_object('status', 'in_progress'); end if;
    delete from public.riso_chat_requests where user_id = p_user and request_id = p_request;
  end if;

  if not v_exento then
    v_cupo := case when v_member then cfg.chat_member_daily else cfg.chat_free_daily end;
    select coalesce((select count from public.riso_chat_usage where user_id = p_user and day = v_day), 0)
         + (select count(*) from public.riso_chat_requests where user_id = p_user and day = v_day and status = 'processing')
      into v_mine;
    if v_mine >= v_cupo then return jsonb_build_object('status', 'user_limit'); end if;
  end if;

  select coalesce(sum(count), 0) into v_today from public.riso_chat_usage where day = v_day;
  select v_today + count(*) into v_today from public.riso_chat_requests where day = v_day and status = 'processing';
  if v_today >= cfg.chat_global_daily then return jsonb_build_object('status', 'global_limit'); end if;
  if cfg.chat_pilot_only and not v_exento then
    select coalesce(sum(count), 0) into v_total from public.riso_chat_usage;
    select v_total + count(*) into v_total from public.riso_chat_requests where status = 'processing';
    if v_total >= cfg.chat_pilot_total then return jsonb_build_object('status', 'pilot_total'); end if;
  end if;

  select coalesce(sum(est_neurons), 0) into v_inflight from public.riso_chat_requests where day = v_day and status = 'processing';
  select coalesce(sum(neurons), 0) into v_riso from public.ai_usage_daily where day = v_day and provider like '%:riso';
  if v_riso + v_inflight + v_est > cfg.riso_neuron_budget then return jsonb_build_object('status', 'riso_budget'); end if;
  v_all := public.ai_neurons_today(v_day);
  if cfg.allow_paid then
    v_ceiling := cfg.free_neurons_daily * cfg.riso_ceiling_pct / 100.0 + cfg.paid_daily_neurons;
  else
    v_ceiling := cfg.free_neurons_daily * cfg.riso_ceiling_pct / 100.0;
  end if;
  if v_all + v_inflight + v_est > v_ceiling then return jsonb_build_object('status', 'shared_ceiling'); end if;

  insert into public.riso_chat_requests (user_id, request_id, day, est_neurons) values (p_user, p_request, v_day, v_est);
  update public.ai_usage_daily set requests = requests + 1 where day = v_day and provider = 'riso_reserved';
  return jsonb_build_object('status', 'ok', 'day', v_day);
end;
$function$;

-- Estado para el navegador: a la cuenta exenta se le muestra como cupo el tope GLOBAL diario de Riso (que sigue mandando).
CREATE OR REPLACE FUNCTION public.riso_chat_status(p_user uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  cfg public.leo_ai_config%rowtype;
  v_member boolean; v_usadas int; v_total int;
  v_exento boolean := public.ai_sin_limite_individual(p_user);
begin
  select * into cfg from public.leo_ai_config where id;
  if not found or not cfg.enabled or not cfg.chat_enabled then return jsonb_build_object('enabled', false); end if;
  select coalesce(is_member, false) into v_member from public.profiles where id = p_user;
  if not found then return jsonb_build_object('enabled', false); end if;
  if cfg.chat_pilot_only and not exists (select 1 from public.riso_pilot_testers t where t.user_id = p_user) then
    return jsonb_build_object('enabled', false);
  end if;
  select coalesce(count, 0) into v_usadas from public.riso_chat_usage where user_id = p_user and day = (now() at time zone 'utc')::date;
  select coalesce(sum(count), 0) into v_total from public.riso_chat_usage;
  return jsonb_build_object('enabled', true, 'pilot', cfg.chat_pilot_only, 'member', v_member,
    'usadas', coalesce(v_usadas, 0),
    'cupo', case when v_exento then cfg.chat_global_daily when v_member then cfg.chat_member_daily else cfg.chat_free_daily end,
    'sin_limite_individual', v_exento,
    'piloto_usado', v_total, 'piloto_total', case when v_exento then null else cfg.chat_pilot_total end);
end;
$function$;
