-- Pruebas de seguridad, idempotencia y permanencia de la experiencia (base LOCAL de pruebas).
\set ON_ERROR_STOP 0
\set A '''b0266cb0-0000-4000-8000-000000000000'''
\set B '''f9ff336d-0000-4000-8000-000000000000'''
\echo '--- 1. Un alumno solo ve lo suyo'
set role authenticated; select set_config('request.jwt.claim.sub', :A, false);
select 've_saldos', count(*) from xp_saldo;
select 've_movimientos_de_otro', count(*) from xp_movimientos where user_id = :B;
select 'resumen_propio_total', (xp_resumen()->>'total')::int > 0;
\echo '--- 2. El navegador no puede escribir experiencia (deben fallar todas)'
insert into xp_movimientos(user_id,origen,origen_id,dia,xp) values (:A,'examen','falso',current_date,500);
update xp_saldo set total = total + 1000 where user_id = :A;
delete from xp_movimientos where user_id = :A;
select xp__anotar(:A,'examen','falso2',current_date,40);
select xp_procesar_sesion(1);
select xp_reprocesar_usuario(:A);
select * from xp_resumenes(array[:B::uuid]);
insert into xp_movimientos_p3(user_id,origen,origen_id,dia,xp) values (:A,'examen','falso3',current_date,500);
reset role;
\echo '--- 3. anon (sin sesión) no lee nada'
set role anon;
select count(*) from xp_saldo;
select xp_resumen();
reset role;
