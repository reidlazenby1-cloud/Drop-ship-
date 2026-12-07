-- pgTAP: core trust & safety and matching rules. Run with `npm run test:db` (supabase test db).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select * from no_plan();

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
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

-- Fully onboard a member as postgres (bypassing the UI) for discovery tests.
create or replace function pg_temp.onboard(
  p_id uuid, p_name text, p_gender public.gender, p_show public.gender[], p_city integer,
  p_goal public.relationship_goal default 'long_term_open', p_kids public.kids_plan default 'open',
  p_drinking public.habit default 'often', p_smoking public.habit default 'never'
)
returns void language plpgsql as $$
begin
  update public.profiles set
    display_name = p_name, birthdate = coalesce(birthdate, '1995-05-05'), gender = p_gender, show_me = p_show, city_id = p_city,
    interests = array['coffee','dogs','hiking','live_music'],
    looking_for = p_goal, kids = p_kids, drinking = p_drinking, smoking = p_smoking,
    status = 'active', onboarded_at = now(), pref_age_min = 18, pref_age_max = 60, pref_distance_km = 100
  where id = p_id;
  insert into public.photos (user_id, path, thumb_path, blur_data_url, width, height, position, status)
  values (p_id, p_id || '/a.jpg', p_id || '/a_t.jpg', 'data:image/jpeg;base64,AAAA', 1080, 1350, 0, 'approved');
  insert into public.profile_prompts (user_id, position, prompt_id, answer) values
    (p_id, 0, 'typical_sunday', 'Farmers market, a long walk and tacos'),
    (p_id, 1, 'first_date', 'Coffee that turns into dinner'),
    (p_id, 2, 'food_take', 'Brisket over everything');
end $$;

-- Austin, TX and Houston, TX (GeoNames ids)
select ok(exists (select 1 from public.cities where id = 4671654), 'Austin is in the city table');

-- ---------------------------------------------------------------------------
-- Signup: 18+ gate, banned identities, profile creation
-- ---------------------------------------------------------------------------
select throws_ok(
  $$ select pg_temp.new_user('kid@test.local', jsonb_build_object('birthdate', (current_date - interval '17 years')::date)) $$,
  'P0001', 'underage', 'email signup with an under-18 DOB is rejected by the database'
);

-- Decks are checked against a known set of people: members already in the database (e2e runs leave
-- hundreds in Austin) are paused for this transaction only, so they can't push the test members out of
-- the top 50. Rolled back with everything else.
update public.profiles set status = 'paused' where status = 'active' and not is_demo;

create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated;
insert into ids values
  ('ana', pg_temp.new_user('ana@test.local', '{"birthdate":"1996-02-10","given_name":"Ana"}')),
  ('ben', pg_temp.new_user('ben@test.local', '{"birthdate":"1994-07-01","full_name":"Ben Carter"}')),
  ('cal', pg_temp.new_user('cal@test.local', '{"birthdate":"1993-01-20"}')),
  ('dee', pg_temp.new_user('dee@test.local', '{"birthdate":"1997-03-03"}')),
  ('eve', pg_temp.new_user('eve@test.local', '{}')),
  ('admin', pg_temp.new_user('admin@test.local', '{"birthdate":"1990-01-01"}'));

select is((select display_name from public.profiles where id = (select id from ids where name = 'ben')), 'Ben', 'first name is taken from OAuth metadata');
select is((select birthdate from public.profiles where id = (select id from ids where name = 'ana')), '1996-02-10'::date, 'DOB from signup metadata is stored');
select is((select status from public.profiles where id = (select id from ids where name = 'eve')), 'onboarding'::public.profile_status, 'new profiles start in onboarding');

insert into private.banned_emails (email_hash, reason) values (encode(extensions.digest('banned@test.local', 'sha256'), 'hex'), 'test');
select throws_ok($$ select pg_temp.new_user('Banned@Test.local') $$, 'P0001', 'signup_blocked', 'banned emails cannot sign up again (case-insensitive)');

-- ---------------------------------------------------------------------------
-- DOB is locked once set; underage self-report closes the account
-- ---------------------------------------------------------------------------
select pg_temp.login((select id from ids where name = 'ana'));
select throws_ok($$ select public.set_birthdate('1990-01-01') $$, 'P0001', 'birthdate_locked', 'DOB cannot be changed after it is set');
select throws_ok($$ update public.profiles set role = 'admin' where id = (select id from ids where name = 'ana') $$, '42501', null, 'members cannot grant themselves admin');
select throws_ok($$ update public.profiles set status = 'active' where id = (select id from ids where name = 'ana') $$, '42501', null, 'members cannot change their own status');
select throws_ok($$ update public.profiles set birthdate = '1980-01-01' where id = (select id from ids where name = 'ana') $$, '42501', null, 'members cannot write DOB directly');
reset role;

