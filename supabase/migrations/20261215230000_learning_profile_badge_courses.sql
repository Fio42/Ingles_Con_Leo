-- 15 dic 2026 (sesión autónoma autorizada por Leo): el perfil de aprendizaje incluye la lista de cursos con insignia
-- ('badge_courses'), además del total ('badges'). Así Riso decide igual que el Inicio (SiguientePaso con badges):
-- antes Riso pasaba badges: null y nunca proponía «Hacer la evaluación» cuando el Inicio sí.
do $mig$
declare d text; o text;
begin
  d := pg_get_functiondef('public.learning_profile(uuid)'::regprocedure); o := d;
  if position('badge_courses' in d) > 0 then return; end if;
  d := replace(d, $a$'badges', (select count(*) from public.academia_badges b where b.user_id = p_uid),$a$,
    $b$'badges', (select count(*) from public.academia_badges b where b.user_id = p_uid),
  'badge_courses', coalesce((select jsonb_agg(distinct b.course_id) from public.academia_badges b where b.user_id = p_uid), '[]'::jsonb),$b$);
  if d = o then raise exception 'learning_profile: texto esperado no encontrado'; end if;
  execute d;
end $mig$;
