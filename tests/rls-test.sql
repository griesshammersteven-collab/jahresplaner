\set ON_ERROR_STOP 0
\set A '00000000-0000-0000-0000-00000000000a'
\set B '00000000-0000-0000-0000-00000000000b'
\set C '00000000-0000-0000-0000-00000000000c'
-- A legt Haushalt an
create table public.t(code text); grant all on public.t to authenticated;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'A', true);
insert into t select join_code from public.jp_create_household('Familie G');
insert into public.jp_user_docs(id,data) values ('settings','{"name":"Steven"}');
insert into public.jp_hh_docs(household_id,coll,id,data) select id,'tx','t1','{"amt":12.5,"date":"2027-01-03"}' from public.jp_my_household();
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'A', true);
select 'A doppelt anlegen ->' as test; select public.jp_create_household('x');
commit;
-- B tritt bei
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'B', true);
select 'B sieht vor Beitritt hh_docs:' as test, count(*) from public.jp_hh_docs;
select 'B Beitritt' as test, name from public.jp_join_household((select lower(code) from t));
select 'B sieht hh_docs:' as test, count(*) from public.jp_hh_docs;
select 'B sieht A private docs:' as test, count(*) from public.jp_user_docs;
insert into public.jp_hh_docs(household_id,coll,id,data) select id,'tx','t2','{"amt":5,"date":"2027-01-04"}' from public.jp_my_household();
select 'B tx by' as test, id, updated_by from public.jp_hh_docs where id='t2';
commit;
-- C ist fremd
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'C', true);
select 'C sieht hh:' as test, (select count(*) from public.jp_hh_docs) hh,(select count(*) from public.jp_households) h,(select count(*) from public.jp_members) m,(select count(*) from public.jp_user_docs) u;
select 'C update fremd:' as test; update public.jp_hh_docs set data='{}' ; 
select 'C insert fremd ->' as test; insert into public.jp_hh_docs(household_id,coll,id,data) select household_id,'tx','evil','{}' from public.jp_members limit 1;
insert into public.jp_hh_docs(household_id,coll,id,data) values ((select id from public.jp_households limit 1),'tx','evil','{}');
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'C', true);
select 'C insert fremde user_id ->' as test; insert into public.jp_user_docs(user_id,id,data) values (:'A','settings2','{}');
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'C', true);
select 'C falscher Code ->' as test; select public.jp_join_household('AAAA-BBBB-CCCC');
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'C', true);
select 'C direkt member insert ->' as test; insert into public.jp_members values ((select household_id from public.jp_members limit 1), :'C');
commit;
-- anon
begin; set local role anon;
select 'anon select ->' as test; select count(*) from public.jp_hh_docs;
commit;
begin; set local role anon;
select 'anon rpc ->' as test; select public.jp_my_household();
commit;
reset role; drop table public.t;
select 'Endstand' as test, coll, id, data from public.jp_hh_docs order by id;
-- Push-Erinnerungen: eigene Subscriptions, jp_push_sent nur für den Server
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'A', true);
insert into public.jp_push_subs(endpoint,p256dh,auth) values ('https://fcm.googleapis.com/fcm/send/a','k','s');
select 'A sieht eigene subs (1):' as test, count(*) from public.jp_push_subs;
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'B', true);
select 'B sieht A subs (0):' as test, count(*) from public.jp_push_subs;
delete from public.jp_push_subs; select 'B delete A sub (0 rows), A hat noch:' as test;
insert into public.jp_push_subs(endpoint,user_id,p256dh,auth) values ('https://fcm.googleapis.com/fcm/send/b', :'A','k','s');
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'A', true);
select 'A subs nach B-Angriff (1):' as test, count(*) from public.jp_push_subs;
select 'A liest push_sent ->' as test; select count(*) from public.jp_push_sent;
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'A', true);
select 'A schreibt push_sent ->' as test; insert into public.jp_push_sent values (:'A','water',current_date);
commit;
begin; set local role anon;
select 'anon subs ->' as test; select count(*) from public.jp_push_subs;
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'A', true);
select 'A fremder Push-Host ->' as test; insert into public.jp_push_subs(endpoint,p256dh,auth) values ('https://evil.example/x','k','s');
commit;

