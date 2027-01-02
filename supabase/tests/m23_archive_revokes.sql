-- Migration 0043 (hata-63): archiving a roster worker ends her access to the farm; un-archiving (undo) restores it. Real `authenticated` owner and worker roles. Written BEFORE 0043.
\set ON_ERROR_STOP on
reset role; set test.uid = '';
do $$
declare f constant uuid := '11111111-1111-1111-1111-111111111111'; prod constant uuid := 'aaaaaaaa-0000-0000-0000-000000000001';
begin
  if to_regprocedure('private.workers_access_follow()') is null then raise exception '(0043) the archive trigger function does not exist'; end if;
  insert into auth.users(id) values ('00000000-0000-0000-0000-0000000000f7'), ('00000000-0000-0000-0000-0000000000f8'), ('00000000-0000-0000-0000-0000000000f9') on conflict do nothing;
  insert into farm_members(farm_id,user_id,role) values (f,'00000000-0000-0000-0000-0000000000f7','worker'), (f,'00000000-0000-0000-0000-0000000000f8','worker'), (f,'00000000-0000-0000-0000-0000000000f9','worker') on conflict do nothing;
  insert into workers(id,farm_id,name,user_id) values
    ('bbbbbbbb-0000-0000-0000-0000000043f7',f,'Leaver F7','00000000-0000-0000-0000-0000000000f7'),
    ('bbbbbbbb-0000-0000-0000-0000000043f8',f,'Stayer F8','00000000-0000-0000-0000-0000000000f8'),
    ('bbbbbbbb-0000-0000-0000-0000000043f9',f,'Twin F9 a','00000000-0000-0000-0000-0000000000f9');
  insert into plantings(id,farm_id,parcel_id,crop_id,area_str,sown_on,status) select 'dddddddd-0000-0000-0000-0000000043a1',f,'33333333-3333-3333-3333-333333333333',id,0.25,'2026-11-01','growing' from crops where farm_id = f limit 1;
  insert into jobs(id,farm_id,kind,status,product_id,dose_str,dose_unit,planned_for,worker_id) values
    ('eeeeeeee-0000-0000-0000-0000000043a1',f,'spray','planned',prod,0.025,'ml/str','2026-11-25','bbbbbbbb-0000-0000-0000-0000000043f7'),
    ('eeeeeeee-0000-0000-0000-0000000043a2',f,'spray','planned',prod,0.025,'ml/str','2026-11-25','bbbbbbbb-0000-0000-0000-0000000043f8');
  insert into job_plantings(farm_id,job_id,planting_id) values (f,'eeeeeeee-0000-0000-0000-0000000043a1','dddddddd-0000-0000-0000-0000000043a1'), (f,'eeeeeeee-0000-0000-0000-0000000043a2','dddddddd-0000-0000-0000-0000000043a1');
  insert into day_notes(id,farm_id,for_day,text) values ('99999999-0000-0000-0000-0000000043a1',f,'2026-11-25','note 43');
  if (select assigned_to from jobs where id = 'eeeeeeee-0000-0000-0000-0000000043a1') is distinct from '00000000-0000-0000-0000-0000000000f7' then raise exception '(0043 setup) the job is not assigned to F7'; end if;
end $$;
-- (d) control, before: the worker sees the farm and her job
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-0000000000f7';
do $$ begin
  if (select count(*) from parcels) < 1 or (select count(*) from plantings) < 1 or (select count(*) from day_notes) < 1 or (select count(*) from jobs where id = 'eeeeeeee-0000-0000-0000-0000000043a1') <> 1 then raise exception '(0043 d) an active worker cannot see the farm'; end if;
