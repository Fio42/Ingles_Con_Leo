-- ============================================================
-- Academia: Pasado simple completo para cuentas registradas (gratis), como TO BE. 2026-11-30.
-- PREPARADA, NO APLICADA en produccion: requiere la autorizacion de Leo. El curso sigue APAGADO (enabled = false).
--
-- Reutiliza la regla que ya funciona con TO BE (20261129120000): academia_course_open(uid, curso) = miembro, o curso
-- habilitado con members_only = false. Lecciones, sesiones, errores, evaluacion e insignia ya la usan.
-- Lo unico nuevo: Pasado simple es el primer curso GRATIS con contenido protegido (textos y audio privados), asi que las dos
-- puertas de ese contenido pasan de «solo miembros» a la misma regla:
--   * academia_get_content(curso): contenido del curso si el curso esta abierto para esa cuenta.
--   * academia_audio_allowed('<curso>/archivo.mp3'): audio privado del bucket con la misma regla, y solo para nombres normales
--     (sin '..' ni rutas armadas a mano): el curso se decide por la primera carpeta y nada más.
-- Para los 10 cursos de miembros no cambia nada (members_only = true: solo miembros). Visitantes sin sesion: nada.
-- No cambia: is_member, pagos, cuotas, limite diario, RLS, tablas, politicas, grants.
-- Reversion: supabase/rollback/20261130_academia_pasado_simple_gratis_revertir.sql
-- ============================================================

update public.academia_courses set members_only = false where course_id = 'pasado-simple';

create or replace function public.academia_get_content(p_course text)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare
  uid uuid := auth.uid();
  r public.academia_content%rowtype;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if not exists (select 1 from public.academia_courses where course_id = p_course and enabled) then
    return jsonb_build_object('ok', false, 'error', 'course');
  end if;
  if not public.academia_course_open(uid, p_course) then return jsonb_build_object('ok', false, 'error', 'members'); end if;
  select * into r from public.academia_content where course_id = p_course;
  if not found then return jsonb_build_object('ok', false, 'error', 'none'); end if;
  return jsonb_build_object('ok', true, 'version', r.version, 'content', r.content);
end;
$function$;
revoke all on function public.academia_get_content(text) from public, anon;
grant execute on function public.academia_get_content(text) to authenticated;

create or replace function public.academia_audio_allowed(p_name text)
 returns boolean
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select auth.uid() is not null
     -- solo nombres normales '<curso>/<archivo>.mp3' o '<curso>/leo/<archivo>.mp3': nada de '..', barras dobles ni rutas absolutas,
     -- para que abrir un curso gratis nunca sirva para pedir el audio de otro curso con un nombre armado a mano
     and p_name ~ '^[a-z0-9-]+/([A-Za-z0-9_-]+/)?[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)*\.mp3$'
     and public.academia_course_open(auth.uid(), split_part(p_name, '/', 1))
     and exists (select 1 from public.academia_content k
                   join public.academia_courses c on c.course_id = k.course_id and c.enabled
                  where k.course_id = split_part(p_name, '/', 1))
$function$;
revoke all on function public.academia_audio_allowed(text) from public, anon;
grant execute on function public.academia_audio_allowed(text) to authenticated;
