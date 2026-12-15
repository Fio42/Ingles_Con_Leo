-- Riso: medición de las respuestas sin IA, valoraciones 👍/👎 e informe para el reporte semanal (15 dic 2026).
-- No toca pagos, membresías ni datos existentes. Solo agrega 2 tablas, 3 funciones y 1 vista.
-- Revertir: tools/riso/revertir_medicion.sql

-- 1) Conteo agregado por día (sin texto, sin cuenta). shard reparte la escritura para que muchos alumnos a la vez no
--    esperen por la misma fila.
create table if not exists public.riso_uso (
  day date not null,
  plan text not null,          -- visitante | gratis | miembro (lo decide el servidor, no el navegador)
  resultado text not null,     -- tutor | tema | nodo | mapa | nose | texto | conversacion | repaso
  intencion text not null default '',
  shard smallint not null default 0,
  n integer not null default 0,
  votos_si integer not null default 0,
  votos_no integer not null default 0,
  primary key (day, plan, resultado, intencion, shard)
);
alter table public.riso_uso enable row level security;   -- sin políticas: nadie la lee desde el navegador
revoke all on public.riso_uso from anon, authenticated;

-- 2) Días en que cada alumno con cuenta usó a Riso (solo un número por día). Sirve para comparar activación,
--    retención y conversión de quien usa a Riso con quien no. Se borra con la cuenta.
create table if not exists public.riso_uso_alumno (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  n integer not null default 0,
  primary key (user_id, day)
);
alter table public.riso_uso_alumno enable row level security;
revoke all on public.riso_uso_alumno from anon, authenticated;

create or replace function public._riso_plan() returns text language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then 'visitante'
              when coalesce((select is_member from public.profiles where id = auth.uid()), false) then 'miembro'
              else 'gratis' end;
$$;
revoke all on function public._riso_plan() from public, anon, authenticated;

-- 3) Contar una respuesta de Riso (llamada desde chatbot.js después de responder, sin esperar).
create or replace function public.riso_contar(p_resultado text, p_intencion text)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_day date := (now() at time zone 'America/Bogota')::date;
  v_res text; v_int text; v_plan text; v_shard smallint := floor(random() * 8)::smallint; v_n int;
begin
  v_res := case when p_resultado in ('tutor','tema','nodo','mapa','nose','texto','conversacion','repaso') then p_resultado else null end;
  if v_res is null then return false; end if;
  v_int := left(regexp_replace(lower(coalesce(p_intencion, '')), '[^a-z0-9_-]', '', 'g'), 30);
  v_plan := public._riso_plan();
  update public.riso_uso set n = least(n + 1, 2000000000)
   where day = v_day and plan = v_plan and resultado = v_res and intencion = v_int and shard = v_shard;
  if not found then
    -- tope de claves por día: la intención la manda el navegador, así que no se deja crecer la tabla sin límite
    if (select count(*) from public.riso_uso where day = v_day) >= 4000 then v_int := 'otra'; end if;
    insert into public.riso_uso (day, plan, resultado, intencion, shard, n) values (v_day, v_plan, v_res, v_int, v_shard, 1)
    on conflict (day, plan, resultado, intencion, shard) do update set n = least(public.riso_uso.n + 1, 2000000000);
  end if;
  if auth.uid() is not null then
    insert into public.riso_uso_alumno (user_id, day, n) values (auth.uid(), v_day, 1)
    on conflict (user_id, day) do update set n = least(public.riso_uso_alumno.n + 1, 1000)
    returning n into v_n;
  end if;
  return true;
end; $$;
revoke all on function public.riso_contar(text, text) from public;
grant execute on function public.riso_contar(text, text) to anon, authenticated;

