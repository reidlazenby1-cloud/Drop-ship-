-- pgTAP: web push subscriptions and the push queue. Run with `npm run test:db` (supabase test db).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select * from no_plan();

create or replace function pg_temp.new_user(p_email text, p_meta jsonb default '{}')
returns uuid language plpgsql as $$
declare v_id uuid := gen_random_uuid();
begin
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values (v_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', p_email, '', now(), '{"provider":"email"}', p_meta, now(), now());
  return v_id;
end $$;

create or replace function pg_temp.login(p_id uuid)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;

create or replace function pg_temp.onboard(p_id uuid, p_name text, p_gender public.gender, p_show public.gender[])
returns void language plpgsql as $$
begin
  update public.profiles set
    display_name = p_name, birthdate = '1995-05-05', gender = p_gender, show_me = p_show, city_id = 4671654,
    interests = array['coffee','dogs','hiking','live_music'],
    looking_for = 'long_term_open', kids = 'open', drinking = 'often', smoking = 'never',
    status = 'active', onboarded_at = now(), pref_age_min = 18, pref_age_max = 60, pref_distance_km = 100
  where id = p_id;
  insert into public.photos (user_id, path, thumb_path, blur_data_url, width, height, position, status)
  values (p_id, p_id || '/a.jpg', p_id || '/a_t.jpg', 'data:image/jpeg;base64,AAAA', 1080, 1350, 0, 'approved');
end $$;

create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated, service_role;
insert into ids values
  ('ana', pg_temp.new_user('push-ana@test.local')),
  ('ben', pg_temp.new_user('push-ben@test.local')),
  ('cal', pg_temp.new_user('push-cal@test.local')),
  ('dee', pg_temp.new_user('push-dee@test.local'));
select pg_temp.onboard((select id from ids where name = 'ana'), 'Ana', 'woman', array['man']::public.gender[]);
select pg_temp.onboard((select id from ids where name = 'ben'), 'Ben', 'man', array['woman']::public.gender[]);
select pg_temp.onboard((select id from ids where name = 'cal'), 'Cal', 'woman', array['man']::public.gender[]);
select pg_temp.onboard((select id from ids where name = 'dee'), 'Dee', 'woman', array['man']::public.gender[]);

-- Valid-looking keys (base64url, browser lengths).
create temp table k (p256dh text, auth text);
grant all on k to authenticated;
insert into k values (repeat('B', 87), repeat('a', 22));

-- ---------------------------------------------------------------------------
-- Endpoint allowlist
-- ---------------------------------------------------------------------------
select ok(private.valid_push_endpoint('https://fcm.googleapis.com/fcm/send/abc'), 'FCM endpoints are allowed');
select ok(private.valid_push_endpoint('https://web.push.apple.com/QGuZ1'), 'Apple endpoints are allowed');
select ok(private.valid_push_endpoint('https://updates.push.services.mozilla.com/wpush/v2/x'), 'Mozilla endpoints are allowed');
select ok(private.valid_push_endpoint('https://wns2-bl2p.notify.windows.com/w/?token=x'), 'Windows endpoints are allowed');
select ok(not private.valid_push_endpoint('https://fcm.googleapis.com.evil.com/x'), 'look-alike hosts are rejected');
select ok(not private.valid_push_endpoint('http://fcm.googleapis.com/x'), 'plain http is rejected');
select ok(not private.valid_push_endpoint('https://127.0.0.1/x'), 'internal addresses are rejected');
select ok(not private.valid_push_endpoint('https://fcm.googleapis.com:8443/x'), 'custom ports are rejected');

-- ---------------------------------------------------------------------------
-- Saving subscriptions
-- ---------------------------------------------------------------------------
select pg_temp.login((select id from ids where name = 'ana'));
select throws_ok(
  $$ select public.save_push_subscription('https://evil.example.com/x', (select p256dh from k), (select auth from k)) $$,
  '22023', 'invalid_push_endpoint', 'arbitrary endpoints are refused'
);
select throws_ok(
  $$ select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/ana-phone', 'not base64!', (select auth from k)) $$,
  '22023', 'invalid_push_keys', 'malformed keys are refused'
);
select lives_ok(
  $$ select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/ana-phone', (select p256dh from k), (select auth from k), 'Pixel') $$,
  'a member can save a push subscription'
);
select lives_ok(
  $$ select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/ana-phone', (select p256dh from k), (select auth from k), 'Pixel') $$,
  'saving the same device again is idempotent'
);
select is((select count(*)::integer from public.push_subscriptions), 1, 'a member sees their own device');
select throws_ok($$ insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values ((select id from ids where name = 'ana'), 'https://fcm.googleapis.com/fcm/send/x', 'a', 'b') $$,
  '42501', null, 'members cannot insert subscriptions directly (only through the validating RPC)');
reset role;

select pg_temp.login((select id from ids where name = 'ben'));
select is((select count(*)::integer from public.push_subscriptions), 0, 'members cannot see each other''s devices');
select lives_ok($$ select public.delete_push_subscription('https://fcm.googleapis.com/fcm/send/ana-phone') $$, 'deleting someone else''s endpoint is a no-op');
reset role;
select is(
  (select user_id from public.push_subscriptions where endpoint = 'https://fcm.googleapis.com/fcm/send/ana-phone'),
  (select id from ids where name = 'ana'), 'another member cannot delete your device'
);

-- A shared device follows whoever signed in last.
select pg_temp.login((select id from ids where name = 'ben'));
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/ana-phone', (select p256dh from k), (select auth from k));
reset role;
select is(
  (select user_id from public.push_subscriptions where endpoint = 'https://fcm.googleapis.com/fcm/send/ana-phone'),
  (select id from ids where name = 'ben'), 'signing in on a device moves its subscription to the new account'
);
update public.push_subscriptions set user_id = (select id from ids where name = 'ana') where endpoint = 'https://fcm.googleapis.com/fcm/send/ana-phone';

-- ---------------------------------------------------------------------------
-- Queueing
-- ---------------------------------------------------------------------------
-- Ben has no device yet: his notifications are never queued for push.
select pg_temp.login((select id from ids where name = 'cal'));
select public.swipe((select id from ids where name = 'ben'), 'like');
reset role;
select is(
  (select push_status from public.notifications where user_id = (select id from ids where name = 'ben') and type = 'like'),
  'none', 'no push is queued for members without a device'
);

insert into public.push_subscriptions (user_id, endpoint, p256dh, auth)
values ((select id from ids where name = 'ben'), 'https://web.push.apple.com/ben-iphone', repeat('B', 87), repeat('a', 22));

-- More likes bump the same unread notification and queue a push...
select pg_temp.login((select id from ids where name = 'dee'));
select public.swipe((select id from ids where name = 'ben'), 'like');
reset role;
select is(
  (select push_status || ':' || count from public.notifications where user_id = (select id from ids where name = 'ben') and type = 'like'),
  'pending:2', 'a bumped like notification is queued once the member has a device'
);

-- ...the worker claims it (service role only)...
select throws_ok($$ set local role authenticated; select public.claim_push_notifications(10) $$, '42501', null, 'members cannot run the push worker');
reset role;
set local role service_role;
create temp table claimed as select jsonb_array_elements(public.claim_push_notifications(50)) as item;
reset role;
select is((select count(*)::integer from claimed), 1, 'the worker claims the queued notification');
select is((select item ->> 'type' from claimed), 'like', 'the claim carries the type');
select is((select (item ->> 'wants_push')::boolean from claimed), true, 'the claim carries the member''s preference');
select is((select jsonb_array_length(item -> 'subscriptions') from claimed), 1, 'the claim carries the member''s devices');
select is((select item ->> 'actor_name' from claimed), null, 'likes never reveal who liked you');
select is(
  (select push_status from public.notifications where user_id = (select id from ids where name = 'ben') and type = 'like'),
  'processing', 'claimed rows are marked processing'
);
set local role service_role;
select public.finish_push_notification((select (item ->> 'id')::uuid from claimed), 'sent');
reset role;
select ok(
  (select pushed_at is not null from public.notifications where user_id = (select id from ids where name = 'ben') and type = 'like'),
  'sent pushes are timestamped'
);

-- ...and further likes within 3 hours don't buzz again.
update public.notifications set count = count + 1 where user_id = (select id from ids where name = 'ben') and type = 'like';
select is(
  (select push_status from public.notifications where user_id = (select id from ids where name = 'ben') and type = 'like'),
  'sent', 'like pushes are throttled to one every 3 hours'
);

-- ---------------------------------------------------------------------------
-- Matches and messages
-- ---------------------------------------------------------------------------
-- Ben likes Ana; Ana likes back and matches. Ben is told by push; Ana made the match herself, so no push for her.
insert into public.push_subscriptions (user_id, endpoint, p256dh, auth)
values ((select id from ids where name = 'ana'), 'https://fcm.googleapis.com/fcm/send/ana-laptop', repeat('B', 87), repeat('a', 22));
select pg_temp.login((select id from ids where name = 'ben'));
select public.swipe((select id from ids where name = 'ana'), 'like');
reset role;
-- (Ben liked her an hour ago; tests run in one transaction, so backdate it.)
update public.swipes set created_at = now() - interval '1 hour'
where swiper_id = (select id from ids where name = 'ben') and target_id = (select id from ids where name = 'ana');
select pg_temp.login((select id from ids where name = 'ana'));
select is(public.swipe((select id from ids where name = 'ben'), 'like') ->> 'status', 'match', 'mutual like makes a match');
reset role;
select is(
  (select push_status from public.notifications where user_id = (select id from ids where name = 'ben') and type = 'match'),
  'pending', 'the other person gets a match push'
);
select is(
  (select push_status from public.notifications where user_id = (select id from ids where name = 'ana') and type = 'match'),
  'none', 'whoever made the match (and is looking at it) gets no push'
);

-- Messages: every new message re-queues the chat's notification.
select pg_temp.login((select id from ids where name = 'ana'));
select public.send_message((select (m ->> 'match_id')::uuid from jsonb_array_elements(public.get_matches()) m limit 1), 'Hey Ben!');
reset role;
select is(
  (select push_status from public.notifications where user_id = (select id from ids where name = 'ben') and type = 'message'),
  'pending', 'a new message is queued for push'
);
update public.notifications set push_status = 'processing', push_claimed_at = now()
where user_id = (select id from ids where name = 'ben') and type = 'message';
select pg_temp.login((select id from ids where name = 'ana'));
select public.send_message((select (m ->> 'match_id')::uuid from jsonb_array_elements(public.get_matches()) m limit 1), 'Coffee Saturday?');
reset role;
select is(
  (select push_status from public.notifications where user_id = (select id from ids where name = 'ben') and type = 'message'),
  'pending', 'a message arriving mid-send re-queues the chat'
);
set local role service_role;
select public.finish_push_notification(
  (select id from public.notifications where user_id = (select id from ids where name = 'ben') and type = 'message'), 'sent'
);
reset role;
select is(
  (select push_status from public.notifications where user_id = (select id from ids where name = 'ben') and type = 'message'),
  'pending', 'finishing an older send never swallows the newer message'
);

-- Preferences travel with the claim.
update public.profiles set push_on_message = false where id = (select id from ids where name = 'ben');
set local role service_role;
create temp table claimed2 as select jsonb_array_elements(public.claim_push_notifications(50)) as item;
reset role;
select is(
  (select (item ->> 'wants_push')::boolean from claimed2 where item ->> 'type' = 'message'),
  false, 'turning off message pushes is honored'
);
select is(
  (select item ->> 'preview' from claimed2 where item ->> 'type' = 'message'),
  'Coffee Saturday?', 'the claim carries the latest message preview'
);
select is(
  (select item ->> 'actor_name' from claimed2 where item ->> 'type' = 'message'),
  'Ana', 'message pushes name the sender'
);

-- ---------------------------------------------------------------------------
-- Delivery results
-- ---------------------------------------------------------------------------
set local role service_role;
select public.record_push_delivery('https://web.push.apple.com/ben-iphone', false, false);
reset role;
select is((select failures from public.push_subscriptions where endpoint = 'https://web.push.apple.com/ben-iphone'), 1, 'failures are counted');
set local role service_role;
select public.record_push_delivery('https://web.push.apple.com/ben-iphone', true, false);
reset role;
select is((select failures from public.push_subscriptions where endpoint = 'https://web.push.apple.com/ben-iphone'), 0, 'a success resets the failure count');
set local role service_role;
select public.record_push_delivery('https://web.push.apple.com/ben-iphone', false, true);
reset role;
select ok(not exists (select 1 from public.push_subscriptions where endpoint = 'https://web.push.apple.com/ben-iphone'), 'gone subscriptions are deleted');

-- Old pushes are dropped by the sweeper instead of buzzing hours later.
update public.notifications set push_status = 'pending', updated_at = now() - interval '2 hours'
where user_id = (select id from ids where name = 'ben') and type = 'match';
select private.sweep_push_queue();
select is(
  (select push_status from public.notifications where user_id = (select id from ids where name = 'ben') and type = 'match'),
  'skipped', 'pushes older than an hour are skipped'
);

select * from finish();
rollback;
