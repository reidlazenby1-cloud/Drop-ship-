-- =============================================================================
-- Spotter: compatibility (Split Sync), discovery, likes, matching, premium perks
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Split Sync scoring
-- -----------------------------------------------------------------------------
-- Muscle-group families. Two different sessions in the same family still "sync" (push vs chest).
create or replace function public.focus_groups(p_focus public.training_focus)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select case p_focus
    when 'push' then array['upper', 'push']
    when 'chest' then array['upper', 'push']
    when 'shoulders' then array['upper', 'push']
    when 'pull' then array['upper', 'pull']
    when 'back' then array['upper', 'pull']
    when 'arms' then array['upper', 'push', 'pull']
    when 'upper' then array['upper', 'push', 'pull']
    when 'legs' then array['lower']
    when 'lower' then array['lower']
    when 'glutes' then array['lower']
    when 'full_body' then array['upper', 'lower', 'full']
    when 'core' then array['full', 'core']
    when 'cardio' then array['conditioning']
    when 'hiit' then array['conditioning']
    when 'run' then array['conditioning']
    when 'sport' then array['conditioning', 'sport']
    when 'mobility' then array['recovery']
    when 'skill' then array['skill']
    else array[]::text[]
  end;
$$;

create or replace function public.window_index(p_window public.training_window)
returns integer
language sql
immutable
set search_path = ''
as $$
  select array_position(enum_range(null::public.training_window), p_window);
$$;

create or replace function public.compat_breakdown(
  a_interests text[], b_interests text[],
  a_prompt_ids text[], b_prompt_ids text[],
  a_terms text[], b_terms text[],
  a_split public.training_focus[], b_split public.training_focus[],
  a_window public.training_window, b_window public.training_window,
  a_styles text[], b_styles text[]
)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_same integer := 0;
  v_related integer := 0;
  v_both_train integer := 0;
  v_shared_rest integer := 0;
  v_a_days integer := 0;
  v_b_days integer := 0;
  v_day numeric := 0;
  v_freq numeric := 0.5;
  v_window numeric;
  v_styles numeric;
  v_sync integer;
  v_shared_interests integer;
  v_interests integer;
  v_shared_prompts integer;
  v_shared_terms integer;
  v_prompts integer;
  v_total integer;
  i integer;
  fa public.training_focus;
  fb public.training_focus;
begin
  if cardinality(a_split) = 7 and cardinality(b_split) = 7 then
    for i in 1..7 loop
      fa := a_split[i];
      fb := b_split[i];
      if fa <> 'rest' then v_a_days := v_a_days + 1; end if;
      if fb <> 'rest' then v_b_days := v_b_days + 1; end if;
      if fa = 'rest' and fb = 'rest' then
        v_shared_rest := v_shared_rest + 1;
        v_day := v_day + 1.0;            -- shared rest day = date night
      elsif fa = 'rest' or fb = 'rest' then
        null;                            -- one trains, one rests: no sync
      elsif fa = fb then
        v_same := v_same + 1;
        v_day := v_day + 1.0;            -- same session: you could literally train together
      elsif public.focus_groups(fa) && public.focus_groups(fb) then
        v_related := v_related + 1;
        v_day := v_day + 0.7;
      else
        v_both_train := v_both_train + 1;
        v_day := v_day + 0.45;
      end if;
    end loop;
    v_day := v_day / 7.0;
    v_freq := 1 - abs(v_a_days - v_b_days) / 7.0;
  else
    v_day := 0.5;
  end if;

  v_window := case
    when a_window is null or b_window is null then 0.5
    when a_window = b_window then 1.0
    when abs(public.window_index(a_window) - public.window_index(b_window)) = 1 then 0.55
    else 0.15
  end;

  if cardinality(a_styles) = 0 or cardinality(b_styles) = 0 then
    v_styles := 0.5;
  else
    v_styles := (select count(*) from (select unnest(a_styles) intersect select unnest(b_styles)) x)::numeric
              / (select count(*) from (select unnest(a_styles) union select unnest(b_styles)) y)::numeric;
  end if;

  v_sync := round(100 * (0.5 * v_day + 0.25 * v_window + 0.15 * v_styles + 0.10 * v_freq));

  v_shared_interests := (select count(*) from (select unnest(a_interests) intersect select unnest(b_interests)) x);
  if cardinality(a_interests) = 0 or cardinality(b_interests) = 0 then
    v_interests := 0;
  else
    v_interests := round(100 * (
      0.75 * least(1.0, v_shared_interests / 4.0)
      + 0.25 * (2.0 * v_shared_interests / (cardinality(a_interests) + cardinality(b_interests)))
    ));
  end if;

  v_shared_prompts := (select count(*) from (select unnest(a_prompt_ids) intersect select unnest(b_prompt_ids)) x);
  v_shared_terms := (select count(*) from (select unnest(a_terms) intersect select unnest(b_terms)) x);
  v_prompts := round(100 * (0.4 * least(1.0, v_shared_prompts / 2.0) + 0.6 * least(1.0, v_shared_terms / 5.0)));

  v_total := round(0.5 * v_sync + 0.3 * v_interests + 0.2 * v_prompts);

  return jsonb_build_object(
    'total', v_total,
    'sync', v_sync,
    'interests', v_interests,
    'prompts', v_prompts,
    'same_days', v_same,
    'related_days', v_related,
    'shared_rest', v_shared_rest,
    'shared_interests', v_shared_interests,
    'shared_prompts', v_shared_prompts
  );
