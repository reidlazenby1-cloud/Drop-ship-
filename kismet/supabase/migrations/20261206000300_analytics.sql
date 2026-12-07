-- =============================================================================
-- Analytics: a first-party event log, server-side experiments and the Growth dashboard
--
--   public.events          append-only log. Server events come from triggers on the tables that
--                          already record each action (so every client, retry and admin tool is
--                          covered); client events come only through POST /api/events (a strict
--                          allowlist, validated and rate limited). Members can never read it.
--   public.experiments     admin-managed experiments. A member's variant is a pure function of
--                          md5(experiment || ':' || user id), so SQL, the server and any export
--                          agree without a lookup table; the first exposure is logged as an event.
--   admin_growth_*         admin-only dashboard RPCs over a date range (UTC days).
--
-- Triggers are cheap (one insert, a few index probes at most) and failure-safe: each one catches its
-- own errors, so a broken analytics write can never block a like, a message or a payment.
--
-- Retention: raw events are kept for 400 days (13 months, so year-over-year comparisons work), pruned
-- daily in batches by pg_cron. Deleting an account sets user_id to null on its events, and props never
-- carry names, emails, message text or another member's id, so what remains is anonymous.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Event log
-- -----------------------------------------------------------------------------
create table public.events (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (id) on delete set null,
  name text not null,
  props jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint events_name check (name ~ '^[a-z][a-z0-9_]{1,47}$'),
  constraint events_props check (jsonb_typeof(props) = 'object' and pg_column_size(props) <= 4096)
);

comment on table public.events is
  'First-party analytics log (append-only). Written by triggers, the server and POST /api/events; read only by admin RPCs and exports. Kept 400 days.';

-- Append-only and time-ordered, so a BRIN index answers "everything since X" (exports, pruning) at a
-- tiny fraction of a B-tree's size; per-name and per-member reads get B-trees.
create index events_created_brin on public.events using brin (created_at);
create index events_name_created on public.events (name, created_at);
create index events_user_created on public.events (user_id, created_at);
-- One exposure per member per experiment (lets the logger use ON CONFLICT DO NOTHING).
create unique index events_exposure_once on public.events (user_id, (props ->> 'experiment'))
  where name = 'experiment_exposure';
create index events_exposure_experiment on public.events ((props ->> 'experiment'), created_at)
  where name = 'experiment_exposure';

alter table public.events enable row level security;
revoke all on public.events from anon, authenticated;
-- No policies: members can't read or write events. The server writes through the functions below.

-- Raw insert used by the trigger functions (each trigger guards it with its own exception block).
create or replace function private.log_event(p_user uuid, p_name text, p_props jsonb, p_at timestamptz default null)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.events (user_id, name, props, created_at)
  values (p_user, p_name, coalesce(p_props, '{}'::jsonb), coalesce(p_at, now()));
$$;

-- Server-side events (route handlers, webhooks). Service role only.
create or replace function public.track_event(p_user uuid, p_name text, p_props jsonb default '{}'::jsonb)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if p_name is null or p_name !~ '^[a-z][a-z0-9_]{1,47}$' then
    raise exception 'invalid_event' using errcode = 'P0001';
  end if;
  if p_props is not null and jsonb_typeof(p_props) <> 'object' then
    raise exception 'invalid_event' using errcode = 'P0001';
  end if;
  perform private.log_event(p_user, p_name, coalesce(p_props, '{}'::jsonb) || jsonb_build_object('source', 'server'));
end;
$$;

-- Client events, already validated against the allowlist by POST /api/events (src/lib/analytics/events.ts).
-- This is the second line of defense: batch and size limits, a name pattern and a per-member rate limit
-- (60 a minute, 600 an hour). Returns how many were recorded.
create or replace function public.track_client_events(p_user uuid, p_events jsonb)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_n integer;
  v_hits integer;
  v_event jsonb;
begin
  if p_user is null or not exists (select 1 from public.profiles where id = p_user) then
    raise exception 'profile_missing' using errcode = 'P0001';
  end if;
  if p_events is null or jsonb_typeof(p_events) <> 'array' then
    raise exception 'invalid_events' using errcode = 'P0001';
  end if;
  v_n := jsonb_array_length(p_events);
  if v_n = 0 then
    return 0;
  end if;
  if v_n > 20 then
    raise exception 'invalid_events' using errcode = 'P0001';
  end if;
  for v_event in select value from jsonb_array_elements(p_events) loop
    if jsonb_typeof(v_event) <> 'object'
       or coalesce(v_event ->> 'name', '') !~ '^[a-z][a-z0-9_]{1,47}$'
       or jsonb_typeof(coalesce(v_event -> 'props', '{}'::jsonb)) <> 'object'
       or pg_column_size(coalesce(v_event -> 'props', '{}'::jsonb)) > 1024 then
      raise exception 'invalid_events' using errcode = 'P0001';
    end if;
  end loop;

  insert into private.rate_limits as r (bucket, window_start, hits)
  values ('events:m:' || p_user, to_timestamp(floor(extract(epoch from now()) / 60) * 60), v_n)
  on conflict (bucket, window_start) do update set hits = r.hits + excluded.hits
  returning hits into v_hits;
  if v_hits > 60 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  insert into private.rate_limits as r (bucket, window_start, hits)
  values ('events:h:' || p_user, to_timestamp(floor(extract(epoch from now()) / 3600) * 3600), v_n)
  on conflict (bucket, window_start) do update set hits = r.hits + excluded.hits
  returning hits into v_hits;
  if v_hits > 600 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  insert into public.events (user_id, name, props)
  select p_user, e ->> 'name', coalesce(e -> 'props', '{}'::jsonb) || jsonb_build_object('source', 'client')
  from jsonb_array_elements(p_events) e;
  return v_n;
end;
$$;

-- -----------------------------------------------------------------------------
-- Server events from existing tables (triggers). Event timestamps come from the source row where it
-- has one, so backfills and imports land on the right day.
-- -----------------------------------------------------------------------------