-- 4) Valorar una respuesta sin IA: 👍 solo suma; 👎 suma y guarda pregunta y respuesta (limpias, sin datos de la cuenta)
--    en riso_reportes para revisarlas. Tope global de 300 reportes por día.
create or replace function public.riso_valorar(p_voto integer, p_resultado text, p_intencion text, p_pregunta text, p_respuesta text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_day date := (now() at time zone 'America/Bogota')::date;
  v_res text; v_int text; v_plan text;
begin
  if p_voto not in (1, -1) then return 'bad_voto'; end if;
  v_res := case when p_resultado in ('tutor','tema','nodo','mapa','nose','texto','conversacion','repaso') then p_resultado else 'texto' end;
  v_int := left(regexp_replace(lower(coalesce(p_intencion, '')), '[^a-z0-9_-]', '', 'g'), 30);
  v_plan := public._riso_plan();
  if (select count(*) from public.riso_uso where day = v_day) >= 4000 then v_int := 'otra'; end if;
  insert into public.riso_uso (day, plan, resultado, intencion, shard, n, votos_si, votos_no)
  values (v_day, v_plan, v_res, v_int, 0, 0, case when p_voto = 1 then 1 else 0 end, case when p_voto = -1 then 1 else 0 end)
  on conflict (day, plan, resultado, intencion, shard) do update
    set votos_si = least(public.riso_uso.votos_si + case when p_voto = 1 then 1 else 0 end, 2000000000),
        votos_no = least(public.riso_uso.votos_no + case when p_voto = -1 then 1 else 0 end, 2000000000);
  if p_voto = -1 then
    if (select count(*) from public.riso_reportes where origen = 'local' and creado >= now() - interval '1 day') >= 300 then return 'cupo'; end if;
    insert into public.riso_reportes (origen, capa, intencion, tema, plan, item, pregunta, respuesta)
    values ('local', 'local', v_int, v_res, v_plan, '', public.riso_limpiar_texto(p_pregunta, 300), public.riso_limpiar_texto(p_respuesta, 1200));
  end if;
  return 'ok';
end; $$;
revoke all on function public.riso_valorar(integer, text, text, text, text) from public;
grant execute on function public.riso_valorar(integer, text, text, text, text) to anon, authenticated;

-- 5) Resumen diario (revisión diaria) y semanal (reporte de los lunes). Solo el servidor (service_role) los lee.
create or replace view public.riso_metricas_dia with (security_invoker = true) as
select d.day,
       coalesce(sum(u.n), 0) as preguntas_sin_ia,
       coalesce(sum(u.n) filter (where u.resultado = 'nose'), 0) as sin_respuesta,
       coalesce(sum(u.votos_si), 0) as votos_si,
       coalesce(sum(u.votos_no), 0) as votos_no,
       (select coalesce(sum(m.n), 0) from public.riso_metricas_diarias m where m.day = d.day and m.capa = 'ia') as respuestas_ia,
       (select count(*) from public.riso_sin_respuesta s where s.primera::date = d.day) as sin_respuesta_nuevas,
       (select count(*) from public.riso_uso_alumno a where a.day = d.day and not public.es_cuenta_prueba(a.user_id)) as alumnos_con_cuenta
from (select distinct day from public.riso_uso) d
left join public.riso_uso u on u.day = d.day
group by d.day;
revoke all on public.riso_metricas_dia from anon, authenticated;

