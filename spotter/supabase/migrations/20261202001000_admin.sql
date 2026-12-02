-- =============================================================================
-- Spotter: admin (moderation, user management, metrics). Every function checks
-- is_admin() itself and writes an audit row to admin_actions.
-- =============================================================================

create or replace function private.require_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return (select auth.uid());
end;
$$;

create or replace function private.audit(p_action text, p_target_user uuid, p_target_id text, p_details jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.admin_actions (admin_id, action, target_user_id, target_id, details)
  values ((select auth.uid()), p_action, p_target_user, p_target_id, coalesce(p_details, '{}'::jsonb));
$$;

-- -----------------------------------------------------------------------------
-- Users
-- -----------------------------------------------------------------------------
create or replace function public.admin_search_users(
  p_query text default null, p_status public.profile_status default null, p_limit integer default 50, p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_q text := nullif(lower(btrim(coalesce(p_query, ''))), '');
  v_result jsonb;
begin
  perform private.require_admin();
  select coalesce(jsonb_agg(row_to_json(r) order by r.created_at desc), '[]'::jsonb) into v_result
  from (
    select
      p.id, p.display_name, u.email, p.status, p.role, p.is_demo, p.hidden_pending_review, p.city_label,
      extract(year from age(p.birthdate))::integer as age,
      p.created_at, p.last_active_at,
      public.is_premium(p.id) as premium,
      (select count(*) from public.reports r where r.reported_id = p.id) as report_count,
      (select count(*) from public.reports r where r.reported_id = p.id and r.status = 'open') as open_reports,
      (select ph.thumb_path from public.photos ph where ph.user_id = p.id order by ph.position limit 1) as thumb_path
    from public.profiles p
    join auth.users u on u.id = p.id
    where (p_status is null or p.status = p_status)
      and (
        v_q is null
        or lower(u.email) like '%' || v_q || '%'
        or lower(coalesce(p.display_name, '')) like '%' || v_q || '%'
        or p.id::text = v_q
      )
    order by p.created_at desc
    limit least(greatest(coalesce(p_limit, 50), 1), 200)
    offset greatest(coalesce(p_offset, 0), 0)
  ) r;
  return v_result;
end;
$$;

create or replace function public.admin_get_user(p_user uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_p public.profiles;
  v_email text;
  v_confirmed timestamptz;
  v_last_sign_in timestamptz;
begin
  perform private.require_admin();
  select * into v_p from public.profiles where id = p_user;
  if v_p.id is null then
    return null;
  end if;
  select email, email_confirmed_at, last_sign_in_at into v_email, v_confirmed, v_last_sign_in from auth.users where id = p_user;
  return jsonb_build_object(
    'profile', to_jsonb(v_p) - 'location' - 'prompt_terms',
    'email', v_email,
    'email_confirmed_at', v_confirmed,
    'last_sign_in_at', v_last_sign_in,
    'age', extract(year from age(v_p.birthdate))::integer,
    'premium', public.is_premium(p_user),
    'subscription', (select to_jsonb(s) from public.subscriptions s where s.user_id = p_user),
    'photos', coalesce((select jsonb_agg(to_jsonb(ph) order by ph.position) from public.photos ph where ph.user_id = p_user), '[]'::jsonb),
    'prompts', coalesce((
      select jsonb_agg(jsonb_build_object('prompt', pr.body, 'answer', pp.answer) order by pp.position)
      from public.profile_prompts pp join public.prompts pr on pr.id = pp.prompt_id where pp.user_id = p_user
    ), '[]'::jsonb),
    'reports_against', coalesce((
      select jsonb_agg(to_jsonb(r) order by r.created_at desc) from public.reports r where r.reported_id = p_user
    ), '[]'::jsonb),
    'reports_filed', (select count(*) from public.reports r where r.reporter_id = p_user),
    'stats', jsonb_build_object(
      'likes_sent', (select count(*) from public.swipes s where s.swiper_id = p_user and s.action <> 'pass'),
      'likes_received', (select count(*) from public.swipes s where s.target_id = p_user and s.action <> 'pass'),
      'matches', (select count(*) from public.matches m where p_user in (m.user_a, m.user_b)),
      'messages_sent', (select count(*) from public.messages m where m.sender_id = p_user),
      'blocked_by', (select count(*) from public.blocks b where b.blocked_id = p_user)
    ),
    'actions', coalesce((
      select jsonb_agg(to_jsonb(a) order by a.created_at desc)
      from (select * from public.admin_actions where target_user_id = p_user order by created_at desc limit 50) a
    ), '[]'::jsonb)
  );
end;
$$;

-- action: 'suspend' (requires p_days), 'ban', 'reinstate', 'hide', 'unhide'
create or replace function public.admin_set_user_status(p_user uuid, p_action text, p_reason text, p_days integer default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_p public.profiles;
  v_email text;
begin
  select * into v_p from public.profiles where id = p_user for update;
  if v_p.id is null then
    raise exception 'user_not_found' using errcode = 'P0001';
  end if;
  if p_user = v_admin then
    raise exception 'cannot_moderate_self' using errcode = 'P0001';
  end if;

  if p_action = 'suspend' then
    if p_days is null or p_days < 1 or p_days > 365 then
      raise exception 'invalid_duration' using errcode = 'P0001';
    end if;
    update public.profiles
    set status = 'suspended', status_reason = p_reason, suspended_until = now() + make_interval(days => p_days)
    where id = p_user;
  elsif p_action = 'ban' then
    update public.profiles set status = 'banned', status_reason = p_reason, suspended_until = null where id = p_user;
    select email into v_email from auth.users where id = p_user;
    if v_email is not null then
      insert into private.banned_emails (email_hash, reason, created_by)
      values (encode(extensions.digest(lower(v_email), 'sha256'), 'hex'), coalesce(p_reason, 'banned'), v_admin)
      on conflict (email_hash) do update set reason = excluded.reason, expires_at = null;
    end if;
    update public.reports
    set status = 'actioned', action_taken = coalesce(action_taken, 'banned'), reviewed_by = v_admin, reviewed_at = now()
    where reported_id = p_user and status = 'open';
  elsif p_action = 'reinstate' then
    update public.profiles
    set status = case when onboarded_at is null then 'onboarding'::public.profile_status else 'active'::public.profile_status end,
        status_reason = null, suspended_until = null, hidden_pending_review = false
    where id = p_user;
    select email into v_email from auth.users where id = p_user;
    if v_email is not null then
      delete from private.banned_emails where email_hash = encode(extensions.digest(lower(v_email), 'sha256'), 'hex');
    end if;
  elsif p_action = 'hide' then
    update public.profiles set hidden_pending_review = true where id = p_user;
  elsif p_action = 'unhide' then
    update public.profiles set hidden_pending_review = false where id = p_user;
  else
    raise exception 'invalid_action' using errcode = 'P0001';
  end if;

  perform private.audit('user.' || p_action, p_user, null, jsonb_build_object('reason', p_reason, 'days', p_days));
  if p_action in ('suspend', 'ban') then
    perform private.notify(p_user, 'account', null, null, jsonb_build_object('action', p_action, 'reason', p_reason, 'days', p_days), false);
  end if;
  return (select to_jsonb(p) - 'location' - 'prompt_terms' from public.profiles p where p.id = p_user);
end;
$$;

create or replace function public.admin_grant_premium(p_user uuid, p_days integer)
returns timestamptz
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_until timestamptz;
begin
  perform private.require_admin();
  if p_days is null or p_days < 0 or p_days > 3650 then
    raise exception 'invalid_duration' using errcode = 'P0001';
  end if;
  v_until := case when p_days = 0 then null else now() + make_interval(days => p_days) end;
  update public.profiles set premium_comp_until = v_until where id = p_user;
  perform private.audit('user.comp_premium', p_user, null, jsonb_build_object('days', p_days));
  return v_until;
end;
$$;

-- -----------------------------------------------------------------------------
-- Photo moderation queue
-- -----------------------------------------------------------------------------
create or replace function public.admin_photo_queue(p_limit integer default 60)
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
  select coalesce(jsonb_agg(row_to_json(q) order by q.created_at), '[]'::jsonb) into v_result
  from (
    select ph.id, ph.user_id, ph.path, ph.thumb_path, ph.width, ph.height, ph.position, ph.created_at,
           p.display_name, extract(year from age(p.birthdate))::integer as age, p.status as user_status, p.is_demo,
           (select count(*) from public.reports r where r.reported_id = p.id and r.status = 'open') as open_reports
    from public.photos ph
    join public.profiles p on p.id = ph.user_id
    where ph.status = 'pending'
    order by ph.created_at
    limit least(greatest(coalesce(p_limit, 60), 1), 200)
  ) q;
  return v_result;
end;
$$;

-- Approve keeps the photo. Reject deletes the row and returns storage paths for the server to remove.
create or replace function public.admin_review_photo(p_photo_id uuid, p_approve boolean, p_reason text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_photo public.photos;
begin
  select * into v_photo from public.photos where id = p_photo_id for update;
  if v_photo.id is null then
    raise exception 'photo_not_found' using errcode = 'P0001';
  end if;
  if p_approve then
    update public.photos set status = 'approved', reviewed_by = v_admin, reviewed_at = now(), rejection_reason = null
    where id = p_photo_id;
    if v_photo.status <> 'approved' then
      perform private.notify(v_photo.user_id, 'photo_approved', null, null, jsonb_build_object('photo_id', p_photo_id), false);
    end if;
    perform private.audit('photo.approve', v_photo.user_id, p_photo_id::text, '{}'::jsonb);
    -- The server moves the files from photo-review to the public photos bucket.
    return jsonb_build_object('status', 'approved', 'previous_status', v_photo.status, 'paths', jsonb_build_array(v_photo.path, v_photo.thumb_path));
  end if;

  delete from public.photos where id = p_photo_id;
  perform private.compact_photo_positions(v_photo.user_id);
  perform private.notify(v_photo.user_id, 'photo_rejected', null, null, jsonb_build_object('reason', coalesce(p_reason, 'guidelines')), false);
  perform private.audit('photo.reject', v_photo.user_id, p_photo_id::text, jsonb_build_object('reason', p_reason));
  -- The server removes the files from whichever bucket they were in.
  return jsonb_build_object('status', 'rejected', 'previous_status', v_photo.status, 'paths', jsonb_build_array(v_photo.path, v_photo.thumb_path));
end;
$$;

-- -----------------------------------------------------------------------------
-- Reports queue
-- -----------------------------------------------------------------------------
create or replace function public.admin_reports(p_status public.report_status default 'open', p_limit integer default 100)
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
  select coalesce(jsonb_agg(row_to_json(q) order by q.priority desc, q.created_at), '[]'::jsonb) into v_result
  from (
    select r.*,
           case when r.reason = 'underage' then 3 when r.reason in ('harassment', 'hate_speech', 'offline_behavior') then 2 else 1 end as priority,
           private.mini_card(r.reported_id) as reported,
           private.mini_card(r.reporter_id) as reporter,
           (select count(*) from public.reports x where x.reported_id = r.reported_id) as total_reports_against,
           (select p.status from public.profiles p where p.id = r.reported_id) as reported_status,
           (select p.hidden_pending_review from public.profiles p where p.id = r.reported_id) as reported_hidden
    from public.reports r
    where p_status is null or r.status = p_status
    order by r.created_at
    limit least(greatest(coalesce(p_limit, 100), 1), 500)
  ) q;
  return v_result;
end;
$$;

create or replace function public.admin_resolve_report(p_report_id uuid, p_status public.report_status, p_action text, p_note text default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_report public.reports;
begin
  select * into v_report from public.reports where id = p_report_id for update;
  if v_report.id is null then
    raise exception 'report_not_found' using errcode = 'P0001';
  end if;
  if p_status = 'open' then
    raise exception 'invalid_status' using errcode = 'P0001';
  end if;
  update public.reports
  set status = p_status, action_taken = p_action, resolution_note = p_note, reviewed_by = v_admin, reviewed_at = now()
  where id = p_report_id;
  -- Dismissing the last open report lifts an automatic hide.
  if p_status = 'dismissed' and v_report.reported_id is not null and not exists (
    select 1 from public.reports where reported_id = v_report.reported_id and status = 'open'
  ) then
    update public.profiles set hidden_pending_review = false where id = v_report.reported_id and status = 'active';
  end if;
  perform private.audit('report.' || p_status::text, v_report.reported_id, p_report_id::text, jsonb_build_object('action', p_action, 'note', p_note));
end;
$$;

-- -----------------------------------------------------------------------------
-- Config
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
      free_daily_superlikes = coalesce((p_config ->> 'free_daily_superlikes')::smallint, free_daily_superlikes),
      premium_daily_superlikes = coalesce((p_config ->> 'premium_daily_superlikes')::smallint, premium_daily_superlikes),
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
-- Metrics: daily series + headline numbers. Demo profiles are excluded.
-- -----------------------------------------------------------------------------
create or replace function public.admin_metrics(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_days integer := least(greatest(coalesce(p_days, 30), 7), 365);
  v_start date := current_date - (v_days - 1);
  v_series jsonb;
  v_total_users integer;
  v_active_profiles integer;
  v_paying integer;
  v_ever_paid integer;
  v_mrr_cents bigint;
  v_dau integer;
  v_wau integer;
  v_mau integer;
  v_open_reports integer;
  v_pending_photos integer;
  v_hidden integer;
begin
  perform private.require_admin();

  with days as (
    select generate_series(v_start, current_date, interval '1 day')::date as day
  ),
  signups as (
    select p.created_at::date as day, count(*) as n
    from public.profiles p join auth.users u on u.id = p.id
    where not p.is_demo and p.created_at >= v_start and (u.email_confirmed_at is not null or u.last_sign_in_at is not null)
    group by 1
  ),
  onboarded as (
    select p.onboarded_at::date as day, count(*) as n
    from public.profiles p
    where not p.is_demo and p.onboarded_at >= v_start
    group by 1
  ),
  dau as (
    select a.day, count(*) as n
    from public.user_activity a join public.profiles p on p.id = a.user_id
    where not p.is_demo and a.day >= v_start
    group by 1
  ),
  matches as (
    select m.created_at::date as day, count(*) as n
    from public.matches m
    join public.profiles pa on pa.id = m.user_a
    join public.profiles pb on pb.id = m.user_b
    where m.created_at >= v_start and not pa.is_demo and not pb.is_demo
    group by 1
  ),
  messages as (
    select msg.created_at::date as day, count(*) as n
    from public.messages msg join public.profiles p on p.id = msg.sender_id
    where msg.created_at >= v_start and not p.is_demo
    group by 1
  ),
  conversions as (
    select s.first_paid_at::date as day, count(*) as n
    from public.subscriptions s
    where s.first_paid_at >= v_start
    group by 1
  )
  select jsonb_agg(jsonb_build_object(
    'day', d.day,
    'signups', coalesce(s.n, 0),
    'onboarded', coalesce(o.n, 0),
    'dau', coalesce(a.n, 0),
    'matches', coalesce(m.n, 0),
    'messages', coalesce(x.n, 0),
    'conversions', coalesce(c.n, 0)
  ) order by d.day)
  into v_series
  from days d
  left join signups s on s.day = d.day
  left join onboarded o on o.day = d.day
  left join dau a on a.day = d.day
  left join matches m on m.day = d.day
  left join messages x on x.day = d.day
  left join conversions c on c.day = d.day;

  select count(*) into v_total_users from public.profiles where not is_demo and status <> 'banned';
  select count(*) into v_active_profiles from public.profiles where not is_demo and status = 'active';
  select count(*) into v_paying from public.subscriptions where status in ('active', 'trialing', 'past_due');
  select count(*) into v_ever_paid from public.subscriptions where first_paid_at is not null;
  select coalesce(sum(
    case billing_interval
      when 'month' then amount_cents::numeric / greatest(interval_count, 1)
      when 'year' then amount_cents::numeric / (12 * greatest(interval_count, 1))
      when 'week' then amount_cents::numeric * 52 / 12 / greatest(interval_count, 1)
      when 'day' then amount_cents::numeric * 365 / 12 / greatest(interval_count, 1)
      else 0
    end
  ), 0)::bigint
  into v_mrr_cents
  from public.subscriptions
  where status in ('active', 'past_due') and not cancel_at_period_end;

  select count(*) into v_dau from public.user_activity a join public.profiles p on p.id = a.user_id where not p.is_demo and a.day = current_date;
  select count(distinct a.user_id) into v_wau from public.user_activity a join public.profiles p on p.id = a.user_id where not p.is_demo and a.day > current_date - 7;
  select count(distinct a.user_id) into v_mau from public.user_activity a join public.profiles p on p.id = a.user_id where not p.is_demo and a.day > current_date - 30;
  select count(*) into v_open_reports from public.reports where status = 'open';
  select count(*) into v_pending_photos from public.photos where status = 'pending';
  select count(*) into v_hidden from public.profiles where hidden_pending_review and status = 'active';

  return jsonb_build_object(
    'days', v_days,
    'series', coalesce(v_series, '[]'::jsonb),
    'totals', jsonb_build_object(
      'users', v_total_users,
      'active_profiles', v_active_profiles,
      'paying', v_paying,
      'ever_paid', v_ever_paid,
      'conversion_rate', case when v_total_users = 0 then 0 else round(100.0 * v_ever_paid / v_total_users, 2) end,
      'mrr_cents', v_mrr_cents,
      'dau', v_dau,
      'wau', v_wau,
      'mau', v_mau,
      'open_reports', v_open_reports,
      'pending_photos', v_pending_photos,
      'hidden_profiles', v_hidden
    )
  );
end;
$$;

grant execute on function
  public.admin_search_users(text, public.profile_status, integer, integer),
  public.admin_get_user(uuid),
  public.admin_set_user_status(uuid, text, text, integer),
  public.admin_grant_premium(uuid, integer),
  public.admin_photo_queue(integer),
  public.admin_review_photo(uuid, boolean, text),
  public.admin_reports(public.report_status, integer),
  public.admin_resolve_report(uuid, public.report_status, text, text),
  public.admin_update_config(jsonb),
  public.admin_metrics(integer)
to authenticated;
