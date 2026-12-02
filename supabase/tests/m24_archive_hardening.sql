-- Migration 0043 hardening round (hata-63, second audit 2026-12-02, matrix S-01..S-08). Real `authenticated` owner and worker roles; written BEFORE the 0043 changes.
-- Each section raises an exception that starts with its audit id, so a red run names the failing item. S-07 (data a phone already downloaded) is a client topic: no test here.
\set ON_ERROR_STOP on
reset role; set test.uid = '';
do $$
declare f constant uuid := '11111111-1111-1111-1111-111111111111'; f2 constant uuid := '22222222-2222-2222-2222-222222222222'; prod constant uuid := 'aaaaaaaa-0000-0000-0000-000000000001';
begin
  if to_regprocedure('private.workers_access_follow()') is null then raise exception '(S-setup) 0043 is not applied in this database'; end if;
  insert into auth.users(id, email, email_confirmed_at) values
    ('00000000-0000-0000-0000-000000004401', null, null), ('00000000-0000-0000-0000-000000004402', 'noacct.e2@example.org', now()),
    ('00000000-0000-0000-0000-000000004403', 'pre.e3@example.org', now()), ('00000000-0000-0000-0000-000000004404', null, null),
    ('00000000-0000-0000-0000-000000004405', null, null), ('00000000-0000-0000-0000-000000004406', null, null),
    ('00000000-0000-0000-0000-000000004407', 'rehire.e7@example.org', now()), ('00000000-0000-0000-0000-000000004408', null, null) on conflict do nothing;
  insert into farm_members(farm_id, user_id, role, active) values
    (f, '00000000-0000-0000-0000-000000004401', 'worker', true), (f, '00000000-0000-0000-0000-000000004403', 'worker', true), (f2, '00000000-0000-0000-0000-000000004403', 'worker', true),
    (f, '00000000-0000-0000-0000-000000004408', 'worker', true),
    (f, '00000000-0000-0000-0000-000000004404', 'worker', true), (f, '00000000-0000-0000-0000-000000004405', 'worker', true), (f2, '00000000-0000-0000-0000-000000004405', 'worker', true),
    (f, '00000000-0000-0000-0000-000000004406', 'worker', false),      -- closed for ANOTHER reason (not by an archive)
    (f, '00000000-0000-0000-0000-000000004407', 'worker', true);
  insert into workers(id, farm_id, name, user_id) values
    ('bbbbbbbb-0000-0000-0000-0000000044e1', f, 'S01 E1', '00000000-0000-0000-0000-000000004401'),
    ('bbbbbbbb-0000-0000-0000-0000000044e2', f, 'S02 pending', null),
    ('bbbbbbbb-0000-0000-0000-0000000044e3', f, 'S03 pre-0043 leaver', '00000000-0000-0000-0000-000000004403'),
    ('bbbbbbbb-0000-0000-0000-0000000044f3', f2, 'S03 E3 other farm', '00000000-0000-0000-0000-000000004403'),
    ('bbbbbbbb-0000-0000-0000-0000000044e8', f, 'S03 twin old', '00000000-0000-0000-0000-000000004408'),
    ('bbbbbbbb-0000-0000-0000-0000000044f8', f, 'S03 twin live', '00000000-0000-0000-0000-000000004408'),
    ('bbbbbbbb-0000-0000-0000-0000000044e4', f, 'S04 E4', '00000000-0000-0000-0000-000000004404'),
    ('bbbbbbbb-0000-0000-0000-0000000044e5', f, 'S05 E5 farm 1', '00000000-0000-0000-0000-000000004405'),
    ('bbbbbbbb-0000-0000-0000-0000000044f5', f2, 'S05 E5 farm 2', '00000000-0000-0000-0000-000000004405'),
    ('bbbbbbbb-0000-0000-0000-0000000044e6', f, 'S06 E6', '00000000-0000-0000-0000-000000004406'),
    ('bbbbbbbb-0000-0000-0000-0000000044e7', f, 'S06 E7', '00000000-0000-0000-0000-000000004407');
  insert into plantings(id, farm_id, parcel_id, crop_id, area_str, sown_on, status) select 'dddddddd-0000-0000-0000-0000000044a1', f, '33333333-3333-3333-3333-333333333333', id, 0.25, '2026-11-01', 'growing' from crops where farm_id = f limit 1;
  insert into jobs(id, farm_id, kind, status, product_id, dose_str, dose_unit, planned_for, worker_id) values
    ('eeeeeeee-0000-0000-0000-0000000044a3', f, 'spray', 'planned', prod, 0.025, 'ml/str', '2026-11-25', 'bbbbbbbb-0000-0000-0000-0000000044e3'),
    ('eeeeeeee-0000-0000-0000-0000000044a4', f, 'spray', 'planned', prod, 0.025, 'ml/str', '2026-11-25', 'bbbbbbbb-0000-0000-0000-0000000044e4'),
    ('eeeeeeee-0000-0000-0000-0000000044a5', f, 'spray', 'planned', prod, 0.025, 'ml/str', '2026-11-25', null);       -- an OPEN job (the job board)
  insert into job_plantings(farm_id, job_id, planting_id) values (f, 'eeeeeeee-0000-0000-0000-0000000044a3', 'dddddddd-0000-0000-0000-0000000044a1'),
    (f, 'eeeeeeee-0000-0000-0000-0000000044a4', 'dddddddd-0000-0000-0000-0000000044a1'), (f, 'eeeeeeee-0000-0000-0000-0000000044a5', 'dddddddd-0000-0000-0000-0000000044a1');
  insert into day_notes(id, farm_id, for_day, text) values ('99999999-0000-0000-0000-0000000044a1', f, '2026-11-25', 'note 44 farm 1'), ('99999999-0000-0000-0000-0000000044a2', f2, '2026-11-25', 'note 44 farm 2');
  if (select assigned_to from jobs where id = 'eeeeeeee-0000-0000-0000-0000000044a3') is distinct from '00000000-0000-0000-0000-000000004403' then raise exception '(S-setup) the S-03 job is not assigned'; end if;
