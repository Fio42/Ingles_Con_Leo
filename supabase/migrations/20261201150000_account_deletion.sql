-- Inglés con Leo · Eliminación de cuenta (2026-12-01)
-- Requisito de Google Play y derecho de supresión de la política de privacidad.
-- Plazo máximo: 7 días naturales (due_at). Hoy se procesa a mano (icl_procesar_eliminacion);
-- para automatizar basta con una tarea de pg_cron que llame a la función con action 'process_due'.
-- Separado de cancelar la membresía: pedir la eliminación corta las renovaciones y borra la cuenta;
-- cancelar la membresía no borra nada.

create table if not exists public.account_deletion_requests (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid,                                   -- sin FK: el registro sobrevive al borrado (comprobante)
  email              text not null,
  status             text not null default 'received'
                     check (status in ('received', 'completed', 'cancelled', 'failed')),
  source             text not null default 'web'
                     check (source in ('web', 'app_android', 'pwa', 'email')),
  reason             text check (reason is null or char_length(reason) <= 500),
  requested_at       timestamptz not null default now(),
  due_at             timestamptz not null default (now() + interval '7 days'),
  subscriptions      jsonb not null default '{}'::jsonb,     -- ids de pasarela y resultado de la cancelación
  received_email_at  timestamptz,
  admin_notified_at  timestamptz,
  completed_at       timestamptz,
  completed_email_at timestamptz,
  deleted_counts     jsonb,
  last_error         text
);

comment on table public.account_deletion_requests is
  'Solicitudes de eliminación de cuenta. Se conservan como comprobante legal (correo, fechas, pasarela) después de borrar la cuenta.';

create unique index if not exists account_deletion_one_open
  on public.account_deletion_requests (user_id) where status = 'received';
create index if not exists account_deletion_due
  on public.account_deletion_requests (due_at) where status = 'received';

alter table public.account_deletion_requests enable row level security;
revoke all on public.account_deletion_requests from anon, authenticated;
grant select on public.account_deletion_requests to authenticated;
drop policy if exists account_deletion_select_own on public.account_deletion_requests;
create policy account_deletion_select_own on public.account_deletion_requests
  for select to authenticated using ((select auth.uid()) = user_id);

-- Borra los datos de la cuenta. Solo la llama la función account-deletion (service_role).
-- Casi todas las tablas se borran en cascada con auth.users; aquí se limpia lo que no tiene cascada
-- y se anonimiza lo público (comentarios) para no romper hilos de respuestas.
create or replace function public.icl_delete_account_data(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.account_deletion_requests%rowtype;
  n_comments int := 0; n_reports int := 0; n_react int := 0; n_react2 int := 0; n_recovery int := 0; n_auth int := 0;
  counts jsonb;
begin
  select * into r from public.account_deletion_requests where id = p_request_id for update;
  if not found then raise exception 'request_not_found'; end if;
  if r.status <> 'received' then raise exception 'request_not_open'; end if;
  if r.user_id is null then raise exception 'request_without_user'; end if;

  update public.article_comments set display_name = 'Usuario eliminado' where user_id = r.user_id;
  get diagnostics n_comments = row_count;
  update public.leobot_reports set email = null where user_id = r.user_id;
  get diagnostics n_reports = row_count;
  delete from public.member_reactivation_log where user_id = r.user_id;
  get diagnostics n_react = row_count;
  delete from public.member_reactivation_results where user_id = r.user_id;
  get diagnostics n_react2 = row_count;
  delete from public.payment_recovery where user_id = r.user_id;
  get diagnostics n_recovery = row_count;

  -- profiles, progreso, academia, errores, encuestas, Riso, etc. se borran en cascada
  delete from auth.users where id = r.user_id;
  get diagnostics n_auth = row_count;

  counts := jsonb_build_object('auth_user', n_auth, 'comments_anonymized', n_comments, 'reports_email_removed', n_reports,
                               'reactivation_log', n_react, 'reactivation_results', n_react2, 'payment_recovery', n_recovery);
  update public.account_deletion_requests
     set status = 'completed', completed_at = now(), deleted_counts = counts, last_error = null
   where id = p_request_id;
  return counts;
end;
$$;
revoke all on function public.icl_delete_account_data(uuid) from public, anon, authenticated;
grant execute on function public.icl_delete_account_data(uuid) to service_role;

-- Para Leo (SQL Editor) o para Claude: procesa UNA solicitud ya revisada.
-- Llama a la función account-deletion con la llave interna (como las demás tareas programadas),
-- que vuelve a revisar las suscripciones, borra los datos y envía el correo de confirmación.
--   select public.icl_procesar_eliminacion('<id de la solicitud>');
create or replace function public.icl_procesar_eliminacion(p_request_id uuid)
returns bigint
language sql
security definer
set search_path = ''
as $$
  select net.http_post(
    url := 'https://iviksyhzhiygkuaojply.supabase.co/functions/v1/account-deletion',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-internal-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'internal_functions_secret')),
    body := jsonb_build_object('action', 'process', 'request_id', p_request_id),
    timeout_milliseconds := 60000
  );
$$;
revoke all on function public.icl_procesar_eliminacion(uuid) from public, anon, authenticated;
