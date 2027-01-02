-- 0043_archive_revokes.sql  (WRITTEN, NOT APPLIED ANYWHERE)  hata-63. A NEW file (0001–0042 exist; applied ones are never edited).
-- THE GAP: archiving a worker in the app archives the roster row (workers.deleted_at) and erases her card, but nothing ever set farm_members.active = false. has_role() requires active, so the ex-worker's account kept reading parcels, plantings, notes and open spray jobs, kept writing notes and observations, and could complete a spray job that had been assigned to her before she left (a spray-register row from a person who no longer works there). TECH-SPEC §6: «Bora can revoke a worker».
-- THE FIX (smallest, and it reuses the one switch every policy already honours): a trigger on workers. * archive (deleted_at null -> set): the account's WORKER membership on that farm becomes inactive (unless she has ANOTHER live roster row on the same farm), her open (planned) jobs lose `assigned_to` (jobs_identity recomputes it from the live roster; worker_id stays, so the history stays), and an invitation still waiting for that roster row stops being accepted (expires now). * un-archive (deleted_at set -> null, the app's undo): the membership is active again and her open jobs are hers again. * an OWNER membership is never touched; no row is deleted; the audit / seq / identity triggers fire as for any other write (the job touch is an ordinary UPDATE, not a bypass).   LOCK ORDER (archive, undo AND accept_invitation): the workers row first, then the invitation, then farm_members.
-- HARDENING (second audit 2026-12-02, S-01..S-08; this file is still unapplied, so it is changed in place): * S-02: the waiting invitation of an archived roster row ends EVEN WHEN the row has no account yet (user_id is null); accept_invitation also refuses an invitation whose roster row is archived. * S-03: a one-time, idempotent backfill (private.close_archived_roster_access, called once at the bottom) closes the access of rosters that were archived BEFORE this file existed.
--  * S-01: an archived roster row is un-archived only by a write NEWER than the archive's own (phone) time `deleted_at` (the app stamps deleted_at and updated_at alike; the server's updated_at is its own later clock and is not used). A stale copy from another phone, or a row with updated_at null, is refused (40001), never silent; the app's undo, even queued in the same batch, is newer and works. Known limit: a stale phone edited AFTER the archive looks like a real undo (only ev-38 conflict protection closes that). * S-06: farm_members.closed_by_roster remembers which memberships ARCHIVING closed; an un-archive re-opens only those, never one that was closed for another reason. accept_invitation: a NEW invitation from the owner for the same address re-activates an inactive WORKER membership (a re-hire; before this `on conflict do nothing` left her locked out). An owner membership and an active one are untouched.
do $$ begin if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'farm_members' and column_name = 'closed_by_roster') then raise exception '0043 stopped: farm_members.closed_by_roster already exists (nothing was changed)'; end if; if not exists (select 1 from pg_proc p where p.oid = 'public.accept_invitation()'::regprocedure and md5(p.prosrc) = '6102d75af23bc67542cdf93d373439e4' and p.prosecdef and p.provolatile = 'v' and p.proconfig = array['search_path=public, private, pg_temp']) then raise exception '0043 stopped: accept_invitation is not exactly the definition this file was written against (nothing was changed)'; end if; end $$;
alter table public.farm_members add column closed_by_roster uuid;   -- the roster row whose archive closed this membership; null = open, or closed for another reason (an undo never re-opens those)
create function private.workers_access_follow() returns trigger language plpgsql security definer set search_path = public, private, pg_temp as $$
begin
  if old.deleted_at is null and new.deleted_at is not null then
    update public.invitations set expires_at = now() where worker_id = new.id and farm_id = new.farm_id and accepted_at is null and expires_at > now();   -- first, and also when no account is linked yet
    if new.user_id is null then return new; end if;
    perform 1 from public.farm_members where farm_id = new.farm_id and user_id = new.user_id and role = 'worker' for update;   -- P2: two live rows of one account archived at once: wait for the other, then look again (a fresh snapshot)
    if not exists (select 1 from public.workers w where w.farm_id = new.farm_id and w.user_id = new.user_id and w.deleted_at is null and w.id <> new.id) then
      update public.farm_members set active = false, closed_by_roster = new.id, updated_at = now() where farm_id = new.farm_id and user_id = new.user_id and role = 'worker' and active;
    end if;
    update public.jobs set updated_at = now() where worker_id = new.id and farm_id = new.farm_id and status = 'planned' and deleted_at is null and assigned_to is not null;
  elsif old.deleted_at is not null and new.deleted_at is null and new.user_id is not null then
    perform 1 from public.farm_members where farm_id = new.farm_id and user_id = new.user_id and role = 'worker' for update;   -- P2 (undo): same lock, same order as the archive, so a concurrent archive of her other row sees this row live
    update public.farm_members set active = true, closed_by_roster = null, updated_at = now() where farm_id = new.farm_id and user_id = new.user_id and role = 'worker' and not active and closed_by_roster is not null;
    update public.jobs set updated_at = now() where worker_id = new.id and farm_id = new.farm_id and status = 'planned' and deleted_at is null and assigned_to is null;
  end if;
  return new;
