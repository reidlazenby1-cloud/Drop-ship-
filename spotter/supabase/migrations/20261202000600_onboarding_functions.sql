-- =============================================================================
-- Spotter: onboarding + profile editing functions
-- =============================================================================

-- Internal: the current member's profile, locked, or a clean error.
create or replace function private.require_member(p_allowed public.profile_status[] default array['onboarding', 'active', 'paused']::public.profile_status[])
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles;
begin
  if (select auth.uid()) is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select * into v_profile from public.profiles where id = (select auth.uid()) for update;
  if v_profile.id is null then
    raise exception 'profile_missing' using errcode = 'P0001';
  end if;
  if not (v_profile.status = any (p_allowed)) then
    raise exception 'account_not_active' using errcode = 'P0001';
  end if;
  return v_profile;
end;
$$;

-- -----------------------------------------------------------------------------
-- Date of birth: set exactly once. Under 18 => account is closed and the email
-- is blocked until their 18th birthday.
-- -----------------------------------------------------------------------------
create or replace function public.set_birthdate(p_birthdate date)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles := private.require_member(array['onboarding', 'active', 'paused']::public.profile_status[]);
  v_email text;
begin
  if v_profile.birthdate is not null then
    if v_profile.birthdate = p_birthdate then
      return 'ok';
    end if;
    raise exception 'birthdate_locked' using errcode = 'P0001';
  end if;
  if p_birthdate is null or p_birthdate > current_date or p_birthdate < (current_date - interval '100 years')::date then
    raise exception 'birthdate_invalid' using errcode = 'P0001';
  end if;
  if p_birthdate > (current_date - interval '18 years')::date then
    select email into v_email from auth.users where id = v_profile.id;
    update public.profiles set status = 'banned', status_reason = 'underage_self_reported' where id = v_profile.id;
    if v_email is not null then
      insert into private.banned_emails (email_hash, reason, expires_at)
      values (encode(extensions.digest(lower(v_email), 'sha256'), 'hex'), 'underage', (p_birthdate + interval '18 years'))
      on conflict (email_hash) do update set expires_at = excluded.expires_at, reason = excluded.reason;
    end if;
    return 'underage';
  end if;
  update public.profiles set birthdate = p_birthdate where id = v_profile.id;
  return 'ok';
end;
$$;

-- Basics: first name + DOB (DOB may already be set from signup).
create or replace function public.save_basics(p_display_name text, p_birthdate date)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles := private.require_member();
  v_result text := 'ok';
begin
  if v_profile.birthdate is null or v_profile.birthdate <> p_birthdate then
    v_result := public.set_birthdate(p_birthdate);
    if v_result <> 'ok' then
      return v_result;
    end if;
  end if;
  update public.profiles set display_name = p_display_name where id = v_profile.id;
  return 'ok';
end;
$$;

