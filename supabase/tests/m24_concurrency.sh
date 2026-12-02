#!/bin/bash
# 0043 hardening, S-06: an invitation accept and the archive of its roster row at the SAME moment (two real connections). Whichever commits first, the end state is the same: the archived roster row never leaves an active membership behind. Case 1: the accept holds its transaction, the archive waits for the roster row, then closes the new membership. Case 2: the archive holds its transaction, the accept waits for the invitation row, then finds it ended and is refused.
set -euo pipefail
Q() { psql -X -q -At -v ON_ERROR_STOP=1 "$@"; }
F=11111111-1111-1111-1111-111111111111; OWNER=00000000-0000-0000-0000-0000000000a1
U1=00000000-0000-0000-0000-000000004419; U2=00000000-0000-0000-0000-00000000441a; W1=bbbbbbbb-0000-0000-0000-0000000044c1; W2=bbbbbbbb-0000-0000-0000-0000000044c2
out=$(mktemp); trap 'rm -f "$out"' EXIT
Q -c "insert into auth.users(id, email, email_confirmed_at) values ('$U1', 'conc.c1@example.org', now()), ('$U2', 'conc.c2@example.org', now()) on conflict do nothing;
      insert into workers(id, farm_id, name) values ('$W1', '$F', 'conc 1'), ('$W2', '$F', 'conc 2');
      insert into invitations(farm_id, email, worker_id) values ('$F', 'conc.c1@example.org', '$W1'), ('$F', 'conc.c2@example.org', '$W2')" >/dev/null
as_() { echo "begin; set local role authenticated; select set_config('test.uid', '$1', true); $2 commit;"; }
# case 1: the accept (U1) commits first, 3 s; the archive of W1 starts 1 s later
( psql -X -q -At -v ON_ERROR_STOP=0 -c "$(as_ $U1 "select accept_invitation(); select pg_sleep(3);")" > "$out" 2>&1 ) & sleep 1
psql -X -q -At -v ON_ERROR_STOP=1 -c "$(as_ $OWNER "update workers set deleted_at = now() where id = '$W1';")" >/dev/null; wait
[ "$(Q -c "select active from farm_members where farm_id = '$F' and user_id = '$U1'")" = f ] || { echo "FAIL case 1: the account is not closed after accept-then-archive"; cat "$out"; exit 1; }
# case 2: the archive of W2 holds 3 s; the accept (U2) starts 1 s later
( psql -X -q -At -v ON_ERROR_STOP=1 -c "$(as_ $OWNER "update workers set deleted_at = now() where id = '$W2'; select pg_sleep(3);")" >/dev/null 2>&1 ) & sleep 1
psql -X -q -At -v ON_ERROR_STOP=0 -c "$(as_ $U2 "select accept_invitation();")" > "$out" 2>&1 || true; wait
grep -q "there is no open invitation" "$out" || { echo "FAIL case 2: the accept was not refused"; cat "$out"; exit 1; }
[ "$(Q -c "select count(*) from farm_members where user_id = '$U2'")" = 0 ] || { echo "FAIL case 2: a membership exists for an archived roster row"; exit 1; }
[ "$(Q -c "select user_id is null from workers where id = '$W2'")" = t ] || { echo "FAIL case 2: the archived roster row was linked to an account"; exit 1; }
U3=00000000-0000-0000-0000-00000000441b; W3=bbbbbbbb-0000-0000-0000-0000000044a1; W4=bbbbbbbb-0000-0000-0000-0000000044a2; Q -c "insert into auth.users(id, email) values ('$U3', null); insert into farm_members(farm_id, user_id, role, active) values ('$F', '$U3', 'worker', true); insert into workers(id, farm_id, name, user_id) values ('$W3', '$F', 'conc 3', '$U3'), ('$W4', '$F', 'conc 4', '$U3')" >/dev/null   # case 3 (Codex P2): two live roster rows of ONE account archived at the same moment; each sees the other as live, so the membership must be locked and re-checked: the account ends closed
( psql -X -q -At -v ON_ERROR_STOP=1 -c "$(as_ $OWNER "update workers set deleted_at = now() where id = '$W3'; select pg_sleep(3);")" >/dev/null 2>&1 ) & sleep 1
psql -X -q -At -v ON_ERROR_STOP=1 -c "$(as_ $OWNER "update workers set deleted_at = now() where id = '$W4';")" >/dev/null; wait
[ "$(Q -c "select active from farm_members where farm_id = '$F' and user_id = '$U3'")" = f ] || { echo "FAIL case 3: both roster rows are archived but the account is still active"; exit 1; }
U4=00000000-0000-0000-0000-00000000441c; W5=bbbbbbbb-0000-0000-0000-0000000044a3; W6=bbbbbbbb-0000-0000-0000-0000000044a4; Q -c "insert into auth.users(id, email) values ('$U4', null); insert into farm_members(farm_id, user_id, role, active) values ('$F', '$U4', 'worker', true); insert into workers(id, farm_id, name, user_id) values ('$W5', '$F', 'conc 5', '$U4'); insert into workers(id, farm_id, name, user_id, deleted_at) values ('$W6', '$F', 'conc 6', '$U4', now() - interval '1 hour')" >/dev/null   # case 4 (Codex P2, undo): live row W5 + archived row W6 of ONE account; W6 is restored while W5 is archived: the restore must take the membership lock too, so the archive sees W6 live and leaves the account open
( psql -X -q -At -v ON_ERROR_STOP=1 -c "$(as_ $OWNER "update workers set deleted_at = null, updated_at = now() where id = '$W6'; select pg_sleep(3);")" >/dev/null 2>&1 ) & sleep 1
psql -X -q -At -v ON_ERROR_STOP=1 -c "$(as_ $OWNER "update workers set deleted_at = now() where id = '$W5';")" >/dev/null; wait
[ "$(Q -c "select (select deleted_at is null from workers where id = '$W6') and (select active from farm_members where farm_id = '$F' and user_id = '$U4')")" = t ] || { echo "FAIL case 4: W6 is live but the account is locked out"; exit 1; }
echo "m24 concurrency OK"
