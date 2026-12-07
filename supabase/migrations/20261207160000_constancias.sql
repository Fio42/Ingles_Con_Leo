-- Constancias de finalización de curso (7 dic 2026, aprobado por Leo). Reutiliza academia_badges (evaluación calificada en
-- el servidor, aprobada con pass_pct): no hay otro sistema de cursos ni de exámenes. Privacidad: nada es público por
-- defecto; la verificación usa un código aleatorio de 96 bits y solo muestra datos si el alumno decidió compartirla.
create extension if not exists pgcrypto;

create table if not exists public.academia_constancias (
  codigo text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null,
  nombre text not null,
  score_pct int not null,
  aprobada_at timestamptz not null,
  emitida_at timestamptz not null default now(),
  compartida boolean not null default false,
  revocada boolean not null default false,
  unique (user_id, course_id)
);
alter table public.academia_constancias enable row level security;
revoke all on public.academia_constancias from anon, authenticated;

create or replace function public.constancia_nombre_valido(p text) returns text language sql immutable as $$
  select case when n ~ '^[[:alpha:]][[:alpha:] .''-]{1,58}[[:alpha:].]$' and n !~ '  ' then n else null end
  from (select regexp_replace(btrim(coalesce(p, '')), '\s+', ' ', 'g') n) x
$$;

create or replace function public.constancia_emitir(p_course text, p_nombre text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v_user uuid := auth.uid(); v_badge public.academia_badges%rowtype; v_nombre text := public.constancia_nombre_valido(p_nombre);
  v_row public.academia_constancias%rowtype; v_codigo text;
begin
  if v_user is null then return jsonb_build_object('ok', false, 'motivo', 'sin_sesion'); end if;
  if v_nombre is null then return jsonb_build_object('ok', false, 'motivo', 'nombre'); end if;
  select * into v_badge from public.academia_badges where user_id = v_user and course_id = p_course;
  if not found then return jsonb_build_object('ok', false, 'motivo', 'sin_aprobar'); end if;
  select * into v_row from public.academia_constancias where user_id = v_user and course_id = p_course;
  if found then
    if v_row.revocada then return jsonb_build_object('ok', false, 'motivo', 'revocada'); end if;
    update public.academia_constancias set nombre = v_nombre where codigo = v_row.codigo returning * into v_row;
  else
    v_codigo := upper(encode(extensions.gen_random_bytes(12), 'hex'));
    insert into public.academia_constancias (codigo, user_id, course_id, nombre, score_pct, aprobada_at)
      values (v_codigo, v_user, p_course, v_nombre, v_badge.score_pct, v_badge.awarded_at) returning * into v_row;
  end if;
  return jsonb_build_object('ok', true, 'codigo', v_row.codigo, 'curso', (select title from public.academia_courses where course_id = p_course),
    'course_id', v_row.course_id, 'nombre', v_row.nombre, 'score_pct', v_row.score_pct, 'aprobada_at', v_row.aprobada_at, 'compartida', v_row.compartida);
end $$;

create or replace function public.constancia_mias()
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('course_id', b.course_id, 'curso', c.title, 'score_pct', b.score_pct, 'aprobada_at', b.awarded_at,
    'codigo', k.codigo, 'nombre', k.nombre, 'compartida', coalesce(k.compartida, false), 'revocada', coalesce(k.revocada, false)) order by b.awarded_at), '[]'::jsonb)
  from public.academia_badges b
  left join public.academia_courses c on c.course_id = b.course_id
  left join public.academia_constancias k on k.user_id = b.user_id and k.course_id = b.course_id
  where b.user_id = auth.uid()
$$;

create or replace function public.constancia_compartir(p_codigo text, p_compartir boolean)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v_n int;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false); end if;
  update public.academia_constancias set compartida = coalesce(p_compartir, false)
    where codigo = upper(p_codigo) and user_id = auth.uid() and not revocada;
  get diagnostics v_n = row_count;
  return jsonb_build_object('ok', v_n = 1, 'compartida', coalesce(p_compartir, false));
end $$;

create or replace function public.constancia_verificar(p_codigo text)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare v public.academia_constancias%rowtype; v_c text := upper(regexp_replace(coalesce(p_codigo, ''), '[^0-9A-Fa-f]', '', 'g'));
begin
  if length(v_c) <> 24 then return jsonb_build_object('estado', 'no_encontrada'); end if;
  select * into v from public.academia_constancias where codigo = v_c;
  if not found or v.revocada then return jsonb_build_object('estado', 'no_encontrada'); end if;
  if not v.compartida then return jsonb_build_object('estado', 'privada'); end if;
  return jsonb_build_object('estado', 'valida', 'nombre', v.nombre, 'curso', (select title from public.academia_courses where course_id = v.course_id),
    'score_pct', v.score_pct, 'aprobada_at', v.aprobada_at, 'codigo', v.codigo);
end $$;

revoke all on function public.constancia_emitir(text, text), public.constancia_mias(), public.constancia_compartir(text, boolean), public.constancia_verificar(text) from public;
grant execute on function public.constancia_emitir(text, text), public.constancia_mias(), public.constancia_compartir(text, boolean) to authenticated;
grant execute on function public.constancia_verificar(text) to anon, authenticated;

-- Ajuste tras el asesor de seguridad (aplicado el mismo día): sin ejecución para anon en las funciones del alumno.
revoke execute on function public.constancia_emitir(text, text), public.constancia_mias(), public.constancia_compartir(text, boolean) from anon;
alter function public.constancia_nombre_valido(text) set search_path = public;
revoke execute on function public.constancia_nombre_valido(text) from anon, authenticated, public;
revoke execute on function public.riso_conv_reserve(uuid, text, numeric), public.riso_conv_finish(uuid, text, boolean, int, int, numeric, jsonb) from anon, authenticated;
