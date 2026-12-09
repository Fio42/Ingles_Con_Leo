-- 9 dic 2026: notify-new-comment avisa UNA sola vez por comentario (antes cualquiera podía llamarla muchas veces con el
-- mismo id y gastar el cupo de Resend). Los comentarios anteriores quedan marcados como ya avisados.
alter table public.article_comments add column if not exists notified_at timestamptz;
update public.article_comments set notified_at = coalesce(created_at, now()) where notified_at is null;