-- account_created {provider}
create or replace function private.analytics_profile_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    perform private.log_event(
      new.id, 'account_created',
      jsonb_build_object('provider', coalesce((select u.raw_app_meta_data ->> 'provider' from auth.users u where u.id = new.id), 'email')),
      new.created_at
    );
  exception when others then
    raise warning 'analytics: account_created not recorded (%)', sqlerrm;
  end;
  return null;
end;
$$;

create trigger analytics_profile_created
after insert on public.profiles
for each row execute function private.analytics_profile_created();

-- onboarding_completed {minutes}: minutes from sign-up to a finished profile
create or replace function private.analytics_onboarding_completed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    perform private.log_event(
      new.id, 'onboarding_completed',
      jsonb_build_object('minutes', greatest(0, round(extract(epoch from (new.onboarded_at - new.created_at)) / 60))::integer),
      new.onboarded_at
    );
  exception when others then
    raise warning 'analytics: onboarding_completed not recorded (%)', sqlerrm;
  end;
  return null;
end;
$$;

create trigger analytics_onboarding_completed
after update of onboarded_at on public.profiles
for each row when (old.onboarded_at is null and new.onboarded_at is not null)
execute function private.analytics_onboarding_completed();

-- photo_approved {photo_id, position, auto}: auto is true when the photo went live without review
create or replace function private.analytics_photo_approved()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    perform private.log_event(
      new.user_id, 'photo_approved',
      jsonb_build_object('photo_id', new.id, 'position', new.position, 'auto', tg_op = 'INSERT'),
      coalesce(new.reviewed_at, now())
    );
  exception when others then
    raise warning 'analytics: photo_approved not recorded (%)', sqlerrm;
  end;
  return null;
end;
$$;

create trigger analytics_photo_approved_insert
after insert on public.photos
for each row when (new.status = 'approved')
execute function private.analytics_photo_approved();

create trigger analytics_photo_approved_update
after update of status on public.photos
for each row when (new.status = 'approved' and old.status is distinct from 'approved')
execute function private.analytics_photo_approved();

-- like / star / pass {comment, paid}. Never the other member's id: the swipes table already has it.
create or replace function private.analytics_swipe()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_props jsonb := '{}'::jsonb;
begin
  begin
    if new.comment is not null then
      v_props := v_props || jsonb_build_object('comment', true);
    end if;
    if new.paid_star then
      v_props := v_props || jsonb_build_object('paid', true);
    end if;
    perform private.log_event(
      new.swiper_id,
      case new.action when 'like' then 'like' when 'superlike' then 'star' else 'pass' end,
      v_props,
      new.created_at
    );
  exception when others then
    raise warning 'analytics: swipe not recorded (%)', sqlerrm;
  end;
  return null;
end;
$$;

create trigger analytics_swipe
after insert on public.swipes
for each row execute function private.analytics_swipe();

-- match {match_id}, once for each side
create or replace function private.analytics_match()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    insert into public.events (user_id, name, props, created_at)
    values
      (new.user_a, 'match', jsonb_build_object('match_id', new.id), new.created_at),
      (new.user_b, 'match', jsonb_build_object('match_id', new.id), new.created_at);
  exception when others then
    raise warning 'analytics: match not recorded (%)', sqlerrm;
  end;
  return null;
end;
$$;

create trigger analytics_match
after insert on public.matches
for each row execute function private.analytics_match();

-- first_message {match_id, from_like} and first_reply {match_id, seconds}. Two index probes on
-- (match_id, created_at); a sender's earlier message is usually a few rows back.
create or replace function private.analytics_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_first public.messages;
begin
  if new.sender_id is null then
    return null;
  end if;
  begin
    select * into v_first
    from public.messages m
    where m.match_id = new.match_id
    order by m.created_at, m.id
    limit 1;

    if v_first.id = new.id then
      perform private.log_event(
        new.sender_id, 'first_message',
        jsonb_build_object('match_id', new.match_id, 'from_like', new.context is not null),
        new.created_at
      );
    elsif v_first.sender_id is distinct from new.sender_id
      and not exists (
        select 1 from public.messages m
        where m.match_id = new.match_id
          and m.sender_id = new.sender_id
          and (m.created_at, m.id) < (new.created_at, new.id)
      ) then
      perform private.log_event(
        new.sender_id, 'first_reply',
        jsonb_build_object(
          'match_id', new.match_id,
          'seconds', greatest(0, round(extract(epoch from (new.created_at - v_first.created_at))))::integer
        ),
        new.created_at
      );
    end if;
  exception when others then
    raise warning 'analytics: message not recorded (%)', sqlerrm;
  end;
  return null;
end;
$$;

create trigger analytics_message
after insert on public.messages
for each row execute function private.analytics_message();

-- Subscription lifecycle, with the tier from the plan's lookup-key prefix (the same rule member_tier uses):
--   subscription_started   status enters active / trialing from anything unpaid
--   subscription_changed   plan changes while paid {from_plan, from_tier}
--   subscription_canceled  cancel scheduled at period end, or paid status ends without one {scheduled, involuntary}
--   subscription_resumed   a scheduled cancel is undone
--   subscription_ended     status leaves the paid set (access ends)
create or replace function private.subscription_props(p_sub public.subscriptions)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'plan', p_sub.plan,
    'tier', case when p_sub.plan like 'select\_%' then 'select' when p_sub.plan is not null then 'plus' end,
    'amount_cents', p_sub.amount_cents,
    'currency', p_sub.currency,
    'interval', p_sub.billing_interval,
    'interval_count', p_sub.interval_count
  ));
$$;

create or replace function private.analytics_subscription()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_paid constant text[] := array['active', 'trialing', 'past_due'];
  v_props jsonb := private.subscription_props(new);
  v_was_paid boolean := tg_op = 'UPDATE' and coalesce(old.status = any (v_paid), false);
  v_is_paid boolean := coalesce(new.status = any (v_paid), false);
