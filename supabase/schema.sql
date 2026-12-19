-- Jahresplaner: Schema für das Supabase-Projekt "wochenkorb"
-- Alles mit Präfix jp_, fasst keine bestehenden Tabellen an.
-- Idempotent: kann mehrfach ausgeführt werden.

-- 1) Tabellen -------------------------------------------------------------

create table if not exists public.jp_households (
  id          uuid primary key default gen_random_uuid(),
  name        text not null default 'Zuhause' check (length(name) between 1 and 60),
  join_code   text not null unique,
  created_by  uuid not null references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now()
);

create table if not exists public.jp_members (
  household_id uuid not null references public.jp_households(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  joined_at    timestamptz not null default now(),
  primary key (household_id, user_id)
);
-- Art: Haushalt ('home') oder Firma ('firm'). Eine Person hat höchstens einen Haushalt und eine Firma.
alter table public.jp_households add column if not exists kind text not null default 'home';
alter table public.jp_members    add column if not exists kind text not null default 'home';
alter table public.jp_households drop constraint if exists jp_households_kind_check;
alter table public.jp_households add constraint jp_households_kind_check check (kind in ('home','firm'));
create unique index if not exists jp_households_id_kind on public.jp_households(id, kind);
alter table public.jp_members drop constraint if exists jp_members_kind_fk;
alter table public.jp_members add constraint jp_members_kind_fk foreign key (household_id, kind)
  references public.jp_households(id, kind) on delete cascade on update cascade;
drop index if exists public.jp_members_one_household;
create unique index if not exists jp_members_one_per_kind on public.jp_members(user_id, kind);

-- Private Daten pro Person: settings, d<YYYY-MM-DD>, m<YYYY-MM>
create table if not exists public.jp_user_docs (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id         text not null check (id ~ '^[A-Za-z0-9_:.-]{1,64}$'),
  data       jsonb not null default '{}'::jsonb check (pg_column_size(data) < 200000),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- Gemeinsame Haushaltsdaten: plan/main, tx/<id>, chal/<id>, plog/<chal>_<user>, stat/<user>_<datum> (Vergleichswerte)
create table if not exists public.jp_hh_docs (
  household_id uuid not null references public.jp_households(id) on delete cascade,
  coll         text not null check (coll in ('plan','tx','chal','plog','stat','goal','cal')),
  id           text not null check (id ~ '^[A-Za-z0-9_:.-]{1,128}$'),
  data         jsonb not null default '{}'::jsonb check (pg_column_size(data) < 200000),
  updated_by   uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at   timestamptz not null default now(),
  primary key (household_id, coll, id)
);
create index if not exists jp_hh_docs_date on public.jp_hh_docs (household_id, coll, ((data->>'date')));

-- 2) Helfer ---------------------------------------------------------------

create or replace function public.jp_is_member(hh uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.jp_members m where m.household_id = hh and m.user_id = (select auth.uid()));
$$;

create or replace function public.jp_touch()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if tg_table_name = 'jp_hh_docs' then new.updated_by := auth.uid(); end if;
  return new;
end $$;

drop trigger if exists jp_user_docs_touch on public.jp_user_docs;
create trigger jp_user_docs_touch before insert or update on public.jp_user_docs for each row execute function public.jp_touch();
drop trigger if exists jp_hh_docs_touch on public.jp_hh_docs;
create trigger jp_hh_docs_touch before insert or update on public.jp_hh_docs for each row execute function public.jp_touch();

-- 3) Row Level Security -----------------------------------------------------

alter table public.jp_households enable row level security;
alter table public.jp_members    enable row level security;
alter table public.jp_user_docs  enable row level security;
alter table public.jp_hh_docs    enable row level security;

drop policy if exists jp_households_read on public.jp_households;
create policy jp_households_read on public.jp_households for select to authenticated using (public.jp_is_member(id));

drop policy if exists jp_members_read on public.jp_members;
create policy jp_members_read on public.jp_members for select to authenticated using (public.jp_is_member(household_id));

drop policy if exists jp_user_docs_own on public.jp_user_docs;
create policy jp_user_docs_own on public.jp_user_docs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists jp_hh_docs_member on public.jp_hh_docs;
create policy jp_hh_docs_member on public.jp_hh_docs for all to authenticated
  using (public.jp_is_member(household_id)) with check (public.jp_is_member(household_id));

