-- Reversion de 20261130130000_academia_pasado_simple_gratis.sql: vuelve EXACTAMENTE a las definiciones de produccion del
-- 2026-11-30 (contenido protegido y audio privado: solo miembros) y Pasado simple solo para miembros. PREPARADA, NO APLICADA.
update public.academia_courses set members_only = true where course_id = 'pasado-simple';

CREATE OR REPLACE FUNCTION public.academia_get_content(p_course text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  r public.academia_content%rowtype;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if not exists (select 1 from public.academia_courses where course_id = p_course and enabled) then
    return jsonb_build_object('ok', false, 'error', 'course');
  end if;
  if not public.academia_is_member(uid) then return jsonb_build_object('ok', false, 'error', 'members'); end if;
  select * into r from public.academia_content where course_id = p_course;
  if not found then return jsonb_build_object('ok', false, 'error', 'none'); end if;
  return jsonb_build_object('ok', true, 'version', r.version, 'content', r.content);
end;
$function$;
revoke all on function public.academia_get_content(text) from public, anon;
grant execute on function public.academia_get_content(text) to authenticated;

CREATE OR REPLACE FUNCTION public.academia_audio_allowed(p_name text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select auth.uid() is not null
     and public.academia_is_member(auth.uid())
     and exists (select 1 from public.academia_content k
                   join public.academia_courses c on c.course_id = k.course_id and c.enabled
                  where k.course_id = split_part(p_name, '/', 1))
$function$;
revoke all on function public.academia_audio_allowed(text) from public, anon;
grant execute on function public.academia_audio_allowed(text) to authenticated;
