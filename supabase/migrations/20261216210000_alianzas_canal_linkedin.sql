-- 16 dic 2026: prospección por LinkedIn dentro del sistema de seguimiento existente (alianzas_contactos).
-- Solo amplía los canales permitidos. correo-alianza sigue enviando únicamente canal='correo' y estado='aprobado':
-- las filas de LinkedIn nunca se envían solas; Leo las manda a mano desde su cuenta y se marcan como enviadas.
-- Aplicado en producción con execute_sql el 16 dic 2026.
alter table public.alianzas_contactos drop constraint alianzas_contactos_canal_check,
  add constraint alianzas_contactos_canal_check check (canal = any (array['correo','formulario','linkedin']));
