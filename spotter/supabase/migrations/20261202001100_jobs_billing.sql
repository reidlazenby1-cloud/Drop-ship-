-- =============================================================================
-- Spotter: billing (Stripe webhook sink), email worker queue, scheduled jobs
-- =============================================================================

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- -----------------------------------------------------------------------------
-- Billing: called only by the Stripe webhook handler (service role)
-- -----------------------------------------------------------------------------
create or replace function public.record_stripe_event(p_event_id text, p_type text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  insert into private.stripe_events (id, type) values (p_event_id, p_type);
  return true;
exception when unique_violation then
  return false;
end;
$$;

create or replace function public.forget_stripe_event(p_event_id text)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  delete from private.stripe_events where id = p_event_id;
$$;

create or replace function public.set_stripe_customer(p_user uuid, p_customer text)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  insert into public.subscriptions (user_id, stripe_customer_id) values (p_user, p_customer)
  on conflict (user_id) do update set stripe_customer_id = excluded.stripe_customer_id, updated_at = now();
$$;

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
begin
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

create or replace function public.user_for_stripe_customer(p_customer text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select user_id from public.subscriptions where stripe_customer_id = p_customer limit 1;
$$;

-- -----------------------------------------------------------------------------
-- Email worker queue. Rules:
--   match:   still unread 2 minutes after the match
--   message: still unread 10 minutes after the first unread message; at most one
--            email per conversation every 6 hours
-- The worker (/api/cron/notify) decides send vs skip with these facts and reports back.
-- -----------------------------------------------------------------------------
create or replace function public.claim_email_notifications(p_limit integer default 50)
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
    where (
        n.email_status = 'pending'
        and (
          (n.type = 'match' and n.created_at < now() - interval '2 minutes')
          or (n.type = 'message' and n.created_at < now() - interval '10 minutes')
        )
      )
      or (n.email_status = 'processing' and n.email_claimed_at < now() - interval '10 minutes')
    order by n.created_at
    limit least(greatest(coalesce(p_limit, 50), 1), 200)
    for update of n skip locked
  ),
  claimed as (
    update public.notifications n
    set email_status = 'processing', email_claimed_at = now()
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
    'email', u.email,
    'recipient_id', c.user_id,
    'recipient_name', r.display_name,
    'recipient_status', r.status,
    'recipient_last_active_at', r.last_active_at,
    'wants_email', case c.type when 'match' then r.email_on_match when 'message' then r.email_on_message else false end,
    'actor_name', a.display_name,
    'actor_thumb_path', (select ph.thumb_path from public.photos ph where ph.user_id = a.id and ph.status = 'approved' order by ph.position limit 1),
    'recently_emailed', c.type = 'message' and exists (
      select 1 from public.notifications prev
      where prev.user_id = c.user_id and prev.match_id = c.match_id and prev.type = 'message'
        and prev.id <> c.id and prev.email_status = 'sent' and prev.emailed_at > now() - interval '6 hours'
    )
  )), '[]'::jsonb)
  into v_result
  from claimed c
  join public.profiles r on r.id = c.user_id
  join auth.users u on u.id = c.user_id
  left join public.profiles a on a.id = c.actor_id;

  return v_result;
end;
$$;

create or replace function public.finish_email_notification(p_id uuid, p_status text)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.notifications
  set email_status = p_status, emailed_at = case when p_status = 'sent' then now() else emailed_at end
  where id = p_id and p_status in ('sent', 'skipped', 'failed', 'pending');
$$;

-- One-click unsubscribe from email links (token verified by the server first).
create or replace function public.set_email_preference(p_user uuid, p_kind text, p_enabled boolean)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if p_kind = 'match' then
    update public.profiles set email_on_match = p_enabled where id = p_user;
  elsif p_kind = 'message' then
    update public.profiles set email_on_message = p_enabled where id = p_user;
  elsif p_kind = 'all' then
    update public.profiles set email_on_match = p_enabled, email_on_message = p_enabled where id = p_user;
  else
    raise exception 'invalid_kind' using errcode = 'P0001';
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- Scheduled jobs (pg_cron). The email worker runs on your Vercel deployment and is
-- invoked every minute with two Vault secrets you set once after deploying:
--   select vault.create_secret('https://your-domain.com', 'spotter_app_url');
--   select vault.create_secret('<CRON_SECRET from Vercel>', 'spotter_cron_secret');
-- Until both exist the job is a no-op.
-- -----------------------------------------------------------------------------
create or replace function private.invoke_email_worker()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'spotter_app_url' limit 1;
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'spotter_cron_secret' limit 1;
  if v_url is null or v_secret is null then
    return;
  end if;
  if not exists (
    select 1 from public.notifications
    where email_status in ('pending', 'processing') and created_at < now() - interval '2 minutes'
  ) then
    return;
  end if;
  perform net.http_post(
    url := rtrim(v_url, '/') || '/api/cron/notify',
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_secret, 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
end;
$$;

create or replace function private.maintenance()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Suspensions end on their own.
  update public.profiles
  set status = 'active', suspended_until = null, status_reason = null
  where status = 'suspended' and suspended_until is not null and suspended_until < now();
  -- Expired boosts.
  update public.profiles set boost_ends_at = null where boost_ends_at is not null and boost_ends_at < now();
  -- Sign-ups that never entered their email code.
  delete from auth.users
  where email_confirmed_at is null and last_sign_in_at is null and created_at < now() - interval '7 days';
  -- Housekeeping.
  delete from public.notifications where read_at is not null and read_at < now() - interval '90 days';
  delete from private.banned_emails where expires_at is not null and expires_at < now();
  delete from private.rate_limits where window_start < now() - interval '2 days';
end;
$$;

select cron.schedule('spotter-email-worker', '* * * * *', 'select private.invoke_email_worker()');
select cron.schedule('spotter-maintenance', '17 * * * *', 'select private.maintenance()');

grant execute on function
  public.record_stripe_event(text, text),
  public.forget_stripe_event(text),
  public.set_stripe_customer(uuid, text),
  public.upsert_subscription(uuid, text, text, text, text, text, integer, text, text, integer, timestamptz, boolean, timestamptz),
  public.user_for_stripe_customer(text),
  public.claim_email_notifications(integer),
  public.finish_email_notification(uuid, text),
  public.set_email_preference(uuid, text, boolean)
to service_role;
