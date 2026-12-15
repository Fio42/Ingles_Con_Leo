-- Revierte 20261215120000_riso_medicion.sql (borra solo lo que esa migración creó; los conteos de Riso se pierden).
drop function if exists public.riso_informe(date, date);
drop view if exists public.riso_metricas_dia;
drop function if exists public.riso_valorar(integer, text, text, text, text);
drop function if exists public.riso_contar(text, text);
drop function if exists public._riso_plan();
drop table if exists public.riso_uso_alumno;
drop table if exists public.riso_uso;
delete from public.riso_reportes where origen = 'local';
