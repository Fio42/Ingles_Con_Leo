-- 7 dic 2026: registro de contactos con organizaciones (alianzas). Leo autoriza cada envío. Solo el servidor accede (RLS sin políticas).
-- Aplicada en producción el 7 dic con apply_migration. La función correo-alianza solo envía filas en estado 'aprobado', una vez.
create table if not exists public.alianzas_contactos (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  organizacion text not null,
  destinatario text not null,
  canal text not null check (canal in ('correo','formulario')),
  asunto text,
  mensaje text not null,
  enlace_utm text,
  estado text not null default 'borrador' check (estado in ('borrador','aprobado','enviando','enviado','error','respondido','descartado')),
  enviado_at timestamptz,
  respuesta_proveedor text,
  nota text
);
alter table public.alianzas_contactos enable row level security;
revoke all on public.alianzas_contactos from anon, authenticated;
