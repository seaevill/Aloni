-- ev-38 / 0044: an op that the PRE-0044 server already applied (hash stored by 0012: sha256(o::text), `base` INCLUDED) must still be recognised as `duplicate` when the phone re-sends it AFTER 0044 is applied.
-- Driven by supabase/tests/ev38_legacy_hash.sh in two phases on one throwaway database: `-v phase=before` (-v phase_before=on -v phase_after=off) runs with migrations < 0044, `phase=after` once 0044 is on top. Real `authenticated` owner and worker, real apply_ops.
-- Failure lines start with LEGACY-FAIL. Fictional data only.
\set ON_ERROR_STOP on
\if :{?phase}
\else
  \echo 'LEGACY-FAIL: pass -v phase=before or -v phase=after'
  \quit
\endif
reset role; set test.uid = '';

\if :phase_before
create table ev38_sent (name text primary key, op jsonb not null, answer jsonb);
grant select, insert on ev38_sent to authenticated;
insert into auth.users(id, email) values ('38100000-0000-4000-8000-0000000000a1', 'owner38l@example.test'), ('38100000-0000-4000-8000-0000000000b1', 'worker38l@example.test');
insert into farms(id, name) values ('38100000-0000-4000-8000-000000000001', 'ev38 legacy farm');
insert into farm_members(farm_id, user_id, role) values ('38100000-0000-4000-8000-000000000001', '38100000-0000-4000-8000-0000000000a1', 'owner'), ('38100000-0000-4000-8000-000000000001', '38100000-0000-4000-8000-0000000000b1', 'worker');
insert into crops(id, farm_id, slug, name_el) values ('38100000-0000-4000-8000-0000000000c0', '38100000-0000-4000-8000-000000000001', 'ev38l-crop', 'ev38l');
insert into parcels(id, farm_id, name, area_str) values ('38100000-0000-4000-8000-0000000000e1', '38100000-0000-4000-8000-000000000001', 'Legacy field', 1);
insert into plantings(id, farm_id, parcel_id, crop_id, area_str, sown_on, status) values ('38100000-0000-4000-8000-0000000000e2', '38100000-0000-4000-8000-000000000001', '38100000-0000-4000-8000-0000000000e1', '38100000-0000-4000-8000-0000000000c0', 0.5, '2026-11-01', 'growing');
insert into workers(id, farm_id, name, user_id) values ('38100000-0000-4000-8000-0000000000d1', '38100000-0000-4000-8000-000000000001', 'Worker 38l', '38100000-0000-4000-8000-0000000000b1');

-- O1: the owner's phone (already carrying PR C) updates the parcel and names `base`. The old server ignores `base` but hashes it (0012: h := sha256(o::text)).
set role authenticated; set test.uid = '38100000-0000-4000-8000-0000000000a1';
do $$
declare f constant uuid := '38100000-0000-4000-8000-000000000001'; p constant uuid := '38100000-0000-4000-8000-0000000000e1'; row_ jsonb; o1 jsonb; o2 jsonb; w1 jsonb; r jsonb;
begin
  reset role; select to_jsonb(t) - array['server_seq','sync_xid','hash','prev_hash','chain_no','created_by','received_at','assigned_to','done_by'] into row_ from parcels t where id = p;
  set role authenticated;
  o1 := jsonb_build_object('op_id', gen_random_uuid(), 'farm_id', f, 'table', 'parcels', 'row_id', p, 'op', 'update', 'base', (select server_seq from parcels where id = p), 'device_id', 'dO', 'actor_id', 'aO', 'at', '2026-12-02T08:00:00Z',
    'row', row_ || jsonb_build_object('name', 'Legacy renamed', 'edit_reason', 'rename'));
  r := apply_ops(jsonb_build_array(o1))->0;
  if r->>'status' <> 'applied' then raise exception 'LEGACY-FAIL setup: O1 (update with base) was not applied before 0044: %', r; end if;
  insert into ev38_sent values ('O1', o1, r);
  -- O2: no `base` at all (a phone from before PR C): hash is identical under both rules
  o2 := jsonb_build_object('op_id', gen_random_uuid(), 'farm_id', f, 'table', 'parcels', 'row_id', p, 'op', 'update', 'device_id', 'dO', 'actor_id', 'aO', 'at', '2026-12-02T08:01:00Z',
    'row', (select to_jsonb(t) - array['server_seq','sync_xid','hash','prev_hash','chain_no','created_by','received_at','assigned_to','done_by'] from parcels t where id = p) || jsonb_build_object('name', 'Legacy renamed twice', 'edit_reason', 'rename again'));
  r := apply_ops(jsonb_build_array(o2))->0;
  if r->>'status' <> 'applied' then raise exception 'LEGACY-FAIL setup: O2 (update without base) was not applied before 0044: %', r; end if;
  insert into ev38_sent values ('O2', o2, r);
