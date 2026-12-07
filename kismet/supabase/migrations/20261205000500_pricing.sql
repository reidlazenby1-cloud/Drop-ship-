-- =============================================================================
-- Pricing ladder
--
-- Three tiers: Free, Plus and Select (subscription plans whose lookup key starts with "select_").
-- Stars are weekly, so they can also be sold in packs; boosts are included monthly with Plus and
-- weekly with Select, and sold in packs to anyone. Purchased stars and boosts live in an append-only
-- credit ledger; purchases are keyed on the Stripe Checkout session, so webhook retries and the
-- success page can both grant them without ever granting twice.
--
-- Select perks: priority likes (shown first and ranked higher), 10 daily picks, a weekly boost and
-- more stars.
-- =============================================================================

-- Stars move from a daily to a weekly allowance.
alter table public.app_config rename column free_daily_superlikes to free_weekly_stars;
alter table public.app_config rename column premium_daily_superlikes to plus_weekly_stars;
alter table public.app_config add column select_weekly_stars smallint not null default 10;
alter table public.app_config drop constraint app_config_superlikes;
alter table public.app_config add constraint app_config_stars check (
  free_weekly_stars between 0 and 50 and plus_weekly_stars between 0 and 100 and select_weekly_stars between 0 and 100
);
alter table public.app_config alter column plus_weekly_stars set default 5;
update public.app_config set free_weekly_stars = 1, plus_weekly_stars = 5, select_weekly_stars = 10 where id = 1;

-- -----------------------------------------------------------------------------
-- Tiers
-- -----------------------------------------------------------------------------
create or replace function public.member_tier(p_user uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (
      select 1 from public.subscriptions s
      where s.user_id = p_user
        and s.plan like 'select\_%'
        and (
          s.status in ('active', 'trialing')
          or (s.status = 'past_due' and s.current_period_end > now() - interval '3 days')
        )
    ) then 'select'
    when public.is_premium(p_user) then 'plus'
    else 'free'
  end;
$$;

revoke all on function public.member_tier(uuid) from public, anon, authenticated;
grant execute on function public.member_tier(uuid) to service_role;

-- -----------------------------------------------------------------------------
-- Credit ledger (append-only). Balance = sum(delta).
-- -----------------------------------------------------------------------------
create table public.credit_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('star', 'boost')),
  delta integer not null check (delta <> 0 and delta between -1000 and 1000),
  reason text not null check (reason in ('purchase', 'spend', 'refund', 'grant', 'reversal')),
  ref text,
  created_at timestamptz not null default now()
);

comment on table public.credit_ledger is
  'Purchased stars and boosts. Purchases and reversals carry the Stripe Checkout session id, unique per kind.';

create index credit_ledger_user on public.credit_ledger (user_id, kind);
create unique index credit_ledger_stripe_once on public.credit_ledger (reason, ref, kind)
  where reason in ('purchase', 'reversal');

alter table public.credit_ledger enable row level security;
revoke all on public.credit_ledger from anon, authenticated;
grant select on public.credit_ledger to authenticated;
create policy "credit ledger: read own" on public.credit_ledger
  for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function private.credit_balance(p_user uuid, p_kind text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(delta), 0)::integer from public.credit_ledger where user_id = p_user and kind = p_kind;
$$;

-- Called by the server (webhook or success page). Safe to call any number of times per session.
create or replace function public.grant_credits(p_user uuid, p_kind text, p_amount integer, p_ref text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_rows integer;
begin
  if p_amount is null or p_amount < 1 or p_amount > 1000 then
    raise exception 'invalid_amount' using errcode = 'P0001';
  end if;
  if nullif(btrim(coalesce(p_ref, '')), '') is null then
    raise exception 'ref_required' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.profiles where id = p_user) then
    raise exception 'profile_missing' using errcode = 'P0001';
  end if;
  insert into public.credit_ledger (user_id, kind, delta, reason, ref)
  values (p_user, p_kind, p_amount, 'purchase', p_ref)
  on conflict (reason, ref, kind) where reason in ('purchase', 'reversal') do nothing;
  get diagnostics v_rows = row_count;
  return jsonb_build_object('granted', v_rows > 0, 'balance', private.credit_balance(p_user, p_kind));
end;
$$;

-- A refunded pack takes back whatever of it is still unspent (never below zero).
create or replace function public.reverse_credits(p_ref text)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_purchase public.credit_ledger;
  v_take integer;
  v_total integer := 0;
begin
  for v_purchase in select * from public.credit_ledger where reason = 'purchase' and ref = p_ref loop
    v_take := least(v_purchase.delta, greatest(private.credit_balance(v_purchase.user_id, v_purchase.kind), 0));
    if v_take > 0 then
      insert into public.credit_ledger (user_id, kind, delta, reason, ref)
      values (v_purchase.user_id, v_purchase.kind, -v_take, 'reversal', p_ref)
      on conflict (reason, ref, kind) where reason in ('purchase', 'reversal') do nothing;
      v_total := v_total + v_take;
    end if;
  end loop;
  return v_total;
