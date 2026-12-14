\set i random(1, 1000000)
\set s random(1, 1000000000)
insert into public.progress_sessions(user_id, skill, started_at, duration_ms, results)
values (('00000000-0000-4000-8000-' || lpad(to_hex(:i), 12, '0'))::uuid, 'gramatica', (extract(epoch from now())*1000)::bigint - :s % 3600000, 90000,
 jsonb_build_array(jsonb_build_object('itemId','a'||:s,'isCorrect',true), jsonb_build_object('itemId','b'||:s,'isCorrect',false), jsonb_build_object('itemId','c'||:s,'isCorrect',true),
                   jsonb_build_object('itemId','d'||:s,'isCorrect',true), jsonb_build_object('itemId','e'||:s,'isCorrect',true), jsonb_build_object('itemId','f'||:s,'isCorrect',true)));