-- 8) Firma (kind='firm') neben dem Haushalt
create table public.tf(code text); grant all on public.tf to authenticated;
create table public.th(code text); grant all on public.th to authenticated;
insert into public.th select join_code from public.jp_households where kind='home';
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'A', true);
insert into tf select join_code from public.jp_create_team('Vertrieb');
select 'F1 A Firma (1) Haushalt (1):' as test, (select count(*) from public.jp_my_team()) t, (select count(*) from public.jp_my_household()) h;
insert into public.jp_hh_docs(household_id,coll,id,data) select id,'stat','a_2027-01-04','{"uid":"a","w":{"calls":{"n":3}}}' from public.jp_my_team();
insert into public.jp_hh_docs(household_id,coll,id,data) select id,'goal','week','{"kpi":"appts","target":20}' from public.jp_my_team();
select 'F2 goal gespeichert (1):' as test, count(*) from public.jp_hh_docs where coll='goal';
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'A', true);
select 'F3 A zweite Firma ->' as test; select public.jp_create_team('x');
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'C', true);
select 'F4 C Firmen-Code als Haushalt ->' as test; select public.jp_join_household((select code from tf));
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'C', true);
select 'F5 C Haushalts-Code als Firma ->' as test; select public.jp_join_team((select code from th));
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'C', true);
select 'F6 C tritt Firma bei' as test, name from public.jp_join_team((select lower(code) from tf));
select 'F7 C sieht Firmen-stat (1) und Haushalts-tx (0):' as test, (select count(*) from public.jp_hh_docs where coll='stat') s, (select count(*) from public.jp_hh_docs where coll='tx') t;
select 'F8 C Haushalt (0) Firma (1):' as test, (select count(*) from public.jp_my_household()) h, (select count(*) from public.jp_my_team()) t;
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'B', true);
select 'F9 B sieht Firmen-Docs (0):' as test, count(*) from public.jp_hh_docs where coll='goal';
select 'F9b B Haushalt (1) Firma (0):' as test, (select count(*) from public.jp_my_household()) h, (select count(*) from public.jp_my_team()) t;
commit;
insert into auth.users select gen_random_uuid() from generate_series(1,18);
insert into public.jp_members(household_id,user_id,kind) select (select id from public.jp_households where kind='firm'), u.id, 'firm'
  from auth.users u where u.id not in (:'A',:'B',:'C');
select 'F10 Firma hat 20:' as test, count(*) from public.jp_members where kind='firm';
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'B', true);
select 'F11 B als 21. ->' as test; select public.jp_join_team((select code from tf));
commit;
select 'F12 Mitglied mit falschem kind ->' as test;
insert into auth.users values ('00000000-0000-0000-0000-0000000000ee');
insert into public.jp_members(household_id,user_id,kind) select id, '00000000-0000-0000-0000-0000000000ee', 'firm' from public.jp_households where kind='home';
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'A', true);
select public.jp_leave_household();
select 'F13 A nach Haushalt-Verlassen: Haushalt (0) Firma (1):' as test, (select count(*) from public.jp_my_household()) h, (select count(*) from public.jp_my_team()) t;
select 'F14 A neuer Firmen-Code (14 Zeichen):' as test, length(public.jp_new_team_code());
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'B', true);
select 'F15 B Haushalt noch da (1), Code neu:' as test, (select count(*) from public.jp_my_household()), length(public.jp_new_join_code());
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'A', true);
select public.jp_leave_team();
select 'F16 A nach Firma-Verlassen (0):' as test, count(*) from public.jp_my_team();
commit;
begin; set local role anon;
select 'F17 anon team rpc ->' as test; select public.jp_my_team();
commit;
