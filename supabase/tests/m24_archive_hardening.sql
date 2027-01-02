-- Migration 0043 hardening round (hata-63, second audit 2026-12-02, matrix S-01..S-08); real `authenticated` owner and worker roles; written BEFORE the 0043 changes. Every failure message starts with its audit id. S-07 (data a phone already downloaded) is a client topic: no test here. Helpers m24_* are dropped at the end. Users 44nn = accounts, rosters bbbbbbbb-...-44xx.
\set ON_ERROR_STOP on
\set sup 'reset role; set test.uid = '''';'
\set own 'reset role; set role authenticated; set test.uid = ''00000000-0000-0000-0000-0000000000a1'';'
\set e1 'reset role; set role authenticated; set test.uid = ''00000000-0000-0000-0000-000000004401'';'
\set e2 'reset role; set role authenticated; set test.uid = ''00000000-0000-0000-0000-000000004402'';'
\set e4 'reset role; set role authenticated; set test.uid = ''00000000-0000-0000-0000-000000004404'';'
\set e5 'reset role; set role authenticated; set test.uid = ''00000000-0000-0000-0000-000000004405'';'
\set e7 'reset role; set role authenticated; set test.uid = ''00000000-0000-0000-0000-000000004407'';'
:sup create function m24_u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-00000000440' || n)::uuid $$;
create function m24_w(x text) returns uuid language sql immutable as $$ select ('bbbbbbbb-0000-0000-0000-0000000044' || x)::uuid $$;
create function m24_active(n int, f uuid default '11111111-1111-1111-1111-111111111111') returns boolean language sql security definer as $$ select active from farm_members where farm_id = f and user_id = m24_u(n) $$;
create function m24_op(op text, w uuid, n int, upd timestamptz, del timestamptz) returns jsonb language sql as $$ select jsonb_build_array(jsonb_build_object('op_id', op::uuid, 'table', 'workers', 'op', 'update',
  'farm_id', '11111111-1111-1111-1111-111111111111', 'row', jsonb_build_object('id', w, 'farm_id', '11111111-1111-1111-1111-111111111111', 'name', 'S ' || w, 'user_id', m24_u(n), 'created_at', now() - interval '1 day', 'updated_at', upd, 'deleted_at', del))) $$;
do $$
declare f constant uuid := '11111111-1111-1111-1111-111111111111'; f2 constant uuid := '22222222-2222-2222-2222-222222222222'; prod constant uuid := 'aaaaaaaa-0000-0000-0000-000000000001';
begin
  if to_regprocedure('private.workers_access_follow()') is null then raise exception '(S-setup) 0043 is not applied in this database'; end if;
  insert into auth.users(id, email, email_confirmed_at) select m24_u(n), e, case when e is null then null else now() end from (values (1, null), (2, 'noacct.e2@example.org'), (3, 'pre.e3@example.org'), (4, null), (5, null), (6, null), (7, 'rehire.e7@example.org'), (8, null), (9, null)) v(n, e);
  insert into farm_members(farm_id, user_id, role, active) values (f, m24_u(1), 'worker', true), (f, m24_u(3), 'worker', true), (f2, m24_u(3), 'worker', true), (f, m24_u(8), 'worker', true), (f, m24_u(4), 'worker', true),
    (f, m24_u(5), 'worker', true), (f2, m24_u(5), 'worker', true), (f, m24_u(6), 'worker', false), (f, m24_u(7), 'worker', true), (f, m24_u(9), 'worker', true);      -- 6 = closed for ANOTHER reason (not by an archive)
  insert into workers(id, farm_id, name, user_id) values (m24_w('e1'), f, 'S01', m24_u(1)), (m24_w('e2'), f, 'S02 pending', null), (m24_w('e3'), f, 'S03 pre-0043 leaver', m24_u(3)), (m24_w('f3'), f2, 'S03 other farm', m24_u(3)),
    (m24_w('e8'), f, 'S03 twin old', m24_u(8)), (m24_w('f8'), f, 'S03 twin live', m24_u(8)), (m24_w('e4'), f, 'S04', m24_u(4)), (m24_w('e5'), f, 'S05 farm 1', m24_u(5)), (m24_w('f5'), f2, 'S05 farm 2', m24_u(5)),
    (m24_w('e6'), f, 'S06 closed otherwise', m24_u(6)), (m24_w('e7'), f, 'S06 re-hire', m24_u(7)), (m24_w('e9'), f, 'S01 batch', m24_u(9));
  insert into plantings(id, farm_id, parcel_id, crop_id, area_str, sown_on, status) select 'dddddddd-0000-0000-0000-0000000044a1', f, '33333333-3333-3333-3333-333333333333', id, 0.25, '2026-11-01', 'growing' from crops where farm_id = f limit 1;
  insert into jobs(id, farm_id, kind, status, product_id, dose_str, dose_unit, planned_for, worker_id) values ('eeeeeeee-0000-0000-0000-0000000044a3', f, 'spray', 'planned', prod, 0.025, 'ml/str', '2026-11-25', m24_w('e3')),
    ('eeeeeeee-0000-0000-0000-0000000044a4', f, 'spray', 'planned', prod, 0.025, 'ml/str', '2026-11-25', m24_w('e4')), ('eeeeeeee-0000-0000-0000-0000000044a5', f, 'spray', 'planned', prod, 0.025, 'ml/str', '2026-11-25', null);   -- a5 = OPEN (job board)
  insert into job_plantings(farm_id, job_id, planting_id) select f, id, 'dddddddd-0000-0000-0000-0000000044a1' from jobs where id::text like 'eeeeeeee-0000-0000-0000-0000000044a%';
  insert into day_notes(farm_id, for_day, text) values (f, '2026-11-25', 'note 44 farm 1'), (f2, '2026-11-25', 'note 44 farm 2');
  if (select assigned_to from jobs where id = 'eeeeeeee-0000-0000-0000-0000000044a3') is distinct from m24_u(3) then raise exception '(S-setup) the S-03 job is not assigned'; end if;
end $$;
:own insert into invitations(farm_id, email, worker_id) values ('11111111-1111-1111-1111-111111111111', 'noacct.e2@example.org', m24_w('e2'));
:sup
insert into invitations(farm_id, email, worker_id) values ('11111111-1111-1111-1111-111111111111', 'pre.e3@example.org', m24_w('e3'));
alter table workers disable trigger workers_access_follow;
update workers set deleted_at = now() - interval '3 days' where id in (m24_w('e3'), m24_w('e8'));
alter table workers enable trigger workers_access_follow;
do $$ begin if m24_active(3) is not true then raise exception '(S-03 setup) the pre-0043 member is not active'; end if; end $$;
-- ===== S-01A: two owner devices. A archives; B later sends the stale full row (deleted_at = null) through the normal sync path =====
:own
do $$
declare t0 constant timestamptz := now() - interval '2 hours'; r jsonb;
begin
  r := apply_ops(m24_op('44444444-0000-4000-8000-000000000001', m24_w('e1'), 1, now(), now()));                                    -- device A archives
  if r->0->>'status' <> 'applied' or m24_active(1) is not false then raise exception '(S-01A) device A could not archive / close: %', r; end if;
  r := apply_ops(m24_op('44444444-0000-4000-8000-000000000002', m24_w('e1'), 1, t0 + interval '1 minute', null));                  -- device B: an old copy, last edited before the archive
  if r->0->>'status' is distinct from 'rejected' then raise exception '(S-01A) the stale full row was not refused: %', r; end if;
  perform apply_ops(m24_op('44444444-0000-4000-8000-000000000002', m24_w('e1'), 1, t0 + interval '1 minute', null));                -- the same stale op again (a retry)
  if m24_active(1) is not false then raise exception '(S-01A) the stale row re-opened the membership'; end if;
  if (select deleted_at from workers where id = m24_w('e1')) is null then raise exception '(S-01A) the stale row un-archived the roster row'; end if;
end $$;
do $$ declare r jsonb; begin     -- a deliberate, newer un-archive (the app's undo on a current phone: a fresh updated_at) still works
  r := apply_ops(m24_op('44444444-0000-4000-8000-000000000003', m24_w('e1'), 1, clock_timestamp(), null));
  if r->0->>'status' <> 'applied' or m24_active(1) is not true then raise exception '(S-01A) a deliberate newer un-archive was refused or did not restore access: %', r; end if;
end $$;
do $$ declare t constant timestamptz := now() - interval '30 seconds'; r jsonb; begin     -- the real undo flow, phone clock: archive at t, undo 3 s later (the server stamps updated_at with ITS time, later than both)
  r := apply_ops(m24_op('44444444-0000-4000-8000-000000000071', m24_w('e9'), 9, t, t) || m24_op('44444444-0000-4000-8000-000000000072', m24_w('e9'), 9, t + interval '3 seconds', null));      -- queued offline: one batch
  if r->0->>'status' <> 'applied' or r->1->>'status' <> 'applied' or m24_active(9) is not true then raise exception '(S-01A) an undo in the SAME batch as its archive was refused or did not re-open: %', r; end if;
  r := apply_ops(m24_op('44444444-0000-4000-8000-000000000073', m24_w('e9'), 9, t + interval '10 seconds', t + interval '10 seconds'));      -- consecutive pushes
  if m24_active(9) is not false then raise exception '(S-01A) the second archive did not close'; end if;
  r := apply_ops(m24_op('44444444-0000-4000-8000-000000000074', m24_w('e9'), 9, t + interval '13 seconds', null));
  if r->0->>'status' <> 'applied' or m24_active(9) is not true then raise exception '(S-01A) an undo in the next push was refused or did not re-open: %', r; end if;
  perform apply_ops(m24_op('44444444-0000-4000-8000-000000000075', m24_w('e9'), 9, t + interval '20 seconds', t + interval '20 seconds'));
  r := apply_ops(m24_op('44444444-0000-4000-8000-000000000076', m24_w('e9'), 9, null, null));      -- updated_at null must not skip the guard
  if r->0->>'status' is distinct from 'rejected' or m24_active(9) is not false then raise exception '(S-01A) a row with updated_at null re-opened an archived worker: %', r; end if;
  r := apply_ops(m24_op('44444444-0000-4000-8000-000000000077', m24_w('e9'), 9, t + interval '15 seconds', null));      -- a stale copy: older than this archive's own phone time
  if r->0->>'status' is distinct from 'rejected' or m24_active(9) is not false then raise exception '(S-01A) a stale copy re-opened an archived worker: %', r; end if;
end $$;
-- ===== S-02A: a roster row with no account yet and an open invitation is archived =====
do $$ begin
  if (select count(*) from invitations where worker_id = m24_w('e2') and accepted_at is null and expires_at > now()) <> 1 then raise exception '(S-02 setup) no open invitation'; end if;
  update workers set deleted_at = now() where id = m24_w('e2');
  if exists (select 1 from invitations where worker_id = m24_w('e2') and accepted_at is null and expires_at > now()) then raise exception '(S-02A) the invitation of an archived roster row (no account yet) is still open'; end if;
end $$;
:e2 do $$ begin begin perform accept_invitation(); raise exception '(S-02A) the invitation of an archived roster row was accepted'; exception when no_data_found then null; end; end $$;
:sup
do $$ begin
  if exists (select 1 from farm_members where user_id = m24_u(2)) then raise exception '(S-02A) a membership was created from the invitation of an archived roster row'; end if;
  if (select user_id from workers where id = m24_w('e2')) is not null then raise exception '(S-02A) an archived roster row was linked to an account'; end if;
end $$;
insert into workers(id, farm_id, name) values (m24_w('fe'), '11111111-1111-1111-1111-111111111111', 'S02 pending again');      -- the owner's NEW, deliberate invitation (a new roster row) is a separate flow and works
:own insert into invitations(farm_id, email, worker_id) values ('11111111-1111-1111-1111-111111111111', 'noacct.e2@example.org', m24_w('fe'));
:e2 do $$ begin perform accept_invitation(); if (select count(*) from parcels) < 1 then raise exception '(S-02A) the new invitation did not give access'; end if; end $$;
-- ===== S-03A: rosters archived BEFORE 0043 (member still active); the one-time backfill closes exactly those, once =====
:sup
do $$
declare f constant uuid := '11111111-1111-1111-1111-111111111111'; f2 constant uuid := '22222222-2222-2222-2222-222222222222'; n1 integer; n2 integer; own_before boolean; act bigint;
begin
  if to_regprocedure('private.close_archived_roster_access()') is null then raise exception '(S-03A) the backfill function does not exist'; end if;
  select active into own_before from farm_members where farm_id = f and user_id = '00000000-0000-0000-0000-0000000000a1';
  n1 := private.close_archived_roster_access();
  if m24_active(3) is not false then raise exception '(S-03A) the pre-0043 archived worker keeps her access'; end if;
  if (select closed_by_roster from farm_members where farm_id = f and user_id = m24_u(3)) is distinct from m24_w('e3') then raise exception '(S-03A) the closing roster row is not recorded'; end if;
  if m24_active(3, f2) is not true then raise exception '(S-03A) the same account''s OTHER farm was closed'; end if;
  if m24_active(8) is not true then raise exception '(S-03A) an account with another LIVE roster row was closed'; end if;
  if (select active from farm_members where farm_id = f and user_id = '00000000-0000-0000-0000-0000000000a1') is distinct from own_before then raise exception '(S-03A) the owner was touched'; end if;
  -- every membership closed so far is a WORKER one whose account has no live roster row there (m23 leaves one such account, f9: its twin row was handed to the owner)
  if exists (select 1 from farm_members m where m.closed_by_roster is not null and (m.role <> 'worker' or exists (select 1 from workers l where l.farm_id = m.farm_id and l.user_id = m.user_id and l.deleted_at is null))) then raise exception '(S-03A) the backfill closed an owner or an account with a live roster row'; end if;
  if exists (select 1 from invitations where worker_id = m24_w('e3') and accepted_at is null and expires_at > now()) then raise exception '(S-03A) the open invitation of the archived roster row stayed open'; end if;
  if (select assigned_to from jobs where id = 'eeeeeeee-0000-0000-0000-0000000044a3') is not null then raise exception '(S-03A) the open job is still assigned to the archived worker'; end if;
  if (select worker_id from jobs where id = 'eeeeeeee-0000-0000-0000-0000000044a3') is distinct from m24_w('e3') then raise exception '(S-03A) the job lost its roster worker (history)'; end if;
  select count(*) into act from farm_members where active;       -- idempotent: a second run changes nothing and says so
  n2 := private.close_archived_roster_access();
  if n2 <> 0 or n1 < 1 or (select count(*) from farm_members where active) <> act then raise exception '(S-03A) not idempotent or nothing closed (first %, second %)', n1, n2; end if;
end $$;
:own do $$ begin begin perform private.close_archived_roster_access(); raise exception '(S-03A) an owner can call the backfill'; exception when insufficient_privilege then null; end; end $$;
-- ===== S-04: the archived worker's token is still valid; the SERVER refuses everything =====
:e4
do $$ begin
  if (select count(*) from parcels) < 1 or (select count(*) from jobs where id = 'eeeeeeee-0000-0000-0000-0000000044a4') <> 1 then raise exception '(S-04 control) an active worker cannot see the farm'; end if;
  insert into job_harvest(cut_by, farm_id, planting_id, crates_str, harvested_at) values (m24_w('e4'), '11111111-1111-1111-1111-111111111111', 'dddddddd-0000-0000-0000-0000000044a1', 1, now() - interval '3 hours');      -- control: harvest works while active
end $$;
:own update workers set deleted_at = now() where id = m24_w('e4');
:e4
do $$
declare f constant uuid := '11111111-1111-1111-1111-111111111111'; t text; n int; r jsonb;
begin
  foreach t in array array['parcels', 'plantings', 'jobs', 'day_notes', 'products', 'observations', 'job_harvest'] loop
    execute format('select count(*) from %I', t) into n; if n <> 0 then raise exception '(S-04) % readable (% rows)', t, n; end if;
  end loop;
  select count(*) into n from jsonb_array_elements(pull(f, null, 1000)->'rows'); if n <> 0 then raise exception '(S-04) pull served % rows', n; end if;
  begin insert into day_notes(farm_id, for_day, text) values (f, '2026-11-25', 'ex'); raise exception '(S-04) note written'; exception when insufficient_privilege then null; end;
  begin insert into observations(farm_id, parcel_id, kind, note) values (f, '33333333-3333-3333-3333-333333333333', 'pest', 'ex'); raise exception '(S-04) observation written'; exception when insufficient_privilege then null; end;
  begin insert into job_harvest(cut_by, farm_id, planting_id, crates_str, harvested_at) values (m24_w('e4'), f, 'dddddddd-0000-0000-0000-0000000044a1', 2, now() - interval '2 hours'); raise exception '(S-04) harvest written'; exception when insufficient_privilege or check_violation then null; end;
  r := apply_ops(jsonb_build_array(jsonb_build_object('op_id', '44444444-0000-4000-8000-000000000044', 'table', 'job_harvest', 'op', 'insert', 'farm_id', f, 'row', jsonb_build_object('id', '77777777-0000-0000-0000-000000004401', 'farm_id', f,
    'cut_by', m24_w('e4'), 'planting_id', 'dddddddd-0000-0000-0000-0000000044a1', 'crates_str', 2, 'harvested_at', now() - interval '2 hours'))));
  if r->0->>'status' is distinct from 'rejected' then raise exception '(S-04) a harvest through the sync path was accepted: %', r; end if;
  begin perform complete_spray_job('eeeeeeee-0000-0000-0000-0000000044a4', now() - interval '5 minutes', p_started_at => now() - interval '35 minutes'); raise exception '(S-04) spray completed'; exception when insufficient_privilege then null; end;
  begin perform claim_job('eeeeeeee-0000-0000-0000-0000000044a5'); raise exception '(S-04) an open job was claimed'; exception when insufficient_privilege then null; end;
end $$;
:sup
do $$ begin
  if (select count(*) from job_harvest where cut_by = m24_w('e4')) <> 1 then raise exception '(S-04) her harvest history changed (want exactly the one from before)'; end if;
  if exists (select 1 from job_spray where job_id = 'eeeeeeee-0000-0000-0000-0000000044a4') or (select worker_id from jobs where id = 'eeeeeeee-0000-0000-0000-0000000044a5') is not null then raise exception '(S-04) a spray row exists or the open job was taken'; end if;
end $$;
-- ===== S-05: the same account's other live access stays; history and audit stay =====
:e5 insert into job_harvest(cut_by, farm_id, planting_id, crates_str, harvested_at) values (m24_w('e5'), '11111111-1111-1111-1111-111111111111', 'dddddddd-0000-0000-0000-0000000044a1', 1, now() - interval '4 hours');
:own update workers set deleted_at = now() where id = m24_w('e5');
:e5
do $$ begin
  if (select count(*) from parcels where farm_id = '11111111-1111-1111-1111-111111111111') <> 0 then raise exception '(S-05) farm 1 still readable after the archive there'; end if;
  if (select count(*) from day_notes where farm_id = '22222222-2222-2222-2222-222222222222') < 1 then raise exception '(S-05) her OTHER farm''s data is gone'; end if;
  insert into day_notes(farm_id, for_day, text) values ('22222222-2222-2222-2222-222222222222', '2026-11-26', 'still working on farm 2');
end $$;
do $$ begin perform pull('22222222-2222-2222-2222-222222222222', null, 1000); end $$;      -- the other farm still pulls (a separate transaction, as a real pull is)
:sup
do $$ begin
  if m24_active(5, '22222222-2222-2222-2222-222222222222') is not true or m24_active(5) is not false then raise exception '(S-05) farm 2 must stay open and farm 1 be closed'; end if;
  if (select active from farm_members where farm_id = '11111111-1111-1111-1111-111111111111' and role = 'owner' and user_id = '00000000-0000-0000-0000-0000000000a1') is not true then raise exception '(S-05) the owner was touched'; end if;
  if (select count(*) from job_harvest where cut_by = m24_w('e5')) <> 1 then raise exception '(S-05) her harvest history was lost'; end if;
  if (select count(*) from audit_log where table_name = 'workers' and row_id = m24_w('e5')::text) < 2 then raise exception '(S-05) audit rows of the roster row are missing'; end if;
  if (select count(*) from workers where id = m24_w('e5') and name = 'S05 farm 1') <> 1 then raise exception '(S-05) the roster row (name, history link) was changed or deleted'; end if;
end $$;
-- ===== S-06: closed for another reason, double archive, archive/undo/re-invite, a replayed undo =====
:own update workers set deleted_at = now() where id = m24_w('e6');
update workers set deleted_at = now() + interval '1 second' where id = m24_w('e6');                                              -- a double archive is a no-op
update workers set deleted_at = null, updated_at = now() + interval '2 seconds' where id = m24_w('e6');
:sup do $$ begin if m24_active(6) is not false or (select deleted_at from workers where id = m24_w('e6')) is not null then raise exception '(S-06) an undo opened a membership that was closed for another reason (or the row was not un-archived)'; end if; end $$;
:own
do $$
declare undo jsonb := m24_op('44444444-0000-4000-8000-000000000061', m24_w('e7'), 7, clock_timestamp(), null); r jsonb;
begin
  update workers set deleted_at = now() where id = m24_w('e7');
  if m24_active(7) is not false then raise exception '(S-06) archive did not close'; end if;
  r := apply_ops(undo);
  if r->0->>'status' <> 'applied' or m24_active(7) is not true then raise exception '(S-06) the undo was refused or did not re-open: %', r; end if;
  update workers set deleted_at = now() where id = m24_w('e7');                                                                      -- archived again
  r := apply_ops(undo);                                                                                                              -- the old undo op arrives AGAIN (a retry / a stale outbox)
  if r->0->>'status' is distinct from 'duplicate' or m24_active(7) is not false then raise exception '(S-06) a replayed undo was not a duplicate or re-opened the membership: %', r; end if;
end $$;
:sup insert into workers(id, farm_id, name) values (m24_w('ff'), '11111111-1111-1111-1111-111111111111', 'S06 re-hired');
:own insert into invitations(farm_id, email, worker_id) values ('11111111-1111-1111-1111-111111111111', 'rehire.e7@example.org', m24_w('ff'));
:e7
do $$ begin
  if (select count(*) from parcels) <> 0 then raise exception '(S-06) locked-in expected before the re-hire'; end if;
  perform accept_invitation();
  if (select count(*) from parcels) < 1 then raise exception '(S-06) the re-hire did not give access'; end if;
  begin perform accept_invitation(); raise exception '(S-06) the same invitation was accepted twice'; exception when no_data_found then null; end;
end $$;
:sup
do $$ begin
  if (select closed_by_roster from farm_members where farm_id = '11111111-1111-1111-1111-111111111111' and user_id = m24_u(7)) is not null then raise exception '(S-06) a re-hired membership still carries the archive mark'; end if;
  if (select user_id from workers where id = m24_w('ff')) is distinct from m24_u(7) then raise exception '(S-06) the new roster row was not linked'; end if;
end $$;
-- ===== S-09 (Codex P1): a real phone archive row has NO user_id column (phone-columns.json) and apply_one empties a column the phone leaves out; the link must survive, or the revoke is skipped =====
:sup
do $$ declare f constant uuid := '11111111-1111-1111-1111-111111111111'; begin insert into auth.users(id, email) values ('00000000-0000-0000-0000-000000004461', null), ('00000000-0000-0000-0000-000000004462', null); insert into farm_members(farm_id, user_id, role, active) values (f, '00000000-0000-0000-0000-000000004461', 'worker', true), (f, '00000000-0000-0000-0000-000000004462', 'worker', true); insert into workers(id, farm_id, name, user_id) values (m24_w('d1'), f, 'P1', '00000000-0000-0000-0000-000000004461'), (m24_w('d2'), f, 'P2', '00000000-0000-0000-0000-000000004462'); insert into jobs(id, farm_id, kind, status, product_id, dose_str, dose_unit, planned_for, worker_id) values ('eeeeeeee-0000-0000-0000-0000000044b1', f, 'spray', 'planned', 'aaaaaaaa-0000-0000-0000-000000000001', 0.025, 'ml/str', '2026-11-25', m24_w('d1')), ('eeeeeeee-0000-0000-0000-0000000044b2', f, 'spray', 'planned', 'aaaaaaaa-0000-0000-0000-000000000001', 0.025, 'ml/str', '2026-11-25', m24_w('d2')); end $$;
:own
do $$ declare f constant uuid := '11111111-1111-1111-1111-111111111111'; k int; w uuid; u uuid; j uuid; r jsonb; row_ jsonb;
begin for k in 1..2 loop   -- 1: exactly the phone's columns; 2: the same plus user_id: null
  w := m24_w('d' || k); u := ('00000000-0000-0000-0000-00000000446' || k)::uuid; j := ('eeeeeeee-0000-0000-0000-0000000044b' || k)::uuid; row_ := jsonb_build_object('id', w, 'farm_id', f, 'name', 'P', 'created_at', now() - interval '1 day', 'actor_id', 'a', 'device_id', 'd');
  r := apply_ops(jsonb_build_array(jsonb_build_object('op_id', gen_random_uuid(), 'table', 'workers', 'op', 'update', 'farm_id', f, 'row', row_ || jsonb_build_object('updated_at', now(), 'deleted_at', now()) || case when k = 2 then '{"user_id": null}'::jsonb else '{}' end)));
  if r->0->>'status' is distinct from 'applied' then raise exception '(S-09/%) the phone archive was not applied: %', k, r; end if;
  if (select active from farm_members where farm_id = f and user_id = u) or (select assigned_to from jobs where id = j) is not null or (select user_id from workers where id = w) is distinct from u then raise exception '(S-09/%) a phone archive left access open, a job assigned, or cleared workers.user_id', k; end if;
  r := apply_ops(jsonb_build_array(jsonb_build_object('op_id', gen_random_uuid(), 'table', 'workers', 'op', 'update', 'farm_id', f, 'row', row_ || jsonb_build_object('updated_at', now() + interval '1 minute'))));
  if r->0->>'status' is distinct from 'applied' or not (select active from farm_members where farm_id = f and user_id = u) or (select assigned_to from jobs where id = j) is distinct from u then raise exception '(S-09/%) the phone undo did not re-open her access: %', k, r; end if;
end loop; end $$;
:sup
-- ===== S-08: the rollback sketch (the body of a future 0044) runs here, inside a transaction that is rolled back; membership states do NOT come back by themselves =====
begin;
drop trigger if exists workers_archive_guard on public.workers;
drop trigger if exists workers_access_follow on public.workers;
drop function if exists private.workers_archive_guard();
drop function if exists private.workers_access_follow();
drop function if exists private.close_archived_roster_access();
create or replace function accept_invitation() returns jsonb language plpgsql security definer set search_path = public, private, pg_temp as $$
declare me constant uuid := auth.uid(); mail text; r record; farms jsonb := '[]'::jsonb;
begin
  if me is null then raise exception 'sign in first' using errcode = 'insufficient_privilege'; end if;
  select lower(btrim(u.email)) into mail from auth.users u where u.id = me and u.email_confirmed_at is not null;
  if mail is null or mail = '' then raise exception 'sign in with a confirmed e-mail address first' using errcode = 'insufficient_privilege'; end if;
  for r in select * from invitations where email = mail and accepted_at is null and expires_at > now() order by created_at for update loop
    insert into farm_members (farm_id, user_id, role) values (r.farm_id, me, 'worker') on conflict (farm_id, user_id) do nothing;
    if r.worker_id is not null then update workers set user_id = me where id = r.worker_id and user_id is null; end if;
    update invitations set accepted_at = now(), accepted_by = me where id = r.id;
    farms := farms || to_jsonb(r.farm_id);
  end loop;
  if jsonb_array_length(farms) = 0 then raise exception 'there is no open invitation for this account' using errcode = 'no_data_found'; end if;
  return jsonb_build_object('farms', farms);
end $$;
do $$ begin
  if exists (select 1 from pg_trigger where tgrelid = 'public.workers'::regclass and tgname in ('workers_access_follow', 'workers_archive_guard')) then raise exception '(S-08) a trigger survived the rollback'; end if;
  if to_regprocedure('private.workers_access_follow()') is not null or to_regprocedure('private.workers_archive_guard()') is not null or to_regprocedure('private.close_archived_roster_access()') is not null then raise exception '(S-08) a function survived the rollback'; end if;
  if not (select coalesce(proconfig, '{}') @> array['search_path=public, private, pg_temp'] from pg_proc where oid = 'accept_invitation()'::regprocedure) then raise exception '(S-08) accept_invitation lost pg_temp in its search_path'; end if;
  if m24_active(4) is not false or (select count(*) from farm_members where closed_by_roster is not null) < 2 then raise exception '(S-08) the rollback re-opened a membership by itself, or lost the record of which ones archiving closed (Bora needs it to re-open one by hand)'; end if;
  update workers set deleted_at = now() where id = m24_w('e1');      -- after the rollback an archive no longer touches access (the old behaviour) and nothing else breaks
  if m24_active(1) is not true then raise exception '(S-08) after the rollback an archive still closes access'; end if;
end $$;
rollback;
do $$ begin if to_regprocedure('private.workers_access_follow()') is null or to_regprocedure('private.workers_archive_guard()') is null or to_regprocedure('private.close_archived_roster_access()') is null then raise exception '(S-08) the test left 0043 half rolled back'; end if; end $$;
drop function m24_op(text, uuid, int, timestamptz, timestamptz); drop function m24_active(int, uuid); drop function m24_w(text); drop function m24_u(int);
