-- pgTAP: security invariants and regression tests for the red-team findings (docs/SECURITY.md).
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
    display_name = p_name, birthdate = '1995-05-05', gender = p_gender, show_me = p_show, city_id = 5879400,
    interests = array['coffee','dogs','hiking','live_music'],
    looking_for = 'long_term', kids = 'open', drinking = 'sometimes', smoking = 'never',
    status = 'active', onboarded_at = now() - interval '30 days', pref_age_min = 18, pref_age_max = 60, pref_distance_km = 100
  where id = p_id;
  -- A blur placeholder unique to each member, so a leak of it can be told apart from a coincidence.
  insert into public.photos (user_id, path, thumb_path, blur_data_url, width, height, position, status)
  values (p_id, p_id || '/a.jpg', p_id || '/a_t.jpg', 'data:image/jpeg;base64,' || md5(p_id::text), 1080, 1350, 0, 'approved');
end $$;

update public.app_config set show_demo_profiles = false, free_daily_likes = 25, free_weekly_stars = 1 where id = 1;
-- Only this file's members are in play (others are paused for this transaction, then rolled back).
update public.profiles set status = 'paused' where status = 'active' and not is_demo;

create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated, service_role;
insert into ids values
  ('ann', pg_temp.new_user('sec-ann@test.local')),
  ('ben', pg_temp.new_user('sec-ben@test.local')),
  ('cal', pg_temp.new_user('sec-cal@test.local')),
  ('dan', pg_temp.new_user('sec-dan@test.local')),
  ('eli', pg_temp.new_user('sec-eli@test.local')),
  ('fin', pg_temp.new_user('sec-fin@test.local')),
  ('gil', pg_temp.new_user('sec-gil@test.local')),
  ('hal', pg_temp.new_user('sec-hal@test.local'));
select pg_temp.onboard((select id from ids where name = 'ann'), 'Ann', 'woman', array['man']::public.gender[]);
select pg_temp.onboard(id, initcap(name), 'man', array['woman']::public.gender[]) from ids where name <> 'ann';

create temp table out (k text primary key, v jsonb);
grant all on out to authenticated, service_role;

-- ===========================================================================
-- Invariants: these gate every future migration, not just today's functions
-- ===========================================================================
select is_empty(
  $$ select c.relname::text from pg_class c
     where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and not c.relrowsecurity $$,
  'every table in public has row level security on'
);
select is_empty(
  $$ select p.oid::regprocedure::text from pg_proc p
     where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace) and p.prosecdef
       and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')
       and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e') $$,
  'every security definer function pins its search_path'
);
select is_empty(
  $$ select p.oid::regprocedure::text from pg_proc p
     where p.pronamespace = 'public'::regnamespace and has_function_privilege('anon', p.oid, 'execute')
       and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e') $$,
  'signed-out visitors can call no database function (grant anon explicitly, and add it here, if one ever must be public)'
);
select is_empty(
  $$ select c.relname::text from pg_class c
     where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm')
       and (has_table_privilege('anon', c.oid, 'insert') or has_table_privilege('anon', c.oid, 'update')
            or has_table_privilege('anon', c.oid, 'delete')) $$,
  'signed-out visitors can write no table'
);
select ok(
  not has_schema_privilege('anon', 'private', 'usage') and not has_schema_privilege('authenticated', 'private', 'usage'),
  'the private schema is closed to visitors and members'
);
select is_empty(
  $$ select f::text from unnest(array[
       'public.grant_credits(uuid,text,integer,text)',
       'public.reverse_credits(text)',
       'public.upsert_subscription(uuid,text,text,text,text,text,integer,text,text,integer,timestamptz,boolean,timestamptz)',
       'public.claim_subscription_event(text,timestamptz)',
       'public.record_stripe_event(text,text)',
       'public.forget_stripe_event(text)',
       'public.set_stripe_customer(uuid,text)',
       'public.user_for_stripe_customer(text)',
       'public.register_photo(uuid,text,text,text,integer,integer,public.photo_status)',
       'public.submit_verification(uuid,uuid,text)',
       'public.claim_push_notifications(integer)',
       'public.finish_push_notification(uuid,text)',
       'public.record_push_delivery(text,boolean,boolean)',
       'public.claim_email_notifications(integer)',
       'public.finish_email_notification(uuid,text)',
       'public.set_email_preference(uuid,text,boolean)',
       'public.rate_limit_hit(text,integer,integer)',
       'public.is_premium(uuid)',
       'public.member_tier(uuid)'
     ]::regprocedure[]) f
     where has_function_privilege('authenticated', f, 'execute') or has_function_privilege('anon', f, 'execute')
        or not has_function_privilege('service_role', f, 'execute') $$,
  'server-only functions (billing, credits, uploads, delivery, rate limits) are callable by the service role alone'
);
select is_empty(
  $$ select c.relname::text from pg_publication_tables t
     join pg_class c on c.relname = t.tablename and c.relnamespace = t.schemaname::regnamespace
     where t.pubname = 'supabase_realtime' and not c.relrowsecurity $$,
  'any table streamed over realtime is filtered by row level security'
);
select is_empty(
  $$ select policyname::text from pg_policies where schemaname = 'realtime' and 'anon' = any (roles) $$,
  'realtime channels have no policy for signed-out visitors'
);

