-- =============================================================================
-- Spotter: storage buckets + policies, realtime channels + authorization
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Storage. Only the server (service role) writes objects, after it has stripped
-- metadata (EXIF/GPS), re-encoded and resized the image.
--   photo-review/{user_id}/{photo_id}.jpg   private: pending moderation (owner + staff)
--   photos/{user_id}/{photo_id}.jpg          public CDN: approved photos only
--   chat-media/{match_id}/{uuid}.jpg         private: match participants, signed URLs
-- Approval moves the files from photo-review to photos, so nothing reaches the
-- public CDN until it passes review. Paths contain random UUIDs (unguessable),
-- and the public bucket cannot be listed.
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('photos', 'photos', true, 5242880, array['image/jpeg']),
  ('photo-review', 'photo-review', false, 5242880, array['image/jpeg']),
  ('chat-media', 'chat-media', false, 5242880, array['image/jpeg'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.can_read_review_object(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select split_part(p_name, '/', 1) = (select auth.uid())::text or public.is_admin();
$$;

create or replace function public.can_read_chat_object(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_match_participant(public.try_uuid(split_part(p_name, '/', 1))) or public.is_admin();
$$;

grant execute on function public.can_read_review_object(text) to authenticated;
grant execute on function public.can_read_chat_object(text) to authenticated;

create policy "spotter photo review: owner and staff read" on storage.objects
  for select to authenticated
  using (bucket_id = 'photo-review' and public.can_read_review_object(name));

create policy "spotter chat media: participants read" on storage.objects
  for select to authenticated
  using (bucket_id = 'chat-media' and public.can_read_chat_object(name));

-- -----------------------------------------------------------------------------
-- Realtime. All channels are private (Realtime Authorization):
--   user:{uid}        DB -> client: notifications, match list changes
--   chat:{match_id}   DB -> client: new messages, reactions, read receipts
--   typing:{match_id} client <-> client: typing indicator + presence
-- Clients can never publish on user:/chat: topics, so those events can't be spoofed.
-- -----------------------------------------------------------------------------
create or replace function public.realtime_topic_allowed(p_topic text, p_publish boolean)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null or p_topic is null then
    return false;
  end if;
  if p_topic = 'user:' || v_uid::text then
    return not p_publish;
  end if;
  if p_topic like 'chat:%' then
    return not p_publish and public.is_match_participant(public.try_uuid(substr(p_topic, 6)));
  end if;
  if p_topic like 'typing:%' then
    return public.is_match_participant(public.try_uuid(substr(p_topic, 8)));
  end if;
  return false;
end;
$$;

grant execute on function public.realtime_topic_allowed(text, boolean) to authenticated;

create policy "spotter: subscribe to own channels" on realtime.messages
  for select to authenticated
  using (public.realtime_topic_allowed((select realtime.topic()), false));

create policy "spotter: publish typing and presence" on realtime.messages
  for insert to authenticated
  with check (public.realtime_topic_allowed((select realtime.topic()), true));

-- -----------------------------------------------------------------------------
-- Broadcast from the database
-- -----------------------------------------------------------------------------
create or replace function private.broadcast_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_match public.matches;
begin
  perform realtime.send(to_jsonb(new), 'message', 'chat:' || new.match_id::text, true);
  select * into v_match from public.matches where id = new.match_id;
  perform realtime.send(jsonb_build_object('match_id', new.match_id, 'kind', 'message'), 'match_updated', 'user:' || v_match.user_a::text, true);
  perform realtime.send(jsonb_build_object('match_id', new.match_id, 'kind', 'message'), 'match_updated', 'user:' || v_match.user_b::text, true);
  return null;
end;
$$;

create trigger messages_broadcast
after insert on public.messages
for each row execute function private.broadcast_message();

create or replace function private.broadcast_reaction()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.message_reactions := coalesce(new, old);
  v_match_id uuid;
begin
  select match_id into v_match_id from public.messages where id = v_row.message_id;
  if v_match_id is not null then
    perform realtime.send(
      jsonb_build_object(
        'message_id', v_row.message_id,
        'user_id', v_row.user_id,
        'emoji', case when tg_op = 'DELETE' then null else new.emoji end
      ),
      'reaction', 'chat:' || v_match_id::text, true
    );
  end if;
  return null;
end;
$$;

create trigger message_reactions_broadcast
after insert or update or delete on public.message_reactions
for each row execute function private.broadcast_reaction();

create or replace function private.broadcast_notification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform realtime.send(
    jsonb_build_object('id', new.id, 'type', new.type, 'count', new.count, 'match_id', new.match_id, 'read', new.read_at is not null),
    'notification', 'user:' || new.user_id::text, true
  );
  return null;
end;
$$;

create trigger notifications_broadcast
after insert or update of count, read_at on public.notifications
for each row execute function private.broadcast_notification();

create or replace function private.broadcast_match_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kind text := case
    when tg_op = 'INSERT' then 'created'
    when new.unmatched_at is not null and old.unmatched_at is null then 'unmatched'
    else null
  end;
begin
  if v_kind is null then
    return null;
  end if;
  perform realtime.send(jsonb_build_object('match_id', new.id, 'kind', v_kind), 'match_updated', 'user:' || new.user_a::text, true);
  perform realtime.send(jsonb_build_object('match_id', new.id, 'kind', v_kind), 'match_updated', 'user:' || new.user_b::text, true);
  if v_kind = 'unmatched' then
    perform realtime.send(jsonb_build_object('match_id', new.id), 'unmatched', 'chat:' || new.id::text, true);
  end if;
  return null;
end;
$$;

create trigger matches_broadcast
after insert or update of unmatched_at on public.matches
for each row execute function private.broadcast_match_change();
