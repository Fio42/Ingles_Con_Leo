-- 7 dic 2026: avisos del asesor de seguridad (previos). Las dos funciones de trigger no deben poder llamarse por la API;
-- los triggers siguen disparando (verificado con insercion como authenticated y rollback).
alter function public.origen_limpio(text, integer) set search_path = '';
revoke execute on function public.tr_sesion_temas() from public, anon, authenticated;
revoke execute on function public.sesion_ultima_practica() from public, anon, authenticated;
