-- pgTAP: lifecycle notifications (likes roundup, your-turn reminders, picks push, catch-up emails): local
-- time and quiet hours, the daily push cap, the holdout, idempotency, preferences and account status.
-- Run with `npm run test:db` (supabase test db).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select * from no_plan();

-- New users land in the arm the test asks for (the holdout is a hash of the id).
create or replace function pg_temp.new_user(p_email text, p_holdout boolean default false)
returns uuid language plpgsql as $$
declare v_id uuid;
begin
  loop
    v_id := gen_random_uuid();
    exit when private.lifecycle_holdout(v_id) = p_holdout;
  end loop;
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values (v_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', p_email, '', now(), '{"provider":"email"}', '{}', now(), now());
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
    status = 'active', onboarded_at = now() - interval '60 days', pref_age_min = 18, pref_age_max = 60, pref_distance_km = 100,
    last_active_at = now() - interval '2 hours'
  where id = p_id;
  insert into public.photos (user_id, path, thumb_path, blur_data_url, width, height, position, status)
  values (p_id, p_id || '/a.jpg', p_id || '/a_t.jpg', 'data:image/jpeg;base64,AAAA', 1080, 1350, 0, 'approved');
end $$;

create or replace function pg_temp.device(p_id uuid)
returns void language sql as $$
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth)
  values (p_id, 'https://fcm.googleapis.com/fcm/send/' || p_id, repeat('B', 87), repeat('a', 22));
$$;

create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated, service_role;
create or replace function pg_temp.u(p_name text) returns uuid language sql stable as $$ select id from ids where name = p_name $$;

insert into ids values
  ('ana', pg_temp.new_user('lc-ana@test.local')),
  ('eve', pg_temp.new_user('lc-eve@test.local')),
  ('hal', pg_temp.new_user('lc-hal@test.local', true)),
  ('lou', pg_temp.new_user('lc-lou@test.local')),
  ('mia', pg_temp.new_user('lc-mia@test.local')),
  ('ivy', pg_temp.new_user('lc-ivy@test.local')),
  ('ora', pg_temp.new_user('lc-ora@test.local')),
  ('nia', pg_temp.new_user('lc-nia@test.local')),
  ('liz', pg_temp.new_user('lc-liz@test.local')),
  ('kim', pg_temp.new_user('lc-kim@test.local')),
  ('ben', pg_temp.new_user('lc-ben@test.local')),
  ('cal', pg_temp.new_user('lc-cal@test.local')),
  ('dee', pg_temp.new_user('lc-dee@test.local')),
  ('fox', pg_temp.new_user('lc-fox@test.local')),
  ('jon', pg_temp.new_user('lc-jon@test.local')),
  ('kai', pg_temp.new_user('lc-kai@test.local')),
  ('rex', pg_temp.new_user('lc-rex@test.local')),
  ('nob', pg_temp.new_user('lc-nob@test.local'));
select pg_temp.onboard(id, initcap(name), 'woman', array['man']::public.gender[])
from ids where name in ('ana', 'eve', 'hal', 'lou', 'mia', 'ivy', 'ora', 'nia', 'liz', 'kim');
select pg_temp.onboard(id, initcap(name), 'man', array['woman']::public.gender[])
from ids where name in ('ben', 'cal', 'dee', 'fox', 'jon', 'kai', 'rex');
-- Lou lives in London.
update public.profiles set city_id = 2643743 where id = pg_temp.u('lou');

-- Times are tomorrow, Austin local time (America/Chicago), so they're always after the test data.
create temp table clock (k text primary key, t timestamptz);
insert into clock
select k, (date_trunc('day', now() at time zone 'America/Chicago') + interval '1 day' + h) at time zone 'America/Chicago'
from (values
  ('morning', interval '9 hours 30 minutes'),
  ('noon', interval '12 hours'),
  ('evening', interval '19 hours 30 minutes'),
  ('late', interval '23 hours')
) v(k, h);
create or replace function pg_temp.at(p_k text, p_plus interval default '0') returns timestamptz language sql stable as $$
  select t + p_plus from clock where k = p_k
$$;

create or replace function pg_temp.due(p_kind text, p_at timestamptz, p_name text)
returns integer language sql as $$
  select count(*)::integer from private.lifecycle_candidates(p_kind, p_at, array[pg_temp.u(p_name)])
$$;

