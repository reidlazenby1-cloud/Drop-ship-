-- =============================================================================
-- Photo verification
--
-- A member asks to verify; the server hands them a random pose (so an old photo can't be reused), they
-- take a selfie copying it within 15 minutes, and a moderator compares it with their profile photos.
-- Approval sets profiles.verified_at, which shows a badge everywhere a name appears, powers a free
-- "verified only" filter and gives a small ranking lift. Selfies live in a private bucket that only the
-- server can read, and are deleted as soon as they are reviewed: only the decision is kept.
--   verification/{user_id}/{verification_id}.jpg
-- =============================================================================

alter type public.notification_type add value if not exists 'verification';

alter table public.profiles
  add column verified_at timestamptz,
  add column pref_verified_only boolean not null default false;

grant update (pref_verified_only) on public.profiles to authenticated;

create index profiles_verified on public.profiles (verified_at) where verified_at is not null;

create table public.verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  pose text not null,
  status text not null default 'awaiting_photo'
    check (status in ('awaiting_photo', 'pending', 'approved', 'rejected', 'expired', 'revoked')),
  selfie_path text,
  created_at timestamptz not null default now(),
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id) on delete set null,
  rejection_reason text
);

comment on table public.verifications is
  'Selfie verification attempts. Members read their status through get_verification(); there is no direct access.';

-- One open attempt per member at a time.
create unique index verifications_one_open on public.verifications (user_id) where status in ('awaiting_photo', 'pending');
create index verifications_queue on public.verifications (submitted_at) where status = 'pending';
create index verifications_user on public.verifications (user_id, created_at desc);