begin
  begin
    if new.status in ('active', 'trialing') and not v_was_paid then
      perform private.log_event(new.user_id, 'subscription_started', v_props || jsonb_build_object('trial', new.status = 'trialing'));
    end if;
    if tg_op = 'UPDATE' then
      if v_was_paid and v_is_paid and old.plan is distinct from new.plan and old.plan is not null then
        perform private.log_event(
          new.user_id, 'subscription_changed',
          v_props || jsonb_build_object(
            'from_plan', old.plan,
            'from_tier', case when old.plan like 'select\_%' then 'select' else 'plus' end
          )
        );
      end if;
      if v_is_paid and new.cancel_at_period_end and not old.cancel_at_period_end then
        perform private.log_event(new.user_id, 'subscription_canceled', v_props || jsonb_build_object('scheduled', true, 'involuntary', false));
      elsif v_is_paid and v_was_paid and old.cancel_at_period_end and not new.cancel_at_period_end then
        perform private.log_event(new.user_id, 'subscription_resumed', v_props);
      end if;
      if v_was_paid and not v_is_paid then
        if not old.cancel_at_period_end then
          perform private.log_event(
            new.user_id, 'subscription_canceled',
            v_props || jsonb_build_object(
              'scheduled', false,
              'involuntary', old.status = 'past_due' or coalesce(new.status in ('unpaid', 'incomplete_expired'), false)
            )
          );
        end if;
        perform private.log_event(new.user_id, 'subscription_ended', v_props || jsonb_build_object('status', new.status));
      end if;
    end if;
  exception when others then
    raise warning 'analytics: subscription event not recorded (%)', sqlerrm;
  end;
  return null;
end;
$$;

create trigger analytics_subscription_insert
after insert on public.subscriptions
for each row when (new.status in ('active', 'trialing'))
execute function private.analytics_subscription();

create trigger analytics_subscription_update
after update on public.subscriptions
for each row when (
  old.status is distinct from new.status
  or old.cancel_at_period_end is distinct from new.cancel_at_period_end
  or old.plan is distinct from new.plan
)
execute function private.analytics_subscription();

-- pack_purchased {pack, kind, quantity, checkout_session}
create or replace function private.analytics_pack_purchased()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    perform private.log_event(
      new.user_id, 'pack_purchased',
      jsonb_build_object(
        'pack', case new.kind when 'star' then 'stars_' else 'boosts_' end || new.delta,
        'kind', new.kind,
        'quantity', new.delta,
        'checkout_session', new.ref
      ),
      new.created_at
    );
  exception when others then
    raise warning 'analytics: pack_purchased not recorded (%)', sqlerrm;
  end;
  return null;
end;
$$;

create trigger analytics_pack_purchased
after insert on public.credit_ledger
for each row when (new.reason = 'purchase')
execute function private.analytics_pack_purchased();

-- verification_approved {verification_id, review_minutes}
create or replace function private.analytics_verification_approved()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    perform private.log_event(
      new.user_id, 'verification_approved',
      jsonb_strip_nulls(jsonb_build_object(
        'verification_id', new.id,
        'review_minutes', round(extract(epoch from (coalesce(new.reviewed_at, now()) - new.submitted_at)) / 60)::integer
      )),
      coalesce(new.reviewed_at, now())
    );
  exception when others then
    raise warning 'analytics: verification_approved not recorded (%)', sqlerrm;
  end;
  return null;
end;
$$;

create trigger analytics_verification_approved
after update of status on public.verifications
for each row when (new.status = 'approved' and old.status is distinct from 'approved')
execute function private.analytics_verification_approved();

-- report_filed {reason, source}, attributed to the reporter (the report row names who was reported)
create or replace function private.analytics_report_filed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.reporter_id is null then
    return null;
  end if;
  begin
    perform private.log_event(
      new.reporter_id, 'report_filed',
      jsonb_build_object('reason', new.reason, 'source', new.source),
      new.created_at
    );
  exception when others then
    raise warning 'analytics: report_filed not recorded (%)', sqlerrm;
  end;
  return null;
end;
$$;

create trigger analytics_report_filed
after insert on public.reports
for each row execute function private.analytics_report_filed();

