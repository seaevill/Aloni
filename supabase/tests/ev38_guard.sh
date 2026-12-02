#!/bin/bash
# 0044 re-creates apply_one and apply_ops: it must STOP, changing nothing, when either is not exactly the definition it was written against (body hash, security mode, volatility, search path).
# Own throwaway database: migrations below 0044 -> change apply_one by one character -> 0044 must fail and leave the function as it was; also a changed apply_ops, and a changed search path. Control: on the untouched chain 0044 applies.
set -euo pipefail
cd "$(dirname "$0")/../.."
base_db=${PGDATABASE:-postgres}; db=aloni_ev38_guard
fresh() {
  psql -X -q -d "$base_db" -c "drop database if exists $db" -c "create database $db" >/dev/null
  export PGDATABASE=$db
  psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/auth_stub.sql >/dev/null
  for f in supabase/migrations/*.sql; do [ $((10#$(basename "$f" | cut -c1-4))) -lt 44 ] && psql -X -q -v ON_ERROR_STOP=1 -f "$f" >/dev/null 2>&1; done
  return 0
}
sum() { psql -X -At -c "select md5(string_agg(md5(prosrc) || coalesce(proconfig::text, ''), '|' order by proname)) from pg_proc where oid in ('public.apply_one(jsonb)'::regprocedure, 'public.apply_ops(jsonb)'::regprocedure)"; }
# one-character change of a function body (same attributes): tweak <name> <arguments> <returns> <text to change>
tweak() { psql -X -q -v ON_ERROR_STOP=1 -c "do \$x\$ declare src text; begin select prosrc into src from pg_proc where oid = 'public.$1(jsonb)'::regprocedure; execute 'create or replace function public.$1($2) returns $3 language plpgsql set search_path = public, private as \$b\$' || replace(src, '$4', upper('$4')) || '\$b\$'; end \$x\$" >/dev/null; }
bad=0
for what in "tweak apply_one o~jsonb text unknown~op" "tweak apply_ops p_ops~jsonb jsonb at~most~500" "alter-path" "has-column"; do
  fresh
  if [ "$what" = has-column ]; then psql -X -q -c "alter table public.applied_ops add column seq bigint" >/dev/null
  elif [ "$what" = alter-path ]; then psql -X -q -c "alter function public.apply_one(jsonb) set search_path = public" >/dev/null; else set -- $what; shift; tweak "$1" "${2//\~/ }" "$3" "${4//\~/ }"; fi
  before=$(sum)
  if out=$(psql -X -q -v ON_ERROR_STOP=1 -f supabase/migrations/0044_ev38_row_version.sql 2>&1); then echo "FAILED: 0044 applied over a changed definition ($what)"; bad=1; continue; fi
  echo "$out" | grep -q "0044 stopped: " || { echo "FAILED: wrong error ($what): $out"; bad=1; continue; }
  [ "$before" = "$(sum)" ] || { echo "FAILED: the functions changed although 0044 stopped ($what)"; bad=1; continue; }
  echo "ok: 0044 stops and changes nothing ($what)"
done
fresh
[ "$(sum)" != "" ] && psql -X -q -v ON_ERROR_STOP=1 -f supabase/migrations/0044_ev38_row_version.sql >/dev/null && echo "ok: 0044 applies on the normal chain"
[ "$bad" -eq 0 ] || exit 1
echo "ev38 guard OK"