end;
$$;

create or replace function private.compat(p_a public.profiles, p_b public.profiles)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select public.compat_breakdown(
    p_a.interests, p_b.interests, p_a.prompt_ids, p_b.prompt_ids, p_a.prompt_terms, p_b.prompt_terms,
    p_a.split, p_b.split, p_a.train_window, p_b.train_window, p_a.train_styles, p_b.train_styles
  );
$$;

-- -----------------------------------------------------------------------------
-- Profile card: the only shape another member ever receives.
-- No DOB (age only), no email, no coordinates (city label + distance rounded to 5 km).
-- -----------------------------------------------------------------------------
create or replace function private.profile_card(p_viewer public.profiles, p_target public.profiles)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_is_self boolean := p_viewer.id = p_target.id;
  v_km double precision;
  v_distance integer;
begin
  if not v_is_self and p_viewer.location is not null and p_target.location is not null then
    v_km := extensions.st_distance(p_viewer.location, p_target.location) / 1000.0;
    v_distance := case when v_km < 3 then 0 else (ceil(v_km / 5.0) * 5)::integer end;
  end if;

  return jsonb_build_object(
    'id', p_target.id,
    'name', p_target.display_name,
    'age', extract(year from age(p_target.birthdate))::integer,
    'gender', p_target.gender,
    'gender_identity', p_target.gender_identity,
    'city', p_target.city_label,
    'distance_km', v_distance,
    'height_cm', p_target.height_cm,
    'job_title', p_target.job_title,
    'interests', to_jsonb(p_target.interests),
    'split', to_jsonb(p_target.split),
    'train_window', p_target.train_window,
    'train_styles', to_jsonb(p_target.train_styles),
    'train_level', p_target.train_level,
    'active_recently', p_target.last_active_at > now() - interval '24 hours',
    'photos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', ph.id, 'path', ph.path, 'thumb_path', ph.thumb_path, 'blur', ph.blur_data_url,
        'width', ph.width, 'height', ph.height, 'status', ph.status
      ) order by ph.position)
      from public.photos ph
      where ph.user_id = p_target.id and (v_is_self or ph.status = 'approved')
    ), '[]'::jsonb),
    'prompts', coalesce((
      select jsonb_agg(jsonb_build_object('prompt_id', pp.prompt_id, 'prompt', pr.body, 'answer', pp.answer) order by pp.position)
      from public.profile_prompts pp
      join public.prompts pr on pr.id = pp.prompt_id
      where pp.user_id = p_target.id
    ), '[]'::jsonb),
    'score', case when v_is_self then null else private.compat(p_viewer, p_target) end
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- Discovery deck
-- -----------------------------------------------------------------------------
create or replace function public.discover_profiles(p_limit integer default 20, p_exclude uuid[] default '{}')
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me public.profiles;
  v_premium boolean;
  v_show_demo boolean;
  v_my_age integer;
  v_min_birth date;
  v_max_birth date;
  v_result jsonb;