end $$;
-- the owner invites two roster entries that have no account yet (the controller details are in the database since the earlier invitation tests)
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-0000000000a1';
insert into invitations(farm_id, email, worker_id) values ('11111111-1111-1111-1111-111111111111', 'noacct.e2@example.org', 'bbbbbbbb-0000-0000-0000-0000000044e2');
reset role; set test.uid = '';
-- S-03 setup: a roster archived BEFORE 0043 existed = the trigger did not run (switched off here), the member stayed active, an open invitation and an open job stayed behind
insert into invitations(farm_id, email, worker_id) values ('11111111-1111-1111-1111-111111111111', 'pre.e3@example.org', 'bbbbbbbb-0000-0000-0000-0000000044e3') on conflict do nothing;
alter table workers disable trigger workers_access_follow;
update workers set deleted_at = now() - interval '3 days' where id in ('bbbbbbbb-0000-0000-0000-0000000044e3', 'bbbbbbbb-0000-0000-0000-0000000044e8');
alter table workers enable trigger workers_access_follow;
do $$ begin
  if (select active from farm_members where user_id = '00000000-0000-0000-0000-000000004403' and farm_id = '11111111-1111-1111-1111-111111111111') is not true then raise exception '(S-03 setup) the pre-0043 member is not active'; end if;
end $$;

-- ================= S-01A: two owner devices. A archives; B later sends the stale full row (deleted_at = null) through the normal sync path =================
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare f constant uuid := '11111111-1111-1111-1111-111111111111'; w constant uuid := 'bbbbbbbb-0000-0000-0000-0000000044e1'; u constant uuid := '00000000-0000-0000-0000-000000004401';
  archive_op constant uuid := '44444444-0000-4000-8000-000000000001'; stale_op constant uuid := '44444444-0000-4000-8000-000000000002'; r jsonb; t0 constant timestamptz := now() - interval '2 hours';
