-- ============================================================
-- Academia: TO BE completo para cuentas registradas (gratis), 2026-11-29.
-- PREPARADA, NO APLICADA en produccion: requiere la autorizacion de Leo.
--
-- Que cambia:
--   * academia_courses.members_only (existia sin efecto) vuelve a decidir: false = curso abierto a cualquier cuenta
--     registrada. Solo 'to-be' pasa a false. Todo curso nuevo nace members_only = true (por defecto de la tabla).
--   * academia_course_open(uid, curso): miembro, o curso habilitado con members_only = false. Interna (sin grants).
--   * Lecciones (guardar avance, sesiones, errores), evaluacion oficial e insignia: abiertas en TO BE para cuentas
--     registradas. El resto de cursos: exactamente igual que antes (solo miembros; la demo sigue igual).
--   * academia_access devuelve 'open' y 'free_course'; la demo de TO BE ya no se ofrece (no hace falta).
--   * No cambia: is_member, contenido protegido (TO BE no lo tiene), audio protegido, pagos, cuotas, RLS, tablas.
--   * Sesion de TO BE de una cuenta gratis: escribe profiles.free_last_practice_at (actividad real), NO gasta el limite
--     diario de ejercicios gratis (free_daily_count) y la base sigue aplicando su tope de 40 sesiones/24 h.
--   * Errores de TO BE de una cuenta gratis: al motor de errores, con un tope de 60 envios/24 h.
-- Reversion: supabase/rollback/20261129_academia_to_be_gratis_revertir.sql (fuera de migrations para que no se aplique sola) (deja todo como antes).
-- ============================================================

update public.academia_courses set members_only = false where course_id = 'to-be';

create or replace function public.academia_course_open(p_uid uuid, p_course text)
 returns boolean language sql stable security definer set search_path to 'public'
as $function$
  select public.academia_is_member(p_uid)
      or exists (select 1 from public.academia_courses where course_id = p_course and enabled and not members_only)
