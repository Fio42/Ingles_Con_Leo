-- Vocabulario personal (7 dic 2026, aprobado por Leo). Solo guarda REFERENCIAS a palabras del banco del sitio (ids v-...):
-- el contenido (palabra, traducción, ejemplos) sale de data.js; no hay un segundo banco. Repaso espaciado tipo Leitner.
-- Las palabras que el alumno suele olvidar salen de mistake_stats (kind vocab), el mismo registro de «Mis errores».
create table if not exists public.palabras_alumno (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  origen text not null default 'guardada',
  caja smallint not null default 0,
  proxima date not null default ((now() at time zone 'America/Bogota')::date),
  aciertos int not null default 0,
  fallos int not null default 0,
  aprendida_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id),
  constraint palabras_item_ok check (item_id ~ '^v-[a-z0-9-]{2,40}$'),
  constraint palabras_origen_ok check (origen in ('guardada', 'error', 'repaso'))
);
alter table public.palabras_alumno enable row level security;
revoke all on public.palabras_alumno from anon, authenticated;

create or replace function public.palabras_es_miembro() returns boolean language sql stable security definer set search_path to public as $$
  select coalesce((select is_member from public.profiles where id = auth.uid()), false)
$$;
revoke execute on function public.palabras_es_miembro() from public, anon, authenticated;

create or replace function public.palabra_guardar(p_item text, p_origen text default 'guardada')
returns jsonb language plpgsql security definer set search_path to public as $$
declare v_n int;
begin
  if auth.uid() is null or not public.palabras_es_miembro() then return jsonb_build_object('ok', false, 'motivo', 'miembros'); end if;
  if p_item !~ '^v-[a-z0-9-]{2,40}$' then return jsonb_build_object('ok', false, 'motivo', 'item'); end if;
  select count(*) into v_n from public.palabras_alumno where user_id = auth.uid();
  if v_n >= 2000 then return jsonb_build_object('ok', false, 'motivo', 'limite'); end if;
  insert into public.palabras_alumno (user_id, item_id, origen) values (auth.uid(), p_item, case when p_origen in ('guardada', 'error') then p_origen else 'guardada' end)
    on conflict (user_id, item_id) do nothing;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.palabra_quitar(p_item text)
returns jsonb language plpgsql security definer set search_path to public as $$
begin
  if auth.uid() is null then return jsonb_build_object('ok', false); end if;
  delete from public.palabras_alumno where user_id = auth.uid() and item_id = p_item;
  return jsonb_build_object('ok', true);
end $$;

-- Repaso: acierto sube una caja (1, 3, 7, 14 y 30 días); fallo vuelve a la caja 0 (mañana). Caja 5 = aprendida.
create or replace function public.palabra_repasar(p_item text, p_ok boolean)
returns jsonb language plpgsql security definer set search_path to public as $$
declare v public.palabras_alumno%rowtype; v_hoy date := (now() at time zone 'America/Bogota')::date; v_dias int[] := array[1, 3, 7, 14, 30]; v_caja int;
begin
  if auth.uid() is null or not public.palabras_es_miembro() then return jsonb_build_object('ok', false, 'motivo', 'miembros'); end if;
  if p_item !~ '^v-[a-z0-9-]{2,40}$' then return jsonb_build_object('ok', false, 'motivo', 'item'); end if;
  insert into public.palabras_alumno (user_id, item_id, origen) values (auth.uid(), p_item, 'repaso') on conflict do nothing;
  select * into v from public.palabras_alumno where user_id = auth.uid() and item_id = p_item for update;
  if p_ok then v_caja := least(v.caja + 1, 5); else v_caja := 0; end if;
  update public.palabras_alumno set caja = v_caja,
    proxima = v_hoy + case when p_ok then v_dias[v_caja] else 1 end,
    aciertos = aciertos + case when p_ok then 1 else 0 end, fallos = fallos + case when p_ok then 0 else 1 end,
    aprendida_at = case when v_caja = 5 then coalesce(aprendida_at, now()) else null end, updated_at = now()
    where user_id = auth.uid() and item_id = p_item returning * into v;
  return jsonb_build_object('ok', true, 'caja', v.caja, 'proxima', v.proxima, 'aprendida', v.aprendida_at is not null);
end $$;

create or replace function public.palabras_estado()
returns jsonb language sql stable security definer set search_path to public as $$
  select jsonb_build_object(
    'miembro', public.palabras_es_miembro(),
    'hoy', (now() at time zone 'America/Bogota')::date,
    'guardadas', coalesce((select jsonb_agg(jsonb_build_object('id', item_id, 'origen', origen, 'caja', caja, 'proxima', proxima, 'aciertos', aciertos, 'fallos', fallos, 'aprendida', aprendida_at is not null) order by created_at desc)
      from public.palabras_alumno where user_id = auth.uid()), '[]'::jsonb),
    'olvidadas', coalesce((select jsonb_agg(jsonb_build_object('id', m.item_id, 'fallos', m.fail_count) order by m.fail_count desc, m.last_seen_at desc)
      from public.mistake_stats m where m.user_id = auth.uid() and m.kind = 'vocab' and m.status = 'active' and m.item_id ~ '^v-[a-z0-9-]{2,40}$'
        and not exists (select 1 from public.palabras_alumno p where p.user_id = m.user_id and p.item_id = m.item_id)), '[]'::jsonb))
  where auth.uid() is not null
$$;

revoke execute on function public.palabra_guardar(text, text), public.palabra_quitar(text), public.palabra_repasar(text, boolean), public.palabras_estado() from public, anon;
grant execute on function public.palabra_guardar(text, text), public.palabra_quitar(text), public.palabra_repasar(text, boolean), public.palabras_estado() to authenticated;
