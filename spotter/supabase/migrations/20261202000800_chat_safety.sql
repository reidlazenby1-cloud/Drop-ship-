-- =============================================================================
-- Spotter: matches list, chat, reactions, unmatch, block, report, activity
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Matches list
-- -----------------------------------------------------------------------------
create or replace function private.mini_card(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'name', p.display_name,
    'age', extract(year from age(p.birthdate))::integer,
    'thumb_path', ph.thumb_path,
    'blur', ph.blur_data_url,
    'status', p.status
  )
  from public.profiles p
  left join lateral (
    select x.thumb_path, x.blur_data_url
    from public.photos x
    where x.user_id = p.id and x.status = 'approved'
    order by x.position
    limit 1
  ) ph on true
  where p.id = p_user;
$$;

create or replace function public.get_matches()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select coalesce(jsonb_agg(row_data order by sort_at desc), '[]'::jsonb) into v_result
  from (
    select
      jsonb_build_object(
        'match_id', m.id,
        'created_at', m.created_at,
        'last_message_at', m.last_message_at,
        'preview', m.last_message_preview,
        'last_sender_is_me', m.last_message_sender = v_uid,
        'unread_count', (
          select count(*) from public.messages msg
          where msg.match_id = m.id and msg.read_at is null and msg.sender_id <> v_uid
        ),
        'other', private.mini_card(case when m.user_a = v_uid then m.user_b else m.user_a end)
      ) as row_data,
      coalesce(m.last_message_at, m.created_at) as sort_at
    from public.matches m
    join public.profiles other on other.id = case when m.user_a = v_uid then m.user_b else m.user_a end
    where v_uid in (m.user_a, m.user_b)
      and m.unmatched_at is null
      and other.status in ('active', 'paused')
      and not public.is_blocked_pair(m.user_a, m.user_b)
  ) rows;
  return v_result;
end;
$$;

