-- =====================================================================================================
-- Experiencia y Nivel de práctica (fase 1 + función de invitados de la fase 2)
-- Diseño aprobado por Leo el 14 dic 2026. NO aplicar en producción sin su autorización expresa.
--
-- Principio: «Todo tu esfuerzo suma. Tu progreso nunca se pierde».
--   * xp_movimientos es un libro contable SOLO de inserción. Clave única (alumno, origen, id del origen):
--     procesar dos veces lo mismo no suma dos veces (idempotencia). No hay movimientos negativos.
--   * xp_saldo guarda el total y el nivel máximo alcanzado. El nivel mostrado = mayor(nivel_max, nivel del total):
--     aunque cambie la escala, nadie baja.
--   * xp_dia lleva los contadores de cada día (topes) y se bloquea al sumar (dos pestañas no saltan los topes).
--   * El navegador nunca escribe experiencia: solo la lee (RLS) y llama a dos funciones (resumen e importación
--     de invitado). Todo lo demás lo hacen disparadores en el servidor a partir de lo que ya se guarda.
--   * Los disparadores nunca rompen el guardado original: cualquier error se convierte en aviso y la
--     experiencia se recupera después con xp_reprocesar_usuario / xp_cargar_historial (solo suman lo que falta).
--
-- Reglas v1 (por día, hora de Bogotá):
--   practicar 10 · volver otro día 10 · ejercicio respondido 1 (tope 20, una vez por ejercicio y día,
--   mismo valor acierte o falle) · bono de 6 ejercicios 15 (NO es la meta personal de minutos de
--   los miembros, que no cambia) · lección nueva 10 (tope 3) ·
--   error corregido 5 (tope 6) · tema mejorado 15 (tope 2) · examen de curso aprobado 40 (una vez por curso).
--   Señal de respuestas demasiado rápidas: si una sesión promedia < 2 s por respuesta, cuenta como máximo
--   1 ejercicio por cada 2 s de duración. No se castiga ni se marca al alumno: solo no se cuenta lo dudoso.
-- Escala: hasta el nivel 30, el siguiente cuesta 10 x nivel actual (umbral 5n(n-1)); desde el 30, 300 por nivel.
-- Sin nivel máximo.
-- =====================================================================================================

-- ---------- Tablas ----------
create table if not exists public.xp_movimientos (
  user_id   uuid        not null,
  origen    text        not null check (origen in ('practica','regreso','ejercicios','meta','leccion','error','tema','examen','invitado')),
  origen_id text        not null,
  dia       date        not null,
  xp        integer     not null check (xp > 0 and xp <= 500),
  regla     smallint    not null default 1,
  creado    timestamptz not null default now(),
  primary key (user_id, origen, origen_id)
) partition by hash (user_id);

do $$ declare i int; begin
  for i in 0..15 loop
    execute format('create table if not exists public.xp_movimientos_p%s partition of public.xp_movimientos for values with (modulus 16, remainder %s)', i, i);
  end loop;
end $$;
create index if not exists xp_movimientos_user_dia_idx on public.xp_movimientos (user_id, dia);

create table if not exists public.xp_dia (
  user_id    uuid     not null,
  dia        date     not null,
  xp         integer  not null default 0,
  ejercicios smallint not null default 0,
  items      text[]   not null default '{}',
  lecciones  smallint not null default 0,
  errores    smallint not null default 0,
  temas      smallint not null default 0,
  rapidas    smallint not null default 0,      -- señal (no prueba) de respuestas demasiado rápidas: solo para revisar
  practico   boolean  not null default false,
  volvio     boolean  not null default false,
  meta       boolean  not null default false,
  primary key (user_id, dia)
) partition by hash (user_id);

do $$ declare i int; begin
  for i in 0..15 loop
    execute format('create table if not exists public.xp_dia_p%s partition of public.xp_dia for values with (modulus 16, remainder %s)', i, i);
  end loop;
end $$;

create table if not exists public.xp_saldo (
  user_id            uuid        primary key references auth.users(id) on delete cascade,
  total              bigint      not null default 0 check (total >= 0),
  nivel_max          integer     not null default 1 check (nivel_max >= 1),
  primer_dia         date,
  ultimo_dia         date,
  invitado_importado boolean     not null default false,
  actualizado        timestamptz not null default now()
);

