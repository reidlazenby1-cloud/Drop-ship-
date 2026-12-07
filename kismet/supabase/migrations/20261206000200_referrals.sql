-- =============================================================================
-- Referrals: invite a friend, both of you get stars
--
-- Every member has a stable, unguessable invite code (/i/<code>). Opening the link sets an httpOnly
-- cookie for 30 days; when that browser signs in to a new account, the server attaches the code to it
-- with attach_referral (service role only). Rewards are granted here, by a trigger on profiles, and
-- never by the client. They land in the credit ledger as 'grant' rows with one unique ref each:
--   the new member  3 stars when they finish onboarding            ref 'referral:<id>:invitee'
--   the inviter     3 stars when the new member finishes onboarding ref 'referral:<id>:inviter'
--                   1 boost when the new member gets verified        ref 'referral:<id>:boost'
--
-- Guards: no self-referral; one referrer per account, set once and only before onboarding is finished;
-- only members in good standing (active or paused) earn; at most 10 rewarded invites per inviter per
-- calendar month (UTC); the same email earns once, even after deleting and re-creating the account; if
-- the new member is banned within 14 days of finishing onboarding, whatever is still unspent of every
-- reward from that invite is taken back (never below zero, and never stars bought later); code lookups
-- and attach attempts are rate limited.
--
-- Privacy: inviters see counts, never who joined. The invite page shows the inviter's first name, and
-- their photo only if they turn it on (off by default).
-- =============================================================================

alter type public.notification_type add value if not exists 'referral';

-- The numbers in one place. The app mirrors them in src/config/referrals.ts (a unit test keeps the two
-- in sync) and reads them from get_my_invite / lookup_invite at runtime.
create or replace function private.referral_rules()
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'invitee_stars', 3,
    'inviter_stars', 3,
    'verified_boosts', 1,
    'monthly_cap', 10,
    'reversal_days', 14,
    'cookie_days', 30
  );
$$;

-- -----------------------------------------------------------------------------
-- Invite codes: 10 characters from a 31-letter alphabet without look-alikes (no i, l, o, 0, 1).
-- About 8 * 10^14 possible codes, so they can't be guessed, and lookups are rate limited on top.
-- -----------------------------------------------------------------------------
create table public.referral_codes (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  code text not null unique,
  show_photo boolean not null default false,
  -- Distinct browsers that opened the link (each one counted at most once every 30 days).
  open_count integer not null default 0,
  created_at timestamptz not null default now(),
  constraint referral_codes_code check (code ~ '^[a-hjkmnp-z2-9]{10}$')
);

comment on table public.referral_codes is
  'One invite code per member, created on first use. Members read their own through get_my_invite().';

alter table public.referral_codes enable row level security;
revoke all on public.referral_codes from anon, authenticated;
grant select on public.referral_codes to authenticated;
create policy "referral codes: read own" on public.referral_codes
  for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function private.new_invite_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_alphabet constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
  v_bytes bytea;
  v_byte integer;
  v_code text := '';
begin
  -- Rejection sampling: only bytes below 248 (8 * 31) are used, so every letter is equally likely.
  while char_length(v_code) < 10 loop
    v_bytes := extensions.gen_random_bytes(16);
    for i in 0 .. 15 loop
      v_byte := get_byte(v_bytes, i);
      if v_byte < 248 and char_length(v_code) < 10 then
        v_code := v_code || substr(v_alphabet, (v_byte % 31) + 1, 1);
      end if;
    end loop;
  end loop;
  return v_code;
end;
$$;

