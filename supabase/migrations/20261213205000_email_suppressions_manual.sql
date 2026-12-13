-- 13 dic 2026 (aplicada como email_suppressions_manual): exclusión manual pedida por Leo.
-- Motivo 'manual' = igual que un rebote temporal: pausa sin vencimiento de correos automáticos (marketing, recordatorios,
-- seguimientos) para esa dirección, sin marcarla inválida. Críticos y transaccionales siguen (mail-relay: HARD_REASONS).
-- Reversión: delete from public.email_suppressions where email = '...';  (el trigger quita la pausa)
alter table public.email_suppressions drop constraint email_suppressions_reason_check;
alter table public.email_suppressions add constraint email_suppressions_reason_check
  check (reason = any (array['transient_bounce','permanent_bounce','complaint','suppressed','manual']));
-- email_suppressions_sync() y profiles_apply_email_suppression(): 'manual' se trata como 'transient_bounce'
-- (ver la definición completa en la migración aplicada en Supabase).
