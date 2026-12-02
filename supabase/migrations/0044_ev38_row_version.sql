-- 0044_ev38_row_version.sql  (WRITTEN, NOT APPLIED ANYWHERE)  ev-38 (P0, second audit): two phones change the same record offline and one change is lost while the sync says «applied». A NEW file; 0001–0042 untouched.
--  apply_one writes the WHOLE row (0012): the second phone to arrive erases what the first one changed, and both are told `applied`. Design and the options compared: docs/plan/ev-38-conflict.md.
--  This file adds optimistic concurrency, in the push RPC (two functions, one nullable column applied_ops.seq, one helper function; no policy or trigger changes):
--   1. An `update` op may carry `base`, the server_seq of the row the phone last saw (every change of a row gets a new server_seq, 0001 set_server_seq). If the row has moved on, the op is REFUSED (sqlstate 40001, «conflict: …») and nothing is written or recorded as applied; apply_ops answers `rejected` and the phone keeps the record and shows it as refused (the existing mark). A resend of an op that was applied is still `duplicate` (the duplicate check runs first). A refusal inside a group rolls the whole group back, like any other refusal.
--   2. apply_ops answers an applied op with `seq`, the version its row has now, so the NEXT op of the same row on that phone can name it as its base (a phone must not conflict with itself). `base` is evidence about the row, not part of what the op IS: it is left out of the payload hash, so a resend that names a newer base (or none) is still the same op (`duplicate`), and every op that has no `base` keeps its old hash. An op that the OLD server applied while carrying `base` has the old hash (sha256 of the whole op, 0012), so a re-send after this file is checked against BOTH: the new hash and the legacy one (sha256(o::text), as 0012 computed it).
--   3. No `base` = today's behaviour (a phone from before this file keeps working). Known limit, see the design note. Once every phone sends `base`, a later file can make it mandatory. PHONE: nothing breaks if this is applied first. The phone change that sends `base` is a separate PR; until it ships this file protects nothing. The file stops, changing nothing, unless apply_one and apply_ops are exactly the definitions 0043/0042 leave (body hash, security mode, volatility, search path). The search path stays `public, private` (0019 set it on every function; 0012's own `public` is not restored).
--  4. A re-sent op is answered `duplicate` WITH `seq`, the version its own op produced (stored in the new column applied_ops.seq; null for an op applied before this file). A phone whose answer was lost thus learns the right base for its next edit. ROLLBACK (a new file, never an edit of this one): re-create apply_one from 0012 and apply_ops from 0010 (with `set search_path = public, private`), THEN drop function private.note_op_seq(uuid, bigint) and alter table applied_ops drop column seq.
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'applied_ops' and column_name = 'seq') then raise exception '0044 stopped: applied_ops.seq already exists (nothing was changed)'; end if;
  if to_regprocedure('private.note_op_seq(uuid,bigint)') is not null then raise exception '0044 stopped: private.note_op_seq already exists (nothing was changed)'; end if;
  if not exists (select 1 from pg_proc p where p.oid = to_regprocedure('public.apply_one(jsonb)') and md5(p.prosrc) = '895aade3be9d5c2302d69eb0c3fb1ab2' and not p.prosecdef and p.provolatile = 'v' and p.proconfig = array['search_path=public, private'])
     or not exists (select 1 from pg_proc p where p.oid = to_regprocedure('public.apply_ops(jsonb)') and md5(p.prosrc) = '8b7dd9b50a0012f36801b0b7e2035a65' and not p.prosecdef and p.provolatile = 'v' and p.proconfig = array['search_path=public, private']) then
    raise exception '0044 stopped: apply_one / apply_ops are not exactly the definitions this file was written against (nothing was changed)'; end if;
end $$;