end;
$$;

-- Support goodwill: staff can add stars or boosts.
create or replace function public.admin_grant_credits(p_user uuid, p_kind text, p_amount integer)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  if p_amount is null or p_amount < 1 or p_amount > 100 then
    raise exception 'invalid_amount' using errcode = 'P0001';
  end if;
  insert into public.credit_ledger (user_id, kind, delta, reason) values (p_user, p_kind, p_amount, 'grant');
  perform private.audit('credits.grant', p_user, p_kind, jsonb_build_object('amount', p_amount));
  return private.credit_balance(p_user, p_kind);
end;
$$;

revoke all on function public.grant_credits(uuid, text, integer, text) from public, anon, authenticated;
revoke all on function public.reverse_credits(text) from public, anon, authenticated;
revoke all on function public.admin_grant_credits(uuid, text, integer) from public, anon;
grant execute on function public.grant_credits(uuid, text, integer, text) to service_role;
grant execute on function public.reverse_credits(text) to service_role;
grant execute on function public.admin_grant_credits(uuid, text, integer) to authenticated;

-- Stars paid for with a credit don't count against the weekly allowance (and are refunded on rewind).
alter table public.swipes add column paid_star boolean not null default false;
-- Boosts included with a plan run on a cooldown; purchased ones don't.
alter table public.boosts add column source text not null default 'included' check (source in ('included', 'credit'));

-- -----------------------------------------------------------------------------
-- Entitlements
-- -----------------------------------------------------------------------------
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
  v_tier text;
  v_premium boolean;
  v_likes integer;
  v_likes_oldest timestamptz;
  v_stars integer;
  v_stars_oldest timestamptz;
  v_star_limit integer;
  v_star_credits integer;
  v_boost_credits integer;
  v_boost_ends timestamptz;
  v_last_included timestamptz;
  v_boost_every interval;
  v_sub public.subscriptions;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select * into v_cfg from public.app_config where id = 1;
  v_tier := public.member_tier(v_uid);
  v_premium := v_tier <> 'free';
  select count(*), min(created_at) into v_likes, v_likes_oldest
  from public.swipes where swiper_id = v_uid and action = 'like' and created_at > now() - interval '24 hours';
  select count(*), min(created_at) into v_stars, v_stars_oldest
  from public.swipes
  where swiper_id = v_uid and action = 'superlike' and not paid_star and created_at > now() - interval '7 days';
  v_star_limit := case v_tier
    when 'select' then v_cfg.select_weekly_stars when 'plus' then v_cfg.plus_weekly_stars else v_cfg.free_weekly_stars
  end;
  v_star_credits := greatest(private.credit_balance(v_uid, 'star'), 0);
  v_boost_credits := greatest(private.credit_balance(v_uid, 'boost'), 0);
  v_boost_every := case v_tier when 'select' then interval '7 days' when 'plus' then interval '30 days' end;
  select boost_ends_at into v_boost_ends from public.profiles where id = v_uid;
  select max(started_at) into v_last_included from public.boosts where user_id = v_uid and source = 'included';
  select * into v_sub from public.subscriptions where user_id = v_uid;

  return jsonb_build_object(
    'tier', v_tier,
    'premium', v_premium,
    'likes_limit', case when v_premium then null else v_cfg.free_daily_likes end,
    'likes_left', case when v_premium then null else greatest(v_cfg.free_daily_likes - v_likes, 0) end,
    'likes_reset_at', case when v_likes_oldest is null then null else v_likes_oldest + interval '24 hours' end,
    'superlikes_limit', v_star_limit,
    -- Everything you can send right now: this week's stars plus purchased ones.
    'superlikes_left', greatest(v_star_limit - v_stars, 0) + v_star_credits,
    'superlikes_reset_at', case when v_stars_oldest is null then null else v_stars_oldest + interval '7 days' end,
    'star_credits', v_star_credits,
    'boost_credits', v_boost_credits,
    'boost_active_until', case when v_boost_ends > now() then v_boost_ends end,
    'boost_available_at', case
      when v_boost_every is null then null
      when v_last_included is null then now()
      else greatest(now(), v_last_included + v_boost_every)
    end,
    'allowances', jsonb_build_object(
      'free_likes', v_cfg.free_daily_likes,
      'free_stars', v_cfg.free_weekly_stars,
      'plus_stars', v_cfg.plus_weekly_stars,
      'select_stars', v_cfg.select_weekly_stars
    ),
    'subscription', case when v_sub.user_id is null then null else jsonb_build_object(
      'status', v_sub.status, 'plan', v_sub.plan, 'current_period_end', v_sub.current_period_end,
      'cancel_at_period_end', v_sub.cancel_at_period_end
    ) end
  );
