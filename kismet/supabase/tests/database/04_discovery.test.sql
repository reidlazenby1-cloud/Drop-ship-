-- pgTAP: discovery v2 (retrieval order, two-sided ranking, exploration, impressions).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select * from no_plan();

create or replace function pg_temp.login(p_id uuid)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;

-- Anchorage (no other members). The viewer wants something long-term and kids; 450 men nearby want the opposite, and one
-- great match signs up last (so he sits at the end of the table).
create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated;

-- Bulk sign-ups would trip the signup throttle.
update public.app_config set max_signups_per_minute = 100000, show_demo_profiles = false where id = 1;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  'disc-' || g || '@test.local', '', now(), '{"provider":"email"}', '{}', now(), now()
from generate_series(1, 452) g;

insert into ids
select case
  when u.email = 'disc-1@test.local' then 'viewer'
  when u.email = 'disc-452@test.local' then 'great'
  when u.email = 'disc-451@test.local' then 'fan'
  else 'filler-' || u.email end, u.id
from auth.users u where u.email like 'disc-%@test.local';

update public.profiles p set
  display_name = 'Filler', birthdate = '1993-04-04', gender = 'man', show_me = array['woman']::public.gender[], city_id = 5879400,
  interests = array['gaming', 'anime'], looking_for = 'short_term', kids = 'dont_want', drinking = 'often', smoking = 'often',
  status = 'active', onboarded_at = now() - interval '30 days', last_active_at = now() - interval '1 hour',
  pref_age_min = 18, pref_age_max = 60, pref_distance_km = 100
where p.id in (select id from ids where name like 'filler-%' or name in ('great', 'fan'));

update public.profiles set
  display_name = 'Viewer', birthdate = '1995-05-05', gender = 'woman', show_me = array['man']::public.gender[], city_id = 5879400,
  interests = array['coffee', 'dogs', 'hiking', 'live_music'], looking_for = 'long_term', kids = 'want', drinking = 'never', smoking = 'never',
  status = 'active', onboarded_at = now() - interval '30 days', pref_age_min = 18, pref_age_max = 60, pref_distance_km = 100
where id = (select id from ids where name = 'viewer');

update public.profiles set
  display_name = 'Great', interests = array['coffee', 'dogs', 'hiking', 'live_music'], looking_for = 'long_term', kids = 'want',
  drinking = 'never', smoking = 'never', last_active_at = now() - interval '3 days'
where id = (select id from ids where name = 'great');

insert into public.photos (user_id, path, thumb_path, blur_data_url, width, height, position, status)
select id, id || '/a.jpg', id || '/a_t.jpg', 'data:image/jpeg;base64,AAAA', 1080, 1350, 0, 'approved' from ids;

select ok((select count(*) from ids where name like 'filler-%') = 449, 'the city has 449 poorly matched candidates');

-- ---------------------------------------------------------------------------
-- Retrieval keeps the best candidates, not an arbitrary subset
-- ---------------------------------------------------------------------------
select pg_temp.login((select id from ids where name = 'viewer'));
create temp table deck1 as select e.value as card, e.ordinality as pos from jsonb_array_elements(public.discover_profiles(20)) with ordinality e;
reset role;
select is((select count(*)::integer from deck1), 20, 'a full deck is served');
select is(
  (select card ->> 'name' from deck1 order by pos limit 1), 'Great',
  'the one great match leads the deck even though he is the last of 451 rows'
);

-- ---------------------------------------------------------------------------
-- Impressions and exploration
-- ---------------------------------------------------------------------------
select is((select count(*)::integer from public.impressions where viewer_id = (select id from ids where name = 'viewer')), 20, 'every served card is logged');
select is(
  (select array_agg(position order by position) from public.impressions where viewer_id = (select id from ids where name = 'viewer')),
  (select array_agg(g::smallint) from generate_series(1, 20) g), 'positions are 1..20'
);
select is((select count(*)::integer from public.impressions where viewer_id = (select id from ids where name = 'viewer') and explore), 2, '1 in 10 cards is exploration');
select ok(
  (select bool_and(score is not null and rank is not null and model = 'rank_v2') from public.impressions where viewer_id = (select id from ids where name = 'viewer')),
  'impressions record score, rank and model version'
);
select ok(not exists (select 1 from deck1 d1 join deck1 d2 on d1.card ->> 'id' = d2.card ->> 'id' and d1.pos < d2.pos), 'no card is served twice');

-- Members can't read the log.
select pg_temp.login((select id from ids where name = 'viewer'));
select throws_ok($$ select count(*) from public.impressions $$, '42501', null, 'members cannot read impressions');
reset role;

-- ---------------------------------------------------------------------------
-- Two-sided signals
-- ---------------------------------------------------------------------------
-- Someone who already likes you jumps the queue.
insert into public.swipes (swiper_id, target_id, action)
values ((select id from ids where name = 'fan'), (select id from ids where name = 'viewer'), 'like');
select pg_temp.login((select id from ids where name = 'viewer'));
create temp table deck2 as select e.value as card, e.ordinality as pos from jsonb_array_elements(public.discover_profiles(20, array[(select id from ids where name = 'great')])) with ordinality e;
reset role;
select is((select card ->> 'id' from deck2 order by pos limit 1), (select id::text from ids where name = 'fan'), 'someone who already likes you ranks first');