begin
  -- device A archives
  r := apply_ops(jsonb_build_array(jsonb_build_object('op_id', archive_op, 'table', 'workers', 'op', 'update', 'farm_id', f, 'row',
    jsonb_build_object('id', w, 'farm_id', f, 'name', 'S01 E1', 'user_id', u, 'created_at', t0, 'updated_at', now(), 'deleted_at', now()))));
  if r->0->>'status' <> 'applied' then raise exception '(S-01A) device A could not archive: %', r; end if;
  if (select active from farm_members where farm_id = f and user_id = u) is not false then raise exception '(S-01A) the archive did not close the membership'; end if;
  -- device B (old copy: it was last edited two hours ago, before the archive) sends the whole row with deleted_at = null
  r := apply_ops(jsonb_build_array(jsonb_build_object('op_id', stale_op, 'table', 'workers', 'op', 'update', 'farm_id', f, 'row',
    jsonb_build_object('id', w, 'farm_id', f, 'name', 'S01 E1', 'user_id', u, 'created_at', t0, 'updated_at', t0 + interval '1 minute', 'deleted_at', null))));
  if r->0->>'status' is distinct from 'rejected' then raise exception '(S-01A) the stale full row was not refused: %', r; end if;
  if (select active from farm_members where farm_id = f and user_id = u) is not false then raise exception '(S-01A) the stale row re-opened the membership'; end if;
  if (select deleted_at from workers where id = w) is null then raise exception '(S-01A) the stale row un-archived the roster row'; end if;
  -- the SAME stale op sent again (a retry) has no effect either
  r := apply_ops(jsonb_build_array(jsonb_build_object('op_id', stale_op, 'table', 'workers', 'op', 'update', 'farm_id', f, 'row',
    jsonb_build_object('id', w, 'farm_id', f, 'name', 'S01 E1', 'user_id', u, 'created_at', t0, 'updated_at', t0 + interval '1 minute', 'deleted_at', null))));
  if (select active from farm_members where farm_id = f and user_id = u) is not false then raise exception '(S-01A) the replayed stale row re-opened the membership'; end if;