create or replace function public.save_identity(p_gender public.gender, p_gender_identity text, p_show_me public.gender[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles := private.require_member();
  v_show_me public.gender[];
begin
  if p_gender is null then
    raise exception 'gender_required' using errcode = 'P0001';
  end if;
  select coalesce(array_agg(distinct g order by g), '{}') into v_show_me from unnest(coalesce(p_show_me, '{}')) g where g is not null;
  if cardinality(v_show_me) = 0 then
    raise exception 'show_me_required' using errcode = 'P0001';
  end if;
  update public.profiles
  set gender = p_gender, gender_identity = nullif(btrim(p_gender_identity), ''), show_me = v_show_me
  where id = v_profile.id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Location (city-level only)
-- -----------------------------------------------------------------------------
create or replace function public.search_cities(p_query text, p_limit integer default 8)
returns table (id integer, label text, region_name text, country_name text, population integer)
language sql
stable
security definer
set search_path = ''
as $$
  with q as (select lower(extensions.unaccent(btrim(coalesce(p_query, '')))) as v)
  select c.id, c.label, c.region_name, c.country_name, c.population
  from public.cities c, q
  where char_length(q.v) >= 2
    and (c.search_name like q.v || '%' or c.search_name operator(extensions.%) q.v)
  order by (c.search_name = q.v) desc, (c.search_name like q.v || '%') desc, c.population desc
  limit least(greatest(coalesce(p_limit, 8), 1), 20);
$$;

-- "Use my location": the browser sends coordinates rounded to ~1km; we answer with the nearest
-- listed city and never store the coordinates.
create or replace function public.nearest_city(p_lat double precision, p_lng double precision)
returns table (id integer, label text, region_name text, country_name text, population integer)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.label, c.region_name, c.country_name, c.population
  from public.cities c
  where p_lat between -90 and 90 and p_lng between -180 and 180
  order by c.location operator(extensions.<->) extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography
  limit 1;
$$;

create or replace function public.set_location(p_city_id integer)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles := private.require_member();
  v_label text;
begin
  select label into v_label from public.cities where id = p_city_id;
  if v_label is null then
    raise exception 'city_not_found' using errcode = 'P0001';
  end if;
  update public.profiles set city_id = p_city_id where id = v_profile.id;
  return v_label;
end;
$$;

-- -----------------------------------------------------------------------------
-- Photos
-- -----------------------------------------------------------------------------
-- Called by the server (service role) after it has stripped metadata and resized the upload.
create or replace function public.register_photo(
  p_user uuid, p_path text, p_thumb_path text, p_blur text, p_width integer, p_height integer, p_force_status public.photo_status default null
)
returns public.photos
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
  v_status public.photo_status;
  v_photo public.photos;
begin
  perform 1 from public.profiles where id = p_user and status not in ('banned', 'suspended') for update;
  if not found then
    raise exception 'account_not_active' using errcode = 'P0001';
  end if;
  select count(*) into v_count from public.photos where user_id = p_user;
  if v_count >= 6 then
    raise exception 'photo_limit' using errcode = 'P0001';
  end if;
  if p_path not like p_user::text || '/%' or p_thumb_path not like p_user::text || '/%' then
    raise exception 'invalid_photo_path' using errcode = 'P0001';
  end if;
  v_status := coalesce(
    p_force_status,
    case when (select auto_approve_photos from public.app_config where id = 1) then 'approved'::public.photo_status else 'pending'::public.photo_status end
  );
  insert into public.photos (user_id, path, thumb_path, blur_data_url, width, height, position, status, reviewed_at)
  values (p_user, p_path, p_thumb_path, p_blur, p_width, p_height, v_count, v_status, case when v_status = 'approved' then now() end)
  returning * into v_photo;
  return v_photo;
end;
$$;

create or replace function private.compact_photo_positions(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  set constraints public.photos_user_position_unique deferred;
  update public.photos p
  set position = ranked.new_position
  from (
    select id, (row_number() over (order by position, created_at) - 1)::smallint as new_position
    from public.photos where user_id = p_user
  ) ranked
  where p.id = ranked.id and p.position <> ranked.new_position;
end;
$$;

create or replace function public.reorder_photos(p_photo_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles := private.require_member();
  v_owned integer;
begin
  select count(*) into v_owned from public.photos where user_id = v_profile.id;
  if cardinality(p_photo_ids) <> v_owned
     or (select count(distinct x) from unnest(p_photo_ids) x) <> v_owned
     or exists (select 1 from unnest(p_photo_ids) x where not exists (select 1 from public.photos p where p.id = x and p.user_id = v_profile.id)) then
    raise exception 'invalid_photo_order' using errcode = 'P0001';
  end if;
  set constraints public.photos_user_position_unique deferred;
  update public.photos p
  set position = (o.ord - 1)::smallint
  from unnest(p_photo_ids) with ordinality as o (id, ord)
  where p.id = o.id;
end;
$$;

-- Deletes the row and returns the storage paths (and status, which says which bucket) for the server to remove.
-- Onboarded members must keep at least 3 photos.
create or replace function public.delete_photo(p_photo_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles := private.require_member();
  v_photo public.photos;
  v_count integer;
begin
  select * into v_photo from public.photos where id = p_photo_id and user_id = v_profile.id;
  if v_photo.id is null then
    raise exception 'photo_not_found' using errcode = 'P0001';
  end if;
  select count(*) into v_count from public.photos where user_id = v_profile.id;
  if v_profile.status <> 'onboarding' and v_count <= 3 then
    raise exception 'photo_minimum' using errcode = 'P0001';
  end if;
  delete from public.photos where id = v_photo.id;
  perform private.compact_photo_positions(v_profile.id);
  return jsonb_build_object('status', v_photo.status, 'paths', jsonb_build_array(v_photo.path, v_photo.thumb_path));
end;
$$;

-- -----------------------------------------------------------------------------
-- Prompts, interests, Split Sync
-- -----------------------------------------------------------------------------
-- p_answers: [{"prompt_id": "...", "answer": "..."}, ...] exactly three.
create or replace function public.set_prompts(p_answers jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles := private.require_member();
  v_item jsonb;
  v_pos integer := 0;
  v_answer text;
  v_prompt_id text;
begin
  if jsonb_typeof(p_answers) <> 'array' or jsonb_array_length(p_answers) <> 3 then
    raise exception 'prompts_need_three' using errcode = 'P0001';
  end if;
  if (select count(distinct x ->> 'prompt_id') from jsonb_array_elements(p_answers) x) <> 3 then
    raise exception 'prompts_must_differ' using errcode = 'P0001';
  end if;
  for v_item in select * from jsonb_array_elements(p_answers) loop
    v_prompt_id := v_item ->> 'prompt_id';
    v_answer := btrim(regexp_replace(coalesce(v_item ->> 'answer', ''), '\s+', ' ', 'g'));
    if not exists (select 1 from public.prompts where id = v_prompt_id and is_active) then
      raise exception 'prompt_not_found' using errcode = 'P0001';
    end if;
    if char_length(v_answer) < 2 or char_length(v_answer) > 200 then
      raise exception 'prompt_answer_length' using errcode = 'P0001';
    end if;
    perform public.assert_clean_profile_text(v_answer);
  end loop;

  delete from public.profile_prompts where user_id = v_profile.id;
  for v_item in select * from jsonb_array_elements(p_answers) loop
    insert into public.profile_prompts (user_id, position, prompt_id, answer)
    values (v_profile.id, v_pos, v_item ->> 'prompt_id', btrim(regexp_replace(v_item ->> 'answer', '\s+', ' ', 'g')));
    v_pos := v_pos + 1;
  end loop;
end;
$$;

create or replace function public.set_interests(p_interests text[], p_height_cm integer default null, p_job_title text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles := private.require_member();
  v_clean text[];
begin
  select coalesce(array_agg(distinct i), '{}') into v_clean
  from unnest(coalesce(p_interests, '{}')) i
  where exists (select 1 from public.interests x where x.id = i and x.is_active);
  if cardinality(v_clean) < 3 then
    raise exception 'interests_min' using errcode = 'P0001';
  end if;
  if cardinality(v_clean) > 10 then
    raise exception 'interests_max' using errcode = 'P0001';
  end if;
  update public.profiles
  set interests = v_clean,
      height_cm = p_height_cm,
      job_title = nullif(btrim(coalesce(p_job_title, '')), '')
  where id = v_profile.id;
end;
$$;

create or replace function public.set_training(
  p_split public.training_focus[], p_window public.training_window, p_styles text[], p_level public.training_level
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles := private.require_member();
  v_styles text[];
begin
  if p_split is null or cardinality(p_split) <> 7 or array_position(p_split, null) is not null then
    raise exception 'split_needs_seven_days' using errcode = 'P0001';
  end if;
  if (select count(*) from unnest(p_split) d where d <> 'rest') = 0 then
    raise exception 'split_needs_training_day' using errcode = 'P0001';
  end if;
  if p_window is null or p_level is null then
    raise exception 'training_incomplete' using errcode = 'P0001';
  end if;
  select coalesce(array_agg(distinct s), '{}') into v_styles
  from unnest(coalesce(p_styles, '{}')) s
  where exists (select 1 from public.training_styles t where t.id = s and t.is_active);
  if cardinality(v_styles) < 1 or cardinality(v_styles) > 5 then
    raise exception 'training_styles_count' using errcode = 'P0001';
  end if;
  update public.profiles
  set split = p_split, train_window = p_window, train_styles = v_styles, train_level = p_level
  where id = v_profile.id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Onboarding state + completion
-- -----------------------------------------------------------------------------
create or replace function public.get_onboarding_state()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_p public.profiles;
  v_photos integer;
  v_prompts integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select * into v_p from public.profiles where id = v_uid;
  select count(*) into v_photos from public.photos where user_id = v_uid;
  select count(*) into v_prompts from public.profile_prompts where user_id = v_uid;
  return jsonb_build_object(
    'status', v_p.status,
    'basics', v_p.display_name is not null and v_p.birthdate is not null,
    'identity', v_p.gender is not null and cardinality(v_p.show_me) > 0,
    'location', v_p.city_id is not null,
    'photos', v_photos >= 3,
    'photo_count', v_photos,
    'prompts', v_prompts = 3,
    'interests', cardinality(v_p.interests) >= 3,
    'training', cardinality(v_p.split) = 7 and v_p.train_window is not null and v_p.train_level is not null,
    'pledge', v_p.guidelines_accepted_at is not null
  );
end;
$$;

create or replace function public.complete_onboarding()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles := private.require_member(array['onboarding', 'active', 'paused']::public.profile_status[]);
  v_state jsonb := public.get_onboarding_state();
  v_age integer;
begin
  if v_profile.status <> 'onboarding' then
    return v_profile.status::text;
  end if;
  if not ((v_state ->> 'basics')::boolean and (v_state ->> 'identity')::boolean and (v_state ->> 'location')::boolean
          and (v_state ->> 'photos')::boolean and (v_state ->> 'prompts')::boolean and (v_state ->> 'interests')::boolean
          and (v_state ->> 'training')::boolean) then
    raise exception 'onboarding_incomplete' using errcode = 'P0001';
  end if;
  v_age := extract(year from age(v_profile.birthdate))::integer;
  update public.profiles
  set status = 'active',
      onboarded_at = now(),
      guidelines_accepted_at = coalesce(guidelines_accepted_at, now()),
      pref_age_min = greatest(18, v_age - 7),
      pref_age_max = least(99, v_age + 7)
  where id = v_profile.id;
  return 'active';
end;
$$;

-- Pause hides you from discovery; matches and chats keep working.
create or replace function public.set_paused(p_paused boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles := private.require_member(array['active', 'paused']::public.profile_status[]);
begin
  update public.profiles
  set status = case when p_paused then 'paused'::public.profile_status else 'active'::public.profile_status end
  where id = v_profile.id;
  return case when p_paused then 'paused' else 'active' end;
end;
$$;

grant execute on function
  public.set_birthdate(date),
  public.save_basics(text, date),
  public.save_identity(public.gender, text, public.gender[]),
  public.search_cities(text, integer),
  public.nearest_city(double precision, double precision),
  public.set_location(integer),
  public.reorder_photos(uuid[]),
  public.delete_photo(uuid),
  public.set_prompts(jsonb),
  public.set_interests(text[], integer, text),
  public.set_training(public.training_focus[], public.training_window, text[], public.training_level),
  public.get_onboarding_state(),
  public.complete_onboarding(),
  public.set_paused(boolean)
to authenticated;

grant execute on function public.register_photo(uuid, text, text, text, integer, integer, public.photo_status) to service_role;
