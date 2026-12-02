-- Aplicada en Supabase el 1-dic-2026 (decisión de Leo): chat de Riso AI abierto a TODOS los miembros de pago.
-- Cuentas sin membresía: sin chat (conservan sus 5 explicaciones de prueba de leo_ai_trial); solo el piloto (riso_pilot_testers).
-- Límites sin cambios. Revertir el acceso abierto: update public.leo_ai_config set chat_pilot_only = true where id;
create or replace function public.riso_chat_status(p_user uuid)
 returns jsonb language plpgsql stable security definer set search_path to 'public'
as $function$
declare
  cfg public.leo_ai_config%rowtype;
  v_member boolean; v_usadas int; v_total int;
  v_exento boolean := public.ai_sin_limite_individual(p_user);
  v_piloto boolean := exists (select 1 from public.riso_pilot_testers t where t.user_id = p_user);
begin
  select * into cfg from public.leo_ai_config where id;
  if not found or not cfg.enabled or not cfg.chat_enabled then return jsonb_build_object('enabled', false); end if;
  select coalesce(is_member, false) into v_member from public.profiles where id = p_user;
  if not found then return jsonb_build_object('enabled', false); end if;
  if cfg.chat_pilot_only and not v_piloto then return jsonb_build_object('enabled', false); end if;
  if not v_member and not v_piloto then return jsonb_build_object('enabled', false); end if;
  select coalesce(count, 0) into v_usadas from public.riso_chat_usage where user_id = p_user and day = (now() at time zone 'utc')::date;
  select coalesce(sum(count), 0) into v_total from public.riso_chat_usage;
  return jsonb_build_object('enabled', true, 'pilot', cfg.chat_pilot_only, 'member', v_member,
    'usadas', coalesce(v_usadas, 0),
    'cupo', case when v_exento then cfg.chat_global_daily when v_member then cfg.chat_member_daily else cfg.chat_free_daily end,
    'sin_limite_individual', v_exento,
    'piloto_usado', v_total, 'piloto_total', case when v_exento or not cfg.chat_pilot_only then null else cfg.chat_pilot_total end);
end;
$function$;

create or replace function public.riso_chat_reserve(p_user uuid, p_request text, p_est_neurons numeric)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare
  cfg public.leo_ai_config%rowtype;
  v_day date := (now() at time zone 'utc')::date;
  v_member boolean;
  v_req public.riso_chat_requests%rowtype;
  v_mine int; v_cupo int; v_today int; v_total int;
  v_riso numeric; v_all numeric; v_inflight numeric; v_ceiling numeric;
  v_est numeric := greatest(coalesce(p_est_neurons, 0), 1);
  v_exento boolean := public.ai_sin_limite_individual(p_user);
  v_piloto boolean := exists (select 1 from public.riso_pilot_testers t where t.user_id = p_user);
begin
  if p_request is null or p_request !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('status', 'bad_request'); end if;
  if v_est > 60 then return jsonb_build_object('status', 'too_long'); end if;
  select * into cfg from public.leo_ai_config where id;
  if not found or not cfg.enabled or not cfg.chat_enabled then return jsonb_build_object('status', 'disabled'); end if;
  select coalesce(is_member, false) into v_member from public.profiles where id = p_user;
  if not found then return jsonb_build_object('status', 'not_allowed'); end if;
  if cfg.chat_pilot_only and not v_piloto then return jsonb_build_object('status', 'not_allowed'); end if;
  if not v_member and not v_piloto then return jsonb_build_object('status', 'not_allowed'); end if;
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

revoke all on function public.riso_chat_status(uuid) from public, anon, authenticated;
revoke all on function public.riso_chat_reserve(uuid, text, numeric) from public, anon, authenticated;

update public.leo_ai_config set chat_pilot_only = false where id;