-- One match with the other person's full card (chat header, icebreakers, safety card).
create or replace function public.get_match(p_match_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me public.profiles;
  v_match public.matches;
  v_other public.profiles;
begin
  select * into v_me from public.profiles where id = (select auth.uid());
  if v_me.id is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not public.is_match_participant(p_match_id) then
    return null;
  end if;
  select * into v_match from public.matches where id = p_match_id;
  select * into v_other from public.profiles
  where id = case when v_match.user_a = v_me.id then v_match.user_b else v_match.user_a end;
  return jsonb_build_object(
    'match_id', v_match.id,
    'created_at', v_match.created_at,
    'other', private.profile_card(v_me, v_other),
    'first_match_safety', v_me.first_match_seen_at is null,
    'conversation_started', exists (select 1 from public.messages where match_id = p_match_id),
    'they_replied', exists (select 1 from public.messages where match_id = p_match_id and sender_id = v_other.id),
    'i_sent', exists (select 1 from public.messages where match_id = p_match_id and sender_id = v_me.id)
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- Sending messages
-- -----------------------------------------------------------------------------
create or replace function private.notify_message(p_user uuid, p_actor uuid, p_match uuid, p_preview text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.notifications
  set count = count + 1, updated_at = now(), data = jsonb_build_object('preview', p_preview)
  where id = (
    select id from public.notifications
    where user_id = p_user and type = 'message' and match_id = p_match and read_at is null
    order by updated_at desc limit 1
  );
  if not found then
    perform private.notify(p_user, 'message', p_actor, p_match, jsonb_build_object('preview', p_preview), true);
  end if;
end;
$$;

create or replace function public.send_message(
  p_match_id uuid,
  p_body text default null,
  p_image_path text default null,
  p_image_width integer default null,
  p_image_height integer default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me public.profiles;
  v_match public.matches;
  v_other uuid;
  v_other_status public.profile_status;
  v_body text := nullif(btrim(coalesce(p_body, '')), '');
  v_first_contact boolean;
  v_count integer;
  v_msg public.messages;
  v_preview text;
begin
  select * into v_me from public.profiles where id = (select auth.uid());
  if v_me.id is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if v_me.status not in ('active', 'paused') then
    raise exception 'account_not_active' using errcode = 'P0001';
  end if;

  select * into v_match from public.matches where id = p_match_id for update;
  if v_match.id is null or v_me.id not in (v_match.user_a, v_match.user_b) or v_match.unmatched_at is not null then
    raise exception 'match_unavailable' using errcode = 'P0001';
  end if;
  v_other := case when v_match.user_a = v_me.id then v_match.user_b else v_match.user_a end;
  select status into v_other_status from public.profiles where id = v_other;
  if v_other_status is null or v_other_status not in ('active', 'paused') or public.is_blocked_pair(v_me.id, v_other) then
    raise exception 'match_unavailable' using errcode = 'P0001';
  end if;

  if v_body is null and p_image_path is null then
    raise exception 'empty_message' using errcode = 'P0001';
  end if;
  if v_body is not null and char_length(v_body) > 2000 then
    raise exception 'message_too_long' using errcode = 'P0001';
  end if;
  if p_image_path is not null then
    if p_image_path not like p_match_id::text || '/%'
       or not exists (select 1 from storage.objects o where o.bucket_id = 'chat-media' and o.name = p_image_path) then
      raise exception 'invalid_image' using errcode = 'P0001';
    end if;
  end if;

  -- Rate limits: 20 messages a minute overall.
  select count(*) into v_count from public.messages where sender_id = v_me.id and created_at > now() - interval '1 minute';
  if v_count >= 20 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  -- Until the other person replies, openers are filtered: no links or contact info, no profanity, no photos.
  v_first_contact := not exists (select 1 from public.messages where match_id = p_match_id and sender_id = v_other);
  if v_first_contact then
    if p_image_path is not null then
      raise exception 'first_message_image' using errcode = 'P0001';
    end if;
    perform public.assert_clean_opener(v_body);
    -- Openers to people who haven't replied: max 50 conversations a day (anti-spam).
    select count(distinct m.match_id) into v_count
    from public.messages m
    where m.sender_id = v_me.id
      and m.created_at > now() - interval '24 hours'
      and not exists (select 1 from public.messages r where r.match_id = m.match_id and r.sender_id <> v_me.id);
    if v_count >= 50 and not exists (select 1 from public.messages where match_id = p_match_id and sender_id = v_me.id) then
      raise exception 'rate_limited' using errcode = 'P0001';
    end if;
  elsif v_body is not null and public.has_blocked_terms(v_body, array['slur']) then
    raise exception 'blocked_language' using errcode = 'P0001';
  end if;

  insert into public.messages (match_id, sender_id, kind, body, image_path, image_width, image_height)
  values (
    p_match_id, v_me.id,
    case when p_image_path is not null then 'image' else 'text' end,
    v_body, p_image_path, p_image_width, p_image_height
  )
  returning * into v_msg;

  v_preview := case when v_msg.kind = 'image' then '📷 Photo' else left(v_body, 120) end;
  update public.matches
  set last_message_at = v_msg.created_at, last_message_preview = v_preview, last_message_sender = v_me.id
  where id = p_match_id;

  perform private.notify_message(v_other, v_me.id, p_match_id, v_preview);

  return to_jsonb(v_msg);
end;
$$;

-- Read receipts: marks everything the other person sent as read and clears related notifications.
create or replace function public.mark_read(p_match_id uuid)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_count integer;
begin
  if not public.is_match_participant(p_match_id) then
    return 0;
  end if;
  update public.messages
  set read_at = now()
  where match_id = p_match_id and sender_id <> v_uid and read_at is null;
  get diagnostics v_count = row_count;
  update public.notifications
  set read_at = now()
  where user_id = v_uid and match_id = p_match_id and read_at is null and type in ('message', 'match');
  if v_count > 0 then
    perform realtime.send(
      jsonb_build_object('reader_id', v_uid, 'read_at', now()),
      'read', 'chat:' || p_match_id::text, true
    );
  end if;
  return v_count;
end;
$$;

-- emoji = null removes your reaction.
create or replace function public.react_to_message(p_message_id uuid, p_emoji text default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_match_id uuid;
begin
  select match_id into v_match_id from public.messages where id = p_message_id;
  if v_match_id is null or not public.is_match_participant(v_match_id) then
    raise exception 'match_unavailable' using errcode = 'P0001';
  end if;
  if p_emoji is null then
    delete from public.message_reactions where message_id = p_message_id and user_id = v_uid;
  else
    insert into public.message_reactions (message_id, user_id, emoji)
    values (p_message_id, v_uid, p_emoji)
    on conflict (message_id, user_id) do update set emoji = excluded.emoji, created_at = now();
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- Unmatch, block, report
-- -----------------------------------------------------------------------------
create or replace function public.unmatch(p_match_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  update public.matches
  set unmatched_at = now(), unmatched_by = v_uid
  where id = p_match_id and v_uid in (user_a, user_b) and unmatched_at is null;
  if not found then
    raise exception 'match_unavailable' using errcode = 'P0001';
  end if;
  delete from public.notifications where match_id = p_match_id;
end;
$$;

-- Blocking is permanent and works both ways: neither of you will ever see the other again.
create or replace function private.block_pair(p_blocker uuid, p_blocked uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.blocks (blocker_id, blocked_id) values (p_blocker, p_blocked) on conflict do nothing;
  update public.matches
  set unmatched_at = now(), unmatched_by = p_blocker
  where user_a = least(p_blocker, p_blocked) and user_b = greatest(p_blocker, p_blocked) and unmatched_at is null;
  delete from public.notifications
  where (user_id = p_blocker and actor_id = p_blocked) or (user_id = p_blocked and actor_id = p_blocker);
end;
$$;

create or replace function public.block_user(p_target uuid)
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
  if p_target is null or p_target = v_uid or not exists (select 1 from public.profiles where id = p_target) then
    raise exception 'invalid_target' using errcode = 'P0001';
  end if;
  perform private.block_pair(v_uid, p_target);
end;
$$;

-- Reporting also blocks. Reports of minors (or 3+ independent reports in a week) hide the profile
-- from discovery until a moderator reviews it.
create or replace function public.report_user(
  p_target uuid,
  p_reason public.report_reason,
  p_details text default null,
  p_source text default 'profile',
  p_match_id uuid default null,
  p_message_id uuid default null,
  p_photo_id uuid default null,
  p_prompt_id text default null
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_target public.profiles;
  v_count integer;
  v_evidence jsonb := '{}'::jsonb;
  v_report_id uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select * into v_target from public.profiles where id = p_target;
  if v_target.id is null or p_target = v_uid then
    raise exception 'invalid_target' using errcode = 'P0001';
  end if;
  if p_source not in ('profile', 'chat', 'photo', 'prompt', 'message') then
    raise exception 'invalid_source' using errcode = 'P0001';
  end if;
  select count(*) into v_count from public.reports where reporter_id = v_uid and created_at > now() - interval '24 hours';
  if v_count >= 20 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  -- Evidence snapshot, so deleting content later doesn't erase what was reported.
  if p_message_id is not null then
    select jsonb_build_object('message', jsonb_build_object('id', m.id, 'body', m.body, 'image_path', m.image_path, 'created_at', m.created_at))
    into v_evidence
    from public.messages m
    where m.id = p_message_id and m.sender_id = p_target and public.is_match_participant(m.match_id);
    v_evidence := coalesce(v_evidence, '{}'::jsonb);
  end if;
  if p_photo_id is not null then
    v_evidence := v_evidence || coalesce((
      select jsonb_build_object('photo', jsonb_build_object('id', ph.id, 'path', ph.path, 'thumb_path', ph.thumb_path))
      from public.photos ph where ph.id = p_photo_id and ph.user_id = p_target
    ), '{}'::jsonb);
  end if;
  if p_prompt_id is not null then
    v_evidence := v_evidence || coalesce((
      select jsonb_build_object('prompt', jsonb_build_object('prompt_id', pp.prompt_id, 'answer', pp.answer))
      from public.profile_prompts pp where pp.user_id = p_target and pp.prompt_id = p_prompt_id
    ), '{}'::jsonb);
  end if;
  if p_match_id is not null and public.is_match_participant(p_match_id) then
    v_evidence := v_evidence || jsonb_build_object('recent_messages', coalesce((
      select jsonb_agg(jsonb_build_object('sender', case when x.sender_id = p_target then 'reported' else 'reporter' end, 'body', x.body, 'image_path', x.image_path, 'created_at', x.created_at) order by x.created_at)
      from (
        select * from public.messages where match_id = p_match_id order by created_at desc limit 30
      ) x
    ), '[]'::jsonb));
  end if;

  insert into public.reports (
    reporter_id, reported_id, reported_snapshot, reason, details, source, match_id, message_id, photo_id, evidence
  )
  values (
    v_uid, p_target,
    jsonb_build_object('name', v_target.display_name, 'status', v_target.status, 'created_at', v_target.created_at),
    p_reason, nullif(btrim(left(coalesce(p_details, ''), 1000)), ''), p_source,
    case when p_match_id is not null and exists (select 1 from public.matches where id = p_match_id and v_uid in (user_a, user_b)) then p_match_id end,
    case when v_evidence ? 'message' then p_message_id end,
    case when v_evidence ? 'photo' then p_photo_id end,
    v_evidence
  )
  returning id into v_report_id;

  perform private.block_pair(v_uid, p_target);

  if p_reason = 'underage' then
    update public.profiles set hidden_pending_review = true where id = p_target;
  else
    select count(distinct reporter_id) into v_count
    from public.reports
    where reported_id = p_target and status = 'open' and created_at > now() - interval '7 days';
    if v_count >= 3 then
      update public.profiles set hidden_pending_review = true where id = p_target;
    end if;
  end if;

  return v_report_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Activity, notifications, first-match safety card
-- -----------------------------------------------------------------------------
create or replace function public.touch_activity()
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
    return;
  end if;
  update public.profiles set last_active_at = now()
  where id = v_uid and last_active_at < now() - interval '1 minute';
  insert into public.user_activity (user_id, day) values (v_uid, current_date) on conflict do nothing;
end;
$$;

create or replace function public.mark_notifications_read(p_ids uuid[] default null)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.notifications
  set read_at = now()
  where user_id = (select auth.uid()) and read_at is null and (p_ids is null or id = any (p_ids));
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

create or replace function public.get_unread_counts()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'notifications', (select count(*) from public.notifications n where n.user_id = (select auth.uid()) and n.read_at is null),
    'messages', (
      select count(*) from public.messages msg
      join public.matches m on m.id = msg.match_id
      where (select auth.uid()) in (m.user_a, m.user_b)
        and m.unmatched_at is null
        and msg.sender_id <> (select auth.uid())
        and msg.read_at is null
        and not public.is_blocked_pair(m.user_a, m.user_b)
    ),
    'likes', public.get_like_count()
  );
$$;

create or replace function public.ack_first_match_safety()
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.profiles set first_match_seen_at = coalesce(first_match_seen_at, now()) where id = (select auth.uid());
$$;

grant execute on function
  public.get_matches(),
  public.get_match(uuid),
  public.send_message(uuid, text, text, integer, integer),
  public.mark_read(uuid),
  public.react_to_message(uuid, text),
  public.unmatch(uuid),
  public.block_user(uuid),
  public.report_user(uuid, public.report_reason, text, text, uuid, uuid, uuid, text),
  public.touch_activity(),
  public.mark_notifications_read(uuid[]),
  public.get_unread_counts(),
  public.ack_first_match_safety()
to authenticated;