$function$;
revoke all on function public.academia_course_open(uuid, text) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.academia_access(p_course text, p_today date DEFAULT NULL::date, p_local_count integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  c public.academia_courses%rowtype;
  pr public.academia_progress%rowtype;
  mem boolean; cnt int; lim int := public.academia_free_daily_limit(); cost int;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into c from public.academia_courses where course_id = p_course and enabled;
  if not found then return jsonb_build_object('ok', false, 'error', 'course'); end if;
  mem := public.academia_is_member(uid);
  select * into pr from public.academia_progress where user_id = uid and course_id = p_course;
  cnt := public.academia_free_count(uid, p_today, p_local_count);
  cost := coalesce(array_length(c.demo_items, 1), 0);
  return jsonb_build_object('ok', true, 'member', mem, 'open', mem or not c.members_only, 'free_course', not c.members_only,
    'demo', jsonb_build_object('cost', cost,
      'used', pr.demo_started_at is not null,
      'done', pr.demo_done_at is not null,
      'resumable', pr.demo_started_at is not null and pr.demo_done_at is null and pr.demo_started_at > now() - interval '24 hours',
      'available', (not mem) and c.members_only and cost > 0 and pr.demo_started_at is null),
    'daily', jsonb_build_object('count', cnt, 'limit', lim, 'remaining', greatest(0, lim - cnt)));
end;
$function$;

CREATE OR REPLACE FUNCTION public.academia_exam_status(p_course text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  c public.academia_courses%rowtype;
  n int; b public.academia_badges%rowtype; best int; mem boolean;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into c from public.academia_courses where course_id = p_course and enabled;
  if not found then return jsonb_build_object('ok', false, 'error', 'course'); end if;
  select count(*) into n from public.academia_exam_attempts where user_id = uid and course_id = p_course and started_at > now() - interval '24 hours';
  select * into b from public.academia_badges where user_id = uid and course_id = p_course;
  select max(score_pct) into best from public.academia_exam_attempts where user_id = uid and course_id = p_course and submitted_at is not null;
  mem := public.academia_is_member(uid);
  return jsonb_build_object('ok', true, 'pass_pct', c.pass_pct, 'exam_size', c.exam_size,
    'attempts_left', greatest(0, c.max_attempts_day - n), 'badge', case when b.user_id is null then null else jsonb_build_object('awarded_at', b.awarded_at, 'score_pct', b.score_pct) end,
    'best_pct', best, 'can_take', mem or not c.members_only, 'members_only', c.members_only);
end;
$function$;

CREATE OR REPLACE FUNCTION public.academia_exam_start(p_course text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  c public.academia_courses%rowtype;
  mem boolean; n int; open_a public.academia_exam_attempts%rowtype; last_ids text[];
  picked text[] := '{}'; t text; ids text[]; att uuid; pub jsonb;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into c from public.academia_courses where course_id = p_course and enabled;
  if not found then return jsonb_build_object('ok', false, 'error', 'course'); end if;
  mem := public.academia_is_member(uid);
  -- Evaluacion oficial e insignias: SIEMPRE solo miembros (decision comercial; academia_courses.members_only queda sin efecto).
  if not (mem or not c.members_only) then return jsonb_build_object('ok', false, 'error', 'members'); end if;

  -- Un intento abierto (menos de 3 horas) se retoma: recargar la página no regala un sorteo nuevo.
  select * into open_a from public.academia_exam_attempts
   where user_id = uid and course_id = p_course and submitted_at is null and started_at > now() - interval '3 hours'
   order by started_at desc limit 1;
  if found then
    select coalesce(jsonb_agg(public.academia_item_public(i) order by array_position(open_a.item_ids, i.id)), '[]'::jsonb)
      into pub from public.academia_exam_items i where i.course_id = p_course and i.id = any(open_a.item_ids);
    return jsonb_build_object('ok', true, 'attempt_id', open_a.id, 'pass_pct', c.pass_pct, 'items', pub, 'resumed', true);
  end if;

  select count(*) into n from public.academia_exam_attempts where user_id = uid and course_id = p_course and started_at > now() - interval '24 hours';
  if n >= c.max_attempts_day then return jsonb_build_object('ok', false, 'error', 'limit'); end if;

  select item_ids into last_ids from public.academia_exam_attempts
   where user_id = uid and course_id = p_course and submitted_at is not null order by started_at desc limit 1;
  last_ids := coalesce(last_ids, '{}');

  for t in select distinct topic from public.academia_exam_items where course_id = p_course and active order by 1 loop
    -- primero preguntas que no salieron en el intento anterior; si faltan, se completa con las repetidas
    select coalesce(array_agg(x.id), '{}') into ids from (
      select i.id from public.academia_exam_items i
       where i.course_id = p_course and i.active and i.topic = t
       order by (i.id = any(last_ids)), random() limit c.per_topic) x;
    picked := picked || ids;
  end loop;
  if coalesce(array_length(picked, 1), 0) = 0 then return jsonb_build_object('ok', false, 'error', 'empty'); end if;
  select coalesce(array_agg(x order by random()), '{}') into picked from unnest(picked) x;
  if array_length(picked, 1) > c.exam_size then picked := picked[1:c.exam_size]; end if;

  insert into public.academia_exam_attempts (user_id, course_id, item_ids) values (uid, p_course, picked) returning id into att;
  select coalesce(jsonb_agg(public.academia_item_public(i) order by array_position(picked, i.id)), '[]'::jsonb)
    into pub from public.academia_exam_items i where i.course_id = p_course and i.id = any(picked);
  return jsonb_build_object('ok', true, 'attempt_id', att, 'pass_pct', c.pass_pct, 'items', pub, 'resumed', false);
end;
$function$;

CREATE OR REPLACE FUNCTION public.academia_exam_submit(p_attempt uuid, p_answers jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  a public.academia_exam_attempts%rowtype;
  c public.academia_courses%rowtype;
  it public.academia_exam_items%rowtype;
  given jsonb; given_t text; ok boolean; right_t text;
  total int := 0; good int := 0; pct int; v_passed boolean;
  per jsonb := '{}'::jsonb; review jsonb := '[]'::jsonb; mist jsonb := '[]'::jsonb;
  k text; acc text; src text; engine_ok boolean;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into a from public.academia_exam_attempts where id = p_attempt and user_id = uid for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'attempt'); end if;
  if a.submitted_at is not null then return jsonb_build_object('ok', false, 'error', 'already_submitted'); end if;
  if a.started_at < now() - interval '3 hours' then return jsonb_build_object('ok', false, 'error', 'expired'); end if;
  -- La membresia se vuelve a comprobar al entregar: si vencio a mitad de intento no se califica ni se da insignia.
  if not public.academia_course_open(uid, a.course_id) then return jsonb_build_object('ok', false, 'error', 'members'); end if;
  select * into c from public.academia_courses where course_id = a.course_id;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then p_answers := '{}'::jsonb; end if;

  foreach k in array a.item_ids loop
    select * into it from public.academia_exam_items where course_id = a.course_id and id = k;
    if not found then continue; end if;
    total := total + 1;
    given := p_answers -> k;
    ok := false;
    if it.type in ('choice', 'error') then
      given_t := case when jsonb_typeof(given) = 'string' then given #>> '{}' else null end;
      ok := given_t is not null and given_t = (it.answer ->> 'correct');
      right_t := coalesce(it.answer ->> 'fix', it.answer ->> 'correct');
    elsif it.type = 'type' then
      given_t := case when jsonb_typeof(given) = 'string' then given #>> '{}' else null end;
      src := it.public ->> 'source';
      if given_t is not null then
        for acc in select jsonb_array_elements_text(it.answer -> 'accepted') loop
          if public.academia_norm(given_t) = public.academia_norm(acc)
             or (src is not null and position('___' in src) > 0 and public.academia_norm(given_t) = public.academia_norm(replace(src, '___', acc))) then
            ok := true; exit;
          end if;
        end loop;
      end if;
      right_t := it.answer -> 'accepted' ->> 0;
    elsif it.type = 'order' then
      ok := jsonb_typeof(given) = 'array' and given = (it.answer -> 'order');
      right_t := (select string_agg(x, ' ' order by ord) from jsonb_array_elements_text(it.answer -> 'order') with ordinality as t(x, ord));
    end if;
    if ok then good := good + 1; end if;
    per := jsonb_set(per, array[it.topic], jsonb_build_object(
      'ok', coalesce((per -> it.topic ->> 'ok')::int, 0) + case when ok then 1 else 0 end,
      'n', coalesce((per -> it.topic ->> 'n')::int, 0) + 1));
    if not ok then
      review := review || jsonb_build_array(jsonb_build_object('id', it.id, 'topic', it.topic, 'right', right_t, 'why', it.answer ->> 'why'));
    end if;
    mist := mist || jsonb_build_array(jsonb_build_object('item_id', 'ac:' || a.course_id || ':' || it.id, 'kind', 'academia', 'topic', c.engine_topic, 'is_correct', ok));
  end loop;
  if total = 0 then return jsonb_build_object('ok', false, 'error', 'empty'); end if;
  pct := round(good * 100.0 / total);
  v_passed := pct >= c.pass_pct;
  update public.academia_exam_attempts set submitted_at = now(), score_pct = pct, passed = v_passed, per_topic = per where id = a.id;
  if v_passed then
    insert into public.academia_badges (user_id, course_id, score_pct, attempt_id) values (uid, a.course_id, pct, a.id)
    on conflict (user_id, course_id) do update set score_pct = greatest(public.academia_badges.score_pct, excluded.score_pct);
  end if;
  -- Los errores del examen alimentan el MISMO motor de errores (no hay tabla paralela). Si el motor falla,
  -- la nota se entrega igual y el envío queda 'pending' con su error en academia_mistake_batches (se reintenta).
  engine_ok := true;
  if jsonb_array_length(mist) > 0 then
    engine_ok := public.academia_apply_batch(uid, a.id, 'exam', mist) <> 'pending';
  end if;
  return jsonb_build_object('ok', true, 'score_pct', pct, 'correct', good, 'total', total, 'passed', v_passed,
    'pass_pct', c.pass_pct, 'per_topic', per, 'review', review, 'badge', v_passed, 'engine_ok', engine_ok);
end;
$function$;

CREATE OR REPLACE FUNCTION public.academia_save_progress(p_course text, p_state jsonb, p_base_version integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  c public.academia_courses%rowtype;
  clean jsonb := '{}'::jsonb;
  k text;
  cur public.academia_progress%rowtype;
  allowed text[] := array['v','lessons','resume','last','missed','cleared','exam','goal','goalAt','days','completions','snooze','returnTo'];
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into c from public.academia_courses where course_id = p_course and enabled;
  if not found then return jsonb_build_object('ok', false, 'error', 'course'); end if;
  -- Guardar avance en la cuenta es de la membresia (el historial ya guardado se conserva y se sigue pudiendo leer).
  if not public.academia_course_open(uid, p_course) then return jsonb_build_object('ok', false, 'error', 'members'); end if;
  if p_state is null or jsonb_typeof(p_state) <> 'object' or octet_length(p_state::text) > 60000 then
    return jsonb_build_object('ok', false, 'error', 'state');
  end if;
  foreach k in array allowed loop
    if p_state ? k then clean := clean || jsonb_build_object(k, p_state -> k); end if;
  end loop;

  select * into cur from public.academia_progress where user_id = uid and course_id = p_course for update;
  if not found then
    if coalesce(p_base_version, 0) <> 0 then
      return jsonb_build_object('ok', false, 'conflict', true, 'version', 0, 'state', null);
    end if;
    begin
      insert into public.academia_progress (user_id, course_id, state, version) values (uid, p_course, clean, 1);
    exception when unique_violation then
      select * into cur from public.academia_progress where user_id = uid and course_id = p_course;
      return jsonb_build_object('ok', false, 'conflict', true, 'version', cur.version, 'state', cur.state);
    end;
    return jsonb_build_object('ok', true, 'version', 1);
  end if;
  if cur.version <> coalesce(p_base_version, -1) then
    return jsonb_build_object('ok', false, 'conflict', true, 'version', cur.version, 'state', cur.state);
  end if;
  update public.academia_progress set state = clean, version = cur.version + 1, updated_at = now()
   where user_id = uid and course_id = p_course;
  return jsonb_build_object('ok', true, 'version', cur.version + 1);
end;
$function$;

CREATE OR REPLACE FUNCTION public.academia_record_session(p_course text, p_session jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  c public.academia_courses%rowtype;
  pr public.academia_progress%rowtype;
  mem boolean; res jsonb; clean jsonb; nd int; n int;
  st bigint; dur bigint; d date; dtxt text; ins int := 0; now_ms bigint := floor(extract(epoch from now()) * 1000);
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into c from public.academia_courses where course_id = p_course and enabled;
  if not found then return jsonb_build_object('ok', false, 'error', 'course'); end if;
  if p_session is null or jsonb_typeof(p_session) <> 'object' then return jsonb_build_object('ok', false, 'error', 'bad'); end if;
  res := p_session -> 'results';
  if res is null or jsonb_typeof(res) <> 'array' or jsonb_array_length(res) not between 3 and 60 then
    return jsonb_build_object('ok', false, 'error', 'bad');
  end if;
  begin
    st := (p_session ->> 'startedAt')::bigint;
    dur := least(greatest(coalesce((p_session ->> 'durationMs')::bigint, 0), 0), 10800000);
  exception when others then return jsonb_build_object('ok', false, 'error', 'bad');
  end;
  if st is null or st < 1700000000000 or st > now_ms + 600000 then return jsonb_build_object('ok', false, 'error', 'bad'); end if;
  select jsonb_agg(jsonb_build_object('itemId', x."itemId", 'isCorrect', x."isCorrect")), count(distinct x."itemId")
    into clean, nd
    from jsonb_to_recordset(res) as x("itemId" text, "isCorrect" boolean)
   where x."itemId" ~ '^ac:[a-z0-9-]{2,40}:[a-z0-9_-]{1,40}$' and split_part(x."itemId", ':', 2) = p_course and x."isCorrect" is not null;
  if clean is null or jsonb_array_length(clean) <> jsonb_array_length(res) or nd < 3 then return jsonb_build_object('ok', false, 'error', 'bad'); end if;
  -- fecha: la del navegador si es coherente con la hora de inicio (+-1 dia), si no la del inicio
  d := (to_timestamp(st / 1000.0) at time zone 'utc')::date;
  dtxt := p_session ->> 'date';
  begin
    if dtxt is not null and abs(dtxt::date - d) <= 1 then d := dtxt::date; end if;
  exception when others then null;
  end;

  mem := public.academia_is_member(uid);
  if not mem and c.members_only then
    -- sin membresia: solo la sesion de la demostracion, una vez
    select * into pr from public.academia_progress where user_id = uid and course_id = p_course for update;
    if not found or pr.demo_started_at is null then return jsonb_build_object('ok', false, 'error', 'members'); end if;
    if exists (select 1 from jsonb_array_elements(clean) e where split_part(e ->> 'itemId', ':', 3) <> all(c.demo_items)) then
      return jsonb_build_object('ok', false, 'error', 'members');
    end if;
    if pr.demo_session_at is not null then return jsonb_build_object('ok', true, 'inserted', false, 'duplicate', true); end if;
  end if;

  begin
    insert into public.progress_sessions (user_id, skill, level, topics, date, started_at, duration_ms, results)
    values (uid, 'gramatica', c.session_level, jsonb_build_array(c.engine_topic), d, st, dur, clean)
    on conflict (user_id, started_at, skill) where started_at is not null do nothing;
    get diagnostics ins = row_count;
  exception
    when sqlstate 'P0001' then return jsonb_build_object('ok', false, 'error', 'limit');   -- limite diario de sesiones de la base
    when check_violation then return jsonb_build_object('ok', false, 'error', 'bad');
  end;

  if ins = 1 then
    if mem then update public.profiles set last_practice_at = now() where id = uid;
    elsif c.members_only then update public.academia_progress set demo_session_at = now() where user_id = uid and course_id = p_course;
    else update public.profiles set free_last_practice_at = now() where id = uid; end if;   -- curso abierto a cuentas registradas (TO BE)
  end if;
  return jsonb_build_object('ok', true, 'inserted', ins = 1, 'duplicate', ins = 0);
end;
$function$;

CREATE OR REPLACE FUNCTION public.academia_apply_mistakes(p_batch uuid, p_items jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  clean jsonb;
  r text; mem boolean; started boolean; solo_abiertos boolean;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if p_batch is null or p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0
     or jsonb_array_length(p_items) > 200 then
    return jsonb_build_object('ok', false, 'error', 'bad');
  end if;
  -- Curso apagado (interruptor): NO es un rechazo definitivo; el navegador conserva el envio y lo reintenta al reactivar.
  if not exists (select 1 from public.academia_courses where enabled) then return jsonb_build_object('ok', false, 'error', 'course'); end if;
  mem := public.academia_is_member(uid);
  select coalesce(jsonb_agg(jsonb_build_object('item_id', x.item_id, 'kind', 'academia', 'topic', c.engine_topic, 'is_correct', x.is_correct)), '[]'::jsonb)
    into clean
    from jsonb_to_recordset(p_items) as x(item_id text, is_correct boolean)
    join public.academia_courses c on c.course_id = split_part(x.item_id, ':', 2) and c.enabled
   where x.item_id ~ '^ac:[a-z0-9-]{2,40}:[a-z0-9_-]{1,40}$' and x.is_correct is not null
     and (mem or not c.members_only or split_part(x.item_id, ':', 3) = any(c.demo_items));   -- sin membresia: solo la demostracion
  if jsonb_array_length(clean) = 0 then
    return jsonb_build_object('ok', false, 'error', case when mem then 'bad' else 'members' end);
  end if;
  -- Cursos abiertos a cuentas registradas (TO BE completo): sin la regla de la demostracion, con un tope diario anti-abuso.
  select bool_and(not c.members_only) into solo_abiertos
    from jsonb_array_elements(clean) e join public.academia_courses c on c.course_id = split_part(e ->> 'item_id', ':', 2);
  if not mem and coalesce(solo_abiertos, false) then
    if (select count(*) from public.academia_mistake_batches where user_id = uid and created_at > now() - interval '24 hours') >= 60
       and not exists (select 1 from public.academia_mistake_batches where user_id = uid and batch_id = p_batch) then
      return jsonb_build_object('ok', false, 'error', 'limit');
    end if;
  elsif not mem then
    select demo_started_at is not null into started from public.academia_progress where user_id = uid limit 1;
    if not coalesce(started, false) then return jsonb_build_object('ok', false, 'error', 'members'); end if;
    if (select count(*) from public.academia_mistake_batches where user_id = uid) >= 6
       and not exists (select 1 from public.academia_mistake_batches where user_id = uid and batch_id = p_batch) then
      return jsonb_build_object('ok', false, 'error', 'members');
    end if;
  end if;
  r := public.academia_apply_batch(uid, p_batch, 'lesson', clean);
  if r = 'pending' then return jsonb_build_object('ok', false, 'error', 'engine', 'queued', true); end if;
  return jsonb_build_object('ok', true, 'duplicate', r = 'duplicate');
end;
$function$;
