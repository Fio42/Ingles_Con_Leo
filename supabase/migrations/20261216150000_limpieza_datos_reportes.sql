-- 16 dic 2026 · Datos personales en reportes (auditoría).
-- 1) riso_limpiar_texto YA EXISTE en producción (la usa riso_reportes) pero no estaba en el repositorio. Se documenta aquí
--    tal cual está en producción (create or replace idéntico: no cambia nada).
create or replace function public.riso_limpiar_texto(p text, p_max integer)
 returns text language plpgsql immutable set search_path to 'public' as $function$
declare v text;
begin
  if p is null then return null; end if;
  v := left(regexp_replace(p, '\s+', ' ', 'g'), p_max + 200);
  v := regexp_replace(v, '[^\s@]+@[^\s@]+\.[A-Za-z]{2,}', '[dato]', 'g');
  v := regexp_replace(v, '(\d[\s().-]?){7,}', '[dato] ', 'g');
  v := regexp_replace(v, '(contrase(n|ñ)a|password|clave|cvv|pin)\s*[:=]?\s*\S+', '\1 [dato]', 'gi');
  v := regexp_replace(v, '(me llamo|mi nombre es|my name is)\s+\S+(\s+[A-ZÁÉÍÓÚÑ]\S*)?', '\1 [dato]', 'gi');
  v := regexp_replace(v, 'https?://\S+', '[enlace]', 'gi');
  return nullif(btrim(left(v, p_max)), '');
end;
$function$;

-- 2) leobot_reports (formulario de soporte y reportes de Riso) guardaba el mensaje tal cual. Se quitan SOLO datos que nunca
--    hacen falta para atender: contraseñas, CVV, PIN y números de tarjeta (13 a 19 dígitos). El correo de contacto (columna
--    email) y lo demás del mensaje se conservan porque Soporte los necesita para responder. Solo afecta a reportes NUEVOS:
--    los 10 guardados al 16 dic no tienen ninguno de esos datos (comprobado), no se tocan.
create or replace function public.leobot_reports_limpiar()
 returns trigger language plpgsql set search_path to 'public' as $function$
begin
  if new.message is not null then
    new.message := regexp_replace(new.message, '(contrase(n|ñ)a|password|clave|cvv|cvc|pin)\s*[:=]?\s*\S+', '\1 [dato quitado]', 'gi');
    new.message := regexp_replace(new.message, '\m(\d[ -]?){13,19}\M', '[número quitado]', 'g');
  end if;
  return new;
end;
$function$;
drop trigger if exists leobot_reports_limpiar on public.leobot_reports;
create trigger leobot_reports_limpiar before insert on public.leobot_reports for each row execute function public.leobot_reports_limpiar();