-- Al eliminar la cuenta (privacidad) se borra su experiencia como el resto de sus datos.
create or replace function public.xp__borrar_cuenta() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.xp_movimientos where user_id = old.id;
  delete from public.xp_dia where user_id = old.id;
  return old;
end $$;
drop trigger if exists xp_borrar_cuenta on auth.users;
create trigger xp_borrar_cuenta after delete on auth.users for each row execute function public.xp__borrar_cuenta();


-- Configuración: la carga histórica se usa UNA vez al lanzar. Después se cierra (xp_cerrar_historial) y ninguna
-- recuperación posterior vuelve a aceptar fechas antiguas, así nadie puede crear historial falso para que se le reconozca.
create table if not exists public.xp_config (clave text primary key, valor text not null, cambiado timestamptz not null default now());
alter table public.xp_config enable row level security;
revoke all on public.xp_config from anon, authenticated;

-- ---------- Permisos: el navegador solo LEE lo suyo ----------
alter table public.xp_movimientos enable row level security;
alter table public.xp_dia         enable row level security;
alter table public.xp_saldo       enable row level security;
revoke all on public.xp_movimientos, public.xp_dia, public.xp_saldo from anon, authenticated;
do $$ declare i int; begin
  for i in 0..15 loop
    execute format('revoke all on public.xp_movimientos_p%s, public.xp_dia_p%s from anon, authenticated', i, i);
    execute format('alter table public.xp_movimientos_p%s enable row level security', i);   -- particiones también cerradas
    execute format('alter table public.xp_dia_p%s enable row level security', i);
  end loop;
end $$;
grant select on public.xp_movimientos, public.xp_dia, public.xp_saldo to authenticated;
drop policy if exists xp_mov_leer on public.xp_movimientos;
drop policy if exists xp_dia_leer on public.xp_dia;
drop policy if exists xp_saldo_leer on public.xp_saldo;
create policy xp_mov_leer   on public.xp_movimientos for select to authenticated using (user_id = auth.uid());
create policy xp_dia_leer   on public.xp_dia         for select to authenticated using (user_id = auth.uid());
create policy xp_saldo_leer on public.xp_saldo       for select to authenticated using (user_id = auth.uid());

-- ---------- Escala ----------
create or replace function public.xp_umbral(n integer) returns bigint
language sql immutable parallel safe as $$
  select case when n <= 1 then 0::bigint
              when n <= 30 then (5::bigint * n * (n - 1))
              else 4350::bigint + 300::bigint * (n - 30) end $$;

create or replace function public.xp_nivel(total bigint) returns integer
language plpgsql immutable parallel safe as $$
declare n integer;
begin
  if total is null or total < 10 then return 1; end if;
  if total >= 4350 then return 30 + ((total - 4350) / 300)::integer; end if;
  n := floor((1 + sqrt(1 + 0.8 * total)) / 2)::integer;           -- aproximación y ajuste exacto
  while public.xp_umbral(n + 1) <= total loop n := n + 1; end loop;
  while n > 1 and public.xp_umbral(n) > total loop n := n - 1; end loop;
  return n;
end $$;

create or replace function public.xp__hoy() returns date
language sql stable as $$ select (now() at time zone 'America/Bogota')::date $$;

create or replace function public.xp__dia_de(ts timestamptz) returns date
language sql immutable as $$ select (ts at time zone 'America/Bogota')::date $$;


-- Ventana de fechas creíbles. En vivo (disparadores) solo se aceptan días desde 15 días atrás (las sesiones
-- pendientes de subir se guardan hasta 14 días) hasta mañana, y nunca antes de que existiera la cuenta:
-- así nadie puede inventarse un historial antiguo para sumar experiencia. La carga histórica (solo servidor)
-- activa xp.historial para reconocer todo el pasado real.
create or replace function public.xp__dia_valido(p_user uuid, p_dia date) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare creado date;
begin
  if p_dia is null or p_dia > public.xp__hoy() + 1 then return false; end if;
  select public.xp__dia_de(created_at) into creado from auth.users where id = p_user;
  if creado is null or p_dia < creado - 1 then return false; end if;
  if coalesce(current_setting('xp.historial', true), '') <> 'on' and p_dia < public.xp__hoy() - 15 then return false; end if;
  return true;