-- ---------------------------------------------------------------------------
-- Local time
-- ---------------------------------------------------------------------------
select is(private.member_timezone(pg_temp.u('ana')), 'America/Chicago', 'Austin members are on Central time');
select is(private.member_timezone(pg_temp.u('lou')), 'Europe/London', 'London members are on London time');
select is(private.member_timezone(pg_temp.u('nob')), 'America/Chicago', 'members without a city default to Central time');
select is((select tz from private.city_timezones where city_id = 5520993), 'America/Denver', 'El Paso keeps Mountain time');
select is((select tz from private.city_timezones where city_id = 4257227), 'America/Chicago', 'Evansville, Indiana is Central');
select is((select tz from private.city_timezones where city_id = 4612862), 'America/New_York', 'Chattanooga is Eastern');
select is((select tz from private.city_timezones where city_id = 5308655), 'America/Phoenix', 'Phoenix skips daylight saving time');
select is((select tz from private.city_timezones where city_id = 5991055), 'America/Winnipeg', 'Kenora, Ontario is Central');
select is((select tz from private.city_timezones where city_id = 2173911), 'Australia/Broken_Hill', 'Broken Hill keeps South Australian time');
select is((select tz from private.city_timezones where city_id = 2515270), 'Atlantic/Canary', 'the Canary Islands get their own zone');
select is((select tz from private.city_timezones where city_id = 1283240), 'Asia/Kathmandu', 'single-zone countries get their zone');
select is((select tz from private.city_timezones where city_id = 786714), 'Europe/Belgrade', 'Kosovo gets Central European time');
select is(
  (select count(*)::integer from public.cities c left join private.city_timezones t on t.city_id = c.id where t.tz is null),
  0, 'every city has a time zone'
);
select is(
  (select count(*)::integer from private.city_timezones t where not exists (select 1 from pg_timezone_names n where n.name = t.tz)),
  0, 'every assigned zone is one Postgres knows'
);
insert into public.cities (id, name, search_name, region_code, country_code, country_name, lat, lng, label)
values (999999901, 'Testville', 'testville', 'AZ', 'US', 'United States', 33.4, -112.0, 'Testville, AZ');
select is((select tz from private.city_timezones where city_id = 999999901), 'America/Phoenix', 'new cities get a zone automatically');
select is(private.solar_timezone(-98.0), 'Etc/GMT+7', 'solar fallback: west of Greenwich is behind UTC');
select is(private.solar_timezone(77.0), 'Etc/GMT-5', 'solar fallback: east of Greenwich is ahead of UTC');

-- ---------------------------------------------------------------------------
-- Holdout
-- ---------------------------------------------------------------------------
select is(private.lifecycle_holdout('6f1c2b52-4b0e-4f7f-9a43-2c1f7d2f9e10'), false, 'bucket 46 is treated');
select is(private.lifecycle_holdout('00000002-0000-4000-8000-000000000000'), true, 'bucket 6 is held out');
select is(
  (('x' || left(md5('6f1c2b52-4b0e-4f7f-9a43-2c1f7d2f9e10' || 'lifecycle'), 8))::bit(32)::bigint % 100)::integer,
  46, 'the bucket is the first 32 bits of md5(id || ''lifecycle'') mod 100, reproducible anywhere'
);
select ok(
  (select avg(private.lifecycle_holdout(gen_random_uuid())::integer) from generate_series(1, 20000)) between 0.06 and 0.08,
  'about 7% of members are held out'
);

-- ---------------------------------------------------------------------------
-- Likes roundup
-- ---------------------------------------------------------------------------
select pg_temp.device(pg_temp.u('ana'));
select pg_temp.device(pg_temp.u('hal'));
insert into public.swipes (swiper_id, target_id, action) values
  (pg_temp.u('ben'), pg_temp.u('ana'), 'like'),
  (pg_temp.u('cal'), pg_temp.u('ana'), 'superlike'),
  (pg_temp.u('dee'), pg_temp.u('ana'), 'like'),
  (pg_temp.u('fox'), pg_temp.u('ana'), 'like'),
  (pg_temp.u('ana'), pg_temp.u('dee'), 'pass'),
  (pg_temp.u('ben'), pg_temp.u('eve'), 'like'),
  (pg_temp.u('dee'), pg_temp.u('eve'), 'superlike'),
  (pg_temp.u('ben'), pg_temp.u('hal'), 'like'),
  (pg_temp.u('ben'), pg_temp.u('lou'), 'like'),
  (pg_temp.u('ben'), pg_temp.u('mia'), 'like');
insert into public.blocks (blocker_id, blocked_id) values (pg_temp.u('ana'), pg_temp.u('fox'));