-- -----------------------------------------------------------------------------
-- Experiments
-- -----------------------------------------------------------------------------
create or replace function private.valid_variants(p_variants text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_variants is not null
    and cardinality(p_variants) between 2 and 6
    and array_position(p_variants, null) is null
    and (select count(distinct v) from unnest(p_variants) v) = cardinality(p_variants)
    and (select bool_and(v ~ '^[a-z][a-z0-9_]{0,23}$') from unnest(p_variants) v);
$$;

create table public.experiments (
  name text primary key,
  variants text[] not null,
  active boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  constraint experiments_name check (name ~ '^[a-z][a-z0-9_]{1,39}$'),
  constraint experiments_variants check (private.valid_variants(variants)),
  constraint experiments_notes check (notes is null or char_length(notes) <= 1000)
);

comment on table public.experiments is
  'Server-side experiments. Variant = variants[1 + md5(name:user_id) mod n]; exposures are events. Admins manage them at /admin/experiments.';

alter table public.experiments enable row level security;
revoke all on public.experiments from anon, authenticated;

-- Deterministic and uniform: the first 32 bits of md5("<experiment>:<user id>") modulo the number of
-- variants. The same inputs always give the same variant, so exports can recompute it (docs/ANALYTICS.md).
-- To re-randomize, run a new experiment name (for example paywall_copy_v2).
create or replace function public.experiment_variant(p_user uuid, p_experiment text, p_variants text[])
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case
    when p_user is null or p_experiment is null or coalesce(cardinality(p_variants), 0) = 0 then null
    else p_variants[
      1 + (('x' || left(md5(p_experiment || ':' || p_user::text), 8))::bit(32)::bigint % cardinality(p_variants))::integer
    ]
  end;
$$;

-- The variant for a member in an active experiment, logging their first exposure. Null when the
-- experiment doesn't exist or is paused (callers then show the default experience).
-- Use this from SQL (for example ranking code); members call get_experiment_variant().
create or replace function private.assign_experiment(p_user uuid, p_experiment text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_exp public.experiments;
  v_variant text;
begin
  select * into v_exp from public.experiments where name = p_experiment;
  if v_exp.name is null or not v_exp.active or p_user is null then
    return null;
  end if;
  v_variant := public.experiment_variant(p_user, v_exp.name, v_exp.variants);
  begin
    insert into public.events (user_id, name, props)
    values (p_user, 'experiment_exposure', jsonb_build_object('experiment', v_exp.name, 'variant', v_variant))
    on conflict (user_id, (props ->> 'experiment')) where name = 'experiment_exposure' do nothing;
  exception when others then
    raise warning 'analytics: exposure not recorded (%)', sqlerrm;
  end;
  return v_variant;
end;
$$;

create or replace function public.get_experiment_variant(p_experiment text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  return private.assign_experiment(v_uid, p_experiment);
end;
$$;

-- Server code (service role) asks on a member's behalf.
create or replace function public.get_experiment_variant_for(p_user uuid, p_experiment text)
returns text
language sql
volatile
security definer
set search_path = ''
as $$
  select private.assign_experiment(p_user, p_experiment);
$$;

-- Every experiment with per-variant exposures and two outcomes after exposure: a match, and a purchase
-- (subscription started or changed, or a pack).
create or replace function public.admin_experiments()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  perform private.require_admin();
  select coalesce(jsonb_agg(jsonb_build_object(
    'name', e.name,
    'variants', to_jsonb(e.variants),
    'active', e.active,
    'notes', e.notes,
    'created_at', e.created_at,
    'updated_at', e.updated_at,
    'first_exposure_at', (
      select min(x.created_at) from public.events x
      where x.name = 'experiment_exposure' and x.props ->> 'experiment' = e.name
    ),
    'results', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'variant', v.variant,
        'exposed', coalesce(s.exposed, 0),
        'matched', coalesce(s.matched, 0),
        'purchased', coalesce(s.purchased, 0)
      ) order by v.ord), '[]'::jsonb)
      from unnest(e.variants) with ordinality as v (variant, ord)
      left join (
        select x.props ->> 'variant' as variant,
          count(*) as exposed,
          count(*) filter (where exists (
            select 1 from public.events o
            where o.user_id = x.user_id and o.name = 'match' and o.created_at > x.created_at
          )) as matched,
          count(*) filter (where exists (
            select 1 from public.events o
            where o.user_id = x.user_id
              and o.name in ('subscription_started', 'subscription_changed', 'pack_purchased')
              and o.created_at > x.created_at
          )) as purchased
        from public.events x
        join public.profiles p on p.id = x.user_id and not p.is_demo
        where x.name = 'experiment_exposure' and x.props ->> 'experiment' = e.name
        group by 1
      ) s on s.variant = v.variant
    )
  ) order by e.active desc, e.created_at desc), '[]'::jsonb)
  into v_result
  from public.experiments e;
  return v_result;
end;
$$;

-- Create or edit. Variants are locked once anyone has been exposed (changing them would move people
-- between groups mid-test); start a new experiment name instead.
create or replace function public.admin_save_experiment(p_name text, p_variants text[], p_notes text default null, p_active boolean default false)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_name text := lower(btrim(coalesce(p_name, '')));
  v_notes text := nullif(btrim(coalesce(p_notes, '')), '');
  v_existing public.experiments;
  v_row public.experiments;
begin
  if v_name !~ '^[a-z][a-z0-9_]{1,39}$' then
    raise exception 'invalid_experiment_name' using errcode = 'P0001';
  end if;
  if not private.valid_variants(p_variants) then
    raise exception 'invalid_variants' using errcode = 'P0001';
  end if;
  if v_notes is not null and char_length(v_notes) > 1000 then
    raise exception 'notes_too_long' using errcode = 'P0001';
  end if;
  select * into v_existing from public.experiments where name = v_name for update;
  if v_existing.name is not null and v_existing.variants is distinct from p_variants and exists (
    select 1 from public.events where name = 'experiment_exposure' and props ->> 'experiment' = v_name
  ) then
    raise exception 'experiment_started' using errcode = 'P0001';
  end if;

  insert into public.experiments as x (name, variants, notes, active, created_by)
  values (v_name, p_variants, v_notes, coalesce(p_active, false), v_admin)
  on conflict (name) do update
  set variants = excluded.variants, notes = excluded.notes, active = excluded.active, updated_at = now()
  returning * into v_row;

  perform private.audit(
    case when v_existing.name is null then 'experiment.create' else 'experiment.update' end,
    null, v_name, jsonb_build_object('variants', p_variants, 'active', v_row.active)
  );
  return to_jsonb(v_row);
end;
$$;

create or replace function public.admin_set_experiment_active(p_name text, p_active boolean)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  update public.experiments set active = coalesce(p_active, false), updated_at = now() where name = p_name;
  if not found then
    raise exception 'experiment_not_found' using errcode = 'P0001';
  end if;
  perform private.audit(case when p_active then 'experiment.start' else 'experiment.pause' end, null, p_name, '{}'::jsonb);
end;
$$;

