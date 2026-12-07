-- =============================================================================
-- Security hardening (red-team findings; see docs/SECURITY.md for the threat model and proofs)
--
--   SEC-01  Parallel likes slipped past the free daily cap and the burst limit: swipe() counted, then
--           inserted, without serializing one member's swipes. Swipes now run one at a time per member.
--   SEC-02  "Who likes you" and locked daily picks sent the hidden person's stored blur placeholder, the
--           exact same string as the first photo on their deck card, so a free member could match them
--           byte for byte. Locked teasers now carry a random gradient that says nothing about anyone.
--   SEC-03  discover_profiles() had no rate limit and an unbounded exclude list, so one account could page
--           through every member in range. Calls are rate limited, the exclude list is capped and a
--           member is served at most 3,000 deck cards a day.
--   SEC-04  Reporters could read moderators' notes, actions and user ids on their reports, and any member
--           could read the moderator id on other members' photos. Members now only get the columns they need.
--   SEC-05  Stripe delivers events out of order and retries for days, and the subscription mirror was
--           last-write-wins: a late "active" event could revive a canceled subscription (free Plus forever),
--           and a late event about an old subscription could overwrite a newer live one. Subscription
--           events are now applied in order per subscription, and an ended subscription stays ended.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- SEC-01: one member's swipes run one at a time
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
  v_tier text;
  v_paid boolean := false;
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

  -- One member's swipes run one at a time, so the daily like cap, the burst limit and star spending are
  -- always checked against everything already sent: parallel requests can't all pass the same count.
  -- (Always taken before the pair lock below, so the two locks can't deadlock.)
  perform pg_advisory_xact_lock(hashtextextended('swipes:' || v_me.id::text, 0));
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
    -- Weekly stars by tier first, then purchased stars.
    v_tier := public.member_tier(v_me.id);
    v_limit := case v_tier
      when 'select' then v_cfg.select_weekly_stars
      when 'plus' then v_cfg.plus_weekly_stars
      else v_cfg.free_weekly_stars
    end;
    select count(*), min(created_at) into v_count, v_oldest
    from public.swipes
    where swiper_id = v_me.id and action = 'superlike' and not paid_star and created_at > now() - interval '7 days';
    if v_count >= v_limit then
      if private.credit_balance(v_me.id, 'star') > 0 then
        v_paid := true;
      else
        return jsonb_build_object(
          'status', 'limit_reached', 'kind', 'superlike',
          'resets_at', coalesce(v_oldest + interval '7 days', now() + interval '7 days')
        );
      end if;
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

  insert into public.swipes (swiper_id, target_id, action, comment, liked_photo_id, liked_prompt_id, liked_snapshot, paid_star)
  values (
    v_me.id, p_target, p_action, v_comment,
    case when p_action <> 'pass' then p_photo_id end,
    case when p_action <> 'pass' and p_photo_id is null then p_prompt_id end,
    v_snapshot,
    v_paid
  );
  if v_paid then
    insert into public.credit_ledger (user_id, kind, delta, reason, ref)
    values (v_me.id, 'star', -1, 'spend', 'superlike:' || p_target::text);
  end if;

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
-- SEC-02: locked teasers carry nothing derived from the hidden person
-- -----------------------------------------------------------------------------
-- A soft two-tone gradient (random hue and focal point) in place of a photo placeholder. Random per call,
-- so it can't be matched against a deck card, a profile or an earlier response.
create or replace function private.locked_teaser()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_hue integer := floor(random() * 360)::integer;
  v_svg text;
begin
  v_svg := format(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 20" preserveAspectRatio="none">'
    || '<defs><radialGradient id="g" cx="%s" cy="%s" r="0.8">'
    || '<stop offset="0" stop-color="hsl(%s,46%%,64%%)"/><stop offset="1" stop-color="hsl(%s,34%%,22%%)"/>'
    || '</radialGradient></defs><rect width="16" height="20" fill="url(#g)"/></svg>',
    round((0.3 + random() * 0.4)::numeric, 2),
    round((0.25 + random() * 0.3)::numeric, 2),
    v_hue,
    (v_hue + 35) % 360
  );
  return 'data:image/svg+xml;base64,' || translate(encode(convert_to(v_svg, 'UTF8'), 'base64'), E'\n', '');
end;
$$;

revoke all on function private.locked_teaser() from public;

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
          'priority', public.member_tier(liker.id) = 'select',
          'profile', private.profile_card(v_me, liker)
        )
        -- Locked: when it happened and a placeholder, never anything derived from who it was.
        else jsonb_build_object(
          'locked', true,
          'action', s.action,
          'created_at', s.created_at,
          'blur', private.locked_teaser()
        )
      end as item,
      (
        case when s.action = 'superlike' then 1 else 0 end,
        case when public.member_tier(liker.id) = 'select' then 1 else 0 end,
        s.created_at
      ) as sort_key
    from public.swipes s
    join public.profiles liker on liker.id = s.swiper_id
    where s.target_id = v_me.id
      and s.action in ('like', 'superlike')
      and liker.status = 'active'
      and not liker.hidden_pending_review
      and (not liker.is_demo or v_show_demo)
      and not exists (select 1 from public.swipes mine where mine.swiper_id = v_me.id and mine.target_id = s.swiper_id)
      and not public.is_blocked_pair(v_me.id, s.swiper_id)
    order by
      (case when s.action = 'superlike' then 1 else 0 end) desc,
      (case when public.member_tier(liker.id) = 'select' then 1 else 0 end) desc,
      s.created_at desc
    limit least(greatest(coalesce(p_limit, 60), 1), 200)
  ) likes;

  return jsonb_build_object('premium', v_premium, 'items', v_result);
