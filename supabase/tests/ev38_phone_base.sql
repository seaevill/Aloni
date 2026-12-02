-- ev-38 PR C (compat): the phone now puts `base` on an UPDATE op. This runs the exact phone payload through the real push RPC (apply_ops) as an owner, on whatever apply_one this tree has:
--  * the server as it is today (0012/0042, no `base` handling): the extra key is ignored, the op is `applied`, a resend of the same bytes is `duplicate`, no refusal and no error;
--  * after 0044 (row-version check): a CURRENT base is accepted, and a resend with another base is still `duplicate` (base is outside the hash).
-- Only the stale-base assertion differs (ignored before 0044, refused after it); it is checked on the side that has it. Output: one `EV38C-PASS` notice or an error.
\set ON_ERROR_STOP on
reset role; set test.uid = '';
insert into auth.users(id, email) values ('38c00000-0000-4000-8000-0000000000a1', 'owner38c@example.test');
insert into farms(id, name) values ('38c00000-0000-4000-8000-000000000001', 'ev38c farm');
insert into farm_members(farm_id, user_id, role) values ('38c00000-0000-4000-8000-000000000001', '38c00000-0000-4000-8000-0000000000a1', 'owner');
set role authenticated; set test.uid = '38c00000-0000-4000-8000-0000000000a1';
do $$
declare f constant uuid := '38c00000-0000-4000-8000-000000000001'; p uuid := gen_random_uuid(); op1 uuid := gen_random_uuid(); op2 uuid := gen_random_uuid(); op3 uuid := gen_random_uuid();
  v bigint; r jsonb; row_ jsonb; wire jsonb; has_check boolean := position('conflict:' in pg_get_functiondef('apply_one(jsonb)'::regprocedure)) > 0;
begin
  row_ := jsonb_build_object('id', p, 'farm_id', f, 'name', 'North', 'area_str', '0.5', 'created_at', '2026-11-10T10:00:00.000Z', 'updated_at', '2026-11-10T10:00:00.000Z', 'deleted_at', null, 'device_id', 'd0', 'actor_id', 'a0');
  r := apply_ops(jsonb_build_array(jsonb_build_object('op_id', gen_random_uuid(), 'farm_id', f, 'table', 'parcels', 'row_id', p, 'op', 'insert', 'row', row_, 'device_id', 'd', 'actor_id', 'a', 'at', '2026-12-02T08:00:00Z')))->0;
  if r->>'status' <> 'applied' then raise exception 'EV38C-FAIL setup %', r; end if;
  select server_seq into v from parcels where id = p;
  -- the phone's update op, byte for byte as toWire builds it, with the version it last saw
  wire := jsonb_build_object('op_id', op1, 'farm_id', f, 'table', 'parcels', 'row_id', p, 'op', 'update', 'row', row_ || '{"name":"North field","edit_reason":"rename"}', 'device_id', 'd', 'actor_id', 'a', 'at', '2026-12-02T08:30:00Z', 'base', v);
  r := apply_ops(jsonb_build_array(wire))->0;
  if r->>'status' <> 'applied' or (select name from parcels where id = p) <> 'North field' then raise exception 'EV38C-FAIL a current base was not applied: %', r; end if;
  r := apply_ops(jsonb_build_array(wire))->0;                                                         -- the phone lost the answer and sends the same op again
  if r->>'status' <> 'duplicate' then raise exception 'EV38C-FAIL the resend of an op with base is not a duplicate: %', r; end if;
  if has_check then                                                                                   -- 0044: base is outside the hash, so another base on a resend is still the same op
    r := apply_ops(jsonb_build_array(wire || '{"base": 1}'))->0;
    if r->>'status' <> 'duplicate' then raise exception 'EV38C-FAIL (0044) a resend with another base is not a duplicate: %', r; end if;
  end if;
  -- a stale base: before 0044 the server does not look at it (as today: whole-row last writer), after 0044 it refuses
  r := apply_ops(jsonb_build_array(jsonb_build_object('op_id', op2, 'farm_id', f, 'table', 'parcels', 'row_id', p, 'op', 'update', 'row', row_ || '{"name":"Stale","edit_reason":"x"}', 'device_id', 'd', 'actor_id', 'a', 'at', '2026-12-02T08:40:00Z', 'base', v - 1)))->0;
  if has_check then
    if r->>'status' <> 'rejected' or r->>'code' <> '40001' then raise exception 'EV38C-FAIL (0044) a stale base was not refused: %', r; end if;
  elsif r->>'status' <> 'applied' or r ? 'code' then raise exception 'EV38C-FAIL the server before 0044 reacted to a stale base: %', r;
  end if;
  -- an op without base is exactly what it was
  r := apply_ops(jsonb_build_array(jsonb_build_object('op_id', op3, 'farm_id', f, 'table', 'parcels', 'row_id', p, 'op', 'update', 'row', row_ || '{"name":"No base","edit_reason":"y"}', 'device_id', 'd', 'actor_id', 'a', 'at', '2026-12-02T08:50:00Z')))->0;
  if r->>'status' <> 'applied' then raise exception 'EV38C-FAIL an op without base: %', r; end if;
  raise notice 'EV38C-PASS (apply_one has the 0044 check: %)', has_check;
end $$;
