// Prepara y despliega el PROYECTO DE PRUEBAS de Supabase (nunca produccion). Uso, desde la carpeta inglesconLeo:
//   node tools/sandbox/desplegar.mjs sql         -> crea tools/sandbox/work/todo.sql (esquema + migracion nueva) para pegar en el SQL Editor
//   node tools/sandbox/desplegar.mjs funciones   -> despliega paypal-webhook y paypal-checkout en el proyecto de pruebas
//   node tools/sandbox/desplegar.mjs secretos    -> carga los secretos del archivo .env.sandbox en el proyecto de pruebas
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { here, root, loadEnv, need } from './lib.mjs';
const cmd = process.argv[2]; const env = loadEnv(); const work = path.join(here, 'work');
const sb = (args, extraEnv) => { const r = spawnSync('npx', ['--yes', 'supabase', ...args], { cwd: work, stdio: 'inherit', shell: process.platform === 'win32', env: { ...process.env, SUPABASE_ACCESS_TOKEN: env.SUPABASE_ACCESS_TOKEN, ...(extraEnv || {}) } }); if(r.status !== 0){ console.error('FALLO: supabase ' + args.join(' ')); process.exit(1); } };
fs.mkdirSync(work, { recursive: true });
if(cmd === 'sql'){
  const parts = [path.join(root, 'supabase_schema.sql'), path.join(root, 'supabase/migrations/20261119180000_paypal_annual_access_until.sql')];
  fs.writeFileSync(path.join(work, 'todo.sql'), parts.map(p => '-- ===== ' + path.basename(p) + ' =====\n' + fs.readFileSync(p, 'utf8')).join('\n\n'));
  console.log('Listo: ' + path.join(work, 'todo.sql') + '\nAbrelo, copia TODO y pegalo en Supabase (proyecto de PRUEBAS) > SQL Editor > New query > Run.');
} else if(cmd === 'funciones'){
  need(env, ['SUPABASE_ACCESS_TOKEN', 'SANDBOX_PROJECT_REF']);
  for(const n of ['paypal-webhook', 'paypal-checkout']){
    const d = path.join(work, 'supabase', 'functions', n); fs.mkdirSync(d, { recursive: true });
    fs.copyFileSync(path.join(root, 'supabase_functions', n + '.ts'), path.join(d, 'index.ts'));
  }
  fs.writeFileSync(path.join(work, 'supabase', 'config.toml'), 'project_id = "sandbox"\n');
  sb(['link', '--project-ref', env.SANDBOX_PROJECT_REF]);
  // El webhook lo llama PayPal (sin sesion de Supabase): va sin verificacion JWT, igual que en produccion (hoy se firma con PAYPAL_WEBHOOK_ID).
  sb(['functions', 'deploy', 'paypal-webhook', '--project-ref', env.SANDBOX_PROJECT_REF, '--no-verify-jwt', '--use-api']);
  sb(['functions', 'deploy', 'paypal-checkout', '--project-ref', env.SANDBOX_PROJECT_REF, '--use-api']);
  console.log('\nURL del webhook para PayPal Sandbox:\n  https://' + env.SANDBOX_PROJECT_REF + '.supabase.co/functions/v1/paypal-webhook');
} else if(cmd === 'secretos'){
  need(env, ['SUPABASE_ACCESS_TOKEN', 'SANDBOX_PROJECT_REF', 'PAYPAL_CLIENT_ID', 'PAYPAL_CLIENT_SECRET', 'PAYPAL_PLAN_ID', 'PAYPAL_PLAN_ID_ANNUAL', 'RESEND_API_KEY']);
  const secrets = { PAYPAL_MODE: 'sandbox', PAYPAL_ANNUAL_CHECKOUT: 'on', PAYPAL_CLIENT_ID: env.PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET: env.PAYPAL_CLIENT_SECRET, PAYPAL_PLAN_ID: env.PAYPAL_PLAN_ID, PAYPAL_PLAN_ID_ANNUAL: env.PAYPAL_PLAN_ID_ANNUAL, RESEND_API_KEY: env.RESEND_API_KEY };
  if(env.PAYPAL_WEBHOOK_ID) secrets.PAYPAL_WEBHOOK_ID = env.PAYPAL_WEBHOOK_ID; else console.log('(aviso) PAYPAL_WEBHOOK_ID aun vacio: el webhook rechazara avisos hasta que lo cargues y repitas este paso)');
  const f = path.join(work, '.secretos.tmp'); fs.writeFileSync(f, Object.entries(secrets).map(([k, v]) => k + '=' + v).join('\n') + '\n');
  try { sb(['secrets', 'set', '--env-file', f, '--project-ref', env.SANDBOX_PROJECT_REF]); } finally { fs.rmSync(f, { force: true }); }
  console.log('Secretos cargados en el proyecto de pruebas (SUPABASE_URL y las llaves de Supabase las pone Supabase solo).');
} else if(cmd === 'prod-funciones'){
  // PRODUCCION. Solo despues de que la ronda de Sandbox paso y de aplicar la migracion en produccion. Pide confirmacion escrita.
  const PROD = 'iviksyhzhiygkuaojply'; // el mismo proyecto que usa backend.js
  need(env, ['SUPABASE_ACCESS_TOKEN']);
  const rl = (await import('node:readline')).createInterface({ input: process.stdin, output: process.stdout });
  const ans = await new Promise(r => rl.question('Esto despliega paypal-webhook y paypal-checkout en PRODUCCION (' + PROD + '). Escribe PRODUCCION para continuar: ', r)); rl.close();
  if(ans.trim() !== 'PRODUCCION'){ console.log('Cancelado, no se desplego nada.'); process.exit(1); }
  for(const n of ['paypal-webhook', 'paypal-checkout']){
    const d = path.join(work, 'supabase', 'functions', n); fs.mkdirSync(d, { recursive: true });
    fs.copyFileSync(path.join(root, 'supabase_functions', n + '.ts'), path.join(d, 'index.ts'));
  }
  fs.writeFileSync(path.join(work, 'supabase', 'config.toml'), 'project_id = "prod"\n');
  sb(['functions', 'deploy', 'paypal-webhook', '--project-ref', PROD, '--no-verify-jwt', '--use-api']);
  sb(['functions', 'deploy', 'paypal-checkout', '--project-ref', PROD, '--use-api']);
  console.log('Desplegadas (webhook primero, luego checkout). El boton anual sigue apagado: no se toco PAYPAL_ANNUAL_CHECKOUT ni miembros.html.');
} else { console.log('Uso: node tools/sandbox/desplegar.mjs sql | funciones | secretos | prod-funciones'); process.exit(1); }
