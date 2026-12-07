-- pgTAP: analytics (event log triggers and privacy, client events, experiments, Growth dashboard RPCs).
-- Repeatable read: revenue snapshots are compared before and after the fixtures while other sessions
-- may be writing to the shared database.
begin transaction isolation level repeatable read;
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

-- A member who signed up and (optionally) finished onboarding at fixed times, with N approved photos.
create or replace function pg_temp.member(p_id uuid, p_name text, p_created timestamptz, p_onboarded timestamptz, p_photos integer)
returns void language plpgsql as $$
begin
  update public.profiles set
    display_name = p_name, birthdate = '1995-05-05', gender = 'woman', show_me = array['man']::public.gender[], city_id = 5879400,
    interests = array['coffee','dogs','hiking','live_music'], looking_for = 'long_term',
    status = case when p_onboarded is null then 'onboarding'::public.profile_status else 'active'::public.profile_status end,
    created_at = p_created, onboarded_at = p_onboarded
  where id = p_id;
  insert into public.photos (user_id, path, thumb_path, blur_data_url, width, height, position, status)
  select p_id, p_id || '/' || i || '.jpg', p_id || '/' || i || '_t.jpg', 'data:,', 1080, 1350, i, 'approved'
  from generate_series(0, p_photos - 1) i;
end $$;

create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated, service_role;
insert into ids values
  ('ana', pg_temp.new_user('an-ana@test.local')),
  ('ben', pg_temp.new_user('an-ben@test.local')),
  ('cat', pg_temp.new_user('an-cat@test.local')),
  ('dan', pg_temp.new_user('an-dan@test.local')),
  ('eve', pg_temp.new_user('an-eve@test.local')),
  ('gil', pg_temp.new_user('an-gil@test.local')),
  ('mel', pg_temp.new_user('an-mel@test.local')),
  ('boss', pg_temp.new_user('an-boss@test.local'));

create or replace function pg_temp.uid(p_name text) returns uuid language sql as $$ select id from ids where name = p_name $$;
grant execute on function pg_temp.uid(text) to authenticated, service_role;

create temp table out (k text primary key, v jsonb);
grant all on out to authenticated, service_role;

-- Revenue is partly a snapshot of today; measure it before any fixture subscriptions exist.
update public.profiles set role = 'admin', status = 'active' where id = pg_temp.uid('boss');
select pg_temp.login(pg_temp.uid('boss'));
insert into out values ('rev0', public.admin_growth_revenue('2021-03-01', '2021-03-14'));
reset role;

-- ===========================================================================
-- Fixtures: two weekly cohorts in March 2021, far from anyone else's data.
-- ===========================================================================
select pg_temp.member(pg_temp.uid('ana'), 'Ana', '2021-03-01 10:00+00', '2021-03-01 12:00+00', 4);
select pg_temp.member(pg_temp.uid('ben'), 'Ben', '2021-03-01 11:00+00', '2021-03-01 13:00+00', 2);
select pg_temp.member(pg_temp.uid('cat'), 'Cat', '2021-03-03 08:00+00', '2021-03-03 09:00+00', 4);
select pg_temp.member(pg_temp.uid('dan'), 'Dan', '2021-03-08 07:00+00', '2021-03-08 08:00+00', 3);
select pg_temp.member(pg_temp.uid('eve'), 'Eve', '2021-03-09 09:00+00', null, 0);
select pg_temp.member(pg_temp.uid('gil'), 'Gil', now() - interval '40 days', now() - interval '40 days', 1);
select pg_temp.member(pg_temp.uid('mel'), 'Mel', now() - interval '40 days', now() - interval '40 days', 1);

-- Ben's third photo waits for review, then a moderator approves it.
insert into public.photos (user_id, path, thumb_path, blur_data_url, width, height, position, status)
values (pg_temp.uid('ben'), pg_temp.uid('ben') || '/p.jpg', pg_temp.uid('ben') || '/p_t.jpg', 'data:,', 1080, 1350, 2, 'pending');
update public.photos set status = 'approved', reviewed_at = '2021-03-01 14:00+00' where path = pg_temp.uid('ben') || '/p.jpg';