-- Drafts only: once anyone has been exposed, the experiment is part of the record.
create or replace function public.admin_delete_experiment(p_name text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  if exists (select 1 from public.events where name = 'experiment_exposure' and props ->> 'experiment' = p_name) then
    raise exception 'experiment_started' using errcode = 'P0001';
  end if;
  delete from public.experiments where name = p_name;
  if not found then
    raise exception 'experiment_not_found' using errcode = 'P0001';
  end if;
  perform private.audit('experiment.delete', null, p_name, '{}'::jsonb);
end;
$$;

-- -----------------------------------------------------------------------------
-- Growth dashboard (admin only). Every RPC takes a range of UTC days, at most 400 days long.
-- Demo profiles are excluded everywhere, as on the Overview.
-- -----------------------------------------------------------------------------
create or replace function private.require_growth_range(p_from date, p_to date)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  if p_from is null or p_to is null or p_from > p_to or p_to - p_from > 400 then
    raise exception 'invalid_range' using errcode = 'P0001';
  end if;
end;
$$;

-- Sign-ups in the range (real accounts: confirmed email or a completed sign-in), with their UTC
-- sign-up day and ISO week (Monday).
create or replace function private.growth_signups(p_from date, p_to date)
returns table (id uuid, created_at timestamptz, onboarded_at timestamptz, signup_day date, week date)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.created_at, p.onboarded_at,
    (p.created_at at time zone 'UTC')::date,
    date_trunc('week', p.created_at at time zone 'UTC')::date
  from public.profiles p
  join auth.users u on u.id = p.id
  where not p.is_demo
    and p.created_at >= (p_from::timestamp at time zone 'UTC')
    and p.created_at < ((p_to + 1)::timestamp at time zone 'UTC')
    and (u.email_confirmed_at is not null or u.last_sign_in_at is not null);
$$;

-- North star: of members who finished onboarding (and whose first 72 hours are over), the share who
-- matched within 72 hours, by weekly sign-up cohort. Members still inside their window are "pending".
create or replace function public.admin_growth_north_star(p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  perform private.require_growth_range(p_from, p_to);
  with cohort as (
    select * from private.growth_signups(p_from, p_to)
  ),
  first_match as (
    select x.uid, min(x.created_at) as at
    from (
      select m.user_a as uid, m.created_at
      from cohort c
      join public.matches m on m.user_a = c.id
      join public.profiles o on o.id = m.user_b and not o.is_demo
      where c.onboarded_at is not null
      union all
      select m.user_b, m.created_at
      from cohort c
      join public.matches m on m.user_b = c.id
      join public.profiles o on o.id = m.user_a and not o.is_demo
      where c.onboarded_at is not null
    ) x
    group by x.uid
  ),
  members as (
    select c.week,
      c.onboarded_at is not null as onboarded,
      c.onboarded_at is not null and c.onboarded_at <= now() - interval '72 hours' as eligible,
      c.onboarded_at is not null and c.onboarded_at > now() - interval '72 hours' as pending,
      fm.at is not null and fm.at <= c.onboarded_at + interval '72 hours' as activated,
      extract(epoch from (fm.at - c.onboarded_at)) / 3600.0 as hours
    from cohort c
    left join first_match fm on fm.uid = c.id
  ),
  weeks as (
    select generate_series(date_trunc('week', p_from::timestamp), p_to::timestamp, interval '1 week')::date as week
  ),
  by_week as (
    select w.week,
      count(m.week) as signups,
      count(*) filter (where m.onboarded) as onboarded,
      count(*) filter (where m.eligible) as eligible,
      count(*) filter (where m.eligible and m.activated) as activated,
      count(*) filter (where m.pending) as pending
    from weeks w
    left join members m on m.week = w.week
    group by w.week
  )
  select jsonb_build_object(
    'weeks', (select coalesce(jsonb_agg(to_jsonb(b) order by b.week), '[]'::jsonb) from by_week b),
    'totals', (
      select jsonb_build_object(
        'signups', count(*),
        'onboarded', count(*) filter (where onboarded),
        'eligible', count(*) filter (where eligible),
        'activated', count(*) filter (where eligible and activated),
        'pending', count(*) filter (where pending),
        'median_hours', round((percentile_cont(0.5) within group (order by hours) filter (where eligible and activated))::numeric, 1)
      )
      from members
    )
  )
  into v_result;
  return v_result;
end;
$$;

-- Activation funnel for the range's sign-ups. "count" is strict (reached this step and every step
-- before it); "reached" counts the step on its own. Conversations only count with real members.
create or replace function public.admin_growth_funnel(p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  perform private.require_growth_range(p_from, p_to);
  with cohort as (
    select * from private.growth_signups(p_from, p_to)
  ),
  member_matches as (
    select c.id as uid, m.id as match_id
    from cohort c
    join public.matches m on m.user_a = c.id
    join public.profiles o on o.id = m.user_b and not o.is_demo
    union all
    select c.id, m.id
    from cohort c
    join public.matches m on m.user_b = c.id
    join public.profiles o on o.id = m.user_a and not o.is_demo
  ),
  conversations as (
    select mm.uid,
      exists (select 1 from public.messages x where x.match_id = mm.match_id and x.sender_id = mm.uid) as sent,
      exists (select 1 from public.messages x where x.match_id = mm.match_id and x.sender_id <> mm.uid) as received,
      (select count(*) from (select 1 from public.messages x where x.match_id = mm.match_id limit 10) t) as messages
    from member_matches mm
  ),
  per_member as (
    select uid,
      bool_or(sent) as messaged,
      bool_or(sent and received) as replied,
      bool_or(sent and received and messages >= 10) as deep
    from conversations
    group by uid
  ),
  flags as (
    select
      c.onboarded_at is not null as onboarded,
      (select count(*) from public.photos ph where ph.user_id = c.id) >= 4 as photos,
      exists (select 1 from public.swipes s where s.swiper_id = c.id and s.action in ('like', 'superlike')) as liked,
      pm.uid is not null as matched,
      coalesce(pm.messaged, false) as messaged,
      coalesce(pm.replied, false) as replied,
      coalesce(pm.deep, false) as deep
    from cohort c
    left join per_member pm on pm.uid = c.id
  )
  select jsonb_build_object(
    'signups', count(*),
    'steps', jsonb_build_array(
      jsonb_build_object('key', 'signup', 'count', count(*), 'reached', count(*)),
      jsonb_build_object('key', 'onboarded',
        'count', count(*) filter (where onboarded),
        'reached', count(*) filter (where onboarded)),
      jsonb_build_object('key', 'photos',
        'count', count(*) filter (where onboarded and photos),
        'reached', count(*) filter (where photos)),
      jsonb_build_object('key', 'liked',
        'count', count(*) filter (where onboarded and photos and liked),
        'reached', count(*) filter (where liked)),
      jsonb_build_object('key', 'matched',
        'count', count(*) filter (where onboarded and photos and liked and matched),
        'reached', count(*) filter (where matched)),
      jsonb_build_object('key', 'messaged',
        'count', count(*) filter (where onboarded and photos and liked and matched and messaged),
        'reached', count(*) filter (where messaged)),
      jsonb_build_object('key', 'replied',
        'count', count(*) filter (where onboarded and photos and liked and matched and messaged and replied),
        'reached', count(*) filter (where replied)),
      jsonb_build_object('key', 'conversation',
        'count', count(*) filter (where onboarded and photos and liked and matched and messaged and replied and deep),
        'reached', count(*) filter (where deep))
    )
  )
  into v_result
  from flags;
  return v_result;
end;
$$;

-- Marketplace health.
--   liquidity: per day, of members active that day, how many received at least one like (or star) that day
--   fairness:  per 7-day window ending on the range's last day (stepping back a week at a time), the
--              Gini coefficient of likes received across members active in the window (zeros included),
--              and the share of likes that went to the top 10% of them
create or replace function public.admin_growth_marketplace(p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_start timestamptz := p_from::timestamp at time zone 'UTC';
  v_end timestamptz := (p_to + 1)::timestamp at time zone 'UTC';
  v_liquidity jsonb;
  v_fairness jsonb;
begin
  perform private.require_growth_range(p_from, p_to);

  with days as (
    select generate_series(p_from::timestamp, p_to::timestamp, interval '1 day')::date as day
  ),
  active as (
    select a.day, a.user_id
    from public.user_activity a
    join public.profiles p on p.id = a.user_id and not p.is_demo
    where a.day between p_from and p_to
  ),
  liked as (
    select distinct (s.created_at at time zone 'UTC')::date as day, s.target_id as user_id
    from public.swipes s
    join public.profiles sw on sw.id = s.swiper_id and not sw.is_demo
    where s.action in ('like', 'superlike') and s.created_at >= v_start and s.created_at < v_end
  )
  select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'active', d.active, 'liked', d.liked) order by d.day), '[]'::jsonb)
  into v_liquidity
  from (
    select days.day, count(a.user_id) as active, count(l.user_id) as liked
    from days
    left join active a on a.day = days.day
    left join liked l on l.day = a.day and l.user_id = a.user_id
    group by days.day
  ) d;

  with windows as (
    select p_to - (7 * k + 6) as w_start, p_to - 7 * k as w_end
    from generate_series(0, greatest((p_to - p_from + 1) / 7, 1) - 1) k
  ),
  population as (
    select w.w_start, w.w_end, a.user_id
    from windows w
    join public.user_activity a on a.day between w.w_start and w.w_end
    join public.profiles p on p.id = a.user_id and not p.is_demo
    group by w.w_start, w.w_end, a.user_id
  ),
  received as (
    select pop.w_start, pop.user_id, r.likes
    from population pop
    cross join lateral (
      select count(*) as likes
      from public.swipes s
      join public.profiles sw on sw.id = s.swiper_id and not sw.is_demo
      where s.target_id = pop.user_id
        and s.action in ('like', 'superlike')
        and s.created_at >= (pop.w_start::timestamp at time zone 'UTC')
        and s.created_at < ((pop.w_end + 1)::timestamp at time zone 'UTC')
    ) r
  ),
  ranked as (
    select w_start, likes,
      row_number() over (partition by w_start order by likes, user_id) as i,
      count(*) over (partition by w_start) as n,
      sum(likes) over (partition by w_start) as total
    from received
  ),
  stats as (
    select w_start,
      max(n) as receivers,
      max(total) as likes,
      case when max(total) > 0
        then round((2.0 * sum(i * likes)) / (max(n) * max(total)) - (max(n) + 1.0) / max(n), 4)
      end as gini,
      case when max(total) > 0
        then round(sum(likes) filter (where i > n - ceil(n * 0.1)) / max(total)::numeric, 4)
      end as top10_share
    from ranked
    group by w_start
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'start', w.w_start,
    'end', w.w_end,
    'receivers', coalesce(s.receivers, 0),
    'likes', coalesce(s.likes, 0),
    'gini', s.gini,
    'top10_share', s.top10_share
  ) order by w.w_start), '[]'::jsonb)
  into v_fairness
  from windows w
  left join stats s on s.w_start = w.w_start;

  return jsonb_build_object('liquidity', v_liquidity, 'fairness', v_fairness);