-- Every admin_* function refuses a member before doing anything (called with nulls for every argument).
create temp table admin_gate (fn text primary key, outcome text);
grant all on admin_gate to authenticated;
select pg_temp.login((select id from ids where name = 'ann'));
do $$
declare
  r record;
  v_args text;
begin
  for r in
    select p.oid, p.proname, p.proargtypes
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname like 'admin\_%'
      and has_function_privilege(p.oid, 'execute')
  loop
    select string_agg(format('null::%s', t::regtype), ', ' order by o) into v_args
    from unnest(r.proargtypes::oid[]) with ordinality as a(t, o);
    begin
      execute format('select public.%I(%s)', r.proname, coalesce(v_args, ''));
      insert into admin_gate values (r.oid::regprocedure::text, 'ran');
    exception
      when insufficient_privilege then
        insert into admin_gate values (r.oid::regprocedure::text, 'denied');
      when others then
        insert into admin_gate values (r.oid::regprocedure::text, sqlstate || ' ' || sqlerrm);
    end;
  end loop;
end $$;
reset role;
select is_empty($$ select fn || ': ' || outcome from admin_gate where outcome <> 'denied' $$, 'every admin_* function refuses members first');
select cmp_ok((select count(*)::integer from admin_gate), '>=', 15, '...and the check reached the admin functions');

-- ===========================================================================
-- No escalation through the member's own profile row
-- ===========================================================================
select pg_temp.login((select id from ids where name = 'ann'));
select throws_ok(format('update public.profiles set %I = %I where id = auth.uid()', col, col), '42501', null,
                 format('members cannot write profiles.%s', col))
from unnest(array[
  'role', 'status', 'status_reason', 'suspended_until', 'hidden_pending_review', 'verified_at', 'premium_comp_until',
  'boost_ends_at', 'birthdate', 'is_demo', 'onboarded_at', 'location', 'city_id', 'gender', 'last_active_at'
]) col;
select throws_ok($$ insert into public.profiles (id) values (gen_random_uuid()) $$, '42501', null, 'members cannot create profiles');
select throws_ok($$ delete from public.profiles where id = auth.uid() $$, '42501', null, 'members cannot delete profile rows directly');
update public.profiles set display_name = 'Mallory' where id = (select id from ids where name = 'ben');
select is((select count(*)::integer from public.profiles where id <> auth.uid()), 0, 'members read no one else''s profile row');
select throws_ok($$ select email from auth.users $$, '42501', null, 'members cannot read auth users (no email lookup)');
reset role;
select is((select display_name from public.profiles where id = (select id from ids where name = 'ben')), 'Ben',
          'members cannot edit someone else''s profile');

