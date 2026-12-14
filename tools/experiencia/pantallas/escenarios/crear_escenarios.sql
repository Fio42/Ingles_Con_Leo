create or replace function pg_temp.ses(u uuid, dias_atras int, n int, pref text) returns void language sql as $$
  insert into progress_sessions(user_id, skill, started_at, duration_ms, results)
  values (u, 'gramatica', (extract(epoch from now() - (dias_atras||' days')::interval)*1000)::bigint - 900000 + n, n*15000,
          (select jsonb_agg(jsonb_build_object('itemId', pref||dias_atras||'-'||i, 'isCorrect', i%3<>0)) from generate_series(1,n) i)) $$;
-- S1: cuenta gratis nueva, 3 ejercicios hoy
insert into auth.users values ('22222222-0000-4000-8000-000000000001', now()-interval '1 hour');
select pg_temp.ses('22222222-0000-4000-8000-000000000001',0,3,'a');
-- S2: gratis, ayer 6 y hoy 6 (límite cumplido)
insert into auth.users values ('22222222-0000-4000-8000-000000000002', now()-interval '1 day 2 hours');
select pg_temp.ses('22222222-0000-4000-8000-000000000002',1,6,'a'); select pg_temp.ses('22222222-0000-4000-8000-000000000002',0,6,'b');
-- S3: miembro constante (12 días con práctica en 2 semanas + lecciones)
insert into auth.users values ('22222222-0000-4000-8000-000000000003', now()-interval '15 days');
select pg_temp.ses('22222222-0000-4000-8000-000000000003',d,12,'m') from generate_series(1,14) d where d%7 not in (3,5);
insert into academia_progress(user_id,course_id,state) values ('22222222-0000-4000-8000-000000000003','to-be',
 jsonb_build_object('lessons',(select jsonb_object_agg('l'||i, jsonb_build_object('done',true,'doneAt',(extract(epoch from now()-((i*2)||' days')::interval)*1000)::bigint)) from generate_series(1,5) i)));
insert into academia_exam_attempts(user_id,course_id,submitted_at,passed) values ('22222222-0000-4000-8000-000000000003','to-be',now()-interval '1 day',true);
-- S4: miembro que vuelve tras 6 días
insert into auth.users values ('22222222-0000-4000-8000-000000000004', now()-interval '14 days');
select pg_temp.ses('22222222-0000-4000-8000-000000000004',d,8,'r') from generate_series(6,12) d;
