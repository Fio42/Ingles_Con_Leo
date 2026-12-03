// Prueba: los correos de marketing pueden salir por el relevo (Brevo) sin tocar el cupo de Resend,
// y los correos criticos/transaccionales siguen saliendo por Resend. (3 dic 2026)
// Uso: node tools/tests/correo-marketing-relevo.test.js
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
let ok = 0, bad = 0;
const t = (name, cond) => { if (cond) { ok++; } else { bad++; console.log('  FAIL ' + name); } };

const files = ['supabase/functions/upgrade-nudge-emails/index.ts', 'supabase_functions/streak-reminder-email.ts', 'supabase_functions/survey-15d-email.ts'];
for (const f of files) {
  const s = read(f);
  const m = s.match(/const MARKETING_MAIL_URL = ([^\n\r]+)/);
  t(f + ': define MARKETING_MAIL_URL', !!m);
  const expr = m[1].replace(/\)!/g, ')');
  const evalWith = env => Function('Deno', 'return ' + expr)({ env: { get: k => env[k] } });
  t(f + ': sin secreto usa Resend', evalWith({}) === 'https://api.resend.com/emails');
  t(f + ': valor raro usa Resend', evalWith({ MARKETING_MAIL_URL: 'x' }) === 'https://api.resend.com/emails');
  t(f + ': con secreto usa el relevo', evalWith({ MARKETING_MAIL_URL: 'https://p.supabase.co/functions/v1/mail-relay' }) === 'https://p.supabase.co/functions/v1/mail-relay');
  const marketingCalls = (s.match(/fetch\(MARKETING_MAIL_URL/g) || []).length;
  const flowHeaders = (s.match(/'x-mail-flow': 'marketing'/g) || []).length;
  t(f + ': cada envio de marketing marca x-mail-flow', marketingCalls > 0 && marketingCalls === flowHeaders);
}
const up = read('supabase/functions/upgrade-nudge-emails/index.ts');
const welcome = up.slice(up.indexOf('async function sendMemberWelcomeViaResend'), up.indexOf('async function sendMemberWelcomeViaResend') + 400);
t('la bienvenida de miembros (transaccional) sigue saliendo por Resend', welcome.includes("fetch('https://api.resend.com/emails'"));
t('upgrade-nudge: copia de supabase_functions identica', read('supabase_functions/upgrade-nudge-emails.ts') === up);
for (const f of ['supabase_functions/send-password-reset.ts', 'supabase_functions/stripe-webhook.ts', 'supabase_functions/paypal-webhook.ts', 'supabase_functions/mp-webhook.ts', 'supabase_functions/payment-recovery-emails.ts', 'supabase_functions/account-deletion.ts']) {
  t(f + ': no usa el relevo de marketing', !read(f).includes('MARKETING_MAIL_URL'));
}
console.log(ok + ' ok, ' + bad + ' fallaron');
process.exit(bad ? 1 : 0);