-- ===========================================================================
-- Money: no self-granted credits, perks or subscriptions; no reading others' ledgers
-- ===========================================================================
select pg_temp.login((select id from ids where name = 'ann'));
select throws_ok($$ insert into public.credit_ledger (user_id, kind, delta, reason, ref) values (auth.uid(), 'boost', 9, 'purchase', 'cs_x') $$,
                 '42501', null, 'members cannot write the credit ledger');
select throws_ok($$ select public.grant_credits(auth.uid(), 'star', 50, 'cs_forged') $$, '42501', null, 'members cannot grant credits');
select throws_ok($$ select public.admin_grant_credits(auth.uid(), 'star', 50) $$, '42501', null, 'members cannot use the admin credit grant');
select throws_ok($$ select public.admin_grant_premium(auth.uid(), 365) $$, '42501', null, 'members cannot comp themselves');
select throws_ok($$ insert into public.subscriptions (user_id, status, plan) values (auth.uid(), 'active', 'select_monthly') $$,
                 '42501', null, 'members cannot write a subscription');
select throws_ok($$ update public.subscriptions set status = 'active' where user_id = auth.uid() $$, '42501', null, 'members cannot edit a subscription');
select throws_ok($$ insert into public.boosts (user_id, ends_at) values (auth.uid(), now() + interval '1 day') $$, '42501', null, 'members cannot start a boost directly');
select throws_ok($$ insert into public.swipes (swiper_id, target_id, action) values (auth.uid(), (select id from ids where name = 'ben'), 'like') $$,
                 '42501', null, 'swipes only go through swipe()');
select throws_ok($$ insert into public.matches (user_a, user_b) values (auth.uid(), (select id from ids where name = 'ben')) $$,
                 '42501', null, 'members cannot create matches');
select throws_ok($$ select * from public.verifications $$, '42501', null, 'members cannot read verification rows (selfie paths)');
select throws_ok($$ select * from public.impressions $$, '42501', null, 'members cannot read ranking impressions');
select throws_ok($$ select * from public.daily_picks $$, '42501', null, 'members cannot read who was picked for whom');
reset role;

set local role service_role;
select public.grant_credits((select id from ids where name = 'ben'), 'star', 3, 'cs_sec_ben');
select public.grant_credits((select id from ids where name = 'ann'), 'star', 1, 'cs_sec_ann');
reset role;
select pg_temp.login((select id from ids where name = 'ann'));
select is((select count(*)::integer from public.credit_ledger where user_id = (select id from ids where name = 'ben')), 0,
          'members cannot read someone else''s ledger');
-- Credits never go below zero: one weekly star, one bought star, then the limit.
select is(public.swipe((select id from ids where name = 'ben'), 'superlike') ->> 'status', 'ok', 'the weekly star is used first');
select is(public.swipe((select id from ids where name = 'cal'), 'superlike') ->> 'status', 'ok', '...then the bought star');
select is(public.swipe((select id from ids where name = 'dan'), 'superlike') ->> 'status', 'limit_reached', '...then nothing');
reset role;
select is((select sum(delta)::integer from public.credit_ledger where user_id = (select id from ids where name = 'ann') and kind = 'star'), 0,
          'the star balance ends at zero, not below');
-- SEC-01: parallel swipes from one member are serialized (the race itself is exercised in e2e/security.spec.ts).
select ok(
  (select prosrc from pg_proc where oid = 'public.swipe(uuid,public.swipe_action,text,uuid,text)'::regprocedure)
    ~ $re$pg_advisory_xact_lock\(hashtextextended\('swipes:' \|\| v_me\.id::text, 0\)\)$re$,
  'swipe() takes the per-member lock before counting likes and stars'
);
delete from public.swipes where swiper_id = (select id from ids where name = 'ann');

-- ===========================================================================
-- SEC-02: locked "likes you" and picks teasers reveal nothing about the person
-- ===========================================================================
select pg_temp.login((select id from ids where name = 'ben'));
select public.swipe((select id from ids where name = 'ann'), 'like');
reset role;
select pg_temp.login((select id from ids where name = 'cal'));
select public.swipe((select id from ids where name = 'ann'), 'like');
reset role;