end $$;
-- a deliberate, newer un-archive (the app's undo on a current phone: a fresh updated_at) still works
do $$
declare f constant uuid := '11111111-1111-1111-1111-111111111111'; w constant uuid := 'bbbbbbbb-0000-0000-0000-0000000044e1'; u constant uuid := '00000000-0000-0000-0000-000000004401'; r jsonb;
begin
  r := apply_ops(jsonb_build_array(jsonb_build_object('op_id', '44444444-0000-4000-8000-000000000003', 'table', 'workers', 'op', 'update', 'farm_id', f, 'row',
    jsonb_build_object('id', w, 'farm_id', f, 'name', 'S01 E1', 'user_id', u, 'created_at', now() - interval '2 hours', 'updated_at', clock_timestamp(), 'deleted_at', null))));
  if r->0->>'status' <> 'applied' then raise exception '(S-01A) a deliberate newer un-archive was refused: %', r; end if;
  if (select active from farm_members where farm_id = f and user_id = u) is not true then raise exception '(S-01A) the deliberate un-archive did not restore access'; end if;
end $$;

-- ================= S-02A: a roster row with no account yet and an open invitation is archived =================
do $$
declare f constant uuid := '11111111-1111-1111-1111-111111111111';
begin
  if (select count(*) from invitations where worker_id = 'bbbbbbbb-0000-0000-0000-0000000044e2' and accepted_at is null and expires_at > now()) <> 1 then raise exception '(S-02 setup) no open invitation'; end if;
  update workers set deleted_at = now() where id = 'bbbbbbbb-0000-0000-0000-0000000044e2';
  if exists (select 1 from invitations where worker_id = 'bbbbbbbb-0000-0000-0000-0000000044e2' and accepted_at is null and expires_at > now()) then raise exception '(S-02A) the invitation of an archived roster row (no account yet) is still open'; end if;
end $$;
reset role; set test.uid = '';
update auth.users set email = 'noacct.e2@example.org', email_confirmed_at = now() where id = '00000000-0000-0000-0000-000000004402';
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-000000004402';
do $$ begin
  begin perform accept_invitation(); raise exception '(S-02A) the invitation of an archived roster row was accepted'; exception when no_data_found then null; end;
end $$;
reset role; set test.uid = '';
do $$ begin
  if exists (select 1 from farm_members where user_id = '00000000-0000-0000-0000-000000004402') then raise exception '(S-02A) a membership was created from the invitation of an archived roster row'; end if;
  if (select user_id from workers where id = 'bbbbbbbb-0000-0000-0000-0000000044e2') is not null then raise exception '(S-02A) an archived roster row was linked to an account'; end if;
end $$;
-- the owner's NEW, deliberate invitation (a new roster row) is a separate flow and works
insert into workers(id, farm_id, name) values ('bbbbbbbb-0000-0000-0000-0000000044fe', '11111111-1111-1111-1111-111111111111', 'S02 pending again');
set role authenticated; set test.uid = '00000000-0000-0000-0000-0000000000a1';
insert into invitations(farm_id, email, worker_id) values ('11111111-1111-1111-1111-111111111111', 'noacct.e2@example.org', 'bbbbbbbb-0000-0000-0000-0000000044fe');
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-000000004402';
do $$ begin
  perform accept_invitation();
  if (select count(*) from parcels) < 1 then raise exception '(S-02A) the new invitation did not give access'; end if;
end $$;

-- ================= S-03A: rosters archived BEFORE 0043 (member still active); the one-time backfill closes exactly those =================
reset role; set test.uid = '';
do $$
declare f constant uuid := '11111111-1111-1111-1111-111111111111'; f2 constant uuid := '22222222-2222-2222-2222-222222222222'; n1 integer; n2 integer; own_before boolean; others_before bigint;
begin
  if to_regprocedure('private.close_archived_roster_access()') is null then raise exception '(S-03A) the backfill function does not exist'; end if;
  select active into own_before from farm_members where farm_id = f and user_id = '00000000-0000-0000-0000-0000000000a1';
  n1 := private.close_archived_roster_access();
  if (select active from farm_members where farm_id = f and user_id = '00000000-0000-0000-0000-000000004403') is not false then raise exception '(S-03A) the pre-0043 archived worker keeps her access'; end if;
  if (select closed_by_roster from farm_members where farm_id = f and user_id = '00000000-0000-0000-0000-000000004403') is distinct from 'bbbbbbbb-0000-0000-0000-0000000044e3' then raise exception '(S-03A) the closing roster row is not recorded'; end if;
  if (select active from farm_members where farm_id = f2 and user_id = '00000000-0000-0000-0000-000000004403') is not true then raise exception '(S-03A) the same account''s OTHER farm was closed'; end if;
  if (select active from farm_members where farm_id = f and user_id = '00000000-0000-0000-0000-000000004408') is not true then raise exception '(S-03A) an account with another LIVE roster row was closed'; end if;
  if (select active from farm_members where farm_id = f and user_id = '00000000-0000-0000-0000-0000000000a1') is distinct from own_before then raise exception '(S-03A) the owner was touched'; end if;
  -- every membership the backfill closed is a WORKER membership whose account has no live roster row on that farm (m23 leaves one such account behind: its twin row was handed to the owner); nothing else changed
  if exists (select 1 from farm_members m where m.closed_by_roster is not null and m.farm_id = f and m.user_id <> '00000000-0000-0000-0000-000000004403' and m.user_id <> '00000000-0000-0000-0000-0000000000f9') then raise exception '(S-03A) an unexpected membership was closed'; end if;
  if exists (select 1 from farm_members m where m.closed_by_roster is not null and (m.role <> 'worker' or exists (select 1 from workers l where l.farm_id = m.farm_id and l.user_id = m.user_id and l.deleted_at is null))) then raise exception '(S-03A) the backfill closed an owner or an account with a live roster row'; end if;
  if exists (select 1 from invitations where worker_id = 'bbbbbbbb-0000-0000-0000-0000000044e3' and accepted_at is null and expires_at > now()) then raise exception '(S-03A) the open invitation of the archived roster row stayed open'; end if;
  if (select assigned_to from jobs where id = 'eeeeeeee-0000-0000-0000-0000000044a3') is not null then raise exception '(S-03A) the open job of the archived worker is still assigned to her'; end if;
  if (select worker_id from jobs where id = 'eeeeeeee-0000-0000-0000-0000000044a3') is distinct from 'bbbbbbbb-0000-0000-0000-0000000044e3' then raise exception '(S-03A) the job lost its roster worker (history)'; end if;
  -- idempotent: a second run changes nothing and says so
  select count(*) into others_before from farm_members where active;
  n2 := private.close_archived_roster_access();
  if n2 <> 0 then raise exception '(S-03A) the second run closed % more memberships', n2; end if;
  if (select count(*) from farm_members where active) <> others_before then raise exception '(S-03A) the second run changed active memberships'; end if;
  if n1 < 1 then raise exception '(S-03A) the first run reported % closed memberships', n1; end if;
end $$;
-- the helper is not callable by app users
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-0000000000a1';
do $$ begin begin perform private.close_archived_roster_access(); raise exception '(S-03A) an owner can call the backfill'; exception when insufficient_privilege then null; end; end $$;

-- ================= S-04: the archived worker's token is still valid; the SERVER refuses everything =================
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-000000004404';
do $$
declare f constant uuid := '11111111-1111-1111-1111-111111111111'; w constant uuid := 'bbbbbbbb-0000-0000-0000-0000000044e4'; n int; r jsonb;
begin
  if (select count(*) from parcels) < 1 or (select count(*) from jobs where id = 'eeeeeeee-0000-0000-0000-0000000044a4') <> 1 then raise exception '(S-04 control) an active worker cannot see the farm'; end if;
  insert into job_harvest(cut_by, farm_id, planting_id, crates_str, harvested_at) values (w, f, 'dddddddd-0000-0000-0000-0000000044a1', 1, now() - interval '3 hours');       -- control: harvest works while active
end $$;
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-0000000000a1';
update workers set deleted_at = now() where id = 'bbbbbbbb-0000-0000-0000-0000000044e4';
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-000000004404';
do $$
declare f constant uuid := '11111111-1111-1111-1111-111111111111'; w constant uuid := 'bbbbbbbb-0000-0000-0000-0000000044e4'; n int; r jsonb;
begin
  if (select count(*) from parcels) <> 0 then raise exception '(S-04) parcels readable'; end if;
  if (select count(*) from plantings) <> 0 then raise exception '(S-04) plantings readable'; end if;
  if (select count(*) from jobs) <> 0 then raise exception '(S-04) jobs readable'; end if;
  if (select count(*) from day_notes) <> 0 then raise exception '(S-04) notes readable'; end if;
  if (select count(*) from products) <> 0 then raise exception '(S-04) products readable'; end if;
  if (select count(*) from observations) <> 0 then raise exception '(S-04) observations readable'; end if;
  if (select count(*) from job_harvest) <> 0 then raise exception '(S-04) her own harvest rows are still readable'; end if;
  select count(*) into n from jsonb_array_elements(pull(f, null, 1000)->'rows'); if n <> 0 then raise exception '(S-04) pull served % rows', n; end if;
  begin insert into day_notes(farm_id, for_day, text) values (f, '2026-11-25', 'ex'); raise exception '(S-04) note written'; exception when insufficient_privilege then null; end;
  begin insert into observations(farm_id, parcel_id, kind, note) values (f, '33333333-3333-3333-3333-333333333333', 'pest', 'ex'); raise exception '(S-04) observation written'; exception when insufficient_privilege then null; end;
  begin insert into job_harvest(cut_by, farm_id, planting_id, crates_str, harvested_at) values (w, f, 'dddddddd-0000-0000-0000-0000000044a1', 2, now() - interval '2 hours'); raise exception '(S-04) harvest written'; exception when insufficient_privilege or check_violation then null; end;
  r := apply_ops(jsonb_build_array(jsonb_build_object('op_id', '44444444-0000-4000-8000-000000000044', 'table', 'job_harvest', 'op', 'insert', 'farm_id', f, 'row',
    jsonb_build_object('id', '77777777-0000-0000-0000-000000004401', 'farm_id', f, 'cut_by', w, 'planting_id', 'dddddddd-0000-0000-0000-0000000044a1', 'crates_str', 2, 'harvested_at', now() - interval '2 hours'))));
  if r->0->>'status' is distinct from 'rejected' then raise exception '(S-04) a harvest through the sync path was accepted: %', r; end if;
  begin perform complete_spray_job('eeeeeeee-0000-0000-0000-0000000044a4', now() - interval '5 minutes', p_started_at => (now() - interval '5 minutes') - interval '30 minutes'); raise exception '(S-04) spray completed'; exception when insufficient_privilege then null; end;
  begin perform claim_job('eeeeeeee-0000-0000-0000-0000000044a5'); raise exception '(S-04) an open job was claimed'; exception when insufficient_privilege then null; end;
end $$;
reset role; set test.uid = '';
do $$ begin
  if (select count(*) from job_harvest where cut_by = 'bbbbbbbb-0000-0000-0000-0000000044e4') <> 1 then raise exception '(S-04) her harvest history changed (want exactly the one from before)'; end if;
  if (select count(*) from job_spray where job_id = 'eeeeeeee-0000-0000-0000-0000000044a4') <> 0 then raise exception '(S-04) a spray row exists'; end if;
  if (select worker_id from jobs where id = 'eeeeeeee-0000-0000-0000-0000000044a5') is not null then raise exception '(S-04) the open job was taken'; end if;
end $$;

-- ================= S-05: the same account's other live access stays; history and audit stay =================
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-000000004405';
insert into job_harvest(cut_by, farm_id, planting_id, crates_str, harvested_at) values ('bbbbbbbb-0000-0000-0000-0000000044e5', '11111111-1111-1111-1111-111111111111', 'dddddddd-0000-0000-0000-0000000044a1', 1, now() - interval '4 hours');
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-0000000000a1';
update workers set deleted_at = now() where id = 'bbbbbbbb-0000-0000-0000-0000000044e5';
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-000000004405';
do $$
declare f constant uuid := '11111111-1111-1111-1111-111111111111'; f2 constant uuid := '22222222-2222-2222-2222-222222222222';
begin
  if (select count(*) from parcels where farm_id = f) <> 0 then raise exception '(S-05) farm 1 still readable after the archive there'; end if;
  if (select count(*) from day_notes where farm_id = f2) < 1 then raise exception '(S-05) her OTHER farm''s data is gone'; end if;
  insert into day_notes(farm_id, for_day, text) values (f2, '2026-11-26', 'still working on farm 2');
end $$;
do $$ begin perform pull('22222222-2222-2222-2222-222222222222', null, 1000); end $$;      -- the other farm still pulls (no refusal); a separate transaction, as a real pull is
reset role; set test.uid = '';
do $$ begin
  if (select active from farm_members where farm_id = '22222222-2222-2222-2222-222222222222' and user_id = '00000000-0000-0000-0000-000000004405') is not true then raise exception '(S-05) the other farm''s membership was closed'; end if;
  if (select active from farm_members where farm_id = '11111111-1111-1111-1111-111111111111' and user_id = '00000000-0000-0000-0000-0000000000a1' and role = 'owner') is not true then raise exception '(S-05) the owner was touched'; end if;
  if (select count(*) from job_harvest where cut_by = 'bbbbbbbb-0000-0000-0000-0000000044e5') <> 1 then raise exception '(S-05) her harvest history was lost'; end if;
  if (select count(*) from audit_log where table_name = 'workers' and row_id = 'bbbbbbbb-0000-0000-0000-0000000044e5') < 2 then raise exception '(S-05) audit rows of the roster row are missing'; end if;
  if (select count(*) from workers where id = 'bbbbbbbb-0000-0000-0000-0000000044e5' and name = 'S05 E5 farm 1') <> 1 then raise exception '(S-05) the roster row (name, history link) was changed or deleted'; end if;
end $$;

-- ================= S-06: archive and undo, closed for another reason, a replay, a double archive, a re-invite =================
-- (i) a membership closed for ANOTHER reason is not opened by an undo
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-0000000000a1';
update workers set deleted_at = now() where id = 'bbbbbbbb-0000-0000-0000-0000000044e6';
update workers set deleted_at = now() + interval '1 second' where id = 'bbbbbbbb-0000-0000-0000-0000000044e6';        -- a double archive is a no-op
update workers set deleted_at = null, updated_at = now() + interval '2 seconds' where id = 'bbbbbbbb-0000-0000-0000-0000000044e6';
reset role; set test.uid = '';
do $$ begin
  if (select active from farm_members where farm_id = '11111111-1111-1111-1111-111111111111' and user_id = '00000000-0000-0000-0000-000000004406') is not false then raise exception '(S-06) an undo opened a membership that was closed for another reason'; end if;
  if (select count(*) from workers where id = 'bbbbbbbb-0000-0000-0000-0000000044e6' and deleted_at is null) <> 1 then raise exception '(S-06) the roster row was not un-archived'; end if;
end $$;
-- (ii) archive, undo, archive again, re-invite: every step leaves the right state; a replayed old undo op does nothing
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-0000000000a1';
do $$
declare f constant uuid := '11111111-1111-1111-1111-111111111111'; w constant uuid := 'bbbbbbbb-0000-0000-0000-0000000044e7'; u constant uuid := '00000000-0000-0000-0000-000000004407'; r jsonb; undo jsonb;
  row_ constant jsonb := jsonb_build_object('id', 'bbbbbbbb-0000-0000-0000-0000000044e7', 'farm_id', '11111111-1111-1111-1111-111111111111', 'name', 'S06 E7', 'user_id', '00000000-0000-0000-0000-000000004407', 'created_at', now() - interval '1 day');
begin
  update workers set deleted_at = now() where id = w;
  if (select active from farm_members where farm_id = f and user_id = u) is not false then raise exception '(S-06) archive did not close'; end if;
  undo := jsonb_build_array(jsonb_build_object('op_id', '44444444-0000-4000-8000-000000000061', 'table', 'workers', 'op', 'update', 'farm_id', f, 'row', row_ || jsonb_build_object('updated_at', clock_timestamp(), 'deleted_at', null)));
  r := apply_ops(undo);
  if r->0->>'status' <> 'applied' then raise exception '(S-06) the undo was refused: %', r; end if;
  if (select active from farm_members where farm_id = f and user_id = u) is not true then raise exception '(S-06) the undo did not re-open'; end if;
  update workers set deleted_at = now() where id = w;                                                                  -- archived again
  r := apply_ops(undo);                                                                                                -- the old undo op arrives AGAIN (a retry / a stale outbox)
  if r->0->>'status' is distinct from 'duplicate' then raise exception '(S-06) a replayed undo op was not a duplicate: %', r; end if;
  if (select active from farm_members where farm_id = f and user_id = u) is not false then raise exception '(S-06) a replayed undo re-opened the membership'; end if;
end $$;
reset role; set test.uid = '';
insert into workers(id, farm_id, name) values ('bbbbbbbb-0000-0000-0000-0000000044ff', '11111111-1111-1111-1111-111111111111', 'S06 E7 re-hired');
set role authenticated; set test.uid = '00000000-0000-0000-0000-0000000000a1';
insert into invitations(farm_id, email, worker_id) values ('11111111-1111-1111-1111-111111111111', 'rehire.e7@example.org', 'bbbbbbbb-0000-0000-0000-0000000044ff');
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-000000004407';
do $$ begin
  if (select count(*) from parcels) <> 0 then raise exception '(S-06) locked-in expected before the re-hire'; end if;
  perform accept_invitation();
  if (select count(*) from parcels) < 1 then raise exception '(S-06) the re-hire did not give access'; end if;
  begin perform accept_invitation(); raise exception '(S-06) the same invitation was accepted twice'; exception when no_data_found then null; end;
end $$;
reset role; set test.uid = '';
do $$ begin
  if (select closed_by_roster from farm_members where farm_id = '11111111-1111-1111-1111-111111111111' and user_id = '00000000-0000-0000-0000-000000004407') is not null then raise exception '(S-06) a re-hired membership still carries the archive mark'; end if;
  if (select user_id from workers where id = 'bbbbbbbb-0000-0000-0000-0000000044ff') is distinct from '00000000-0000-0000-0000-000000004407' then raise exception '(S-06) the new roster row was not linked'; end if;
end $$;

-- ================= S-08: the rollback sketch (the body of the future 0044) runs in the test database; membership states do NOT come back by themselves =================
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
  -- the memberships that archiving closed STAY closed after the rollback: nothing re-opens them by itself
  if (select active from farm_members where farm_id = '11111111-1111-1111-1111-111111111111' and user_id = '00000000-0000-0000-0000-000000004404') is not false then raise exception '(S-08) the rollback changed a membership'; end if;
  if (select count(*) from farm_members where closed_by_roster is not null) < 2 then raise exception '(S-08) the record of which memberships archiving closed is gone (Bora needs it to re-open one by hand)'; end if;
  -- the roster rows, history and audit are untouched by the rollback
  if (select count(*) from workers where deleted_at is not null) < 4 then raise exception '(S-08) roster rows changed'; end if;
  -- after the rollback an archive no longer touches access (the old behaviour), and nothing else breaks
  update workers set deleted_at = now() where id = 'bbbbbbbb-0000-0000-0000-0000000044e1';
  if (select active from farm_members where farm_id = '11111111-1111-1111-1111-111111111111' and user_id = '00000000-0000-0000-0000-000000004401') is not true then raise exception '(S-08) after the rollback an archive still closes access'; end if;
end $$;
rollback;
do $$ begin
  if to_regprocedure('private.workers_access_follow()') is null or to_regprocedure('private.workers_archive_guard()') is null or to_regprocedure('private.close_archived_roster_access()') is null then raise exception '(S-08) the test left 0043 half rolled back'; end if;
end $$;