select pg_temp.login((select id from ids where name = 'eve'));
select is(public.set_birthdate((current_date - interval '16 years')::date), 'underage', 'under-18 DOB in onboarding returns underage');
reset role;
select is((select status from public.profiles where id = (select id from ids where name = 'eve')), 'banned'::public.profile_status, 'underage account is closed');
select ok(exists (select 1 from private.banned_emails where email_hash = encode(extensions.digest('eve@test.local', 'sha256'), 'hex') and expires_at is not null), 'underage email is blocked until their 18th birthday');

-- ---------------------------------------------------------------------------
-- Onboarding RPCs
-- ---------------------------------------------------------------------------
select pg_temp.login((select id from ids where name = 'ana'));
select lives_ok($$ select public.save_identity('woman', null, array['man','woman']::public.gender[]) $$, 'identity saves');
select is(public.set_location(4671654), 'Austin, TX', 'city is stored as a label, location from the centroid');
select throws_ok($$ select public.set_prompts('[{"prompt_id":"typical_sunday","answer":"x"}]') $$, 'P0001', 'prompts_need_three', 'exactly three prompts are required');
select throws_ok(
  $$ select public.set_prompts('[{"prompt_id":"typical_sunday","answer":"DM me at insta.com/ana"},{"prompt_id":"proud_of","answer":"My garden"},{"prompt_id":"bucket_list","answer":"Iceland"}]') $$,
  'P0001', 'profile_contact_info', 'links are not allowed in prompts'
);
select throws_ok(
  $$ select public.set_prompts('[{"prompt_id":"typical_sunday","answer":"call 512-555-0199"},{"prompt_id":"proud_of","answer":"My garden"},{"prompt_id":"bucket_list","answer":"Iceland"}]') $$,
  'P0001', 'profile_contact_info', 'phone numbers are not allowed in prompts'
);
select throws_ok(
  $$ select public.set_prompts('[{"prompt_id":"not_a_prompt","answer":"Hello there"},{"prompt_id":"proud_of","answer":"My garden"},{"prompt_id":"bucket_list","answer":"Iceland"}]') $$,
  'P0001', 'prompt_not_found', 'unknown prompts are rejected'
);
select lives_ok(
  $$ select public.set_prompts('[{"prompt_id":"typical_sunday","answer":"Farmers market, a long walk and tacos"},{"prompt_id":"proud_of","answer":"I''m 5''11, 29 and I have run 3 marathons since 2019"},{"prompt_id":"bucket_list","answer":"Seeing the northern lights from a hot tub"}]') $$,
  'valid prompts save (everyday numbers are not mistaken for phone numbers)'
);
select ok(cardinality((select prompt_terms from public.profiles where id = (select id from ids where name = 'ana'))) > 3, 'prompt terms are derived for scoring');
select throws_ok($$ select public.set_interests(array['coffee']) $$, 'P0001', 'interests_min', 'at least three interests');
select lives_ok($$ select public.set_interests(array['coffee','dogs','hiking','nope_not_real']) $$, 'unknown interests are dropped, three valid ones save');
select is((public.get_onboarding_state() ->> 'intentions')::boolean, false, 'the intentions step starts incomplete');
select throws_ok($$ select public.set_intentions(null) $$, 'P0001', 'looking_for_required', 'what you are looking for is required');
select lives_ok($$ select public.set_intentions('long_term') $$, 'lifestyle answers are optional');
select is((public.get_onboarding_state() ->> 'intentions')::boolean, true, 'the intentions step is done once looking_for is set');
select lives_ok($$ select public.set_intentions('long_term', 'want', 'sometimes', 'never') $$, 'intentions save with lifestyle basics');
select throws_ok(
  $$ update public.profiles set looking_for = 'short_term' where id = (select id from ids where name = 'ana') $$,
  '42501', null, 'intentions can only be written through set_intentions'
);
select throws_ok($$ select public.complete_onboarding() $$, 'P0001', 'onboarding_incomplete', 'cannot finish onboarding without photos');
reset role;
select is(
  (select looking_for::text || '/' || kids::text || '/' || drinking::text || '/' || smoking::text from public.profiles where id = (select id from ids where name = 'ana')),
  'long_term/want/sometimes/never', 'intentions and lifestyle answers are stored'
);