insert into public.swipes (swiper_id, target_id, action, comment, created_at) values
  (pg_temp.uid('ben'), pg_temp.uid('ana'), 'like', 'Hey there', '2021-03-01 15:00+00'),
  (pg_temp.uid('ana'), pg_temp.uid('ben'), 'like', null, '2021-03-02 09:00+00'),
  (pg_temp.uid('cat'), pg_temp.uid('ana'), 'superlike', null, '2021-03-05 10:00+00'),
  (pg_temp.uid('cat'), pg_temp.uid('dan'), 'like', null, '2021-03-08 09:30+00'),
  (pg_temp.uid('dan'), pg_temp.uid('cat'), 'like', null, '2021-03-08 10:00+00'),
  (pg_temp.uid('dan'), pg_temp.uid('ana'), 'pass', null, '2021-03-09 12:00+00');

insert into public.matches (user_a, user_b, created_at) values
  (least(pg_temp.uid('ana'), pg_temp.uid('ben')), greatest(pg_temp.uid('ana'), pg_temp.uid('ben')), '2021-03-02 09:00+00'),
  (least(pg_temp.uid('cat'), pg_temp.uid('dan')), greatest(pg_temp.uid('cat'), pg_temp.uid('dan')), '2021-03-08 10:00+00');

-- Ana opens, Ben replies, ten messages in all.
insert into public.messages (match_id, sender_id, body, created_at)
select m.id, case when i % 2 = 0 then pg_temp.uid('ana') else pg_temp.uid('ben') end, 'Message ' || i,
       '2021-03-02 10:00+00'::timestamptz + make_interval(hours => i)
from public.matches m, generate_series(0, 9) i
where m.user_a = least(pg_temp.uid('ana'), pg_temp.uid('ben')) and m.user_b = greatest(pg_temp.uid('ana'), pg_temp.uid('ben'));

insert into public.user_activity (user_id, day) values
  (pg_temp.uid('ana'), '2021-03-01'), (pg_temp.uid('ana'), '2021-03-02'), (pg_temp.uid('ana'), '2021-03-08'), (pg_temp.uid('ana'), '2021-03-31'),
  (pg_temp.uid('ben'), '2021-03-01'), (pg_temp.uid('ben'), '2021-03-02'),
  (pg_temp.uid('cat'), '2021-03-03'), (pg_temp.uid('cat'), '2021-03-08'), (pg_temp.uid('cat'), '2021-03-10'),
  (pg_temp.uid('dan'), '2021-03-08'), (pg_temp.uid('dan'), '2021-03-09');

-- Packs (the ledger triggers emit pack_purchased at these times).
insert into public.credit_ledger (user_id, kind, delta, reason, ref, created_at) values
  (pg_temp.uid('ana'), 'star', 12, 'purchase', 'cs_fix_ana_1', '2021-03-05 10:10+00'),
  (pg_temp.uid('dan'), 'star', 3, 'purchase', 'cs_fix_dan_1', '2021-03-09 12:00+00'),
  (pg_temp.uid('ana'), 'boost', 3, 'purchase', 'cs_fix_ana_2', '2021-03-12 09:00+00');

-- Subscriptions as they stand today.
insert into public.subscriptions (user_id, stripe_customer_id, stripe_subscription_id, status, plan, amount_cents, currency,
  billing_interval, interval_count, current_period_end, cancel_at_period_end, first_paid_at) values
  (pg_temp.uid('ana'), 'cus_fx_ana', 'sub_fx_ana', 'active', 'select_monthly', 3999, 'usd', 'month', 1, now() + interval '20 days', false, '2021-03-02 00:00+00'),
  (pg_temp.uid('ben'), 'cus_fx_ben', 'sub_fx_ben', 'active', 'premium_quarterly', 4497, 'usd', 'month', 3, now() + interval '50 days', false, '2021-03-04 00:00+00'),
  (pg_temp.uid('cat'), 'cus_fx_cat', 'sub_fx_cat', 'active', 'premium_annual', 11988, 'usd', 'year', 1, now() + interval '200 days', true, now());

