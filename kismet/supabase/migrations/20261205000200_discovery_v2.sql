-- =============================================================================
-- Discovery v2: two-sided ranking, fair exposure, a cold-start floor and an impressions log
--
-- v1 cut the candidate list to 400 rows *before* scoring, in no particular order, so in any city with
-- more than 400 eligible people each deck came from an arbitrary subset. v2:
--
--   1. Retrieval: filters as before, then keeps the 600 most promising candidates by a cheap prior
--      (goal and kids fit, recency, whether they already like you, new members) instead of any 600.
--   2. Ranking: Same Page score + "they already like you" + recency, plus three two-sided signals
--      from member_stats (refreshed every 10 minutes):
--        reciprocity     how often they like people (a picky person is less likely to like you back)
--        responsiveness  how often they actually message their matches
--        capacity        a penalty for a big backlog of unanswered likes, so a few popular profiles
--                        don't soak up everyone's likes (and everyone else gets seen)
--      and a cold-start floor: new members get a lift for their first 72 hours / 60 impressions.
--   3. Exploration: 1 in 10 cards is drawn at random from the rest of the pool (flagged in the log),
--      which keeps the ranking honest and gives a future learned model unbiased data.
--   4. Every served card is logged to public.impressions with its position, score and rank.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Impressions (what we showed whom). Written only by discovery functions; never exposed to members.
-- -----------------------------------------------------------------------------
create table public.impressions (
  id bigint generated always as identity primary key,
  viewer_id uuid not null references public.profiles (id) on delete cascade,
  target_id uuid not null references public.profiles (id) on delete cascade,
  shown_at timestamptz not null default now(),
  source text not null default 'deck',
  position smallint not null,
  score smallint,
  rank numeric(7, 2),
  explore boolean not null default false,
  model text not null default 'rank_v2',
  constraint impressions_source check (source in ('deck', 'picks'))
);

create index impressions_target_idx on public.impressions (target_id, shown_at desc);
create index impressions_viewer_idx on public.impressions (viewer_id, shown_at desc);
create index impressions_shown_idx on public.impressions (shown_at);

alter table public.impressions enable row level security;
revoke all on public.impressions from anon, authenticated;