insert into public.photos (user_id, path, thumb_path, blur_data_url, width, height, position, status)
select (select id from ids where name = 'ana'), (select id from ids where name = 'ana') || '/' || g || '.jpg', (select id from ids where name = 'ana') || '/' || g || '_t.jpg', 'data:,', 1080, 1350, g, 'approved'
from generate_series(0, 2) g;

select pg_temp.login((select id from ids where name = 'ana'));
select is(public.complete_onboarding(), 'active', 'onboarding completes once every step is done');
reset role;

-- ---------------------------------------------------------------------------
-- Discovery + visibility
-- ---------------------------------------------------------------------------
select pg_temp.onboard((select id from ids where name = 'ben'), 'Ben', 'man', array['woman']::public.gender[], 4671654);
select pg_temp.onboard((select id from ids where name = 'cal'), 'Cal', 'man', array['man']::public.gender[], 4671654);
select pg_temp.onboard((select id from ids where name = 'dee'), 'Dee', 'woman', array['woman','man']::public.gender[], 4699066, 'long_term', 'want');

select pg_temp.login((select id from ids where name = 'ana'));
select ok(
  (select bool_or((c ->> 'id')::uuid = (select id from ids where name = 'ben')) from jsonb_array_elements(public.discover_profiles(50)) c),
  'Ana (woman seeking men/women) sees Ben (man seeking women)'
);
select ok(
  not coalesce((select bool_or((c ->> 'id')::uuid = (select id from ids where name = 'cal')) from jsonb_array_elements(public.discover_profiles(50)) c), false),
  'Ana does not see Cal (Cal only wants men): preferences are mutual'
);
select ok(
  (select bool_and(not (c ? 'birthdate') and not (c ? 'location') and not (c ? 'email')) from jsonb_array_elements(public.discover_profiles(50)) c),
  'cards never include DOB, coordinates or email'
);
-- Same Page: Ana (long term, wants kids, drinks sometimes, never smokes) vs Ben (long term but open,
-- open to kids, drinks often, never smokes). Goal one step apart = 70. Lifestyle = 0.5 x 0.6 (one of them
-- is flexible on kids) + 0.25 x 0.6 (adjacent drinking) + 0.25 x 1 (same smoking) = 70. Interests: 3 shared
-- out of 3 and 4 = 0.75 + 0.25 x 6/7 = 96. Prompts: one shared prompt (0.4 x 0.5) and at least five shared
-- answer terms (0.6) = 80. Total = 0.4 x 70 + 0.25 x 70 + 0.25 x 96.43 + 0.1 x 80 = 77.6, so 78.
select is(
  (select concat_ws('/', c -> 'score' ->> 'goal', c -> 'score' ->> 'lifestyle', c -> 'score' ->> 'interests', c -> 'score' ->> 'prompts')
   from jsonb_array_elements(public.discover_profiles(50)) c where (c ->> 'id')::uuid = (select id from ids where name = 'ben')),
  '70/70/96/80', 'Same Page scores each part: looking for, lifestyle, interests, prompts'
);
select is(
  (select (c -> 'score' ->> 'total')::int from jsonb_array_elements(public.discover_profiles(50)) c where (c ->> 'id')::uuid = (select id from ids where name = 'ben')),
  78, 'the total is weighted 40/25/25/10'
);
select is(
  (select c -> 'score' -> 'shared_interests' from jsonb_array_elements(public.discover_profiles(50)) c where (c ->> 'id')::uuid = (select id from ids where name = 'ben')),
  '["coffee", "dogs", "hiking"]'::jsonb, 'shared interests are listed for the reasons'
);
select is(
  (select concat_ws('/', c -> 'score' ->> 'same_goal', c -> 'score' ->> 'kids_aligned', c -> 'score' ->> 'same_smoking')
   from jsonb_array_elements(public.discover_profiles(50)) c where (c ->> 'id')::uuid = (select id from ids where name = 'ben')),
  'false/false/true', 'reason flags: different goals, kids not aligned, same smoking habits'
);
select is(
  (select (c ->> 'distance_km')::int from jsonb_array_elements(public.discover_profiles(50)) c where (c ->> 'id')::uuid = (select id from ids where name = 'ben')),
  0, 'same-city distance is reported as 0 (never exact)'
);
select is((select count(*)::int from public.profiles where id <> (select id from ids where name = 'ana')), 0, 'RLS: other members'' profile rows are invisible');
select is((select count(*)::int from public.photos where user_id = (select id from ids where name = 'ben')), 1, 'RLS: approved photos of visible members are readable');

