-- Reintentos de la evaluación oficial (8 dic 2026, aprobado por Leo):
-- cada intento nuevo prioriza las preguntas que el alumno NUNCA ha visto en ningún intento anterior (entregado o no),
-- después las que vio menos veces y, si aun así faltan, reutiliza las necesarias. Se mantiene todo lo demás:
--   * misma cobertura: 3 preguntas (per_topic) de cada tema del curso, así que dificultad y objetivos son comparables;
--   * selección en el servidor, respuestas nunca enviadas antes de entregar (academia_item_public), nota en academia_exam_submit;
--   * un intento abierto se retoma igual (recargar no da sorteo nuevo) y el límite diario de intentos no cambia.
-- Antes: solo evitaba las preguntas del ÚLTIMO intento entregado.
create or replace function public.academia_exam_start(p_course text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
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
   where user_id = uid and course_id = p_course order by started_at desc limit 1;
  last_ids := coalesce(last_ids, '{}');

  for t in select distinct topic from public.academia_exam_items where course_id = p_course and active order by 1 loop
    -- 1) nunca vistas, 2) vistas menos veces, 3) que no estuvieron en el último intento, 4) al azar
    select coalesce(array_agg(x.id), '{}') into ids from (
      select i.id from public.academia_exam_items i
        left join (
          select s.id, count(*) as veces
            from public.academia_exam_attempts a, unnest(a.item_ids) as s(id)
           where a.user_id = uid and a.course_id = p_course
           group by s.id) v on v.id = i.id
       where i.course_id = p_course and i.active and i.topic = t
       order by coalesce(v.veces, 0), (i.id = any(last_ids)), random() limit c.per_topic) x;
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
