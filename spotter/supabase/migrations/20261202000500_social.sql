-- =============================================================================
-- Spotter: social graph, messaging, safety, notifications, billing tables
-- Writes to these tables happen through security-definer functions only, so
-- quotas, filters and blocks are enforced in the database for every client.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Swipes (pass / like / superlike). A like can target one photo or prompt and
-- carry a comment, which becomes the first message if it turns into a match.
-- -----------------------------------------------------------------------------
create table public.swipes (
  swiper_id uuid not null references public.profiles (id) on delete cascade,
  target_id uuid not null references public.profiles (id) on delete cascade,
  action public.swipe_action not null,
  comment text,
  liked_photo_id uuid references public.photos (id) on delete set null,
  liked_prompt_id text references public.prompts (id) on delete set null,
  liked_snapshot jsonb,
  -- clock_timestamp so "the last swipe" (rewind) is exact even within one transaction
  created_at timestamptz not null default clock_timestamp(),
  primary key (swiper_id, target_id),
  constraint swipes_not_self check (swiper_id <> target_id),
  constraint swipes_comment check (comment is null or (char_length(comment) between 1 and 150 and action <> 'pass'))
);

create index swipes_target_likes_idx on public.swipes (target_id, created_at desc) where action in ('like', 'superlike');
create index swipes_swiper_created_idx on public.swipes (swiper_id, created_at desc);
create index swipes_created_idx on public.swipes (created_at);

-- -----------------------------------------------------------------------------
-- Matches (user_a < user_b so a pair can only ever match once)
-- -----------------------------------------------------------------------------
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz,
  last_message_preview text,
  last_message_sender uuid,
  unmatched_at timestamptz,
  unmatched_by uuid references public.profiles (id) on delete set null,
  constraint matches_ordered check (user_a < user_b),
  constraint matches_pair_unique unique (user_a, user_b)
);

create index matches_user_a_idx on public.matches (user_a) where unmatched_at is null;
create index matches_user_b_idx on public.matches (user_b) where unmatched_at is null;
create index matches_created_idx on public.matches (created_at);

-- -----------------------------------------------------------------------------
-- Messages and reactions
-- -----------------------------------------------------------------------------
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  sender_id uuid references public.profiles (id) on delete set null,
  kind text not null default 'text',
  body text,
  image_path text,
  image_width smallint,
  image_height smallint,
  context jsonb,
  created_at timestamptz not null default clock_timestamp(),
  read_at timestamptz,
  constraint messages_kind check (kind in ('text', 'image')),
  constraint messages_body check (body is null or char_length(body) between 1 and 2000),
  constraint messages_content check ((kind = 'text' and body is not null) or (kind = 'image' and image_path is not null))
);

create index messages_match_created_idx on public.messages (match_id, created_at desc);
create index messages_unread_idx on public.messages (match_id, sender_id) where read_at is null;
create index messages_sender_created_idx on public.messages (sender_id, created_at desc);
create index messages_created_idx on public.messages (created_at);

create table public.message_reactions (
  message_id uuid not null references public.messages (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  emoji text not null,
  created_at timestamptz not null default now(),
  primary key (message_id, user_id),
  constraint message_reactions_emoji check (emoji in ('❤️', '🔥', '💪', '😂', '😮', '👀'))
);

-- -----------------------------------------------------------------------------
-- Safety: blocks and reports
-- -----------------------------------------------------------------------------
create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint blocks_not_self check (blocker_id <> blocked_id)
);

create index blocks_blocked_idx on public.blocks (blocked_id);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  reported_id uuid references public.profiles (id) on delete set null,
  reported_snapshot jsonb not null default '{}',
  reason public.report_reason not null,
  details text,
  source text not null,
  match_id uuid references public.matches (id) on delete set null,
  message_id uuid references public.messages (id) on delete set null,
  photo_id uuid references public.photos (id) on delete set null,
  evidence jsonb not null default '{}',
  status public.report_status not null default 'open',
  action_taken text,
  resolution_note text,
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint reports_source check (source in ('profile', 'chat', 'photo', 'prompt', 'message')),
  constraint reports_details check (details is null or char_length(details) <= 1000)
);

create index reports_open_idx on public.reports (created_at) where status = 'open';
create index reports_reported_idx on public.reports (reported_id, created_at desc);
create index reports_reporter_idx on public.reports (reporter_id, created_at desc);

-- -----------------------------------------------------------------------------
-- Notifications (in-app center; matches and messages also go out by email)
-- -----------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type public.notification_type not null,
  actor_id uuid references public.profiles (id) on delete cascade,
  match_id uuid references public.matches (id) on delete cascade,
  data jsonb not null default '{}',
  count integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  read_at timestamptz,
  email_status text not null default 'none',
  email_claimed_at timestamptz,
  emailed_at timestamptz,
  constraint notifications_email_status check (email_status in ('none', 'pending', 'processing', 'sent', 'skipped', 'failed'))
);

create index notifications_user_idx on public.notifications (user_id, updated_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;
create index notifications_email_queue_idx on public.notifications (created_at) where email_status in ('pending', 'processing');
create index notifications_match_idx on public.notifications (match_id) where match_id is not null;

-- -----------------------------------------------------------------------------
-- Activity (DAU), boosts, billing, admin audit, rate limits
-- -----------------------------------------------------------------------------
create table public.user_activity (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null default current_date,
  primary key (user_id, day)
);

create index user_activity_day_idx on public.user_activity (day);

create table public.boosts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  started_at timestamptz not null default now(),
  ends_at timestamptz not null
);