-- Filters: "looking for" is free. Dealbreakers (kids, drinking, smoking) and a minimum match are premium.
update public.profiles set pref_goals = '{short_term}' where id = (select id from ids where name = 'ana');
select ok(
  not coalesce((select bool_or((c ->> 'id')::uuid = (select id from ids where name = 'ben')) from jsonb_array_elements(public.discover_profiles(50)) c), false),
  'the free looking-for filter hides people who want something else'
);
update public.profiles set pref_goals = '{}', pref_kids = '{dont_want}', pref_min_match = 90 where id = (select id from ids where name = 'ana');
select ok(
  (select bool_or((c ->> 'id')::uuid = (select id from ids where name = 'ben')) from jsonb_array_elements(public.discover_profiles(50)) c),
  'premium filters are ignored for free members'
);
reset role;
update public.profiles set premium_comp_until = now() + interval '1 day' where id = (select id from ids where name = 'ana');
select pg_temp.login((select id from ids where name = 'ana'));
update public.profiles set pref_min_match = 0 where id = (select id from ids where name = 'ana');
select ok(
  not coalesce((select bool_or((c ->> 'id')::uuid = (select id from ids where name = 'ben')) from jsonb_array_elements(public.discover_profiles(50)) c), false),
  'premium members can filter out a kids dealbreaker'
);
update public.profiles set pref_kids = '{}', pref_min_match = 90 where id = (select id from ids where name = 'ana');
select ok(
  not coalesce((select bool_or((c ->> 'id')::uuid = (select id from ids where name = 'ben')) from jsonb_array_elements(public.discover_profiles(50)) c), false),
  'a 90% minimum hides a 78% match'
);
update public.profiles set pref_min_match = 75 where id = (select id from ids where name = 'ana');
select ok(
  (select bool_or((c ->> 'id')::uuid = (select id from ids where name = 'ben')) from jsonb_array_elements(public.discover_profiles(50)) c),
  'a 75% minimum keeps a 78% match'
);
update public.profiles set pref_min_match = 0 where id = (select id from ids where name = 'ana');
reset role;
update public.profiles set premium_comp_until = null where id = (select id from ids where name = 'ana');

-- ---------------------------------------------------------------------------
-- Likes, quotas, matching, openers
-- ---------------------------------------------------------------------------
select pg_temp.login((select id from ids where name = 'ben'));
select throws_ok(
  format($$ select public.swipe(%L, 'like', 'check my site meetben.app/hello') $$, (select id from ids where name = 'ana')),
  'P0001', 'first_message_link', 'links are blocked in like comments'
);
select is(
  public.swipe((select id from ids where name = 'ana'), 'like', 'Northern lights from a hot tub is the dream', null, 'bucket_list') ->> 'status',
  'ok', 'a like with a comment on a prompt'
);
reset role;

select pg_temp.login((select id from ids where name = 'ana'));
select is((public.get_likes_received() -> 'items' -> 0 ->> 'locked')::boolean, true, 'free members see a locked (blurred) like');
select ok((public.get_likes_received() -> 'items' -> 0 -> 'profile') is null, 'locked likes do not leak the liker''s profile');
select is(public.swipe((select id from ids where name = 'ben'), 'like') ->> 'status', 'match', 'mutual like creates a match');
select is(
  (select body from public.messages m join public.matches x on x.id = m.match_id where (select id from ids where name = 'ana') in (x.user_a, x.user_b) order by m.created_at limit 1),
  'Northern lights from a hot tub is the dream', 'the like comment became the first message'
);
select is(jsonb_array_length(public.get_matches()), 1, 'match shows in the matches list');

-- Ana replies -> filters lift for Ben, but not before.
select lives_ok(
  $$ select public.send_message((select (m ->> 'match_id')::uuid from jsonb_array_elements(public.get_matches()) m limit 1), 'Right? Iceland or Norway?') $$,
  'Ana can reply'
);
reset role;

select pg_temp.login((select id from ids where name = 'ben'));
select lives_ok(
  $$ select public.send_message((select (m ->> 'match_id')::uuid from jsonb_array_elements(public.get_matches()) m limit 1), 'Norway. This is the cabin I keep looking at: fjordcabins.com/aurora') $$,
  'links are allowed once both people have talked'
);
select throws_ok(
  $$ select public.send_message((select (m ->> 'match_id')::uuid from jsonb_array_elements(public.get_matches()) m limit 1), 'you r3tard') $$,
  'P0001', 'blocked_language', 'slurs are always blocked (leetspeak included)'
);
reset role;