-- -----------------------------------------------------------------------------
-- Member stats (30-day window), smoothed so new members start from sensible priors.
-- -----------------------------------------------------------------------------
create table private.member_stats (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  likes_sent integer not null default 0,
  passes_sent integer not null default 0,
  likes_received integer not null default 0,
  impressions integer not null default 0,
  pending_inbound integer not null default 0,
  matches integer not null default 0,
  matches_messaged integer not null default 0,
  -- P(they like someone they're shown): (likes + 2) / (likes + passes + 5)
  like_rate numeric(5, 4) not null default 0.4,
  -- P(they message a match): (messaged + 1) / (matches + 2)
  responsiveness numeric(5, 4) not null default 0.5,
  -- P(someone likes them when shown): (likes received + 2) / (impressions + 8)
  appeal numeric(5, 4) not null default 0.25,
  updated_at timestamptz not null default now()
);

create or replace function private.refresh_member_stats()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  with members as (
    select id from public.profiles where status in ('active', 'paused')
  ),
  sent as (
    select s.swiper_id as user_id,
      count(*) filter (where s.action in ('like', 'superlike')) as likes,
      count(*) filter (where s.action = 'pass') as passes
    from public.swipes s
    where s.created_at > now() - interval '30 days'
    group by s.swiper_id
  ),
  received as (
    select s.target_id as user_id, count(*) as likes
    from public.swipes s
    where s.action in ('like', 'superlike') and s.created_at > now() - interval '30 days'
    group by s.target_id
  ),
  -- Likes they haven't answered yet (no swipe back), last 14 days.
  pending as (
    select s.target_id as user_id, count(*) as n
    from public.swipes s
    where s.action in ('like', 'superlike')
      and s.created_at > now() - interval '14 days'
      and not exists (select 1 from public.swipes back where back.swiper_id = s.target_id and back.target_id = s.swiper_id)
    group by s.target_id
  ),
  shown as (
    select i.target_id as user_id, count(*) as n
    from public.impressions i
    where i.shown_at > now() - interval '30 days'
    group by i.target_id
  ),
  matched as (
    select x.user_id, count(*) as matches, count(*) filter (where x.messaged) as messaged
    from (
      select m.user_a as user_id, exists (select 1 from public.messages msg where msg.match_id = m.id and msg.sender_id = m.user_a) as messaged
      from public.matches m where m.created_at > now() - interval '90 days'
      union all
      select m.user_b, exists (select 1 from public.messages msg where msg.match_id = m.id and msg.sender_id = m.user_b)
      from public.matches m where m.created_at > now() - interval '90 days'
    ) x
    group by x.user_id
  )
  insert into private.member_stats as ms (
    user_id, likes_sent, passes_sent, likes_received, impressions, pending_inbound, matches, matches_messaged,
    like_rate, responsiveness, appeal, updated_at
  )
  select
    m.id,
    coalesce(sent.likes, 0), coalesce(sent.passes, 0), coalesce(received.likes, 0), coalesce(shown.n, 0),
    coalesce(pending.n, 0), coalesce(matched.matches, 0), coalesce(matched.messaged, 0),
    (coalesce(sent.likes, 0) + 2.0) / (coalesce(sent.likes, 0) + coalesce(sent.passes, 0) + 5.0),
    (coalesce(matched.messaged, 0) + 1.0) / (coalesce(matched.matches, 0) + 2.0),
    least(1.0, (coalesce(received.likes, 0) + 2.0) / (coalesce(shown.n, 0) + 8.0)),
    now()
  from members m
  left join sent on sent.user_id = m.id
  left join received on received.user_id = m.id
  left join pending on pending.user_id = m.id
  left join shown on shown.user_id = m.id
  left join matched on matched.user_id = m.id
  on conflict (user_id) do update set
    likes_sent = excluded.likes_sent,
    passes_sent = excluded.passes_sent,
    likes_received = excluded.likes_received,
    impressions = excluded.impressions,
    pending_inbound = excluded.pending_inbound,
    matches = excluded.matches,
    matches_messaged = excluded.matches_messaged,
    like_rate = excluded.like_rate,
    responsiveness = excluded.responsiveness,
    appeal = excluded.appeal,
    updated_at = excluded.updated_at;

  -- Impressions are training data, not a permanent record.
  delete from public.impressions where shown_at < now() - interval '90 days';
end;
$$;

select cron.schedule('member-stats', '*/10 * * * *', 'select private.refresh_member_stats()');

-- -----------------------------------------------------------------------------
-- Ranking (also used by daily picks). Points, not probabilities, so the weights stay readable:
--   0.55 × Same Page score                        0 … 55
--   they already like you                         +30 (a star: +36)
--   active today / this week / gone 30+ days      +12 / +6 / −25
--   reciprocity: how often they like people       about −7 … +12
--   responsiveness: how often they message matches −5 … +5
--   capacity: unanswered likes waiting for them   0 … −18 (skipped when they already like you)
--   cold-start floor for new members              +12
-- -----------------------------------------------------------------------------
create or replace function private.rank_points(
  p_score integer,
  p_liked_me boolean,
  p_starred_me boolean,
  p_last_active timestamptz,
  p_like_rate numeric,
  p_responsiveness numeric,
  p_pending integer,
  p_new_member boolean
)
returns numeric
language sql
immutable
set search_path = ''
as $$
  select round((
    0.55 * coalesce(p_score, 0)
    + case when p_starred_me then 36 when p_liked_me then 30 else 0 end
    + case
        when p_last_active > now() - interval '1 day' then 12
        when p_last_active > now() - interval '7 days' then 6
        when p_last_active < now() - interval '30 days' then -25
        else 0
      end
    + 25 * (coalesce(p_like_rate, 0.4) - 0.4)
    + 10 * (coalesce(p_responsiveness, 0.5) - 0.5)
    - case when p_liked_me then 0 else 18.0 * coalesce(p_pending, 0) / (coalesce(p_pending, 0) + 15.0) end
    + case when p_new_member then 12 else 0 end
  )::numeric, 2);
$$;

-- -----------------------------------------------------------------------------
-- Discovery deck v2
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
  v_limit integer := least(greatest(coalesce(p_limit, 20), 1), 50);
  v_explore integer;
  v_liked_me uuid[];
  v_starred_me uuid[];
  v_my_goal integer;
  v_my_kids integer;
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
  v_explore := case when v_limit >= 10 then v_limit / 10 else 0 end;
  v_my_goal := public.goal_index(v_me.looking_for);
  v_my_kids := public.kids_stance(v_me.kids);

  -- Who already likes me (one indexed read instead of a lookup per candidate).
  select
    coalesce(array_agg(s.swiper_id), '{}'),
    coalesce(array_agg(s.swiper_id) filter (where s.action = 'superlike'), '{}')
  into v_liked_me, v_starred_me
  from public.swipes s
  where s.target_id = v_me.id and s.action in ('like', 'superlike');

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
    limit 600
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
  ),
  ranked as (
    select *,
      private.rank_points((score ->> 'total')::integer, liked_me, starred_me, (profile).last_active_at,
                          like_rate, responsiveness, pending_inbound, new_member)
        + random() * 8 as rank
    from filtered
  ),
  top as (
    select r.*, false as explore,
      row_number() over (order by r.boosted desc, r.rank desc)::numeric as slot
    from ranked r
    order by r.boosted desc, r.rank desc
    limit v_limit - v_explore
  ),
  explore as (
    -- Exploration cards sit at slots 4.5, 14.5, ... among the ranked ones.
    select r.*, true as explore,
      (row_number() over (order by random()) - 1) * 10 + 4.5 as slot
    from ranked r
    where r.id not in (select id from top)
    order by random()
    limit v_explore
  ),
  served as (
    select *, row_number() over (order by slot) as position
    from (select * from top union all select * from explore) x
  ),
  logged as (
    insert into public.impressions (viewer_id, target_id, source, position, score, rank, explore)
    select v_me.id, s.id, 'deck', s.position, (s.score ->> 'total')::smallint, s.rank, s.explore
    from served s
    returning target_id
  )
  select coalesce(jsonb_agg(
    private.profile_card(v_me, s.profile)
      || jsonb_build_object('superliked_you', s.starred_me, 'new_here', s.new_member)
    order by s.position
  ), '[]'::jsonb)
  into v_result
  from served s;

  return v_result;
end;
$$;

grant execute on function public.discover_profiles(integer, uuid[]) to authenticated;
