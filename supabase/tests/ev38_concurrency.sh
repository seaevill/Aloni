#!/bin/bash
# ev-38: two phones push a change of the SAME record at the same moment, both based on the same version. Two real connections as the real `authenticated` role (connection from the PG* variables).
# A applies first and stays open for 3 s; B starts 1 s later and must WAIT for A's row lock, then be refused as a conflict (not overwrite A). Runs after ev38.sh (its farm and owner exist).
set -euo pipefail
Q() { psql -X -q -At -v ON_ERROR_STOP=1 "$@"; }
F=38000000-0000-4000-8000-000000000001; O=38000000-0000-4000-8000-0000000000a1
P=$(cat /proc/sys/kernel/random/uuid); OA=$(cat /proc/sys/kernel/random/uuid); OB=$(cat /proc/sys/kernel/random/uuid)
Q -c "insert into parcels(id,farm_id,name,area_str) values ('$P','$F','race',1)" >/dev/null
V=$(Q -c "select server_seq from parcels where id = '$P'")
op() { echo "select apply_ops('[{\"op_id\":\"$1\",\"farm_id\":\"$F\",\"table\":\"parcels\",\"row_id\":\"$P\",\"op\":\"update\",\"base\":$V,\"device_id\":\"d\",\"actor_id\":\"a\",\"at\":\"2026-12-02T08:00:00Z\",\"row\":{\"id\":\"$P\",\"farm_id\":\"$F\",\"name\":\"$2\",\"area_str\":\"1\",\"edit_reason\":\"race\"}}]')->0->>'status'"; }
( printf "set role authenticated;\nset test.uid = '$O';\nbegin;\n%s;\nselect pg_sleep(3);\ncommit;\n" "$(op $OA "from A")" | Q > /tmp/ev38-a.$$ ) &
sleep 1
RB=$(printf "set role authenticated;\nset test.uid = '$O';\n%s;\n" "$(op $OB "from B")" | Q | grep -E "^(applied|rejected|duplicate)$")
wait
RA=$(grep -E "^(applied|rejected|duplicate)$" /tmp/ev38-a.$$); rm -f /tmp/ev38-a.$$
NAME=$(Q -c "select name from parcels where id = '$P'")
[ "$RA" = applied ] && [ "$RB" = rejected ] && [ "$NAME" = "from A" ] || { echo "FAIL: A=$RA B=$RB name=$NAME (expected A applied, B rejected, name 'from A')"; exit 1; }
echo "ev38 concurrency OK"