-- Paywall and lifecycle events in the window (as the app and triggers would have recorded them).
insert into public.events (user_id, name, props, created_at) values
  (pg_temp.uid('ana'), 'paywall_view', '{"reason":"likes","tier":"free","source":"client"}', '2021-03-05 10:00+00'),
  (pg_temp.uid('ana'), 'checkout_start', '{"pack":"stars_12","source":"client"}', '2021-03-05 10:04+00'),
  (pg_temp.uid('ana'), 'checkout_start', '{"pack":"stars_12","source":"server"}', '2021-03-05 10:05+00'),
  (pg_temp.uid('ben'), 'paywall_view', '{"reason":"likes","tier":"free","source":"client"}', '2021-03-06 09:00+00'),
  (pg_temp.uid('cat'), 'paywall_view', '{"reason":"superlikes","tier":"free","source":"client"}', '2021-03-06 12:00+00'),
  (pg_temp.uid('cat'), 'checkout_start', '{"plan":"premium_monthly","source":"server"}', '2021-03-06 12:01+00'),
  (pg_temp.uid('cat'), 'subscription_started', '{"plan":"premium_monthly","tier":"plus"}', '2021-03-06 12:02+00'),
  (pg_temp.uid('dan'), 'checkout_start', '{"pack":"stars_3","source":"server"}', '2021-03-09 11:59+00'),
  (pg_temp.uid('ana'), 'checkout_start', '{"pack":"boosts_3","source":"server"}', '2021-03-12 08:59+00'),
  (pg_temp.uid('ben'), 'subscription_canceled', '{"plan":"premium_quarterly","tier":"plus","scheduled":true,"involuntary":false}', '2021-03-10 08:00+00');

-- ===========================================================================
-- Triggers emit events
-- ===========================================================================
select is(
  (select props ->> 'provider' from public.events where user_id = pg_temp.uid('ana') and name = 'account_created'),
  'email', 'a new account emits account_created with its sign-in provider'
);
select is(
  (select created_at from public.events where user_id = pg_temp.uid('ana') and name = 'onboarding_completed'),
  '2021-03-01 12:00+00'::timestamptz, 'finishing onboarding emits onboarding_completed at that moment'
);
select is(
  (select (props ->> 'minutes')::integer from public.events where user_id = pg_temp.uid('ana') and name = 'onboarding_completed'),
  120, '...with the minutes it took'
);
select is(
  (select count(*)::integer from public.events where user_id = pg_temp.uid('eve') and name = 'onboarding_completed'),
  0, 'no onboarding_completed until onboarding is done'
);
select is(
  (select count(*)::integer from public.events where user_id = pg_temp.uid('ana') and name = 'photo_approved'),
  4, 'each photo that goes live emits photo_approved'
);
select is(
  (select count(*)::integer from public.events where user_id = pg_temp.uid('ben') and name = 'photo_approved' and not (props ->> 'auto')::boolean),
  1, 'a reviewed photo emits photo_approved once it is approved (auto = false)'
);
select is(
  (select count(*)::integer from public.events where user_id = pg_temp.uid('ben') and name = 'photo_approved'),
  3, 'pending photos only count once approved'
);
select is(
  (select props from public.events where user_id = pg_temp.uid('ben') and name = 'like'),
  '{"comment": true}'::jsonb, 'likes emit like, noting a comment (but never its text)'
);
select is(
  (select count(*)::integer from public.events where user_id = pg_temp.uid('cat') and name = 'star'),
  1, 'stars emit star'
);
select is(
  (select created_at from public.events where user_id = pg_temp.uid('dan') and name = 'pass'),
  '2021-03-09 12:00+00'::timestamptz, 'passes emit pass, timed like the swipe'
);
select ok(
  not exists (select 1 from public.events where name in ('like', 'star', 'pass') and props::text like '%' || pg_temp.uid('ana') || '%'),
  'swipe events never carry the other member''s id'
);
select is(
  (select count(*)::integer from public.events e
   join public.matches m on m.id = (e.props ->> 'match_id')::uuid
   where e.name = 'match' and m.user_a = least(pg_temp.uid('ana'), pg_temp.uid('ben'))),
  2, 'a match emits match for both people'
);
select is(
  (select count(*)::integer from public.events where name = 'first_message' and user_id = pg_temp.uid('ana')),
  1, 'the opener emits first_message'
);
select is(
  (select (props ->> 'seconds')::integer from public.events where name = 'first_reply' and user_id = pg_temp.uid('ben')),
  3600, 'the first reply emits first_reply with the time it took'
);
select is(
  (select count(*)::integer from public.events where name in ('first_message', 'first_reply') and user_id in (pg_temp.uid('ana'), pg_temp.uid('ben'))),
  2, 'later messages emit nothing'
);
select is(
  (select props ->> 'tier' from public.events where name = 'subscription_started' and user_id = pg_temp.uid('ana')),
  'select', 'a select_ plan emits subscription_started with tier select'
);
select is(
  (select props ->> 'tier' from public.events where name = 'subscription_started' and user_id = pg_temp.uid('ben') and created_at > '2022-01-01'),
  'plus', 'other plans are plus'
);
select is(
  (select props from public.events where user_id = pg_temp.uid('ana') and name = 'pack_purchased' and props ->> 'kind' = 'star'),
  '{"kind": "star", "pack": "stars_12", "quantity": 12, "checkout_session": "cs_fix_ana_1"}'::jsonb,
  'a pack purchase emits pack_purchased with the pack key'
);

