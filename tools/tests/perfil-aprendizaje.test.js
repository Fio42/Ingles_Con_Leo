/* Perfil de aprendizaje (learning_profile): reglas de dificultad, fortaleza y permisos. Necesita @electric-sql/pglite (LEO_PGLITE_DIR). */
const fs=require('fs'),path=require('path'),assert=require('assert');
const H=require('./academia-pg-helpers.js');
(async()=>{
  const PG=await H.loadPglite(); const db=await H.freshDb(PG,[]);
  await db.exec(`alter table public.profiles add column if not exists level text, add column if not exists created_at timestamptz default now();
    create table if not exists public.academia_badges (user_id uuid, course_id text, awarded_at timestamptz default now());`);
  await db.exec(fs.readFileSync(path.join(H.root,'private','migraciones_aplicadas','20261203_perfil_aprendizaje.sql'),'utf8'));
  await db.exec(fs.readFileSync(path.join(H.root,'private','seed-catalogo-aprendizaje.sql'),'utf8'));
  const F=H.U.free;
  await db.query("update public.profiles set level='facil' where id=$1",[F]);
  const ins=async(daysAgo, res, topics)=>db.query(`insert into public.progress_sessions (user_id, skill, level, topics, date, results, created_at, tier) values ($1,'gramatica','facil',$2,current_date,$3, now()-($4||' days')::interval,'free')`,[F,JSON.stringify(topics||[]),JSON.stringify(res),String(daysAgo)]);
  // little/few: 3 fallos de 4 -> dificultad
  await ins(2,[{itemId:'g-facil-m200-littlefew-1',isCorrect:false},{itemId:'g-facil-m200-littlefew-2',isCorrect:false},{itemId:'g-facil-m200-littlefew-3',isCorrect:true}]);
  await ins(1,[{itemId:'g-facil-m200-littlefew-4',isCorrect:false}]);
  // un solo error de can -> NO es dificultad
  await ins(1,[{itemId:'g-facil5-can-1',isCorrect:false},{itemId:'g-facil5-can-2',isCorrect:true}]);
  // TO BE de la academia: 6 aciertos -> fortaleza
  await ins(0,[1,2,3,4,5,6].map(i=>({itemId:'ac:to-be:l1-a'+i,isCorrect:true})));
  await db.exec(`insert into public.academia_progress (user_id, course_id, state) values ('${F}','to-be','{"lessons":{"intro":{"done":true},"l2":{"done":false}}}')`);
  const r=(await db.query('select public.learning_profile($1) p',[F])).rows[0].p;
  console.log(JSON.stringify(r,null,1).slice(0,1800));
  assert.strictEqual(r.difficulties.length,1); assert.strictEqual(r.difficulties[0].tema,'little-few');
  assert.ok(r.strengths.some(s=>s.tema==='to-be-presente'));
  assert.strictEqual(r.practiced_today,true);
  // dos aciertos seguidos despues resuelven la dificultad
  await ins(0,[{itemId:'g-facil-m200-littlefew-5',isCorrect:true},{itemId:'g-facil-m200-littlefew-1',isCorrect:true}]);
  const r2=(await db.query('select public.learning_profile($1) p',[F])).rows[0].p;
  assert.strictEqual(r2.difficulties.length,0,'resuelta con 2 aciertos');
  // permisos: authenticated no puede pedir el perfil de otro
  let denied=false; try{ await H.asUser(db,F,()=>db.query('select public.learning_profile($1)',[H.U.a])); }catch(e){ denied=/permission/.test(e.message); }
  assert.ok(denied,'learning_profile cerrado');
  const mine=await H.asUser(db,F,()=>db.query('select public.my_learning_profile() p')); assert.ok(mine.rows[0].p.level==='facil');
  console.log('OK perfil: 6 comprobaciones');
})().catch(e=>{console.error('FALLA',e);process.exit(1)});
