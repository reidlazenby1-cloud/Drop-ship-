-- =============================================================================
-- Spotter: profiles, photos, prompts
-- Other members never read these tables directly. Cross-user reads go through
-- security-definer functions that return only safe fields (age, never DOB;
-- rounded city distance, never location; never email).
-- =============================================================================

create table private.banned_emails (
  email_hash text primary key,
  reason text not null,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  birthdate date,
  gender public.gender,
  gender_identity text,
  show_me public.gender[] not null default '{}',
  city_id integer references public.cities (id),
  city_label text,
  location extensions.geography (point, 4326),
  height_cm smallint,
  job_title text,
  interests text[] not null default '{}',
  -- Split Sync (signature feature): one training focus per day, Monday first.
  split public.training_focus[] not null default '{}',
  train_window public.training_window,
  train_styles text[] not null default '{}',
  train_level public.training_level,
  -- Derived from prompt answers for compatibility scoring.
  prompt_ids text[] not null default '{}',
  prompt_terms text[] not null default '{}',
  -- Discovery preferences. Premium-only filters are ignored for free members at query time.
  pref_age_min smallint not null default 18,
  pref_age_max smallint not null default 45,
  pref_distance_km smallint not null default 80,
  pref_interests text[] not null default '{}',
  pref_windows public.training_window[] not null default '{}',
  pref_styles text[] not null default '{}',
  pref_levels public.training_level[] not null default '{}',
  pref_min_sync smallint not null default 0,
  pref_shared_rest boolean not null default false,
  distance_unit text not null default 'mi',
  email_on_match boolean not null default true,
  email_on_message boolean not null default true,
  -- Lifecycle and trust & safety.
  status public.profile_status not null default 'onboarding',
  status_reason text,
  suspended_until timestamptz,
  hidden_pending_review boolean not null default false,
  role public.app_role not null default 'user',
  is_demo boolean not null default false,
  premium_comp_until timestamptz,
  guidelines_accepted_at timestamptz,
  onboarded_at timestamptz,
  first_match_seen_at timestamptz,
  boost_ends_at timestamptz,
  last_active_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name check (
    display_name is null
    or (char_length(display_name) between 1 and 30 and display_name ~ '^[[:alpha:]][[:alpha:] .''-]*$')
  ),
  constraint profiles_gender_identity check (gender_identity is null or char_length(gender_identity) between 1 and 40),
  constraint profiles_show_me check (cardinality(show_me) <= 3),
  constraint profiles_height check (height_cm is null or height_cm between 120 and 230),
  constraint profiles_job_title check (job_title is null or char_length(job_title) between 1 and 60),
  constraint profiles_interests check (cardinality(interests) <= 10),
  constraint profiles_split check (cardinality(split) in (0, 7)),
  constraint profiles_train_styles check (cardinality(train_styles) <= 5),
  constraint profiles_pref_age check (pref_age_min >= 18 and pref_age_max <= 99 and pref_age_min <= pref_age_max),
  constraint profiles_pref_distance check (pref_distance_km between 5 and 500),
  constraint profiles_pref_interests check (cardinality(pref_interests) <= 10),
  constraint profiles_pref_min_sync check (pref_min_sync between 0 and 95),
  constraint profiles_distance_unit check (distance_unit in ('mi', 'km'))
);

-- Discovery: candidates are active, in range of a city centroid, in an age band.
create index profiles_discovery_location_idx on public.profiles using gist (location)
  where status = 'active' and not hidden_pending_review;
create index profiles_discovery_birthdate_idx on public.profiles (birthdate)
  where status = 'active' and not hidden_pending_review;
create index profiles_discovery_gender_idx on public.profiles (gender)
  where status = 'active' and not hidden_pending_review;
create index profiles_interests_idx on public.profiles using gin (interests);
create index profiles_created_at_idx on public.profiles (created_at);
create index profiles_last_active_idx on public.profiles (last_active_at desc);
create index profiles_status_idx on public.profiles (status);
create index profiles_is_demo_idx on public.profiles (is_demo) where is_demo;
create index profiles_display_name_trgm_idx on public.profiles using gin (lower(display_name) extensions.gin_trgm_ops);

-- -----------------------------------------------------------------------------
-- Role helpers (used by RLS policies everywhere)
-- -----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin' and status <> 'banned'
  );
$$;

