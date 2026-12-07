-- =============================================================================
-- Today's picks ("Today's Kismet"): a small daily set of your strongest Same Page matches.
--
-- Picked once per member per local day (the day rolls over at local midnight, from the city's
-- longitude), from the same ranking as the deck, preferring Same Page scores of 55+. Free members see 3;
-- Kismet Plus shows all 6. Locked picks only reveal their score and a blur placeholder, never a name or
-- photo. Picks from the last 7 days aren't repeated.
--
-- The ranking now lives in private.discovery_ranked(), shared by the deck and the picks.
-- =============================================================================

create table public.daily_picks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  target_id uuid not null references public.profiles (id) on delete cascade,
  position smallint not null,
  score smallint not null,
  created_at timestamptz not null default now(),
  primary key (user_id, day, target_id)
);

create index daily_picks_day_idx on public.daily_picks (day);
create index daily_picks_target_idx on public.daily_picks (target_id);

alter table public.daily_picks enable row level security;
revoke all on public.daily_picks from anon, authenticated;

-- -----------------------------------------------------------------------------
-- Shared ranking: filtered, scored and ranked candidates for one member.
-- -----------------------------------------------------------------------------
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
      -- Free filters: what they're looking for and interests. The rest are premium and ignored for free members.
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
      + (random() * 8)::numeric
  from filtered f;
end;
$$;

-- -----------------------------------------------------------------------------
-- Discovery deck (same behavior as v2, now on the shared ranking)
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
  v_limit integer := least(greatest(coalesce(p_limit, 20), 1), 50);
  v_explore integer;
  v_result jsonb;
begin
  select * into v_me from public.profiles where id = (select auth.uid());
  if v_me.id is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if v_me.status not in ('active', 'paused') or v_me.location is null then
    return '[]'::jsonb;
  end if;
  v_explore := case when v_limit >= 10 then v_limit / 10 else 0 end;

  with ranked as (
    select * from private.discovery_ranked(v_me, p_exclude, 600)
  ),
  top as (
    select r.*, false as explore,
      row_number() over (order by r.o_boosted desc, r.o_rank desc)::numeric as slot
    from ranked r
    order by r.o_boosted desc, r.o_rank desc
    limit v_limit - v_explore
  ),
  explore as (
    -- Exploration cards sit at slots 4.5, 14.5, ... among the ranked ones.
    select r.*, true as explore,
      (row_number() over (order by random()) - 1) * 10 + 4.5 as slot
    from ranked r
    where r.o_id not in (select o_id from top)
    order by random()
    limit v_explore
  ),
  served as (
    select *, row_number() over (order by slot) as position
    from (select * from top union all select * from explore) x
  ),
  logged as (
    insert into public.impressions (viewer_id, target_id, source, position, score, rank, explore)
    select v_me.id, s.o_id, 'deck', s.position, (s.o_score ->> 'total')::smallint, s.o_rank, s.explore
    from served s
    returning target_id
  )
  select coalesce(jsonb_agg(
    private.profile_card(v_me, s.o_profile)
      || jsonb_build_object('superliked_you', s.o_starred_me, 'new_here', s.o_new_member)
    order by s.position
  ), '[]'::jsonb)
  into v_result
  from served s;

  return v_result;
end;
$$;

-- -----------------------------------------------------------------------------
-- Today's picks
-- -----------------------------------------------------------------------------
create or replace function public.get_daily_picks()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me public.profiles;
  v_premium boolean;
  v_lng double precision;
  v_offset interval;
  v_day date;
  v_next timestamptz;
  v_unlocked integer;