end;
$$;

-- Classic day-N retention by weekly sign-up cohort: active (any visit) on exactly day 1, 7 and 30 after
-- the UTC sign-up day. A member counts toward day N only once that day is over.
create or replace function public.admin_growth_retention(p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'UTC')::date;
  v_result jsonb;
begin
  perform private.require_growth_range(p_from, p_to);
  with cohort as (
    select c.*,
      c.signup_day + 1 < v_today as e1,
      c.signup_day + 7 < v_today as e7,
      c.signup_day + 30 < v_today as e30,
      exists (select 1 from public.user_activity a where a.user_id = c.id and a.day = c.signup_day + 1) as r1,
      exists (select 1 from public.user_activity a where a.user_id = c.id and a.day = c.signup_day + 7) as r7,
      exists (select 1 from public.user_activity a where a.user_id = c.id and a.day = c.signup_day + 30) as r30
    from private.growth_signups(p_from, p_to) c
  ),
  weeks as (
    select generate_series(date_trunc('week', p_from::timestamp), p_to::timestamp, interval '1 week')::date as week
  ),
  by_week as (
    select w.week,
      count(c.id) as size,
      count(*) filter (where c.e1) as d1_eligible,
      count(*) filter (where c.e1 and c.r1) as d1,
      count(*) filter (where c.e7) as d7_eligible,
      count(*) filter (where c.e7 and c.r7) as d7,
      count(*) filter (where c.e30) as d30_eligible,
      count(*) filter (where c.e30 and c.r30) as d30
    from weeks w
    left join cohort c on c.week = w.week
    group by w.week
  )
  select jsonb_build_object(
    'cohorts', (select coalesce(jsonb_agg(to_jsonb(b) order by b.week), '[]'::jsonb) from by_week b),
    'totals', (
      select jsonb_build_object(
        'size', count(*),
        'd1_eligible', count(*) filter (where e1), 'd1', count(*) filter (where e1 and r1),
        'd7_eligible', count(*) filter (where e7), 'd7', count(*) filter (where e7 and r7),
        'd30_eligible', count(*) filter (where e30), 'd30', count(*) filter (where e30 and r30)
      )
      from cohort
    )
  )
  into v_result;
  return v_result;