-- Kein Zugriff für anon, nur das Nötigste für eingeloggte Nutzer
revoke all on public.jp_households, public.jp_members, public.jp_user_docs, public.jp_hh_docs from anon;
revoke all on public.jp_households, public.jp_members from authenticated;
grant select on public.jp_households, public.jp_members to authenticated;
grant select, insert, update, delete on public.jp_user_docs, public.jp_hh_docs to authenticated;

-- 4) RPCs: Haushalt anlegen, beitreten, abfragen, verlassen ----------------

create or replace function public.jp_new_code()
returns text language sql volatile set search_path = '' as $$
  -- 48 Bit aus gen_random_uuid (kryptografischer Zufall), z.B. 7F3A-91C2-04BE
  select upper(substr(h,1,4) || '-' || substr(h,5,4) || '-' || substr(h,9,4))
  from (select replace(gen_random_uuid()::text, '-', '') as h) s;
$$;

-- Gemeinsame Logik für Haushalt und Firma (intern, nur über die Wrapper unten aufrufbar)
create or replace function public.jp_g_create(p_kind text, p_name text, p_default text)
returns table (id uuid, name text, join_code text)
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_id uuid;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  if exists (select 1 from public.jp_members m where m.user_id = v_uid and m.kind = p_kind) then
    raise exception 'already_member' using errcode = 'P0001';
  end if;
  insert into public.jp_households (name, join_code, created_by, kind)
    values (coalesce(nullif(trim(p_name), ''), p_default), public.jp_new_code(), v_uid, p_kind) returning jp_households.id into v_id;
  insert into public.jp_members (household_id, user_id, kind) values (v_id, v_uid, p_kind);
  return query select h.id, h.name, h.join_code from public.jp_households h where h.id = v_id;
end $$;

create or replace function public.jp_g_join(p_kind text, p_code text, p_max int, p_full text)
returns table (id uuid, name text, join_code text)
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_id uuid; v_n int;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  if exists (select 1 from public.jp_members m where m.user_id = v_uid and m.kind = p_kind) then
    raise exception 'already_member' using errcode = 'P0001';
  end if;
  select h.id into v_id from public.jp_households h where h.join_code = upper(trim(p_code)) and h.kind = p_kind;
  if v_id is null then
    perform pg_sleep(1); -- bremst Durchprobieren
    raise exception 'bad_code' using errcode = 'P0001';
  end if;
  select count(*) into v_n from public.jp_members m where m.household_id = v_id;
  if v_n >= p_max then raise exception '%', p_full using errcode = 'P0001'; end if;
  insert into public.jp_members (household_id, user_id, kind) values (v_id, v_uid, p_kind);
  return query select h.id, h.name, h.join_code from public.jp_households h where h.id = v_id;
end $$;

create or replace function public.jp_g_mine(p_kind text)
returns table (id uuid, name text, join_code text, members int)
language sql stable security definer set search_path = '' as $$
  select h.id, h.name, h.join_code, (select count(*)::int from public.jp_members x where x.household_id = h.id)
  from public.jp_households h join public.jp_members m on m.household_id = h.id
  where m.user_id = (select auth.uid()) and m.kind = p_kind;
$$;

create or replace function public.jp_g_new_code(p_kind text, p_err text)
returns text language plpgsql security definer set search_path = '' as $$
declare v_code text := public.jp_new_code();
begin
  update public.jp_households h set join_code = v_code
  where h.id = (select m.household_id from public.jp_members m where m.user_id = auth.uid() and m.kind = p_kind);
  if not found then raise exception '%', p_err using errcode = 'P0001'; end if;
  return v_code;
end $$;

