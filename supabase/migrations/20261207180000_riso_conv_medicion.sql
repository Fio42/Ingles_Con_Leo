-- APLICADA el 7 dic 2026. Medición del respaldo con IA (conteos por estado y por tope, sin texto del alumno), límite global
-- adaptable sin código (conv_global_por_miembro, 0 = apagado) y cierre idempotente (finish solo cuenta una vez).
-- El cuerpo completo de riso_conv_reserve/riso_conv_finish/riso_conv_resumen quedó en la base; ver DEVLOG 7 dic.
create table if not exists public.riso_conv_diario (day date not null, clave text not null, n int not null default 0, primary key (day, clave));
alter table public.riso_conv_diario enable row level security;
revoke all on public.riso_conv_diario from anon, authenticated;
alter table public.leo_ai_config add column if not exists conv_global_por_miembro numeric not null default 0;