end;
$$;

-- Revenue. MRR is a snapshot (now), by tier, with the Overview's definition: active or past-due plans
-- not set to cancel, normalized to a month; plans set to cancel are reported separately. Packs, payers,
-- active members and the subscription lifecycle are for the range. Pack amounts are priced by the
-- server from the live catalog (src/config/packs.ts defaults).
create or replace function public.admin_growth_revenue(p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_start timestamptz := p_from::timestamp at time zone 'UTC';
  v_end timestamptz := (p_to + 1)::timestamp at time zone 'UTC';
  v_mrr jsonb;
  v_packs jsonb;
  v_lifecycle jsonb;
  v_sub_payers integer;
  v_pack_buyers integer;
  v_payers integer;
  v_active integer;
begin
  perform private.require_growth_range(p_from, p_to);

  with subs as (
    select case when s.plan like 'select\_%' then 'select' else 'plus' end as tier,
      s.status, s.cancel_at_period_end,
      case s.billing_interval
        when 'month' then s.amount_cents::numeric / greatest(s.interval_count, 1)
        when 'year' then s.amount_cents::numeric / (12 * greatest(s.interval_count, 1))
        when 'week' then s.amount_cents::numeric * 52 / 12 / greatest(s.interval_count, 1)
        when 'day' then s.amount_cents::numeric * 365 / 12 / greatest(s.interval_count, 1)
        else 0
      end as monthly_cents
    from public.subscriptions s
    join public.profiles p on p.id = s.user_id and not p.is_demo
    where s.status in ('active', 'past_due', 'trialing')
  ),
  tiers as (
    select t.ord, jsonb_build_object(
      'tier', t.tier,
      'mrr_cents', coalesce(round(sum(s.monthly_cents) filter (where s.status in ('active', 'past_due') and not s.cancel_at_period_end)), 0),
      'canceling_mrr_cents', coalesce(round(sum(s.monthly_cents) filter (where s.status in ('active', 'past_due') and s.cancel_at_period_end)), 0),
      'subscribers', count(s.tier) filter (where s.status in ('active', 'past_due')),
      'trialing', count(s.tier) filter (where s.status = 'trialing')
    ) as row_value
    from (values ('plus', 1), ('select', 2)) t (tier, ord)
    left join subs s on s.tier = t.tier
    group by t.tier, t.ord
  )
  select coalesce(jsonb_agg(row_value order by ord), '[]'::jsonb) into v_mrr from tiers;

  select coalesce(jsonb_agg(jsonb_build_object(
    'kind', g.kind, 'quantity', g.delta, 'purchases', g.purchases, 'buyers', g.buyers
  ) order by g.kind desc, g.delta), '[]'::jsonb)
  into v_packs
  from (
    select l.kind, l.delta, count(*) as purchases, count(distinct l.user_id) as buyers
    from public.credit_ledger l
    join public.profiles p on p.id = l.user_id and not p.is_demo
    where l.reason = 'purchase' and l.created_at >= v_start and l.created_at < v_end
    group by l.kind, l.delta
  ) g;

  with sub_payers as (
    select s.user_id
    from public.subscriptions s
    join public.profiles p on p.id = s.user_id and not p.is_demo
    where s.first_paid_at < v_end
      and (s.status in ('active', 'past_due') or s.current_period_end >= v_start)
  ),
  pack_buyers as (
    select distinct l.user_id
    from public.credit_ledger l
    join public.profiles p on p.id = l.user_id and not p.is_demo
    where l.reason = 'purchase' and l.created_at >= v_start and l.created_at < v_end
  )
  select
    (select count(*) from sub_payers),
    (select count(*) from pack_buyers),
    (select count(*) from (select user_id from sub_payers union select user_id from pack_buyers) u)
  into v_sub_payers, v_pack_buyers, v_payers;

  select count(distinct a.user_id) into v_active
  from public.user_activity a
  join public.profiles p on p.id = a.user_id and not p.is_demo
  where a.day between p_from and p_to;

  select coalesce(jsonb_agg(jsonb_build_object(
    'tier', t.tier,
    'started', coalesce(l.started, 0),
    'changed_in', coalesce(l.changed_in, 0),
    'canceled', coalesce(l.canceled, 0),
    'involuntary', coalesce(l.involuntary, 0),
    'resumed', coalesce(l.resumed, 0),
    'ended', coalesce(l.ended, 0)
  ) order by t.ord), '[]'::jsonb)
  into v_lifecycle
  from (values ('plus', 1), ('select', 2)) t (tier, ord)
  left join (
    select e.props ->> 'tier' as tier,
      count(*) filter (where e.name = 'subscription_started') as started,
      count(*) filter (where e.name = 'subscription_changed' and e.props ->> 'from_tier' is distinct from e.props ->> 'tier') as changed_in,
      count(*) filter (where e.name = 'subscription_canceled') as canceled,
      count(*) filter (where e.name = 'subscription_canceled' and (e.props ->> 'involuntary')::boolean) as involuntary,
      count(*) filter (where e.name = 'subscription_resumed') as resumed,
      count(*) filter (where e.name = 'subscription_ended') as ended
    from public.events e
    join public.profiles p on p.id = e.user_id and not p.is_demo
    where e.name in ('subscription_started', 'subscription_changed', 'subscription_canceled', 'subscription_resumed', 'subscription_ended')
      and e.created_at >= v_start and e.created_at < v_end
    group by 1
  ) l on l.tier = t.tier;

  return jsonb_build_object(
    'mrr', v_mrr,
    'packs', v_packs,
    'payers', v_payers,
    'subscription_payers', v_sub_payers,
    'pack_buyers', v_pack_buyers,
    'active_members', v_active,
    'lifecycle', v_lifecycle
  );
end;
$$;

-- Paywall performance by reason. Checkout starts (server-side: a Stripe session was created) are
-- credited to the member's latest paywall view in the 24 hours before; purchases (subscription started
-- or changed, pack bought) to the latest view in the 72 hours before. Anything else is "direct".
create or replace function public.admin_growth_paywall(p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_start timestamptz := p_from::timestamp at time zone 'UTC';
  v_end timestamptz := (p_to + 1)::timestamp at time zone 'UTC';
  v_result jsonb;
begin
  perform private.require_growth_range(p_from, p_to);
  with views as (
    select coalesce(e.props ->> 'reason', 'unknown') as reason, e.user_id
    from public.events e
    join public.profiles p on p.id = e.user_id and not p.is_demo
    where e.name = 'paywall_view' and e.created_at >= v_start and e.created_at < v_end
  ),
  checkouts as (
    select coalesce((
      select v.props ->> 'reason'
      from public.events v
      where v.user_id = e.user_id and v.name = 'paywall_view'
        and v.created_at <= e.created_at and v.created_at > e.created_at - interval '24 hours'
      order by v.created_at desc
      limit 1
    ), 'direct') as reason
    from public.events e
    join public.profiles p on p.id = e.user_id and not p.is_demo
    where e.name = 'checkout_start' and e.props ->> 'source' = 'server'
      and e.created_at >= v_start and e.created_at < v_end
  ),
  purchases as (
    select coalesce((
      select v.props ->> 'reason'
      from public.events v
      where v.user_id = e.user_id and v.name = 'paywall_view'
        and v.created_at <= e.created_at and v.created_at > e.created_at - interval '72 hours'
      order by v.created_at desc
      limit 1
    ), 'direct') as reason
    from public.events e
    join public.profiles p on p.id = e.user_id and not p.is_demo
    where e.name in ('subscription_started', 'subscription_changed', 'pack_purchased')
      and e.created_at >= v_start and e.created_at < v_end
  ),
  reasons as (
    select reason from views union select reason from checkouts union select reason from purchases
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'reason', r.reason,
    'views', (select count(*) from views v where v.reason = r.reason),
    'viewers', (select count(distinct v.user_id) from views v where v.reason = r.reason),
    'checkouts', (select count(*) from checkouts c where c.reason = r.reason),
    'purchases', (select count(*) from purchases x where x.reason = r.reason)
  ) order by r.reason = 'direct', r.reason), '[]'::jsonb)
  into v_result
  from reasons r;
  return v_result;
