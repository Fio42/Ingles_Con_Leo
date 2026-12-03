#!/usr/bin/env node
/* Cuentas gratis: 6 explicaciones de Riso AI POR DÍA (supabase/migrations/20261202020000_leo_ai_trial_diario.sql) sobre la base real
   de la prueba (leo-ai.sql + 20261016001253_leo_ai_trial.sql) en PGlite.
   Corre las funciones SQL REALES (leo-ai.sql + la migracion) en un Postgres embebido (PGlite), sin tocar Supabase.
   Corre con:  node tools/tests/leo-ai-trial-sql.test.js   (desde la carpeta inglesconLeo)
   Necesita el paquete @electric-sql/pglite. No forma parte de las dependencias del sitio: si no esta instalado, la
   prueba se omite y avisa como instalarlo (npm i --no-save @electric-sql/pglite, o LEO_PGLITE_DIR=<carpeta que lo tiene>). */
const fs = require('fs'), path = require('path'), assert = require('assert');
const { createRequire } = require('module'), { pathToFileURL } = require('url');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(process.env.LEO_ROOT || root, f), 'utf8');

async function loadPglite(){
  const dirs = [process.env.LEO_PGLITE_DIR, process.cwd(), __dirname, root].filter(Boolean);
  for(const d of dirs){
    try{
      const p = createRequire(path.join(d, 'x.js')).resolve('@electric-sql/pglite');
      const m = await import(pathToFileURL(p).href);
      return m.PGlite || (m.default && m.default.PGlite);
    }catch(e){ /* sigue */ }
  }
  return null;
}
let passed = 0, failed = 0;
async function test(name, fn){
  try{ await fn(); passed++; console.log('  ok  ' + name); }
  catch(e){ failed++; console.log('  FAIL ' + name + '\n       ' + String(e.message).split('\n')[0]); }
}
const U = { free1:'00000000-0000-4000-8000-000000000001', free2:'00000000-0000-4000-8000-000000000002', free3:'00000000-0000-4000-8000-000000000003', member:'00000000-0000-4000-8000-0000000000aa' };

(async()=>{
  const PGlite = await loadPglite();
  console.log('Riso AI: 6 explicaciones gratis por día (base de datos)');
  if(!PGlite){ require('./omitir.js')('  omitida: instala @electric-sql/pglite (npm i --no-save @electric-sql/pglite) o define LEO_PGLITE_DIR'); return; }

  async function fresh(){
    const db = new PGlite();
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create schema auth;
      create table auth.users (id uuid primary key, email_confirmed_at timestamptz);
      create table public.profiles (id uuid primary key references auth.users(id), is_member boolean not null default false, member_since timestamptz);
      insert into auth.users values ('${U.free1}', now()), ('${U.free2}', now()), ('${U.free3}', null), ('${U.member}', now());
      insert into public.profiles (id, is_member, member_since) values ('${U.free1}', false, null), ('${U.free2}', false, null), ('${U.free3}', false, null), ('${U.member}', true, now());
    `);
    await db.exec(read('supabase_functions/leo-ai.sql'));
    await db.exec(read('supabase/migrations/20261016001253_leo_ai_trial.sql'));
    await db.exec(`create or replace function public.ai_sin_limite_individual(p uuid) returns boolean language sql as $$ select false $$;`);   // existe en producción (limites_cuenta_admin)
    await db.exec(read('supabase/migrations/20261202020000_leo_ai_trial_diario.sql'));
    await db.exec(`update public.leo_ai_config set enabled = true, public = true, trial_enabled = true`);
    return db;
  }
  const one = async (db, sql, params) => (await db.query(sql, params)).rows[0];
  const begin = async (db, u, r) => (await one(db, 'select public.leo_ai_begin($1,$2) as r', [u, r])).r;
  const finish = (db, u, r, status, ans) => db.query('select public.leo_ai_finish($1,$2,$3,$4,$5,1)', [u, r, status, ans ? JSON.stringify(ans) : null, status === 'failed' ? 'timeout' : '']);
  const status = async (db, u) => (await one(db, 'select public.leo_ai_trial_status($1) as s', [u])).s;
  const used = async (db, u) => { const r = await one(db, 'select used from public.leo_ai_trial where user_id = $1', [u]); return r ? r.used : null; };
  const ANS = { explanation:'x' };

  const db = await fresh();
  await test('trial_credits = 6 y el estado dice diario', async()=>{ const s = await status(db, U.free1); assert.strictEqual(s.credits, 6); assert.strictEqual(s.remaining, 6); assert.strictEqual(s.daily, true); });
  await test('6 explicaciones el mismo día; la séptima se frena antes de llamar a la IA', async()=>{
    for(let i = 1; i <= 6; i++){ const b = await begin(db, U.free1, 'req-dia1-' + i); assert.strictEqual(b.status, 'go', 'pedido ' + i + ': ' + JSON.stringify(b)); await finish(db, U.free1, 'req-dia1-' + i, 'completed', ANS); }
    assert.strictEqual(await used(db, U.free1), 6); assert.strictEqual((await status(db, U.free1)).remaining, 0);
    const b7 = await begin(db, U.free1, 'req-dia1-7'); assert.strictEqual(b7.status, 'trial_exhausted');
  });
  await test('un fallo del modelo no gasta', async()=>{ const b = await begin(db, U.free2, 'req-f-1'); assert.strictEqual(b.status, 'go'); await finish(db, U.free2, 'req-f-1', 'failed'); assert.strictEqual((await status(db, U.free2)).remaining, 6); });
  await test('al día siguiente vuelven a ser 6', async()=>{
    await db.exec(`update public.leo_ai_trial set day = day - 1 where user_id = '${U.free1}'`);
    assert.strictEqual((await status(db, U.free1)).remaining, 6);
    const b = await begin(db, U.free1, 'req-dia2-1'); assert.strictEqual(b.status, 'go'); await finish(db, U.free1, 'req-dia2-1', 'completed', ANS);
    assert.strictEqual(await used(db, U.free1), 1); assert.strictEqual((await status(db, U.free1)).remaining, 5);
  });
  await test('cuentas antiguas (sin día guardado) empiezan con 6 hoy', async()=>{
    await db.exec(`insert into public.leo_ai_trial (user_id, used, first_used_at, last_used_at) values ('${U.free2}', 5, now(), now()) on conflict (user_id) do update set used = 5, day = null`);
    assert.strictEqual((await status(db, U.free2)).remaining, 6);
  });
  await test('sin correo confirmado sigue sin prueba; el miembro no usa la prueba', async()=>{
    assert.strictEqual((await begin(db, U.free3, 'req-u-1')).status, 'trial_unverified');
    const m = await begin(db, U.member, 'req-m-1'); assert.strictEqual(m.status, 'go'); assert.strictEqual(m.trial, false);
  });
  await test('el navegador no puede llamar a las funciones', async()=>{
    for(const rol of ['anon', 'authenticated']){ await db.exec('set role ' + rol); let err = null; try{ await db.query(`select public.leo_ai_trial_status('${U.free1}')`); }catch(e){ err = e; } await db.exec('reset role'); assert.ok(err && /permission denied/i.test(err.message), rol); }
  });
  console.log(passed + ' ok, ' + failed + ' fallan'); process.exit(failed ? 1 : 0);
})();