create or replace function public.riso_informe(p_desde date, p_hasta date)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  with uso as (
    select * from public.riso_uso where day between p_desde and p_hasta
  ), usuarios as (   -- alumnos (sin cuentas de prueba) que usaron a Riso: sin IA, chat con IA o explicaciones de errores
    select distinct user_id from public.riso_uso_alumno where day between p_desde and p_hasta
    union select distinct user_id from public.riso_chat_usage where day between p_desde and p_hasta
  ), cohorte as (    -- cuentas nuevas del periodo; usaron Riso = en sus primeros 7 días
    select p.id, p.created_at, p.is_member, p.member_since,
           exists (select 1 from public.riso_uso_alumno a where a.user_id = p.id and a.day between (p.created_at at time zone 'America/Bogota')::date and (p.created_at at time zone 'America/Bogota')::date + 6)
        or exists (select 1 from public.riso_chat_usage c where c.user_id = p.id and c.day between (p.created_at at time zone 'America/Bogota')::date and (p.created_at at time zone 'America/Bogota')::date + 6) as con_riso,
           exists (select 1 from public.progress_sessions s where s.user_id = p.id and s.created_at < p.created_at + interval '24 hours') as activo_24h,
           exists (select 1 from public.progress_sessions s where s.user_id = p.id and s.created_at >= p.created_at + interval '7 days' and s.created_at < p.created_at + interval '14 days') as volvio_d7,
           (p.created_at + interval '14 days' <= now()) as d7_elegible,
           (p.is_member and p.member_since is not null and p.member_since < p.created_at + interval '30 days') as miembro_30d
    from public.profiles_reales p
    where (p.created_at at time zone 'America/Bogota')::date between p_desde and p_hasta
  )
  select jsonb_build_object(
    'periodo', jsonb_build_object('desde', p_desde, 'hasta', p_hasta),
    'sin_ia', jsonb_build_object(
      'preguntas', (select coalesce(sum(n), 0) from uso),
      'sin_respuesta', (select coalesce(sum(n), 0) from uso where resultado = 'nose'),
      'pct_respondidas', (select case when sum(n) > 0 then round(100.0 * (1 - coalesce(sum(n) filter (where resultado = 'nose'), 0)::numeric / sum(n)), 1) end from uso),
      'por_plan', (select coalesce(jsonb_object_agg(plan, t), '{}') from (select plan, sum(n) t from uso group by plan) x),
      'por_resultado', (select coalesce(jsonb_object_agg(resultado, t), '{}') from (select resultado, sum(n) t from uso group by resultado) x),
      'votos_si', (select coalesce(sum(votos_si), 0) from uso),
      'votos_no', (select coalesce(sum(votos_no), 0) from uso)),
    'con_ia', jsonb_build_object(
      'respuestas', (select coalesce(sum(n), 0) from public.riso_metricas_diarias where day between p_desde and p_hasta and capa = 'ia'),
      'neuronas', (select coalesce(sum(neuronas), 0) from public.riso_metricas_diarias where day between p_desde and p_hasta),
      'votos_no', (select coalesce(sum(votos_neg), 0) from public.riso_metricas_diarias where day between p_desde and p_hasta)),
    'preguntas_sin_respuesta', jsonb_build_object(
      'nuevas', (select count(*) from public.riso_sin_respuesta where primera::date between p_desde and p_hasta),
      'pendientes_de_revisar', (select count(*) from public.riso_sin_respuesta where not revisada),
      'reportes_no_ayudo_sin_revisar', (select count(*) from public.riso_reportes where not revisado)),
    'alumnos_que_usaron_riso', (select count(*) from usuarios u where not public.es_cuenta_prueba(u.user_id)),
    'cuentas_nuevas', jsonb_build_object(
      'nota', 'Asociación, no causa: quien usa a Riso ya puede ser más activo. Con menos de 30 cuentas por grupo no se concluye.',
      'con_riso', (select jsonb_build_object('n', count(*), 'activas_24h', count(*) filter (where activo_24h), 'd7_elegibles', count(*) filter (where d7_elegible), 'volvieron_d7', count(*) filter (where d7_elegible and volvio_d7), 'miembros_30d', count(*) filter (where miembro_30d)) from cohorte where con_riso),
      'sin_riso', (select jsonb_build_object('n', count(*), 'activas_24h', count(*) filter (where activo_24h), 'd7_elegibles', count(*) filter (where d7_elegible), 'volvieron_d7', count(*) filter (where d7_elegible and volvio_d7), 'miembros_30d', count(*) filter (where miembro_30d)) from cohorte where not con_riso))
  ) into r;
  return r;
end; $$;
revoke all on function public.riso_informe(date, date) from public, anon, authenticated;
grant execute on function public.riso_informe(date, date) to service_role;