end $$;

-- W1: the worker's phone sends a harvest that carries `base` too
set role authenticated; set test.uid = '38100000-0000-4000-8000-0000000000b1';
do $$
declare w1 jsonb; r jsonb; hid uuid := gen_random_uuid();
begin
  w1 := jsonb_build_object('op_id', gen_random_uuid(), 'farm_id', '38100000-0000-4000-8000-000000000001', 'table', 'job_harvest', 'row_id', hid, 'op', 'insert', 'base', 5, 'device_id', 'w', 'actor_id', 'a', 'at', '2026-12-02T08:02:00Z',
    'row', jsonb_build_object('id', hid, 'farm_id', '38100000-0000-4000-8000-000000000001', 'planting_id', '38100000-0000-4000-8000-0000000000e2', 'cut_by', '38100000-0000-4000-8000-0000000000d1', 'crates_str', '3', 'harvested_at', '2026-12-02T08:00:00Z', 'created_at', '2026-12-02T08:02:00.000Z', 'device_id', 'w', 'actor_id', 'a'));
  r := apply_ops(jsonb_build_array(w1))->0;
  if r->>'status' <> 'applied' then raise exception 'LEGACY-FAIL setup: W1 (worker harvest with base) was not applied before 0044: %', r; end if;
  insert into ev38_sent values ('W1', w1, r);
end $$;
reset role; set test.uid = '';
\endif

\if :phase_after
-- the phone re-sends EXACTLY the op it sent before (the answer was lost), now against the 0044 server. The owner and the worker run in separate calls (`-v who_owner=on|off`, `-v who_worker=on|off`) so one failure cannot hide the other.
\if :who_owner
set role authenticated; set test.uid = '38100000-0000-4000-8000-0000000000a1';
do $$
declare s record; r jsonb; n int; nm text; hv int;
begin
  for s in select name, op from ev38_sent where name in ('O1', 'O2') order by name loop
    r := apply_ops(jsonb_build_array(s.op))->0;
    if r->>'status' is distinct from 'duplicate' then raise exception 'LEGACY-FAIL % re-sent after 0044 is not recognised as already applied: %', s.name, r; end if;
    if not r ? 'seq' or jsonb_typeof(r->'seq') <> 'null' then raise exception 'LEGACY-FAIL % was applied before 0044 (no stored seq): the duplicate must answer seq null, not a guess: %', s.name, r; end if;
  end loop;
  select name into nm from parcels where id = '38100000-0000-4000-8000-0000000000e1';
  if nm <> 'Legacy renamed twice' then raise exception 'LEGACY-FAIL the re-sent ops changed the row: «%»', nm; end if;
  -- guard against over-widening: the same op_id with OTHER content is still refused (never silently «duplicate»)
  select op || jsonb_build_object('row', (op->'row') || jsonb_build_object('name', 'Tampered')) into r from ev38_sent where name = 'O1';
  r := apply_ops(jsonb_build_array(r))->0;
  if r->>'status' <> 'rejected' or r->>'code' <> '23505' then raise exception 'LEGACY-FAIL the same op_id with other content must be refused (23505): %', r; end if;
  raise notice 'LEGACY-PASS owner';
end $$;
\endif
\if :who_worker
set role authenticated; set test.uid = '38100000-0000-4000-8000-0000000000b1';
do $$
declare r jsonb; n int;
begin
  r := apply_ops(jsonb_build_array((select op from ev38_sent where name = 'W1')))->0;
  if r->>'status' is distinct from 'duplicate' then raise exception 'LEGACY-FAIL W1 (worker) re-sent after 0044 is not recognised as already applied: %', r; end if;
  if not r ? 'seq' or jsonb_typeof(r->'seq') <> 'null' then raise exception 'LEGACY-FAIL W1 was applied before 0044: the duplicate must answer seq null: %', r; end if;
  reset role; select count(*) into n from job_harvest where farm_id = '38100000-0000-4000-8000-000000000001';
  if n <> 1 then raise exception 'LEGACY-FAIL the worker''s harvest exists % times (want 1)', n; end if;
  raise notice 'LEGACY-PASS worker';
end $$;
\endif
reset role; set test.uid = '';
\endif
