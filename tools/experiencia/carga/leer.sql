\set i random(1, 1000000)
select public.xp__resumen(('00000000-0000-4000-8000-' || lpad(to_hex(:i), 12, '0'))::uuid);
