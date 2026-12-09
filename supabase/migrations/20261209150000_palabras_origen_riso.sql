-- 9 dic 2026: «Guardar en Mis palabras» también desde Riso (cuando explica una palabra) y desde un ejercicio fallado.
-- Solo amplía los orígenes aceptados para medirlos por separado ('riso'); no borra ni cambia datos.
alter table public.palabras_alumno drop constraint if exists palabras_origen_ok;
alter table public.palabras_alumno add constraint palabras_origen_ok check (origen in ('guardada', 'error', 'repaso', 'riso'));
create or replace function public.palabra_guardar(p_item text, p_origen text default 'guardada')
returns jsonb language plpgsql security definer set search_path to public as $$
declare v_n int;
begin
  if auth.uid() is null or not public.palabras_es_miembro() then return jsonb_build_object('ok', false, 'motivo', 'miembros'); end if;
  if p_item !~ '^v-[a-z0-9-]{2,40}$' then return jsonb_build_object('ok', false, 'motivo', 'item'); end if;
  select count(*) into v_n from public.palabras_alumno where user_id = auth.uid();
  if v_n >= 2000 then return jsonb_build_object('ok', false, 'motivo', 'limite'); end if;
  insert into public.palabras_alumno (user_id, item_id, origen) values (auth.uid(), p_item, case when p_origen in ('guardada', 'error', 'riso') then p_origen else 'guardada' end)
    on conflict (user_id, item_id) do nothing;
  return jsonb_build_object('ok', true);
end $$;
revoke execute on function public.palabra_guardar(text, text) from public, anon;
grant execute on function public.palabra_guardar(text, text) to authenticated;
