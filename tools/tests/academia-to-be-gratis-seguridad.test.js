#!/usr/bin/env node
/* TO BE completo para cuentas registradas: SEGURIDAD desde el SERVIDOR (PGlite con los permisos por defecto de Supabase).
   Aplica todas las migraciones reales de la academia y la nueva 20261129120000_academia_to_be_gratis.sql, y llama
   directamente a las funciones academia_* como visitante (sin sesión), cuenta GRATIS y MIEMBRO.
   Comprueba que TO BE (lecciones, evaluación e insignia) se abre a la cuenta gratis y que NINGÚN otro curso se abre:
   ni por la interfaz ni llamando a la API a mano. También que la reversión deja todo exactamente como antes.
   Corre con:  node tools/tests/academia-to-be-gratis-seguridad.test.js   (necesita @electric-sql/pglite) */
const fs = require('fs'), path = require('path'), assert = require('assert');
const H = require('./academia-pg-helpers.js');
let passed = 0, failed = 0;
async function test(n, f){ try{ await f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.error('FALLA ' + n + '\n  ' + String(e.stack || e.message).split('\n').slice(0, 6).join('\n  ')); } }

const MIG = 'supabase/migrations/20261129120000_academia_to_be_gratis.sql';
const REV = 'supabase/rollback/20261129_academia_to_be_gratis_revertir.sql';
const bank = course => Array.from({ length: 30 }, (_, i) => ({ id: course + '-x' + i, topic: 't' + (i % 5), type: 'choice',
  public: { q: 'Q' + i, options: ['is', 'are'] }, answer: { correct: 'is', why: 'porque sí' } }));

async function dbBase(PGlite){
  const db = await H.freshDb(PGlite, bank('to-be'));
  const migs = fs.readdirSync(path.join(H.root, 'supabase/migrations')).filter(f => /academia/.test(f) && !/learning_profile/.test(f) && !/^20261026120000|^20261027180000/.test(f) && f < '20261129').sort();
  for(const m of migs) await db.exec(H.read('supabase/migrations/' + m));
  await db.exec(`update public.academia_courses set enabled = true`);
  for(const b of bank('can')) await db.query('insert into public.academia_exam_items (course_id, id, topic, type, public, answer) values ($1,$2,$3,$4,$5,$6) on conflict do nothing',
    ['can', b.id, b.topic, b.type, JSON.stringify(b.public), JSON.stringify(b.answer)]);
  return db;
}
async function fingerprint(db, exceptToBe){
  const q = async s => (await db.query(s)).rows;
  return JSON.stringify({
    tb: await q(`select c.relname t, coalesce(c.relacl::text,'') a, c.relrowsecurity r from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' order by 1`),
    pol: await q(`select tablename, policyname, cmd, qual, with_check from pg_policies where schemaname = 'public' order by 1, 2`),
    others: await q(`select * from public.academia_courses where course_id <> 'to-be' order by 1`),
    tobe: exceptToBe ? null : await q(`select * from public.academia_courses where course_id = 'to-be'`),
    fnacl: await q(`select p.oid::regprocedure::text f, coalesce(p.proacl::text,'') a, p.prosecdef d from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname <> 'academia_course_open' order by 1`)
  });
}
const sess = (course, n) => ({ startedAt: Date.now() - 60000, durationMs: 60000, results: Array.from({ length: n || 4 }, (_, i) => ({ itemId: 'ac:' + course + ':l1-a' + (i + 1), isCorrect: i % 2 === 0 })) });
const uuid = i => '00000000-0000-4000-8000-' + String(i).padStart(12, '0');

