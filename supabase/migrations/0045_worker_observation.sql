-- 0045_worker_observation.sql  (WRITTEN, NOT APPLIED ANYWHERE)  hata-90. A NEW file; no applied file is edited. Number: 0043 is PR #922, 0044 is PR #973; apply them first (the migrate workflow refuses a gap).
--  A worker's observation was never stored: apply_one (SECURITY INVOKER) inserted with `on conflict (id) do nothing`, which also needs SELECT on the row, and observations_select is owner-only.
--  For `observations` ONLY, the insert is now plain and only a duplicate of its primary key is swallowed (same answer as before). The worker gets NO read right; every other table keeps its old line.
--  The newest apply_one is PATCHED in place, not copied, so nothing 0044 adds is lost: the file stops unless the body is 0012's or 0044's (security mode, volatility, search path as they leave them), and only
--  the one insert line changes; CREATE OR REPLACE keeps the grants. ROLLBACK (a new file): the same patch the other way round.
do $patch$
declare
  old_line constant text := $q$    execute format('insert into %1$I (%2$s) select %2$s from jsonb_populate_record(null::%1$I, $1) on conflict (id) do nothing', tbl, cols) using r;$q$;
  new_lines constant text := $q$    if tbl = 'observations' then      -- hata-90: no ON CONFLICT (it needs SELECT, which a worker does not have)
      begin
        execute format('insert into %1$I (%2$s) select %2$s from jsonb_populate_record(null::%1$I, $1)', tbl, cols) using r;
      exception when unique_violation then
        get stacked diagnostics bad = constraint_name;
        if bad is distinct from 'observations_pkey' then raise; end if;      -- the row is already there: nothing to do; any other unique rule still refuses
      end;
    else
      execute format('insert into %1$I (%2$s) select %2$s from jsonb_populate_record(null::%1$I, $1) on conflict (id) do nothing', tbl, cols) using r;
    end if;$q$;
  def text;
begin
  select pg_get_functiondef(p.oid) into def from pg_proc p
   where p.oid = to_regprocedure('public.apply_one(jsonb)') and md5(p.prosrc) in ('895aade3be9d5c2302d69eb0c3fb1ab2', 'c660cc2998521921f5fc4aad2f3a4fcd')
     and not p.prosecdef and p.provolatile = 'v' and p.proconfig = array['search_path=public, private'];
  if def is null or (length(def) - length(replace(def, old_line, ''))) <> length(old_line) then
    raise exception '0045 stopped: apply_one is not a definition this file was written against (nothing was changed)'; end if;
  execute replace(def, old_line, new_lines);
end $patch$;
