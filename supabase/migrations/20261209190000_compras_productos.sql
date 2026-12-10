-- 9 dic 2026: «Mis compras». Una fila por compra (hoy: el libro; preparado para más productos).
-- Sin correos guardados: solo el hash sha256 del correo del comprador, para vincular la compra a la cuenta
-- que demuestre ser dueña de ese correo (correo confirmado). La descarga la firma la función «compras».
create table if not exists public.compras (
  id bigint generated always as identity primary key,
  producto text not null,
  proveedor text not null default 'stripe',
  stripe_session_id text unique,
  email_hash text,
  user_id uuid references auth.users(id) on delete set null,
  monto numeric,
  moneda text,
  comprado_at timestamptz not null,
  vinculada_at timestamptz,
  seguimiento_enviado_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists compras_user_idx on public.compras(user_id);
create index if not exists compras_email_hash_idx on public.compras(email_hash) where user_id is null;
alter table public.compras enable row level security;
drop policy if exists "compras: ver las propias" on public.compras;
create policy "compras: ver las propias" on public.compras for select to authenticated using (user_id = (select auth.uid()));

-- Vincula por titularidad del correo (solo correos confirmados) y devuelve las compras de la cuenta.
create or replace function public.compras_mias()
returns table(id bigint, producto text, comprado_at timestamptz)
language plpgsql security definer set search_path to public as $$
declare u uuid := auth.uid(); em text; conf timestamptz;
begin
  if u is null then return; end if;
  select a.email, a.email_confirmed_at into em, conf from auth.users a where a.id = u;
  if em is not null and conf is not null then
    update public.compras c set user_id = u, vinculada_at = now()
     where c.user_id is null and c.email_hash = encode(extensions.digest(lower(trim(em)), 'sha256'), 'hex');
  end if;
  return query select c.id, c.producto, c.comprado_at from public.compras c where c.user_id = u order by c.comprado_at desc;
end $$;
revoke execute on function public.compras_mias() from public, anon;
grant execute on function public.compras_mias() to authenticated;

-- Para el correo de seguimiento (solo service_role): vincula todas las compras cuyo correo coincida con una
-- cuenta de correo confirmado. Misma regla de titularidad que compras_mias().
create or replace function public.compras_vincular_todas()
returns integer language plpgsql security definer set search_path to public as $$
declare n integer;
begin
  update public.compras c set user_id = a.id, vinculada_at = now()
    from auth.users a
   where c.user_id is null and a.email_confirmed_at is not null and c.email_hash = encode(extensions.digest(lower(trim(a.email)), 'sha256'), 'hex');
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.compras_vincular_todas() from public, anon, authenticated;