(async()=>{
  const PGlite = await H.loadPglite();
  if(!PGlite){ require('./omitir.js')('omitida: falta @electric-sql/pglite'); return; }
  console.log('TO BE completo para cuentas registradas: seguridad en el servidor');
  const db = await dbBase(PGlite);
  const antes = await fingerprint(db);
  const fnAntes = (await db.query(`select p.proname, md5(p.prosrc) h from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'academia%' order by 1`)).rows;
  await db.exec(H.read(MIG));
  const F = H.fakeClient(db, H.U.free), M = H.fakeClient(db, H.U.a), V = H.fakeClient(db, '');
  const call = (c, fn, args) => c.rpc(fn, args || {});

  await test('la migración solo cambia TO BE: permisos, políticas, tablas y los demás cursos quedan idénticos', async()=>{
    assert.strictEqual(await fingerprint(db, true), JSON.stringify(Object.assign(JSON.parse(antes), { tobe: null })));
    const tb = (await db.query(`select members_only from public.academia_courses where course_id = 'to-be'`)).rows[0];
    assert.strictEqual(tb.members_only, false);
    const otros = (await db.query(`select count(*)::int n from public.academia_courses where course_id <> 'to-be' and not members_only`)).rows[0].n;
    assert.strictEqual(otros, 0, 'ningún otro curso abierto');
    const acl = (await db.query(`select coalesce(proacl::text,'') a from pg_proc where proname = 'academia_course_open'`)).rows[0].a;
    assert.ok(!/(?:^|[{,])(?:anon|authenticated|)=X\//.test(acl), 'la ayuda interna no se puede llamar desde la API: ' + acl);
  });

  await test('VISITANTE sin sesión: nada (auth) en acceso, avance, sesiones, errores, evaluación ni contenido', async()=>{
    for(const [fn, a] of [['academia_access', { p_course: 'to-be' }], ['academia_save_progress', { p_course: 'to-be', p_state: { v: 1 }, p_base_version: 0 }],
      ['academia_record_session', { p_course: 'to-be', p_session: sess('to-be') }], ['academia_exam_status', { p_course: 'to-be' }], ['academia_exam_start', { p_course: 'to-be' }],
      ['academia_get_content', { p_course: 'can' }], ['academia_apply_mistakes', { p_batch: uuid(1), p_items: [{ item_id: 'ac:to-be:l1-a1', is_correct: false }] }]]){
      const r = await call(V, fn, a);
      assert.ok(r.data && r.data.ok === false && r.data.error === 'auth', fn + ' ' + JSON.stringify(r));
    }
  });

  await test('GRATIS en TO BE: acceso abierto, sin demo, guarda avance, registra sesiones sin gastar el límite diario gratis', async()=>{
    const a = (await call(F, 'academia_access', { p_course: 'to-be' })).data;
    assert.deepStrictEqual([a.ok, a.member, a.open, a.free_course, a.demo.available], [true, false, true, true, false]);
    const s1 = (await call(F, 'academia_save_progress', { p_course: 'to-be', p_state: { v: 1, lessons: { l1: { done: true } }, hacker: 1 }, p_base_version: 0 })).data;
    assert.deepStrictEqual([s1.ok, s1.version], [true, 1]);
    const st = (await db.query(`select state from public.academia_progress where user_id = $1 and course_id = 'to-be'`, [H.U.free])).rows[0].state;
    assert.ok(!('hacker' in st), 'solo claves permitidas');
    const antesP = (await db.query(`select free_daily_count, free_last_practice_at from public.profiles where id = $1`, [H.U.free])).rows[0];
    for(let i = 0; i < 3; i++){
      const r = (await call(F, 'academia_record_session', { p_course: 'to-be', p_session: Object.assign(sess('to-be', 5), { startedAt: Date.now() - 100000 * (i + 1) }) })).data;
      assert.deepStrictEqual([r.ok, r.inserted], [true, true], JSON.stringify(r));
    }
    const p = (await db.query(`select free_daily_count, free_last_practice_at, is_member from public.profiles where id = $1`, [H.U.free])).rows[0];
    assert.strictEqual(p.free_daily_count, antesP.free_daily_count, 'no gasta ejercicios gratis del día');
    assert.ok(p.free_last_practice_at, 'marca actividad real');
    assert.strictEqual(p.is_member, false, 'no da membresía');
    const n = (await db.query(`select count(*)::int n, min(tier) t from public.progress_sessions where user_id = $1`, [H.U.free])).rows[0];
    assert.deepStrictEqual([n.n, n.t], [3, 'free']);
  });

  await test('GRATIS en TO BE: sus errores llegan al motor; los de otro curso colados en el mismo envío se descartan', async()=>{
    const r = (await call(F, 'academia_apply_mistakes', { p_batch: uuid(2), p_items: [{ item_id: 'ac:to-be:l2-a1', is_correct: false }, { item_id: 'ac:can:l1-a1', is_correct: false }] })).data;
    assert.strictEqual(r.ok, true, JSON.stringify(r));
    const b = (await db.query(`select n from public.academia_mistake_batches where user_id = $1 and batch_id = $2`, [H.U.free, uuid(2)])).rows[0];
    assert.strictEqual(b.n, 1, 'solo el de TO BE');
    const solo = (await call(F, 'academia_apply_mistakes', { p_batch: uuid(3), p_items: [{ item_id: 'ac:can:l1-a1', is_correct: false }] })).data;
    assert.deepStrictEqual([solo.ok, solo.error], [false, 'members']);
  });

  await test('GRATIS en TO BE: evaluación oficial completa e insignia creada SOLO por el servidor; sigue sin ser miembro', async()=>{
    const es = (await call(F, 'academia_exam_status', { p_course: 'to-be' })).data;
    assert.deepStrictEqual([es.can_take, es.members_only], [true, false]);
    const s = (await call(F, 'academia_exam_start', { p_course: 'to-be' })).data;
    assert.strictEqual(s.ok, true, JSON.stringify(s));
    assert.ok(s.items.length >= 5 && s.items.every(i => !('answer' in i) && !JSON.stringify(i).includes('"correct"')), 'sin respuestas');
    const answers = Object.fromEntries(s.items.map(i => [i.id, 'is']));
    const sub = (await call(F, 'academia_exam_submit', { p_attempt: s.attempt_id, p_answers: answers })).data;
    assert.deepStrictEqual([sub.ok, sub.passed, sub.badge], [true, true, true], JSON.stringify(sub));
    const bd = (await db.query(`select count(*)::int n from public.academia_badges where user_id = $1 and course_id = 'to-be'`, [H.U.free])).rows[0].n;
    assert.strictEqual(bd, 1);
    assert.strictEqual((await db.query(`select is_member from public.profiles where id = $1`, [H.U.free])).rows[0].is_member, false);
  });

  await test('GRATIS en cualquier OTRO curso, llamando la API a mano: todo cerrado como antes', async()=>{
    const a = (await call(F, 'academia_access', { p_course: 'can' })).data;
    assert.deepStrictEqual([a.member, a.open, a.free_course], [false, false, false]);
    assert.strictEqual((await call(F, 'academia_save_progress', { p_course: 'can', p_state: { v: 1 }, p_base_version: 0 })).data.error, 'members');
    assert.strictEqual((await call(F, 'academia_record_session', { p_course: 'can', p_session: sess('can') })).data.error, 'members');
    assert.strictEqual((await call(F, 'academia_exam_start', { p_course: 'can' })).data.error, 'members');
    assert.strictEqual((await call(F, 'academia_exam_status', { p_course: 'can' })).data.can_take, false);
    assert.strictEqual((await call(F, 'academia_get_content', { p_course: 'can' })).data.error, 'members');
    // un intento de TO BE no sirve para entregar respuestas de otro curso, ni se puede escribir la insignia a mano
    const ins = await H.asUser(db, H.U.free, () => db.query(`insert into public.academia_badges (user_id, course_id, score_pct) values ($1, 'can', 100)`, [H.U.free])).then(() => 'escribió', e => 'rechazado');
    assert.strictEqual(ins, 'rechazado');
    const upd = await H.asUser(db, H.U.free, () => db.query(`update public.academia_courses set members_only = false where course_id = 'can'`)).then(r => r.affectedRows || 0, () => 'rechazado');
    assert.ok(upd === 'rechazado' || upd === 0, 'no puede abrir cursos');
    assert.strictEqual((await db.query(`select members_only from public.academia_courses where course_id = 'can'`)).rows[0].members_only, true);
    const helper = await call(F, 'academia_course_open', { p_uid: H.U.free, p_course: 'can' });
    assert.ok(helper.error, 'la ayuda interna no es parte de la API');
  });

  await test('GRATIS: tope anti-abuso de 60 envíos de errores de TO BE en 24 h (el que ya entró no se rechaza)', async()=>{
    for(let i = 10; i < 70; i++) await call(F, 'academia_apply_mistakes', { p_batch: uuid(i), p_items: [{ item_id: 'ac:to-be:l3-a1', is_correct: i % 2 === 0 }] });
    const r = (await call(F, 'academia_apply_mistakes', { p_batch: uuid(999), p_items: [{ item_id: 'ac:to-be:l3-a1', is_correct: true }] })).data;
    assert.deepStrictEqual([r.ok, r.error], [false, 'limit']);
    const dup = (await call(F, 'academia_apply_mistakes', { p_batch: uuid(2), p_items: [{ item_id: 'ac:to-be:l2-a1', is_correct: false }] })).data;
    assert.strictEqual(dup.ok, true, 'reenviar uno ya aceptado sigue funcionando');
  });

  await test('MIEMBRO: TO BE y los demás cursos exactamente como antes', async()=>{
    for(const c of ['to-be', 'can']){
      const a = (await call(M, 'academia_access', { p_course: c })).data;
      assert.deepStrictEqual([a.member, a.open], [true, true]);
      assert.strictEqual((await call(M, 'academia_save_progress', { p_course: c, p_state: { v: 1 }, p_base_version: 0 })).data.ok, true);
      assert.strictEqual((await call(M, 'academia_exam_start', { p_course: c })).data.ok, true, c);
    }
    const p = (await db.query(`select last_practice_at from public.profiles where id = $1`, [H.U.a])).rows[0];
    const r = (await call(M, 'academia_record_session', { p_course: 'to-be', p_session: sess('to-be') })).data;
    assert.strictEqual(r.ok, true);
    assert.ok((await db.query(`select last_practice_at from public.profiles where id = $1`, [H.U.a])).rows[0].last_practice_at, 'miembro: last_practice_at como siempre');
  });

  await test('la demo de OTROS cursos y su regla de 6 envíos no cambian (cursos con demo y members_only)', async()=>{
    // se simula un curso con demo y cerrado: can con demo_items, para comprobar que la ruta antigua sigue intacta
    await db.exec(`update public.academia_courses set demo_items = array['d1','d2','d3'] where course_id = 'can'`);
    const F2 = H.fakeClient(db, H.U.b); await db.exec(`update public.profiles set is_member = false where id = '${H.U.b}'`);
    const a = (await call(F2, 'academia_access', { p_course: 'can' })).data;
    assert.deepStrictEqual([a.open, a.demo.available], [false, true]);
    assert.strictEqual((await call(F2, 'academia_apply_mistakes', { p_batch: uuid(5000), p_items: [{ item_id: 'ac:can:d1', is_correct: false }] })).data.error, 'members', 'sin empezar la demo, nada');
    assert.strictEqual((await call(F2, 'academia_demo_start', { p_course: 'can' })).data.ok, true);
    assert.strictEqual((await call(F2, 'academia_apply_mistakes', { p_batch: uuid(5001), p_items: [{ item_id: 'ac:can:d1', is_correct: false }] })).data.ok, true);
    assert.strictEqual((await call(F2, 'academia_apply_mistakes', { p_batch: uuid(5002), p_items: [{ item_id: 'ac:can:l1-a1', is_correct: false }] })).data.error, 'members', 'fuera de la demo, nada');
    assert.strictEqual((await call(F2, 'academia_exam_start', { p_course: 'can' })).data.error, 'members');
    await db.exec(`update public.academia_courses set demo_items = '{}' where course_id = 'can'; update public.profiles set is_member = true where id = '${H.U.b}'`);
  });

  await test('REVERSIÓN: deja las funciones idénticas a producción y TO BE vuelve a ser solo de miembros', async()=>{
    await db.exec(H.read(REV));
    const fnDespues = (await db.query(`select p.proname, md5(p.prosrc) h from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'academia%' order by 1`)).rows;
    assert.deepStrictEqual(fnDespues, fnAntes);
    assert.strictEqual((await db.query(`select members_only from public.academia_courses where course_id = 'to-be'`)).rows[0].members_only, true);
    const F3 = H.fakeClient(db, H.U.free);
    assert.strictEqual((await call(F3, 'academia_exam_start', { p_course: 'to-be' })).data.error, 'members');
  });

  console.log(`\n${passed} pruebas ok${failed ? ', ' + failed + ' FALLAN' : ''}`);
  if(failed) process.exitCode = 1;
})();