-- -----------------------------------------------------------------------------
-- Photos. Uploads are processed server-side (EXIF/GPS stripped, resized) and
-- registered by the server with the service role. Members never write here.
-- -----------------------------------------------------------------------------
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  path text not null unique,
  thumb_path text not null unique,
  blur_data_url text not null,
  width smallint not null,
  height smallint not null,
  position smallint not null,
  status public.photo_status not null default 'pending',
  rejection_reason text,
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint photos_position_range check (position between 0 and 5),
  constraint photos_user_position_unique unique (user_id, position) deferrable initially immediate
);

create index photos_user_idx on public.photos (user_id, position);
create index photos_pending_idx on public.photos (created_at) where status = 'pending';
create index photos_approved_user_idx on public.photos (user_id) where status = 'approved';

-- -----------------------------------------------------------------------------
-- Prompt answers (exactly 3 per profile once onboarded)
-- -----------------------------------------------------------------------------
create table public.profile_prompts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  position smallint not null,
  prompt_id text not null references public.prompts (id),
  answer text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, position),
  constraint profile_prompts_unique_prompt unique (user_id, prompt_id),
  constraint profile_prompts_position check (position between 0 and 2),
  constraint profile_prompts_answer check (char_length(answer) between 2 and 200)
);

-- -----------------------------------------------------------------------------
-- Visibility: can the current member see this profile at all?
-- Blocked users disappear both ways. Paused profiles stay visible to matches only.
-- -----------------------------------------------------------------------------
create or replace function public.can_view_profile(p_target uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_status public.profile_status;
  v_is_demo boolean;
begin
  if v_uid is null or p_target is null then
    return false;
  end if;
  if p_target = v_uid then
    return true;
  end if;
  if public.is_admin() then
    return true;
  end if;
  select status, is_demo into v_status, v_is_demo from public.profiles where id = p_target;
  if v_status is null or v_status not in ('active', 'paused') then
    return false;
  end if;
  if v_is_demo and not (select show_demo_profiles from public.app_config where id = 1) then
    return false;
  end if;
  if exists (
    select 1 from public.blocks b
    where (b.blocker_id = v_uid and b.blocked_id = p_target)
       or (b.blocker_id = p_target and b.blocked_id = v_uid)
  ) then
    return false;
  end if;
  if v_status = 'paused' then
    return exists (
      select 1 from public.matches m
      where m.user_a = least(v_uid, p_target) and m.user_b = greatest(v_uid, p_target) and m.unmatched_at is null
    );
  end if;
  return true;
end;
$$;

-- -----------------------------------------------------------------------------
-- Triggers
-- -----------------------------------------------------------------------------
create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.profiles_before_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;

  if new.display_name is not null then
    new.display_name := btrim(regexp_replace(new.display_name, '\s+', ' ', 'g'));
    if (tg_op = 'INSERT' or new.display_name is distinct from old.display_name)
       and (public.has_blocked_terms(new.display_name, array['slur', 'profanity']) or public.contains_link(new.display_name)) then
      raise exception 'display_name_not_allowed' using errcode = 'P0001';
    end if;
  end if;

  if new.job_title is not null then
    new.job_title := nullif(btrim(new.job_title), '');
    if new.job_title is not null and (tg_op = 'INSERT' or new.job_title is distinct from old.job_title) then
      perform public.assert_clean_profile_text(new.job_title);
    end if;
  end if;

  if new.gender_identity is not null then
    new.gender_identity := nullif(btrim(new.gender_identity), '');
    if new.gender_identity is not null and (tg_op = 'INSERT' or new.gender_identity is distinct from old.gender_identity) then
      perform public.assert_clean_profile_text(new.gender_identity);
      if public.has_blocked_terms(new.gender_identity, array['profanity']) then
        raise exception 'blocked_language' using errcode = 'P0001';
      end if;
    end if;
  end if;

  -- Location always comes from the chosen city centroid.
  if new.city_id is distinct from (case when tg_op = 'UPDATE' then old.city_id end) then
    if new.city_id is null then
      new.location := null;
      new.city_label := null;
    else
      select c.location, c.label into new.location, new.city_label from public.cities c where c.id = new.city_id;
      if new.location is null then
        raise exception 'city_not_found' using errcode = 'P0001';
      end if;
    end if;
  end if;

  -- Date of birth is set once (through set_birthdate). Only staff can correct it afterwards.
  if tg_op = 'UPDATE' and old.birthdate is not null and new.birthdate is distinct from old.birthdate
     and coalesce(current_setting('spotter.allow_birthdate_change', true), '') <> 'on' then
    raise exception 'birthdate_locked' using errcode = 'P0001';
  end if;
  if new.birthdate is not null and new.birthdate > (current_date - interval '18 years')::date then
    raise exception 'underage' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

create trigger profiles_before_write
before insert or update on public.profiles
for each row execute function private.profiles_before_write();

create trigger profile_prompts_touch
before update on public.profile_prompts
for each row execute function private.touch_updated_at();

-- New auth user -> profile row. Enforces: banned identities, signup velocity, and the 18+ gate
-- for email signups (DOB is passed as user metadata). OAuth signups set DOB in onboarding.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_birthdate date;
  v_name text;
  v_recent integer;
  v_max integer;
begin
  if new.email is not null and exists (
    select 1 from private.banned_emails b
    where b.email_hash = encode(extensions.digest(lower(new.email), 'sha256'), 'hex')
      and (b.expires_at is null or b.expires_at > now())
  ) then
    raise exception 'signup_blocked' using errcode = 'P0001';
  end if;

  select max_signups_per_minute into v_max from public.app_config where id = 1;
  select count(*) into v_recent from public.profiles where created_at > now() - interval '1 minute';
  if v_recent >= coalesce(v_max, 120) then
    raise exception 'signup_rate_limited' using errcode = 'P0001';
  end if;

  if v_meta ? 'birthdate' then
    begin
      v_birthdate := (v_meta ->> 'birthdate')::date;
    exception when others then
      v_birthdate := null;
    end;
    if v_birthdate is not null and v_birthdate > (current_date - interval '18 years')::date then
      raise exception 'underage' using errcode = 'P0001';
    end if;
    if v_birthdate is not null and (v_birthdate < (current_date - interval '100 years')::date or v_birthdate > current_date) then
      v_birthdate := null;
    end if;
  end if;

  v_name := nullif(btrim(split_part(coalesce(
    v_meta ->> 'given_name', v_meta ->> 'first_name', v_meta ->> 'name', v_meta ->> 'full_name', ''
  ), ' ', 1)), '');
  if v_name is not null and (
    char_length(v_name) > 30
    or v_name !~ '^[[:alpha:]][[:alpha:] .''-]*$'
    or public.has_blocked_terms(v_name, array['slur', 'profanity'])
  ) then
    v_name := null;
  end if;

  insert into public.profiles (id, birthdate, display_name)
  values (new.id, v_birthdate, v_name);

  return new;
exception
  when check_violation then
    -- A display name from OAuth that fails our rules should never block signup.
    insert into public.profiles (id, birthdate) values (new.id, v_birthdate);
    return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();

-- Keep derived prompt data (ids + stemmed terms) on the profile for fast scoring.
create or replace function private.refresh_prompt_terms(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles p
  set prompt_ids = coalesce((select array_agg(pp.prompt_id order by pp.position) from public.profile_prompts pp where pp.user_id = p_user), '{}'),
      prompt_terms = coalesce((
        select array_agg(distinct t.term)
        from public.profile_prompts pp,
             unnest(tsvector_to_array(to_tsvector('english', pp.answer))) as t (term)
        where pp.user_id = p_user and char_length(t.term) >= 3 and t.term !~ '^[0-9]+$'
      ), '{}')
  where p.id = p_user;
end;
$$;

create or replace function private.profile_prompts_after_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.refresh_prompt_terms(coalesce(new.user_id, old.user_id));
  return null;
end;
$$;

create trigger profile_prompts_after_write
after insert or update or delete on public.profile_prompts
for each row execute function private.profile_prompts_after_write();

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.photos enable row level security;
alter table public.profile_prompts enable row level security;

revoke all on public.profiles, public.photos, public.profile_prompts from anon, authenticated;

-- profiles: you can read and edit your own row (only the columns granted below). Staff can read all.
grant select on public.profiles to authenticated;
grant update (
  display_name, gender_identity, height_cm, job_title,
  pref_age_min, pref_age_max, pref_distance_km, pref_interests,
  pref_windows, pref_styles, pref_levels, pref_min_sync, pref_shared_rest,
  distance_unit, email_on_match, email_on_message
) on public.profiles to authenticated;

create policy "profiles: read own or staff" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- photos: your own (any status); others' only when approved and visible to you.
grant select on public.photos to authenticated;
create policy "photos: read own, staff, or approved and visible" on public.photos
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.is_admin())
    or (status = 'approved' and public.can_view_profile(user_id))
  );

-- prompt answers: visible wherever the profile is visible.
grant select on public.profile_prompts to authenticated;
create policy "profile_prompts: read visible" on public.profile_prompts
  for select to authenticated
  using (user_id = (select auth.uid()) or public.can_view_profile(user_id));

grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.can_view_profile(uuid) to authenticated, service_role;