begin
  select * into v_me from public.profiles where id = (select auth.uid());
  if v_me.id is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if v_me.status not in ('active', 'paused') or v_me.location is null then
    return '[]'::jsonb;
  end if;

  v_premium := public.is_premium(v_me.id);
  select show_demo_profiles into v_show_demo from public.app_config where id = 1;
  v_my_age := extract(year from age(v_me.birthdate))::integer;
  v_min_birth := (current_date - make_interval(years => v_me.pref_age_max + 1) + interval '1 day')::date;
  v_max_birth := (current_date - make_interval(years => v_me.pref_age_min))::date;

  with candidates as (
    select c
    from public.profiles c
    where c.status = 'active'
      and not c.hidden_pending_review
      and c.id <> v_me.id
      and (not c.is_demo or v_show_demo)
      and c.gender = any (v_me.show_me)
      and v_me.gender = any (c.show_me)
      and c.birthdate between v_min_birth and v_max_birth
      and v_my_age between c.pref_age_min and c.pref_age_max
      and extensions.st_dwithin(c.location, v_me.location, v_me.pref_distance_km * 1000.0)
      and not (c.id = any (coalesce(p_exclude, '{}')))
      and not exists (select 1 from public.swipes s where s.swiper_id = v_me.id and s.target_id = c.id)
      and not exists (select 1 from public.swipes s where s.swiper_id = c.id and s.target_id = v_me.id and s.action = 'pass')
      and not public.is_blocked_pair(v_me.id, c.id)
      and exists (select 1 from public.photos ph where ph.user_id = c.id and ph.status = 'approved')
      and (cardinality(v_me.pref_interests) = 0 or c.interests && v_me.pref_interests)
      and (not v_premium or cardinality(v_me.pref_windows) = 0 or c.train_window = any (v_me.pref_windows))
      and (not v_premium or cardinality(v_me.pref_styles) = 0 or c.train_styles && v_me.pref_styles)
      and (not v_premium or cardinality(v_me.pref_levels) = 0 or c.train_level = any (v_me.pref_levels))
    limit 400
  ),
  scored as (
    select
      (cand.c).id as id,
      cand.c as profile,
      private.compat(v_me, cand.c) as score,
      exists (
        select 1 from public.swipes s
        where s.swiper_id = (cand.c).id and s.target_id = v_me.id and s.action in ('like', 'superlike')
      ) as liked_me,
      exists (
        select 1 from public.swipes s
        where s.swiper_id = (cand.c).id and s.target_id = v_me.id and s.action = 'superlike'
      ) as superliked_me
    from candidates cand
  ),
  filtered as (
    select *
    from scored
    where (not v_premium or v_me.pref_min_sync = 0 or (score ->> 'sync')::integer >= v_me.pref_min_sync)
      and (not v_premium or not v_me.pref_shared_rest or (score ->> 'shared_rest')::integer > 0)
  ),
  ranked as (
    select *,
      ((profile).boost_ends_at is not null and (profile).boost_ends_at > now()) as boosted,
      (score ->> 'total')::numeric * 0.6
        + case when liked_me then 25 else 0 end
        + case
            when (profile).last_active_at > now() - interval '1 day' then 15
            when (profile).last_active_at > now() - interval '7 days' then 8
            when (profile).last_active_at < now() - interval '30 days' then -25
            else 0
          end
        + random() * 20 as rank
    from filtered
  )
  select coalesce(jsonb_agg(card order by boosted desc, rank desc), '[]'::jsonb)
  into v_result
  from (
    select
      private.profile_card(v_me, r.profile) || jsonb_build_object('superliked_you', r.superliked_me) as card,
      r.boosted,
      r.rank
    from ranked r
    order by r.boosted desc, r.rank desc
    limit least(greatest(coalesce(p_limit, 20), 1), 50)
  ) top;

  return v_result;
end;
$$;

