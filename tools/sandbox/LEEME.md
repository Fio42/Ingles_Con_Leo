# Ronda de pruebas PayPal anual en Sandbox

Todo se corre en tu PC, en PowerShell, dentro de `C:\Users\fiocc\OneDrive\Desktop\inglesconLeo`. Necesita Node (ya lo usas para las pruebas).
Los secretos van SOLO en `tools/sandbox/.env.sandbox` (el repo ya lo ignora). No los pegues en el chat.

1. Supabase: crea un proyecto NUEVO de pruebas (nombre `ingles-sandbox`). Anota el codigo de la URL (https://CODIGO.supabase.co). En Project Settings > API copia anon y service_role.
   En supabase.com/dashboard/account/tokens genera un access token.
2. PayPal Sandbox (developer.paypal.com > Apps & Credentials > Sandbox): crea una app y copia Client ID y Secret.
   Subscriptions: crea un producto y 2 planes: mensual (el precio que quieras en sandbox) y anual 20.00 USD cada 1 ano (sin prueba gratis). Copia los 2 ids (P-...).
   Testing Tools > Sandbox Accounts: usa la cuenta Personal (compradora) que ya viene creada; su correo y contrasena estan ahi.
3. Copia `tools/sandbox/sandbox.env.example` a `tools/sandbox/.env.sandbox` y llena los valores (menos PAYPAL_WEBHOOK_ID por ahora).
4. `node tools/sandbox/desplegar.mjs sql` -> abre `tools/sandbox/work/todo.sql`, copia TODO y ejecutalo en el SQL Editor del proyecto de pruebas.
   Comprobar el cron: `select jobname, schedule, active from cron.job where jobname = 'inglesconleo-paypal-annual-expiry';` (debe dar 1 fila).
5. `node tools/sandbox/desplegar.mjs secretos` y luego `node tools/sandbox/desplegar.mjs funciones` (la primera vez pide iniciar sesion con el token).
6. PayPal: en tu app sandbox > Webhooks > Add webhook, URL = la que imprimio el paso 5. Marca TODOS los eventos de Billing subscription y Payment sale completed. Guarda y copia el Webhook ID a `.env.sandbox`. Repite `node tools/sandbox/desplegar.mjs secretos`.
7. Ronda, en este orden:
   - `node tools/sandbox/ronda.mjs anual` (te da un enlace; apruebalo con la cuenta compradora sandbox)
   - `node tools/sandbox/ronda.mjs cancelar`
   - `node tools/sandbox/ronda.mjs mensual` (otro enlace; apruebalo)
   - `node tools/sandbox/ronda.mjs vencer` (espera hasta 18 min la tarea real)
