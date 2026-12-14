-- Pruebas funcionales de la experiencia sobre la base LOCAL (datos reales anonimizados ya cargados).
\set ON_ERROR_STOP 1
\pset footer off
select xp_cerrar_historial();   -- tras la carga inicial se cierra el modo histórico
\echo '=== Invariantes contables ==='
select bool_and(s.total = (select sum(xp) from xp_movimientos m where m.user_id = s.user_id)) as saldo_igual_suma_movimientos,
       bool_and(s.nivel_max >= xp_nivel(s.total)) as nivel_guardado_no_menor,
       (select count(*) from xp_movimientos where xp <= 0) as movimientos_no_positivos
  from xp_saldo s;
select max(ejercicios) max_ejercicios_dia, max(lecciones) max_lecciones_dia, max(errores) max_errores_dia, max(temas) max_temas_dia from xp_dia;
select max(x) as max_xp_un_dia_sin_examen from (select user_id, dia, sum(xp) x from xp_movimientos where origen <> 'examen' group by 1, 2) q;

\echo '=== Alumno de prueba nuevo (cuenta gratis creada hoy) ==='
insert into auth.users(id, created_at) values ('11111111-0000-4000-8000-000000000001', now() - interval '2 hours');
insert into profiles(id) values ('11111111-0000-4000-8000-000000000001');
-- 3 ejercicios: 10 practicar + 3
insert into progress_sessions(user_id, skill, started_at, duration_ms, results)
  values ('11111111-0000-4000-8000-000000000001','gramatica', (extract(epoch from now())*1000)::bigint - 600000, 60000,
          '[{"itemId":"g1","isCorrect":true},{"itemId":"g2","isCorrect":false},{"itemId":"g3","isCorrect":true}]');
select 'tras 3 ejercicios' paso, r->>'total' total, r->>'nivel' nivel, r->>'faltan' faltan from (select xp__resumen('11111111-0000-4000-8000-000000000001') r) q;
-- 3 más (uno repetido de la sesión anterior no cuenta): +2 y todavía no hay meta (5 contados)
insert into progress_sessions(user_id, skill, started_at, duration_ms, results)
  values ('11111111-0000-4000-8000-000000000001','gramatica', (extract(epoch from now())*1000)::bigint - 300000, 50000,
          '[{"itemId":"g3","isCorrect":true},{"itemId":"g4","isCorrect":false},{"itemId":"g5","isCorrect":true}]');
select 'repetido no cuenta' paso, r->>'total' total, r->'hoy'->>'ejercicios' ejercicios from (select xp__resumen('11111111-0000-4000-8000-000000000001') r) q;
-- el sexto: +1 y meta +15 => 31, nivel 3
insert into progress_sessions(user_id, skill, started_at, duration_ms, results)
  values ('11111111-0000-4000-8000-000000000001','vocabulario', (extract(epoch from now())*1000)::bigint - 100000, 20000,
          '[{"itemId":"v1","isCorrect":false}]');
select 'meta cumplida' paso, r->>'total' total, r->>'nivel' nivel, r->'hoy'->>'meta' meta from (select xp__resumen('11111111-0000-4000-8000-000000000001') r) q;

\echo '=== Errores honestos: misma XP con todo mal ==='
insert into auth.users(id, created_at) values ('11111111-0000-4000-8000-000000000002', now() - interval '2 hours');
insert into progress_sessions(user_id, skill, started_at, duration_ms, results)
  values ('11111111-0000-4000-8000-000000000002','gramatica', (extract(epoch from now())*1000)::bigint - 600000, 60000,
          '[{"itemId":"g1","isCorrect":false},{"itemId":"g2","isCorrect":false},{"itemId":"g3","isCorrect":false}]');
select 'todo mal' paso, (xp__resumen('11111111-0000-4000-8000-000000000002')->>'total') total_igual_a_13;

\echo '=== Respuestas demasiado rápidas (señal, no castigo): 10 respuestas en 6 s cuentan 3 ==='
insert into auth.users(id, created_at) values ('11111111-0000-4000-8000-000000000003', now() - interval '2 hours');
insert into progress_sessions(user_id, skill, started_at, duration_ms, results)
  select '11111111-0000-4000-8000-000000000003','gramatica', (extract(epoch from now())*1000)::bigint - 600000, 6000,
         (select jsonb_agg(jsonb_build_object('itemId','r'||i,'isCorrect',i%2=0)) from generate_series(1,10) i);
