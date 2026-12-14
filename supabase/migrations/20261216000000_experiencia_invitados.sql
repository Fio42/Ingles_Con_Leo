-- Fase 2 de la experiencia: el navegador de una cuenta recién creada puede pedir UNA transferencia de su práctica
-- de invitado (validada en el servidor, ver xp_importar_invitado). Aplicar solo al publicar la fase 2.
grant execute on function public.xp_importar_invitado(jsonb) to authenticated;