-- Lifecycle: schedule a cancel, undo it; a failed renewal ends a plan involuntarily.
update public.subscriptions set cancel_at_period_end = true where user_id = pg_temp.uid('ben');
update public.subscriptions set cancel_at_period_end = false where user_id = pg_temp.uid('ben');
select is(
  (select props ->> 'scheduled' from public.events where name = 'subscription_canceled' and user_id = pg_temp.uid('ben') and created_at > '2022-01-01'),
  'true', 'scheduling a cancel emits subscription_canceled (scheduled)'
);
select is(
  (select count(*)::integer from public.events where name = 'subscription_resumed' and user_id = pg_temp.uid('ben')),
  1, 'undoing it emits subscription_resumed'
);
set local role service_role;
select public.upsert_subscription(pg_temp.uid('gil'), 'cus_fx_gil', 'sub_fx_gil', 'active', 'price_x', 'premium_monthly', 1999, 'usd', 'month', 1, now() + interval '30 days');
select public.upsert_subscription(pg_temp.uid('gil'), 'cus_fx_gil', 'sub_fx_gil', 'active', 'price_y', 'select_monthly', 3999, 'usd', 'month', 1, now() + interval '30 days');
select public.upsert_subscription(pg_temp.uid('gil'), 'cus_fx_gil', 'sub_fx_gil', 'past_due', 'price_y', 'select_monthly', 3999, 'usd', 'month', 1, now() + interval '30 days');
select public.upsert_subscription(pg_temp.uid('gil'), 'cus_fx_gil', 'sub_fx_gil', 'unpaid', 'price_y', 'select_monthly', 3999, 'usd', 'month', 1, now() + interval '30 days');
reset role;
select is(
  (select array_agg(name order by id) from public.events where user_id = pg_temp.uid('gil') and name like 'subscription%'),
  array['subscription_started', 'subscription_changed', 'subscription_canceled', 'subscription_ended'],
  'the webhook''s upserts produce started, changed, canceled and ended, once each'
);
select is(
  (select props ->> 'from_tier' from public.events where user_id = pg_temp.uid('gil') and name = 'subscription_changed'),
  'plus', 'a plan change records the tier it came from'
);
select is(
  (select props ->> 'involuntary' from public.events where user_id = pg_temp.uid('gil') and name = 'subscription_canceled'),
  'true', 'a past-due plan that ends is an involuntary cancel'
);

-- Verification and reports.
insert into public.verifications (user_id, pose, status, submitted_at) values (pg_temp.uid('ana'), 'peace_sign', 'pending', now() - interval '30 minutes');
update public.verifications set status = 'approved', reviewed_at = now() where user_id = pg_temp.uid('ana');
select is(
  (select (props ->> 'review_minutes')::integer from public.events where user_id = pg_temp.uid('ana') and name = 'verification_approved'),
  30, 'an approved selfie emits verification_approved with the review time'
);
insert into public.reports (reporter_id, reported_id, reason, source) values (pg_temp.uid('mel'), pg_temp.uid('gil'), 'spam_scam', 'profile');
select is(
  (select props from public.events where user_id = pg_temp.uid('mel') and name = 'report_filed'),
  '{"reason": "spam_scam", "source": "profile"}'::jsonb, 'a report emits report_filed for the reporter, without who was reported'
);