select 'azar' paso, r->>'total' total_10_mas_3, r->'hoy'->>'ejercicios' contados, (select rapidas from xp_dia where user_id='11111111-0000-4000-8000-000000000003' limit 1) senal
  from (select xp__resumen('11111111-0000-4000-8000-000000000003') r) q;

\echo '=== Repetición masiva: 200 ejercicios en un día cuentan 20 ==='
insert into progress_sessions(user_id, skill, started_at, duration_ms, results)
  select '11111111-0000-4000-8000-000000000003','gramatica', (extract(epoch from now())*1000)::bigint - 500000 + i, 600000,
         (select jsonb_agg(jsonb_build_object('itemId','m'||i||'-'||j,'isCorrect',true)) from generate_series(1,20) j)
    from generate_series(1,10) i;
select 'tope diario' paso, r->'hoy'->>'ejercicios' contados_max_20, r->'hoy'->>'xp' xp_hoy from (select xp__resumen('11111111-0000-4000-8000-000000000003') r) q;

\echo '=== Historial inventado: lecciones y sesiones con fechas antiguas NO suman en vivo ==='
insert into auth.users(id, created_at) values ('11111111-0000-4000-8000-000000000004', now() - interval '400 days');
insert into progress_sessions(user_id, skill, started_at, duration_ms, results)
  select '11111111-0000-4000-8000-000000000004','gramatica', (extract(epoch from now() - (i||' days')::interval)*1000)::bigint, 600000,
         '[{"itemId":"a","isCorrect":true},{"itemId":"b","isCorrect":true},{"itemId":"c","isCorrect":true},{"itemId":"d","isCorrect":true},{"itemId":"e","isCorrect":true},{"itemId":"f","isCorrect":true}]'::jsonb
    from generate_series(30, 300, 10) i;
insert into academia_progress(user_id, course_id, state) values ('11111111-0000-4000-8000-000000000004','to-be',
  jsonb_build_object('lessons', (select jsonb_object_agg('l'||i, jsonb_build_object('done',true,'doneAt',(extract(epoch from now() - (i||' days')::interval)*1000)::bigint)) from generate_series(40,200,5) i)));
select 'fechas viejas en vivo' paso, coalesce((select total from xp_saldo where user_id='11111111-0000-4000-8000-000000000004'),0) total_debe_ser_0;
insert into progress_sessions(user_id, skill, started_at, duration_ms, results)
  values ('11111111-0000-4000-8000-000000000004','gramatica', (extract(epoch from now() + interval '30 days')*1000)::bigint, 60000, '[{"itemId":"z","isCorrect":true}]');
select xp_reprocesar_usuario('11111111-0000-4000-8000-000000000004');
select 'fechas viejas tras recuperar' paso, coalesce((select total from xp_saldo where user_id='11111111-0000-4000-8000-000000000004'),0) total_debe_ser_0;
select 'fecha futura' paso, coalesce((select total from xp_saldo where user_id='11111111-0000-4000-8000-000000000004'),0) total_debe_ser_0;

\echo '=== Idempotencia: reprocesar todo 3 veces no cambia ningún saldo ==='
create temp table antes as select user_id, total, nivel_max from xp_saldo;
select count(*) from (select xp_reprocesar_usuario(user_id) from xp_saldo where user_id::text like '1111%') q;
create temp table antes2 as select user_id, total, nivel_max from xp_saldo;
select count(*) from (select xp_reprocesar_usuario(user_id) from xp_saldo) q;
select count(*) from (select xp_reprocesar_usuario(user_id) from xp_saldo) q;
select 'cambios tras reprocesar' paso, count(*) filter (where a.total <> s.total) as saldos_cambiados_debe_ser_0
  from antes2 a join xp_saldo s using (user_id);

\echo '=== Permanencia: borrar sesiones, corregir datos y endurecer la escala no quita nada ==='
create temp table p0 as select user_id, total, xp_nivel(total) n from xp_saldo where user_id = '11111111-0000-4000-8000-000000000001';
delete from progress_sessions where user_id = '11111111-0000-4000-8000-000000000001';
select xp_reprocesar_usuario('11111111-0000-4000-8000-000000000001');
select 'tras borrar sesiones' paso, (select total from xp_saldo where user_id='11111111-0000-4000-8000-000000000001') total_sigue_31;
begin;
  -- escala futura mucho más difícil (simulada dentro de una transacción que se deshace)
  create or replace function public.xp_umbral(n integer) returns bigint language sql immutable as $$ select (100::bigint * n * n) $$;
  create or replace function public.xp_nivel(total bigint) returns integer language sql immutable as $$ select greatest(1, floor(sqrt(total / 100.0))::int) $$;
  select 'escala más difícil' paso, count(*) filter (where (xp__resumen(user_id)->>'nivel')::int < s.nivel_max) as alumnos_que_bajarian_debe_ser_0 from xp_saldo s;
