#!/bin/bash
# Applies every migration to a THROWAWAY database and runs all SQL tests. Usage: run.sh plain|supabase   (connection from the PG* environment variables)
#   plain    : extensions in `public` (a bare PostGIS image).
#   supabase : extensions in the `extensions` schema and search_path "$user", public, extensions, as on a Supabase project (C1 of the 2026-11-18 review).
# The auth schema here is a STUB (supabase/tests/auth_stub.sql): it is not Supabase Auth. JWT verification, the `authenticated` / `anon` roles' real grants
# and Supabase's own default privileges are NOT proven by this script.
set -euo pipefail
layout=${1:-plain}; db="aloni_test_$layout"
cd "$(dirname "$0")/../.."
base_db=${PGDATABASE:-postgres}
psql -X -q -d "$base_db" -c "drop database if exists $db" -c "create database $db" >/dev/null
export PGDATABASE=$db
if [ "$layout" = supabase ]; then
  psql -X -q -c "create schema extensions" -c "create extension pgcrypto with schema extensions" -c "create extension postgis with schema extensions" -c "alter database $db set search_path = \"\$user\", public, extensions" >/dev/null
fi
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/auth_stub.sql >/dev/null
[ "$layout" = supabase ] && psql -X -q -c "grant usage on schema extensions to anon, authenticated" >/dev/null   # after the stub has created the roles (m8 L5)
for f in supabase/migrations/*.sql; do echo "== $f"; psql -X -q -v ON_ERROR_STOP=1 -f "$f" >/dev/null; done
psql -X -q -c "select 1" >/dev/null
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/smoke.sql || { echo "FAILED: smoke.sql"; exit 1; }
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/review.sql || { echo "FAILED: supabase/tests/review.sql"; exit 1; }; echo "SQL review tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/agri.sql || { echo "FAILED: supabase/tests/agri.sql"; exit 1; }; echo "SQL agricultural record tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/phone.sql || { echo "FAILED: supabase/tests/phone.sql"; exit 1; }; echo "SQL phone-records tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/worker.sql || { echo "FAILED: supabase/tests/worker.sql"; exit 1; }; echo "SQL worker-completion tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/worker_retry.sql || { echo "FAILED: supabase/tests/worker_retry.sql"; exit 1; }; echo "SQL worker-retry tests OK"
bash supabase/tests/worker_concurrency.sh
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/final.sql || { echo "FAILED: supabase/tests/final.sql"; exit 1; }; echo "SQL final-review tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/pull_generation.sql || { echo "FAILED: supabase/tests/pull_generation.sql"; exit 1; }; echo "SQL pull-generation tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m2_0015.sql || { echo "FAILED: supabase/tests/m2_0015.sql"; exit 1; }; echo "SQL m2-0015 tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/invite.sql || { echo "FAILED: supabase/tests/invite.sql"; exit 1; }; echo "SQL invitation tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m3_0019.sql || { echo "FAILED: supabase/tests/m3_0019.sql"; exit 1; }; echo "SQL m3-0019 tests OK"
bash supabase/tests/m3_verify.sh || { echo "FAILED: m3_verify.sh"; exit 1; }
bash supabase/tests/rls_gate.sh || { echo "FAILED: rls_gate.sh"; exit 1; }
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m4_0020.sql || { echo "FAILED: supabase/tests/m4_0020.sql"; exit 1; }; echo "SQL m4-0020 tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m4_0021.sql || { echo "FAILED: supabase/tests/m4_0021.sql"; exit 1; }; echo "SQL m4-0021 tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m5_0022.sql || { echo "FAILED: supabase/tests/m5_0022.sql"; exit 1; }; echo "SQL m5-0022 tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m5_0023.sql || { echo "FAILED: supabase/tests/m5_0023.sql"; exit 1; }; echo "SQL m5-0023 tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m5_0024.sql || { echo "FAILED: supabase/tests/m5_0024.sql"; exit 1; }; echo "SQL m5-0024 tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m6_0025.sql || { echo "FAILED: supabase/tests/m6_0025.sql"; exit 1; }; echo "SQL m6-0025 tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m6_0026.sql || { echo "FAILED: supabase/tests/m6_0026.sql"; exit 1; }; echo "SQL m6-0026 tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m6_0027.sql || { echo "FAILED: supabase/tests/m6_0027.sql"; exit 1; }; echo "SQL m6-0027 tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m7_review.sql || { echo "FAILED: supabase/tests/m7_review.sql"; exit 1; }; echo "SQL m7-review tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m7_start.sql || { echo "FAILED: supabase/tests/m7_start.sql"; exit 1; }; echo "SQL m7-start tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m8_0028.sql || { echo "FAILED: supabase/tests/m8_0028.sql"; exit 1; }; echo "SQL m8-0028 tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m9_0029.sql || { echo "FAILED: supabase/tests/m9_0029.sql"; exit 1; }; echo "SQL m9-0029 tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m10_review.sql || { echo "FAILED: supabase/tests/m10_review.sql"; exit 1; }; echo "SQL m10-review tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m11_cut_by.sql || { echo "FAILED: supabase/tests/m11_cut_by.sql"; exit 1; }; echo "SQL m11-cut-by tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m12_m7.sql || { echo "FAILED: supabase/tests/m12_m7.sql"; exit 1; }; echo "SQL m12-m7 tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m13_m8.sql || { echo "FAILED: supabase/tests/m13_m8.sql"; exit 1; }; echo "SQL m13-m8 tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m15_first_farm.sql || { echo "FAILED: supabase/tests/m15_first_farm.sql"; exit 1; }; echo "SQL m15-first-farm tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m14_approval.sql || { echo "FAILED: supabase/tests/m14_approval.sql"; exit 1; }; echo "SQL m14-approval tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m16_hardening.sql || { echo "FAILED: supabase/tests/m16_hardening.sql"; exit 1; }; echo "SQL m16-hardening tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m16_destination.sql || { echo "FAILED: supabase/tests/m16_destination.sql"; exit 1; }; echo "SQL m16-destination tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m17_owner_records.sql || { echo "FAILED: supabase/tests/m17_owner_records.sql"; exit 1; }; echo "SQL m17-owner-records tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m18_job_board.sql || { echo "FAILED: supabase/tests/m18_job_board.sql"; exit 1; }; echo "SQL m18-job-board tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m19_day_notes.sql || { echo "FAILED: supabase/tests/m19_day_notes.sql"; exit 1; }; echo "SQL m19-day-notes tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m20_planting_boundary.sql || { echo "FAILED: supabase/tests/m20_planting_boundary.sql"; exit 1; }; echo "SQL m20-planting-boundary tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m21_crop_targets.sql || { echo "FAILED: supabase/tests/m21_crop_targets.sql"; exit 1; }; echo "SQL m21-crop-targets tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m22_field_records.sql || { echo "FAILED: supabase/tests/m22_field_records.sql"; exit 1; }; echo "SQL m22-field-records tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m23_archive_revokes.sql || { echo "FAILED: supabase/tests/m23_archive_revokes.sql"; exit 1; }; echo "SQL m23-archive-revokes tests OK"
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/m24_archive_hardening.sql || { echo "FAILED: supabase/tests/m24_archive_hardening.sql"; exit 1; }; echo "SQL m24-archive-hardening tests OK"
bash supabase/tests/ev38.sh || { echo "FAILED: ev38.sh"; exit 1; }
bash supabase/tests/contract.sh
out=$(psql -X -At -v ON_ERROR_STOP=1 -f supabase/tests/verify_applied.sql) || { echo "FAILED: verify_applied.sql"; exit 1; }; echo "$out"; echo "$out" | grep -q "^OK:" || { echo "verify_applied.sql found problems"; exit 1; }
bash supabase/tests/concurrency.sh
bash supabase/tests/first_farm_concurrency.sh
bash supabase/tests/job_board_concurrency.sh
bash supabase/tests/m24_concurrency.sh
bash supabase/tests/restore.sh "$db"