end;
$$;

-- Included boost first (monthly with Plus, weekly with Select), then a purchased one.
create or replace function public.activate_boost()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me public.profiles := private.require_member(array['active']::public.profile_status[]);
  v_tier text := public.member_tier(v_me.id);
  v_every interval;
  v_last timestamptz;
  v_available timestamptz;
  v_ends timestamptz := now() + interval '30 minutes';
begin
  if v_me.boost_ends_at is not null and v_me.boost_ends_at > now() then
    return jsonb_build_object('status', 'active', 'ends_at', v_me.boost_ends_at);
  end if;

  v_every := case v_tier when 'select' then interval '7 days' when 'plus' then interval '30 days' end;
  if v_every is not null then
    select max(started_at) into v_last from public.boosts where user_id = v_me.id and source = 'included';
    v_available := coalesce(v_last + v_every, now());
    if v_available <= now() then
      insert into public.boosts (user_id, ends_at, source) values (v_me.id, v_ends, 'included');
      update public.profiles set boost_ends_at = v_ends where id = v_me.id;
      return jsonb_build_object('status', 'ok', 'ends_at', v_ends, 'source', 'included');
    end if;
  end if;

  if private.credit_balance(v_me.id, 'boost') > 0 then
    insert into public.credit_ledger (user_id, kind, delta, reason, ref) values (v_me.id, 'boost', -1, 'spend', 'boost');
    insert into public.boosts (user_id, ends_at, source) values (v_me.id, v_ends, 'credit');
    update public.profiles set boost_ends_at = v_ends where id = v_me.id;
    return jsonb_build_object('status', 'ok', 'ends_at', v_ends, 'source', 'credit');
  end if;

  if v_available is not null then
    return jsonb_build_object('status', 'cooldown', 'available_at', v_available);
  end if;
  return jsonb_build_object('status', 'no_boosts');
end;
$$;

-- -----------------------------------------------------------------------------
-- Admin settings (new star names)
-- -----------------------------------------------------------------------------
create or replace function public.admin_update_config(p_config jsonb)
returns public.app_config
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_row public.app_config;
begin
  update public.app_config
  set auto_approve_photos = coalesce((p_config ->> 'auto_approve_photos')::boolean, auto_approve_photos),
      show_demo_profiles = coalesce((p_config ->> 'show_demo_profiles')::boolean, show_demo_profiles),
      free_daily_likes = coalesce((p_config ->> 'free_daily_likes')::smallint, free_daily_likes),
      free_weekly_stars = coalesce((p_config ->> 'free_weekly_stars')::smallint, free_weekly_stars),
      plus_weekly_stars = coalesce((p_config ->> 'plus_weekly_stars')::smallint, plus_weekly_stars),
      select_weekly_stars = coalesce((p_config ->> 'select_weekly_stars')::smallint, select_weekly_stars),
      max_signups_per_minute = coalesce((p_config ->> 'max_signups_per_minute')::integer, max_signups_per_minute),
      updated_at = now(),
      updated_by = v_admin
  where id = 1
  returning * into v_row;
  perform private.audit('config.update', null, null, p_config);
  return v_row;
end;
$$;

-- -----------------------------------------------------------------------------
-- Swipes spend purchased stars, rewind refunds them, Select likes come first, and Select gets 10 picks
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
    -- Weekly stars by tier first, then purchased stars. One member's stars are spent one at a time.
    perform pg_advisory_xact_lock(hashtextextended('stars:' || v_me.id::text, 0));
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

  if v_last.action = 'superlike' and v_last.paid_star then
    insert into public.credit_ledger (user_id, kind, delta, reason, ref)
    values (v_me.id, 'star', 1, 'refund', 'rewind:' || v_last.target_id::text);
  end if;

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
        else jsonb_build_object(
          'locked', true,
          'action', s.action,
          'created_at', s.created_at,
          'blur', (select ph.blur_data_url from public.photos ph where ph.user_id = liker.id and ph.status = 'approved' order by ph.position limit 1)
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
  v_priority uuid[];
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

  -- Likes from Select members are seen first.
  select coalesce(array_agg(x), '{}') into v_priority
  from unnest(v_liked_me) x
  where public.member_tier(x) = 'select';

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
      + case when f.id = any (v_priority) then 15 else 0 end
      + (random() * 8)::numeric
  from filtered f;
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
      where dp.user_id = v_me.id and dp.day = v_day and dp.position > v_unlocked and dp.position <= v_teaser_max
        and t.status = 'active' and not public.is_blocked_pair(v_me.id, t.id)
    ), '[]'::jsonb)
  );
end;
$$;
