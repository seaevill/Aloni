#!/bin/bash
# Runs supabase/tests/ev38_two_devices.sql (ev-38: two phones, one record) and checks its EXPECTED outcome per scenario. Connection from the PG* variables; run from the repository root, AFTER every migration.
#
# KNOWN_RED lists the scenarios that are expected to FAIL on this tree (the bug is real and not fixed yet). It is the same idea as vitest's `test.fails`:
#   * a scenario in KNOWN_RED that FAILS  -> fine, and the run says so (the loss is reproduced in CI, not hidden);
#   * a scenario in KNOWN_RED that PASSES -> the run FAILS: the bug is fixed, so remove it from KNOWN_RED (the test then guards the fix);
#   * a scenario NOT in KNOWN_RED that fails, an error without a scenario tag, or a missing scenario -> the run FAILS.
# Never leave a scenario in KNOWN_RED once its fix has merged. The fix PR empties this list.
set -uo pipefail
KNOWN_RED=""
ALL="D-01 D-02 D-03 D-03w D-04 D-05 D-06 D-08 D-09 D-10 D-11 D-11w"
out=$(psql -X -q -v ON_ERROR_STOP=0 -f supabase/tests/ev38_two_devices.sql 2>&1); status=$?
echo "$out" | sed 's/^/   /'
bad=0
[ "$status" -eq 0 ] || { echo "FAILED: ev38 psql exited with $status"; bad=1; }
for id in $ALL; do
  passed=$(echo "$out" | grep -c "EV38-PASS $id\$" || true); failed=$(echo "$out" | grep -c "EV38-FAIL $id " || true)
  red=0; case " $KNOWN_RED " in *" $id "*) red=1;; esac
  if [ "$passed" -gt 0 ] && [ "$failed" -gt 0 ]; then echo "FAILED: $id reported both"; bad=1
  elif [ "$passed" -eq 0 ] && [ "$failed" -eq 0 ]; then echo "FAILED: $id reported nothing (the scenario did not run)"; bad=1
  elif [ "$red" -eq 1 ] && [ "$passed" -gt 0 ]; then echo "FAILED: $id is listed as KNOWN_RED but passes: the bug is fixed, remove it from KNOWN_RED in supabase/tests/ev38.sh"; bad=1
  elif [ "$red" -eq 0 ] && [ "$failed" -gt 0 ]; then echo "FAILED: $id"; bad=1
  elif [ "$red" -eq 1 ]; then echo "known red (expected, bug reproduced): $id"
  else echo "ok: $id"; fi
done
# every error line must belong to a scenario: an error without the tag is a broken test, not a reproduced bug
stray=$(echo "$out" | grep "ERROR:" | grep -v "EV38-FAIL" || true)
[ -z "$stray" ] || { echo "FAILED: errors outside the scenarios:"; echo "$stray"; bad=1; }
[ "$bad" -eq 0 ] || exit 1
echo "ev38 OK (known red: ${KNOWN_RED:-none})"