-- A new conversation: openers are filtered until the other person replies.
select pg_temp.login((select id from ids where name = 'dee'));
select is(public.swipe((select id from ids where name = 'ana'), 'superlike') ->> 'status', 'ok', 'Dee superlikes Ana');
reset role;
select pg_temp.login((select id from ids where name = 'ana'));
select is((select count(*)::int from jsonb_array_elements(public.get_likes_received() -> 'items') i where not (i ->> 'locked')::boolean), 1, 'superlikes are revealed even without premium');
select is(public.swipe((select id from ids where name = 'dee'), 'like') ->> 'status', 'match', 'Ana matches with Dee');
select throws_ok(
  format($$ select public.send_message((select id from public.matches where %L in (user_a, user_b) and %L in (user_a, user_b)), 'what the fuck is up') $$,
    (select id from ids where name = 'ana'), (select id from ids where name = 'dee')),
  'P0001', 'first_message_profanity', 'profanity is blocked in openers'
);
reset role;

-- Third parties can't read a conversation.
select pg_temp.login((select id from ids where name = 'cal'));
select is((select count(*)::int from public.messages), 0, 'RLS: non-participants cannot read messages');
select is((select count(*)::int from public.matches), 0, 'RLS: non-participants cannot read matches');
reset role;

-- Free like quota + preference enforcement at swipe time.
insert into ids values ('fin', pg_temp.new_user('fin@test.local', '{"birthdate":"1992-09-09"}'));
select pg_temp.onboard((select id from ids where name = 'fin'), 'Fin', 'man', array['woman']::public.gender[], 4671654);
update public.app_config set free_daily_likes = 1;
select pg_temp.login((select id from ids where name = 'dee'));
select throws_ok(format($$ select public.swipe(%L, 'like') $$, (select id from ids where name = 'cal')), 'P0001', 'profile_unavailable', 'cannot like someone whose preferences exclude you');
select is(public.swipe((select id from ids where name = 'ben'), 'like') ->> 'status', 'ok', 'first like of the day goes through');
select is(public.swipe((select id from ids where name = 'fin'), 'like') ->> 'status', 'limit_reached', 'free like quota is enforced in the database');
select ok((public.get_entitlements() ->> 'likes_left')::int = 0, 'entitlements report zero likes left');
reset role;
update public.app_config set free_daily_likes = 25;
update public.profiles set premium_comp_until = now() + interval '1 day' where id = (select id from ids where name = 'dee');
select pg_temp.login((select id from ids where name = 'dee'));
select is(public.swipe((select id from ids where name = 'fin'), 'like') ->> 'status', 'ok', 'premium members have no daily like cap');
select is(public.rewind_last_swipe() ->> 'status', 'ok', 'premium members can rewind their last swipe');
select is(public.activate_boost() ->> 'status', 'ok', 'premium members can boost');
select is(public.activate_boost() ->> 'status', 'active', 'a second boost while one is running reports active');
reset role;

-- ---------------------------------------------------------------------------
-- Block + report
-- ---------------------------------------------------------------------------
select pg_temp.login((select id from ids where name = 'ana'));
select lives_ok(format($$ select public.report_user(%L, 'harassment', 'test', 'chat') $$, (select id from ids where name = 'ben')), 'Ana reports Ben');
select is(jsonb_array_length(public.get_matches()), 1, 'reporting also blocks and unmatches (only Dee is left)');
select is(public.get_profile((select id from ids where name = 'ben')), null, 'blocked profiles are invisible to the blocker');
reset role;
select pg_temp.login((select id from ids where name = 'ben'));
select is(public.get_profile((select id from ids where name = 'ana')), null, 'and the blocker is invisible to the blocked user');
reset role;

-- ---------------------------------------------------------------------------
-- Admin functions are staff-only
-- ---------------------------------------------------------------------------
select pg_temp.login((select id from ids where name = 'dee'));
select throws_ok($$ select public.admin_metrics(30) $$, '42501', 'forbidden', 'members cannot read admin metrics');
reset role;
update public.profiles set role = 'admin', status = 'active' where id = (select id from ids where name = 'admin');
select pg_temp.login((select id from ids where name = 'admin'));
select ok((public.admin_metrics(30) -> 'totals' ->> 'users')::int >= 4, 'admins can read metrics');
reset role;

select * from finish();
rollback;
