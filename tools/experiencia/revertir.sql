-- REVERSIÓN de la experiencia (usar solo si hay un problema crítico).
-- Nivel 1 (recomendado, inmediato y sin perder nada): detener el otorgamiento. La experiencia ya reconocida se conserva
-- y se puede volver a activar con xp_reprocesar_usuario (solo suma lo que falte dentro de la ventana de 15 días).
drop trigger if exists xp_sesion   on public.progress_sessions;
drop trigger if exists xp_academia on public.academia_progress;
drop trigger if exists xp_examen   on public.academia_exam_attempts;
drop trigger if exists xp_error    on public.mistake_stats;
drop trigger if exists xp_tema     on public.user_tema;
-- La interfaz se retira revirtiendo en main el commit que añade el cargador en origen.js (experiencia.js deja de cargarse).

-- Nivel 2 (borrado total, SOLO con autorización de Leo; descomentar):
-- drop trigger if exists xp_borrar_cuenta on auth.users;
-- drop function if exists public.xp_resumen(), public.xp_resumenes(uuid[]), public.xp_importar_invitado(jsonb), public.xp__resumen(uuid),
--   public.xp_cargar_historial(integer, uuid), public.xp_reprocesar_usuario(uuid), public.xp_cerrar_historial(), public.xp_procesar_sesion(bigint),
--   public.xp_procesar_lecciones(uuid, text), public.xp_procesar_examen(uuid), public.xp_procesar_error(bigint), public.xp_procesar_tema(uuid, text),
--   public.xp__tg_sesion(), public.xp__tg_academia(), public.xp__tg_examen(), public.xp__tg_error(), public.xp__tg_tema(), public.xp__borrar_cuenta(),
--   public.xp__meta(uuid, date), public.xp__actividad(uuid, date), public.xp__anotar(uuid, text, text, date, integer), public.xp__dia_bloquear(uuid, date),
--   public.xp__dia_valido(uuid, date), public.xp__dia_de(timestamptz), public.xp__hoy(), public.xp_nivel(bigint), public.xp_umbral(integer);
-- drop table if exists public.xp_movimientos, public.xp_dia, public.xp_saldo, public.xp_config;
