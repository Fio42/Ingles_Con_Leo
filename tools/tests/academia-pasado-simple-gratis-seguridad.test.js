#!/usr/bin/env node
/* Pasado simple completo para cuentas registradas: SEGURIDAD desde el SERVIDOR (PGlite con los permisos por defecto de Supabase).
   Aplica las migraciones reales de la academia (TO BE gratis incluido), la del curso 12 y la nueva
   20261130130000_academia_pasado_simple_gratis.sql, y llama a las funciones academia_* como visitante, cuenta GRATIS y MIEMBRO.
   Comprueba: apagado no abre nada; encendido, la cuenta gratis tiene lecciones, contenido protegido, audio privado, evaluación
   e insignia de Pasado simple, y NINGÚN curso de miembros se abre (ni su contenido ni su audio); la reversión vuelve a producción.
   Corre con:  node tools/tests/academia-pasado-simple-gratis-seguridad.test.js   (necesita @electric-sql/pglite) */
const fs = require('fs'), path = require('path'), assert = require('assert');
const H = require('./academia-pg-helpers.js');
let passed = 0, failed = 0;
async function test(n, f){ try{ await f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.error('FALLA ' + n + '\n  ' + String(e.stack || e.message).split('\n').slice(0, 6).join('\n  ')); } }

const MIG = 'supabase/migrations/20261130130000_academia_pasado_simple_gratis.sql';
const REV = 'supabase/rollback/20261130_academia_pasado_simple_gratis_revertir.sql';
const bank = course => Array.from({ length: 30 }, (_, i) => ({ id: course + '-x' + i, topic: 't' + (i % 5), type: 'choice',
  public: { q: 'Q' + i, options: ['was', 'were'] }, answer: { correct: 'was', why: 'porque sí' } }));
const sess = (course, n) => ({ startedAt: Date.now() - 60000, durationMs: 60000, results: Array.from({ length: n || 4 }, (_, i) => ({ itemId: 'ac:' + course + ':l1-a' + (i + 1), isCorrect: i % 2 === 0 })) });
const fnSrc = async (db) => JSON.stringify((await db.query(`select p.proname, md5(p.prosrc) h, coalesce(p.proacl::text,'') a from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'academia%' order by 1`)).rows);