rollback;

\echo '=== Lecciones, examen, error y tema (en vivo, hoy) ==='
insert into auth.users(id, created_at) values ('11111111-0000-4000-8000-000000000005', now() - interval '3 days');
insert into academia_progress(user_id, course_id, state) values ('11111111-0000-4000-8000-000000000005','to-be',
  jsonb_build_object('lessons', jsonb_build_object('a', jsonb_build_object('done',true,'doneAt',(extract(epoch from now())*1000)::bigint),
                                                   'b', jsonb_build_object('done',true,'doneAt',(extract(epoch from now())*1000)::bigint))));
update academia_progress set state = jsonb_set(state, '{lessons,c}', jsonb_build_object('done',true,'doneAt',(extract(epoch from now())*1000)::bigint))
 where user_id='11111111-0000-4000-8000-000000000005';
update academia_progress set state = jsonb_set(state, '{lessons,d}', jsonb_build_object('done',true,'doneAt',(extract(epoch from now())*1000)::bigint))
 where user_id='11111111-0000-4000-8000-000000000005';
update academia_progress set updated_at = now() where user_id='11111111-0000-4000-8000-000000000005';   -- abrir la academia no suma
insert into academia_exam_attempts(user_id, course_id, submitted_at, passed) values ('11111111-0000-4000-8000-000000000005','to-be', now(), true);
insert into academia_exam_attempts(user_id, course_id, submitted_at, passed) values ('11111111-0000-4000-8000-000000000005','to-be', now(), true);
insert into mistake_stats(user_id, item_id) values ('11111111-0000-4000-8000-000000000005','x1');
update mistake_stats set recovered_at = now() where user_id='11111111-0000-4000-8000-000000000005';
update mistake_stats set recovered_at = now() where user_id='11111111-0000-4000-8000-000000000005';
select 'academia' paso, r->'desglose' desglose, r->>'total' total_esperado_10_30_40_5 from (select xp__resumen('11111111-0000-4000-8000-000000000005') r) q;

\echo '=== Fase 2: invitado ==='
insert into auth.users(id, created_at) values ('11111111-0000-4000-8000-000000000006', now() - interval '5 minutes');
set role authenticated; select set_config('request.jwt.claim.sub','11111111-0000-4000-8000-000000000006', false) is not null as sesion;
select 'importa' paso, r->>'ok' ok, r->>'xp' xp_esperado_13 from (select xp_importar_invitado(jsonb_build_array(jsonb_build_object('dia', xp__hoy()::text, 'ejercicios', 3))) r) q;
select 'repetir no duplica' paso, xp_importar_invitado(jsonb_build_array(jsonb_build_object('dia', xp__hoy()::text, 'ejercicios', 3)))->>'xp' xp_debe_ser_0;
reset role;
insert into progress_sessions(user_id, skill, started_at, duration_ms, results)
  values ('11111111-0000-4000-8000-000000000006','gramatica', (extract(epoch from now())*1000)::bigint - 1000, 60000,
          '[{"itemId":"q1","isCorrect":true},{"itemId":"q2","isCorrect":false},{"itemId":"q3","isCorrect":true}]');
select 'invitado + 3 ejercicios con cuenta' paso, r->>'total' total_esperado_31, r->>'nivel' nivel_3 from (select xp__resumen('11111111-0000-4000-8000-000000000006') r) q;

\echo '--- Confirmación por correo: cuenta creada hace 3 días, sigue como invitado y entra hoy'
insert into auth.users(id, created_at) values ('11111111-0000-4000-8000-000000000009', now() - interval '3 days');
set role authenticated; select set_config('request.jwt.claim.sub','11111111-0000-4000-8000-000000000009', false) is not null as sesion;
select 'tres dias de invitado' paso, r->>'xp' xp_esperado_59 from (select xp_importar_invitado(jsonb_build_array(
   jsonb_build_object('dia', (xp__hoy()-4)::text, 'ejercicios', 3), jsonb_build_object('dia', (xp__hoy()-3)::text, 'ejercicios', 3), jsonb_build_object('dia', xp__hoy()::text, 'ejercicios', 3))) r) q;
