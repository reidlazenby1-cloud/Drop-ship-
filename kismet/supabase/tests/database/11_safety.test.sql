-- pgTAP: trust & safety (message risk flags, risk scoring, shadow restriction, statements of reasons,
-- fraud-ban notices, Share My Date).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select * from no_plan();

create or replace function pg_temp.new_user(p_email text)
returns uuid language plpgsql as $$
declare v_id uuid := gen_random_uuid();
begin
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
    display_name = p_name, birthdate = '1994-04-04', gender = p_gender, show_me = p_show, city_id = 5879400,
    interests = array['coffee','dogs','hiking','live_music'],
    looking_for = 'long_term', kids = 'open', drinking = 'sometimes', smoking = 'never',
    status = 'active', onboarded_at = now() - interval '30 days', last_active_at = now() - interval '1 hour',
    pref_age_min = 18, pref_age_max = 60, pref_distance_km = 100
  where id = p_id;
  insert into public.photos (user_id, path, thumb_path, blur_data_url, width, height, position, status)
  values (p_id, p_id || '/a.jpg', p_id || '/a_t.jpg', 'data:image/jpeg;base64,AAAA', 1080, 1350, 0, 'approved');
end $$;

update public.app_config set max_signups_per_minute = 100000, show_demo_profiles = false where id = 1;

create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated, service_role;
create or replace function pg_temp.uid(p_name text)
returns uuid language sql as $$ select id from ids where name = p_name $$;
grant execute on function pg_temp.uid(text) to authenticated, service_role;
insert into ids values
  ('amy', pg_temp.new_user('safe-amy@test.local')),
  ('dee', pg_temp.new_user('safe-dee@test.local')),
  ('eve', pg_temp.new_user('safe-eve@test.local')),
  ('sam', pg_temp.new_user('safe-sam@test.local')),
  ('ben', pg_temp.new_user('safe-ben@test.local')),
  ('cal', pg_temp.new_user('safe-cal@test.local')),
  ('mod', pg_temp.new_user('safe-mod@test.local'));
insert into ids select 'w' || g, pg_temp.new_user('safe-w' || g || '@test.local') from generate_series(1, 6) g;
select pg_temp.onboard(id, initcap(name), 'woman', array['man']::public.gender[]) from ids where name in ('amy', 'dee', 'eve');
select pg_temp.onboard(id, initcap(name), 'man', array['woman']::public.gender[]) from ids where name in ('sam', 'ben', 'cal', 'mod');
select pg_temp.onboard(id, (array['Hana','Iris','Jade','Kira','Lena','Mona'])[substr(name, 2)::int], 'woman', array['man']::public.gender[])
from ids where name like 'w_';
update public.profiles set role = 'admin' where id = pg_temp.uid('mod');
-- Cal can like a lot (Plus), so the daily cap doesn't get in the way of the swipe tests.
update public.profiles set premium_comp_until = now() + interval '30 days' where id = pg_temp.uid('cal');

-- 120 members for Cal to swipe on.
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  'safe-fill-' || g || '@test.local', '', now(), '{"provider":"email"}', '{}', now(), now()
from generate_series(1, 121) g;