select is(pg_temp.due('likes_digest', pg_temp.at('evening'), 'ana'), 1, 'new likes make the evening roundup due');
select is(
  (select data ->> 'likes' from private.lifecycle_candidates('likes_digest', pg_temp.at('evening'), array[pg_temp.u('ana')])),
  '2', 'only likes still waiting, from people she can see, are counted (not passed-on or blocked people)'
);
select is(
  (select data ->> 'stars' from private.lifecycle_candidates('likes_digest', pg_temp.at('evening'), array[pg_temp.u('ana')])),
  '1', 'stars are counted'
);
select is(pg_temp.due('likes_digest', pg_temp.at('late'), 'ana'), 0, 'nothing in quiet hours (23:00)');
select is(pg_temp.due('likes_digest', pg_temp.at('noon'), 'ana'), 0, 'the roundup only goes out in the evening');
select is(pg_temp.due('likes_digest', pg_temp.at('evening'), 'lou'), 0, '19:30 in Austin is 01:30 in London: quiet hours');
select is(
  pg_temp.due('likes_digest', (date_trunc('day', pg_temp.at('evening') at time zone 'Europe/London') + interval '19 hours 30 minutes') at time zone 'Europe/London', 'lou'),
  1, 'London members get theirs at 19:30 London time'
);
select is(
  (select push_ok::text || '/' || email_ok::text from private.lifecycle_candidates('likes_digest', pg_temp.at('evening'), array[pg_temp.u('ana')])),
  'true/true', 'with a device the roundup can be pushed'
);
select is(
  (select push_ok::text || '/' || email_ok::text from private.lifecycle_candidates('likes_digest', pg_temp.at('evening'), array[pg_temp.u('eve')])),
  'false/true', 'without a device it is emailed'
);
update public.profiles set push_on_like = false where id = pg_temp.u('ana');
select is(
  (select push_ok from private.lifecycle_candidates('likes_digest', pg_temp.at('evening'), array[pg_temp.u('ana')])),
  false, 'members who turned off like pushes get the roundup by email'
);
update public.profiles set push_on_like = true where id = pg_temp.u('ana');

-- Not while they're in the app, not once they've been away 3 days (catch-up emails take over).
update public.profiles set last_active_at = pg_temp.at('evening', '-10 minutes') where id = pg_temp.u('eve');
select is(pg_temp.due('likes_digest', pg_temp.at('evening'), 'eve'), 0, 'no roundup while the member is in the app');
update public.profiles set last_active_at = now() - interval '2 hours' where id = pg_temp.u('eve');
update public.profiles set last_active_at = now() - interval '4 days' where id = pg_temp.u('mia');
select is(pg_temp.due('likes_digest', pg_temp.at('evening'), 'mia'), 0, 'no roundup after 3 days away');
update public.profiles set last_active_at = now() - interval '2 hours' where id = pg_temp.u('mia');
-- Likes that arrived before the member's last visit were already seen.
update public.profiles set last_active_at = now() + interval '1 minute' where id = pg_temp.u('mia');
select is(pg_temp.due('likes_digest', pg_temp.at('evening'), 'mia'), 0, 'likes the member has been back since are not news');
update public.profiles set last_active_at = now() - interval '2 hours' where id = pg_temp.u('mia');

-- Account status and the switch.
update public.profiles set status = 'paused' where id = pg_temp.u('eve');
select is(pg_temp.due('likes_digest', pg_temp.at('evening'), 'eve'), 0, 'paused members get nothing');
update public.profiles set status = 'suspended' where id = pg_temp.u('eve');
select is(pg_temp.due('likes_digest', pg_temp.at('evening'), 'eve'), 0, 'suspended members get nothing');
update public.profiles set status = 'banned' where id = pg_temp.u('eve');
select is(pg_temp.due('likes_digest', pg_temp.at('evening'), 'eve'), 0, 'banned members get nothing');
update public.profiles set status = 'active' where id = pg_temp.u('eve');
select public.set_lifecycle_email_preference(pg_temp.u('eve'), 'likes_digest', false);
select is(pg_temp.due('likes_digest', pg_temp.at('evening'), 'eve'), 0, 'the roundup respects its switch');
select public.set_lifecycle_email_preference(pg_temp.u('eve'), 'likes_digest', true);

-- Claiming: channel, holdout, names for paid tiers, idempotency.
insert into public.subscriptions (user_id, stripe_customer_id, stripe_subscription_id, status, plan, current_period_end)
values (pg_temp.u('eve'), 'cus_lc_eve', 'sub_lc_eve', 'active', 'premium_monthly', now() + interval '30 days');