alter table public.verifications enable row level security;
revoke all on public.verifications from anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('verification', 'verification', false, 5242880, array['image/jpeg'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;
-- No storage policies: members never read the bucket, the server uses the service role.

-- -----------------------------------------------------------------------------
-- Poses. The client has the matching copy and artwork (src/lib/verification.ts).
-- -----------------------------------------------------------------------------
create or replace function private.verification_poses()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['peace_sign', 'thumbs_up', 'open_palm', 'point_up', 'call_me', 'ok_sign'];
$$;

-- -----------------------------------------------------------------------------
-- Member RPCs
-- -----------------------------------------------------------------------------

-- Current state for the /verify page.
create or replace function public.get_verification()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me public.profiles := private.require_member();
  v_row public.verifications;
begin
  -- Poses go stale after 15 minutes.
  update public.verifications set status = 'expired'
  where user_id = v_me.id and status = 'awaiting_photo' and created_at < now() - interval '15 minutes';

  if v_me.verified_at is not null then
    return jsonb_build_object('status', 'approved', 'verified_at', v_me.verified_at);
  end if;

  select * into v_row from public.verifications
  where user_id = v_me.id and status <> 'expired'
  order by created_at desc
  limit 1;

  if v_row.id is null or v_row.status in ('approved', 'revoked') then
    return jsonb_build_object('status', 'none');
  end if;
  if v_row.status = 'awaiting_photo' then
    return jsonb_build_object(
      'status', 'awaiting_photo', 'id', v_row.id, 'pose', v_row.pose,
      'expires_at', v_row.created_at + interval '15 minutes'
    );
  end if;
  if v_row.status = 'pending' then
    return jsonb_build_object('status', 'pending', 'submitted_at', v_row.submitted_at);
  end if;
  return jsonb_build_object('status', 'rejected', 'reason', v_row.rejection_reason, 'reviewed_at', v_row.reviewed_at);
end;
$$;

-- Hands out a fresh random pose (never the same as the last attempt).
create or replace function public.start_verification()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me public.profiles := private.require_member(array['active', 'paused']::public.profile_status[]);
  v_last text;
  v_pose text;
  v_row public.verifications;
begin
  if v_me.verified_at is not null then
    raise exception 'already_verified' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.verifications where user_id = v_me.id and status = 'pending') then
    raise exception 'verification_pending' using errcode = 'P0001';
  end if;
  if not public.rate_limit_hit('verify:start:' || v_me.id, 8, 86400) then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  update public.verifications set status = 'expired'
  where user_id = v_me.id and status = 'awaiting_photo';

  select pose into v_last from public.verifications where user_id = v_me.id order by created_at desc limit 1;
  select p into v_pose
  from unnest(private.verification_poses()) p
  where p is distinct from v_last
  order by random()
  limit 1;

  insert into public.verifications (user_id, pose) values (v_me.id, v_pose) returning * into v_row;
  return jsonb_build_object(
    'status', 'awaiting_photo', 'id', v_row.id, 'pose', v_row.pose,
    'expires_at', v_row.created_at + interval '15 minutes'
  );
end;
$$;

-- Called by the server after it has stored the processed selfie (service role only).
create or replace function public.submit_verification(p_user uuid, p_id uuid, p_path text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_row public.verifications;
begin
  select * into v_row from public.verifications where id = p_id and user_id = p_user for update;
  if v_row.id is null then
    raise exception 'verification_not_found' using errcode = 'P0001';
  end if;
  if v_row.status <> 'awaiting_photo' then
    raise exception 'verification_not_open' using errcode = 'P0001';
  end if;
  if v_row.created_at < now() - interval '15 minutes' then
    update public.verifications set status = 'expired' where id = p_id;
    raise exception 'verification_expired' using errcode = 'P0001';
  end if;
  if p_path is null or split_part(p_path, '/', 1) <> p_user::text then
    raise exception 'invalid_path' using errcode = 'P0001';
  end if;

  update public.verifications
  set status = 'pending', selfie_path = p_path, submitted_at = now()
  where id = p_id;
  return jsonb_build_object('status', 'pending', 'submitted_at', now());
end;
$$;

-- -----------------------------------------------------------------------------
-- Staff RPCs
-- -----------------------------------------------------------------------------
create or replace function public.admin_verification_queue(p_limit integer default 60)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return coalesce((
    select jsonb_agg(item order by (item ->> 'submitted_at'))
    from (
      select jsonb_build_object(
        'id', v.id,
        'user_id', v.user_id,
        'display_name', p.display_name,
        'age', extract(year from age(p.birthdate))::integer,
        'city', p.city_label,
        'pose', v.pose,
        'selfie_path', v.selfie_path,
        'submitted_at', v.submitted_at,
        'previous_rejections', (
          select count(*) from public.verifications x where x.user_id = v.user_id and x.status = 'rejected'
        ),
        'open_reports', (
          select count(*) from public.reports r where r.reported_id = v.user_id and r.status = 'open'
        ),
        'photos', coalesce((
          select jsonb_agg(jsonb_build_object('path', ph.path, 'status', ph.status) order by ph.position)
          from public.photos ph where ph.user_id = v.user_id
        ), '[]'::jsonb)
      ) as item
      from public.verifications v
      join public.profiles p on p.id = v.user_id
      where v.status = 'pending'
      order by v.submitted_at
      limit greatest(1, least(coalesce(p_limit, 60), 200))
    ) q
  ), '[]'::jsonb);
end;
$$;

create or replace function public.admin_review_verification(p_id uuid, p_approve boolean, p_reason text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_row public.verifications;
begin
  select * into v_row from public.verifications where id = p_id for update;
  if v_row.id is null then
    raise exception 'verification_not_found' using errcode = 'P0001';
  end if;
  if v_row.status <> 'pending' then
    raise exception 'verification_not_pending' using errcode = 'P0001';
  end if;
  if not p_approve and nullif(btrim(coalesce(p_reason, '')), '') is null then
    raise exception 'reason_required' using errcode = 'P0001';
  end if;

  update public.verifications
  set status = case when p_approve then 'approved' else 'rejected' end,
      reviewed_at = now(),
      reviewed_by = v_admin,
      rejection_reason = case when p_approve then null else p_reason end,
      selfie_path = null
  where id = p_id;

  if p_approve then
    update public.profiles set verified_at = now() where id = v_row.user_id;
  end if;

  perform private.notify(
    v_row.user_id, 'verification', null, null,
    jsonb_build_object('status', case when p_approve then 'approved' else 'rejected' end, 'reason', p_reason), false
  );
  perform private.audit(
    case when p_approve then 'verification.approve' else 'verification.reject' end,
    v_row.user_id, p_id::text, jsonb_build_object('reason', p_reason, 'pose', v_row.pose)
  );
  -- The server deletes the selfie: only the decision is kept.
  return jsonb_build_object('status', case when p_approve then 'approved' else 'rejected' end, 'path', v_row.selfie_path);
end;
$$;

-- Takes a badge away (for example after a confirmed fake-profile report).
create or replace function public.admin_revoke_verification(p_user uuid, p_reason text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  if nullif(btrim(coalesce(p_reason, '')), '') is null then
    raise exception 'reason_required' using errcode = 'P0001';
  end if;
  update public.profiles set verified_at = null where id = p_user and verified_at is not null;
  if not found then
    raise exception 'not_verified' using errcode = 'P0001';
  end if;
  update public.verifications set status = 'revoked'
  where id = (
    select id from public.verifications where user_id = p_user and status = 'approved' order by reviewed_at desc limit 1
  );
  perform private.notify(p_user, 'verification', null, null, jsonb_build_object('status', 'revoked', 'reason', p_reason), false);
  perform private.audit('verification.revoke', p_user, p_user::text, jsonb_build_object('reason', p_reason));
end;
$$;

revoke all on function public.get_verification() from public, anon;
revoke all on function public.start_verification() from public, anon;
revoke all on function public.submit_verification(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.admin_verification_queue(integer) from public, anon;
revoke all on function public.admin_review_verification(uuid, boolean, text) from public, anon;
revoke all on function public.admin_revoke_verification(uuid, text) from public, anon;
grant execute on function public.get_verification() to authenticated;
grant execute on function public.start_verification() to authenticated;
grant execute on function public.submit_verification(uuid, uuid, text) to service_role;
grant execute on function public.admin_verification_queue(integer) to authenticated;
grant execute on function public.admin_review_verification(uuid, boolean, text) to authenticated;
grant execute on function public.admin_revoke_verification(uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- The badge on every card, the filter and the ranking lift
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
    'looking_for', p_target.looking_for,
    'kids', p_target.kids,
    'drinking', p_target.drinking,
    'smoking', p_target.smoking,
    'active_recently', p_target.last_active_at > now() - interval '24 hours',
    'verified', p_target.verified_at is not null,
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

create or replace function private.mini_card(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'name', p.display_name,
    'age', extract(year from age(p.birthdate))::integer,
    'thumb_path', ph.thumb_path,
    'blur', ph.blur_data_url,
    'status', p.status,
    'verified', p.verified_at is not null
  )
  from public.profiles p
  left join lateral (
    select x.thumb_path, x.blur_data_url
    from public.photos x
    where x.user_id = p.id and x.status = 'approved'
    order by x.position
    limit 1
  ) ph on true
  where p.id = p_user;
$$;

create or replace function private.discovery_ranked(p_me public.profiles, p_exclude uuid[] default '{}', p_pool integer default 600)
returns table (
  o_id uuid,
  o_profile public.profiles,
  o_liked_me boolean,
  o_starred_me boolean,
  o_score jsonb,
  o_new_member boolean,
  o_boosted boolean,
  o_rank numeric
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me public.profiles := p_me;
  v_premium boolean := public.is_premium(p_me.id);
  v_show_demo boolean;
  v_my_age integer := extract(year from age(p_me.birthdate))::integer;
  v_min_birth date := (current_date - make_interval(years => p_me.pref_age_max + 1) + interval '1 day')::date;
  v_max_birth date := (current_date - make_interval(years => p_me.pref_age_min))::date;
  v_liked_me uuid[];
  v_starred_me uuid[];
  v_my_goal integer := public.goal_index(p_me.looking_for);
  v_my_kids integer := public.kids_stance(p_me.kids);
begin
  select show_demo_profiles into v_show_demo from public.app_config where id = 1;

  -- Who already likes me (one indexed read instead of a lookup per candidate).
  select
    coalesce(array_agg(s.swiper_id), '{}'),
    coalesce(array_agg(s.swiper_id) filter (where s.action = 'superlike'), '{}')
  into v_liked_me, v_starred_me
  from public.swipes s
  where s.target_id = v_me.id and s.action in ('like', 'superlike');

  return query
  with candidates as (
    select c, (c.id = any (v_liked_me)) as liked_me, (c.id = any (v_starred_me)) as starred_me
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
      -- Free filters: verified only, what they're looking for and interests. The rest are premium and ignored for free members.
      and (not v_me.pref_verified_only or c.verified_at is not null)
      and (cardinality(v_me.pref_goals) = 0 or c.looking_for = any (v_me.pref_goals))
      and (cardinality(v_me.pref_interests) = 0 or c.interests && v_me.pref_interests)
      and (not v_premium or cardinality(v_me.pref_kids) = 0 or c.kids = any (v_me.pref_kids))
      and (not v_premium or cardinality(v_me.pref_drinking) = 0 or c.drinking = any (v_me.pref_drinking))
      and (not v_premium or cardinality(v_me.pref_smoking) = 0 or c.smoking = any (v_me.pref_smoking))
    -- Keep the most promising 600 by a cheap prior, never an arbitrary 600.
    order by
      (c.id = any (v_liked_me)) desc,
      (
        case
          when v_my_goal is null or c.looking_for is null then 20
          else (array[40, 28, 16, 6, 0])[abs(v_my_goal - public.goal_index(c.looking_for)) + 1]
        end
        + case
            when v_my_kids is null or public.kids_stance(c.kids) is null then 8
            when v_my_kids * public.kids_stance(c.kids) = -1 then 0
            else 15
          end
        + case
            when c.last_active_at > now() - interval '1 day' then 15
            when c.last_active_at > now() - interval '7 days' then 8
            when c.last_active_at < now() - interval '30 days' then -25
            else 0
          end
        + case when c.onboarded_at > now() - interval '72 hours' then 10 else 0 end
        + cardinality(array(select unnest(c.interests) intersect select unnest(v_me.interests))) * 3
      ) desc,
      c.last_active_at desc
    limit greatest(coalesce(p_pool, 600), 1)
  ),
  scored as (
    select
      (cand.c).id as id,
      cand.c as profile,
      cand.liked_me,
      cand.starred_me,
      private.compat(v_me, cand.c) as score,
      ms.like_rate,
      ms.responsiveness,
      ms.pending_inbound,
      ((cand.c).onboarded_at > now() - interval '72 hours' and coalesce(ms.impressions, 0) < 60) as new_member,
      ((cand.c).boost_ends_at is not null and (cand.c).boost_ends_at > now()) as boosted
    from candidates cand
    left join private.member_stats ms on ms.user_id = (cand.c).id
  ),
  filtered as (
    select *
    from scored
    where not v_premium or v_me.pref_min_match = 0 or (score ->> 'total')::integer >= v_me.pref_min_match
  )
  select f.id, f.profile, f.liked_me, f.starred_me, f.score, f.new_member, f.boosted,
    private.rank_points((f.score ->> 'total')::integer, f.liked_me, f.starred_me, (f.profile).last_active_at,
                        f.like_rate, f.responsiveness, f.pending_inbound, f.new_member)
      + case when (f.profile).verified_at is not null then 4 else 0 end
      + (random() * 8)::numeric
  from filtered f;
end;
$$;