-- The version each applied op produced, kept with the op (NULL for an op applied before this file: its version was never recorded). A re-sent op is answered `duplicate` with THIS number, never the row's current one
-- (that may include another phone's later change). applied_ops is append-only for the API roles (0015: no update right), so the one write-once fill goes through a narrow definer function.
alter table applied_ops add column seq bigint;
create function private.note_op_seq(p_op uuid, p_seq bigint) returns void language plpgsql security definer set search_path = public, private, pg_temp as $$
begin
  update public.applied_ops set seq = p_seq where op_id = p_op and seq is null and applied_by = auth.uid() and has_role(farm_id, array['owner', 'worker']);
end $$;
revoke all on function private.note_op_seq(uuid, bigint) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then grant execute on function private.note_op_seq(uuid, bigint) to authenticated; end if;
end $$;

create or replace function apply_one(o jsonb) returns text language plpgsql set search_path = public, private as $$
declare
  tbl text := sync_table(o->>'table'); r jsonb := o->'row'; farm uuid; opid uuid := (o->>'op_id')::uuid;
  bad text; cols text; sets text; n int; h text := encode(sha256(convert_to((o - 'base')::text, 'UTF8')), 'hex'); h_legacy text := encode(sha256(convert_to(o::text, 'UTF8')), 'hex'); prior record; cur bigint; server_owned constant text[] := array['server_seq', 'sync_xid', 'hash', 'prev_hash', 'chain_no', 'created_by', 'received_at', 'assigned_to', 'done_by'];
begin
  if tbl is null then raise exception 'table not synced: %', o->>'table' using errcode = 'insufficient_privilege'; end if;
  if jsonb_typeof(r) is distinct from 'object' then raise exception 'row must be an object' using errcode = 'check_violation'; end if;
  if not r ? 'farm_id' then r := r || jsonb_build_object('farm_id', o->>'farm_id'); end if;     -- an owner setting has no farm_id of its own
  farm := (r->>'farm_id')::uuid;
  if farm is null or (o->>'farm_id')::uuid is distinct from farm then raise exception 'row and op name different farms' using errcode = 'check_violation'; end if;
  if o->>'op' not in ('insert', 'update') then raise exception 'unknown op %', o->>'op' using errcode = 'check_violation'; end if;
  select k into bad from jsonb_object_keys(r) k where k = any (server_owned) limit 1;
  if bad is not null then raise exception 'column % is set by the server, not sent by the phone', bad using errcode = 'insufficient_privilege'; end if;
  if tbl = 'label_uses' then r := normalize_label_row(r); end if;
  select k into bad from jsonb_object_keys(r) k where not exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = tbl and c.column_name = k) limit 1;
  if bad is not null then raise exception 'unknown column % on %', bad, tbl using errcode = 'undefined_column'; end if;
  select string_agg(quote_ident(k), ',') into cols from jsonb_object_keys(r) k;

  -- the same op twice has ONE effect; the same op_id with different content is an error (never silently "duplicate")
  insert into applied_ops(op_id, farm_id, table_name, payload_hash) values (opid, farm, tbl, h) on conflict (op_id) do nothing;
  if not found then
    select a.farm_id, a.payload_hash into prior from applied_ops a where a.op_id = opid;
    if prior.payload_hash in (h, h_legacy) and prior.farm_id = farm then return 'duplicate'; end if;      -- h_legacy: what 0012 stored (the whole op, `base` included) before this file existed
    raise exception 'op_id % was used before with different content (or by another farm)', opid using errcode = 'unique_violation';
  end if;

  if tbl = 'farm_settings' then      -- an owner setting: the first write and every later one are the same upsert (key per farm)
    select string_agg(format('%1$I = excluded.%1$I', k), ',') into sets from jsonb_object_keys(r) k where k not in ('farm_id', 'key');
    execute format('insert into farm_settings (%1$s) select %1$s from jsonb_populate_record(null::farm_settings, $1) on conflict (farm_id, key) do update set %2$s', cols, sets) using r;
  elsif o->>'op' = 'insert' then
    execute format('insert into %1$I (%2$s) select %2$s from jsonb_populate_record(null::%1$I, $1) on conflict (id) do nothing', tbl, cols) using r;
  else
    -- ev-38: the phone says which version of the row it last saw (`base` = the server_seq it was handed). Another change since then = the whole-row write below would erase it: refuse, never overwrite.
    --       No `base` (a phone from before this file) = the old behaviour, a known limit (docs/plan/ev-38-conflict.md).
    if o->>'base' is not null then
      execute format('select server_seq from %I where id = $1 and farm_id = $2 for update', tbl) into cur using (r->>'id')::uuid, farm;   -- the row lock also holds back a second phone writing at the same moment
      if cur is not null and cur <> (o->>'base')::bigint then
        raise exception 'conflict: this record was changed on another phone after the version you saw (you saw %, now %): your change was NOT saved', o->>'base', cur using errcode = '40001';
      end if;
    end if;
    -- the phone sends the WHOLE row: a nullable column it leaves out is empty there, so it is emptied here too (not kept as a stale value)
    select string_agg(case when r ? c.column_name then format('%1$I = x.%1$I', c.column_name) else format('%I = null', c.column_name) end, ',') into sets
      from information_schema.columns c
      where c.table_schema = 'public' and c.table_name = tbl and c.column_name not in ('id', 'farm_id') and c.column_name <> all (server_owned)
        and (r ? c.column_name or c.is_nullable = 'YES') and c.is_generated = 'NEVER' and c.column_name not in ('storage_path');
    execute format('update %1$I t set %2$s from jsonb_populate_record(null::%1$I, $1) x where t.id = x.id and t.farm_id = $2', tbl, sets) using r, farm;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'nothing to update (no such row in this farm)' using errcode = 'no_data_found'; end if;
  end if;
  return 'applied';
