-- ev-38 (P0, second audit 04_P0): two phones change the same record while offline. Each scenario calls the REAL push RPC (apply_ops) with the FULL stale rows two phones would send, as the
-- real `authenticated` role (an owner, and for D-06 a worker). Nothing here invents a design: a scenario passes when NO CHANGE IS LOST SILENTLY, i.e. every change of a phone is either on the server
-- afterwards or its op was answered `rejected` (the phone then keeps it and shows it as refused, never as sent). Fictional data only, in its own farm.
--
-- Output contract (read by supabase/tests/ev38.sh): one `EV38-PASS <id>` notice or one `EV38-FAIL <id> ...` error per scenario. Scenarios are independent (each in its own transaction).
-- D-01 different fields · D-02 same field · D-03 archive undone by a stale row (parcel) · D-03w the same on a roster worker (root shared with PR #922 S-01) · D-04 resend / two real harvests · D-05 order, replay, wrong farm
-- D-06 worker whose access ended · D-08 refusal leaves no trace, redo, resend, no self-conflict · D-09 group · D-10 legacy phone without base (known limit) · (D-07 backup/restore: app/tests/unit/backup-sync.test.ts, supabase/tests/restore.sh)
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
create function pg_temp.push(tbl text, op text, row_ jsonb, farm uuid default '38000000-0000-4000-8000-000000000001', base bigint default null) returns jsonb language sql as $f$
  select apply_ops(jsonb_build_array(jsonb_build_object('op_id', gen_random_uuid(), 'farm_id', farm, 'table', tbl, 'row_id', row_->>'id', 'op', op, 'row', row_, 'device_id', 'dev', 'actor_id', 'act', 'at', '2026-12-02T08:00:00Z')
    || case when base is null then '{}'::jsonb else jsonb_build_object('base', base) end))->0 $f$;
-- the version a phone was handed with the row at its last pull (what a phone that sends `base` puts on the op)
create function pg_temp.seen(tbl text, rid uuid) returns bigint language plpgsql as $f$
declare v bigint;
begin execute format('select server_seq from %I where id = $1', tbl) into v using rid; return v; end $f$;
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
declare p uuid; a jsonb; b jsonb; ra jsonb; rb jsonb; fin record; lost text := ''; ord int; v bigint;
begin
  for ord in 1..2 loop
    p := pg_temp.new_parcel('North', '0.5'); v := pg_temp.seen('parcels', p);
    a := pg_temp.phone_row('parcels', p) || jsonb_build_object('name', 'North field', 'edit_reason', 'rename', 'updated_at', '2026-12-02T08:30:00Z');
    b := pg_temp.phone_row('parcels', p) || jsonb_build_object('area_str', '0.8', 'edit_reason', 'area', 'updated_at', '2026-12-02T08:40:00Z');
    if ord = 1 then rb := pg_temp.push('parcels', 'update', b, base => v); ra := pg_temp.push('parcels', 'update', a, base => v);
    else ra := pg_temp.push('parcels', 'update', a, base => v); rb := pg_temp.push('parcels', 'update', b, base => v); end if;
    select name, area_str into fin from parcels where id = p;
    if ra->>'status' = 'applied' and fin.name <> 'North field' then lost := lost || format(' [order %s: A''s name lost, A told «applied»]', ord); end if;
    if rb->>'status' = 'applied' and fin.area_str <> 0.8 then lost := lost || format(' [order %s: B''s area lost, B told «applied»]', ord); end if;
  end loop;
  if lost <> '' then raise exception 'EV38-FAIL D-01 a change was lost silently:%', lost; end if;
  raise notice 'EV38-PASS D-01';
end $$;

-- D-02: both change the SAME field to different values. Never two silent «applied» answers where the second erased the first.
do $$
declare p uuid; a jsonb; b jsonb; ra jsonb; rb jsonb; fin text; lost text := ''; ord int; v bigint;
begin
  for ord in 1..2 loop
    p := pg_temp.new_parcel('South', '1.0'); v := pg_temp.seen('parcels', p);
    a := pg_temp.phone_row('parcels', p) || jsonb_build_object('name', 'South Alpha', 'edit_reason', 'rename A');
    b := pg_temp.phone_row('parcels', p) || jsonb_build_object('name', 'South Beta', 'edit_reason', 'rename B');
    if ord = 1 then ra := pg_temp.push('parcels', 'update', a, base => v); rb := pg_temp.push('parcels', 'update', b, base => v);   -- B arrives second
    else rb := pg_temp.push('parcels', 'update', b, base => v); ra := pg_temp.push('parcels', 'update', a, base => v); end if;      -- A arrives second
    select name into fin from parcels where id = p;
    if ra->>'status' = 'applied' and rb->>'status' = 'applied' then lost := lost || format(' [order %s: both told «applied», server keeps only «%s»]', ord, fin); end if;
    if (case when ord = 1 then rb else ra end)->>'status' = 'rejected' and fin <> (case when ord = 1 then 'South Alpha' else 'South Beta' end) then lost := lost || format(' [order %s: the refused write still changed the row]', ord); end if;
  end loop;
  if lost <> '' then raise exception 'EV38-FAIL D-02 the same field got two values and nobody was told:%', lost; end if;
  raise notice 'EV38-PASS D-02';
end $$;

-- D-03: A archives the field; B, stale, re-sends the row it still holds (not archived). The archive must not be undone silently.
do $$
declare p uuid; a jsonb; b jsonb; ra jsonb; rb jsonb; gone timestamptz; v bigint;
begin
  p := pg_temp.new_parcel('East', '2.0'); v := pg_temp.seen('parcels', p);
  a := pg_temp.phone_row('parcels', p) || jsonb_build_object('deleted_at', '2026-12-02T08:30:00Z');
  b := pg_temp.phone_row('parcels', p);                                   -- B only re-sends what it has (no edit of its own)
  ra := pg_temp.push('parcels', 'update', a, base => v); rb := pg_temp.push('parcels', 'update', b, base => v);
  select deleted_at into gone from parcels where id = p;
  if ra->>'status' <> 'applied' then raise exception 'setup: the archive was not applied: %', ra; end if;
  if gone is null and rb->>'status' = 'applied' then raise exception 'EV38-FAIL D-03 a stale row brought an archived field back (server says «applied»)'; end if;
  raise notice 'EV38-PASS D-03';
end $$;

-- D-03w: the same on the roster. PR #922 (0043) makes an archive end a worker's farm access; a stale phone that un-archives her roster row would then re-open it (#922 «known limits»). Same root, same fix.
do $$
declare w uuid := gen_random_uuid(); a jsonb; b jsonb; ra jsonb; rb jsonb; gone timestamptz; r jsonb; v bigint;
begin
  r := pg_temp.push('workers', 'insert', jsonb_build_object('id', w, 'farm_id', '38000000-0000-4000-8000-000000000001', 'name', 'Roster Person', 'created_at', '2026-11-10T10:00:00.000Z', 'updated_at', '2026-11-10T10:00:00.000Z', 'deleted_at', null, 'device_id', 'd0', 'actor_id', 'a0'));
  if r->>'status' <> 'applied' then raise exception 'setup: roster row not created: %', r; end if;
  v := pg_temp.seen('workers', w);
  a := pg_temp.phone_row('workers', w) || jsonb_build_object('deleted_at', '2026-12-02T08:30:00Z');
  b := pg_temp.phone_row('workers', w);
  ra := pg_temp.push('workers', 'update', a, base => v); rb := pg_temp.push('workers', 'update', b, base => v);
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

-- D-08 (the fix's own contract): a refused write leaves no trace and can be redone; a resend of an applied op is a duplicate, never a conflict; a phone does not conflict with itself.
do $$
declare p uuid; v0 bigint; v1 bigint; a jsonb; b jsonb; ra jsonb; rb jsonb; rb2 jsonb; rdup jsonb; fn text; fa numeric; hist int; opb uuid := gen_random_uuid(); opa uuid := gen_random_uuid(); n int;
        f constant uuid := '38000000-0000-4000-8000-000000000001';
begin
  p := pg_temp.new_parcel('West', '3.0'); v0 := pg_temp.seen('parcels', p);
  a := pg_temp.phone_row('parcels', p) || jsonb_build_object('name', 'West A', 'edit_reason', 'rename');
  b := pg_temp.phone_row('parcels', p) || jsonb_build_object('area_str', '3.5', 'edit_reason', 'area');
  ra := apply_ops(jsonb_build_array(jsonb_build_object('op_id', opa, 'farm_id', f, 'table', 'parcels', 'row_id', p, 'op', 'update', 'row', a, 'base', v0, 'device_id', 'dA', 'actor_id', 'aA', 'at', '2026-12-02T08:00:00Z')))->0;
  if ra->>'status' <> 'applied' or (ra->>'seq')::bigint is distinct from pg_temp.seen('parcels', p) then raise exception 'EV38-FAIL D-08 an applied op must answer with the row''s new version: % (row now at %)', ra, pg_temp.seen('parcels', p); end if;
  v1 := (ra->>'seq')::bigint;
  rb := apply_ops(jsonb_build_array(jsonb_build_object('op_id', opb, 'farm_id', f, 'table', 'parcels', 'row_id', p, 'op', 'update', 'row', b, 'base', v0, 'device_id', 'dB', 'actor_id', 'aB', 'at', '2026-12-02T08:05:00Z')))->0;
  if rb->>'status' <> 'rejected' or rb->>'code' <> '40001' or rb->>'reason' not like 'conflict:%' then raise exception 'EV38-FAIL D-08 the stale write was not refused as a conflict: %', rb; end if;
  select name, area_str, jsonb_array_length(edits) into fn, fa, hist from parcels where id = p;
  select count(*) into n from applied_ops where op_id = opb;
  if fn <> 'West A' or fa <> 3.0 or hist <> 1 or n <> 0 then raise exception 'EV38-FAIL D-08 the refused write left a trace: name %, area %, % history entries, % recorded', fn, fa, hist, n; end if;
  -- B (after seeing the new version) redoes its change on top of it: now it applies, and the history holds both changes
  rb2 := pg_temp.push('parcels', 'update', pg_temp.phone_row('parcels', p) || jsonb_build_object('area_str', '3.5', 'edit_reason', 'area'), base => v1);
  select name, area_str, jsonb_array_length(edits) into fn, fa, hist from parcels where id = p;
  if rb2->>'status' <> 'applied' or fn <> 'West A' or fa <> 3.5 or hist <> 2 then raise exception 'EV38-FAIL D-08 the redone change did not apply on top: % / % / % / %', rb2, fn, fa, hist; end if;
  -- A's op arrives AGAIN (the answer was lost) although the row has moved on twice: a duplicate, not a conflict
  rdup := apply_ops(jsonb_build_array(jsonb_build_object('op_id', opa, 'farm_id', f, 'table', 'parcels', 'row_id', p, 'op', 'update', 'row', a, 'base', v0, 'device_id', 'dA', 'actor_id', 'aA', 'at', '2026-12-02T08:00:00Z')))->0;
  if rdup->>'status' <> 'duplicate' or rdup->>'seq' is distinct from ra->>'seq' then raise exception 'EV38-FAIL D-08 a resend of an applied op must answer duplicate with the seq that op produced (not the row''s current one): % (first answer %)', rdup, ra; end if;
  -- the same phone, next op of the same row: it names the version its own last op produced (not the one it started from)
  rb := pg_temp.push('parcels', 'update', pg_temp.phone_row('parcels', p) || jsonb_build_object('name', 'West A2', 'edit_reason', 'again'), base => (rb2->>'seq')::bigint);
  if rb->>'status' <> 'applied' then raise exception 'EV38-FAIL D-08 a phone conflicted with itself: %', rb; end if;
  raise notice 'EV38-PASS D-08';
end $$;

-- D-09: a refusal inside a group takes the whole group back (a spray with its stock movement and job are one phone transaction); the sibling is not half-applied.
do $$
declare p1 uuid; p2 uuid; v1 bigint; v2 bigint; stale bigint; g uuid := gen_random_uuid(); r jsonb; fin text; f constant uuid := '38000000-0000-4000-8000-000000000001';
begin
  p1 := pg_temp.new_parcel('G1', '1'); p2 := pg_temp.new_parcel('G2', '1'); v1 := pg_temp.seen('parcels', p1); v2 := pg_temp.seen('parcels', p2);
  perform pg_temp.push('parcels', 'update', pg_temp.phone_row('parcels', p1) || jsonb_build_object('name', 'G1 other phone', 'edit_reason', 'x'), base => v1);   -- another phone moved p1 on
  r := apply_ops(jsonb_build_array(
    jsonb_build_object('op_id', gen_random_uuid(), 'farm_id', f, 'table', 'parcels', 'row_id', p2, 'op', 'update', 'group_id', g, 'group_size', 2, 'base', v2, 'device_id', 'd', 'actor_id', 'a', 'at', '2026-12-02T08:00:00Z',
      'row', pg_temp.phone_row('parcels', p2) || jsonb_build_object('name', 'G2 renamed', 'edit_reason', 'x')),
    jsonb_build_object('op_id', gen_random_uuid(), 'farm_id', f, 'table', 'parcels', 'row_id', p1, 'op', 'update', 'group_id', g, 'group_size', 2, 'base', v1, 'device_id', 'd', 'actor_id', 'a', 'at', '2026-12-02T08:00:00Z',
      'row', pg_temp.phone_row('parcels', p1) || jsonb_build_object('name', 'G1 stale', 'edit_reason', 'x'))));
  select name into fin from parcels where id = p2;
  if r->0->>'status' <> 'rejected' or r->1->>'status' <> 'rejected' or fin <> 'G2' then raise exception 'EV38-FAIL D-09 a refusal inside a group did not take the group back: %, G2 is «%»', r, fin; end if;
  raise notice 'EV38-PASS D-09';
end $$;

-- D-10: a phone from before this change sends no `base`: the old behaviour (the write is applied). A KNOWN LIMIT, pinned so that making `base` mandatory later is a decision, not an accident.
do $$
declare p uuid; r jsonb; fin text;
begin
  p := pg_temp.new_parcel('Legacy', '1');
  perform pg_temp.push('parcels', 'update', pg_temp.phone_row('parcels', p) || jsonb_build_object('name', 'Legacy moved', 'edit_reason', 'x'), base => pg_temp.seen('parcels', p));
  r := pg_temp.push('parcels', 'update', pg_temp.phone_row('parcels', p) || jsonb_build_object('name', 'Legacy no base', 'edit_reason', 'y'));
  select name into fin from parcels where id = p;
  if r->>'status' <> 'applied' or fin <> 'Legacy no base' then raise exception 'EV38-FAIL D-10 an op without base no longer applies: % / %', r, fin; end if;
  raise notice 'EV38-PASS D-10';
end $$;

-- D-11: the answer to A's applied update is lost. A re-sends it: `duplicate` WITH the version A's op produced (not the row's current one). B then changes the row. A's next edit, based on that version, is refused (never a silent overwrite).
do $$
declare p uuid; v0 bigint; f constant uuid := '38000000-0000-4000-8000-000000000001'; opa uuid := gen_random_uuid(); a jsonb; ra jsonb; rdup jsonb; rb jsonb; r2 jsonb; fa numeric;
begin
  p := pg_temp.new_parcel('Lost answer', '0.9'); v0 := pg_temp.seen('parcels', p);
  a := jsonb_build_object('op_id', opa, 'farm_id', f, 'table', 'parcels', 'row_id', p, 'op', 'update', 'base', v0, 'device_id', 'dA', 'actor_id', 'aA', 'at', '2026-12-02T08:00:00Z', 'row', pg_temp.phone_row('parcels', p) || jsonb_build_object('name', 'Lost answer A', 'edit_reason', 'rename'));
  ra := apply_ops(jsonb_build_array(a))->0;                                   -- applied; the phone never hears the answer
  if ra->>'status' <> 'applied' then raise exception 'setup: A was not applied: %', ra; end if;
  rb := pg_temp.push('parcels', 'update', pg_temp.phone_row('parcels', p) || jsonb_build_object('area_str', '0.5', 'edit_reason', 'area'), base => (ra->>'seq')::bigint);   -- phone B (it had pulled A's change)
  if rb->>'status' <> 'applied' then raise exception 'setup: B was not applied: %', rb; end if;
  rdup := apply_ops(jsonb_build_array(a))->0;                                  -- A re-sends after B's change
  if rdup->>'status' <> 'duplicate' or not rdup ? 'seq' or rdup->>'seq' is distinct from ra->>'seq' then raise exception 'EV38-FAIL D-11 duplicate must carry the seq the op produced: % (first answer %, row now at %)', rdup, ra, pg_temp.seen('parcels', p); end if;
  r2 := pg_temp.push('parcels', 'update', pg_temp.phone_row('parcels', p) || jsonb_build_object('area_str', '0.7', 'edit_reason', 'A next'), base => (rdup->>'seq')::bigint);
  select area_str into fa from parcels where id = p;
  if r2->>'status' <> 'rejected' or r2->>'code' <> '40001' or fa <> 0.5 then raise exception 'EV38-FAIL D-11 A''s next edit (based on the duplicate''s seq) overwrote B: % / area %', r2, fa; end if;
  raise notice 'EV38-PASS D-11';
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
-- D-11w: a worker's harvest, answer lost, re-sent: duplicate with the seq that insert produced
do $$
declare hid uuid := gen_random_uuid(); ops jsonb := pg_temp.harvest_op(hid, gen_random_uuid(), '2'); r1 jsonb; r2 jsonb; cur bigint;
begin
  r1 := apply_ops(ops)->0; r2 := apply_ops(ops)->0;
  reset role; select server_seq into cur from job_harvest where id = hid; set role authenticated;
  if r1->>'status' <> 'applied' or r2->>'status' <> 'duplicate' or not r2 ? 'seq' or r2->>'seq' is distinct from r1->>'seq' or (r2->>'seq')::bigint <> cur then raise exception 'EV38-FAIL D-11w a worker''s resent harvest: first % / resent % (row at %)', r1, r2, cur; end if;
  raise notice 'EV38-PASS D-11w';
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
