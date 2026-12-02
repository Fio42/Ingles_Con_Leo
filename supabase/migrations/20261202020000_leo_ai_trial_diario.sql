-- Cuentas gratis: 6 explicaciones de Riso AI POR DÍA (antes: 5 en total por cuenta). Decisión de Leo (1-dic-2026):
-- una por cada ejercicio de su práctica diaria gratis. Solo «Explícame por qué» de un ejercicio fallado (igual que antes);
-- el chat de Riso AI sigue siendo de miembros. El contador se renueva cada día UTC (como los demás topes de la IA).
-- Topes globales de la prueba sin cambios (trial_daily_pool, trial_neuron_budget).
-- Revertir: update public.leo_ai_config set trial_credits = 5 where id; y volver a las funciones de 20261016001253_leo_ai_trial.sql.
alter table public.leo_ai_trial add column if not exists day date;
alter table public.leo_ai_config alter column trial_credits set default 6;
update public.leo_ai_config set trial_credits = 6 where id;

create or replace function public.leo_ai_trial_status(p_user uuid)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare
  cfg public.leo_ai_config%rowtype;
  v_member boolean;
  v_used int;
  v_ok boolean;
  v_day date := (now() at time zone 'utc')::date;
begin
  select * into cfg from public.leo_ai_config where id;
  select coalesce(is_member, false) into v_member from public.profiles where id = p_user;
  if not found or cfg.id is null then return jsonb_build_object('enabled', false, 'member', false); end if;
  v_used := coalesce((select used from public.leo_ai_trial where user_id = p_user and day = v_day), 0);
  v_ok := cfg.enabled and cfg.trial_enabled and not v_member
    and (cfg.public or exists (select 1 from public.leo_ai_testers t where t.user_id = p_user))
    and exists (select 1 from auth.users u where u.id = p_user and u.email_confirmed_at is not null);
  return jsonb_build_object(
    'enabled', v_ok,
    'member', v_member,
    'credits', cfg.trial_credits,
    'daily', true,
    'used', least(v_used, cfg.trial_credits),
    'remaining', greatest(cfg.trial_credits - v_used, 0)
  );
end;
$function$;

create or replace function public.leo_ai_finish(p_user uuid, p_request text, p_status text, p_answer jsonb, p_reason text, p_attempt integer)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare
  v_trial boolean;
  v_credits int;
  v_used int;
  v_day date;
begin
  update public.leo_ai_requests
    set status = p_status,
        answer = case when p_status = 'completed' then p_answer else null end,
        reason = case when p_status = 'failed' then left(p_reason, 30) else null end,
        updated_at = now()
    where user_id = p_user and request_id = p_request
      and status <> 'completed'
      and p_status in ('completed', 'failed')
      and (p_status = 'completed' or provider_attempts = p_attempt)
    returning trial, day into v_trial, v_day;

  if found and p_status = 'completed' and v_trial then
    select trial_credits into v_credits from public.leo_ai_config where id;
    insert into public.leo_ai_trial (user_id, used, first_used_at, last_used_at, day)
      values (p_user, 1, now(), now(), v_day)
      on conflict (user_id) do update
        set used = case when public.leo_ai_trial.day = excluded.day then public.leo_ai_trial.used + 1 else 1 end,
            day = excluded.day, last_used_at = now()
      returning used into v_used;
    if v_used >= coalesce(v_credits, 6) then
      update public.leo_ai_trial set exhausted_at = coalesce(exhausted_at, now()) where user_id = p_user;
    end if;
  end if;
end;
$function$;

create or replace function public.leo_ai_reserve(p_user uuid, p_day date)
 returns text language plpgsql security definer set search_path to 'public'
as $function$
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
    t_used := coalesce((select used from public.leo_ai_trial where user_id = p_user and day = p_day), 0);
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

revoke all on function public.leo_ai_trial_status(uuid) from public, anon, authenticated;
revoke all on function public.leo_ai_finish(uuid, text, text, jsonb, text, integer) from public, anon, authenticated;
revoke all on function public.leo_ai_reserve(uuid, date) from public, anon, authenticated;