end $$;

-- ---------- Núcleo (solo servidor) ----------
-- Bloquea (y crea si falta) la fila del día.
create or replace function public.xp__dia_bloquear(p_user uuid, p_dia date) returns public.xp_dia
language plpgsql security definer set search_path = public as $$
declare d public.xp_dia;
begin
  insert into public.xp_dia(user_id, dia) values (p_user, p_dia) on conflict do nothing;
  select * into d from public.xp_dia where user_id = p_user and dia = p_dia for update;
  return d;
end $$;

-- Anota un movimiento una sola vez y sube el saldo en la misma transacción. Devuelve true si sumó.
create or replace function public.xp__anotar(p_user uuid, p_origen text, p_id text, p_dia date, p_xp integer)
returns boolean
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if p_user is null or p_xp is null or p_xp <= 0 then return false; end if;
  if not exists (select 1 from auth.users where id = p_user) then return false; end if;
  insert into public.xp_movimientos(user_id, origen, origen_id, dia, xp) values (p_user, p_origen, p_id, p_dia, p_xp)
    on conflict do nothing;
  get diagnostics n = row_count;
  if n = 0 then return false; end if;
  insert into public.xp_saldo as s (user_id, total, nivel_max, primer_dia, ultimo_dia)
    values (p_user, p_xp, public.xp_nivel(p_xp), p_dia, p_dia)
  on conflict (user_id) do update set
    total       = s.total + excluded.total,
    nivel_max   = greatest(s.nivel_max, public.xp_nivel(s.total + excluded.total)),
    primer_dia  = least(coalesce(s.primer_dia, excluded.primer_dia), excluded.primer_dia),
    ultimo_dia  = greatest(coalesce(s.ultimo_dia, excluded.ultimo_dia), excluded.ultimo_dia),
    actualizado = now();
  update public.xp_dia set xp = xp + p_xp where user_id = p_user and dia = p_dia;
  return true;
end $$;

-- Bonos de actividad del día: practicar (10) y volver otro día (10). Si el día llega tarde (una sesión
-- pendiente que se sube después), también reconoce el regreso del siguiente día practicado que no lo tenía.
create or replace function public.xp__actividad(p_user uuid, p_dia date)
returns void
language plpgsql security definer set search_path = public as $$
declare d public.xp_dia; sig date;
begin
  d := public.xp__dia_bloquear(p_user, p_dia);
  if not d.practico then
    if public.xp__anotar(p_user, 'practica', p_dia::text, p_dia, 10) then
      update public.xp_dia set practico = true where user_id = p_user and dia = p_dia;
    else
      update public.xp_dia set practico = true where user_id = p_user and dia = p_dia;   -- ya estaba reconocido
    end if;
  end if;
  if not d.volvio and exists (select 1 from public.xp_dia where user_id = p_user and dia < p_dia and practico) then
    perform public.xp__anotar(p_user, 'regreso', p_dia::text, p_dia, 10);
    update public.xp_dia set volvio = true where user_id = p_user and dia = p_dia;
  end if;
  select dia into sig from public.xp_dia where user_id = p_user and dia > p_dia and practico and not volvio order by dia limit 1;
  if sig is not null then
    perform public.xp__dia_bloquear(p_user, sig);
    perform public.xp__anotar(p_user, 'regreso', sig::text, sig, 10);
    update public.xp_dia set volvio = true where user_id = p_user and dia = sig;
  end if;
end $$;

-- Bono de 6 ejercicios (origen 'meta'): 6 ejercicios contados en el día, misma regla para cuentas gratis y miembros.
-- Es distinto de la meta diaria en minutos que eligen los miembros: esa meta no se toca ni da XP por sí sola.
create or replace function public.xp__meta(p_user uuid, p_dia date)
returns void
language plpgsql security definer set search_path = public as $$
declare d public.xp_dia;
begin
  select * into d from public.xp_dia where user_id = p_user and dia = p_dia for update;
  if found and not d.meta and d.ejercicios >= 6 then
    perform public.xp__anotar(p_user, 'meta', p_dia::text, p_dia, 15);
    update public.xp_dia set meta = true where user_id = p_user and dia = p_dia;
  end if;