select pg_temp.login((select id from ids where name = 'ann'));
insert into out values ('likes1', public.get_likes_received(20)), ('likes2', public.get_likes_received(20));
insert into out values ('picks', public.get_daily_picks());
reset role;
select is((select v ->> 'premium' from out where k = 'likes1'), 'false', 'Ann is a free member');
select is(jsonb_array_length((select v -> 'items' from out where k = 'likes1')), 2, 'she sees two likes...');
select ok(
  (select bool_and((i ->> 'locked')::boolean) from out, jsonb_array_elements(v -> 'items') i where k = 'likes1'),
  '...both locked'
);
select is_empty(
  $$ select key from out, jsonb_array_elements(v -> 'items') i, jsonb_object_keys(i) key
     where k = 'likes1' and key not in ('locked', 'action', 'created_at', 'blur') $$,
  'a locked like carries only when it happened and a placeholder'
);
select ok(
  (select bool_and(i ->> 'blur' like 'data:image/svg+xml;base64,%') from out, jsonb_array_elements(v -> 'items') i where k = 'likes1'),
  'locked likes show a generated gradient'
);
select is_empty(
  $$ select i ->> 'blur' from out, jsonb_array_elements(v -> 'items') i
     where k in ('likes1', 'likes2') and i ->> 'blur' in (select blur_data_url from public.photos) $$,
  'no locked like matches any member''s photo placeholder'
);
select isnt(
  (select v -> 'items' -> 0 ->> 'blur' from out where k = 'likes1'),
  (select v -> 'items' -> 0 ->> 'blur' from out where k = 'likes2'),
  'teasers change on every load, so they cannot be matched across requests'
);
select cmp_ok(jsonb_array_length((select v -> 'locked' from out where k = 'picks')), '>', 0, 'free members get locked pick teasers');
select is_empty(
  $$ select key from out, jsonb_array_elements(v -> 'locked') l, jsonb_object_keys(l) key
     where k = 'picks' and key not in ('position', 'score', 'blur') $$,
  'a locked pick carries only its position, score and a placeholder'
);
select is_empty(
  $$ select l ->> 'blur' from out, jsonb_array_elements(v -> 'locked') l
     where k = 'picks' and (l ->> 'blur' in (select blur_data_url from public.photos) or l ->> 'blur' not like 'data:image/svg+xml;base64,%') $$,
  'no locked pick matches any member''s photo placeholder'
);

-- ===========================================================================
-- What members can see about each other
-- ===========================================================================
-- Ann likes Ben back: a match. Ben has a subscription and a selfie on file.
select pg_temp.login((select id from ids where name = 'ann'));
insert into out values ('match', public.swipe((select id from ids where name = 'ben'), 'like'));
reset role;
select is((select v ->> 'status' from out where k = 'match'), 'match', 'Ann and Ben match');
insert into public.subscriptions (user_id, stripe_customer_id, stripe_subscription_id, status, plan, current_period_end)
values ((select id from ids where name = 'ben'), 'cus_secben', 'sub_secben', 'active', 'select_monthly', now() + interval '30 days');
insert into public.verifications (user_id, pose, status, selfie_path, submitted_at)
values ((select id from ids where name = 'ben'), 'thumbs_up', 'pending', (select id from ids where name = 'ben') || '/selfie-secben.jpg', now());

select pg_temp.login((select id from ids where name = 'ann'));
insert into out values
  ('deck', public.discover_profiles(20, '{}')),
  ('profile', public.get_profile((select id from ids where name = 'ben'))),
  ('matches', public.get_matches()),
  ('thread', public.get_match(((select v ->> 'match_id' from out where k = 'match'))::uuid)),
  ('notifications', public.get_notifications(50));
