-- Revierte 20261216_riso_sin_respuesta.sql (borra el registro anónimo de preguntas sin respuesta).
drop view if exists public.riso_sin_respuesta_top;
drop function if exists public.riso_registrar_sin_respuesta(text, text, text, text);
drop table if exists public.riso_sin_respuesta;