end $$;

-- Una sesión de práctica (o de una lección de la academia, que también guarda sus ejercicios).
create or replace function public.xp_procesar_sesion(p_id bigint)
returns integer
language plpgsql security definer set search_path = public as $$
declare s public.progress_sessions; d public.xp_dia; v_dia date; n integer; permitidos integer;
        nuevos text[]; cuenta integer; antes bigint; despues bigint;
begin
  select * into s from public.progress_sessions where id = p_id;
  if not found or s.user_id is null or jsonb_typeof(s.results) <> 'array' then return 0; end if;
  n := jsonb_array_length(s.results);
  if n = 0 then return 0; end if;
  v_dia := public.xp__dia_de(coalesce(to_timestamp(s.started_at / 1000.0), s.created_at));
  if not public.xp__dia_valido(s.user_id, v_dia) then return 0; end if;
  select coalesce(total, 0) into antes from public.xp_saldo where user_id = s.user_id;
  perform public.xp__actividad(s.user_id, v_dia);
  d := public.xp__dia_bloquear(s.user_id, v_dia);
  select coalesce(array_agg(distinct x), '{}') into nuevos
    from (select e->>'itemId' as x from jsonb_array_elements(s.results) e) q
   where x is not null and x <> '' and not (x = any (d.items));
  permitidos := n;
  if coalesce(s.duration_ms, 0) > 0 and (s.duration_ms / 1000.0) / n < 2 then
    permitidos := floor(s.duration_ms / 2000.0)::integer;   -- señal de posible azar: solo se cuenta lo plausible
  end if;
  cuenta := greatest(0, least(coalesce(array_length(nuevos, 1), 0), permitidos, 20 - d.ejercicios));
  if cuenta > 0 and public.xp__anotar(s.user_id, 'ejercicios', s.id::text, v_dia, cuenta) then
    update public.xp_dia set ejercicios = ejercicios + cuenta, items = items || nuevos[1:cuenta],
           rapidas = rapidas + case when permitidos < n then 1 else 0 end
     where user_id = s.user_id and dia = v_dia;
  end if;
  perform public.xp__meta(s.user_id, v_dia);
  select coalesce(total, 0) into despues from public.xp_saldo where user_id = s.user_id;
  return coalesce(despues, 0) - coalesce(antes, 0);
end $$;

-- Lecciones terminadas de un curso (academia_progress.state.lessons[id].done + doneAt en ms). Primera vez, tope 3/día.
create or replace function public.xp_procesar_lecciones(p_user uuid, p_course text)
returns integer
language plpgsql security definer set search_path = public as $$
declare st jsonb; r record; v_dia date; d public.xp_dia; suma integer := 0;
begin
  select state into st from public.academia_progress where user_id = p_user and course_id = p_course;
  if st is null or jsonb_typeof(st->'lessons') <> 'object' then return 0; end if;
  for r in select key, value from jsonb_each(st->'lessons')
           where jsonb_typeof(value) = 'object' and (value->>'done') = 'true' and (value->>'doneAt') ~ '^\d{10,14}$'
           order by (value->>'doneAt')::bigint loop
    if exists (select 1 from public.xp_movimientos where user_id = p_user and origen = 'leccion' and origen_id = p_course || ':' || r.key) then
      continue;
    end if;
    v_dia := public.xp__dia_de(to_timestamp((r.value->>'doneAt')::bigint / 1000.0));
    if not public.xp__dia_valido(p_user, v_dia) then continue; end if;           -- fechas imposibles no cuentan
    perform public.xp__actividad(p_user, v_dia);
    d := public.xp__dia_bloquear(p_user, v_dia);
    if d.lecciones < 3 and public.xp__anotar(p_user, 'leccion', p_course || ':' || r.key, v_dia, 10) then
      update public.xp_dia set lecciones = lecciones + 1 where user_id = p_user and dia = v_dia;
      suma := suma + 10;
    end if;
  end loop;
  return suma;