-- The member's code, created on first use. Stable forever after.
create or replace function private.ensure_invite_code(p_user uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_code text;
begin
  select code into v_code from public.referral_codes where user_id = p_user;
  if v_code is not null then
    return v_code;
  end if;
  loop
    begin
      insert into public.referral_codes (user_id, code)
      values (p_user, private.new_invite_code())
      on conflict (user_id) do nothing
      returning code into v_code;
      if v_code is null then
        -- Created by a concurrent call a moment ago.
        select code into v_code from public.referral_codes where user_id = p_user;
      end if;
      return v_code;
    exception when unique_violation then
      -- Two members drew the same code (vanishingly rare): draw again.
      null;
    end;
  end loop;
end;
$$;

-- -----------------------------------------------------------------------------
-- Referrals: one row per invited account, kept when either side deletes their account so the
-- same email can't earn twice.
--   pending     joined with the link, onboarding not finished yet
--   rewarded    finished onboarding; both sides got their stars
--   capped      finished onboarding; the new member got stars, the inviter was over the monthly cap
--   ineligible  finished onboarding (or was banned before) without an inviter reward; status_reason says why
--   reversed    banned within 14 days of finishing onboarding; unspent rewards were taken back
-- -----------------------------------------------------------------------------
create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  inviter_id uuid references public.profiles (id) on delete set null,
  invitee_id uuid unique references public.profiles (id) on delete set null,
  code text not null,
  invitee_email_hash text,
  status text not null default 'pending'
    check (status in ('pending', 'rewarded', 'capped', 'ineligible', 'reversed')),
  status_reason text
    check (status_reason is null or status_reason in ('repeat_invitee', 'inviter_inactive', 'invitee_banned')),
  joined_at timestamptz not null default now(),
  qualified_at timestamptz,
  invitee_reward_at timestamptz,
  inviter_reward_at timestamptz,
  boost_reward_at timestamptz,
  reversed_at timestamptz,
  constraint referrals_not_self check (inviter_id <> invitee_id)
);

comment on table public.referrals is
  'Who invited whom. Members never read this table: get_my_invite() returns counts only, so inviters never learn who joined.';

create index referrals_inviter on public.referrals (inviter_id, joined_at desc);
create index referrals_inviter_rewarded on public.referrals (inviter_id, inviter_reward_at) where status = 'rewarded';
create index referrals_email on public.referrals (invitee_email_hash) where invitee_email_hash is not null;
create index referrals_joined on public.referrals (joined_at desc);

alter table public.referrals enable row level security;
revoke all on public.referrals from anon, authenticated;

-- Browsers that opened an invite link, for the "opened" count. Only a salted hash of the network
-- address and browser, kept for 30 days (the life of the invite cookie).
create table private.referral_visits (
  inviter_id uuid not null references public.profiles (id) on delete cascade,
  visitor_hash text not null,
  seen_at timestamptz not null default now(),
  primary key (inviter_id, visitor_hash)
);

create index referral_visits_seen on private.referral_visits (seen_at);

create or replace function private.prune_referral_visits()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.referral_visits where seen_at < now() - interval '30 days';
$$;

select cron.schedule('referral-visits-prune', '23 5 * * *', 'select private.prune_referral_visits()');

-- Each referral reward lands once, however often the trigger or a retry runs.
create unique index credit_ledger_referral_once on public.credit_ledger (ref, kind)
  where reason = 'grant' and ref like 'referral:%';