create temp table claimed as
select jsonb_array_elements(public.claim_lifecycle_sends(100, pg_temp.at('evening'), array[pg_temp.u('ana'), pg_temp.u('eve'), pg_temp.u('hal')])) as item;
select is((select count(*)::integer from claimed), 2, 'treated members are claimed');
select is(
  (select item ->> 'channel' from claimed where (item ->> 'user_id')::uuid = pg_temp.u('ana')),
  'push', 'Ana gets a push'
);
select is(
  (select jsonb_array_length(item -> 'subscriptions') from claimed where (item ->> 'user_id')::uuid = pg_temp.u('ana')),
  1, 'the push claim carries her device'
);
select is(
  (select item ->> 'email' from claimed where (item ->> 'user_id')::uuid = pg_temp.u('ana')),
  null, 'push claims carry no email address'
);
select is(
  (select item -> 'names' from claimed where (item ->> 'user_id')::uuid = pg_temp.u('ana')),
  'null'::jsonb, 'free members are never told who liked them'
);
select is(
  (select item ->> 'channel' || ':' || (item ->> 'email') from claimed where (item ->> 'user_id')::uuid = pg_temp.u('eve')),
  'email:lc-eve@test.local', 'Eve gets an email'
);
select is(
  (select item -> 'names' from claimed where (item ->> 'user_id')::uuid = pg_temp.u('eve')),
  '["Dee", "Ben"]'::jsonb, 'Plus members see up to three names, stars first'
);
select is(
  (select status || ':' || channel from public.lifecycle_sends where user_id = pg_temp.u('hal') and kind = 'likes_digest'),
  'holdout:push', 'the holdout is logged with the channel it would have used, and never sent'
);
select is(
  jsonb_array_length(public.claim_lifecycle_sends(100, pg_temp.at('evening', '30 minutes'), array[pg_temp.u('ana'), pg_temp.u('eve'), pg_temp.u('hal')])),
  0, 'a second run that evening sends nothing twice'
);
select is(
  (select count(*)::integer from public.lifecycle_sends where kind = 'likes_digest' and user_id in (pg_temp.u('ana'), pg_temp.u('eve'), pg_temp.u('hal'))),
  3, 'one log row per member per day'
);
select throws_ok(
  $$ insert into public.lifecycle_sends (user_id, kind, ref, channel, local_date) values (pg_temp.u('ana'), 'likes_digest', pg_temp.u('ana')::text || ':' || (pg_temp.at('evening') at time zone 'America/Chicago')::date::text, 'push', current_date) $$,
  '23505', null, 'kind + ref is unique'
);

select public.finish_lifecycle_send(
  (select id from public.lifecycle_sends where user_id = pg_temp.u('ana') and kind = 'likes_digest'), 'sent'
);
select public.finish_lifecycle_send(
  (select id from public.lifecycle_sends where user_id = pg_temp.u('hal') and kind = 'likes_digest'), 'sent'
);
select is(
  (select status from public.lifecycle_sends where user_id = pg_temp.u('ana') and kind = 'likes_digest'),
  'sent', 'the worker reports a send'
);
select ok(
  (select finished_at is not null from public.lifecycle_sends where user_id = pg_temp.u('ana') and kind = 'likes_digest'),
  'and when it finished'
);
select is(
  (select status from public.lifecycle_sends where user_id = pg_temp.u('hal') and kind = 'likes_digest'),
  'holdout', 'held-out rows can never be marked sent'
);

-- The next evening only counts likes since this roundup.
select is(pg_temp.due('likes_digest', pg_temp.at('evening', '1 day'), 'ana'), 0, 'no new likes, no roundup');
insert into public.swipes (swiper_id, target_id, action, created_at)
values (pg_temp.u('rex'), pg_temp.u('ana'), 'like', pg_temp.at('evening', '2 hours'));
select is(
  (select data ->> 'likes' from private.lifecycle_candidates('likes_digest', pg_temp.at('evening', '1 day'), array[pg_temp.u('ana')])),
  '1', 'the next roundup counts only likes since the last one'
);

-- ---------------------------------------------------------------------------
-- The daily cap of 3 non-message pushes (match, like and star pushes count too)
-- ---------------------------------------------------------------------------
select pg_temp.device(pg_temp.u('mia'));
insert into public.notifications (user_id, type, read_at, push_status, pushed_at)
select pg_temp.u('mia'), t, now(), 'sent', pg_temp.at('evening', '-1 hour')
from unnest(array['match', 'like', 'superlike']::public.notification_type[]) t;
insert into public.notifications (user_id, type, read_at, push_status, pushed_at)
values (pg_temp.u('mia'), 'message', now(), 'sent', pg_temp.at('evening', '-1 hour'));
select is(
  private.lifecycle_push_count(
    pg_temp.u('mia'),
    (date_trunc('day', pg_temp.at('evening') at time zone 'America/Chicago')) at time zone 'America/Chicago',
    (date_trunc('day', pg_temp.at('evening') at time zone 'America/Chicago') + interval '1 day') at time zone 'America/Chicago'
  ),
  3, 'message pushes do not count toward the cap; match, like and star pushes do'
);
select is(
  (select item ->> 'channel' from jsonb_array_elements(public.claim_lifecycle_sends(100, pg_temp.at('evening'), array[pg_temp.u('mia')])) item),
  'email', 'over the push cap, the roundup falls back to email'
);

