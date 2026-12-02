-- Aplicada en Supabase el 1-dic-2026 (antes en supabase/pendientes). Revertir: supabase/pendientes/20261216_riso_sin_respuesta_revertir.sql
-- ============================================================
-- Riso para todos: registro ANÓNIMO de las preguntas que Riso no supo responder sin IA.
-- Sirve para ampliar poco a poco su conocimiento preprogramado (riso/riso-saber.js y las fichas).
--
-- Privacidad:
--   - No se guarda usuario, correo, IP ni sesión. Solo el texto limpio, el tipo de cuenta (visitante, gratis,
--     miembro, cuenta), si era de inglés o de la academia, la página y cuántas veces se repitió.
--   - La base vuelve a limpiar el texto aunque el navegador ya lo haya hecho: correos, cadenas largas de números
--     (teléfonos, tarjetas, documentos) y lo que siga a «contraseña:» se reemplazan por [dato]. 160 caracteres máx.
--   - Nadie lo puede leer desde el navegador (RLS sin políticas, sin permisos de lectura). Solo Leo, desde el SQL
--     Editor (rol de servicio), con la vista riso_sin_respuesta_top.
--
-- Abuso:
--   - Preguntas iguales (sin tildes ni mayúsculas) se juntan en una sola fila y suben el contador: no crecen filas.
--   - Como máximo 300 preguntas NUEVAS por día en total; pasado eso solo se cuentan repeticiones.
--   - Las filas sin repetir de más de 90 días se borran solas al registrar.
-- Reversión: supabase/pendientes/20261216_riso_sin_respuesta_revertir.sql
-- ============================================================

create table if not exists public.riso_sin_respuesta (
  clave      text primary key,                                    -- md5 del texto normalizado
  texto      text not null check (char_length(texto) between 3 and 160),
  plan       text not null check (plan in ('visitante', 'gratis', 'miembro', 'cuenta')),
  tipo       text not null check (tipo in ('academia', 'ingles')),
  pagina     text not null default '' check (char_length(pagina) <= 60),
  veces      integer not null default 1,
  primera    timestamptz not null default now(),
  ultima     timestamptz not null default now(),
  revisada   boolean not null default false                       -- Leo la marca cuando ya la agregó a Riso
);
create index if not exists riso_sin_respuesta_primera_idx on public.riso_sin_respuesta (primera);

alter table public.riso_sin_respuesta enable row level security;
revoke all on public.riso_sin_respuesta from anon, authenticated;

create or replace function public.riso_registrar_sin_respuesta(p_texto text, p_plan text, p_tipo text, p_pagina text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_t text; v_norm text; v_clave text; v_plan text; v_tipo text; v_pag text; v_nuevas int;
begin
  if p_texto is null then return false; end if;
  -- Limpieza en la base (no se confía en el navegador)
  v_t := left(regexp_replace(p_texto, '\s+', ' ', 'g'), 300);
  v_t := regexp_replace(v_t, '[^\s@]+@[^\s@]+\.[A-Za-z]{2,}', '[dato]', 'g');
  v_t := regexp_replace(v_t, '(\d[\s().-]?){7,}', '[dato] ', 'g');
  v_t := regexp_replace(v_t, '(contrase(n|ñ)a|password|clave|cvv|pin)\s*[:=]?\s*\S+', '\1 [dato]', 'gi');
  v_t := btrim(left(v_t, 160));
  if char_length(v_t) < 3 then return false; end if;

  v_plan := case when p_plan in ('visitante', 'gratis', 'miembro', 'cuenta') then p_plan else 'visitante' end;
  v_tipo := case when p_tipo in ('academia', 'ingles') then p_tipo else 'academia' end;
  v_pag  := left(regexp_replace(coalesce(p_pagina, ''), '[^A-Za-z0-9._/-]', '', 'g'), 60);
  v_norm := lower(translate(v_t, 'ÁÉÍÓÚÜÑáéíóúüñ¿¡?!.,;:"''«»', 'AEIOUUNaeiouun'));
  v_norm := btrim(regexp_replace(v_norm, '\s+', ' ', 'g'));
  v_clave := md5(v_norm);

  update public.riso_sin_respuesta set veces = least(veces + 1, 1000000), ultima = now() where clave = v_clave;
  if found then return true; end if;

  -- Tope diario de preguntas nuevas (protege contra quien quiera llenar la tabla)
  perform pg_advisory_xact_lock(hashtext('riso_sin_respuesta'));
  select count(*) into v_nuevas from public.riso_sin_respuesta where primera >= date_trunc('day', now());
  if v_nuevas >= 300 then return false; end if;
  delete from public.riso_sin_respuesta where veces = 1 and ultima < now() - interval '90 days';

  insert into public.riso_sin_respuesta (clave, texto, plan, tipo, pagina)
    values (v_clave, v_t, v_plan, v_tipo, v_pag)
    on conflict (clave) do update set veces = least(public.riso_sin_respuesta.veces + 1, 1000000), ultima = now();
  return true;
end;
$$;

revoke all on function public.riso_registrar_sin_respuesta(text, text, text, text) from public;
grant execute on function public.riso_registrar_sin_respuesta(text, text, text, text) to anon, authenticated;

-- Para Leo (SQL Editor): lo más preguntado que Riso todavía no sabe responder.
create or replace view public.riso_sin_respuesta_top with (security_invoker = true) as
  select texto, tipo, plan, veces, pagina, primera, ultima
  from public.riso_sin_respuesta where not revisada
  order by veces desc, ultima desc;
revoke all on public.riso_sin_respuesta_top from anon, authenticated;