create or replace function public.jp_g_leave(p_kind text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  delete from public.jp_members m where m.user_id = auth.uid() and m.kind = p_kind returning m.household_id into v_id;
  if v_id is not null and not exists (select 1 from public.jp_members m where m.household_id = v_id) then
    delete from public.jp_households h where h.id = v_id;
  end if;
end $$;

-- Haushalt (Signaturen unverändert)
create or replace function public.jp_create_household(p_name text default 'Zuhause')
returns table (id uuid, name text, join_code text)
language sql security definer set search_path = '' as $$ select * from public.jp_g_create('home', p_name, 'Zuhause') $$;
create or replace function public.jp_join_household(p_code text)
returns table (id uuid, name text, join_code text)
language sql security definer set search_path = '' as $$ select * from public.jp_g_join('home', p_code, 6, 'household_full') $$;
create or replace function public.jp_my_household()
returns table (id uuid, name text, join_code text, members int)
language sql stable security definer set search_path = '' as $$ select * from public.jp_g_mine('home') $$;
create or replace function public.jp_new_join_code()
returns text language sql security definer set search_path = '' as $$ select public.jp_g_new_code('home', 'no_household') $$;
create or replace function public.jp_leave_household()
returns void language sql security definer set search_path = '' as $$ select public.jp_g_leave('home') $$;

-- Firma (Vertriebs-Team, max. 20 Personen)
create or replace function public.jp_create_team(p_name text default 'Firma')
returns table (id uuid, name text, join_code text)
language sql security definer set search_path = '' as $$ select * from public.jp_g_create('firm', p_name, 'Firma') $$;
create or replace function public.jp_join_team(p_code text)
returns table (id uuid, name text, join_code text)
language sql security definer set search_path = '' as $$ select * from public.jp_g_join('firm', p_code, 20, 'team_full') $$;
create or replace function public.jp_my_team()
returns table (id uuid, name text, join_code text, members int)
language sql stable security definer set search_path = '' as $$ select * from public.jp_g_mine('firm') $$;
create or replace function public.jp_new_team_code()
returns text language sql security definer set search_path = '' as $$ select public.jp_g_new_code('firm', 'no_team') $$;
create or replace function public.jp_leave_team()
returns void language sql security definer set search_path = '' as $$ select public.jp_g_leave('firm') $$;

revoke all on function public.jp_is_member(uuid), public.jp_new_code(), public.jp_create_household(text),
  public.jp_join_household(text), public.jp_my_household(), public.jp_new_join_code(), public.jp_leave_household(), public.jp_touch()
  from public, anon;
revoke execute on function public.jp_new_code(), public.jp_touch() from authenticated;
grant execute on function public.jp_is_member(uuid), public.jp_create_household(text), public.jp_join_household(text),
  public.jp_my_household(), public.jp_new_join_code(), public.jp_leave_household() to authenticated;
revoke all on function public.jp_g_create(text,text,text), public.jp_g_join(text,text,int,text), public.jp_g_mine(text),
  public.jp_g_new_code(text,text), public.jp_g_leave(text) from public, anon, authenticated;
revoke all on function public.jp_create_team(text), public.jp_join_team(text), public.jp_my_team(), public.jp_new_team_code(),
  public.jp_leave_team() from public, anon;
grant execute on function public.jp_create_team(text), public.jp_join_team(text), public.jp_my_team(), public.jp_new_team_code(),
  public.jp_leave_team() to authenticated;

-- 5) Realtime: Änderungen der Partnerin live ins Handy ----------------------

do $$ begin
  begin alter publication supabase_realtime add table public.jp_hh_docs;  exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.jp_user_docs; exception when duplicate_object then null; end;
end $$;

-- 6) Push-Erinnerungen ---------------------------------------------------------
-- Geräte, die Push bekommen (pro Person beliebig viele). Die Edge Function jp-remind liest sie mit dem Service-Key.
create table if not exists public.jp_push_subs (
  endpoint   text primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  p256dh     text not null check (length(p256dh) < 200),
  auth       text not null check (length(auth) < 100),
  ua         text check (length(ua) < 200),
  created_at timestamptz not null default now()
);
create index if not exists jp_push_subs_user on public.jp_push_subs (user_id);
-- Nur echte Push-Dienste (sonst könnte ein fremdes Konto den Lauf mit hängenden Adressen ausbremsen), max. 5 Geräte pro Person
alter table public.jp_push_subs drop constraint if exists jp_push_subs_endpoint_check;
alter table public.jp_push_subs drop constraint if exists jp_push_subs_endpoint_host;
alter table public.jp_push_subs add constraint jp_push_subs_endpoint_host check (
  length(endpoint) < 1000 and endpoint ~ '^https://(fcm\.googleapis\.com|web\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/');
create or replace function public.jp_push_subs_cap()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.jp_push_subs s where s.user_id = new.user_id and s.endpoint <> new.endpoint) >= 5 then
    raise exception 'jp_push_subs: max. 5 Geräte pro Person';
  end if;
  return new;
end $$;
revoke all on function public.jp_push_subs_cap() from public, anon, authenticated;
drop trigger if exists jp_push_subs_cap on public.jp_push_subs;
create trigger jp_push_subs_cap before insert or update on public.jp_push_subs for each row execute function public.jp_push_subs_cap();

