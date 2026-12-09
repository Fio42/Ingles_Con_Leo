-- 9 dic 2026: cuentas que llegaron por un enlace /v/ de los videos de Leo (origen guardado desde el 4 dic), sin cuentas de prueba.
create or replace view public.videos_resultados as
with s as (select user_id, min(created_at) primera from public.progress_sessions group by user_id)
select coalesce(p.origen->>'c', '(sin campaña)') as video,
       p.origen->>'s' as red,
       count(*) as cuentas,
       count(*) filter (where coalesce(s.primera, p.free_first_exercise_at) < p.created_at + interval '24 hours') as practicaron_24h,
       count(*) filter (where p.member_since is not null) as pagaron,
       min(p.created_at)::date as desde
from public.profiles_reales p left join s on s.user_id = p.id
where p.origen->>'m' = 'social'
group by 1, 2;
revoke all on public.videos_resultados from anon, authenticated;