create or replace function private.grant_referral_credit(p_user uuid, p_kind text, p_amount integer, p_ref text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_rows integer;
begin
  if p_user is null or p_amount is null or p_amount < 1 then
    return false;
  end if;
  insert into public.credit_ledger (user_id, kind, delta, reason, ref)
  values (p_user, p_kind, p_amount, 'grant', p_ref)
  on conflict (ref, kind) where reason = 'grant' and ref like 'referral:%' do nothing;
  get diagnostics v_rows = row_count;
  return v_rows > 0;
end;
$$;

-- -----------------------------------------------------------------------------
-- Attaching a code to a new account (server only, with the code from the httpOnly cookie)
-- Returns: attached | already_referred | too_late | invalid_code | self | inviter_inactive |
--          rate_limited | no_account
-- -----------------------------------------------------------------------------
create or replace function public.attach_referral(p_invitee uuid, p_code text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_code text := lower(btrim(coalesce(p_code, '')));
  v_invitee public.profiles;
  v_inviter public.profiles;
  v_email text;
  v_id uuid;
begin
  if v_code !~ '^[a-hjkmnp-z2-9]{10}$' then
    return 'invalid_code';
  end if;
  select * into v_invitee from public.profiles where id = p_invitee for update;
  if v_invitee.id is null then
    return 'no_account';
  end if;
  -- One referrer per account, set once.
  if exists (select 1 from public.referrals where invitee_id = p_invitee) then
    return 'already_referred';
  end if;
  -- Only new accounts: once onboarding is finished, the chance has passed.
  if v_invitee.status <> 'onboarding' or v_invitee.onboarded_at is not null then
    return 'too_late';
  end if;
  -- The cookie is the browser's to edit, so trying codes is throttled per account.
  if not public.rate_limit_hit('referral:attach:' || p_invitee::text, 5, 3600) then
    return 'rate_limited';
  end if;

  select p.* into v_inviter
  from public.referral_codes c
  join public.profiles p on p.id = c.user_id
  where c.code = v_code;
  if v_inviter.id is null then
    return 'invalid_code';
  end if;
  if v_inviter.id = p_invitee then
    return 'self';
  end if;
  if v_inviter.status not in ('active', 'paused') then
    return 'inviter_inactive';
  end if;

  select email into v_email from auth.users where id = p_invitee;
  insert into public.referrals (inviter_id, invitee_id, code, invitee_email_hash)
  values (
    v_inviter.id, p_invitee, v_code,
    case when v_email is not null then encode(extensions.digest(lower(v_email), 'sha256'), 'hex') end
  )
  on conflict (invitee_id) do nothing
  returning id into v_id;
  return case when v_id is null then 'already_referred' else 'attached' end;
end;
$$;

-- -----------------------------------------------------------------------------
-- The public invite page (server only): who invited you, rate limited per client, and counts the open.
-- p_client: a hash of the caller's network address (rate limit bucket)
-- p_visitor: a salted hash of address + browser (for "opened"), null for link previews and bots
-- p_viewer: the signed-in member looking at it, if any (opening your own link isn't counted)
-- -----------------------------------------------------------------------------
create or replace function public.lookup_invite(
  p_code text, p_client text default null, p_visitor text default null, p_viewer uuid default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_code text := lower(btrim(coalesce(p_code, '')));
  v_row public.referral_codes;
  v_inviter public.profiles;
  v_photo text;
  v_rows integer;
begin
  if p_client is not null and not public.rate_limit_hit('referral:lookup:' || p_client, 120, 3600) then
    return jsonb_build_object('status', 'rate_limited');
  end if;
  if v_code !~ '^[a-hjkmnp-z2-9]{10}$' then
    return jsonb_build_object('status', 'invalid');
  end if;
  select * into v_row from public.referral_codes where code = v_code;
  if v_row.user_id is null then
    return jsonb_build_object('status', 'invalid');
  end if;
  select * into v_inviter from public.profiles where id = v_row.user_id;
  if v_inviter.status not in ('active', 'paused') or v_inviter.hidden_pending_review or v_inviter.is_demo
     or v_inviter.display_name is null then
    return jsonb_build_object('status', 'inactive');
  end if;

  if v_row.show_photo then
    select ph.thumb_path into v_photo
    from public.photos ph
    where ph.user_id = v_inviter.id and ph.status = 'approved'
    order by ph.position
    limit 1;
  end if;

  if p_visitor is not null and p_viewer is distinct from v_inviter.id then
    insert into private.referral_visits (inviter_id, visitor_hash) values (v_inviter.id, p_visitor)
    on conflict (inviter_id, visitor_hash) do nothing;
    get diagnostics v_rows = row_count;
    if v_rows > 0 then
      update public.referral_codes set open_count = open_count + 1 where user_id = v_inviter.id;
    end if;
  end if;

  return jsonb_build_object(
    'status', 'ok',
    'name', v_inviter.display_name,
    'photo', v_photo,
    'verified', v_inviter.verified_at is not null,
    'is_self', p_viewer is not null and p_viewer = v_inviter.id,
    'rules', private.referral_rules()
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- Rewards (called by the profiles trigger below)
-- -----------------------------------------------------------------------------

-- The new member's inviter gets a boost once they're verified (only for an invite that earned stars).
create or replace function private.reward_verified_referral(p_invitee uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_ref public.referrals;
  v_amount integer := (private.referral_rules() ->> 'verified_boosts')::integer;
begin
  select * into v_ref from public.referrals
  where invitee_id = p_invitee and status = 'rewarded' and boost_reward_at is null
  for update;
  if v_ref.id is null then
    return;
  end if;
  if not exists (
    select 1 from public.profiles p
    where p.id = p_invitee and p.status in ('active', 'paused') and p.verified_at is not null
  ) or not exists (
    select 1 from public.profiles p where p.id = v_ref.inviter_id and p.status in ('active', 'paused')
  ) then
    return;
  end if;
  if private.grant_referral_credit(v_ref.inviter_id, 'boost', v_amount, 'referral:' || v_ref.id || ':boost') then
    perform private.notify(
      v_ref.inviter_id, 'referral', null, null,
      jsonb_build_object('role', 'inviter', 'kind', 'boost', 'amount', v_amount), false
    );
  end if;
  update public.referrals set boost_reward_at = now() where id = v_ref.id;
end;
$$;

-- The new member finished onboarding: welcome stars for them, stars for the inviter (within the cap).
create or replace function private.qualify_referral(p_invitee uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_rules jsonb := private.referral_rules();
  v_ref public.referrals;
  v_invitee public.profiles;
  v_inviter public.profiles;
  v_now timestamptz := now();
  v_this_month integer;
  v_welcomed boolean;
begin
  select * into v_ref from public.referrals where invitee_id = p_invitee and status = 'pending' for update;
  if v_ref.id is null then
    return;
  end if;
  select * into v_invitee from public.profiles where id = p_invitee;
  if v_invitee.status not in ('active', 'paused') then
    return;
  end if;
  -- One inviter's rewards are decided one at a time, so the monthly cap holds under concurrency.
  if v_ref.inviter_id is not null then
    perform pg_advisory_xact_lock(hashtextextended('referrals:' || v_ref.inviter_id::text, 0));
  end if;

  -- The same person (by email) earns an invite reward once, even with a new account.
  if v_ref.invitee_email_hash is not null and exists (
    select 1 from public.referrals r
    where r.invitee_email_hash = v_ref.invitee_email_hash
      and r.id <> v_ref.id
      and (r.invitee_reward_at is not null or r.inviter_reward_at is not null)
  ) then
    update public.referrals
    set status = 'ineligible', status_reason = 'repeat_invitee', qualified_at = v_now
    where id = v_ref.id;
    return;
  end if;

  select * into v_inviter from public.profiles where id = v_ref.inviter_id;

  v_welcomed := private.grant_referral_credit(
    p_invitee, 'star', (v_rules ->> 'invitee_stars')::integer, 'referral:' || v_ref.id || ':invitee'
  );
  if v_welcomed then
    perform private.notify(
      p_invitee, 'referral', null, null,
      jsonb_build_object(
        'role', 'invitee', 'kind', 'star', 'amount', (v_rules ->> 'invitee_stars')::integer,
        'name', v_inviter.display_name
      ),
      false
    );
  end if;
  update public.referrals
  set qualified_at = v_now, invitee_reward_at = case when v_welcomed then v_now else invitee_reward_at end
  where id = v_ref.id;

  if v_inviter.id is null or v_inviter.status not in ('active', 'paused') then
    update public.referrals set status = 'ineligible', status_reason = 'inviter_inactive' where id = v_ref.id;
    return;
  end if;

  select count(*) into v_this_month
  from public.referrals
  where inviter_id = v_inviter.id and status = 'rewarded' and inviter_reward_at >= date_trunc('month', v_now, 'UTC');
  if v_this_month >= (v_rules ->> 'monthly_cap')::integer then
    update public.referrals set status = 'capped' where id = v_ref.id;
    return;
  end if;

  if private.grant_referral_credit(
    v_inviter.id, 'star', (v_rules ->> 'inviter_stars')::integer, 'referral:' || v_ref.id || ':inviter'
  ) then
    perform private.notify(
      v_inviter.id, 'referral', null, null,
      jsonb_build_object('role', 'inviter', 'kind', 'star', 'amount', (v_rules ->> 'inviter_stars')::integer),
      false
    );
  end if;
  update public.referrals set status = 'rewarded', inviter_reward_at = v_now where id = v_ref.id;

  -- Verified before finishing onboarding: the boost is due now.
  if v_invitee.verified_at is not null then
    perform private.reward_verified_referral(p_invitee);
  end if;
end;
$$;

-- The new member was banned. Within 14 days of finishing onboarding, take back what's left of every
-- reward from this invite. Credits are spent oldest first, so anything added to a balance after the
-- reward (a purchased pack, say) is never taken: only the part of the reward that is still unspent.
create or replace function private.reverse_referral(p_invitee uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_ref public.referrals;
  v_grant public.credit_ledger;
  v_later integer;
  v_take integer;
begin
  select * into v_ref from public.referrals where invitee_id = p_invitee for update;
  if v_ref.id is null or v_ref.status = 'reversed' then
    return;
  end if;
  if v_ref.status = 'pending' then
    update public.referrals set status = 'ineligible', status_reason = 'invitee_banned' where id = v_ref.id;
    return;
  end if;
  if v_ref.qualified_at is null
     or v_ref.qualified_at < now() - make_interval(days => (private.referral_rules() ->> 'reversal_days')::integer)
     or (v_ref.invitee_reward_at is null and v_ref.inviter_reward_at is null) then
    return;
  end if;

  for v_grant in
    select * from public.credit_ledger
    where reason = 'grant' and ref like ('referral:' || v_ref.id::text || ':%')
    order by id
  loop
    -- Take the same locks spending does (swipe for stars, activate_boost for boosts), so the
    -- balance can't move underneath us.
    if v_grant.kind = 'star' then
      perform pg_advisory_xact_lock(hashtextextended('stars:' || v_grant.user_id::text, 0));
    else
      perform 1 from public.profiles where id = v_grant.user_id for update;
    end if;
    -- What was added after this reward and is still there (net of its own reversals) sits on top of it.
    select coalesce(sum(l.delta), 0)::integer into v_later
    from public.credit_ledger l
    where l.user_id = v_grant.user_id and l.kind = v_grant.kind and l.id > v_grant.id
      and (
        l.delta > 0
        or (l.reason = 'reversal' and exists (
          select 1 from public.credit_ledger o
          where o.user_id = l.user_id and o.kind = l.kind and o.ref = l.ref and o.id > v_grant.id and o.delta > 0
        ))
      );
    v_take := least(
      v_grant.delta,
      greatest(private.credit_balance(v_grant.user_id, v_grant.kind) - v_later, 0)
    );
    if v_take > 0 then
      insert into public.credit_ledger (user_id, kind, delta, reason, ref)
      values (v_grant.user_id, v_grant.kind, -v_take, 'reversal', v_grant.ref)
      on conflict (reason, ref, kind) where reason in ('purchase', 'reversal') do nothing;
    end if;
  end loop;

  update public.referrals
  set status = 'reversed', status_reason = 'invitee_banned', reversed_at = now()
  where id = v_ref.id;
end;
$$;

create or replace function private.profiles_referral_events()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.onboarded_at is not null and old.onboarded_at is null then
    perform private.qualify_referral(new.id);
  end if;
  if new.verified_at is not null and old.verified_at is null then
    perform private.reward_verified_referral(new.id);
  end if;
  if new.status = 'banned' and old.status is distinct from 'banned' then
    perform private.reverse_referral(new.id);
  end if;
  return null;
end;
$$;

create trigger profiles_referral_events
after update of onboarded_at, verified_at, status on public.profiles
for each row
when (
  old.onboarded_at is distinct from new.onboarded_at
  or old.verified_at is distinct from new.verified_at
  or old.status is distinct from new.status
)
execute function private.profiles_referral_events();

-- -----------------------------------------------------------------------------
-- Member RPCs
-- -----------------------------------------------------------------------------

-- Everything the Invite screen needs. Counts only: never who joined.
create or replace function public.get_my_invite()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me public.profiles := private.require_member(array['active', 'paused']::public.profile_status[]);
  v_code public.referral_codes;
  v_month timestamptz := date_trunc('month', now(), 'UTC');
  v_progress jsonb;
  v_by jsonb;
begin
  perform private.ensure_invite_code(v_me.id);
  select * into v_code from public.referral_codes where user_id = v_me.id;

  select jsonb_build_object(
    'opened', v_code.open_count,
    'joined', count(*),
    'finished', count(*) filter (where r.qualified_at is not null),
    'rewarded', count(*) filter (where r.inviter_reward_at is not null and r.status <> 'reversed'),
    'this_month', count(*) filter (where r.status = 'rewarded' and r.inviter_reward_at >= v_month),
    'reversed', count(*) filter (where r.status = 'reversed' and r.inviter_reward_at is not null)
  ) into v_progress
  from public.referrals r
  where r.inviter_id = v_me.id;

  select jsonb_build_object(
    'name', p.display_name,
    'status', r.status,
    'stars', coalesce((
      select sum(l.delta) from public.credit_ledger l
      where l.user_id = v_me.id and l.kind = 'star' and l.ref = 'referral:' || r.id || ':invitee'
    ), 0)
  ) into v_by
  from public.referrals r
  left join public.profiles p on p.id = r.inviter_id
  where r.invitee_id = v_me.id;

  return jsonb_build_object(
    'code', v_code.code,
    'show_photo', v_code.show_photo,
    'rules', private.referral_rules(),
    'progress', v_progress,
    'earned', jsonb_build_object(
      'stars', coalesce((
        select sum(l.delta) from public.credit_ledger l
        where l.user_id = v_me.id and l.kind = 'star' and l.ref like 'referral:%:inviter'
      ), 0),
      'boosts', coalesce((
        select sum(l.delta) from public.credit_ledger l
        where l.user_id = v_me.id and l.kind = 'boost' and l.ref like 'referral:%:boost'
      ), 0)
    ),
    'month_resets_at', v_month + interval '1 month',
    'referred_by', v_by
  );
end;
$$;

-- Show my photo on my invite page (off by default; only the first name shows otherwise).
create or replace function public.set_invite_photo(p_show boolean)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me public.profiles := private.require_member(array['active', 'paused']::public.profile_status[]);
begin
  perform private.ensure_invite_code(v_me.id);
  update public.referral_codes set show_photo = coalesce(p_show, false) where user_id = v_me.id;
  return coalesce(p_show, false);
end;
$$;

-- -----------------------------------------------------------------------------
-- Admin
-- -----------------------------------------------------------------------------
create or replace function public.admin_referral_summary(p_user uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_code public.referral_codes;
begin
  perform private.require_admin();
  select * into v_code from public.referral_codes where user_id = p_user;
  return jsonb_build_object(
    'code', v_code.code,
    'show_photo', coalesce(v_code.show_photo, false),
    'opened', coalesce(v_code.open_count, 0),
    'referred_by', (
      select jsonb_build_object(
        'inviter_id', r.inviter_id, 'name', p.display_name, 'status', r.status, 'status_reason', r.status_reason,
        'joined_at', r.joined_at, 'qualified_at', r.qualified_at
      )
      from public.referrals r
      left join public.profiles p on p.id = r.inviter_id
      where r.invitee_id = p_user
    ),
    'totals', (
      select jsonb_build_object(
        'joined', count(*),
        'pending', count(*) filter (where r.status = 'pending'),
        'rewarded', count(*) filter (where r.status = 'rewarded'),
        'capped', count(*) filter (where r.status = 'capped'),
        'ineligible', count(*) filter (where r.status = 'ineligible'),
        'reversed', count(*) filter (where r.status = 'reversed')
      )
      from public.referrals r
      where r.inviter_id = p_user
    ),
    'earned', jsonb_build_object(
      'stars', coalesce((
        select sum(l.delta) from public.credit_ledger l
        where l.user_id = p_user and l.kind = 'star' and l.ref like 'referral:%:inviter'
      ), 0),
      'boosts', coalesce((
        select sum(l.delta) from public.credit_ledger l
        where l.user_id = p_user and l.kind = 'boost' and l.ref like 'referral:%:boost'
      ), 0)
    ),
    'invitees', coalesce((
      select jsonb_agg(jsonb_build_object(
        'invitee_id', x.invitee_id, 'name', x.display_name, 'profile_status', x.profile_status,
        'status', x.status, 'status_reason', x.status_reason, 'joined_at', x.joined_at,
        'qualified_at', x.qualified_at, 'boost_reward_at', x.boost_reward_at
      ) order by x.joined_at desc)
      from (
        select r.*, p.display_name, p.status as profile_status
        from public.referrals r
        left join public.profiles p on p.id = r.invitee_id
        where r.inviter_id = p_user
        order by r.joined_at desc
        limit 100
      ) x
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.admin_top_referrers(p_days integer default 30, p_limit integer default 25)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_days integer := least(greatest(coalesce(p_days, 30), 1), 365);
  v_since timestamptz := now() - make_interval(days => least(greatest(coalesce(p_days, 30), 1), 365));
begin
  perform private.require_admin();
  return jsonb_build_object(
    'days', v_days,
    'totals', (
      select jsonb_build_object(
        'joined', count(*),
        'finished', count(*) filter (where r.qualified_at is not null),
        'rewarded', count(*) filter (where r.status = 'rewarded'),
        'capped', count(*) filter (where r.status = 'capped'),
        'ineligible', count(*) filter (where r.status = 'ineligible'),
        'reversed', count(*) filter (where r.status = 'reversed'),
        'inviters', count(distinct r.inviter_id)
      )
      from public.referrals r
      where r.joined_at >= v_since
    ),
    'granted', jsonb_build_object(
      'stars', coalesce((
        select sum(l.delta) from public.credit_ledger l
        where l.kind = 'star' and l.ref like 'referral:%' and l.created_at >= v_since
      ), 0),
      'boosts', coalesce((
        select sum(l.delta) from public.credit_ledger l
        where l.kind = 'boost' and l.ref like 'referral:%' and l.created_at >= v_since
      ), 0)
    ),
    'referrers', coalesce((
      select jsonb_agg(row_to_json(t) order by t.rewarded desc, t.joined desc, t.last_joined_at desc)
      from (
        select
          p.id, p.display_name, u.email, p.status, p.city_label,
          (select ph.thumb_path from public.photos ph where ph.user_id = p.id and ph.status = 'approved' order by ph.position limit 1) as thumb_path,
          count(*) as joined,
          count(*) filter (where r.qualified_at is not null) as finished,
          count(*) filter (where r.status = 'rewarded') as rewarded,
          count(*) filter (where r.status = 'capped') as capped,
          count(*) filter (where r.status = 'reversed') as reversed,
          max(r.joined_at) as last_joined_at,
          coalesce((select c.open_count from public.referral_codes c where c.user_id = p.id), 0) as opened
        from public.referrals r
        join public.profiles p on p.id = r.inviter_id
        join auth.users u on u.id = p.id
        where r.joined_at >= v_since
        group by p.id, u.email
        order by count(*) filter (where r.status = 'rewarded') desc, count(*) desc, max(r.joined_at) desc
        limit least(greatest(coalesce(p_limit, 25), 1), 100)
      ) t
    ), '[]'::jsonb)
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- Grants
-- -----------------------------------------------------------------------------
revoke all on function public.attach_referral(uuid, text) from public, anon, authenticated;
revoke all on function public.lookup_invite(text, text, text, uuid) from public, anon, authenticated;
revoke all on function public.get_my_invite() from public, anon;
revoke all on function public.set_invite_photo(boolean) from public, anon;
revoke all on function public.admin_referral_summary(uuid) from public, anon;
revoke all on function public.admin_top_referrers(integer, integer) from public, anon;

grant execute on function public.attach_referral(uuid, text) to service_role;
grant execute on function public.lookup_invite(text, text, text, uuid) to service_role;
grant execute on function public.get_my_invite() to authenticated;
grant execute on function public.set_invite_photo(boolean) to authenticated;
grant execute on function public.admin_referral_summary(uuid) to authenticated;
grant execute on function public.admin_top_referrers(integer, integer) to authenticated;
