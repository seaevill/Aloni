-- hata-90: a WORKER's observation (παρατήρηση) must reach the server through apply_ops, exactly as the phone sends it. RED on main (0001-0042) and written BEFORE any fix.
-- Cause (to be proven here): apply_one writes an insert op with `insert ... on conflict (id) do nothing` (0012_phone_contract.sql). PostgreSQL then also needs SELECT on the table, and
-- the only SELECT policy of `observations` is owner-only (observations_select, merged by 0019), so every op from a worker is answered `rejected` 42501 and never recorded.
-- The worker must NOT gain any right to READ observations (his own or anybody's): the guards below run FIRST and are green on main; they must stay green after the fix.
-- Real `authenticated` roles. All ids and names are FICTIONAL and unique to this file. Runs last (observations are append-only: nothing here can be cleaned up).
\set ON_ERROR_STOP on
reset role; set test.uid = '';
insert into auth.users(id) values ('90000000-0000-0000-0000-0000000000a1'), ('90000000-0000-0000-0000-0000000000b1'), ('90000000-0000-0000-0000-0000000000b2'), ('90000000-0000-0000-0000-0000000000c1');
insert into farms(id, name) values ('90000000-1111-4111-8111-111111111111', 'hata-90 farm'), ('90000000-2222-4222-8222-222222222222', 'hata-90 other farm');
insert into farm_members(farm_id, user_id, role) values
  ('90000000-1111-4111-8111-111111111111', '90000000-0000-0000-0000-0000000000a1', 'owner'),
  ('90000000-1111-4111-8111-111111111111', '90000000-0000-0000-0000-0000000000b1', 'worker'),
  ('90000000-1111-4111-8111-111111111111', '90000000-0000-0000-0000-0000000000b2', 'worker'),
  ('90000000-2222-4222-8222-222222222222', '90000000-0000-0000-0000-0000000000c1', 'owner');
insert into parcels(id, farm_id, name, area_str) values ('90000000-0000-4000-8000-000000000001', '90000000-1111-4111-8111-111111111111', 'P', '0.5'),
                                                       ('90000000-0000-4000-8000-000000000002', '90000000-2222-4222-8222-222222222222', 'Q', '0.5');
-- an observation of the OWNER (the thing a worker must never be able to see)
set role authenticated; set test.uid = '90000000-0000-0000-0000-0000000000a1';
do $$
declare r jsonb;
begin
  r := apply_ops('[{"op_id":"90000000-0000-4000-8000-00000000a000","farm_id":"90000000-1111-4111-8111-111111111111","table":"observations","row_id":"90000000-0000-4000-8000-0000000000e0","op":"insert","row":{"id":"90000000-0000-4000-8000-0000000000e0","farm_id":"90000000-1111-4111-8111-111111111111","parcel_id":"90000000-0000-4000-8000-000000000001","kind":"pest","observed_at":"2026-12-03T08:00:00.000Z","created_at":"2026-12-03T08:00:00.000Z","actor_id":"owner-actor","note":"owner secret","device_id":"phone-device"},"device_id":"phone-device","actor_id":"phone-actor","at":"2026-12-03T08:00:00.000Z"}]'::jsonb);
  if r->0->>'status' is distinct from 'applied' then raise exception '(hata-90 control) the OWNER''s observation was not applied: %', r; end if;
end $$;

-- GUARDS (green on main, must stay green): the worker reads nothing, writes nowhere else, cannot fake who wrote it
set test.uid = '90000000-0000-0000-0000-0000000000b1';
do $$
declare r jsonb; n int; x uuid;
begin
  select count(*) into n from observations;
  if n <> 0 then raise exception '(hata-90 guard) a worker can READ % observations', n; end if;
  -- another farm: refused
  r := apply_ops('[{"op_id":"90000000-0000-4000-8000-00000000a010","farm_id":"90000000-2222-4222-8222-222222222222","table":"observations","row_id":"90000000-0000-4000-8000-0000000000f1","op":"insert","row":{"id":"90000000-0000-4000-8000-0000000000f1","farm_id":"90000000-2222-4222-8222-222222222222","parcel_id":"90000000-0000-4000-8000-000000000002","kind":"pest","observed_at":"2026-12-03T08:00:00.000Z","created_at":"2026-12-03T08:00:00.000Z","actor_id":"x","device_id":"d"},"device_id":"d","actor_id":"x","at":"2026-12-03T08:00:00.000Z"}]'::jsonb);
  if r->0->>'status' is distinct from 'rejected' then raise exception '(hata-90 guard) a worker wrote an observation into a farm he is not a member of: %', r; end if;
  -- created_by is the server's: a phone that sends it is refused
  r := apply_ops('[{"op_id":"90000000-0000-4000-8000-00000000a011","farm_id":"90000000-1111-4111-8111-111111111111","table":"observations","row_id":"90000000-0000-4000-8000-0000000000f2","op":"insert","row":{"id":"90000000-0000-4000-8000-0000000000f2","farm_id":"90000000-1111-4111-8111-111111111111","parcel_id":"90000000-0000-4000-8000-000000000001","kind":"pest","observed_at":"2026-12-03T08:00:00.000Z","created_at":"2026-12-03T08:00:00.000Z","created_by":"90000000-0000-0000-0000-0000000000a1","actor_id":"x","device_id":"d"},"device_id":"d","actor_id":"x","at":"2026-12-03T08:00:00.000Z"}]'::jsonb);
  if r->0->>'status' is distinct from 'rejected' then raise exception '(hata-90 guard) a worker sent created_by and it was accepted: %', r; end if;
  -- an UPDATE op on the owner's observation (append-only, owner only): refused, and the row is unchanged
  r := apply_ops('[{"op_id":"90000000-0000-4000-8000-00000000a012","farm_id":"90000000-1111-4111-8111-111111111111","table":"observations","row_id":"90000000-0000-4000-8000-0000000000e0","op":"update","row":{"id":"90000000-0000-4000-8000-0000000000e0","farm_id":"90000000-1111-4111-8111-111111111111","parcel_id":"90000000-0000-4000-8000-000000000001","kind":"other","observed_at":"2026-12-03T08:00:00.000Z","created_at":"2026-12-03T08:00:00.000Z","actor_id":"x","note":"CHANGED","device_id":"d"},"device_id":"d","actor_id":"x","at":"2026-12-03T08:00:00.000Z"}]'::jsonb);
  if r->0->>'status' is distinct from 'rejected' then raise exception '(hata-90 guard) a worker changed the owner''s observation: %', r; end if;
  -- no side door: reading through `returning` or `for share` stays closed too
  begin perform 1 from observations for share; raise exception '(hata-90 guard) a worker locked observation rows with for share'; exception when insufficient_privilege then null; end;
  begin insert into observations(id, farm_id, parcel_id, kind, observed_at, created_at) values ('90000000-0000-4000-8000-0000000000f3', '90000000-1111-4111-8111-111111111111', '90000000-0000-4000-8000-000000000001', 'other', now(), now()) returning id into x;
        raise exception '(hata-90 guard) a worker read a row back with returning'; exception when insufficient_privilege then null; end;
end $$;
reset role; set test.uid = '';
do $$
declare n int;
begin
  select count(*) into n from observations where note = 'CHANGED' or id = '90000000-0000-4000-8000-0000000000f1' or id = '90000000-0000-4000-8000-0000000000f2' or id = '90000000-0000-4000-8000-0000000000f3';
  if n <> 0 then raise exception '(hata-90 guard) a refused worker op left % row(s) behind', n; end if;
end $$;

-- THE BUG (red on main): the observation exactly as the phone sends it (app/src/worker/jobs.ts buildObservation + toWire; the same shape as supabase/tests/phone-ops.json)
set role authenticated; set test.uid = '90000000-0000-0000-0000-0000000000b1';
do $$
declare r jsonb; op constant jsonb := '[{"op_id":"90000000-0000-4000-8000-00000000a001","farm_id":"90000000-1111-4111-8111-111111111111","table":"observations","row_id":"90000000-0000-4000-8000-0000000000c1","op":"insert","row":{"id":"90000000-0000-4000-8000-0000000000c1","farm_id":"90000000-1111-4111-8111-111111111111","parcel_id":"90000000-0000-4000-8000-000000000001","kind":"pest","observed_at":"2026-12-03T08:00:00.000Z","created_at":"2026-12-03T08:00:00.000Z","actor_id":"90000000-0000-4000-8000-0000000000d1","note":"aphids","device_id":"phone-device"},"device_id":"phone-device","actor_id":"phone-actor","at":"2026-12-03T08:00:00.000Z"}]'::jsonb;
begin
  r := apply_ops(op);
  if r->0->>'status' is distinct from 'applied' then raise exception '(hata-90) a WORKER''s observation was not applied: % (the owner''s is; the phone only shows it as refused, if at all)', r->0; end if;
  r := apply_ops(op);      -- the phone sends it again (no answer came back): ONE effect
  if r->0->>'status' is distinct from 'duplicate' then raise exception '(hata-90) the same worker op sent twice was not answered «duplicate»: %', r->0; end if;
end $$;
-- the owner (the only reader) finds exactly one row, written by the worker's session
set test.uid = '90000000-0000-0000-0000-0000000000a1';
do $$
declare n int; who uuid;
begin
  select count(*), (array_agg(created_by))[1] into n, who from observations where id = '90000000-0000-4000-8000-0000000000c1';
  if n <> 1 then raise exception '(hata-90) the owner finds % copies of the worker''s observation (want 1)', n; end if;
  if who is distinct from '90000000-0000-0000-0000-0000000000b1'::uuid then raise exception '(hata-90) created_by is % (want the worker''s own account)', who; end if;
end $$;
-- after the fix the worker still reads nothing
set test.uid = '90000000-0000-0000-0000-0000000000b1';
do $$ begin if (select count(*) from observations) <> 0 then raise exception '(hata-90 guard) a worker can READ observations'; end if; end $$;
reset role; set test.uid = '';

-- ESCAPE ATTEMPTS against the fix (0045). A second worker (b2) and the owner of the other farm (c1) reuse the first worker's row id: nothing changes, nobody gets to read it.
set role authenticated; set test.uid = '90000000-0000-0000-0000-0000000000b2';
do $$
declare r jsonb;
  op constant jsonb := '{"op_id":"90000000-0000-4000-8000-00000000a020","farm_id":"90000000-1111-4111-8111-111111111111","table":"observations","row_id":"90000000-0000-4000-8000-0000000000c1","op":"insert","row":{"id":"90000000-0000-4000-8000-0000000000c1","farm_id":"90000000-1111-4111-8111-111111111111","parcel_id":"90000000-0000-4000-8000-000000000001","kind":"other","observed_at":"2026-12-03T09:00:00.000Z","created_at":"2026-12-03T09:00:00.000Z","actor_id":"x","note":"OVERWRITTEN","device_id":"d"},"device_id":"d","actor_id":"x","at":"2026-12-03T09:00:00.000Z"}';
begin
  perform apply_ops(jsonb_build_array(op));
  r := apply_ops(jsonb_build_array(op || '{"op_id":"90000000-0000-4000-8000-00000000a021","row_id":"90000000-0000-4000-8000-0000000000c2"}' || jsonb_build_object('row', op->'row' || '{"id":"90000000-0000-4000-8000-0000000000c2","note":"second worker"}')));
  if r->0->>'status' is distinct from 'applied' then raise exception '(hata-90) the second worker''s own observation was not applied: %', r; end if;
  if (select count(*) from observations) <> 0 then raise exception '(hata-90 guard) a worker can READ observations (his own included)'; end if;
end $$;
set test.uid = '90000000-0000-0000-0000-0000000000b1';
do $$ begin if (select count(*) from observations) <> 0 then raise exception '(hata-90 guard) a worker can READ another worker''s observation'; end if; end $$;
set test.uid = '90000000-0000-0000-0000-0000000000c1';
do $$
begin
  perform apply_ops('[{"op_id":"90000000-0000-4000-8000-00000000a022","farm_id":"90000000-2222-4222-8222-222222222222","table":"observations","row_id":"90000000-0000-4000-8000-0000000000c1","op":"insert","row":{"id":"90000000-0000-4000-8000-0000000000c1","farm_id":"90000000-2222-4222-8222-222222222222","parcel_id":"90000000-0000-4000-8000-000000000002","kind":"other","observed_at":"2026-12-03T09:00:00.000Z","created_at":"2026-12-03T09:00:00.000Z","actor_id":"x","note":"OVERWRITTEN","device_id":"d"},"device_id":"d","actor_id":"x","at":"2026-12-03T09:00:00.000Z"}]'::jsonb);
  if (select count(*) from observations) <> 0 then raise exception '(hata-90 guard) another farm''s owner can read this farm''s observations'; end if;
end $$;
reset role; set test.uid = '';
do $$ begin
  if (select count(*) from observations where id = '90000000-0000-4000-8000-0000000000c1' and note = 'aphids' and farm_id = '90000000-1111-4111-8111-111111111111' and created_by = '90000000-0000-0000-0000-0000000000b1') <> 1
     or exists (select 1 from observations where note = 'OVERWRITTEN') then raise exception '(hata-90 guard) a reused row id changed or added a row'; end if;
  if exists (select 1 from pg_proc where oid = 'public.apply_one(jsonb)'::regprocedure and (prosecdef or proconfig is distinct from array['search_path=public, private'])) then raise exception '(hata-90 guard) apply_one is no longer invoker with search_path public, private'; end if;
end $$;
-- only the PRIMARY KEY duplicate is swallowed: another unique rule (a temporary one, rolled back) still refuses
begin;
create unique index hata90_tmp on observations (note) where note = 'hata-90 twice';
set role authenticated; set test.uid = '90000000-0000-0000-0000-0000000000b1';
do $$
declare r jsonb;
begin
  r := apply_ops((select jsonb_agg(jsonb_build_object('op_id', '90000000-0000-4000-8000-00000000a03' || n, 'farm_id', '90000000-1111-4111-8111-111111111111', 'table', 'observations', 'op', 'insert',
         'row', jsonb_build_object('id', '90000000-0000-4000-8000-0000000000d' || n, 'farm_id', '90000000-1111-4111-8111-111111111111', 'parcel_id', '90000000-0000-4000-8000-000000000001', 'kind', 'other', 'observed_at', now(), 'created_at', now(), 'actor_id', 'x', 'note', 'hata-90 twice', 'device_id', 'd'))) from generate_series(1, 2) n));
  if r->0->>'status' is distinct from 'applied' or r->1->>'code' is distinct from '23505' then raise exception '(hata-90 guard) a second unique rule was swallowed: %', r; end if;
end $$;
rollback;
reset role; set test.uid = '';