create temp table out (k text primary key, v jsonb);
grant all on out to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Detectors: the cases shared with src/lib/safety/risk-cases.ts (parity.test.ts keeps them equal)
-- ---------------------------------------------------------------------------
-- risk-cases:start
select is(public.message_risk_flags($c$I have 2 cats and 3 dogs$c$), '{}'::text[], $c$I have 2 cats and 3 dogs$c$);
select is(public.message_risk_flags($c$My number one rule is never skip brunch$c$), '{}'::text[], $c$My number one rule is never skip brunch$c$);
select is(public.message_risk_flags($c$Dinner at 7:30? Or 8:15 if traffic is bad$c$), '{}'::text[], $c$Dinner at 7:30? Or 8:15 if traffic is bad$c$);
select is(public.message_risk_flags($c$I'm 5'11 and turned 29 in March$c$), '{}'::text[], $c$I'm 5'11 and turned 29 in March$c$);
select is(public.message_risk_flags($c$The game is on 12/14/2026 at 8pm$c$), '{}'::text[], $c$The game is on 12/14/2026 at 8pm$c$);
select is(public.message_risk_flags($c$Ran my first marathon in 3:45:10, 26.2 miles of pain$c$), '{}'::text[], $c$Ran my first marathon in 3:45:10, 26.2 miles of pain$c$);
select is(public.message_risk_flags($c$Paid $12 for a latte. Worth it?$c$), '{}'::text[], $c$Paid $12 for a latte. Worth it?$c$);
select is(public.message_risk_flags($c$Do you use Instagram much? I keep meaning to delete it$c$), '{}'::text[], $c$Do you use Instagram much? I keep meaning to delete it$c$);
select is(public.message_risk_flags($c$My Instagram is mostly pictures of my dog$c$), '{}'::text[], $c$My Instagram is mostly pictures of my dog$c$);
select is(public.message_risk_flags($c$Oh snap, that is hilarious$c$), '{}'::text[], $c$Oh snap, that is hilarious$c$);
select is(public.message_risk_flags($c$Mixed signals are my least favorite thing$c$), '{}'::text[], $c$Mixed signals are my least favorite thing$c$);
select is(public.message_risk_flags($c$I work in crypto compliance, it is less exciting than it sounds$c$), '{}'::text[], $c$I work in crypto compliance, it is less exciting than it sounds$c$);
select is(public.message_risk_flags($c$This year I am investing in myself: therapy, running, cooking$c$), '{}'::text[], $c$This year I am investing in myself: therapy, running, cooking$c$);
select is(public.message_risk_flags($c$ig that works for me$c$), '{}'::text[], $c$ig that works for me$c$);
select is(public.message_risk_flags($c$Call me old fashioned but I love handwritten letters$c$), '{}'::text[], $c$Call me old fashioned but I love handwritten letters$c$);
select is(public.message_risk_flags($c$Let's meet at the cafe on 5th street$c$), '{}'::text[], $c$Let's meet at the cafe on 5th street$c$);
select is(public.message_risk_flags($c$I need a coffee before I can function$c$), '{}'::text[], $c$I need a coffee before I can function$c$);
select is(public.message_risk_flags($c$I scored 1450 on the SAT a decade ago$c$), '{}'::text[], $c$I scored 1450 on the SAT a decade ago$c$);
select is(public.message_risk_flags($c$That was fun.live music next week? I'm 100% a dog person$c$), '{}'::text[], $c$That was fun.live music next week? I'm 100% a dog person$c$);
select is(public.message_risk_flags($c$e.g. tacos, i.e. the best food$c$), '{}'::text[], $c$e.g. tacos, i.e. the best food$c$);
select is(public.message_risk_flags($c$I got a gift card for my birthday$c$), '{}'::text[], $c$I got a gift card for my birthday$c$);
select is(public.message_risk_flags($c$Do you have signal out there? My texts keep failing$c$), '{}'::text[], $c$Do you have signal out there? My texts keep failing$c$);
select is(public.message_risk_flags($c$It went viral, a big hit on tiktok$c$), '{}'::text[], $c$It went viral, a big hit on tiktok$c$);
select is(public.message_risk_flags($c$I lost money on crypto once, never again$c$), '{}'::text[], $c$I lost money on crypto once, never again$c$);
select is(public.message_risk_flags($c$Someone two three times told me that$c$), '{}'::text[], $c$Someone two three times told me that$c$);
select is(public.message_risk_flags($c$I'll venmo you for the tickets$c$), '{}'::text[], $c$I'll venmo you for the tickets$c$);
select is(public.message_risk_flags($c$Let's move this to Friday instead$c$), '{}'::text[], $c$Let's move this to Friday instead$c$);
select is(public.message_risk_flags($c$You can find it on Instagram, they post the menu there$c$), '{}'::text[], $c$You can find it on Instagram, they post the menu there$c$);
select is(public.message_risk_flags($c$We're both into investing. How did you get into it?$c$), '{}'::text[], $c$We're both into investing. How did you get into it?$c$);
select is(public.message_risk_flags($c$Text me on WhatsApp instead, I'm rarely on here$c$), '{off_platform}'::text[], $c$Text me on WhatsApp instead, I'm rarely on here$c$);
select is(public.message_risk_flags($c$add me on snap: jess_22$c$), '{off_platform}'::text[], $c$add me on snap: jess_22$c$);
select is(public.message_risk_flags($c$my ig is @jess.k$c$), '{off_platform}'::text[], $c$my ig is @jess.k$c$);
select is(public.message_risk_flags($c$My insta is jess_k22 if you want$c$), '{off_platform}'::text[], $c$My insta is jess_k22 if you want$c$);
select is(public.message_risk_flags($c$telegram @jessk$c$), '{off_platform}'::text[], $c$telegram @jessk$c$);
select is(public.message_risk_flags($c$call me 555-123-4567$c$), '{off_platform}'::text[], $c$call me 555-123-4567$c$);
select is(public.message_risk_flags($c$my number is (555) 123 4567$c$), '{off_platform}'::text[], $c$my number is (555) 123 4567$c$);
select is(public.message_risk_flags($c$reach me on +44 7700 900123$c$), '{off_platform}'::text[], $c$reach me on +44 7700 900123$c$);
select is(public.message_risk_flags($c$five five five one two three four five six seven$c$), '{off_platform}'::text[], $c$five five five one two three four five six seven$c$);
select is(public.message_risk_flags($c$email me at jess.k@gmail.com$c$), '{off_platform}'::text[], $c$email me at jess.k@gmail.com$c$);
select is(public.message_risk_flags($c$jess at gmail dot com$c$), '{off_platform}'::text[], $c$jess at gmail dot com$c$);
select is(public.message_risk_flags($c$w h a t s a p p me$c$), '{off_platform}'::text[], $c$w h a t s a p p me$c$);
select is(public.message_risk_flags($c$Do you have Telegram?$c$), '{off_platform}'::text[], $c$Do you have Telegram?$c$);
select is(public.message_risk_flags($c$Are you on Signal?$c$), '{off_platform}'::text[], $c$Are you on Signal?$c$);
select is(public.message_risk_flags($c$Let's move this over to Telegram, it's easier$c$), '{off_platform}'::text[], $c$Let's move this over to Telegram, it's easier$c$);
select is(public.message_risk_flags($c$hit me up on ig$c$), '{off_platform}'::text[], $c$hit me up on ig$c$);
select is(public.message_risk_flags($c$WhatsApp me when you land$c$), '{off_platform}'::text[], $c$WhatsApp me when you land$c$);
select is(public.message_risk_flags($c$snap me at jessk$c$), '{off_platform}'::text[], $c$snap me at jessk$c$);
select is(public.message_risk_flags($c$Can we continue this on WhatsApp?$c$), '{off_platform}'::text[], $c$Can we continue this on WhatsApp?$c$);
select is(public.message_risk_flags($c$my cashapp is $jessk$c$), '{off_platform,money}'::text[], $c$my cashapp is $jessk$c$);
select is(public.message_risk_flags($c$venmo: jess-k-22$c$), '{off_platform,money}'::text[], $c$venmo: jess-k-22$c$);
select is(public.message_risk_flags($c$Can you send me $200 for the bus ticket?$c$), '{money}'::text[], $c$Can you send me $200 for the bus ticket?$c$);
select is(public.message_risk_flags($c$I need 500 dollars for my visa$c$), '{money}'::text[], $c$I need 500 dollars for my visa$c$);
select is(public.message_risk_flags($c$please buy me a steam gift card$c$), '{money}'::text[], $c$please buy me a steam gift card$c$);
select is(public.message_risk_flags($c$just scratch it and send the gift card codes$c$), '{money}'::text[], $c$just scratch it and send the gift card codes$c$);
select is(public.message_risk_flags($c$use western union, it is faster$c$), '{money}'::text[], $c$use western union, it is faster$c$);
select is(public.message_risk_flags($c$help me pay the customs fee and I can fly out$c$), '{money}'::text[], $c$help me pay the customs fee and I can fly out$c$);
select is(public.message_risk_flags($c$could you help me with my rent this month$c$), '{money}'::text[], $c$could you help me with my rent this month$c$);
select is(public.message_risk_flags($c$wire the money tonight$c$), '{money}'::text[], $c$wire the money tonight$c$);
select is(public.message_risk_flags($c$My uncle is a trader, he showed me a platform with 30% weekly returns$c$), '{crypto}'::text[], $c$My uncle is a trader, he showed me a platform with 30% weekly returns$c$);
select is(public.message_risk_flags($c$I made so much profit investing in bitcoin last month$c$), '{crypto}'::text[], $c$I made so much profit investing in bitcoin last month$c$);
select is(public.message_risk_flags($c$guaranteed returns, no risk at all$c$), '{crypto}'::text[], $c$guaranteed returns, no risk at all$c$);
select is(public.message_risk_flags($c$I can teach you forex, it changed my life$c$), '{crypto}'::text[], $c$I can teach you forex, it changed my life$c$);
select is(public.message_risk_flags($c$check out www.example.com$c$), '{link}'::text[], $c$check out www.example.com$c$);
select is(public.message_risk_flags($c$go to https://bit.ly/abc$c$), '{link}'::text[], $c$go to https://bit.ly/abc$c$);
select is(public.message_risk_flags($c$my photography site is jessphoto.co$c$), '{link}'::text[], $c$my photography site is jessphoto.co$c$);
select is(public.message_risk_flags($c$t.me/jessk$c$), '{off_platform,link}'::text[], $c$t.me/jessk$c$);
select is(public.message_risk_flags($c$pay here: paypal.me/jessk$c$), '{off_platform,money,link}'::text[], $c$pay here: paypal.me/jessk$c$);
-- risk-cases:end

select is(public.risk_scan_text('  W h a t s A p p   ME  '), ' whatsapp me ', 'scan text: lowercase, collapsed, spaced letters joined');
select is(public.risk_scan_text('Café ‘Zoë’'), ' cafe zoe ', 'scan text: accents and apostrophes removed');
select is(public.message_risk_flags(null), '{}'::text[], 'null bodies have no flags');
select is(
  (select count(*)::int from private.message_risk_patterns),
  (select count(distinct id)::int from private.message_risk_patterns),
  'pattern ids are unique'
);

-- ---------------------------------------------------------------------------
-- Messages are tagged on insert, never blocked
-- ---------------------------------------------------------------------------
select private.create_match(pg_temp.uid('amy'), pg_temp.uid('sam'));
create temp table m (name text primary key, id uuid);
grant all on m to authenticated, service_role;
insert into m select 'amy_sam', id from public.matches where user_a = least(pg_temp.uid('amy'), pg_temp.uid('sam')) and user_b = greatest(pg_temp.uid('amy'), pg_temp.uid('sam'));

select pg_temp.login(pg_temp.uid('amy'));
insert into out values ('amy_hi', public.send_message((select id from m where name = 'amy_sam'), 'Hey Sam! How is your week going?'));
reset role;
select pg_temp.login(pg_temp.uid('sam'));
insert into out values ('sam_wa', public.send_message((select id from m where name = 'amy_sam'), 'Text me on WhatsApp instead, I''m rarely on here'));
reset role;

select is((select risk_flags from public.messages where id = (select (v ->> 'id')::uuid from out where k = 'amy_hi')), '{}'::text[], 'ordinary messages carry no flags');
select is((select risk_flags from public.messages where id = (select (v ->> 'id')::uuid from out where k = 'sam_wa')), '{off_platform}'::text[], 'the trigger tags off-platform requests');
select pg_temp.login(pg_temp.uid('amy'));
select is(
  (select risk_flags from public.messages where id = (select (v ->> 'id')::uuid from out where k = 'sam_wa')),
  '{off_platform}'::text[],
  'the recipient receives the flagged message with its flags'
);
reset role;
select is((select score from private.member_risk where user_id = pg_temp.uid('sam')), 8::smallint, 'a flagged message adds to the sender''s risk score');

-- ---------------------------------------------------------------------------
-- Copy-pasted openers count; the app's own icebreakers don't
-- ---------------------------------------------------------------------------
select private.create_match(pg_temp.uid('sam'), id) from ids where name in ('w1', 'w2', 'w3', 'w4', 'w5');
select private.create_match(pg_temp.uid('ben'), id) from ids where name in ('w1', 'w2', 'w3', 'w4', 'w5');
insert into public.messages (match_id, sender_id, kind, body)
select mt.id, pg_temp.uid('sam'), 'text', 'Hi ' || p.display_name || ', you have the kindest smile I have seen on here all week'
from public.matches mt
join ids w on w.id in (mt.user_a, mt.user_b) and w.name like 'w_'
join public.profiles p on p.id = w.id
where pg_temp.uid('sam') in (mt.user_a, mt.user_b);
insert into public.messages (match_id, sender_id, kind, body)
select mt.id, pg_temp.uid('ben'), 'text', 'What''s the best thing that happened to you this week?'
from public.matches mt
join ids w on w.id in (mt.user_a, mt.user_b) and w.name like 'w_'
where pg_temp.uid('ben') in (mt.user_a, mt.user_b);

select is(private.normalize_opener('Hi Hana, you''re lovely!', 'Hana'), 'hi ~ youre lovely', 'openers are normalized with the name swapped out');
select is((private.compute_member_risk(pg_temp.uid('sam')) -> 'duplicate_openers' ->> 'matches')::int, 5, 'the same opener to 5 matches is a signal, names swapped or not');
select is((private.compute_member_risk(pg_temp.uid('sam')) -> 'duplicate_openers' ->> 'points')::int, 35, 'worth 35 points');
select ok(not (private.compute_member_risk(pg_temp.uid('ben')) ? 'duplicate_openers'), 'suggested icebreakers never count as copy-paste');
select ok(private.is_suggested_opener(private.normalize_opener('We''re both into rock climbing. How did you get into it?', 'X')), 'the shared-interest template is recognized');
select is((select score from private.member_risk where user_id = pg_temp.uid('sam')), 43::smallint, 'openers re-assess the sender (8 + 35)');
select is((select restricted_at from private.member_risk where user_id = pg_temp.uid('sam')), null, 'below the threshold nothing is restricted');

-- ---------------------------------------------------------------------------
-- Before restriction: Cal is in Amy's deck and her picks
-- ---------------------------------------------------------------------------
select pg_temp.login(pg_temp.uid('amy'));
select ok(
  coalesce((select bool_or((c ->> 'id')::uuid = pg_temp.uid('cal')) from jsonb_array_elements(public.discover_profiles(50)) c), false),
  'an unrestricted member is in discovery'
);
reset role;
insert into public.daily_picks (user_id, day, target_id, position, score) values (pg_temp.uid('amy'), current_date, pg_temp.uid('cal'), 1, 90);

-- ---------------------------------------------------------------------------
-- Swipe signals: 120 likes three seconds apart, like clockwork
-- ---------------------------------------------------------------------------
insert into public.swipes (swiper_id, target_id, action, created_at)
select pg_temp.uid('cal'), u.id, 'like', now() - (row_number() over (order by u.email)) * interval '3 seconds'
from auth.users u where u.email like 'safe-fill-%@test.local' and u.email <> 'safe-fill-121@test.local';
select is((private.compute_member_risk(pg_temp.uid('cal')) -> 'swipe_ratio' ->> 'points')::int, 25, 'right-swiping 100% of 120 profiles in a day is a signal');
select is((private.compute_member_risk(pg_temp.uid('cal')) -> 'swipe_timing' ->> 'points')::int, 35, 'perfectly regular swipe timing is a signal');
select is(private.risk_score(private.compute_member_risk(pg_temp.uid('cal'))), 60::smallint, 'the score adds up (25 + 35)');

-- The 121st swipe re-assesses (every 10th from the 31st) and crosses the threshold of 60.
insert into public.swipes (swiper_id, target_id, action)
select pg_temp.uid('cal'), u.id, 'like' from auth.users u where u.email = 'safe-fill-121@test.local';

select is((select review_status from private.member_risk where user_id = pg_temp.uid('cal')), 'pending', 'over the threshold the member waits for review');
select ok((select restricted_at is not null from private.member_risk where user_id = pg_temp.uid('cal')), 'and is restricted');
select ok((select hidden_pending_review from public.profiles where id = pg_temp.uid('cal')), 'restriction hides the profile');
select ok(exists (select 1 from public.admin_actions where target_user_id = pg_temp.uid('cal') and action = 'risk.restrict' and admin_id is null), 'automated restrictions are audited');
select is(
  (select count(*)::int from public.moderation_statements where user_id = pg_temp.uid('cal') and decision = 'visibility_restriction' and visible_at is null and automated_decision),
  1, 'a provisional, undisclosed statement of reasons is recorded'
);

-- ---------------------------------------------------------------------------
-- Restriction effects
-- ---------------------------------------------------------------------------
select pg_temp.login(pg_temp.uid('cal'));
select is((select count(*)::int from public.moderation_statements), 0, 'the restricted member can''t see the provisional statement');
insert into out values ('cal_like', public.swipe(pg_temp.uid('amy'), 'like'));
insert into out values ('cal_star', public.swipe(pg_temp.uid('eve'), 'superlike'));
reset role;
select pg_temp.login(pg_temp.uid('ben'));
insert into out values ('ben_like', public.swipe(pg_temp.uid('amy'), 'like'));
reset role;
select is((select v ->> 'status' from out where k = 'cal_like'), 'ok', 'the restricted member''s swipe looks normal to them');
select is((select count(*)::int from public.notifications where user_id = pg_temp.uid('eve') and type = 'superlike'), 0, 'stars from a restricted member are not delivered');
select is((select count(*)::int from public.notifications where user_id = pg_temp.uid('amy') and type = 'like'), 1, 'likes from others are still delivered');
select is((select count from public.notifications where user_id = pg_temp.uid('amy') and type = 'like'), 1, 'and only theirs are counted');

select pg_temp.login(pg_temp.uid('amy'));
select ok(
  not coalesce((select bool_or((c ->> 'id')::uuid = pg_temp.uid('cal')) from jsonb_array_elements(public.discover_profiles(50)) c), false),
  'a restricted member disappears from discovery'
);
select is(public.get_like_count(), 1, 'their like is not counted');
select ok(
  not coalesce((select bool_or(i -> 'profile' ->> 'id' = pg_temp.uid('cal')::text) from jsonb_array_elements(public.get_likes_received() -> 'items') i), false),
  'and not listed in likes received'
);
reset role;
select is((select count(*)::int from public.daily_picks where target_id = pg_temp.uid('cal')), 0, 'they are taken out of daily picks already dealt');

-- Messages to a new match are held.
select private.create_match(pg_temp.uid('cal'), pg_temp.uid('dee'));
insert into m select 'cal_dee', id from public.matches where pg_temp.uid('cal') in (user_a, user_b) and pg_temp.uid('dee') in (user_a, user_b);
select pg_temp.login(pg_temp.uid('cal'));
insert into out values ('cal_msg', public.send_message((select id from m where name = 'cal_dee'), 'Hey Dee, what are you up to this weekend?'));
select is((select count(*)::int from public.messages where match_id = (select id from m where name = 'cal_dee')), 1, 'the sender still sees their held message');
select is(
  (select e ->> 'preview' from jsonb_array_elements(public.get_matches()) e where e ->> 'match_id' = (select id::text from m where name = 'cal_dee')),
  'Hey Dee, what are you up to this weekend?', 'and it is their match list preview'
);
reset role;
select ok(exists (select 1 from private.held_messages where message_id = (select (v ->> 'id')::uuid from out where k = 'cal_msg')), 'messages to new matches are held');
select pg_temp.login(pg_temp.uid('dee'));
select is((select count(*)::int from public.messages where match_id = (select id from m where name = 'cal_dee')), 0, 'the recipient can''t see a held message');
select is((public.get_unread_counts() ->> 'messages')::int, 0, 'held messages are not unread');
select is(
  (select e ->> 'preview' from jsonb_array_elements(public.get_matches()) e where e ->> 'match_id' = (select id::text from m where name = 'cal_dee')),
  null, 'and never previewed'
);
reset role;
select is((select count(*)::int from public.notifications where user_id = pg_temp.uid('dee') and type = 'message'), 0, 'nobody is notified about a held message');

-- A dismissed report or manual unhide can't end the restriction behind the reviewer's back.
select pg_temp.login(pg_temp.uid('mod'));
select public.admin_set_user_status(pg_temp.uid('cal'), 'unhide', 'testing');
reset role;
select ok((select hidden_pending_review from public.profiles where id = pg_temp.uid('cal')), 'only the risk decision lifts the restriction');

-- ---------------------------------------------------------------------------
-- Admin queue and decisions
-- ---------------------------------------------------------------------------
select pg_temp.login(pg_temp.uid('cal'));
select throws_ok($$ select public.admin_risk_queue('review', 50) $$, '42501', null, 'members can''t read the risk queue');
reset role;
select pg_temp.login(pg_temp.uid('mod'));
insert into out values ('queue', public.admin_risk_queue('review', 50));
insert into out values ('watch', public.admin_risk_queue('watch', 50));
reset role;
select ok(
  (select bool_or(i ->> 'user_id' = pg_temp.uid('cal')::text) from jsonb_array_elements((select v -> 'items' from out where k = 'queue')) i),
  'restricted members are queued for review'
);
select is(
  (select (i ->> 'held_count')::int from jsonb_array_elements((select v -> 'items' from out where k = 'queue')) i where i ->> 'user_id' = pg_temp.uid('cal')::text),
  1, 'with their held messages counted'
);
select ok(
  (select bool_or(i ->> 'user_id' = pg_temp.uid('sam')::text) from jsonb_array_elements((select v -> 'items' from out where k = 'watch')) i),
  'members over the watch threshold are on the watch list'
);

-- Clear: everything is delivered and the member is told.
select pg_temp.login(pg_temp.uid('mod'));
insert into out values ('clear', public.admin_risk_decide(pg_temp.uid('cal'), 'clear', null, 'Fast but human: verified selfie'));
reset role;
select is((select (v ->> 'released')::int from out where k = 'clear'), 1, 'clearing releases held messages');
select is((select review_status from private.member_risk where user_id = pg_temp.uid('cal')), 'cleared', 'the review is closed');
select ok(not (select hidden_pending_review from public.profiles where id = pg_temp.uid('cal')), 'the profile is visible again');
select is(private.compute_member_risk(pg_temp.uid('cal')), '{}'::jsonb, 'cleared evidence is not counted again');
select pg_temp.login(pg_temp.uid('dee'));
select is((select count(*)::int from public.messages where match_id = (select id from m where name = 'cal_dee')), 1, 'the recipient now sees the message');
select is((public.get_unread_counts() ->> 'messages')::int, 1, 'as unread');
reset role;
select is((select count(*)::int from public.notifications where user_id = pg_temp.uid('dee') and type = 'message'), 1, 'and is notified');
select is(
  (select count(*)::int from public.moderation_statements where user_id = pg_temp.uid('cal') and visible_at is not null),
  2, 'the provisional statement is disclosed alongside the restriction-lifted one'
);
select ok(exists (select 1 from public.notifications where user_id = pg_temp.uid('cal') and type = 'moderation'), 'the member is notified about the decision');

-- Warn: a statement with the moderator's reason.
select pg_temp.login(pg_temp.uid('mod'));
select throws_ok($$ select public.admin_risk_decide(pg_temp.uid('ben'), 'warn', 'short') $$, 'P0001', 'reason_required', 'warnings need a reason the member can read');
select public.admin_risk_decide(pg_temp.uid('ben'), 'warn', 'You sent the same message to many matches in a few minutes.');
reset role;
select is((select warnings from private.member_risk where user_id = pg_temp.uid('ben')), 1::smallint, 'warnings are counted');
select pg_temp.login(pg_temp.uid('ben'));
select is((select decision from public.moderation_statements order by created_at desc limit 1), 'warning', 'the member can read their statement of reasons');
select is((select ground_detail from public.moderation_statements order by created_at desc limit 1), 'Community Guidelines, 4. No scams, spam or selling', 'with the rule it relied on');
reset role;

-- Reports feed the score.
select pg_temp.login(pg_temp.uid('eve'));
select public.report_user(pg_temp.uid('ben'), 'spam_scam', 'Asked me for gift cards');
reset role;
select is((select (signals -> 'reports' ->> 'points')::int from private.member_risk where user_id = pg_temp.uid('ben')), 25, 'a scam report adds 25 points');

-- Statements for decisions made elsewhere.
select pg_temp.login(pg_temp.uid('mod'));
select public.admin_set_user_status(pg_temp.uid('eve'), 'suspend', 'Harassment in chat', 7);
reset role;
select is(
  (select decision || ':' || category from public.moderation_statements where user_id = pg_temp.uid('eve') order by created_at desc limit 1),
  'account_suspension:harassment', 'suspensions get a statement of reasons'
);
select ok((select ends_at is not null from public.moderation_statements where user_id = pg_temp.uid('eve') order by created_at desc limit 1), 'with the end date');
insert into public.admin_actions (admin_id, action, target_user_id, target_id, details)
values (pg_temp.uid('mod'), 'photo.reject', pg_temp.uid('dee'), gen_random_uuid()::text, '{"reason": "Nudity"}');
select is(
  (select decision || ':' || category from public.moderation_statements where user_id = pg_temp.uid('dee') order by created_at desc limit 1),
  'content_removal:inappropriate_content', 'photo removals get a statement of reasons'
);
update public.profiles set status = 'active', suspended_until = null, status_reason = null where id = pg_temp.uid('eve');

-- ---------------------------------------------------------------------------
-- Fraud ban: notices to everyone who matched or messaged in the last 90 days, once
-- ---------------------------------------------------------------------------
select private.create_match(pg_temp.uid('sam'), pg_temp.uid('eve'));
update public.matches set created_at = now() - interval '120 days'
where pg_temp.uid('sam') in (user_a, user_b) and pg_temp.uid('eve') in (user_a, user_b);
select private.create_match(pg_temp.uid('sam'), pg_temp.uid('w6'));
update public.profiles set status = 'banned' where id = pg_temp.uid('w6');

select pg_temp.login(pg_temp.uid('mod'));
insert into out values ('ban', public.admin_risk_decide(pg_temp.uid('sam'), 'ban', 'Asked several matches to send money for a plane ticket.'));
reset role;
select is((select status::text from public.profiles where id = pg_temp.uid('sam')), 'banned', 'the fraud ban closes the account');
select is((select review_status from private.member_risk where user_id = pg_temp.uid('sam')), 'banned', 'and the review');
select is((select (v ->> 'notices')::int from out where k = 'ban'), 6, 'everyone who matched in the last 90 days is notified (Amy and five matches)');
select ok(not exists (select 1 from private.fraud_notices where recipient_id = pg_temp.uid('eve')), 'a match older than 90 days with no messages is not');
select ok(not exists (select 1 from private.fraud_notices where recipient_id = pg_temp.uid('w6')), 'nor is a banned member');
select is((select interaction from private.fraud_notices where recipient_id = pg_temp.uid('amy')), 'messaged', 'notices record how they interacted');
select is(
  (select data ->> 'name' from public.notifications where user_id = pg_temp.uid('amy') and type = 'safety_notice'),
  'Sam', 'the in-app notice names the banned member'
);
select is(
  (select email_status from public.notifications where user_id = pg_temp.uid('amy') and type = 'safety_notice'),
  'pending', 'and the email is queued'
);
select is(private.send_fraud_notices(pg_temp.uid('sam')), 0, 'sending again sends nothing (idempotent)');
select is((select count(*)::int from public.notifications where type = 'safety_notice' and user_id in (select id from ids)), 6, 'one notice per person');
select is(
  (select count(*)::int from public.moderation_statements where user_id = pg_temp.uid('sam') and decision = 'account_ban'),
  1, 'the ban has exactly one statement of reasons'
);
select is(
  (select email_status from public.notifications where user_id = pg_temp.uid('sam') and type = 'moderation'),
  'pending', 'emailed, because a banned member can''t sign in to read it'
);

-- The email queue.
create temp table claimed as select public.claim_safety_emails(200) as v;
select ok(
  (select count(*) from jsonb_array_elements((select v from claimed)) c where c ->> 'recipient_id' = pg_temp.uid('amy')::text) = 1,
  'safety emails are claimed by their own worker'
);
select is(
  (select email_status from public.notifications where user_id = pg_temp.uid('amy') and type = 'safety_notice'),
  'processing', 'claimed rows are marked processing'
);
select public.finish_safety_email((select id from public.notifications where user_id = pg_temp.uid('amy') and type = 'safety_notice'), 'sent');
select is((select email_status from private.fraud_notices where recipient_id = pg_temp.uid('amy')), 'sent', 'the notice records the email');

select pg_temp.login(pg_temp.uid('amy'));
select is((public.get_my_safety() -> 'notices' -> 0 ->> 'name'), 'Sam', 'the member''s safety center lists the notice');
select throws_ok($$ select public.claim_safety_emails(10) $$, '42501', null, 'members can''t claim emails');
reset role;

-- A generic ban for fraud (from the user page) sends notices too.
select private.create_match(pg_temp.uid('ben'), pg_temp.uid('dee'));
select pg_temp.login(pg_temp.uid('mod'));
select public.admin_set_user_status(pg_temp.uid('ben'), 'ban', 'Romance scam: fake identity');
reset role;
select ok(exists (select 1 from private.fraud_notices where banned_user_id = pg_temp.uid('ben') and recipient_id = pg_temp.uid('dee')), 'any ban for fraud sends notices');

-- ---------------------------------------------------------------------------
-- Share My Date
-- ---------------------------------------------------------------------------
select private.create_match(pg_temp.uid('amy'), pg_temp.uid('cal'));
insert into m select 'amy_cal', id from public.matches where pg_temp.uid('amy') in (user_a, user_b) and pg_temp.uid('cal') in (user_a, user_b);

select pg_temp.login(pg_temp.uid('amy'));
insert into out values ('share', public.create_date_share((select id from m where name = 'amy_cal'), now() + interval '5 hours', 'Ritual Coffee, Valencia St', 'Walk after if it goes well', 'America/Los_Angeles'));
select throws_ok(
  $$ select public.create_date_share((select id from m where name = 'amy_cal'), now() + interval '3 days', 'Cafe', null, 'UTC') $$,
  'P0001', 'invalid_date_time', 'the plan must be within the next two days'
);
select throws_ok(
  $$ select public.create_date_share((select id from m where name = 'amy_cal'), now() + interval '1 hour', 'Cafe', null, 'Mars/Olympus') $$,
  'P0001', 'invalid_time_zone', 'time zones are validated'
);
select throws_ok(
  $$ select public.create_date_share((select id from m where name = 'amy_cal'), now() + interval '1 hour', 'x', null, 'UTC') $$,
  'P0001', 'invalid_place', 'a place is required'
);
select is(jsonb_array_length(public.get_my_date_shares((select id from m where name = 'amy_cal'))), 1, 'the owner sees their share');
select throws_ok($$ select public.view_date_share('x') $$, '42501', null, 'members can''t call the public viewer directly');
reset role;
select pg_temp.login(pg_temp.uid('dee'));
select throws_ok(
  $$ select public.create_date_share((select id from m where name = 'amy_cal'), now() + interval '1 hour', 'Cafe', null, 'UTC') $$,
  'P0001', 'match_unavailable', 'only people in the match can share it'
);
select is(jsonb_array_length(public.get_my_date_shares(null)), 0, 'nobody else sees the share');
reset role;

select is(length((select v ->> 'token' from out where k = 'share')), 43, 'the link token is 256 random bits, base64url');
select ok(
  not exists (select 1 from private.date_shares where token_hash = (select v ->> 'token' from out where k = 'share')),
  'only a hash of the token is stored'
);
select ok(
  (select expires_at = created_at + interval '48 hours' from private.date_shares where id = (select (v ->> 'id')::uuid from out where k = 'share')),
  'links expire after 48 hours'
);
insert into out values ('view', public.view_date_share((select v ->> 'token' from out where k = 'share')));
select is((select v ->> 'status' from out where k = 'view'), 'active', 'the trusted contact can open the link');
select is((select v ->> 'other_name' from out where k = 'view'), 'Cal', 'and sees the match''s first name');
select ok((select v -> 'photo' ->> 'path' is not null from out where k = 'view'), 'and first photo');
select is((select v ->> 'place' from out where k = 'view'), 'Ritual Coffee, Valencia St', 'and the plan');
select is((select v ->> 'owner_name' from out where k = 'view'), 'Amy', 'and who shared it');
select is((select view_count from private.date_shares where id = (select (v ->> 'id')::uuid from out where k = 'share')), 1, 'views are counted');
select is(public.view_date_share('AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'), null, 'unknown tokens find nothing');
select is(public.view_date_share('../../etc'), null, 'malformed tokens find nothing');

select pg_temp.login(pg_temp.uid('cal'));
select throws_ok(
  format($$ select public.revoke_date_share(%L) $$, (select v ->> 'id' from out where k = 'share')),
  'P0001', 'share_not_found', 'only the owner can revoke'
);
reset role;
select pg_temp.login(pg_temp.uid('amy'));
select public.revoke_date_share((select (v ->> 'id')::uuid from out where k = 'share'));
reset role;
select is(public.view_date_share((select v ->> 'token' from out where k = 'share')), '{"status": "revoked"}'::jsonb, 'revoked links show nothing but their status');

select pg_temp.login(pg_temp.uid('amy'));
insert into out values ('share2', public.create_date_share((select id from m where name = 'amy_cal'), now() + interval '2 hours', 'Dolores Park', null, 'UTC'));
reset role;
update private.date_shares set expires_at = now() - interval '1 second' where id = (select (v ->> 'id')::uuid from out where k = 'share2');
select is(public.view_date_share((select v ->> 'token' from out where k = 'share2')), '{"status": "expired"}'::jsonb, 'expired links show nothing but their status');
select is(
  (select view_count from private.date_shares where id = (select (v ->> 'id')::uuid from out where k = 'share2')),
  0, 'expired views are not counted'
);

select pg_temp.login(pg_temp.uid('amy'));
select public.create_date_share((select id from m where name = 'amy_cal'), now() + interval '2 hours', 'Place ' || g, null, 'UTC') from generate_series(1, 3) g;
select throws_ok(
  $$ select public.create_date_share((select id from m where name = 'amy_cal'), now() + interval '2 hours', 'One more', null, 'UTC') $$,
  'P0001', 'too_many_shares', 'at most 3 live links per match'
);
reset role;

select * from finish();
rollback;
