-- =============================================================================
-- Spotter: foundation
-- Extensions, enums, secure defaults, app config, reference catalogs and the
-- text-moderation helpers every other migration relies on.
-- =============================================================================

create extension if not exists postgis with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- Internal schema for tables and functions that must never be reachable through the Data API.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to service_role;

-- Secure-by-default: new functions are NOT executable by anon/authenticated unless granted explicitly.
alter default privileges for role postgres revoke execute on functions from public;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated;

-- -----------------------------------------------------------------------------
-- Enums
-- -----------------------------------------------------------------------------
create type public.gender as enum ('woman', 'man', 'nonbinary');
create type public.profile_status as enum ('onboarding', 'active', 'paused', 'suspended', 'banned');
create type public.photo_status as enum ('pending', 'approved', 'rejected');
create type public.swipe_action as enum ('pass', 'like', 'superlike');
create type public.app_role as enum ('user', 'admin');
create type public.report_reason as enum (
  'fake_profile', 'underage', 'harassment', 'inappropriate_content', 'spam_scam', 'hate_speech', 'offline_behavior', 'other'
);
create type public.report_status as enum ('open', 'actioned', 'dismissed');
create type public.notification_type as enum (
  'match', 'message', 'like', 'superlike', 'photo_approved', 'photo_rejected', 'account', 'premium'
);
-- Split Sync: what someone trains on a given day of the week.
create type public.training_focus as enum (
  'rest', 'push', 'pull', 'legs', 'upper', 'lower', 'full_body', 'chest', 'back', 'shoulders', 'arms',
  'glutes', 'core', 'cardio', 'hiit', 'run', 'mobility', 'sport', 'skill'
);
create type public.training_window as enum ('early', 'morning', 'midday', 'afternoon', 'evening', 'late');
create type public.training_level as enum ('new', 'consistent', 'advanced', 'competitor');

-- -----------------------------------------------------------------------------
-- App config (singleton row, admin-editable)
-- -----------------------------------------------------------------------------
create table public.app_config (
  id smallint primary key default 1,
  auto_approve_photos boolean not null default false,
  show_demo_profiles boolean not null default false,
  free_daily_likes smallint not null default 25,
  free_daily_superlikes smallint not null default 1,
  premium_daily_superlikes smallint not null default 5,
  max_signups_per_minute integer not null default 120,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  constraint app_config_singleton check (id = 1),
  constraint app_config_likes check (free_daily_likes between 1 and 500),
  constraint app_config_superlikes check (free_daily_superlikes between 0 and 50 and premium_daily_superlikes between 0 and 50),
  constraint app_config_signups check (max_signups_per_minute between 1 and 100000)
);
insert into public.app_config (id) values (1);

alter table public.app_config enable row level security;
revoke all on public.app_config from anon, authenticated;
grant select on public.app_config to authenticated;
create policy "app_config: members can read" on public.app_config for select to authenticated using (true);

-- -----------------------------------------------------------------------------
-- Cities (GeoNames). People pick a city; we store the city centroid, never GPS.
-- -----------------------------------------------------------------------------
create table public.cities (
  id integer primary key,
  name text not null,
  search_name text not null,
  region_name text,
  region_code text,
  country_code text not null,
  country_name text not null,
  population integer not null default 0,
  lat double precision not null,
  lng double precision not null,
  label text not null,
  location extensions.geography (point, 4326)
);

create or replace function private.cities_set_location()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.location := extensions.st_setsrid(extensions.st_makepoint(new.lng, new.lat), 4326)::extensions.geography;
  return new;
end;
$$;

create trigger cities_set_location
before insert or update of lat, lng on public.cities
for each row execute function private.cities_set_location();

create index cities_search_trgm_idx on public.cities using gin (search_name extensions.gin_trgm_ops);
create index cities_location_idx on public.cities using gist (location);
create index cities_population_idx on public.cities (population desc);

alter table public.cities enable row level security;
revoke all on public.cities from anon, authenticated;
grant select on public.cities to anon, authenticated;
create policy "cities: public reference data" on public.cities for select to anon, authenticated using (true);

-- -----------------------------------------------------------------------------
-- Catalogs: prompts, interests, training styles
-- -----------------------------------------------------------------------------
create table public.prompts (
  id text primary key,
  body text not null,
  category text not null,
  placeholder text not null default '',
  sort_order smallint not null default 0,
  is_active boolean not null default true,
  constraint prompts_id_format check (id ~ '^[a-z0-9_]+$')
);

create table public.interests (
  id text primary key,
  label text not null,
  emoji text not null,
  category text not null,
  sort_order smallint not null default 0,
  is_active boolean not null default true,
  constraint interests_id_format check (id ~ '^[a-z0-9_]+$')
);