(async()=>{
  const PGlite = await H.loadPglite();
  if(!PGlite){ require('./omitir.js')('omitida: falta @electric-sql/pglite'); return; }
  console.log('Pasado simple gratis para cuentas registradas: seguridad en el servidor');
  const db = await H.freshDb(PGlite, []);
  const migs = fs.readdirSync(path.join(H.root, 'supabase/migrations')).filter(f => /academia/.test(f) && !/learning_profile/.test(f) && !/^20261026120000|^20261027180000/.test(f) && f < '20261130130000').sort();
  for(const m of migs) await db.exec(H.read('supabase/migrations/' + m));
  await db.exec(`update public.academia_courses set enabled = true where course_id <> 'pasado-simple'`);
  for(const c of ['pasado-simple', 'can']){
    for(const b of bank(c)) await db.query('insert into public.academia_exam_items (course_id, id, topic, type, public, answer) values ($1,$2,$3,$4,$5,$6) on conflict do nothing',
      [c, b.id, b.topic, b.type, JSON.stringify(b.public), JSON.stringify(b.answer)]);
    await db.query(`insert into public.academia_content (course_id, version, content) values ($1, 1, $2) on conflict do nothing`, [c, JSON.stringify({ lessons: [{ id: c + '-l1' }] })]);
  }
  const otrosAntes = JSON.stringify((await db.query(`select * from public.academia_courses where course_id <> 'pasado-simple' order by 1`)).rows);
  const prod = await fnSrc(db);
  await db.exec(H.read(MIG));
  const F = H.fakeClient(db, H.U.free), M = H.fakeClient(db, H.U.a), V = H.fakeClient(db, '');
  const call = (c, fn, args) => c.rpc(fn, args || {});

  await test('la migración solo abre Pasado simple: los otros 11 cursos quedan idénticos y la ayuda interna sigue fuera de la API', async()=>{
    assert.strictEqual(JSON.stringify((await db.query(`select * from public.academia_courses where course_id <> 'pasado-simple' order by 1`)).rows), otrosAntes);
    const ps = (await db.query(`select enabled, members_only from public.academia_courses where course_id = 'pasado-simple'`)).rows[0];
    assert.deepStrictEqual([ps.enabled, ps.members_only], [false, false], 'gratis pero APAGADO');
    const abiertos = (await db.query(`select array_agg(course_id order by course_id) a from public.academia_courses where not members_only`)).rows[0].a;
    assert.deepStrictEqual(abiertos, ['pasado-simple', 'to-be']);
    assert.ok((await call(F, 'academia_course_open', { p_uid: H.U.free, p_course: 'can' })).error, 'academia_course_open no se llama desde la API');
  });

  await test('APAGADO (como se entrega): nadie abre Pasado simple, ni gratis ni miembro', async()=>{
    for(const c of [F, M]){
      assert.strictEqual((await call(c, 'academia_access', { p_course: 'pasado-simple' })).data.error, 'course');
      assert.strictEqual((await call(c, 'academia_get_content', { p_course: 'pasado-simple' })).data.error, 'course');
      assert.strictEqual((await call(c, 'academia_audio_allowed', { p_name: 'pasado-simple/leo/exp-01.mp3' })).data, false);
    }
  });

  await db.exec(`update public.academia_courses set enabled = true where course_id = 'pasado-simple'`);

  await test('VISITANTE sin sesión: nada', async()=>{
    assert.strictEqual((await call(V, 'academia_get_content', { p_course: 'pasado-simple' })).data.error, 'auth');
    assert.strictEqual((await call(V, 'academia_access', { p_course: 'pasado-simple' })).data.error, 'auth');
    const au = await call(V, 'academia_audio_allowed', { p_name: 'pasado-simple/leo/exp-01.mp3' });
    assert.ok(au.data === false || au.error, 'sin audio');
  });

  await test('GRATIS en Pasado simple (encendido): acceso, contenido protegido, audio privado, avance y sesiones sin gastar el límite diario', async()=>{
    const a = (await call(F, 'academia_access', { p_course: 'pasado-simple' })).data;
    assert.deepStrictEqual([a.ok, a.member, a.open, a.free_course, a.demo.available], [true, false, true, true, false]);
    const k = (await call(F, 'academia_get_content', { p_course: 'pasado-simple' })).data;
    assert.strictEqual(k.ok, true, JSON.stringify(k));
    assert.strictEqual((await call(F, 'academia_audio_allowed', { p_name: 'pasado-simple/leo/exp-01.mp3' })).data, true);
    assert.strictEqual((await call(F, 'academia_save_progress', { p_course: 'pasado-simple', p_state: { v: 1 }, p_base_version: 0 })).data.ok, true);
    const antes = (await db.query(`select free_daily_count from public.profiles where id = $1`, [H.U.free])).rows[0].free_daily_count;
    const r = (await call(F, 'academia_record_session', { p_course: 'pasado-simple', p_session: sess('pasado-simple', 5) })).data;
    assert.deepStrictEqual([r.ok, r.inserted], [true, true], JSON.stringify(r));
    assert.strictEqual((await db.query(`select free_daily_count from public.profiles where id = $1`, [H.U.free])).rows[0].free_daily_count, antes, 'igual que TO BE: no gasta la práctica gratis del día');
  });

  await test('GRATIS en Pasado simple: evaluación oficial e insignia por el servidor; sigue sin ser miembro', async()=>{
    const s = (await call(F, 'academia_exam_start', { p_course: 'pasado-simple' })).data;
    assert.strictEqual(s.ok, true, JSON.stringify(s));
    const sub = (await call(F, 'academia_exam_submit', { p_attempt: s.attempt_id, p_answers: Object.fromEntries(s.items.map(i => [i.id, 'was'])) })).data;
    assert.deepStrictEqual([sub.ok, sub.passed, sub.badge], [true, true, true], JSON.stringify(sub));
    assert.strictEqual((await db.query(`select is_member from public.profiles where id = $1`, [H.U.free])).rows[0].is_member, false);
  });

  await test('GRATIS en un curso de MIEMBROS con contenido protegido: contenido, audio, lecciones y evaluación siguen cerrados', async()=>{
    assert.strictEqual((await call(F, 'academia_get_content', { p_course: 'can' })).data.error, 'members');
    assert.strictEqual((await call(F, 'academia_audio_allowed', { p_name: 'can/abc.mp3' })).data, false);
    // nombres armados a mano: con el curso gratis delante no se llega al audio de otro curso
    for(const n of ['pasado-simple/../can/abc.mp3', 'pasado-simple/../../can/abc.mp3', 'pasado-simple//can/abc.mp3', '/pasado-simple/abc.mp3', 'pasado-simple/a/b/c.mp3', 'pasado-simple/abc.mp3/../../can/x.mp3', 'pasado-simple/abc.txt', 'can%2Fabc.mp3'])
      assert.strictEqual((await call(F, 'academia_audio_allowed', { p_name: n })).data, false, n);
    assert.strictEqual((await call(F, 'academia_audio_allowed', { p_name: 'pasado-simple/02db3ae59d.mp3' })).data, true, 'audio normal del curso');
    // el contenido y el banco de examen de otros cursos tampoco se leen directo de las tablas
    for(const t of ['academia_content', 'academia_exam_items']){
      const r = await H.asUser(db, H.U.free, () => db.query(`select count(*)::int n from public.${t}`)).then(x => x.rows[0].n, () => 'rechazado');
      assert.ok(r === 'rechazado' || r === 0, t + ': ' + r);
    }
    assert.strictEqual((await call(F, 'academia_save_progress', { p_course: 'can', p_state: { v: 1 }, p_base_version: 0 })).data.error, 'members');
    assert.strictEqual((await call(F, 'academia_exam_start', { p_course: 'can' })).data.error, 'members');
    assert.strictEqual((await call(F, 'academia_access', { p_course: 'can' })).data.open, false);
  });

  await test('MIEMBRO: Pasado simple y los cursos de miembros, con su contenido y audio, como siempre', async()=>{
    for(const c of ['pasado-simple', 'can']){
      assert.strictEqual((await call(M, 'academia_get_content', { p_course: c })).data.ok, true, c);
      assert.strictEqual((await call(M, 'academia_audio_allowed', { p_name: c + '/x.mp3' })).data, true, c);
      assert.strictEqual((await call(M, 'academia_audio_allowed', { p_name: c + '/leo/exp-01.mp3' })).data, true, c + ' leo');
      assert.strictEqual((await call(M, 'academia_access', { p_course: c })).data.open, true, c);
    }
  });

  await test('REVERSIÓN: funciones idénticas a producción y Pasado simple vuelve a ser solo de miembros', async()=>{
    await db.exec(H.read(REV));
    assert.strictEqual(await fnSrc(db), prod);
    assert.strictEqual((await db.query(`select members_only from public.academia_courses where course_id = 'pasado-simple'`)).rows[0].members_only, true);
    assert.strictEqual((await call(F, 'academia_get_content', { p_course: 'pasado-simple' })).data.error, 'members');
    assert.strictEqual((await call(F, 'academia_audio_allowed', { p_name: 'pasado-simple/leo/exp-01.mp3' })).data, false);
  });

  console.log('\n' + passed + ' pruebas ok' + (failed ? ', ' + failed + ' FALLAN' : ''));
  process.exit(failed ? 1 : 0);
})();