reset role;
select cmp_ok(jsonb_array_length((select v from out where k = 'deck')), '>', 0, 'Ann''s deck has people in it');
select is_empty(
  $$ select distinct k || ': ' || key
     from out,
       lateral jsonb_path_query(v, 'strict $.**') node,
       lateral jsonb_object_keys(case when jsonb_typeof(node) = 'object' then node else '{}' end) key
     where k in ('deck', 'profile', 'matches', 'thread', 'notifications', 'likes1', 'picks')
       and lower(key) in ('email', 'birthdate', 'birthday', 'dob', 'location', 'lat', 'lng', 'latitude', 'longitude',
                          'coordinates', 'stripe_customer_id', 'stripe_subscription_id', 'customer', 'selfie_path',
                          'role', 'status_reason', 'suspended_until', 'hidden_pending_review', 'premium_comp_until',
                          'reviewed_by', 'resolution_note', 'evidence', 'risk', 'risk_score', 'phone', 'ip',
                          'last_active_at', 'is_demo') $$,
  'cards, profiles, matches, threads, notifications and teasers carry no private fields'
);
select is_empty(
  $$ select k from out
     where k in ('deck', 'profile', 'matches', 'thread', 'notifications', 'likes1', 'picks')
       and (v::text like '%@test.local%' or v::text like '%1995-05-05%' or v::text like '%cus_secben%'
            or v::text like '%sub_secben%' or v::text like '%selfie-secben%' or v::text ~ 'POINT|0101000020') $$,
  '...and no email, birthdate, location, Stripe id or selfie path anywhere in their values'
);

-- ===========================================================================
-- Storage: selfies are server-only, review photos owner-only, chat media participants-only
-- ===========================================================================
insert into storage.objects (bucket_id, name, owner) values
  ('verification', (select id from ids where name = 'ben') || '/selfie-secben.jpg', (select id from ids where name = 'ben')),
  ('verification', (select id from ids where name = 'ann') || '/selfie-secann.jpg', (select id from ids where name = 'ann')),
  ('photo-review', (select id from ids where name = 'ben') || '/pending.jpg', null),
  ('photo-review', (select id from ids where name = 'ann') || '/pending.jpg', null),
  ('chat-media', ((select v ->> 'match_id' from out where k = 'match')) || '/pic.jpg', null);

select pg_temp.login((select id from ids where name = 'ann'));
select is((select count(*)::integer from storage.objects where bucket_id = 'verification'), 0,
          'members cannot see any verification selfie, not even their own');
select is((select count(*)::integer from storage.objects where bucket_id = 'photo-review'), 1, 'members see only their own photos under review');
select is((select count(*)::integer from storage.objects where bucket_id = 'chat-media'), 1, 'participants see their chat''s photos');
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('photos', auth.uid() || '/direct.jpg') $$,
  '42501', null, 'members cannot upload straight to public photos (uploads go through the server)'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('verification', auth.uid() || '/swap.jpg') $$,
  '42501', null, 'members cannot write to the verification bucket'
);
update storage.objects set name = name || '.x' where bucket_id = 'chat-media';
select throws_ok($$ delete from storage.objects where bucket_id = 'chat-media' $$, '42501', null, 'members cannot delete stored files directly');
reset role;
select is((select count(*)::integer from storage.objects where bucket_id = 'chat-media' and name like '%/pic.jpg'), 1,
          'members cannot rename or delete chat media');
select pg_temp.login((select id from ids where name = 'cal'));
select is((select count(*)::integer from storage.objects where bucket_id = 'chat-media'), 0, 'outsiders see no chat photos');
reset role;