-- Full profile view (deep link from likes, matches, notifications).
create or replace function public.get_profile(p_user uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me public.profiles;
  v_target public.profiles;
  v_match_id uuid;
  v_my_swipe public.swipe_action;
begin
  select * into v_me from public.profiles where id = (select auth.uid());
  if v_me.id is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not public.can_view_profile(p_user) then
    return null;
  end if;
  select * into v_target from public.profiles where id = p_user;
  select m.id into v_match_id from public.matches m
  where m.user_a = least(v_me.id, p_user) and m.user_b = greatest(v_me.id, p_user) and m.unmatched_at is null;
  select s.action into v_my_swipe from public.swipes s where s.swiper_id = v_me.id and s.target_id = p_user;
  return private.profile_card(v_me, v_target)
    || jsonb_build_object(
      'match_id', v_match_id,
      'my_swipe', v_my_swipe,
      'superliked_you', exists (select 1 from public.swipes s where s.swiper_id = p_user and s.target_id = v_me.id and s.action = 'superlike'),
      'is_self', v_me.id = p_user
    );
end;
$$;

-- -----------------------------------------------------------------------------
-- Notifications helpers (internal)
-- -----------------------------------------------------------------------------
create or replace function private.notify(
  p_user uuid, p_type public.notification_type, p_actor uuid, p_match uuid, p_data jsonb, p_email boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.notifications (user_id, type, actor_id, match_id, data, email_status)
  values (p_user, p_type, p_actor, p_match, coalesce(p_data, '{}'::jsonb), case when p_email then 'pending' else 'none' end)
  returning id into v_id;
  return v_id;
end;
$$;

-- Likes are aggregated into one unread notification and never reveal who (that's a premium perk).
create or replace function private.notify_like(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.notifications
  set count = count + 1, updated_at = now()
  where id = (
    select id from public.notifications
    where user_id = p_user and type = 'like' and read_at is null
    order by updated_at desc limit 1
  );
  if not found then
    perform private.notify(p_user, 'like', null, null, '{}'::jsonb, false);
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- Matching
-- -----------------------------------------------------------------------------
create or replace function private.create_match(p_a uuid, p_b uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lo uuid := least(p_a, p_b);
  v_hi uuid := greatest(p_a, p_b);
  v_id uuid;
  v_last public.messages;
begin
  insert into public.matches (user_a, user_b) values (v_lo, v_hi)
  on conflict (user_a, user_b) do nothing
  returning id into v_id;

  if v_id is null then
    select id into v_id from public.matches where user_a = v_lo and user_b = v_hi;
    return v_id;
  end if;

  -- Like comments become the opening messages, oldest first, with the liked photo/prompt as context.
  insert into public.messages (match_id, sender_id, kind, body, context, created_at)
  select v_id, s.swiper_id, 'text', s.comment, s.liked_snapshot, s.created_at
  from public.swipes s
  where s.comment is not null
    and ((s.swiper_id = p_a and s.target_id = p_b) or (s.swiper_id = p_b and s.target_id = p_a))
  order by s.created_at;

  select * into v_last from public.messages where match_id = v_id order by created_at desc limit 1;
  if v_last.id is not null then
    update public.matches
    set last_message_at = v_last.created_at, last_message_preview = left(v_last.body, 120), last_message_sender = v_last.sender_id
    where id = v_id;
  end if;

  perform private.notify(p_a, 'match', p_b, v_id, '{}'::jsonb, true);
  perform private.notify(p_b, 'match', p_a, v_id, '{}'::jsonb, true);
  return v_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Swipe: pass / like / superlike, with quotas, opener filtering and match creation.
-- -----------------------------------------------------------------------------
create or replace function public.swipe(
  p_target uuid,
  p_action public.swipe_action,
  p_comment text default null,
  p_photo_id uuid default null,
  p_prompt_id text default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me public.profiles;
  v_target public.profiles;
  v_cfg public.app_config;
  v_premium boolean;
  v_count integer;
  v_limit integer;
  v_oldest timestamptz;
  v_comment text := nullif(btrim(coalesce(p_comment, '')), '');
  v_snapshot jsonb;
  v_match_id uuid;
begin
  select * into v_me from public.profiles where id = (select auth.uid());
  if v_me.id is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if v_me.status not in ('active', 'paused') then
    raise exception 'account_not_active' using errcode = 'P0001';
  end if;
  if p_target is null or p_target = v_me.id then
    raise exception 'invalid_target' using errcode = 'P0001';
  end if;

  -- Serialize swipes between the same two people so simultaneous mutual likes always match.
  perform pg_advisory_xact_lock(hashtextextended(least(v_me.id, p_target)::text || greatest(v_me.id, p_target)::text, 0));

  select * into v_target from public.profiles where id = p_target;
  select * into v_cfg from public.app_config where id = 1;
  if v_target.id is null or v_target.status <> 'active' or v_target.hidden_pending_review
     or (v_target.is_demo and not v_cfg.show_demo_profiles)
     or not (v_target.gender = any (v_me.show_me) and v_me.gender = any (v_target.show_me))
     or public.is_blocked_pair(v_me.id, p_target) then
    raise exception 'profile_unavailable' using errcode = 'P0001';
  end if;

  if exists (select 1 from public.swipes where swiper_id = v_me.id and target_id = p_target) then
    return jsonb_build_object('status', 'already_swiped');
  end if;

  -- Burst limit for everyone (bots swipe faster than thumbs).
  select count(*) into v_count from public.swipes where swiper_id = v_me.id and created_at > now() - interval '1 minute';
  if v_count >= 60 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  v_premium := public.is_premium(v_me.id);

  if p_action = 'like' then
    select count(*), min(created_at) into v_count, v_oldest
    from public.swipes
    where swiper_id = v_me.id and action = 'like' and created_at > now() - interval '24 hours';
    if not v_premium and v_count >= v_cfg.free_daily_likes then
      return jsonb_build_object('status', 'limit_reached', 'kind', 'like', 'resets_at', v_oldest + interval '24 hours');
    end if;
    if v_premium and v_count >= 1000 then
      raise exception 'rate_limited' using errcode = 'P0001';
    end if;
  elsif p_action = 'superlike' then
    v_limit := case when v_premium then v_cfg.premium_daily_superlikes else v_cfg.free_daily_superlikes end;
    select count(*), min(created_at) into v_count, v_oldest
    from public.swipes
    where swiper_id = v_me.id and action = 'superlike' and created_at > now() - interval '24 hours';
    if v_count >= v_limit then
      return jsonb_build_object('status', 'limit_reached', 'kind', 'superlike', 'resets_at', v_oldest + interval '24 hours');
    end if;
  end if;

  if p_action = 'pass' then
    v_comment := null;
  else
    if v_comment is not null then
      if char_length(v_comment) > 150 then
        raise exception 'comment_too_long' using errcode = 'P0001';
      end if;
      perform public.assert_clean_opener(v_comment);
    end if;
    if p_photo_id is not null then
      select jsonb_build_object('kind', 'photo', 'photo_id', ph.id, 'thumb_path', ph.thumb_path, 'blur', ph.blur_data_url)
      into v_snapshot
      from public.photos ph
      where ph.id = p_photo_id and ph.user_id = p_target and ph.status = 'approved';
      if v_snapshot is null then
        raise exception 'invalid_photo' using errcode = 'P0001';
      end if;
    elsif p_prompt_id is not null then
      select jsonb_build_object('kind', 'prompt', 'prompt_id', pp.prompt_id, 'prompt', pr.body, 'answer', pp.answer)
      into v_snapshot
      from public.profile_prompts pp
      join public.prompts pr on pr.id = pp.prompt_id
      where pp.user_id = p_target and pp.prompt_id = p_prompt_id;
      if v_snapshot is null then
        raise exception 'invalid_prompt' using errcode = 'P0001';
      end if;
    end if;
  end if;

  insert into public.swipes (swiper_id, target_id, action, comment, liked_photo_id, liked_prompt_id, liked_snapshot)
  values (
    v_me.id, p_target, p_action, v_comment,
    case when p_action <> 'pass' then p_photo_id end,
    case when p_action <> 'pass' and p_photo_id is null then p_prompt_id end,
    v_snapshot
  );

  if p_action = 'pass' then
    return jsonb_build_object('status', 'ok');
  end if;

  if exists (
    select 1 from public.swipes
    where swiper_id = p_target and target_id = v_me.id and action in ('like', 'superlike')
  ) then
    v_match_id := private.create_match(v_me.id, p_target);
    return jsonb_build_object('status', 'match', 'match_id', v_match_id);
  end if;

  if p_action = 'superlike' then
    perform private.notify(p_target, 'superlike', v_me.id, null, coalesce(v_snapshot, '{}'::jsonb), false);
  else
    perform private.notify_like(p_target);
  end if;

  return jsonb_build_object('status', 'ok');
end;
$$;

-- -----------------------------------------------------------------------------
-- Premium perks: rewind, boost, entitlements
-- -----------------------------------------------------------------------------
create or replace function public.rewind_last_swipe()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me public.profiles := private.require_member(array['active', 'paused']::public.profile_status[]);
  v_last public.swipes;
begin
  if not public.is_premium(v_me.id) then
    return jsonb_build_object('status', 'premium_required');
  end if;
  select * into v_last from public.swipes where swiper_id = v_me.id order by created_at desc limit 1;
  if v_last.swiper_id is null or v_last.created_at < now() - interval '24 hours' then
    return jsonb_build_object('status', 'nothing_to_rewind');
  end if;
  if exists (
    select 1 from public.matches m
    where m.user_a = least(v_me.id, v_last.target_id) and m.user_b = greatest(v_me.id, v_last.target_id)
  ) then
    return jsonb_build_object('status', 'already_matched');
  end if;

  delete from public.swipes where swiper_id = v_me.id and target_id = v_last.target_id;

  if v_last.action = 'superlike' then
    delete from public.notifications where user_id = v_last.target_id and type = 'superlike' and actor_id = v_me.id;
  elsif v_last.action = 'like' then
    update public.notifications set count = count - 1
    where user_id = v_last.target_id and type = 'like' and read_at is null and count > 1;
    if not found then
      delete from public.notifications where user_id = v_last.target_id and type = 'like' and read_at is null and count = 1;
    end if;
  end if;

  return jsonb_build_object('status', 'ok', 'action', v_last.action, 'profile', public.get_profile(v_last.target_id));
end;
$$;

create or replace function public.activate_boost()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me public.profiles := private.require_member(array['active']::public.profile_status[]);
  v_last public.boosts;
  v_ends timestamptz := now() + interval '30 minutes';
begin
  if not public.is_premium(v_me.id) then
    return jsonb_build_object('status', 'premium_required');
  end if;
  if v_me.boost_ends_at is not null and v_me.boost_ends_at > now() then
    return jsonb_build_object('status', 'active', 'ends_at', v_me.boost_ends_at);
  end if;
  select * into v_last from public.boosts where user_id = v_me.id order by started_at desc limit 1;
  if v_last.id is not null and v_last.started_at > now() - interval '7 days' then
    return jsonb_build_object('status', 'cooldown', 'available_at', v_last.started_at + interval '7 days');
  end if;
  insert into public.boosts (user_id, ends_at) values (v_me.id, v_ends);
  update public.profiles set boost_ends_at = v_ends where id = v_me.id;
  return jsonb_build_object('status', 'ok', 'ends_at', v_ends);
end;
$$;

create or replace function public.get_entitlements()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_cfg public.app_config;
  v_premium boolean;
  v_likes integer;
  v_likes_oldest timestamptz;
  v_supers integer;
  v_supers_oldest timestamptz;
  v_super_limit integer;
  v_boost_ends timestamptz;
  v_last_boost timestamptz;
  v_sub public.subscriptions;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select * into v_cfg from public.app_config where id = 1;
  v_premium := public.is_premium(v_uid);
  select count(*), min(created_at) into v_likes, v_likes_oldest
  from public.swipes where swiper_id = v_uid and action = 'like' and created_at > now() - interval '24 hours';
  select count(*), min(created_at) into v_supers, v_supers_oldest
  from public.swipes where swiper_id = v_uid and action = 'superlike' and created_at > now() - interval '24 hours';
  v_super_limit := case when v_premium then v_cfg.premium_daily_superlikes else v_cfg.free_daily_superlikes end;
  select boost_ends_at into v_boost_ends from public.profiles where id = v_uid;
  select max(started_at) into v_last_boost from public.boosts where user_id = v_uid;
  select * into v_sub from public.subscriptions where user_id = v_uid;

  return jsonb_build_object(
    'premium', v_premium,
    'likes_limit', case when v_premium then null else v_cfg.free_daily_likes end,
    'likes_left', case when v_premium then null else greatest(v_cfg.free_daily_likes - v_likes, 0) end,
    'likes_reset_at', case when v_likes_oldest is null then null else v_likes_oldest + interval '24 hours' end,
    'superlikes_limit', v_super_limit,
    'superlikes_left', greatest(v_super_limit - v_supers, 0),
    'superlikes_reset_at', case when v_supers_oldest is null then null else v_supers_oldest + interval '24 hours' end,
    'boost_active_until', case when v_boost_ends > now() then v_boost_ends end,
    'boost_available_at', case when v_last_boost is null then now() else greatest(now(), v_last_boost + interval '7 days') end,
    'allowances', jsonb_build_object(
      'free_likes', v_cfg.free_daily_likes,
      'free_superlikes', v_cfg.free_daily_superlikes,
      'max_superlikes', v_cfg.premium_daily_superlikes
    ),
    'subscription', case when v_sub.user_id is null then null else jsonb_build_object(
      'status', v_sub.status, 'plan', v_sub.plan, 'current_period_end', v_sub.current_period_end,
      'cancel_at_period_end', v_sub.cancel_at_period_end
    ) end
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- Who liked you. Superlikes are always revealed (that's the point of a superlike);
-- regular likes are revealed with Spotter Max, otherwise only a blurred teaser.
-- -----------------------------------------------------------------------------
create or replace function public.get_likes_received(p_limit integer default 60)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me public.profiles;
  v_premium boolean;
  v_show_demo boolean;
  v_result jsonb;
begin
  select * into v_me from public.profiles where id = (select auth.uid());
  if v_me.id is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  v_premium := public.is_premium(v_me.id);
  select show_demo_profiles into v_show_demo from public.app_config where id = 1;

  select coalesce(jsonb_agg(item order by sort_key desc), '[]'::jsonb) into v_result
  from (
    select
      case
        when v_premium or s.action = 'superlike' then jsonb_build_object(
          'locked', false,
          'action', s.action,
          'comment', s.comment,
          'liked', s.liked_snapshot,
          'created_at', s.created_at,
          'profile', private.profile_card(v_me, liker)
        )
        else jsonb_build_object(
          'locked', true,
          'action', s.action,
          'created_at', s.created_at,
          'blur', (select ph.blur_data_url from public.photos ph where ph.user_id = liker.id and ph.status = 'approved' order by ph.position limit 1)
        )
      end as item,
      (case when s.action = 'superlike' then 1 else 0 end, s.created_at) as sort_key
    from public.swipes s
    join public.profiles liker on liker.id = s.swiper_id
    where s.target_id = v_me.id
      and s.action in ('like', 'superlike')
      and liker.status = 'active'
      and not liker.hidden_pending_review
      and (not liker.is_demo or v_show_demo)
      and not exists (select 1 from public.swipes mine where mine.swiper_id = v_me.id and mine.target_id = s.swiper_id)
      and not public.is_blocked_pair(v_me.id, s.swiper_id)
    order by (case when s.action = 'superlike' then 1 else 0 end) desc, s.created_at desc
    limit least(greatest(coalesce(p_limit, 60), 1), 200)
  ) likes;

  return jsonb_build_object('premium', v_premium, 'items', v_result);
end;
$$;

create or replace function public.get_like_count()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from public.swipes s
  join public.profiles liker on liker.id = s.swiper_id
  where s.target_id = (select auth.uid())
    and s.action in ('like', 'superlike')
    and liker.status = 'active'
    and not liker.hidden_pending_review
    and (not liker.is_demo or (select show_demo_profiles from public.app_config where id = 1))
    and not exists (select 1 from public.swipes mine where mine.swiper_id = (select auth.uid()) and mine.target_id = s.swiper_id)
    and not public.is_blocked_pair((select auth.uid()), s.swiper_id);
$$;

grant execute on function
  public.focus_groups(public.training_focus),
  public.window_index(public.training_window),
  public.compat_breakdown(text[], text[], text[], text[], text[], text[], public.training_focus[], public.training_focus[], public.training_window, public.training_window, text[], text[]),
  public.discover_profiles(integer, uuid[]),
  public.get_profile(uuid),
  public.swipe(uuid, public.swipe_action, text, uuid, text),
  public.rewind_last_swipe(),
  public.activate_boost(),
  public.get_entitlements(),
  public.get_likes_received(integer),
  public.get_like_count()
to authenticated;