-- ===========================================================================
-- Privacy: members never read events or experiments, nor write them
-- ===========================================================================
select pg_temp.login(pg_temp.uid('mel'));
select throws_ok($$ select count(*) from public.events $$, '42501', null, 'members cannot read events');
select throws_ok($$ insert into public.events (user_id, name) values (auth.uid(), 'paywall_view') $$, '42501', null, 'members cannot write events');
select throws_ok($$ select count(*) from public.experiments $$, '42501', null, 'members cannot read experiments');
select throws_ok(format($$ select public.track_client_events(%L, '[]') $$, pg_temp.uid('mel')), '42501', null, 'members cannot call the client event writer directly');
select throws_ok(format($$ select public.track_event(%L, 'x_y', '{}') $$, pg_temp.uid('mel')), '42501', null, 'members cannot record server events');
select throws_ok(format($$ select public.experiment_variant(%L, 'x', array['a','b']) $$, pg_temp.uid('mel')), '42501', null, 'members cannot bucket other people');
reset role;

-- ===========================================================================
-- Client and server events (service role, as POST /api/events and route handlers do)
-- ===========================================================================
set local role service_role;
select is(
  public.track_client_events(pg_temp.uid('mel'), '[{"name":"paywall_view","props":{"reason":"likes","tier":"free"}},{"name":"paywall_cta","props":{"reason":"likes"}}]'),
  2, 'a batch of client events is recorded'
);
select throws_ok(
  format($$ select public.track_client_events(%L, (select jsonb_agg(jsonb_build_object('name', 'pack_click')) from generate_series(1, 21))) $$, pg_temp.uid('mel')),
  'P0001', 'invalid_events', 'batches are capped at 20'
);
select throws_ok(
  format($$ select public.track_client_events(%L, '[{"name":"DROP TABLE","props":{}}]') $$, pg_temp.uid('mel')),
  'P0001', 'invalid_events', 'names must match the event name pattern'
);
select throws_ok(
  format($$ select public.track_client_events(%L, jsonb_build_array(jsonb_build_object('name', 'pack_click', 'props', jsonb_build_object('x', repeat('a', 2000))))) $$, pg_temp.uid('mel')),
  'P0001', 'invalid_events', 'props are capped at 1 KB'
);
select public.track_client_events(pg_temp.uid('mel'), (select jsonb_agg(jsonb_build_object('name', 'pack_click')) from generate_series(1, 20)));
select public.track_client_events(pg_temp.uid('mel'), (select jsonb_agg(jsonb_build_object('name', 'pack_click')) from generate_series(1, 20)));
select throws_ok(
  format($$ select public.track_client_events(%L, (select jsonb_agg(jsonb_build_object('name', 'pack_click')) from generate_series(1, 20))) $$, pg_temp.uid('mel')),
  'P0001', 'rate_limited', 'each member can send at most 60 events a minute'
);
select public.track_event(pg_temp.uid('mel'), 'checkout_start', '{"plan":"premium_monthly","source":"client"}');
reset role;
select is(
  (select props ->> 'source' from public.events where user_id = pg_temp.uid('mel') and name = 'paywall_view'),
  'client', 'client events are stamped source = client'
);
select is(
  (select props ->> 'source' from public.events where user_id = pg_temp.uid('mel') and name = 'checkout_start'),
  'server', 'server events are stamped source = server, whatever the caller passes'
);

-- ===========================================================================
-- Experiments
-- ===========================================================================
select is(public.experiment_variant('00000000-0000-0000-0000-000000000001', 'paywall_copy', array['control', 'treatment']), 'treatment',
  'known vector (shared with src/lib/analytics/bucketing.test.ts): two variants');
select is(public.experiment_variant('00000000-0000-0000-0000-000000000001', 'paywall_copy', array['a', 'b', 'c']), 'c',
  'known vector: three variants');
select ok(
  (select bool_and(public.experiment_variant(md5(i::text)::uuid, 'determinism', array['a', 'b', 'c'])
                   = public.experiment_variant(md5(i::text)::uuid, 'determinism', array['a', 'b', 'c']))
   from generate_series(1, 1000) i),
  'the same member always gets the same variant'
);
select ok(
  (select bool_and(n between 2850 and 3150) from (
     select count(*) as n from generate_series(1, 6000) i
     group by public.experiment_variant(md5(i::text)::uuid, 'uniformity_two', array['a', 'b'])) g),
  'two variants split 6,000 members within 5% of even'
);
select ok(
  (select count(*) = 3 and bool_and(n between 1850 and 2150) from (
     select count(*) as n from generate_series(1, 6000) i
     group by public.experiment_variant(md5(i::text)::uuid, 'uniformity_three', array['a', 'b', 'c'])) g),
  'three variants split 6,000 members within 7.5% of even'
);
select ok(
  (select count(*) filter (where public.experiment_variant(md5(i::text)::uuid, 'exp_one', array['a', 'b'])
                               = public.experiment_variant(md5(i::text)::uuid, 'exp_two', array['a', 'b'])) between 2700 and 3300
   from generate_series(1, 6000) i),
  'different experiments bucket independently'
);