-- ===========================================================================
-- Realtime: private topics, members listen to their own and publish only typing
-- ===========================================================================
select pg_temp.login((select id from ids where name = 'ann'));
select ok(public.realtime_topic_allowed('user:' || auth.uid(), false), 'members can listen to their own channel');
select ok(not public.realtime_topic_allowed('user:' || auth.uid(), true), '...but not publish fake notifications on it');
select ok(not public.realtime_topic_allowed('user:' || (select id from ids where name = 'ben'), false), 'members cannot listen to someone else''s channel');
select ok(public.realtime_topic_allowed('chat:' || (select v ->> 'match_id' from out where k = 'match'), false), 'participants can listen to their chat');
select ok(not public.realtime_topic_allowed('chat:' || (select v ->> 'match_id' from out where k = 'match'), true), '...but not forge messages on it');
select ok(public.realtime_topic_allowed('typing:' || (select v ->> 'match_id' from out where k = 'match'), true), 'participants can send typing');
select ok(not public.realtime_topic_allowed('anything', false), 'unknown topics are closed');
reset role;
select pg_temp.login((select id from ids where name = 'cal'));
select ok(not public.realtime_topic_allowed('chat:' || (select v ->> 'match_id' from out where k = 'match'), false), 'outsiders cannot listen to a chat');
select ok(not public.realtime_topic_allowed('typing:' || (select v ->> 'match_id' from out where k = 'match'), true), '...or type into it');
reset role;

-- ===========================================================================
-- SEC-04: reporters see their report's status, never the moderator's notes; nobody sees photo reviewers
-- ===========================================================================
select pg_temp.login((select id from ids where name = 'eli'));
select public.report_user((select id from ids where name = 'fin'), 'spam_scam', 'Asked for gift cards');
reset role;
update public.reports set status = 'actioned', action_taken = 'ban', resolution_note = 'internal: matches ring 42',
  reviewed_by = (select id from ids where name = 'hal'), reviewed_at = now()
where reporter_id = (select id from ids where name = 'eli');
update public.photos set reviewed_by = (select id from ids where name = 'hal'), reviewed_at = now()
where user_id = (select id from ids where name = 'fin');

select pg_temp.login((select id from ids where name = 'eli'));
select is((select status::text from public.reports where reporter_id = auth.uid()), 'actioned', 'reporters can follow their report''s status');
select throws_ok($$ select resolution_note from public.reports $$, '42501', null, 'reporters cannot read the moderator''s note');
select throws_ok($$ select reviewed_by from public.reports $$, '42501', null, '...or who reviewed it');
select throws_ok($$ select * from public.reports $$, '42501', null, '...or the evidence and outcome columns');
select throws_ok($$ select reviewed_by from public.photos $$, '42501', null, 'members cannot see which moderator reviewed a photo');
select is((select count(*)::integer from public.photos where user_id = auth.uid()), 1, 'members still read their own photos');
reset role;

-- ===========================================================================
-- SEC-03: discovery can't be scraped
-- ===========================================================================
select pg_temp.login((select id from ids where name = 'gil'));
create temp table decks (n integer);
grant all on decks to authenticated;
insert into decks select jsonb_array_length(public.discover_profiles(20, '{}')) from generate_series(1, 30);
select throws_ok($$ select public.discover_profiles(20, '{}') $$, 'P0001', 'rate_limited', 'the 31st deck in a minute is refused');
reset role;
select is((select count(*)::integer from decks), 30, 'the first 30 decks a minute are served');

select pg_temp.login((select id from ids where name = 'dan'));
select is(jsonb_array_length(public.discover_profiles(20, '{}')), 1, 'Dan''s deck has Ann in it');
reset role;
insert into public.impressions (viewer_id, target_id, source, position, shown_at)
select (select id from ids where name = 'dan'), (select id from ids where name = 'ann'), 'deck', 1, now() - interval '1 hour'
from generate_series(1, 3000);
select pg_temp.login((select id from ids where name = 'dan'));
select is(public.discover_profiles(20, '{}'), '[]'::jsonb, 'after 3,000 cards in a day the deck is empty');
reset role;
-- Only the first 1,000 excluded ids count: Ann, excluded at position 1,501, is still served.
select pg_temp.login((select id from ids where name = 'eli'));
select is(
  jsonb_array_length(public.discover_profiles(
    5, array(select gen_random_uuid() from generate_series(1, 1500)) || (select id from ids where name = 'ann')
  )),
  1,
  'exclude lists are capped at 1,000 ids'
);
reset role;

