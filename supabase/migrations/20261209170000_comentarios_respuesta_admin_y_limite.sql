-- 9 dic 2026: (1) la regla de inserción comparaba la fila padre consigo misma, así que las respuestas de Leo siempre se
-- rechazaban; ahora compara con el comentario nuevo. (2) Límite de frecuencia para comentarios (como leobot_reports).
alter policy "article_comments: insert" on public.article_comments with check (
  (char_length(comment_text) > 0) and (char_length(comment_text) <= 1000) and (char_length(display_name) > 0) and (char_length(display_name) <= 60)
  and ((user_id is null) or (auth.uid() = user_id))
  and ((is_member = false) or ((auth.uid() = user_id) and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_member = true)))
  and ((parent_comment_id is null) or ((auth.uid() = 'f8c0bf1f-57c9-462a-addf-17559aeab69f'::uuid)
       and exists (select 1 from public.article_comments parent where parent.id = article_comments.parent_comment_id and parent.parent_comment_id is null and parent.article_slug = article_comments.article_slug)))
);
create or replace function public.article_comments_limite() returns trigger
language plpgsql security definer set search_path to public as $$
begin
  if (select count(*) from public.article_comments where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Demasiados comentarios en la última hora. Intenta más tarde.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.article_comments where article_slug = new.article_slug and created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'Demasiados comentarios seguidos en este artículo. Intenta en unos minutos.' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function public.article_comments_limite() from public, anon, authenticated;
create trigger article_comments_limite before insert on public.article_comments for each row execute function public.article_comments_limite();