-- ---------------------------------------------------------------------------
-- "Your turn"
-- ---------------------------------------------------------------------------
create temp table m (name text primary key, id uuid);
create or replace function pg_temp.chat(p_name text, p_me text, p_other text, p_mine_at timestamptz, p_theirs_at timestamptz)
returns void language plpgsql as $$
declare v_match uuid;
begin
  insert into public.matches (user_a, user_b)
  values (least(pg_temp.u(p_me), pg_temp.u(p_other)), greatest(pg_temp.u(p_me), pg_temp.u(p_other)))
  returning id into v_match;
  insert into m values (p_name, v_match);
  if p_mine_at is not null then
    insert into public.messages (match_id, sender_id, body, created_at) values (v_match, pg_temp.u(p_me), 'Hi there', p_mine_at);
  end if;
  insert into public.messages (match_id, sender_id, body, created_at) values (v_match, pg_temp.u(p_other), 'How was your weekend?', p_theirs_at);
  update public.matches set last_message_at = p_theirs_at, last_message_sender = pg_temp.u(p_other), last_message_preview = 'How was your weekend?'
  where id = v_match;
end $$;

select pg_temp.device(pg_temp.u('ivy'));
select pg_temp.chat('ivy-jon', 'ivy', 'jon', pg_temp.at('noon', '-40 hours'), pg_temp.at('noon', '-30 hours'));
select pg_temp.chat('ivy-kai', 'ivy', 'kai', null, pg_temp.at('noon', '-26 hours'));

select is(pg_temp.due('your_turn', pg_temp.at('noon'), 'ivy'), 1, 'one nudge a day, even with two conversations waiting');
select is(
  (select data ->> 'match_id' from private.lifecycle_candidates('your_turn', pg_temp.at('noon'), array[pg_temp.u('ivy')])),
  (select id::text from m where name = 'ivy-kai'), 'the most recent conversation goes first'
);
select is(
  (select ref from private.lifecycle_candidates('your_turn', pg_temp.at('noon'), array[pg_temp.u('ivy')])),
  (select id::text || ':none' from m where name = 'ivy-kai'), 'an unanswered opener is its own turn'
);
select is(pg_temp.due('your_turn', pg_temp.at('late'), 'ivy'), 0, 'no nudges in quiet hours');
select is(pg_temp.due('your_turn', pg_temp.at('noon', '-10 hours'), 'ivy'), 0, 'nothing under 24 hours (and 02:00 is quiet anyway)');
select is(
  (select data ->> 'match_id' from private.lifecycle_candidates('your_turn', pg_temp.at('noon', '-3 hours'), array[pg_temp.u('ivy')])),
  (select id::text from m where name = 'ivy-jon'), 'a message 23 hours old is not a nudge yet (only the 27-hour one is)'
);
select is(pg_temp.due('your_turn', pg_temp.at('noon', '3 days'), 'ivy'), 0, 'conversations quiet for 3 days are left alone');

create temp table turn as
select jsonb_array_elements(public.claim_lifecycle_sends(100, pg_temp.at('noon'), array[pg_temp.u('ivy')])) as item;
select is((select item ->> 'kind' || ':' || (item ->> 'channel') from turn), 'your_turn:push', 'Ivy is nudged by push');
select is((select item ->> 'other_name' from turn), 'Kai', 'the claim names who is waiting');
select ok((select item ->> 'other_thumb_path' is not null from turn), 'and carries their photo');
select is(jsonb_array_length(public.claim_lifecycle_sends(100, pg_temp.at('noon', '2 hours'), array[pg_temp.u('ivy')])), 0, 'not twice in a day');

-- The next day, the other conversation; never the same turn twice.
create temp table turn2 as
select jsonb_array_elements(public.claim_lifecycle_sends(100, pg_temp.at('noon', '1 day'), array[pg_temp.u('ivy')])) as item;
select is((select item -> 'data' ->> 'match_id' from turn2), (select id::text from m where name = 'ivy-jon'), 'the next day, the other waiting conversation');
select is(jsonb_array_length(public.claim_lifecycle_sends(100, pg_temp.at('noon', '2 days'), array[pg_temp.u('ivy')])), 0, 'each turn is nudged once');

