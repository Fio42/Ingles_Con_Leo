-- Réplica mínima local de Supabase para probar la migración de experiencia (NO es la base real)
create extension if not exists pgcrypto;
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin bypassrls; end if;
end $$;
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key, created_at timestamptz not null default now());
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;

create table if not exists public.profiles (id uuid primary key references auth.users(id) on delete cascade, is_member boolean default false, member_since timestamptz, created_at timestamptz default now(), free_daily_count int default 0, free_daily_date date);
create table if not exists public.progress_sessions (id bigserial primary key, user_id uuid references auth.users(id) on delete cascade, skill text, level text, topics jsonb, date date, started_at bigint, duration_ms bigint, results jsonb, created_at timestamptz default now(), tier text);
create unique index if not exists progress_sessions_user_started_skill_uidx on public.progress_sessions (user_id, started_at, skill) where started_at is not null;
create index if not exists progress_sessions_user_id_idx on public.progress_sessions (user_id);
create table if not exists public.academia_progress (user_id uuid references auth.users(id) on delete cascade, course_id text, state jsonb default '{}'::jsonb, version int default 1, updated_at timestamptz default now(), primary key (user_id, course_id));
create table if not exists public.academia_exam_attempts (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade, course_id text, item_ids text[], started_at timestamptz default now(), submitted_at timestamptz, score_pct int, passed boolean, per_topic jsonb);
create table if not exists public.mistake_stats (id bigserial primary key, user_id uuid references auth.users(id) on delete cascade, item_id text, kind text, topic text, fail_count int default 0, correct_streak int default 0, status text default 'active', last_correct boolean, recovered_at timestamptz, last_seen_at timestamptz default now(), updated_at timestamptz default now(), unique (user_id, item_id));
create table if not exists public.user_tema (user_id uuid references auth.users(id) on delete cascade, tema_id text, mejoro_at timestamptz, primary key (user_id, tema_id));
-- Permisos como en Supabase: las tablas existentes se pueden leer/escribir con RLS (aquí abiertas: no son objeto de la prueba)
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