select 'otro navegador: mismos dias + uno nuevo' paso, r->>'xp' xp_solo_el_dia_nuevo_23 from (select xp_importar_invitado(jsonb_build_array(
   jsonb_build_object('dia', (xp__hoy()-4)::text, 'ejercicios', 3), jsonb_build_object('dia', (xp__hoy()-1)::text, 'ejercicios', 3))) r) q;
reset role;
select 'saldo = movimientos' paso, (select total from xp_saldo where user_id='11111111-0000-4000-8000-000000000009') = (select sum(xp) from xp_movimientos where user_id='11111111-0000-4000-8000-000000000009') cuadra;

\echo '--- Misma persona practicó hoy con cuenta (6 ejercicios) y antes como invitado: no se repiten bonos'
insert into auth.users(id, created_at) values ('11111111-0000-4000-8000-000000000010', now() - interval '1 hour');
insert into progress_sessions(user_id, skill, started_at, duration_ms, results)
  select '11111111-0000-4000-8000-000000000010','gramatica', (extract(epoch from now())*1000)::bigint - 5000, 90000,
         (select jsonb_agg(jsonb_build_object('itemId','w'||i,'isCorrect',true)) from generate_series(1,6) i);
set role authenticated; select set_config('request.jwt.claim.sub','11111111-0000-4000-8000-000000000010', false) is not null as sesion;
select 'mismo dia' paso, r->>'xp' xp_solo_3_ejercicios from (select xp_importar_invitado(jsonb_build_array(jsonb_build_object('dia', xp__hoy()::text, 'ejercicios', 3))) r) q;
reset role;

insert into auth.users(id, created_at) values ('11111111-0000-4000-8000-000000000007', now() - interval '5 minutes');
set role authenticated; select set_config('request.jwt.claim.sub','11111111-0000-4000-8000-000000000007', false) is not null as sesion;
select 'inflado' paso, r->>'xp' xp_max_161 from (select xp_importar_invitado((select jsonb_agg(jsonb_build_object('dia', (xp__hoy()-i)::text, 'ejercicios', 999)) from generate_series(0,14) i)) r) q;
reset role;
insert into auth.users(id, created_at) values ('11111111-0000-4000-8000-000000000008', now() - interval '8 days');
set role authenticated; select set_config('request.jwt.claim.sub','11111111-0000-4000-8000-000000000008', false) is not null as sesion;
select 'cuenta de mas de 7 dias' paso, xp_importar_invitado('[{"dia":"2026-12-13","ejercicios":3}]')->>'motivo' motivo;
reset role;

\echo '=== Abrir la academia no suma nada ==='
create temp table ac0 as select coalesce(total,0) t from xp_saldo where user_id = '11111111-0000-4000-8000-000000000005';
update academia_progress set updated_at = now() where user_id = '11111111-0000-4000-8000-000000000005';
update academia_progress set state = state || jsonb_build_object('days', jsonb_build_array(to_char(now(),'YYYY-MM-DD')), 'last', 'a', 'resume', '{}'::jsonb, 'goal', 10)
 where user_id = '11111111-0000-4000-8000-000000000005';
update academia_progress set state = jsonb_set(state, '{lessons,a,doneAt}', to_jsonb((extract(epoch from now())*1000)::bigint))
 where user_id = '11111111-0000-4000-8000-000000000005';   -- repetir una lección ya hecha
insert into academia_progress(user_id, course_id, state) values ('11111111-0000-4000-8000-000000000005','pronombres', '{"lessons":{},"days":[]}');
select 'abrir academia' paso, (select coalesce(total,0) from xp_saldo where user_id='11111111-0000-4000-8000-000000000005') - (select t from ac0) xp_nuevo_debe_ser_0;

\echo '=== Eliminar la cuenta borra su experiencia (privacidad) ==='
delete from auth.users where id = '11111111-0000-4000-8000-000000000002';
select 'cuenta eliminada' paso, (select count(*) from xp_movimientos where user_id='11111111-0000-4000-8000-000000000002') + (select count(*) from xp_saldo where user_id='11111111-0000-4000-8000-000000000002') + (select count(*) from xp_dia where user_id='11111111-0000-4000-8000-000000000002') filas_debe_ser_0;
