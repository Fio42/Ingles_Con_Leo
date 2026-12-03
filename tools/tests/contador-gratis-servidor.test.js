#!/usr/bin/env node
/* Contador de los 6 ejercicios gratis en el SERVIDOR (free_count_bump). PGlite con el esquema real minimo.
   Corre con: LEO_PGLITE_DIR=<carpeta con @electric-sql/pglite> node tools/tests/contador-gratis-servidor.test.js */
const fs = require('fs'), path = require('path'), assert = require('assert');
const H = require('./academia-pg-helpers.js');
const MIG = process.env.LEO_MIG_DIR || path.join(H.root, 'private', 'migraciones_aplicadas');
let ok = 0, bad = 0;
async function test(n, f){ try{ await f(); ok++; console.log('  ok  ' + n); }catch(e){ bad++; console.log('FALLA ' + n + '\n  ' + (e.stack || e).toString().split('\n').slice(0, 3).join('\n  ')); } }
(async () => {
  const PG = await H.loadPglite(); if(!PG){ require('./omitir.js')('omitida: falta @electric-sql/pglite'); return; }
  const db = await H.freshDb(PG, []);
  await db.exec(fs.readFileSync(path.join(MIG, '20261203_contador_gratis_servidor.sql'), 'utf8'));
  const bump = (uid, d) => H.asUser(db, uid, () => db.query('select public.free_count_bump($1::date) n', [d || null])).then(r => r.rows[0].n);
  const row = async uid => (await db.query('select * from public.profiles where id = $1', [uid])).rows[0];
  const today = (await db.query('select current_date::text d')).rows[0].d;
  await test('suma de a 1 y marca primer ejercicio y limite en el 6', async () => {
    for(let i = 1; i <= 6; i++) assert.strictEqual(await bump(H.U.free, today), i);
    const r = await row(H.U.free);
    assert.ok(r.free_first_exercise_at && r.free_daily_limit_reached_at && r.free_last_practice_at);
    assert.strictEqual(await bump(H.U.free, today), 7);
  });
  await test('el primer ejercicio no se vuelve a marcar', async () => {
    const a = (await row(H.U.free)).free_first_exercise_at; await bump(H.U.free, today); assert.strictEqual(String((await row(H.U.free)).free_first_exercise_at), String(a));
  });
  await test('una fecha vieja o inventada no reinicia el conteo', async () => {
    const before = (await row(H.U.free)).free_daily_count;
    assert.strictEqual(await bump(H.U.free, '2020-01-01'), before + 1);   // fuera de +-1 dia: se usa la fecha del servidor
    const ayer = (await db.query("select (current_date - 1)::text d")).rows[0].d;
    assert.strictEqual(await bump(H.U.free, ayer), before + 2);           // ayer no regresa el dia
  });
  await test('dia nuevo empieza en 1', async () => {
    await db.query("update public.profiles set free_daily_date = current_date - 1, free_daily_count = 6 where id = $1", [H.U.free]);
    assert.strictEqual(await bump(H.U.free, today), 1);
  });
  await test('miembro no se cuenta; visitante no puede llamarla', async () => {
    assert.strictEqual(await bump(H.U.a, today), 0);
    await db.exec('begin'); let denied = false;
    try{ await db.exec("set local role anon"); await db.query('select public.free_count_bump(null)'); }catch(e){ denied = /permission/.test(e.message); }
    await db.exec('rollback'); assert.ok(denied, 'anon debe quedar fuera');
  });
  await test('PASO B: con el UPDATE directo quitado ya no se puede poner el contador en 0', async () => {
    await db.exec(fs.readFileSync(path.join(MIG, '20261203_contador_gratis_cerrar.sql'), 'utf8'));
    let denied = false;
    try{ await H.asUser(db, H.U.free, () => db.query('update public.profiles set free_daily_count = 0 where id = $1', [H.U.free])); }catch(e){ denied = /permission/.test(e.message); }
    assert.ok(denied, 'debe negar'); assert.ok(await bump(H.U.free, today) >= 2, 'la funcion sigue sumando');
  });
  console.log(bad ? bad + ' FALLAN, ' + ok + ' ok' : ok + ' pruebas ok');
  process.exitCode = bad ? 1 : 0;
})();