-- A new turn (she replied, he wrote back) can be nudged again.
insert into public.messages (match_id, sender_id, body, created_at)
values ((select id from m where name = 'ivy-jon'), pg_temp.u('ivy'), 'Great, you?', pg_temp.at('noon', '25 hours'));
insert into public.messages (match_id, sender_id, body, created_at)
values ((select id from m where name = 'ivy-jon'), pg_temp.u('jon'), 'Lovely. Coffee Thursday?', pg_temp.at('noon', '26 hours'));
update public.matches set last_message_at = pg_temp.at('noon', '26 hours'), last_message_sender = pg_temp.u('jon')
where id = (select id from m where name = 'ivy-jon');
select is(pg_temp.due('your_turn', pg_temp.at('noon', '2 days 4 hours'), 'ivy'), 1, 'a new turn can be nudged');

-- Channels, blocks, unmatching, switches.
select pg_temp.chat('ora-rex', 'ora', 'rex', null, pg_temp.at('noon', '-30 hours'));
select is(
  (select push_ok::text || '/' || email_ok::text from private.lifecycle_candidates('your_turn', pg_temp.at('noon'), array[pg_temp.u('ora')])),
  'false/true', 'without a device the nudge is an email'
);
update public.profiles set email_on_message = false where id = pg_temp.u('ora');
select is(
  jsonb_array_length(public.claim_lifecycle_sends(100, pg_temp.at('noon'), array[pg_temp.u('ora')])),
  0, 'members who turned off message emails and have no device get no nudge'
);
select is((select count(*)::integer from public.lifecycle_sends where user_id = pg_temp.u('ora')), 0, 'and nothing is logged');
update public.profiles set email_on_message = true where id = pg_temp.u('ora');

select pg_temp.chat('nia-ben', 'nia', 'ben', null, pg_temp.at('noon', '-30 hours'));
insert into public.blocks (blocker_id, blocked_id) values (pg_temp.u('ben'), pg_temp.u('nia'));
select is(pg_temp.due('your_turn', pg_temp.at('noon'), 'nia'), 0, 'never a nudge toward someone in a block');
delete from public.blocks where blocker_id = pg_temp.u('ben') and blocked_id = pg_temp.u('nia');
select is(pg_temp.due('your_turn', pg_temp.at('noon'), 'nia'), 1, '(without the block it would be due)');
update public.profiles set status = 'banned' where id = pg_temp.u('ben');
select is(pg_temp.due('your_turn', pg_temp.at('noon'), 'nia'), 0, 'never a nudge toward a banned member');
update public.profiles set status = 'active' where id = pg_temp.u('ben');
update public.matches set unmatched_at = now() where id = (select id from m where name = 'nia-ben');
select is(pg_temp.due('your_turn', pg_temp.at('noon'), 'nia'), 0, 'never a nudge after unmatching');
update public.matches set unmatched_at = null where id = (select id from m where name = 'nia-ben');
select public.set_lifecycle_email_preference(pg_temp.u('nia'), 'reminders', false);
select is(pg_temp.due('your_turn', pg_temp.at('noon'), 'nia'), 0, 'reminders respect their switch');
select public.set_lifecycle_email_preference(pg_temp.u('nia'), 'reminders', true);
update public.profiles set status = 'paused' where id = pg_temp.u('nia');
select is(pg_temp.due('your_turn', pg_temp.at('noon'), 'nia'), 0, 'paused members are left alone');
update public.profiles set status = 'active' where id = pg_temp.u('nia');

-- ---------------------------------------------------------------------------
-- Today's picks push
-- ---------------------------------------------------------------------------
select pg_temp.device(pg_temp.u('liz'));
select is(pg_temp.due('picks', pg_temp.at('morning'), 'liz'), 1, 'push-enabled members hear about their picks in the morning');
select is(
  (select push_ok::text || '/' || email_ok::text from private.lifecycle_candidates('picks', pg_temp.at('morning'), array[pg_temp.u('liz')])),
  'true/false', 'picks are push only'
);
select is(pg_temp.due('picks', pg_temp.at('evening'), 'liz'), 0, 'only in the morning');
select is(pg_temp.due('picks', pg_temp.at('morning'), 'eve'), 0, 'members without a device get no picks push');
insert into public.daily_picks (user_id, day, target_id, position, score)
values (pg_temp.u('liz'), ((pg_temp.at('morning') at time zone 'UTC') + make_interval(mins => round(-97.74306 * 4)::integer))::date, pg_temp.u('rex'), 1, 80);
select is(pg_temp.due('picks', pg_temp.at('morning'), 'liz'), 0, 'not once today''s picks are open');
delete from public.daily_picks where user_id = pg_temp.u('liz');
update public.profiles set last_active_at = now() - interval '20 days' where id = pg_temp.u('liz');
select is(pg_temp.due('picks', pg_temp.at('morning'), 'liz'), 0, 'only for members active in the last 14 days');
update public.profiles set last_active_at = now() - interval '2 hours', pref_age_min = 98, pref_age_max = 99 where id = pg_temp.u('liz');
select is(pg_temp.due('picks', pg_temp.at('morning'), 'liz'), 0, 'never "your picks are ready" when there is nobody to pick');
update public.profiles set pref_age_min = 18, pref_age_max = 60 where id = pg_temp.u('liz');
select public.set_lifecycle_email_preference(pg_temp.u('liz'), 'picks_push', false);
select is(pg_temp.due('picks', pg_temp.at('morning'), 'liz'), 0, 'the picks push respects its switch');
select public.set_lifecycle_email_preference(pg_temp.u('liz'), 'picks_push', true);

