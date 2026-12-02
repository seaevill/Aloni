#!/bin/bash
# ev-38 / 0044: an op applied by the pre-0044 server (payload hash = sha256(o::text), 0012, `base` included) and re-sent after 0044 must be `duplicate`, not an error and not a second effect.
# Own throwaway database: migrations BELOW 0044 -> real apply_ops as authenticated owner and worker -> 0044 on top -> the same ops re-sent. Connection from the PG* variables; run from anywhere.
set -euo pipefail
cd "$(dirname "$0")/../.."
base_db=${PGDATABASE:-postgres}; db=aloni_ev38_legacy
psql -X -q -d "$base_db" -c "drop database if exists $db" -c "create database $db" >/dev/null
export PGDATABASE=$db
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/auth_stub.sql >/dev/null
for f in supabase/migrations/*.sql; do [ $((10#$(basename "$f" | cut -c1-4))) -lt 44 ] && psql -X -q -v ON_ERROR_STOP=1 -f "$f" >/dev/null; done
psql -X -q -v ON_ERROR_STOP=1 -v phase=before -v phase_before=on -v phase_after=off -f supabase/tests/ev38_legacy_hash.sql
psql -X -q -v ON_ERROR_STOP=1 -f supabase/migrations/0044_ev38_row_version.sql >/dev/null
bad=0
for w in owner worker; do
  [ "$w" = owner ] && o=on || o=off; [ "$w" = worker ] && wk=on || wk=off
  out=$(psql -X -q -v ON_ERROR_STOP=1 -v phase=after -v phase_before=off -v phase_after=on -v who_owner=$o -v who_worker=$wk -f supabase/tests/ev38_legacy_hash.sql 2>&1) && rc=0 || rc=$?
  echo "$out" | grep -v "NOTICE:  00" | sed 's/^/   /'
  [ "$rc" -eq 0 ] && echo "$out" | grep -q "LEGACY-PASS $w" || { echo "FAILED: ev38_legacy_hash ($w)"; bad=1; }
done
[ "$bad" -eq 0 ] || exit 1
echo "ev38 legacy hash OK"
