-- =============================================================================
-- Web push notifications
--
-- Members who turn on notifications (desktop browsers, Android, and iOS 16.4+ once Kismet is on the
-- Home Screen) get a push for new matches, messages, likes and stars.
--
-- Flow:
--   1. The browser subscribes with our VAPID public key and the app stores the subscription
--      (public.save_push_subscription, called by /api/push/subscription).
--   2. When a notification row is created (or a like/message notification is bumped), a BEFORE
--      trigger marks it push_status = 'pending', but only if the recipient has a device subscribed.
--   3. An AFTER trigger calls /api/push/dispatch through pg_net (async; it never slows the write).
--      The route claims pending rows with SKIP LOCKED, sends them, and reports back.
--   4. A one-minute sweeper retries anything a lost request left behind.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Subscriptions (one per browser/device)
-- -----------------------------------------------------------------------------
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  last_success_at timestamptz,
  failures integer not null default 0
);

create index push_subscriptions_user_idx on public.push_subscriptions (user_id, last_seen_at desc);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
grant select, delete on public.push_subscriptions to authenticated;

create policy "push_subscriptions: read own" on public.push_subscriptions
  for select to authenticated
  using (user_id = (select auth.uid()));
create policy "push_subscriptions: delete own" on public.push_subscriptions
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- Only real push services. The dispatcher POSTs to the endpoint, so anything else would let a member
-- point our server at an arbitrary URL.
create or replace function private.valid_push_endpoint(p_endpoint text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_endpoint is not null
    and length(p_endpoint) <= 1024
    and p_endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/[^[:space:]]+$';
$$;

-- -----------------------------------------------------------------------------
-- Preferences (per member, all devices)
-- -----------------------------------------------------------------------------
alter table public.profiles
  add column push_on_match boolean not null default true,
  add column push_on_message boolean not null default true,
  add column push_on_like boolean not null default true;

grant update (push_on_match, push_on_message, push_on_like) on public.profiles to authenticated;

-- -----------------------------------------------------------------------------
-- Queue state on notifications
-- -----------------------------------------------------------------------------
alter table public.notifications
  add column push_status text not null default 'none',
  add column push_claimed_at timestamptz,
  add column pushed_at timestamptz,
  add constraint notifications_push_status check (push_status in ('none', 'pending', 'processing', 'sent', 'skipped', 'failed'));

create index notifications_push_queue_idx on public.notifications (updated_at) where push_status in ('pending', 'processing');

-- Decides whether a new or bumped notification should be pushed.
--   match:     yes, unless the recipient made the match themselves just now (they're looking at it)
--   message:   every new message (the device collapses them into one notification per chat)
--   like:      the first unread like, then at most every 3 hours while likes keep coming
--   superlike: yes
create or replace function private.notifications_push_state()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.type not in ('match', 'message', 'like', 'superlike') or new.read_at is not null then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if new.count <= old.count then
      return new;
    end if;
    if new.type = 'like' and old.pushed_at is not null and old.pushed_at > now() - interval '3 hours' then
      return new;
    end if;
  elsif new.type = 'match' and exists (
    select 1 from public.swipes s
    where s.swiper_id = new.user_id and s.target_id = new.actor_id and s.created_at > now() - interval '30 seconds'
  ) then
    return new;
  end if;

  if exists (select 1 from public.push_subscriptions s where s.user_id = new.user_id) then
    new.push_status := 'pending';
  end if;
  return new;
end;
$$;

create trigger notifications_push_state
  before insert or update of count on public.notifications
  for each row execute function private.notifications_push_state();

-- -----------------------------------------------------------------------------
-- Dispatch (pg_net → /api/push/dispatch). Uses the same Vault secrets as the email worker.
-- -----------------------------------------------------------------------------
create or replace function private.invoke_push_worker()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'app_url' limit 1;
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'cron_secret' limit 1;
  if v_url is null or v_secret is null then
    return;
  end if;
  perform net.http_post(
    url := rtrim(v_url, '/') || '/api/push/dispatch',
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_secret, 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 15000
  );
end;
$$;

create or replace function private.notifications_push_kick()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.invoke_push_worker();
  return null;
end;
$$;

create trigger notifications_push_kick_insert
  after insert on public.notifications
  for each row when (new.push_status = 'pending')
  execute function private.notifications_push_kick();

create trigger notifications_push_kick_update
  after update on public.notifications
  for each row when (new.push_status = 'pending' and old.push_status is distinct from 'pending')
  execute function private.notifications_push_kick();

-- Every minute: give up on pushes older than an hour (old news), retry anything a lost request left behind.
create or replace function private.sweep_push_queue()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.notifications
  set push_status = 'skipped'
  where push_status in ('pending', 'processing') and updated_at < now() - interval '1 hour';

  if exists (
    select 1 from public.notifications
    where (push_status = 'pending' and updated_at < now() - interval '30 seconds')
      or (push_status = 'processing' and push_claimed_at < now() - interval '2 minutes')
  ) then
    perform private.invoke_push_worker();
  end if;
end;
$$;

select cron.schedule('push-sweeper', '* * * * *', 'select private.sweep_push_queue()');

-- -----------------------------------------------------------------------------
-- Member-facing RPCs
-- -----------------------------------------------------------------------------
create or replace function public.save_push_subscription(
  p_endpoint text, p_p256dh text, p_auth text, p_user_agent text default null
)
returns void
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
  if not private.valid_push_endpoint(p_endpoint) then
    raise exception 'invalid_push_endpoint' using errcode = '22023';
  end if;
  if coalesce(p_p256dh, '') !~ '^[A-Za-z0-9_-]{80,100}={0,2}$' or coalesce(p_auth, '') !~ '^[A-Za-z0-9_-]{16,32}={0,2}$' then
    raise exception 'invalid_push_keys' using errcode = '22023';
  end if;
  if not public.rate_limit_hit('push_subscribe:' || v_uid, 30, 3600) then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  -- A device belongs to whoever signed in on it last.
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
  values (v_uid, p_endpoint, p_p256dh, p_auth, left(p_user_agent, 300))
  on conflict (endpoint) do update
  set user_id = excluded.user_id,
      p256dh = excluded.p256dh,
      auth = excluded.auth,
      user_agent = excluded.user_agent,
      last_seen_at = now(),
      failures = 0;

  -- Keep the 10 most recently seen devices.
  delete from public.push_subscriptions
  where user_id = v_uid
    and id not in (
      select id from public.push_subscriptions where user_id = v_uid order by last_seen_at desc limit 10
    );
end;
$$;

create or replace function public.delete_push_subscription(p_endpoint text)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = (select auth.uid());
$$;

-- -----------------------------------------------------------------------------
-- Worker RPCs (service role)
-- -----------------------------------------------------------------------------
create or replace function public.claim_push_notifications(p_limit integer default 100)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  with picked as (
    select n.id
    from public.notifications n
    where n.push_status = 'pending'
      or (n.push_status = 'processing' and n.push_claimed_at < now() - interval '2 minutes')
    order by n.updated_at
    limit least(greatest(coalesce(p_limit, 100), 1), 500)
    for update of n skip locked
  ),
  claimed as (
    update public.notifications n
    set push_status = 'processing', push_claimed_at = now()
    from picked
    where n.id = picked.id
    returning n.*
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id,
    'type', c.type,
    'count', c.count,
    'match_id', c.match_id,
    'read', c.read_at is not null,
    'stale', c.updated_at < now() - interval '30 minutes',
    'preview', c.data ->> 'preview',
    'recipient_id', c.user_id,
    'recipient_status', r.status,
    'wants_push', case c.type
      when 'match' then r.push_on_match
      when 'message' then r.push_on_message
      when 'like' then r.push_on_like
      when 'superlike' then r.push_on_like
      else false
    end,
    'actor_id', c.actor_id,
    'actor_name', a.display_name,
    'actor_thumb_path', (
      select ph.thumb_path from public.photos ph
      where ph.user_id = a.id and ph.status = 'approved'
      order by ph.position limit 1
    ),
    'blocked', c.actor_id is not null and public.is_blocked_pair(c.user_id, c.actor_id),
    'badge', (
      select count(*) from public.notifications u
      where u.user_id = c.user_id and u.read_at is null and u.type in ('match', 'message', 'like', 'superlike')
    ),
    'subscriptions', coalesce((
      select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth))
      from public.push_subscriptions s
      where s.user_id = c.user_id
    ), '[]'::jsonb)
  )), '[]'::jsonb)
  into v_result
  from claimed c
  join public.profiles r on r.id = c.user_id
  left join public.profiles a on a.id = c.actor_id;

  return v_result;
