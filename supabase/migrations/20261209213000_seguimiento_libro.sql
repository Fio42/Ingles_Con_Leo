-- 9 dic 2026: medición del correo de seguimiento del libro (clics y conversiones, sin duplicados) y envío diario.
alter table public.compras add column if not exists seguimiento_clic_at timestamptz, add column if not exists seguimiento_clics integer not null default 0;
create or replace view public.seguimiento_libro_resultados with (security_invoker = true) as
select count(*) filter (where c.seguimiento_enviado_at is not null) enviados,
       count(*) filter (where c.seguimiento_clic_at is not null) con_clic,
       count(*) filter (where c.seguimiento_enviado_at is not null and p.member_since > c.seguimiento_enviado_at) miembros_despues
  from public.compras c left join public.profiles p on p.id = c.user_id
 where c.producto = 'libro-100-errores';
revoke all on public.seguimiento_libro_resultados from anon, authenticated;
create or replace function public.compras_registrar_clic(p_id bigint) returns void
language sql security definer set search_path to public as $$
  update public.compras set seguimiento_clics = seguimiento_clics + 1, seguimiento_clic_at = coalesce(seguimiento_clic_at, now())
   where id = p_id and seguimiento_enviado_at is not null;
$$;
revoke execute on function public.compras_registrar_clic(bigint) from public, anon, authenticated;
-- Una vez al día a las 10:41 de Bogotá. La función no envía nada antes del 19 dic 2026 ni antes de 10 días desde la compra.
select cron.schedule('inglesconleo-seguimiento-libro', '41 15 * * *', $$
  select net.http_post(url := 'https://iviksyhzhiygkuaojply.supabase.co/functions/v1/seguimiento-libro',
    headers := jsonb_build_object('Content-Type','application/json','x-internal-secret',(select decrypted_secret from vault.decrypted_secrets where name = 'internal_functions_secret')),
    body := '{}'::jsonb, timeout_milliseconds := 120000);
$$);