end $$;

create or replace function public.xp_procesar_examen(p_id uuid)
returns integer
language plpgsql security definer set search_path = public as $$
declare e public.academia_exam_attempts; v_dia date;
begin
  select * into e from public.academia_exam_attempts where id = p_id;
  if not found or e.passed is not true or e.user_id is null then return 0; end if;
  v_dia := public.xp__dia_de(coalesce(e.submitted_at, e.started_at, now()));
  if not public.xp__dia_valido(e.user_id, v_dia) then return 0; end if;
  perform public.xp__actividad(e.user_id, v_dia);
  if public.xp__anotar(e.user_id, 'examen', e.course_id, v_dia, 40) then return 40; end if;
  return 0;
end $$;

create or replace function public.xp_procesar_error(p_id bigint)
returns integer
language plpgsql security definer set search_path = public as $$
declare m public.mistake_stats; v_dia date; d public.xp_dia;
begin
  select * into m from public.mistake_stats where id = p_id;
  if not found or m.recovered_at is null or m.user_id is null then return 0; end if;
  if exists (select 1 from public.xp_movimientos where user_id = m.user_id and origen = 'error' and origen_id = m.id::text) then return 0; end if;
  v_dia := public.xp__dia_de(m.recovered_at);
  if not public.xp__dia_valido(m.user_id, v_dia) then return 0; end if;
  d := public.xp__dia_bloquear(m.user_id, v_dia);
  if d.errores < 6 and public.xp__anotar(m.user_id, 'error', m.id::text, v_dia, 5) then
    update public.xp_dia set errores = errores + 1 where user_id = m.user_id and dia = v_dia;
    return 5;
  end if;
  return 0;
end $$;

create or replace function public.xp_procesar_tema(p_user uuid, p_tema text)
returns integer
language plpgsql security definer set search_path = public as $$
declare t public.user_tema; v_dia date; d public.xp_dia; clave text;
begin
  select * into t from public.user_tema where user_id = p_user and tema_id = p_tema;
  if not found or t.mejoro_at is null then return 0; end if;
  v_dia := public.xp__dia_de(t.mejoro_at);
  if not public.xp__dia_valido(p_user, v_dia) then return 0; end if;
  clave := p_tema || ':' || v_dia::text;
  if exists (select 1 from public.xp_movimientos where user_id = p_user and origen = 'tema' and origen_id = clave) then return 0; end if;
  d := public.xp__dia_bloquear(p_user, v_dia);
  if d.temas < 2 and public.xp__anotar(p_user, 'tema', clave, v_dia, 15) then
    update public.xp_dia set temas = temas + 1 where user_id = p_user and dia = v_dia;
    return 15;
  end if;
  return 0;
end $$;

-- ---------- Disparadores: nunca rompen el guardado original ----------
create or replace function public.xp__tg_sesion() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin perform public.xp_procesar_sesion(new.id);
  exception when others then raise warning 'xp sesion %: %', new.id, sqlerrm; end;
  return null;
end $$;
create or replace function public.xp__tg_academia() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.state->'lessons' is not distinct from old.state->'lessons' then return null; end if;
  begin perform public.xp_procesar_lecciones(new.user_id, new.course_id);
  exception when others then raise warning 'xp lecciones %/%: %', new.user_id, new.course_id, sqlerrm; end;
  return null;
end $$;
create or replace function public.xp__tg_examen() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.passed is true then
    begin perform public.xp_procesar_examen(new.id);
    exception when others then raise warning 'xp examen %: %', new.id, sqlerrm; end;
  end if;
  return null;
end $$;
create or replace function public.xp__tg_error() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.recovered_at is not null and (tg_op = 'INSERT' or old.recovered_at is distinct from new.recovered_at) then
    begin perform public.xp_procesar_error(new.id);
    exception when others then raise warning 'xp error %: %', new.id, sqlerrm; end;
  end if;
  return null;