end $$;

create or replace function apply_ops(p_ops jsonb) returns jsonb language plpgsql set search_path = public, private as $$
declare
  units jsonb := '{}'::jsonb; order_ text[] := '{}'; u text; o jsonb; ops jsonb; res jsonb := '{}'::jsonb; st text; failed text; why text; code text; answered jsonb := '[]'::jsonb; size_ int; sq bigint;
begin
  if jsonb_typeof(p_ops) is distinct from 'array' or jsonb_array_length(p_ops) > 500 then raise exception 'apply_ops takes an array of at most 500 ops' using errcode = 'invalid_parameter_value'; end if;
  for o in select * from jsonb_array_elements(p_ops) loop
    u := coalesce(nullif(o->>'group_id', ''), 'op:' || coalesce(o->>'op_id', gen_random_uuid()::text));
    if not units ? u then units := units || jsonb_build_object(u, '[]'::jsonb); order_ := order_ || u; end if;
    units := jsonb_set(units, array[u], (units->u) || jsonb_build_array(o));
  end loop;
  foreach u in array order_ loop
    ops := units->u;
    size_ := nullif(ops->0->>'group_size', '')::int;
    begin
      if size_ is not null and size_ <> jsonb_array_length(ops) then raise exception 'incomplete group: % of % ops sent', jsonb_array_length(ops), size_ using errcode = 'check_violation'; end if;
      failed := null;
      for o in select * from jsonb_array_elements(ops) loop
        begin
          failed := o->>'op_id';
          st := apply_one(o); sq := null;
          if st = 'applied' and o->>'table' is distinct from 'settings' and sync_table(o->>'table') is not null then   -- ev-38: the row's new version, kept with the op (private.note_op_seq)
            execute format('select server_seq from %I where id = $1', sync_table(o->>'table')) into sq using (o->'row'->>'id')::uuid;
            if sq is not null then perform private.note_op_seq((o->>'op_id')::uuid, sq); end if;
          elsif st = 'duplicate' then      -- the version THAT op produced (NULL if it was applied before 0044), never the row's current one
            select a.seq into sq from applied_ops a where a.op_id = (o->>'op_id')::uuid;
          end if;
          res := res || jsonb_build_object(o->>'op_id', jsonb_build_object('op_id', o->>'op_id', 'status', st) || case when st = 'applied' and sq is null then '{}'::jsonb else jsonb_build_object('seq', sq) end);
        exception when others then
          get stacked diagnostics why = message_text; code := sqlstate;
          raise exception '%', why using errcode = code, detail = failed;   -- abandon the whole unit; the handler below answers for every op of it
        end;
      end loop;
    exception when others then
      get stacked diagnostics why = message_text, failed = pg_exception_detail;
      code := sqlstate;
      for o in select * from jsonb_array_elements(ops) loop
        res := res || jsonb_build_object(o->>'op_id', jsonb_build_object('op_id', o->>'op_id', 'status', 'rejected',
          'reason', case when jsonb_array_length(ops) > 1 and o->>'op_id' is distinct from failed then 'group rolled back: ' || why else why end, 'code', code));
      end loop;
    end;
  end loop;
  -- answers in the order the ops were sent
  for o in select * from jsonb_array_elements(p_ops) loop answered := answered || jsonb_build_array(res->(o->>'op_id')); end loop;
  return answered;
end $$;