begin
  select * into v_me from public.profiles where id = (select auth.uid());
  if v_me.id is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  v_premium := public.is_premium(v_me.id);
  v_unlocked := case when v_premium then 6 else 3 end;
  select c.lng into v_lng from public.cities c where c.id = v_me.city_id;
  -- Local midnight from longitude (15 degrees per hour): close to the real time zone, no tz table needed.
  v_offset := make_interval(mins => round(coalesce(v_lng, 0) * 4)::integer);
  v_day := ((now() at time zone 'UTC') + v_offset)::date;
  v_next := ((v_day + 1)::timestamp - v_offset) at time zone 'UTC';

  if v_me.status not in ('active', 'paused') or v_me.location is null then
    return jsonb_build_object('day', v_day, 'next_at', v_next, 'premium', v_premium, 'unlocked', v_unlocked,
                              'picks', '[]'::jsonb, 'locked', '[]'::jsonb);
  end if;

  if not exists (select 1 from public.daily_picks where user_id = v_me.id and day = v_day) then
    -- Two tabs opening at once must not pick twice.
    perform pg_advisory_xact_lock(hashtextextended('daily_picks:' || v_me.id::text, 0));
    if not exists (select 1 from public.daily_picks where user_id = v_me.id and day = v_day) then
      with ranked as (
        select r.*, row_number() over (order by ((r.o_score ->> 'total')::integer >= 55) desc, r.o_rank desc) as position
        from private.discovery_ranked(
          v_me,
          array(select dp.target_id from public.daily_picks dp where dp.user_id = v_me.id and dp.day > v_day - 7),
          600
        ) r
      ),
      picked as (
        insert into public.daily_picks (user_id, day, target_id, position, score)
        select v_me.id, v_day, r.o_id, r.position, (r.o_score ->> 'total')::smallint
        from ranked r
        where r.position <= 6
        returning target_id, position, score
      )
      insert into public.impressions (viewer_id, target_id, source, position, score, rank)
      select v_me.id, p.target_id, 'picks', p.position, p.score, r.o_rank
      from picked p join ranked r on r.o_id = p.target_id
      where p.position <= v_unlocked;
    end if;
  end if;

  return jsonb_build_object(
    'day', v_day,
    'next_at', v_next,
    'premium', v_premium,
    'unlocked', v_unlocked,
    'picks', coalesce((
      select jsonb_agg(
        private.profile_card(v_me, t)
          || jsonb_build_object(
            'position', dp.position,
            'my_swipe', s.action,
            'match_id', m.id,
            'superliked_you', exists (
              select 1 from public.swipes x where x.swiper_id = t.id and x.target_id = v_me.id and x.action = 'superlike'
            )
          )
        order by dp.position
      )
      from public.daily_picks dp
      join public.profiles t on t.id = dp.target_id
      left join public.swipes s on s.swiper_id = v_me.id and s.target_id = t.id
      left join public.matches m
        on m.user_a = least(v_me.id, t.id) and m.user_b = greatest(v_me.id, t.id) and m.unmatched_at is null
      where dp.user_id = v_me.id and dp.day = v_day and dp.position <= v_unlocked
        and t.status = 'active' and not public.is_blocked_pair(v_me.id, t.id)
    ), '[]'::jsonb),
    -- Teasers: score and a blur placeholder only.
    'locked', coalesce((
      select jsonb_agg(jsonb_build_object(
        'position', dp.position,
        'score', dp.score,
        'blur', (
          select ph.blur_data_url from public.photos ph
          where ph.user_id = t.id and ph.status = 'approved' order by ph.position limit 1
        )
      ) order by dp.position)
      from public.daily_picks dp
      join public.profiles t on t.id = dp.target_id
      where dp.user_id = v_me.id and dp.day = v_day and dp.position > v_unlocked
        and t.status = 'active' and not public.is_blocked_pair(v_me.id, t.id)
    ), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.get_daily_picks() from public, anon;
grant execute on function public.get_daily_picks() to authenticated;
grant execute on function public.discover_profiles(integer, uuid[]) to authenticated;

-- Old picks are only needed for the 7-day no-repeat window.
create or replace function private.prune_daily_picks()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.daily_picks where day < current_date - 14;
$$;

select cron.schedule('daily-picks-prune', '41 4 * * *', 'select private.prune_daily_picks()');