end;
$$;

-- -----------------------------------------------------------------------------
-- Retention: delete raw events after 400 days, 50,000 rows per batch, at most 20 batches a night.
-- -----------------------------------------------------------------------------
create or replace function private.prune_events()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total integer := 0;
  v_rows integer;
begin
  for i in 1..20 loop
    delete from public.events
    where id in (
      select id from public.events where created_at < now() - interval '400 days' order by id limit 50000
    );
    get diagnostics v_rows = row_count;
    v_total := v_total + v_rows;
    exit when v_rows < 50000;
  end loop;
  return v_total;
end;
$$;

select cron.schedule('events-retention', '23 3 * * *', 'select private.prune_events()');

-- -----------------------------------------------------------------------------
-- Grants
-- -----------------------------------------------------------------------------
revoke all on function
  private.log_event(uuid, text, jsonb, timestamptz),
  private.assign_experiment(uuid, text),
  private.require_growth_range(date, date),
  private.growth_signups(date, date),
  private.prune_events(),
  public.track_event(uuid, text, jsonb),
  public.track_client_events(uuid, jsonb),
  public.experiment_variant(uuid, text, text[]),
  public.get_experiment_variant(text),
  public.get_experiment_variant_for(uuid, text),
  public.admin_experiments(),
  public.admin_save_experiment(text, text[], text, boolean),
  public.admin_set_experiment_active(text, boolean),
  public.admin_delete_experiment(text),
  public.admin_growth_north_star(date, date),
  public.admin_growth_funnel(date, date),
  public.admin_growth_marketplace(date, date),
  public.admin_growth_retention(date, date),
  public.admin_growth_revenue(date, date),
  public.admin_growth_paywall(date, date)
from public, anon, authenticated;

grant execute on function
  public.track_event(uuid, text, jsonb),
  public.track_client_events(uuid, jsonb),
  public.experiment_variant(uuid, text, text[]),
  public.get_experiment_variant_for(uuid, text)
to service_role;

grant execute on function public.get_experiment_variant(text) to authenticated, service_role;

grant execute on function
  public.admin_experiments(),
  public.admin_save_experiment(text, text[], text, boolean),
  public.admin_set_experiment_active(text, boolean),
  public.admin_delete_experiment(text),
  public.admin_growth_north_star(date, date),
  public.admin_growth_funnel(date, date),
  public.admin_growth_marketplace(date, date),
  public.admin_growth_retention(date, date),
  public.admin_growth_revenue(date, date),
  public.admin_growth_paywall(date, date)
to authenticated;