create table public.training_styles (
  id text primary key,
  label text not null,
  emoji text not null,
  sort_order smallint not null default 0,
  is_active boolean not null default true,
  constraint training_styles_id_format check (id ~ '^[a-z0-9_]+$')
);

alter table public.prompts enable row level security;
alter table public.interests enable row level security;
alter table public.training_styles enable row level security;
revoke all on public.prompts, public.interests, public.training_styles from anon, authenticated;
grant select on public.prompts, public.interests, public.training_styles to anon, authenticated;
create policy "prompts: public catalog" on public.prompts for select to anon, authenticated using (true);
create policy "interests: public catalog" on public.interests for select to anon, authenticated using (true);
create policy "training_styles: public catalog" on public.training_styles for select to anon, authenticated using (true);

-- -----------------------------------------------------------------------------
-- Moderation helpers
-- -----------------------------------------------------------------------------
-- Patterns are POSIX regexes matched against normalized text with word boundaries.
--   profanity: blocked in openers (first messages, like comments) and display names
--   slur:      blocked everywhere, always
create table private.moderation_terms (
  pattern text primary key,
  kind text not null,
  note text,
  constraint moderation_terms_kind check (kind in ('profanity', 'slur'))
);

-- Normalizes text so "Sh1t", "S.H.I.T" and "shiiiit" all compare the same way.
create or replace function public.moderation_text(p_text text)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  t text;
begin
  t := lower(extensions.unaccent(coalesce(p_text, '')));
  -- leetspeak: 0->o 1->i 3->e 4->a 5->s 7->t 8->b @->a $->s !->i |->l
  t := translate(t, '0134578@$!|', 'oieastbasil');
  t := regexp_replace(t, '[^a-z]+', ' ', 'g');
  -- re-join spaced-out single letters ("f u c k" -> "fuck")
  t := regexp_replace(t, '\m([a-z]) (?=[a-z]\M)', '\1', 'g');
  return ' ' || btrim(t) || ' ';
end;
$$;

create or replace function public.has_blocked_terms(p_text text, p_kinds text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  with normalized as (select public.moderation_text(p_text) as v)
  select exists (
    select 1
    from private.moderation_terms m, normalized n
    where m.kind = any (p_kinds)
      and n.v ~ ('\m' || m.pattern || '\M')
  );
$$;

create or replace function public.contains_link(p_text text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(p_text, '') ~* (
    '(https?://|www\.|bit\.ly|t\.me/|wa\.me/|discord\.gg|'
    || '\m[a-z0-9-]{2,}\.(com|net|org|io|co|me|app|ly|gg|tv|xyz|link|info|biz|us|uk|ca|au|de|fr|site|online|live|club|shop|store|pro|dev|page|to|cc|ws|bio|fans|social|chat|life|world|vip|top|fun|one|space|website|ai|onlyfans)\M)'
  );
$$;

-- Emails and phone numbers. Deliberately conservative so lifting stats ("315 405 495") don't trip it.
create or replace function public.contains_contact_info(p_text text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(p_text, '') ~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}'
      or coalesce(p_text, '') ~ '(\+?[0-9]{1,2}[ .-]?)?\(?[0-9]{3}\)?[ .-]?[0-9]{3}[ .-]?[0-9]{4}([^0-9]|$)'
      or coalesce(p_text, '') ~ '\+[0-9]{1,3}[ .-]?[0-9]{6,14}';
$$;

-- Raises a friendly, machine-readable error when an opener (first message or like comment) breaks the rules.
create or replace function public.assert_clean_opener(p_text text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if public.has_blocked_terms(p_text, array['slur']) then
    raise exception 'blocked_language' using errcode = 'P0001';
  end if;
  if public.contains_link(p_text) or public.contains_contact_info(p_text) then
    raise exception 'first_message_link' using errcode = 'P0001';
  end if;
  if public.has_blocked_terms(p_text, array['profanity']) then
    raise exception 'first_message_profanity' using errcode = 'P0001';
  end if;
end;
$$;

-- Profile text (prompt answers, job title): no slurs, no links, no contact info.
create or replace function public.assert_clean_profile_text(p_text text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if public.has_blocked_terms(p_text, array['slur']) then
    raise exception 'blocked_language' using errcode = 'P0001';
  end if;
  if public.contains_link(p_text) or public.contains_contact_info(p_text) then
    raise exception 'profile_contact_info' using errcode = 'P0001';
  end if;
end;
$$;

-- Safe uuid parsing for things like realtime topics and storage paths.
create or replace function public.try_uuid(p_text text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return p_text::uuid;
exception when others then
  return null;
end;
$$;

grant execute on function public.try_uuid(text) to authenticated, service_role;
grant execute on function public.contains_link(text) to authenticated, service_role;
grant execute on function public.contains_contact_info(text) to authenticated, service_role;