end $$;
create or replace function public.xp__tg_tema() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.mejoro_at is not null and (tg_op = 'INSERT' or old.mejoro_at is distinct from new.mejoro_at) then
    begin perform public.xp_procesar_tema(new.user_id, new.tema_id);
    exception when others then raise warning 'xp tema %: %', new.tema_id, sqlerrm; end;
  end if;
  return null;
end $$;

drop trigger if exists xp_sesion on public.progress_sessions;
create trigger xp_sesion after insert on public.progress_sessions for each row execute function public.xp__tg_sesion();
drop trigger if exists xp_academia on public.academia_progress;
create trigger xp_academia after insert or update of state on public.academia_progress for each row execute function public.xp__tg_academia();
drop trigger if exists xp_examen on public.academia_exam_attempts;
create trigger xp_examen after insert or update of passed on public.academia_exam_attempts for each row execute function public.xp__tg_examen();
drop trigger if exists xp_error on public.mistake_stats;
create trigger xp_error after insert or update of recovered_at on public.mistake_stats for each row execute function public.xp__tg_error();
drop trigger if exists xp_tema on public.user_tema;
create trigger xp_tema after insert or update of mejoro_at on public.user_tema for each row execute function public.xp__tg_tema();

-- ---------- Recuperación e historial (idempotentes: solo suman lo que falta) ----------
create or replace function public.xp_reprocesar_usuario(p_user uuid)
returns bigint
language plpgsql security definer set search_path = public as $$
declare r record; antes bigint; despues bigint;
begin
  if not exists (select 1 from public.xp_config where clave = 'historial_cerrado') then
    perform set_config('xp.historial', 'on', true);          -- solo servidor y solo antes de cerrar: reconoce el pasado real
  else
    perform set_config('xp.historial', 'off', true);
  end if;
  select coalesce(total, 0) into antes from public.xp_saldo where user_id = p_user;
  for r in select id from public.progress_sessions where user_id = p_user
           order by coalesce(started_at, (extract(epoch from created_at) * 1000)::bigint) loop
    perform public.xp_procesar_sesion(r.id);
  end loop;
  for r in select course_id from public.academia_progress where user_id = p_user loop
    perform public.xp_procesar_lecciones(p_user, r.course_id);
  end loop;
  for r in select id from public.academia_exam_attempts where user_id = p_user and passed order by submitted_at loop
    perform public.xp_procesar_examen(r.id);
  end loop;
  for r in select id from public.mistake_stats where user_id = p_user and recovered_at is not null order by recovered_at loop
    perform public.xp_procesar_error(r.id);
  end loop;
  for r in select tema_id from public.user_tema where user_id = p_user and mejoro_at is not null loop
    perform public.xp_procesar_tema(p_user, r.tema_id);
  end loop;
  select coalesce(total, 0) into despues from public.xp_saldo where user_id = p_user;
  return coalesce(despues, 0) - coalesce(antes, 0);
end $$;

-- Carga histórica por lotes de alumnos (se puede repetir: no duplica). Devuelve cuántos alumnos procesó.
create or replace function public.xp_cargar_historial(p_lote integer default 200, p_desde uuid default null)
returns table (procesados integer, ultimo uuid)
language plpgsql security definer set search_path = public as $$
declare r record; c integer := 0; u uuid := null;
begin
  for r in select id from auth.users where p_desde is null or id > p_desde order by id limit p_lote loop
    perform public.xp_reprocesar_usuario(r.id);
    c := c + 1; u := r.id;
  end loop;
  return query select c, u;
end $$;

create or replace function public.xp_cerrar_historial()
returns void
language sql security definer set search_path = public as $$
  insert into public.xp_config(clave, valor) values ('historial_cerrado', now()::text) on conflict (clave) do nothing $$;

