-- Riso · respaldo con IA en las conversaciones guiadas (modo conv_check de leo-ai). 7 dic 2026, aprobado por Leo.
-- Topes PROPIOS (no gasta el cupo del chat de Riso de cada alumno) y techo COMPARTIDO con Riso (riso_ceiling_pct de las
-- neuronas gratis), de modo que Leo AI («Explícame más») siempre conserva su margen. allow_paid sigue mandando: sin pago.
alter table public.leo_ai_config
  add column if not exists conv_enabled boolean not null default true,
  add column if not exists conv_member_daily int not null default 30,
  add column if not exists conv_global_daily int not null default 200,
  add column if not exists conv_neuron_budget numeric not null default 2000;

create table if not exists public.riso_conv_requests (
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id text not null,
  day date not null,
  est_neurons numeric not null default 0,
  status text not null default 'processing',
  answer jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, request_id)
);
create table if not exists public.riso_conv_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  count int not null default 0,
  primary key (user_id, day)
);
alter table public.riso_conv_requests enable row level security;
alter table public.riso_conv_usage enable row level security;
revoke all on public.riso_conv_requests, public.riso_conv_usage from anon, authenticated;

create or replace function public.riso_conv_reserve(p_user uuid, p_request text, p_est_neurons numeric)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare
  cfg public.leo_ai_config%rowtype;
  v_day date := (now() at time zone 'utc')::date;
  v_member boolean;
  v_req public.riso_conv_requests%rowtype;
  v_mine int; v_today int; v_conv numeric; v_inflight numeric; v_all numeric; v_ceiling numeric;
  v_est numeric := greatest(coalesce(p_est_neurons, 0), 1);
  v_exento boolean := public.ai_sin_limite_individual(p_user);
begin
  if p_request is null or p_request !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('status', 'bad_request'); end if;
  if v_est > 40 then return jsonb_build_object('status', 'too_long'); end if;
  select * into cfg from public.leo_ai_config where id;
  if not found or not cfg.enabled or not cfg.conv_enabled then return jsonb_build_object('status', 'disabled'); end if;
  select coalesce(is_member, false) into v_member from public.profiles where id = p_user;
  if not found or not v_member then return jsonb_build_object('status', 'not_allowed'); end if;

  insert into public.ai_usage_daily (day, provider) values (v_day, 'conv_reserved') on conflict do nothing;
  perform 1 from public.ai_usage_daily where day = v_day and provider = 'conv_reserved' for update;

  update public.riso_conv_requests set status = 'failed', updated_at = now()
    where status = 'processing' and updated_at < now() - interval '120 seconds';
  delete from public.riso_conv_requests where updated_at < now() - interval '15 minutes';

  select * into v_req from public.riso_conv_requests where user_id = p_user and request_id = p_request;
  if found then
    if v_req.status = 'completed' then return jsonb_build_object('status', 'duplicate', 'answer', v_req.answer); end if;
    if v_req.status = 'processing' then return jsonb_build_object('status', 'in_progress'); end if;
    delete from public.riso_conv_requests where user_id = p_user and request_id = p_request;
  end if;

  if not v_exento then
    select coalesce((select count from public.riso_conv_usage where user_id = p_user and day = v_day), 0)
         + (select count(*) from public.riso_conv_requests where user_id = p_user and day = v_day and status = 'processing')
      into v_mine;
    if v_mine >= cfg.conv_member_daily then return jsonb_build_object('status', 'user_limit'); end if;
  end if;
  select coalesce(sum(count), 0) into v_today from public.riso_conv_usage where day = v_day;
  select v_today + count(*) into v_today from public.riso_conv_requests where day = v_day and status = 'processing';
  if v_today >= cfg.conv_global_daily then return jsonb_build_object('status', 'global_limit'); end if;

  select coalesce(sum(est_neurons), 0) into v_inflight from public.riso_conv_requests where day = v_day and status = 'processing';
  select coalesce(sum(neurons), 0) into v_conv from public.ai_usage_daily where day = v_day and provider = 'cloudflare:conv';
  if v_conv + v_inflight + v_est > cfg.conv_neuron_budget then return jsonb_build_object('status', 'conv_budget'); end if;
  v_all := public.ai_neurons_today(v_day);
  v_ceiling := cfg.free_neurons_daily * cfg.riso_ceiling_pct / 100.0 + case when cfg.allow_paid then cfg.paid_daily_neurons else 0 end;
  if v_all + v_inflight + v_est > v_ceiling then return jsonb_build_object('status', 'shared_ceiling'); end if;

  insert into public.riso_conv_requests (user_id, request_id, day, est_neurons) values (p_user, p_request, v_day, v_est);
  update public.ai_usage_daily set requests = requests + 1 where day = v_day and provider = 'conv_reserved';
  return jsonb_build_object('status', 'ok', 'day', v_day);
end $$;

create or replace function public.riso_conv_finish(p_user uuid, p_request text, p_ok boolean, p_input int, p_output int, p_neurons numeric, p_answer jsonb)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v_day date;
begin
  update public.riso_conv_requests set status = case when p_ok then 'completed' else 'failed' end, answer = case when p_ok then p_answer else null end, updated_at = now()
    where user_id = p_user and request_id = p_request returning day into v_day;
  if v_day is null then return; end if;
  insert into public.riso_conv_usage (user_id, day, count) values (p_user, v_day, 1)
    on conflict (user_id, day) do update set count = public.riso_conv_usage.count + 1;
  insert into public.ai_usage_daily (day, provider, requests, input_tokens, output_tokens, neurons)
    values (v_day, 'cloudflare:conv', 1, greatest(coalesce(p_input, 0), 0), greatest(coalesce(p_output, 0), 0), greatest(coalesce(p_neurons, 0), 0))
    on conflict (day, provider) do update set requests = public.ai_usage_daily.requests + 1,
      input_tokens = public.ai_usage_daily.input_tokens + excluded.input_tokens,
      output_tokens = public.ai_usage_daily.output_tokens + excluded.output_tokens,
      neurons = public.ai_usage_daily.neurons + excluded.neurons;
end $$;

revoke all on function public.riso_conv_reserve(uuid, text, numeric) from public, anon, authenticated;
revoke all on function public.riso_conv_finish(uuid, text, boolean, int, int, numeric, jsonb) from public, anon, authenticated;
grant execute on function public.riso_conv_reserve(uuid, text, numeric) to service_role;
grant execute on function public.riso_conv_finish(uuid, text, boolean, int, int, numeric, jsonb) to service_role;