select pg_temp.login(pg_temp.uid('mel'));
select throws_ok($$ select public.admin_save_experiment('zz_test_exp', array['control', 'treatment'], null, true) $$, '42501', null, 'members cannot create experiments');
reset role;
select pg_temp.login(pg_temp.uid('boss'));
select throws_ok($$ select public.admin_save_experiment('Bad Name', array['control', 'treatment']) $$, 'P0001', 'invalid_experiment_name', 'experiment names are slugs');
select throws_ok($$ select public.admin_save_experiment('zz_test_exp', array['control', 'control']) $$, 'P0001', 'invalid_variants', 'variants must be distinct');
select throws_ok($$ select public.admin_save_experiment('zz_test_exp', array['only']) $$, 'P0001', 'invalid_variants', 'an experiment needs at least two variants');
insert into out values ('exp', public.admin_save_experiment('zz_test_exp', array['control', 'treatment'], 'Paywall headline test', true));
reset role;
select is((select v ->> 'active' from out where k = 'exp'), 'true', 'admins create experiments');

select pg_temp.login(pg_temp.uid('ana'));
insert into out values ('var1', to_jsonb(public.get_experiment_variant('zz_test_exp')));
insert into out values ('var2', to_jsonb(public.get_experiment_variant('zz_test_exp')));
insert into out values ('var_missing', to_jsonb(public.get_experiment_variant('zz_no_such_exp')));
reset role;
select is((select v #>> '{}' from out where k = 'var1'), public.experiment_variant(pg_temp.uid('ana'), 'zz_test_exp', array['control', 'treatment']),
  'members get their deterministic variant');
select is((select v from out where k = 'var2'), (select v from out where k = 'var1'), '...the same every time');
select is(
  (select count(*)::integer from public.events where user_id = pg_temp.uid('ana') and name = 'experiment_exposure'),
  1, 'the exposure is logged once'
);
select ok((select v is null from out where k = 'var_missing'), 'unknown experiments return null (the default experience)');

select pg_temp.login(pg_temp.uid('boss'));
select throws_ok($$ select public.admin_save_experiment('zz_test_exp', array['control', 'treatment', 'other']) $$, 'P0001', 'experiment_started',
  'variants are locked once anyone has been exposed');
select throws_ok($$ select public.admin_delete_experiment('zz_test_exp') $$, 'P0001', 'experiment_started', 'started experiments cannot be deleted');
insert into out values ('exps', public.admin_experiments());
select public.admin_set_experiment_active('zz_test_exp', false);
reset role;
select is(
  (select (r ->> 'exposed')::integer
   from out, jsonb_array_elements(v) e, jsonb_array_elements(e -> 'results') r
   where k = 'exps' and e ->> 'name' = 'zz_test_exp' and r ->> 'variant' = (select v #>> '{}' from out where k = 'var1')),
  1, 'admin_experiments counts exposures per variant'
);
select is(
  (select (r ->> 'purchased')::integer
   from out, jsonb_array_elements(v) e, jsonb_array_elements(e -> 'results') r
   where k = 'exps' and e ->> 'name' = 'zz_test_exp' and r ->> 'variant' = (select v #>> '{}' from out where k = 'var1')),
  0, '...and purchases after exposure (Ana''s were before it)'
);
select pg_temp.login(pg_temp.uid('ana'));
select is(public.get_experiment_variant('zz_test_exp'), null::text, 'a paused experiment returns null');
reset role;

-- ===========================================================================
-- Growth dashboard: admin only, correct on the fixtures
-- ===========================================================================
select pg_temp.login(pg_temp.uid('mel'));
select throws_ok($$ select public.admin_growth_north_star('2021-03-01', '2021-03-14') $$, '42501', null, 'members cannot read the north star');
select throws_ok($$ select public.admin_growth_funnel('2021-03-01', '2021-03-14') $$, '42501', null, 'members cannot read the funnel');
select throws_ok($$ select public.admin_growth_marketplace('2021-03-01', '2021-03-14') $$, '42501', null, 'members cannot read marketplace health');
select throws_ok($$ select public.admin_growth_retention('2021-03-01', '2021-03-14') $$, '42501', null, 'members cannot read retention');
select throws_ok($$ select public.admin_growth_revenue('2021-03-01', '2021-03-14') $$, '42501', null, 'members cannot read revenue');
select throws_ok($$ select public.admin_growth_paywall('2021-03-01', '2021-03-14') $$, '42501', null, 'members cannot read paywall performance');
select throws_ok($$ select public.admin_experiments() $$, '42501', null, 'members cannot read experiment results');
reset role;

select pg_temp.login(pg_temp.uid('boss'));
select throws_ok($$ select public.admin_growth_funnel('2021-03-14', '2021-03-01') $$, 'P0001', 'invalid_range', 'ranges run forwards');
select throws_ok($$ select public.admin_growth_funnel('2020-01-01', '2021-06-01') $$, 'P0001', 'invalid_range', 'ranges are at most 400 days');
insert into out values ('ns', public.admin_growth_north_star('2021-03-01', '2021-03-14'));
insert into out values ('funnel', public.admin_growth_funnel('2021-03-01', '2021-03-14'));
insert into out values ('market', public.admin_growth_marketplace('2021-03-01', '2021-03-14'));
insert into out values ('ret', public.admin_growth_retention('2021-03-01', '2021-03-14'));
insert into out values ('rev1', public.admin_growth_revenue('2021-03-01', '2021-03-14'));
insert into out values ('paywall', public.admin_growth_paywall('2021-03-01', '2021-03-14'));
reset role;

-- North star: 3 of 4 eligible members matched within 72 hours (Cat matched after five days).
select is((select v -> 'totals' from out where k = 'ns'),
  '{"signups": 5, "onboarded": 4, "eligible": 4, "activated": 3, "pending": 0, "median_hours": 20.0}'::jsonb,
  'north star totals');
select is((select v -> 'weeks' from out where k = 'ns'),
  '[{"week": "2021-03-01", "signups": 3, "onboarded": 3, "eligible": 3, "activated": 2, "pending": 0},
    {"week": "2021-03-08", "signups": 2, "onboarded": 1, "eligible": 1, "activated": 1, "pending": 0}]'::jsonb,
  'north star by weekly sign-up cohort');

-- Funnel: strict counts and each step on its own.
select is(
  (select jsonb_agg(jsonb_build_array(s ->> 'key', (s ->> 'count')::integer, (s ->> 'reached')::integer)) from out, jsonb_array_elements(v -> 'steps') s where k = 'funnel'),
  '[["signup", 5, 5], ["onboarded", 4, 4], ["photos", 2, 2], ["liked", 2, 4], ["matched", 2, 4], ["messaged", 1, 2], ["replied", 1, 2], ["conversation", 1, 2]]'::jsonb,
  'activation funnel'
);

-- Liquidity: 4 of 10 active member-days received a like; fairness for each 7-day window.
select is(
  (select jsonb_build_array(sum((d ->> 'active')::integer), sum((d ->> 'liked')::integer), count(*)) from out, jsonb_array_elements(v -> 'liquidity') d where k = 'market'),
  '[10, 4, 14]'::jsonb, 'liquidity: active and liked member-days over 14 days'
);
select is(
  (select d from out, jsonb_array_elements(v -> 'liquidity') d where k = 'market' and d ->> 'day' = '2021-03-08'),
  '{"day": "2021-03-08", "active": 3, "liked": 2}'::jsonb, 'liquidity on one day'
);
select is((select v -> 'fairness' from out where k = 'market'),
  '[{"start": "2021-03-01", "end": "2021-03-07", "receivers": 3, "likes": 3, "gini": 0.4444, "top10_share": 0.6667},
    {"start": "2021-03-08", "end": "2021-03-14", "receivers": 3, "likes": 2, "gini": 0.3333, "top10_share": 0.5000}]'::jsonb,
  'fairness: Gini of likes received, zeros included');

-- Retention by cohort.
select is((select v -> 'totals' from out where k = 'ret'),
  '{"size": 5, "d1_eligible": 5, "d1": 3, "d7_eligible": 5, "d7": 2, "d30_eligible": 5, "d30": 1}'::jsonb, 'retention totals');
select is((select v -> 'cohorts' -> 0 from out where k = 'ret'),
  '{"week": "2021-03-01", "size": 3, "d1_eligible": 3, "d1": 2, "d7_eligible": 3, "d7": 2, "d30_eligible": 3, "d30": 1}'::jsonb, 'retention, first cohort');

-- Revenue: MRR deltas from the fixtures, plus range metrics.
select is(
  (select jsonb_agg(jsonb_build_object(
     'tier', b ->> 'tier',
     'mrr', (a ->> 'mrr_cents')::integer - (b ->> 'mrr_cents')::integer,
     'canceling', (a ->> 'canceling_mrr_cents')::integer - (b ->> 'canceling_mrr_cents')::integer,
     'subscribers', (a ->> 'subscribers')::integer - (b ->> 'subscribers')::integer) order by b ->> 'tier')
   from jsonb_array_elements((select v -> 'mrr' from out where k = 'rev0')) b
   join jsonb_array_elements((select v -> 'mrr' from out where k = 'rev1')) a on a ->> 'tier' = b ->> 'tier'),
  '[{"tier": "plus", "mrr": 1499, "canceling": 999, "subscribers": 2}, {"tier": "select", "mrr": 3999, "canceling": 0, "subscribers": 1}]'::jsonb,
  'MRR by tier, normalized to a month, with plans set to cancel apart'
);
select is((select v -> 'packs' from out where k = 'rev1'),
  '[{"kind": "star", "quantity": 3, "purchases": 1, "buyers": 1}, {"kind": "star", "quantity": 12, "purchases": 1, "buyers": 1},
    {"kind": "boost", "quantity": 3, "purchases": 1, "buyers": 1}]'::jsonb, 'pack purchases in the range');
select is(
  (select jsonb_build_array(v -> 'payers', v -> 'subscription_payers', v -> 'pack_buyers', v -> 'active_members') from out where k = 'rev1'),
  '[3, 2, 2, 4]'::jsonb, 'payers (subscribers or pack buyers) and active members in the range'
);
select is((select v -> 'lifecycle' -> 0 from out where k = 'rev1'),
  '{"tier": "plus", "started": 1, "changed_in": 0, "canceled": 1, "involuntary": 0, "resumed": 0, "ended": 0}'::jsonb,
  'subscription lifecycle in the range');

-- Paywall: last-touch attribution within 24 hours (checkouts) and 72 hours (purchases).
select is((select v from out where k = 'paywall'),
  '[{"reason": "likes", "views": 2, "viewers": 2, "checkouts": 1, "purchases": 1},
    {"reason": "superlikes", "views": 1, "viewers": 1, "checkouts": 1, "purchases": 1},
    {"reason": "direct", "views": 0, "viewers": 0, "checkouts": 2, "purchases": 2}]'::jsonb,
  'paywall views, checkout starts and purchases by reason');

-- ===========================================================================
-- Failure safety: if the event log rejects writes, the member's action still goes through.
-- (Last, because the constraint locks the table until this transaction rolls back.)
-- ===========================================================================
alter table public.events add constraint events_test_reject check (false) not valid;
select lives_ok(
  format($$ insert into public.swipes (swiper_id, target_id, action) values (%L, %L, 'like') $$, pg_temp.uid('mel'), pg_temp.uid('gil')),
  'a like succeeds even when analytics cannot record it'
);
select lives_ok(
  format($$ insert into public.matches (user_a, user_b) values (least(%L::uuid, %L::uuid), greatest(%L::uuid, %L::uuid)) $$,
    pg_temp.uid('mel'), pg_temp.uid('gil'), pg_temp.uid('mel'), pg_temp.uid('gil')),
  'so does a match'
);
select is(
  (select count(*)::integer from public.swipes where swiper_id = pg_temp.uid('mel') and target_id = pg_temp.uid('gil')),
  1, 'the like was saved'
);
select is(
  (select count(*)::integer from public.events where user_id = pg_temp.uid('mel') and name = 'like'),
  0, '...without its event'
);

select * from finish();
rollback;