end $$;
-- the owner archives the roster row (what the app's archive button does: deleted_at)
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-0000000000a1';
update workers set deleted_at = now() where id in ('bbbbbbbb-0000-0000-0000-0000000043f7');
-- (a) she reads nothing; the pull serves her nothing
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-0000000000f7';
do $$ declare n int; begin
  if (select count(*) from parcels) <> 0 then raise exception '(0043 a) an archived worker still reads parcels'; end if;
  if (select count(*) from crops) <> 0 then raise exception '(0043 a) an archived worker still reads crops'; end if;
  if (select count(*) from plantings) <> 0 then raise exception '(0043 a) an archived worker still reads plantings'; end if;
  if (select count(*) from day_notes) <> 0 then raise exception '(0043 a) an archived worker still reads day notes'; end if;
  if (select count(*) from jobs) <> 0 then raise exception '(0043 a) an archived worker still reads jobs'; end if;
  if (select count(*) from products) <> 0 then raise exception '(0043 a) an archived worker still reads products'; end if;
  select count(*) into n from jsonb_array_elements(pull('11111111-1111-1111-1111-111111111111', null, 1000)->'rows'); if n <> 0 then raise exception '(0043 a) an archived worker still pulls % rows', n; end if;
end $$;
-- (b) she writes nothing
do $$ declare f constant uuid := '11111111-1111-1111-1111-111111111111'; begin
  begin insert into day_notes(farm_id,for_day,text) values (f,'2026-11-25','from an ex-worker'); raise exception '(0043 b) an archived worker wrote a note'; exception when insufficient_privilege then null; end;
  begin insert into observations(farm_id,parcel_id,kind,note) values (f,'33333333-3333-3333-3333-333333333333','pest','ex'); raise exception '(0043 b) an archived worker wrote an observation'; exception when insufficient_privilege then null; end;
end $$;
-- (c) the spray job assigned to her before she left cannot be completed, and it is no longer hers
do $$ begin
  begin perform complete_spray_job('eeeeeeee-0000-0000-0000-0000000043a1', now() - interval '5 minutes', p_started_at => (now() - interval '5 minutes') - interval '30 minutes'); raise exception '(0043 c) an archived worker completed a spray job';
  exception when insufficient_privilege then null; end;
end $$;
reset role; set test.uid = '';
do $$ begin
  if (select count(*) from job_spray where job_id = 'eeeeeeee-0000-0000-0000-0000000043a1') <> 0 then raise exception '(0043 c) a spray row exists for the archived worker'; end if;
  if (select assigned_to from jobs where id = 'eeeeeeee-0000-0000-0000-0000000043a1') is not null then raise exception '(0043 c) the open job is still assigned to the archived worker'; end if;
  if (select worker_id from jobs where id = 'eeeeeeee-0000-0000-0000-0000000043a1') <> 'bbbbbbbb-0000-0000-0000-0000000043f7' then raise exception '(0043 c) the job lost its roster worker (the history must stay)'; end if;
  if (select active from farm_members where user_id = '00000000-0000-0000-0000-0000000000f7') is not false then raise exception '(0043) the membership is still active'; end if;
  if (select count(*) from workers where id = 'bbbbbbbb-0000-0000-0000-0000000043f7') <> 1 then raise exception '(0043) the roster row was deleted'; end if;
end $$;
-- (d) control, after: the other worker is untouched (sees the farm, still owns her job, can complete it)
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-0000000000f8';
do $$ declare r jsonb; begin
  if (select count(*) from parcels) < 1 or (select count(*) from day_notes) < 1 then raise exception '(0043 d) archiving one worker cut another off'; end if;
  r := complete_spray_job('eeeeeeee-0000-0000-0000-0000000043a2', now() - interval '5 minutes', p_started_at => (now() - interval '5 minutes') - interval '30 minutes');
  if r is null then raise exception '(0043 d) the active worker could not complete her job'; end if;
end $$;
-- a second live roster row for the same account on the farm keeps the access when one is archived
reset role; set test.uid = '';
insert into workers(id,farm_id,name,user_id) values ('bbbbbbbb-0000-0000-0000-0000000043fa','11111111-1111-1111-1111-111111111111','Twin F9 b',null);
update workers set user_id = '00000000-0000-0000-0000-0000000000f9' where id = 'bbbbbbbb-0000-0000-0000-0000000043fa';
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-0000000000a1';
update workers set deleted_at = now() where id = 'bbbbbbbb-0000-0000-0000-0000000043f9';
reset role; set test.uid = '';
do $$ begin
  if (select active from farm_members where user_id = '00000000-0000-0000-0000-0000000000f9') is not true then raise exception '(0043) archiving one of two roster rows cut the account off'; end if;
end $$;
-- the owner is never touched, even when an owner has a roster row
update workers set user_id = '00000000-0000-0000-0000-0000000000a1' where id = 'bbbbbbbb-0000-0000-0000-0000000043fa';
update workers set deleted_at = now() where id = 'bbbbbbbb-0000-0000-0000-0000000043fa';
do $$ begin
  if (select active from farm_members where user_id = '00000000-0000-0000-0000-0000000000a1' and farm_id = '11111111-1111-1111-1111-111111111111') is not true then raise exception '(0043) archiving a roster row deactivated an OWNER'; end if;
end $$;
-- (e) undo: the app un-archives the row (deleted_at back to null): access and her open job come back
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-0000000000a1';
update workers set deleted_at = null, updated_at = now() where id = 'bbbbbbbb-0000-0000-0000-0000000043f7';   -- the app's undo always sends a fresh updated_at; a write that is not newer than the archive is refused (m24 S-01A)
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-0000000000f7';
do $$ begin
  if (select count(*) from parcels) < 1 or (select count(*) from day_notes) < 1 then raise exception '(0043 e) undo did not restore access'; end if;
  if (select count(*) from jobs where id = 'eeeeeeee-0000-0000-0000-0000000043a1' and assigned_to = '00000000-0000-0000-0000-0000000000f7') <> 1 then raise exception '(0043 e) undo did not give her open job back'; end if;
  insert into day_notes(farm_id,for_day,text) values ('11111111-1111-1111-1111-111111111111','2026-11-25','back again');
end $$;
-- a re-hire: archived again, a pending invitation for the archived row expires, and a NEW invitation (new roster row) switches the account back on
reset role; set test.uid = '';
update auth.users set email = 'leaver.f7@example.org', email_confirmed_at = now() where id = '00000000-0000-0000-0000-0000000000f7';
insert into workers(id,farm_id,name) values ('bbbbbbbb-0000-0000-0000-0000000043fb','11111111-1111-1111-1111-111111111111','Leaver F7 again');
set role authenticated; set test.uid = '00000000-0000-0000-0000-0000000000a1';
insert into invitations(farm_id,email,worker_id) values ('11111111-1111-1111-1111-111111111111','leaver.f7@example.org','bbbbbbbb-0000-0000-0000-0000000043f7');
reset role; set test.uid = '';
update workers set deleted_at = now() where id = 'bbbbbbbb-0000-0000-0000-0000000043f7';
do $$ begin
  if (select expires_at from invitations where email = 'leaver.f7@example.org') > now() then raise exception '(0043) a waiting invitation for the archived roster row is still open'; end if;
  if (select active from farm_members where user_id = '00000000-0000-0000-0000-0000000000f7') is not false then raise exception '(0043) the second archive did not deactivate'; end if;
end $$;
set role authenticated; set test.uid = '00000000-0000-0000-0000-0000000000a1';
insert into invitations(farm_id,email,worker_id) values ('11111111-1111-1111-1111-111111111111','leaver.f7@example.org','bbbbbbbb-0000-0000-0000-0000000043fb');   -- the expired one is replaced by the new one
reset role; set role authenticated; set test.uid = '00000000-0000-0000-0000-0000000000f7';
do $$ begin
  if (select count(*) from parcels) <> 0 then raise exception '(0043) still locked-in before the re-hire'; end if;
  perform accept_invitation();
  if (select count(*) from parcels) < 1 then raise exception '(0043) a re-hired worker stayed locked out'; end if;
end $$;