end $$;
revoke execute on function private.workers_access_follow() from public, anon, authenticated;
create trigger workers_access_follow after update of deleted_at on public.workers for each row execute function private.workers_access_follow();
create function private.workers_archive_guard() returns trigger language plpgsql set search_path = public, private, pg_temp as $$
begin
  if old.deleted_at is not null and new.deleted_at is null and (new.updated_at is null or new.updated_at <= old.deleted_at) then
    raise exception 'this roster row was archived after the copy you sent: open the workers list on a current phone and restore it there' using errcode = '40001';
  end if;
  return new;
end $$;
revoke execute on function private.workers_archive_guard() from public, anon, authenticated;
create trigger workers_archive_guard before update of deleted_at on public.workers for each row execute function private.workers_archive_guard();   -- S-01 guard. Fires before workers_seq (alphabetical), so it still sees the phone's own updated_at.
create function private.workers_keep_user_id() returns trigger language plpgsql set search_path = public, private, pg_temp as $$ begin new.user_id := old.user_id; return new; end $$;
revoke execute on function private.workers_keep_user_id() from public, anon, authenticated;
create trigger workers_keep_user_id before update on public.workers for each row when (old.user_id is not null and new.user_id is null and auth.uid() is not null) execute function private.workers_keep_user_id();   -- P1: a phone row has no user_id and apply_one empties a column the phone leaves out: a signed-in caller (the app, the sync path) must not unlink an account; nothing in the app does so on purpose. Server-side SQL (no auth.uid()) still can.
-- S-03: rosters archived BEFORE this file existed (the trigger above did not run): close exactly those. Idempotent (only open memberships change). Scope: WORKER memberships whose account has NO live roster row on that farm and was not invited again after the archive; owners, other farms and accounts with another live roster row are never touched. Returns the number of memberships closed.
create function private.close_archived_roster_access() returns integer language plpgsql security definer set search_path = public, private, pg_temp as $$
declare n integer;
begin
  update public.invitations i set expires_at = now() from public.workers w where i.worker_id = w.id and w.deleted_at is not null and i.accepted_at is null and i.expires_at > now();
  with c as (
    update public.farm_members m set active = false, closed_by_roster = x.id, updated_at = now()
    from (select distinct on (w.farm_id, w.user_id) w.id, w.farm_id, w.user_id, w.deleted_at from public.workers w where w.deleted_at is not null and w.user_id is not null order by w.farm_id, w.user_id, w.deleted_at desc) x
    where m.farm_id = x.farm_id and m.user_id = x.user_id and m.role = 'worker' and m.active
      and not exists (select 1 from public.workers l where l.farm_id = x.farm_id and l.user_id = x.user_id and l.deleted_at is null)
      and not exists (select 1 from public.invitations a where a.farm_id = x.farm_id and a.accepted_by = x.user_id and a.accepted_at > x.deleted_at)
    returning 1)
  select count(*) into n from c;
  update public.jobs j set updated_at = now() where j.status = 'planned' and j.deleted_at is null and j.assigned_to is not null
    and exists (select 1 from public.workers w where w.id = j.worker_id and w.deleted_at is not null);
  return n;
end $$;
revoke execute on function private.close_archived_roster_access() from public, anon, authenticated;
select private.close_archived_roster_access();
create or replace function accept_invitation() returns jsonb language plpgsql security definer set search_path = public, private, pg_temp as $$
declare me constant uuid := auth.uid(); mail text; r record; farms jsonb := '[]'::jsonb; begin
  if me is null then raise exception 'sign in first' using errcode = 'insufficient_privilege'; end if;
  select lower(btrim(u.email)) into mail from auth.users u where u.id = me and u.email_confirmed_at is not null;   -- the account's CONFIRMED address, not a claim in the token
  if mail is null or mail = '' then raise exception 'sign in with a confirmed e-mail address first' using errcode = 'insufficient_privilege'; end if;
  perform 1 from workers w where w.id in (select i.worker_id from invitations i where i.email = mail and i.accepted_at is null and i.expires_at > now()) order by w.id for update;   -- deadlock fix (Codex P2): the roster rows are locked FIRST, as the archive does (workers, then invitations, then farm_members); a NULL worker_id matches nothing
  for r in select * from invitations where email = mail and accepted_at is null and expires_at > now() order by created_at for update loop
    if r.worker_id is not null and not exists (select 1 from workers w where w.id = r.worker_id and w.deleted_at is null) then continue; end if;   -- S-02: never for an archived roster row (re-checked after the lock: an archive that just committed wins)
    insert into farm_members (farm_id, user_id, role) values (r.farm_id, me, 'worker')
      on conflict (farm_id, user_id) do update set active = true, closed_by_roster = null, updated_at = now() where farm_members.role = 'worker' and not farm_members.active;   -- a re-hire: the owner's NEW invitation switches an archived worker back on
    if r.worker_id is not null then update workers set user_id = me where id = r.worker_id and user_id is null and deleted_at is null; end if;
    update invitations set accepted_at = now(), accepted_by = me where id = r.id;
    farms := farms || to_jsonb(r.farm_id);
  end loop;
  if jsonb_array_length(farms) = 0 then raise exception 'there is no open invitation for this account' using errcode = 'no_data_found'; end if;
  return jsonb_build_object('farms', farms);
end $$;