-- Schon verschickte Erinnerungen (verhindert Doppelte). Nur der Server schreibt hier.
create table if not exists public.jp_push_sent (
  user_id   uuid not null references auth.users(id) on delete cascade,
  widget_id text not null,
  day       date not null,
  primary key (user_id, widget_id, day)
);

alter table public.jp_push_subs enable row level security;
alter table public.jp_push_sent enable row level security;

drop policy if exists jp_push_subs_own on public.jp_push_subs;
create policy jp_push_subs_own on public.jp_push_subs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.jp_push_subs, public.jp_push_sent from anon, authenticated;
grant select, insert, update, delete on public.jp_push_subs to authenticated;

-- Zeitplan: pg_cron ruft alle 5 Minuten die Edge Function (Job siehe Abschnitt 7).
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Schlüssel für jp-remind liegen im Vault (Namen jp_vapid_public, jp_vapid_private, jp_cron_secret),
-- angelegt per vault.create_secret(...), Werte NICHT im Repo. Nur der Service-Key darf sie lesen.
create or replace function public.jp_push_config()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(name, decrypted_secret), '{}'::jsonb)
  from vault.decrypted_secrets where name in ('jp_vapid_public', 'jp_vapid_private', 'jp_cron_secret');
$$;
revoke all on function public.jp_push_config() from public, anon, authenticated;
grant execute on function public.jp_push_config() to service_role;

-- 7) Zeitplan für jp-remind (einmalig per SQL angelegt, Secret kommt aus dem Vault) ------
-- select cron.schedule('jp-remind', '*/5 * * * *', $$ select net.http_post(
--   url := 'https://lmzwbbmwnlbcmbymnxus.supabase.co/functions/v1/jp-remind',
--   headers := jsonb_build_object('content-type','application/json',
--     'x-jp-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'jp_cron_secret')),
--   body := '{}'::jsonb, timeout_milliseconds := 20000) $$);
-- Notbremse: select cron.unschedule('jp-remind');

-- 8) Vergleich im Widget: coll 'stat' (bestehende Tabellen bekommen den erweiterten Check auch nachträglich)
alter table public.jp_hh_docs drop constraint if exists jp_hh_docs_coll_check;
alter table public.jp_hh_docs add constraint jp_hh_docs_coll_check check (coll in ('plan','tx','chal','plog','stat','goal','cal'));
-- Vergleich ausschalten: einen Typ aus allen eigenen Stat-Docs entfernen (alle Jahre, ein Aufruf). RLS gilt (security invoker).
create or replace function public.jp_stat_drop(p_type text)
returns integer language sql volatile security invoker set search_path = '' as $$
  with u as (
    update public.jp_hh_docs set data = data #- array['w', p_type]
    where coll = 'stat' and data->>'uid' = (select auth.uid())::text and data->'w' ? p_type
    returning 1)
  select count(*)::int from u;
$$;
revoke all on function public.jp_stat_drop(text) from public, anon;
grant execute on function public.jp_stat_drop(text) to authenticated;

-- 9) Kalender: persönlicher Abo-Link (webcal) für App-Termine --------------------------------
-- Token nur über die RPCs, die Tabelle selbst ist für Nutzer gesperrt. Die Edge Function jp-cal-feed liest mit dem Service-Key.
create table if not exists public.jp_cal_feeds (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  token      text not null unique,
  created_at timestamptz not null default now()
);
alter table public.jp_cal_feeds enable row level security;
revoke all on public.jp_cal_feeds from anon, authenticated;

-- 244 Bit Zufall aus zwei UUIDv4 (ohne pgcrypto), 64 Hex-Zeichen
create or replace function public.jp_cal_new_token()
returns text language sql volatile set search_path = '' as $$
  select replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
$$;
create or replace function public.jp_cal_feed_token()
returns text language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v text;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  select f.token into v from public.jp_cal_feeds f where f.user_id = v_uid;
  if v is null then
    insert into public.jp_cal_feeds (user_id, token) values (v_uid, public.jp_cal_new_token()) returning token into v;
  end if;
  return v;
end $$;
create or replace function public.jp_cal_feed_rotate()
returns text language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v text := public.jp_cal_new_token();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  insert into public.jp_cal_feeds (user_id, token) values (v_uid, v)
    on conflict (user_id) do update set token = excluded.token, created_at = now();
  return v;
end $$;
revoke all on function public.jp_cal_new_token(), public.jp_cal_feed_token(), public.jp_cal_feed_rotate() from public, anon, authenticated;
grant execute on function public.jp_cal_feed_token(), public.jp_cal_feed_rotate() to authenticated;