create index boosts_user_idx on public.boosts (user_id, started_at desc);

create table public.subscriptions (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  status text,
  price_id text,
  plan text,
  amount_cents integer,
  currency text,
  billing_interval text,
  interval_count integer,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  first_paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subscriptions_status_idx on public.subscriptions (status);

create table private.stripe_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);

create table public.admin_actions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references auth.users (id) on delete set null,
  action text not null,
  target_user_id uuid,
  target_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index admin_actions_created_idx on public.admin_actions (created_at desc);
create index admin_actions_target_idx on public.admin_actions (target_user_id, created_at desc);

create table private.rate_limits (
  bucket text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (bucket, window_start)
);

-- -----------------------------------------------------------------------------
-- Helpers that depend on the tables above
-- -----------------------------------------------------------------------------
create or replace function public.is_premium(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
      select 1 from public.profiles p
      where p.id = p_user and p.premium_comp_until > now()
    )
    or exists (
      select 1 from public.subscriptions s
      where s.user_id = p_user
        and (
          s.status in ('active', 'trialing')
          or (s.status = 'past_due' and s.current_period_end > now() - interval '3 days')
        )
    );
$$;

-- Members may only ask about pairs they are part of (RLS and RPCs always do); server code may ask about any pair.
create or replace function public.is_blocked_pair(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select ((select auth.uid()) is null or (select auth.uid()) in (p_a, p_b))
    and exists (
      select 1 from public.blocks b
      where (b.blocker_id = p_a and b.blocked_id = p_b) or (b.blocker_id = p_b and b.blocked_id = p_a)
    );
$$;

-- True when the current member is in this live match (not unmatched, not blocked, other side not banned).
create or replace function public.is_match_participant(p_match_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.matches m
    join public.profiles pa on pa.id = m.user_a
    join public.profiles pb on pb.id = m.user_b
    where m.id = p_match_id
      and m.unmatched_at is null
      and (select auth.uid()) in (m.user_a, m.user_b)
      and pa.status not in ('banned', 'suspended')
      and pb.status not in ('banned', 'suspended')
      and not public.is_blocked_pair(m.user_a, m.user_b)
  );
$$;

-- Generic fixed-window rate limiter for server-side checks (signups by IP/email, uploads).
create or replace function public.rate_limit_hit(p_bucket text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits integer;
begin
  insert into private.rate_limits as r (bucket, window_start, hits)
  values (p_bucket, v_window, 1)
  on conflict (bucket, window_start) do update set hits = r.hits + 1
  returning hits into v_hits;
  -- opportunistic cleanup of old windows
  if random() < 0.01 then
    delete from private.rate_limits where window_start < now() - interval '1 day';
  end if;
  return v_hits <= p_max;
end;
$$;

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------
alter table public.swipes enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;
alter table public.message_reactions enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;
alter table public.user_activity enable row level security;
alter table public.boosts enable row level security;
alter table public.subscriptions enable row level security;
alter table public.admin_actions enable row level security;

revoke all on
  public.swipes, public.matches, public.messages, public.message_reactions, public.blocks, public.reports,
  public.notifications, public.user_activity, public.boosts, public.subscriptions, public.admin_actions
from anon, authenticated;

-- swipes: your own outgoing swipes only (who liked you is a premium feature served by get_likes_received)
grant select on public.swipes to authenticated;
create policy "swipes: read own outgoing" on public.swipes
  for select to authenticated using (swiper_id = (select auth.uid()));

-- matches: live matches you are part of; staff can read all for report review
grant select on public.matches to authenticated;
create policy "matches: read own live matches" on public.matches
  for select to authenticated
  using (
    ((select auth.uid()) in (user_a, user_b) and unmatched_at is null and not public.is_blocked_pair(user_a, user_b))
    or (select public.is_admin())
  );

-- messages and reactions: participants of a live match (staff for report review)
grant select on public.messages to authenticated;
create policy "messages: read in own live matches" on public.messages
  for select to authenticated
  using (public.is_match_participant(match_id) or (select public.is_admin()));

grant select on public.message_reactions to authenticated;
create policy "reactions: read in own live matches" on public.message_reactions
  for select to authenticated
  using (
    exists (select 1 from public.messages m where m.id = message_id and public.is_match_participant(m.match_id))
    or (select public.is_admin())
  );

-- blocks: you can see who you blocked (never who blocked you)
grant select on public.blocks to authenticated;
create policy "blocks: read own" on public.blocks
  for select to authenticated using (blocker_id = (select auth.uid()));

-- reports: reporters see their own; staff see all
grant select on public.reports to authenticated;
create policy "reports: read own or staff" on public.reports
  for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.is_admin()));

-- notifications: yours only; you may mark them read
grant select, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
create policy "notifications: read own" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "notifications: update own" on public.notifications
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "notifications: delete own" on public.notifications
  for delete to authenticated using (user_id = (select auth.uid()));

grant select on public.boosts to authenticated;
create policy "boosts: read own" on public.boosts
  for select to authenticated using (user_id = (select auth.uid()));

grant select on public.subscriptions to authenticated;
create policy "subscriptions: read own or staff" on public.subscriptions
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

grant select on public.admin_actions to authenticated;
create policy "admin_actions: staff only" on public.admin_actions
  for select to authenticated using ((select public.is_admin()));

-- user_activity: no member access (metrics only)

grant execute on function public.is_premium(uuid) to service_role;
grant execute on function public.is_blocked_pair(uuid, uuid) to authenticated, service_role;
grant execute on function public.is_match_participant(uuid) to authenticated, service_role;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;
