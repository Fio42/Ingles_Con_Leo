-- 9 dic 2026: registra cada hora las compras pagadas en Stripe (solo lectura en Stripe), aunque el comprador no descargue.
select cron.schedule('inglesconleo-compras-sincronizar', '23 * * * *', $$
  select net.http_post(url := 'https://iviksyhzhiygkuaojply.supabase.co/functions/v1/compras',
    headers := jsonb_build_object('Content-Type','application/json','x-internal-secret',(select decrypted_secret from vault.decrypted_secrets where name = 'internal_functions_secret')),
    body := '{"accion":"sincronizar","dias":2}'::jsonb, timeout_milliseconds := 90000);
$$);