-- ===========================================================================
-- SEC-05: Stripe subscription events apply in order; ended subscriptions stay ended
-- ===========================================================================
select pg_temp.login((select id from ids where name = 'hal'));
select throws_ok($$ select public.claim_subscription_event('sub_x', now()) $$, '42501', null, 'members cannot claim webhook events');
reset role;

set local role service_role;
select ok(public.claim_subscription_event('sub_sec_1', '2026-12-01 10:00:00+00'), 'the first event for a subscription applies');
select ok(not public.claim_subscription_event('sub_sec_1', '2026-12-01 09:59:59+00'), 'an older event that arrives late is skipped');
select ok(public.claim_subscription_event('sub_sec_1', '2026-12-01 10:00:00+00'), 'a retry of the newest event (or a same-second one) applies');
select ok(public.claim_subscription_event('sub_sec_1', '2026-12-01 10:00:05+00'), 'newer events apply');
select throws_ok($$ select public.claim_subscription_event(null, now()) $$, 'P0001', 'invalid_event', 'events need a subscription');

select public.upsert_subscription((select id from ids where name = 'hal'), 'cus_sechal', 'sub_sechal_1', 'active', 'price_1', 'premium_monthly',
  1999, 'usd', 'month', 1, now() + interval '30 days', false, null);
select ok(public.is_premium((select id from ids where name = 'hal')), 'Hal subscribes');
select public.upsert_subscription((select id from ids where name = 'hal'), 'cus_sechal', 'sub_sechal_1', 'canceled', 'price_1', 'premium_monthly',
  1999, 'usd', 'month', 1, now() + interval '30 days', false, now());
select ok(not public.is_premium((select id from ids where name = 'hal')), 'Hal cancels');
select public.upsert_subscription((select id from ids where name = 'hal'), 'cus_sechal', 'sub_sechal_1', 'active', 'price_1', 'premium_monthly',
  1999, 'usd', 'month', 1, now() + interval '30 days', false, null);
select ok(not public.is_premium((select id from ids where name = 'hal')), 'a late "active" for the canceled subscription does not revive it');
select public.upsert_subscription((select id from ids where name = 'hal'), 'cus_sechal', 'sub_sechal_2', 'active', 'price_2', 'select_monthly',
  2999, 'usd', 'month', 1, now() + interval '30 days', false, null);
select is(public.member_tier((select id from ids where name = 'hal')), 'select', 'a new subscription after canceling works');
select public.upsert_subscription((select id from ids where name = 'hal'), 'cus_sechal', 'sub_sechal_1', 'canceled', 'price_1', 'premium_monthly',
  1999, 'usd', 'month', 1, now() + interval '30 days', false, now());
select is(public.member_tier((select id from ids where name = 'hal')), 'select', 'news about the old subscription does not overwrite the live one');
select public.upsert_subscription((select id from ids where name = 'hal'), 'cus_sechal', 'sub_sechal_2', 'past_due', 'price_2', 'select_monthly',
  2999, 'usd', 'month', 1, now() + interval '30 days', false, null);
select is((select status from public.subscriptions where user_id = (select id from ids where name = 'hal')), 'past_due', 'the live subscription still updates');

-- Webhook replay: each Stripe event id is handled once.
select ok(public.record_stripe_event('evt_sec_1', 'checkout.session.completed'), 'a new Stripe event is recorded');
select ok(not public.record_stripe_event('evt_sec_1', 'checkout.session.completed'), 'a replayed Stripe event is refused');
-- Pack grants are keyed on the Checkout session: granting the same one twice credits once.
select public.grant_credits((select id from ids where name = 'hal'), 'boost', 3, 'cs_sec_pack');
select public.grant_credits((select id from ids where name = 'hal'), 'boost', 3, 'cs_sec_pack');
reset role;
select is((select sum(delta)::integer from public.credit_ledger where user_id = (select id from ids where name = 'hal') and kind = 'boost'), 3,
          'a pack is credited once per Checkout session');

select * from finish();
rollback;