-- ---------- Lectura ----------
create or replace function public.xp__resumen(p_user uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s public.xp_saldo; d public.xp_dia; hoy date := public.xp__hoy(); niv integer; tot bigint;
        semana bigint; ritmo integer; activos integer; desg jsonb; ultimo date;
begin
  if p_user is null then return null; end if;
  select * into s from public.xp_saldo where user_id = p_user;
  tot := coalesce(s.total, 0);
  niv := greatest(coalesce(s.nivel_max, 1), public.xp_nivel(tot));
  select * into d from public.xp_dia where user_id = p_user and dia = hoy;
  select coalesce(sum(xp), 0) into semana from public.xp_dia where user_id = p_user and dia > hoy - 7;
  select round(avg(xp))::integer into ritmo from public.xp_dia where user_id = p_user and dia between hoy - 14 and hoy - 1 and xp > 0;
  select count(*) into activos from public.xp_dia where user_id = p_user and practico;
  select max(dia) into ultimo from public.xp_dia where user_id = p_user and practico and dia < hoy;
  select coalesce(jsonb_object_agg(origen, jsonb_build_object('xp', x, 'n', c)), '{}'::jsonb) into desg
    from (select origen, sum(xp) x, count(*) c from public.xp_movimientos where user_id = p_user group by origen) q;
  return jsonb_build_object(
    'total', tot, 'nivel', niv,
    'umbral_nivel', public.xp_umbral(niv), 'umbral_siguiente', public.xp_umbral(niv + 1),
    'faltan', greatest(public.xp_umbral(niv + 1) - tot, 0),
    'hoy_fecha', hoy,
    'hoy', jsonb_build_object('xp', coalesce(d.xp, 0), 'ejercicios', coalesce(d.ejercicios, 0), 'meta', coalesce(d.meta, false),
                              'practico', coalesce(d.practico, false), 'volvio', coalesce(d.volvio, false),
                              'lecciones', coalesce(d.lecciones, 0), 'errores', coalesce(d.errores, 0)),
    'semana', semana, 'ritmo', ritmo, 'dias_activos', activos, 'ultimo_dia', ultimo,
    'primer_dia', s.primer_dia, 'desglose', desg, 'invitado_importado', coalesce(s.invitado_importado, false),
    'reglas', 1);
end $$;

-- El alumno lee SOLO lo suyo.
create or replace function public.xp_resumen()
returns jsonb
language sql stable security definer set search_path = public as $$
  select public.xp__resumen(auth.uid()) $$;

-- Para los correos (solo servidor): resúmenes de una lista de alumnos de una sola vez.
create or replace function public.xp_resumenes(p_users uuid[])
returns table (user_id uuid, resumen jsonb)
language sql stable security definer set search_path = public as $$
  select u, public.xp__resumen(u) from unnest(p_users) u $$;

-- ---------- Fase 2: transferencia de la experiencia de invitado ----------
-- p_dias: [{"dia":"2026-12-14","ejercicios":3}, ...] calculado en el navegador del invitado.
-- Pensado también para la confirmación por correo: la persona puede crear la cuenta, seguir practicando como
-- invitado y entrar días después (o confirmar en otro dispositivo y volver al primero). Por eso:
--   * se acepta durante los 7 días siguientes a crear la cuenta (antes de eso, una cuenta antigua no importa nada);
--   * cada día se reconoce UNA sola vez (clave invitado + día): repetir la llamada o importar desde dos navegadores
--     no duplica; lo nuevo de otro día sí se suma (no se pierde progreso);
--   * días válidos: desde 7 días antes de crear la cuenta hasta hoy; máximo 3 ejercicios por día (límite del invitado);
--   * no repite bonos que la cuenta ya recibió ese día (practicar, volver, 6 ejercicios) ni pasa el tope de 20 ejercicios;
--   * tope total de experiencia de invitado: 161 XP.
create or replace function public.xp_importar_invitado(p_dias jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); creado timestamptz; dia0 date; r record; suma integer := 0; ya integer;
        v_xp integer; n integer; v_dia date; d public.xp_dia; prev boolean;
begin
  if u is null then return jsonb_build_object('ok', false, 'motivo', 'sin_sesion'); end if;
  select created_at into creado from auth.users where id = u;
  if creado is null or creado < now() - interval '7 days' then return jsonb_build_object('ok', false, 'motivo', 'cuenta_antigua'); end if;
  if jsonb_typeof(p_dias) <> 'array' or jsonb_array_length(p_dias) = 0 or jsonb_array_length(p_dias) > 15 then
    return jsonb_build_object('ok', false, 'motivo', 'datos_invalidos');
  end if;
  insert into public.xp_saldo(user_id) values (u) on conflict do nothing;
  perform 1 from public.xp_saldo where user_id = u for update;               -- una importación a la vez por cuenta
  select coalesce(sum(m.xp), 0) into ya from public.xp_movimientos m where m.user_id = u and m.origen = 'invitado';
  dia0 := public.xp__dia_de(creado);
  for r in select distinct on (e->>'dia') (e->>'dia') as dia_txt, (e->>'ejercicios') as ej_txt
             from jsonb_array_elements(p_dias) e where jsonb_typeof(e) = 'object' order by e->>'dia' loop
    if r.dia_txt !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(r.ej_txt, '') !~ '^\d{1,3}$' then continue; end if;
    v_dia := r.dia_txt::date;
    if v_dia < dia0 - 7 or v_dia > public.xp__hoy() + 1 then continue; end if;
    if exists (select 1 from public.xp_movimientos where user_id = u and origen = 'invitado' and origen_id = r.dia_txt) then continue; end if;
    d := public.xp__dia_bloquear(u, v_dia);
    n := least(r.ej_txt::integer, 3, greatest(0, 20 - d.ejercicios));
    if n <= 0 then continue; end if;
    prev := exists (select 1 from public.xp_dia where user_id = u and dia < v_dia and practico);
    v_xp := n + case when d.practico then 0 else 10 end + case when not d.volvio and prev then 10 else 0 end;
    v_xp := least(v_xp, 161 - ya - suma);
    if v_xp <= 0 then exit; end if;
    if public.xp__anotar(u, 'invitado', r.dia_txt, v_dia, v_xp) then
      update public.xp_dia set practico = true, volvio = volvio or prev, ejercicios = least(ejercicios + n, 20)
       where user_id = u and dia = v_dia;
      perform public.xp__meta(u, v_dia);                                    -- si con esto llega a 6 ejercicios, su bono
      perform public.xp__actividad(u, v_dia);                               -- y el «volver» de su siguiente día, si faltaba
      suma := suma + v_xp;
    end if;
  end loop;
  update public.xp_saldo set invitado_importado = true where user_id = u;
  return jsonb_build_object('ok', true, 'xp', suma, 'resumen', public.xp__resumen(u));
end $$;

-- ---------- Quién puede ejecutar qué ----------
revoke all on function public.xp__dia_valido(uuid, date), public.xp__dia_bloquear(uuid, date), public.xp__anotar(uuid, text, text, date, integer),
  public.xp__actividad(uuid, date), public.xp__meta(uuid, date), public.xp_procesar_sesion(bigint),
  public.xp_procesar_lecciones(uuid, text), public.xp_procesar_examen(uuid), public.xp_procesar_error(bigint),
  public.xp_procesar_tema(uuid, text), public.xp_reprocesar_usuario(uuid), public.xp_cargar_historial(integer, uuid), public.xp_cerrar_historial(),
  public.xp__resumen(uuid), public.xp_resumenes(uuid[]), public.xp__borrar_cuenta(),
  public.xp__tg_sesion(), public.xp__tg_academia(), public.xp__tg_examen(), public.xp__tg_error(), public.xp__tg_tema()
  from public, anon, authenticated;
revoke all on function public.xp_resumen(), public.xp_importar_invitado(jsonb) from public, anon, authenticated;
grant execute on function public.xp_resumen() to authenticated;
-- xp_importar_invitado (fase 2) queda SIN permiso para el navegador hasta su publicación:
-- la concede la migración 20261216000000_experiencia_invitados.sql.
grant execute on function public.xp_resumenes(uuid[]), public.xp_reprocesar_usuario(uuid), public.xp_cargar_historial(integer, uuid), public.xp_cerrar_historial() to service_role;
grant execute on function public.xp_umbral(integer), public.xp_nivel(bigint) to anon, authenticated, service_role;

-- Funciones puras también con search_path fijo (aviso del asesor de seguridad de Supabase al publicar).
alter function public.xp__hoy() set search_path = public;
alter function public.xp__dia_de(timestamptz) set search_path = public;
alter function public.xp_umbral(integer) set search_path = public;
alter function public.xp_nivel(bigint) set search_path = public;