insert into public.notifications (user_id, type, read_at, push_status, pushed_at)
select pg_temp.u('liz'), 'match', now(), 'sent', pg_temp.at('morning', '-30 minutes') from generate_series(1, 3);
select is(
  jsonb_array_length(public.claim_lifecycle_sends(100, pg_temp.at('morning'), array[pg_temp.u('liz')])),
  0, 'over the push cap there is no picks push'
);
delete from public.notifications where user_id = pg_temp.u('liz');
select is(
  (select item ->> 'channel' from jsonb_array_elements(public.claim_lifecycle_sends(100, pg_temp.at('morning'), array[pg_temp.u('liz')])) item),
  'push', 'under the cap it is pushed'
);

-- ---------------------------------------------------------------------------
-- Catch-up (win-back) emails
-- ---------------------------------------------------------------------------
update public.profiles set last_active_at = pg_temp.at('evening', '-4 days') where id = pg_temp.u('kim');
insert into public.swipes (swiper_id, target_id, action, created_at)
values (pg_temp.u('cal'), pg_temp.u('kim'), 'like', pg_temp.at('evening', '-2 days'));

select is(pg_temp.due('winback', pg_temp.at('evening'), 'kim'), 1, 'three days away: a catch-up email');
select is(
  (select (data ->> 'step') || ':' || (data ->> 'likes') from private.lifecycle_candidates('winback', pg_temp.at('evening'), array[pg_temp.u('kim')])),
  '1:1', 'step 1, with the like waiting for her'
);
select is(
  (select push_ok::text || '/' || email_ok::text from private.lifecycle_candidates('winback', pg_temp.at('evening'), array[pg_temp.u('kim')])),
  'false/true', 'catch-up messages are email only'
);
select is(pg_temp.due('winback', pg_temp.at('late'), 'kim'), 0, 'not in quiet hours');
select is(pg_temp.due('likes_digest', pg_temp.at('evening'), 'kim'), 0, 'and no likes roundup on top of it');
update public.profiles set status = 'paused' where id = pg_temp.u('kim');
select is(pg_temp.due('winback', pg_temp.at('evening'), 'kim'), 0, 'never to paused members');
update public.profiles set status = 'suspended' where id = pg_temp.u('kim');
select is(pg_temp.due('winback', pg_temp.at('evening'), 'kim'), 0, 'never to suspended members');
update public.profiles set status = 'banned' where id = pg_temp.u('kim');
select is(pg_temp.due('winback', pg_temp.at('evening'), 'kim'), 0, 'never to banned members');
update public.profiles set status = 'active' where id = pg_temp.u('kim');
select public.set_lifecycle_email_preference(pg_temp.u('kim'), 'winback', false);
select is(pg_temp.due('winback', pg_temp.at('evening'), 'kim'), 0, 'catch-up emails respect their switch');
select public.set_lifecycle_email_preference(pg_temp.u('kim'), 'winback', true);
update public.profiles set last_active_at = pg_temp.at('evening', '-25 days') where id = pg_temp.u('kim');
select is(pg_temp.due('winback', pg_temp.at('evening'), 'kim'), 0, 'nothing after three weeks away');

-- Nothing real to say: no likes, no chats, nobody new who fits.
update public.profiles set last_active_at = pg_temp.at('evening', '-4 days'), pref_age_min = 98, pref_age_max = 99 where id = pg_temp.u('kim');
delete from public.swipes where target_id = pg_temp.u('kim');
select is(pg_temp.due('winback', pg_temp.at('evening'), 'kim'), 0, 'no email without real content');
update public.profiles set pref_age_min = 18, pref_age_max = 60 where id = pg_temp.u('kim');
insert into public.swipes (swiper_id, target_id, action, created_at)
values (pg_temp.u('cal'), pg_temp.u('kim'), 'like', pg_temp.at('evening', '-2 days'));