select ok(
  private.rank_points(70, false, false, now(), 0.4, 0.5, 0, false) > private.rank_points(70, false, false, now(), 0.4, 0.5, 40, false),
  'a backlog of unanswered likes lowers rank (capacity)'
);
select is(
  private.rank_points(70, true, false, now(), 0.4, 0.5, 40, false) - private.rank_points(70, true, false, now(), 0.4, 0.5, 0, false),
  0::numeric, 'no capacity penalty when they already like you'
);
select ok(
  private.rank_points(70, false, false, now(), 0.7, 0.5, 0, false) > private.rank_points(70, false, false, now(), 0.15, 0.5, 0, false),
  'people who like more often rank higher (more likely to like you back)'
);
select ok(
  private.rank_points(70, false, false, now(), 0.4, 0.9, 0, false) > private.rank_points(70, false, false, now(), 0.4, 0.1, 0, false),
  'people who message their matches rank higher'
);
select ok(
  private.rank_points(60, false, false, now(), 0.4, 0.5, 0, true) > private.rank_points(60, false, false, now(), 0.4, 0.5, 0, false),
  'new members get a cold-start lift'
);
select ok(
  private.rank_points(60, false, true, now(), 0.4, 0.5, 0, false) > private.rank_points(60, true, false, now(), 0.4, 0.5, 0, false),
  'a star outranks a like'
);

-- ---------------------------------------------------------------------------
-- Member stats
-- ---------------------------------------------------------------------------
insert into public.swipes (swiper_id, target_id, action)
select (select id from ids where name = 'viewer'), id, 'pass' from ids where name like 'filler-%' limit 8;
select private.refresh_member_stats();
select is(
  (select likes_sent || '/' || passes_sent from private.member_stats where user_id = (select id from ids where name = 'viewer')),
  '0/8', 'stats count likes and passes sent'
);
select is(
  (select like_rate from private.member_stats where user_id = (select id from ids where name = 'viewer')),
  round(2.0 / 13.0, 4), 'like rate is smoothed toward the prior'
);
select is(
  (select pending_inbound from private.member_stats where user_id = (select id from ids where name = 'viewer')),
  1, 'unanswered likes are counted'
);
select ok(
  (select impressions from private.member_stats where user_id = (select id from ids where name = 'great')) >= 1,
  'impressions feed the stats'
);

-- ---------------------------------------------------------------------------
-- Today's picks
-- ---------------------------------------------------------------------------
select pg_temp.login((select id from ids where name = 'viewer'));
create temp table picks1 as select public.get_daily_picks() as p;
create temp table picks2 as select public.get_daily_picks() as p;
reset role;
select is(jsonb_array_length((select p -> 'picks' from picks1)), 3, 'free members get 3 picks');
select is(jsonb_array_length((select p -> 'locked' from picks1)), 3, '...and 3 locked teasers');
select is(
  (select p -> 'picks' -> 0 ->> 'name' from picks1), 'Great', 'the strongest Same Page match is the first pick'
);
select ok(
  (select bool_and(not (x ? 'name') and not (x ? 'id') and not (x ? 'photos')) from picks1, jsonb_array_elements(p -> 'locked') x),
  'locked picks never reveal who they are'
);
select is((select p -> 'picks' from picks2), (select p -> 'picks' from picks1), 'picks are fixed for the day');
select is(
  (select count(*)::integer from public.daily_picks where user_id = (select id from ids where name = 'viewer')),
  10, 'ten picks are stored once per day (enough for any tier)'
);
select is(
  (select count(*)::integer from public.impressions where viewer_id = (select id from ids where name = 'viewer') and source = 'picks'),
  3, 'only unlocked picks count as impressions'
);

-- Plus unlocks all six.
insert into public.subscriptions (user_id, stripe_customer_id, stripe_subscription_id, status, plan, current_period_end)
values ((select id from ids where name = 'viewer'), 'cus_picks', 'sub_picks', 'active', 'premium_monthly', now() + interval '30 days');
select pg_temp.login((select id from ids where name = 'viewer'));
create temp table picks3 as select public.get_daily_picks() as p;
reset role;
select is(jsonb_array_length((select p -> 'picks' from picks3)), 6, 'Plus members see all 6 picks');
select is(jsonb_array_length((select p -> 'locked' from picks3)), 4, '...and see 4 more teased for Select');

-- Select unlocks all ten.
update public.subscriptions set plan = 'select_monthly' where user_id = (select id from ids where name = 'viewer');
select pg_temp.login((select id from ids where name = 'viewer'));
create temp table picks3b as select public.get_daily_picks() as p;
reset role;
select is(jsonb_array_length((select p -> 'picks' from picks3b)), 10, 'Select members see all 10 picks');
select is(jsonb_array_length((select p -> 'locked' from picks3b)), 0, '...with nothing locked');
select is((select p ->> 'tier' from picks3b), 'select', '...and know their tier');

-- Liking a pick shows up on the pick.
select pg_temp.login((select id from ids where name = 'viewer'));
select public.swipe((select id from ids where name = 'great'), 'like');
create temp table picks4 as select public.get_daily_picks() as p;
reset role;
select is((select p -> 'picks' -> 0 ->> 'my_swipe' from picks4), 'like', 'picks show what you did with them');

-- Tomorrow's picks don't repeat today's.
update public.daily_picks set day = day - 1 where user_id = (select id from ids where name = 'viewer');
select pg_temp.login((select id from ids where name = 'viewer'));
create temp table picks5 as select public.get_daily_picks() as p;
reset role;
select ok(
  not exists (
    select 1 from picks5, jsonb_array_elements(p -> 'picks') x
    where (x ->> 'id')::uuid in (select target_id from public.daily_picks where user_id = (select id from ids where name = 'viewer') and day < (select (p ->> 'day')::date from picks5))
  ),
  'picks from the last week are not repeated'
);

select * from finish();
rollback;