end;
$$;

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
  v_tier text;
  v_teaser_max integer;
begin
  select * into v_me from public.profiles where id = (select auth.uid());
  if v_me.id is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  v_premium := public.is_premium(v_me.id);
  v_tier := public.member_tier(v_me.id);
  v_unlocked := case v_tier when 'select' then 10 when 'plus' then 6 else 3 end;
  v_teaser_max := case v_tier when 'select' then 10 when 'plus' then 10 else 6 end;
  select c.lng into v_lng from public.cities c where c.id = v_me.city_id;
  -- Local midnight from longitude (15 degrees per hour): close to the real time zone, no tz table needed.
  v_offset := make_interval(mins => round(coalesce(v_lng, 0) * 4)::integer);
  v_day := ((now() at time zone 'UTC') + v_offset)::date;
  v_next := ((v_day + 1)::timestamp - v_offset) at time zone 'UTC';

  if v_me.status not in ('active', 'paused') or v_me.location is null then
    return jsonb_build_object('day', v_day, 'next_at', v_next, 'premium', v_premium, 'tier', v_tier, 'unlocked', v_unlocked,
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
        where r.position <= 10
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
    'tier', v_tier,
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
    -- Teasers: the score and a placeholder only, never anything derived from who it is.
    'locked', coalesce((
      select jsonb_agg(jsonb_build_object(
        'position', dp.position,
        'score', dp.score,
        'blur', private.locked_teaser()
      ) order by dp.position)
      from public.daily_picks dp
      join public.profiles t on t.id = dp.target_id
      where dp.user_id = v_me.id and dp.day = v_day and dp.position > v_unlocked and dp.position <= v_teaser_max
        and t.status = 'active' and not public.is_blocked_pair(v_me.id, t.id)
    ), '[]'::jsonb)
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- SEC-03: discovery can't be used to scrape the member base
-- -----------------------------------------------------------------------------
-- Thumbs fetch a deck every few seconds at most; scripts fetch as fast as they can. Raises rate_limited
-- past 30 decks a minute, and reports whether the member is still under 3,000 deck cards in 24 hours.
create or replace function private.discovery_quota_left(p_user uuid)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.rate_limit_hit('discover:' || p_user::text, 30, 60) then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  return (
    select count(*) < 3000
    from (
      select 1 from public.impressions i
      where i.viewer_id = p_user and i.source = 'deck' and i.shown_at > now() - interval '24 hours'
      limit 3000
    ) served
  );
end;
$$;

revoke all on function private.discovery_quota_left(uuid) from public;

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
  v_exclude uuid[];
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
  if not private.discovery_quota_left(v_me.id) then
    return '[]'::jsonb;
  end if;
  -- The client sends what's already on screen; anything swiped is excluded by the swipes table anyway.
  v_exclude := coalesce(p_exclude[1:1000], '{}');
  v_explore := case when v_limit >= 10 then v_limit / 10 else 0 end;

  with ranked as (
    select * from private.discovery_ranked(v_me, v_exclude, 600)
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
-- SEC-04: members only read the columns they need
-- -----------------------------------------------------------------------------
-- Reports: your own reports and their status, never the moderator, their notes or the evidence snapshot.
revoke select on public.reports from authenticated;
grant select (id, reporter_id, reported_id, reason, details, source, status, created_at) on public.reports to authenticated;

-- Photos: everything a card or your own profile editor needs, never who reviewed them or when.
revoke select on public.photos from authenticated;
grant select (id, user_id, path, thumb_path, blur_data_url, width, height, position, status, rejection_reason, created_at)
  on public.photos to authenticated;

-- -----------------------------------------------------------------------------
-- SEC-05: Stripe subscription events apply in order, and an ended subscription stays ended
-- -----------------------------------------------------------------------------
create table if not exists private.stripe_subscription_events (
  subscription_id text primary key,
  -- created time (Stripe's clock) of the newest event applied for this subscription
  last_event_at timestamptz,
  -- set once Stripe reports the subscription canceled or expired, which it never reverses
  ended_at timestamptz,
  updated_at timestamptz not null default now()
);

comment on table private.stripe_subscription_events is
  'Ordering and terminal state per Stripe subscription, so late or retried webhook events never roll state back.';

-- Webhook only: true when this event is at least as new as the newest one applied for the subscription
-- (ties apply: Stripe timestamps are whole seconds). Records it as the newest.
create or replace function public.claim_subscription_event(p_subscription text, p_event_at timestamptz)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_rows integer;
begin
  if nullif(btrim(coalesce(p_subscription, '')), '') is null or p_event_at is null then
    raise exception 'invalid_event' using errcode = 'P0001';
  end if;
  insert into private.stripe_subscription_events as e (subscription_id, last_event_at)
  values (p_subscription, p_event_at)
  on conflict (subscription_id) do update
  set last_event_at = excluded.last_event_at, updated_at = now()
  where e.last_event_at is null or e.last_event_at <= excluded.last_event_at;
  get diagnostics v_rows = row_count;
  return v_rows > 0;
end;
$$;

revoke all on function public.claim_subscription_event(text, timestamptz) from public, anon, authenticated;
grant execute on function public.claim_subscription_event(text, timestamptz) to service_role;

create or replace function public.upsert_subscription(
  p_user uuid,
  p_customer text,
  p_subscription text,
  p_status text,
  p_price text default null,
  p_plan text default null,
  p_amount_cents integer default null,
  p_currency text default null,
  p_interval text default null,
  p_interval_count integer default null,
  p_period_end timestamptz default null,
  p_cancel_at_period_end boolean default false,
  p_canceled_at timestamptz default null
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_was_premium boolean := public.is_premium(p_user);
  v_paid boolean := p_status in ('active', 'past_due');
  v_ended boolean := p_status in ('canceled', 'incomplete_expired');
  v_current public.subscriptions;
begin
  -- One member's subscription updates apply one at a time.
  perform pg_advisory_xact_lock(hashtextextended('subscription:' || p_user::text, 0));

  -- Stripe never reopens a canceled or expired subscription: a late or retried event can't revive one.
  if not v_ended and exists (
    select 1 from private.stripe_subscription_events e
    where e.subscription_id = p_subscription and e.ended_at is not null
  ) then
    return;
  end if;
  if v_ended and p_subscription is not null then
    insert into private.stripe_subscription_events as e (subscription_id, ended_at)
    values (p_subscription, now())
    on conflict (subscription_id) do update set ended_at = coalesce(e.ended_at, now()), updated_at = now();
  end if;

  -- News about an older subscription never replaces a newer one that is still live.
  select * into v_current from public.subscriptions where user_id = p_user;
  if v_current.stripe_subscription_id is not null
     and v_current.stripe_subscription_id is distinct from p_subscription
     and v_current.status in ('active', 'trialing', 'past_due')
     and p_status not in ('active', 'trialing', 'past_due') then
    return;
  end if;

  insert into public.subscriptions as s (
    user_id, stripe_customer_id, stripe_subscription_id, status, price_id, plan, amount_cents, currency,
    billing_interval, interval_count, current_period_end, cancel_at_period_end, canceled_at, first_paid_at
  )
  values (
    p_user, p_customer, p_subscription, p_status, p_price, p_plan, p_amount_cents, p_currency,
    p_interval, p_interval_count, p_period_end, coalesce(p_cancel_at_period_end, false), p_canceled_at,
    case when v_paid then now() end
  )
  on conflict (user_id) do update
  set stripe_customer_id = coalesce(excluded.stripe_customer_id, s.stripe_customer_id),
      stripe_subscription_id = excluded.stripe_subscription_id,
      status = excluded.status,
      price_id = excluded.price_id,
      plan = excluded.plan,
      amount_cents = excluded.amount_cents,
      currency = excluded.currency,
      billing_interval = excluded.billing_interval,
      interval_count = excluded.interval_count,
      current_period_end = excluded.current_period_end,
      cancel_at_period_end = excluded.cancel_at_period_end,
      canceled_at = excluded.canceled_at,
      first_paid_at = coalesce(s.first_paid_at, case when v_paid then now() end),
      updated_at = now();

  if not v_was_premium and public.is_premium(p_user) then
    perform private.notify(p_user, 'premium', null, null, jsonb_build_object('plan', p_plan), false);
  end if;
end;
$$;