-- The sequence: days 3, 7 and 14, then silence.
select is(
  (select (item -> 'data' ->> 'step') from jsonb_array_elements(public.claim_lifecycle_sends(100, pg_temp.at('evening'), array[pg_temp.u('kim')])) item),
  '1', 'day 3: first email'
);
select is(jsonb_array_length(public.claim_lifecycle_sends(100, pg_temp.at('evening', '2 days'), array[pg_temp.u('kim')])), 0, 'day 5: nothing');
select is(
  (select (item -> 'data' ->> 'step') from jsonb_array_elements(public.claim_lifecycle_sends(100, pg_temp.at('evening', '4 days'), array[pg_temp.u('kim')])) item),
  '2', 'day 7: second email'
);
select is(
  (select (item -> 'data' ->> 'step') from jsonb_array_elements(public.claim_lifecycle_sends(100, pg_temp.at('evening', '11 days'), array[pg_temp.u('kim')])) item),
  '3', 'day 14: third email'
);
select is(jsonb_array_length(public.claim_lifecycle_sends(100, pg_temp.at('evening', '15 days'), array[pg_temp.u('kim')])), 0, 'then it stops');
select is((select count(*)::integer from public.lifecycle_sends where user_id = pg_temp.u('kim') and kind = 'winback'), 3, 'three emails in all');

-- Coming back starts a new absence.
update public.profiles set last_active_at = pg_temp.at('evening', '16 days') where id = pg_temp.u('kim');
select is(pg_temp.due('winback', pg_temp.at('evening', '19 days'), 'kim'), 1, 'after a visit, a new absence can start a new sequence');

-- ---------------------------------------------------------------------------
-- Abandoned sends
-- ---------------------------------------------------------------------------
update public.lifecycle_sends set sent_at = now() - interval '1 hour' where user_id = pg_temp.u('ivy') and status = 'processing';
select private.invoke_lifecycle_worker();
select is(
  (select string_agg(distinct status || ':' || error, ',') from public.lifecycle_sends where user_id = pg_temp.u('ivy') and sent_at < now() - interval '30 minutes'),
  'failed:abandoned', 'sends the worker never reported back on are closed, not retried'
);

-- ---------------------------------------------------------------------------
-- Preferences, access and the report
-- ---------------------------------------------------------------------------
select public.set_lifecycle_email_preference(pg_temp.u('eve'), 'all_email', false);
select is(
  (select row(likes_digest, reminders, picks_push, winback_email)::text from public.lifecycle_preferences where user_id = pg_temp.u('eve')),
  '(f,f,t,f)', 'unsubscribing from all email turns off every lifecycle email, not the picks push'
);
select lives_ok(
  $$ select public.set_lifecycle_email_preference('00000000-0000-0000-0000-000000000000', 'winback', false) $$,
  'unsubscribing a deleted account is a no-op'
);
select throws_ok(
  $$ select public.set_lifecycle_email_preference(pg_temp.u('eve'), 'sms', false) $$,
  'P0001', 'invalid_kind', 'unknown switches are refused'
);

reset role;
select pg_temp.login(pg_temp.u('ana'));
select lives_ok($$ select public.set_lifecycle_preference('reminders', false) $$, 'members change their own switches');
select is(
  (select row(likes_digest, reminders, picks_push, winback_email)::text from public.lifecycle_preferences),
  '(t,f,t,t)', 'only that switch changes, and members read only their own row'
);
select throws_ok($$ select public.set_lifecycle_preference('all_email', false) $$, 'P0001', 'invalid_kind', 'members use the four switches');
select throws_ok(
  $$ insert into public.lifecycle_preferences (user_id) values (pg_temp.u('eve')) $$,
  '42501', null, 'members cannot write preference rows directly'
);
select is((select count(*)::integer from public.lifecycle_sends), 0, 'members cannot read the send log');
select throws_ok($$ select public.claim_lifecycle_sends(10) $$, '42501', null, 'members cannot run the worker');
select throws_ok($$ select public.finish_lifecycle_send(gen_random_uuid(), 'sent') $$, '42501', null, 'members cannot report sends');
select throws_ok(
  $$ select public.set_lifecycle_email_preference(pg_temp.u('eve'), 'winback', true) $$,
  '42501', null, 'members cannot change someone else''s switches'
);
select throws_ok($$ select public.admin_lifecycle_report(28) $$, '42501', 'forbidden', 'the report is for staff');
reset role;

set local role anon;
select throws_ok($$ select public.set_lifecycle_preference('reminders', true) $$, '42501', null, 'signed-out visitors cannot change switches');
reset role;

select set_config('request.jwt.claims', '', true);
set local role service_role;
select ok(public.admin_lifecycle_report(28) ? 'cohorts', 'the service role can read the lift report');
reset role;
select is(
  (select jsonb_typeof(public.admin_lifecycle_report(28) -> 'sends')),
  'array', 'the report breaks sends down by kind'
);

select * from finish();
rollback;
