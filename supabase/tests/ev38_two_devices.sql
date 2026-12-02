-- ev-38 (P0, second audit 04_P0): two phones change the same record while offline. Each scenario calls the REAL push RPC (apply_ops) with the FULL stale rows two phones would send, as the
-- real `authenticated` role (an owner, and for D-06 a worker). Nothing here invents a design: a scenario passes when NO CHANGE IS LOST SILENTLY, i.e. every change of a phone is either on the server
-- afterwards or its op was answered `rejected` (the phone then keeps it and shows it as refused, never as sent). Fictional data only, in its own farm.
--
-- Output contract (read by supabase/tests/ev38.sh): one `EV38-PASS <id>` notice or one `EV38-FAIL <id> ...` error per scenario. Scenarios are independent (each in its own transaction).
-- D-01 different fields · D-02 same field · D-03 archive undone by a stale row (parcel) · D-03w the same on a roster worker (root shared with PR #922 S-01) · D-04 resend / two real harvests
-- D-05 order, replay, wrong farm, other account · D-06 worker whose access ended · (D-07 backup/restore: app/tests/unit/backup-sync.test.ts and supabase/tests/restore.sh)
\set ON_ERROR_STOP on
reset role; set test.uid = '';
insert into auth.users(id, email) values ('38000000-0000-4000-8000-0000000000a1', 'owner38@example.test'), ('38000000-0000-4000-8000-0000000000b1', 'worker38@example.test'), ('38000000-0000-4000-8000-0000000000c1', 'other38@example.test');
insert into farms(id, name) values ('38000000-0000-4000-8000-000000000001', 'ev38 farm'), ('38000000-0000-4000-8000-000000000002', 'ev38 other farm');
insert into farm_members(farm_id, user_id, role) values
  ('38000000-0000-4000-8000-000000000001', '38000000-0000-4000-8000-0000000000a1', 'owner'),
  ('38000000-0000-4000-8000-000000000001', '38000000-0000-4000-8000-0000000000b1', 'worker'),
  ('38000000-0000-4000-8000-000000000002', '38000000-0000-4000-8000-0000000000c1', 'owner');
insert into crops(id, farm_id, slug, name_el) values ('38000000-0000-4000-8000-0000000000c0', '38000000-0000-4000-8000-000000000001', 'ev38-crop', 'ev38');

set role authenticated; set test.uid = '38000000-0000-4000-8000-0000000000a1';

-- ---- helpers (session-local) -------------------------------------------------------------------------------------------------------------------------------------------------------------
-- the row a phone holds after a pull: the table row without the columns the server owns (what repo/from-server.ts strips), as JSON
create function pg_temp.phone_row(tbl text, rid uuid) returns jsonb language plpgsql as $f$
declare r jsonb;
begin
  execute format('select to_jsonb(t) - array[''server_seq'',''sync_xid'',''hash'',''prev_hash'',''chain_no'',''created_by'',''received_at'',''assigned_to'',''done_by''] from %I t where id = $1', tbl) into r using rid;
  return r;
end $f$;
-- one op through the real RPC; returns that op's answer
create function pg_temp.push(tbl text, op text, row_ jsonb, farm uuid default '38000000-0000-4000-8000-000000000001') returns jsonb language sql as $f$
  select apply_ops(jsonb_build_array(jsonb_build_object('op_id', gen_random_uuid(), 'farm_id', farm, 'table', tbl, 'row_id', row_->>'id', 'op', op, 'row', row_, 'device_id', 'dev', 'actor_id', 'act', 'at', '2026-12-02T08:00:00Z')))->0 $f$;
create function pg_temp.new_parcel(nm text, area text) returns uuid language plpgsql as $f$
declare id_ uuid := gen_random_uuid(); a jsonb;
begin
  a := pg_temp.push('parcels', 'insert', jsonb_build_object('id', id_, 'farm_id', '38000000-0000-4000-8000-000000000001', 'name', nm, 'area_str', area, 'created_at', '2026-11-10T10:00:00.000Z', 'updated_at', '2026-11-10T10:00:00.000Z', 'deleted_at', null, 'device_id', 'd0', 'actor_id', 'a0'));
  if a->>'status' <> 'applied' then raise exception 'setup: parcel not created: %', a; end if;
  return id_;
end $f$;

-- from here every scenario reports for itself (EV38-PASS / EV38-FAIL); supabase/tests/ev38.sh reads the output and fails on anything else
\set ON_ERROR_STOP off

-- D-01: A renames the field, B changes its area, both offline from the same version. B reaches the server first in one run, A first in the other.
do $$
declare p uuid; a jsonb; b jsonb; ra jsonb; rb jsonb; fin record; lost text := ''; ord int;
begin
  for ord in 1..2 loop
    p := pg_temp.new_parcel('North', '0.5');
    a := pg_temp.phone_row('parcels', p) || jsonb_build_object('name', 'North field', 'edit_reason', 'rename', 'updated_at', '2026-12-02T08:30:00Z');
    b := pg_temp.phone_row('parcels', p) || jsonb_build_object('area_str', '0.8', 'edit_reason', 'area', 'updated_at', '2026-12-02T08:40:00Z');
    if ord = 1 then rb := pg_temp.push('parcels', 'update', b); ra := pg_temp.push('parcels', 'update', a);
    else ra := pg_temp.push('parcels', 'update', a); rb := pg_temp.push('parcels', 'update', b); end if;
    select name, area_str into fin from parcels where id = p;
    if ra->>'status' = 'applied' and fin.name <> 'North field' then lost := lost || format(' [order %s: A''s name lost, A told «applied»]', ord); end if;
    if rb->>'status' = 'applied' and fin.area_str <> 0.8 then lost := lost || format(' [order %s: B''s area lost, B told «applied»]', ord); end if;
  end loop;
  if lost <> '' then raise exception 'EV38-FAIL D-01 a change was lost silently:%', lost; end if;
  raise notice 'EV38-PASS D-01';
end $$;

-- D-02: both change the SAME field to different values. Never two silent «applied» answers where the second erased the first.
do $$
declare p uuid; a jsonb; b jsonb; ra jsonb; rb jsonb; fin text; lost text := ''; ord int;
begin
  for ord in 1..2 loop
    p := pg_temp.new_parcel('South', '1.0');
    a := pg_temp.phone_row('parcels', p) || jsonb_build_object('name', 'South Alpha', 'edit_reason', 'rename A');
    b := pg_temp.phone_row('parcels', p) || jsonb_build_object('name', 'South Beta', 'edit_reason', 'rename B');
    if ord = 1 then ra := pg_temp.push('parcels', 'update', a); rb := pg_temp.push('parcels', 'update', b);   -- B arrives second
    else rb := pg_temp.push('parcels', 'update', b); ra := pg_temp.push('parcels', 'update', a); end if;      -- A arrives second
    select name into fin from parcels where id = p;
    if ra->>'status' = 'applied' and rb->>'status' = 'applied' then lost := lost || format(' [order %s: both told «applied», server keeps only «%s»]', ord, fin); end if;
    if (case when ord = 1 then rb else ra end)->>'status' = 'rejected' and fin <> (case when ord = 1 then 'South Alpha' else 'South Beta' end) then lost := lost || format(' [order %s: the refused write still changed the row]', ord); end if;
  end loop;
  if lost <> '' then raise exception 'EV38-FAIL D-02 the same field got two values and nobody was told:%', lost; end if;
  raise notice 'EV38-PASS D-02';
end $$;

-- D-03: A archives the field; B, stale, re-sends the row it still holds (not archived). The archive must not be undone silently.
do $$
declare p uuid; a jsonb; b jsonb; ra jsonb; rb jsonb; gone timestamptz;
begin
  p := pg_temp.new_parcel('East', '2.0');
  a := pg_temp.phone_row('parcels', p) || jsonb_build_object('deleted_at', '2026-12-02T08:30:00Z');
  b := pg_temp.phone_row('parcels', p);                                   -- B only re-sends what it has (no edit of its own)
  ra := pg_temp.push('parcels', 'update', a); rb := pg_temp.push('parcels', 'update', b);
  select deleted_at into gone from parcels where id = p;
  if ra->>'status' <> 'applied' then raise exception 'setup: the archive was not applied: %', ra; end if;
  if gone is null and rb->>'status' = 'applied' then raise exception 'EV38-FAIL D-03 a stale row brought an archived field back (server says «applied»)'; end if;
  raise notice 'EV38-PASS D-03';
end $$;

-- D-03w: the same on the roster. PR #922 (0043) makes an archive end a worker's farm access; a stale phone that un-archives her roster row would then re-open it (#922 «known limits»). Same root, same fix.
do $$
declare w uuid := gen_random_uuid(); a jsonb; b jsonb; ra jsonb; rb jsonb; gone timestamptz; r jsonb;
begin
  r := pg_temp.push('workers', 'insert', jsonb_build_object('id', w, 'farm_id', '38000000-0000-4000-8000-000000000001', 'name', 'Roster Person', 'created_at', '2026-11-10T10:00:00.000Z', 'updated_at', '2026-11-10T10:00:00.000Z', 'deleted_at', null, 'device_id', 'd0', 'actor_id', 'a0'));
  if r->>'status' <> 'applied' then raise exception 'setup: roster row not created: %', r; end if;
  a := pg_temp.phone_row('workers', w) || jsonb_build_object('deleted_at', '2026-12-02T08:30:00Z');
  b := pg_temp.phone_row('workers', w);
  ra := pg_temp.push('workers', 'update', a); rb := pg_temp.push('workers', 'update', b);
  select deleted_at into gone from workers where id = w;
  if ra->>'status' <> 'applied' then raise exception 'setup: the roster archive was not applied: %', ra; end if;
  if gone is null and rb->>'status' = 'applied' then raise exception 'EV38-FAIL D-03w a stale row un-archived a roster worker (server says «applied»)'; end if;
  raise notice 'EV38-PASS D-03w';
end $$;

-- D-04: the answer to a harvest was lost and the phone sends it again: ONE harvest. Two different real harvests are two rows. The same op_id with other content is refused, not merged.
do $$
declare p uuid := gen_random_uuid(); pl uuid := gen_random_uuid(); h1 uuid := gen_random_uuid(); h2 uuid := gen_random_uuid(); op1 uuid := gen_random_uuid(); op2 uuid := gen_random_uuid();
        f constant uuid := '38000000-0000-4000-8000-000000000001'; r1 jsonb; r2 jsonb; r3 jsonb; r4 jsonb; n int; crates numeric;
        row1 jsonb; row2 jsonb; cutter uuid := gen_random_uuid();
begin
  p := pg_temp.new_parcel('Harvest field', '1.0');
  r1 := pg_temp.push('plantings', 'insert', jsonb_build_object('id', pl, 'farm_id', f, 'parcel_id', p, 'crop_id', '38000000-0000-4000-8000-0000000000c0', 'area_str', '0.5', 'sown_on', '2026-11-01', 'status', 'growing', 'created_at', '2026-11-10T10:00:00.000Z', 'updated_at', '2026-11-10T10:00:00.000Z', 'deleted_at', null, 'device_id', 'd0', 'actor_id', 'a0'));
  if r1->>'status' <> 'applied' then raise exception 'setup: planting not created: %', r1; end if;
  r1 := pg_temp.push('workers', 'insert', jsonb_build_object('id', cutter, 'farm_id', f, 'name', 'Cutter', 'created_at', '2026-11-10T10:00:00.000Z', 'updated_at', '2026-11-10T10:00:00.000Z', 'deleted_at', null, 'device_id', 'd0', 'actor_id', 'a0'));
  if r1->>'status' <> 'applied' then raise exception 'setup: cutter not created: %', r1; end if;
  row1 := jsonb_build_object('id', h1, 'farm_id', f, 'planting_id', pl, 'cut_by', cutter, 'crates_str', '12', 'harvested_at', '2026-11-20T09:00:00Z', 'created_at', '2026-11-20T09:01:00.000Z', 'device_id', 'dA', 'actor_id', 'aA');
  row2 := jsonb_build_object('id', h2, 'farm_id', f, 'planting_id', pl, 'cut_by', cutter, 'crates_str', '7',  'harvested_at', '2026-11-20T09:05:00Z', 'created_at', '2026-11-20T09:06:00.000Z', 'device_id', 'dB', 'actor_id', 'aB');
  r1 := apply_ops(jsonb_build_array(jsonb_build_object('op_id', op1, 'farm_id', f, 'table', 'job_harvest', 'row_id', h1, 'op', 'insert', 'row', row1, 'device_id', 'dA', 'actor_id', 'aA', 'at', '2026-11-20T09:01:00Z')))->0;
  r2 := apply_ops(jsonb_build_array(jsonb_build_object('op_id', op1, 'farm_id', f, 'table', 'job_harvest', 'row_id', h1, 'op', 'insert', 'row', row1, 'device_id', 'dA', 'actor_id', 'aA', 'at', '2026-11-20T09:01:00Z')))->0;   -- the resend
  r3 := apply_ops(jsonb_build_array(jsonb_build_object('op_id', op2, 'farm_id', f, 'table', 'job_harvest', 'row_id', h2, 'op', 'insert', 'row', row2, 'device_id', 'dB', 'actor_id', 'aB', 'at', '2026-11-20T09:06:00Z')))->0;   -- another phone, a different real harvest
  r4 := apply_ops(jsonb_build_array(jsonb_build_object('op_id', op1, 'farm_id', f, 'table', 'job_harvest', 'row_id', h1, 'op', 'insert', 'row', row1 || '{"crates_str":"99"}', 'device_id', 'dA', 'actor_id', 'aA', 'at', '2026-11-20T09:01:00Z')))->0;   -- same op_id, other content
  if r1->>'status' <> 'applied' then raise exception 'EV38-FAIL D-04 the first harvest was not applied: %', r1; end if;
  if r2->>'status' <> 'duplicate' then raise exception 'EV38-FAIL D-04 a resend was not recognised: %', r2; end if;
  if r3->>'status' <> 'applied' then raise exception 'EV38-FAIL D-04 a second, different harvest was not applied: %', r3; end if;
  if r4->>'status' <> 'rejected' then raise exception 'EV38-FAIL D-04 the same op_id with other content was not refused: %', r4; end if;
  select count(*), sum(j.crates_str) into n, crates from job_harvest j where j.planting_id = pl;
  if n <> 2 or crates <> 19 then raise exception 'EV38-FAIL D-04 expected 2 harvests with 19 crates, found % with %', n, crates; end if;
  raise notice 'EV38-PASS D-04';
end $$;

-- D-05: order and wrong place. An update that arrives before its insert is refused (not «applied»); the same packet twice has one effect; another farm's rows and another account's ops are refused and write nothing.
do $$
declare f1 constant uuid := '38000000-0000-4000-8000-000000000001'; f2 constant uuid := '38000000-0000-4000-8000-000000000002'; p uuid := gen_random_uuid(); op uuid := gen_random_uuid(); pk jsonb; r jsonb; r2 jsonb; n int;
        row_ jsonb;
begin
  row_ := jsonb_build_object('id', p, 'farm_id', f1, 'name', 'Early', 'area_str', '1', 'created_at', '2026-11-10T10:00:00.000Z', 'updated_at', '2026-11-10T10:00:00.000Z', 'deleted_at', null, 'device_id', 'd0', 'actor_id', 'a0', 'edit_reason', 'x');
  r := pg_temp.push('parcels', 'update', row_);
  if r->>'status' <> 'rejected' then raise exception 'EV38-FAIL D-05 an update before its insert was not refused: %', r; end if;
  pk := jsonb_build_array(jsonb_build_object('op_id', op, 'farm_id', f1, 'table', 'parcels', 'row_id', p, 'op', 'insert', 'row', row_ - 'edit_reason', 'device_id', 'd0', 'actor_id', 'a0', 'at', '2026-11-10T10:00:00Z'));
  r := apply_ops(pk || pk);                                                  -- the same packet twice in one call
  if r->0->>'status' not in ('applied', 'duplicate') or r->1->>'status' not in ('applied', 'duplicate') then raise exception 'EV38-FAIL D-05 the same op twice in one packet: %', r; end if;
  r := apply_ops(pk);                                                        -- and again later
  if r->0->>'status' <> 'duplicate' then raise exception 'EV38-FAIL D-05 a later repeat was not a duplicate: %', r; end if;
  select count(*) into n from parcels where id = p; if n <> 1 then raise exception 'EV38-FAIL D-05 the packet repeated made % rows', n; end if;
  -- the op names the other farm (this account is not a member there) / the row names a different farm than the op
  r := pg_temp.push('parcels', 'insert', jsonb_build_object('id', gen_random_uuid(), 'farm_id', f2, 'name', 'Wrong farm', 'area_str', '1', 'device_id', 'd0', 'actor_id', 'a0'), f2);
  r2 := pg_temp.push('parcels', 'insert', jsonb_build_object('id', gen_random_uuid(), 'farm_id', f2, 'name', 'Mixed farm', 'area_str', '1', 'device_id', 'd0', 'actor_id', 'a0'), f1);
  select count(*) into n from parcels where name in ('Wrong farm', 'Mixed farm');
  if r->>'status' <> 'rejected' or r2->>'status' <> 'rejected' or n <> 0 then raise exception 'EV38-FAIL D-05 a write to another farm was accepted (% / % / % rows)', r->>'status', r2->>'status', n; end if;
  raise notice 'EV38-PASS D-05';
end $$;

-- D-06: a worker whose access was ended while ops were still queued on her phone: the server refuses them, writes nothing and does not record them as applied.
-- (A worker's harvest is used: a worker cannot read observations, so apply_ops refuses her observation pushes even while she is active - found on the way, not part of this item.)
reset role; set test.uid = '';
insert into parcels(id, farm_id, name, area_str) values ('38000000-0000-4000-8000-0000000000e1', '38000000-0000-4000-8000-000000000001', 'D-06 field', 1);
insert into plantings(id, farm_id, parcel_id, crop_id, area_str, sown_on, status) values ('38000000-0000-4000-8000-0000000000e2', '38000000-0000-4000-8000-000000000001', '38000000-0000-4000-8000-0000000000e1', '38000000-0000-4000-8000-0000000000c0', 0.5, '2026-11-01', 'growing');
insert into workers(id, farm_id, name, user_id) values ('38000000-0000-4000-8000-0000000000d1', '38000000-0000-4000-8000-000000000001', 'Worker 38', '38000000-0000-4000-8000-0000000000b1');
set role authenticated; set test.uid = '38000000-0000-4000-8000-0000000000b1';
create function pg_temp.harvest_op(hid uuid, opid uuid, crates text) returns jsonb language sql as $f$
  select jsonb_build_array(jsonb_build_object('op_id', opid, 'farm_id', '38000000-0000-4000-8000-000000000001', 'table', 'job_harvest', 'row_id', hid, 'op', 'insert', 'device_id', 'w', 'actor_id', 'a', 'at', now(),
    'row', jsonb_build_object('id', hid, 'farm_id', '38000000-0000-4000-8000-000000000001', 'planting_id', '38000000-0000-4000-8000-0000000000e2', 'cut_by', '38000000-0000-4000-8000-0000000000d1', 'crates_str', crates, 'harvested_at', now(), 'created_at', now(), 'device_id', 'w', 'actor_id', 'a'))) $f$;
do $$
declare r jsonb;
begin
  r := apply_ops(pg_temp.harvest_op(gen_random_uuid(), gen_random_uuid(), '3'))->0;
  if r->>'status' <> 'applied' then raise exception 'setup: the active worker could not push a harvest: %', r; end if;
end $$;
reset role; set test.uid = ''; update farm_members set active = false where farm_id = '38000000-0000-4000-8000-000000000001' and user_id = '38000000-0000-4000-8000-0000000000b1';
set role authenticated; set test.uid = '38000000-0000-4000-8000-0000000000b1';
do $$
declare hid uuid := gen_random_uuid(); opid uuid := gen_random_uuid(); r jsonb; n int; recorded int;
begin
  r := apply_ops(pg_temp.harvest_op(hid, opid, '4'))->0;
  reset role; select count(*) into n from job_harvest where id = hid; select count(*) into recorded from applied_ops where op_id = opid;
  if r->>'status' <> 'rejected' or n <> 0 or recorded <> 0 then raise exception 'EV38-FAIL D-06 a worker whose access ended: status %, % rows written, % recorded as applied', r->>'status', n, recorded; end if;
  raise notice 'EV38-PASS D-06';
end $$;
reset role;
