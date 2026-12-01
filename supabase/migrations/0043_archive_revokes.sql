-- 0043_archive_revokes.sql  (WRITTEN, NOT APPLIED ANYWHERE)  hata-63. A NEW file (0001–0042 exist; applied ones are never edited).
-- THE GAP: archiving a worker in the app archives the roster row (workers.deleted_at) and erases her card, but nothing ever set farm_members.active = false. has_role() requires
-- active, so the ex-worker's account kept reading parcels, plantings, notes and open spray jobs, kept writing notes and observations, and could complete a spray job that had been
-- assigned to her before she left (a spray-register row from a person who no longer works there). TECH-SPEC §6: «Bora can revoke a worker».
-- THE FIX (smallest, and it reuses the one switch every policy already honours): a trigger on workers.
--  * archive (deleted_at null -> set): the account's WORKER membership on that farm becomes inactive (unless she has ANOTHER live roster row on the same farm), her open (planned) jobs lose
--    `assigned_to` (jobs_identity recomputes it from the live roster; worker_id stays, so the history stays), and an invitation still waiting for that roster row stops being accepted (expires now).
--  * un-archive (deleted_at set -> null, the app's undo): the membership is active again and her open jobs are hers again.
--  * an OWNER membership is never touched; no row is deleted; the audit / seq / identity triggers fire as for any other write (the job touch is an ordinary UPDATE, not a bypass).
-- accept_invitation: a NEW invitation from the owner for the same address re-activates an inactive WORKER membership (the owner re-hires someone); before this, `on conflict do nothing`
-- would have left a re-hired worker locked out. An owner membership and an already active one are untouched.
create function private.workers_access_follow() returns trigger language plpgsql security definer set search_path = public, private, pg_temp as $$
begin
  if new.user_id is null then return new; end if;
  if old.deleted_at is null and new.deleted_at is not null then
    if not exists (select 1 from public.workers w where w.farm_id = new.farm_id and w.user_id = new.user_id and w.deleted_at is null and w.id <> new.id) then
      update public.farm_members set active = false, updated_at = now() where farm_id = new.farm_id and user_id = new.user_id and role = 'worker' and active;
    end if;
    update public.jobs set updated_at = now() where worker_id = new.id and farm_id = new.farm_id and status = 'planned' and deleted_at is null and assigned_to is not null;
    update public.invitations set expires_at = now() where worker_id = new.id and farm_id = new.farm_id and accepted_at is null and expires_at > now();
  elsif old.deleted_at is not null and new.deleted_at is null then
    update public.farm_members set active = true, updated_at = now() where farm_id = new.farm_id and user_id = new.user_id and role = 'worker' and not active;
    update public.jobs set updated_at = now() where worker_id = new.id and farm_id = new.farm_id and status = 'planned' and deleted_at is null and assigned_to is null;
  end if;
  return new;
end $$;
revoke execute on function private.workers_access_follow() from public, anon, authenticated;
create trigger workers_access_follow after update of deleted_at on public.workers for each row execute function private.workers_access_follow();

create or replace function accept_invitation() returns jsonb language plpgsql security definer set search_path = public, private, pg_temp as $$
declare me constant uuid := auth.uid(); mail text; r record; farms jsonb := '[]'::jsonb;
begin
  if me is null then raise exception 'sign in first' using errcode = 'insufficient_privilege'; end if;
  select lower(btrim(u.email)) into mail from auth.users u where u.id = me and u.email_confirmed_at is not null;   -- the account's CONFIRMED address, not a claim in the token
  if mail is null or mail = '' then raise exception 'sign in with a confirmed e-mail address first' using errcode = 'insufficient_privilege'; end if;
  for r in select * from invitations where email = mail and accepted_at is null and expires_at > now() order by created_at for update loop
    insert into farm_members (farm_id, user_id, role) values (r.farm_id, me, 'worker')
      on conflict (farm_id, user_id) do update set active = true, updated_at = now() where farm_members.role = 'worker' and not farm_members.active;   -- a re-hire: the owner's NEW invitation switches an archived worker back on
    if r.worker_id is not null then update workers set user_id = me where id = r.worker_id and user_id is null; end if;
    update invitations set accepted_at = now(), accepted_by = me where id = r.id;
    farms := farms || to_jsonb(r.farm_id);
  end loop;
  if jsonb_array_length(farms) = 0 then raise exception 'there is no open invitation for this account' using errcode = 'no_data_found'; end if;
  return jsonb_build_object('farms', farms);
end $$;