end;
$$;

-- If the row was bumped again while it was being sent (a newer message), it stays pending for the next run.
create or replace function public.finish_push_notification(p_id uuid, p_status text)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.notifications
  set push_status = case when push_status = 'processing' then p_status else push_status end,
      pushed_at = case when p_status = 'sent' then now() else pushed_at end
  where id = p_id and p_status in ('sent', 'skipped', 'failed');
$$;

-- Push services answer 404/410 for subscriptions that are gone (uninstalled, permission revoked).
create or replace function public.record_push_delivery(p_endpoint text, p_ok boolean, p_gone boolean default false)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if p_gone then
    delete from public.push_subscriptions where endpoint = p_endpoint;
  elsif p_ok then
    update public.push_subscriptions set last_success_at = now(), failures = 0 where endpoint = p_endpoint;
  else
    update public.push_subscriptions set failures = failures + 1 where endpoint = p_endpoint;
    delete from public.push_subscriptions where endpoint = p_endpoint and failures >= 10;
  end if;
end;
$$;

revoke execute on function
  public.save_push_subscription(text, text, text, text),
  public.delete_push_subscription(text),
  public.claim_push_notifications(integer),
  public.finish_push_notification(uuid, text),
  public.record_push_delivery(text, boolean, boolean)
from public, anon;

grant execute on function
  public.save_push_subscription(text, text, text, text),
  public.delete_push_subscription(text)
to authenticated;

grant execute on function
  public.claim_push_notifications(integer),
  public.finish_push_notification(uuid, text),
  public.record_push_delivery(text, boolean, boolean)
to service_role;
