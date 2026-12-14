#!/bin/bash
# Crea una base LOCAL desde cero, aplica la migración, carga datos reales anonimizados (si existen) y corre las pruebas.
set -e
export PATH=/usr/lib/postgresql/16/bin:$PATH
P="-h localhost -p ${PGPORT:-5499} -U postgres"
DIR=$(cd "$(dirname "$0")" && pwd); RAIZ="$DIR/../.."
dropdb $P --if-exists xptest; createdb $P xptest
psql -q $P -d xptest -c "alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant all on functions to anon, authenticated, service_role;" >/dev/null 2>&1 || true
psql -q $P -d xptest -f "$DIR/base_local.sql" >/dev/null 2>&1
psql -q $P -d xptest -v ON_ERROR_STOP=1 -f "$RAIZ/supabase/migrations/20261215000000_experiencia_niveles.sql" 2>&1 | grep -v NOTICE || true
if [ -n "$DATOS" ] && [ -f "$DATOS" ]; then
  psql -q $P -d xptest -v ON_ERROR_STOP=1 -f "$DATOS" 2>&1 | grep -v NOTICE || true
  echo "En vivo (solo últimos 15 días):"; psql $P -d xptest -Atc "select count(*)||' alumnos, '||coalesce(sum(total),0)||' XP' from xp_saldo"
  psql $P -d xptest -Atc "select * from xp_cargar_historial(100000)" >/dev/null
  echo "Tras carga histórica:"; psql $P -d xptest -Atc "select count(*)||' alumnos, '||sum(total)||' XP, '||(select count(*) from xp_movimientos)||' movimientos' from xp_saldo"
fi
psql $P -d xptest -f "$DIR/pruebas_base.sql" 2>&1 | grep -v "^INSERT\|^UPDATE\|^DELETE\|^SET\|^RESET\|^BEGIN\|^ROLLBACK\|^CREATE\|^SELECT\|^$"
psql $P -d xptest -f "$DIR/prueba_seguridad.sql" 2>&1 | grep -v "^SET\|^RESET\|set_config\|^-*$\|^(1 row)\|^$"
