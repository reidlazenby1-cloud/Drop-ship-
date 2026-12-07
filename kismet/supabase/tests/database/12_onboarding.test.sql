-- pgTAP: onboarding progress (resume anywhere, owner-only drafts, the funnel) and Same Page answer shares.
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

create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated, service_role;
insert into ids values
  ('ana', pg_temp.new_user('onb-ana@test.local')),
  ('ben', pg_temp.new_user('onb-ben@test.local')),
  ('cat', pg_temp.new_user('onb-cat@test.local'));

-- ---------------------------------------------------------------------------
-- Saving progress
-- ---------------------------------------------------------------------------
select is((select status::text from public.profiles where id = (select id from ids where name = 'ana')), 'onboarding', 'new members start onboarding');

select pg_temp.login((select id from ids where name = 'ana'));
select lives_ok(
  $$ select public.save_onboarding_progress('basics', 'basics', '{"v": 1, "name": "Ana"}') $$,
  'a member saves their first step'
);
select is((select step from public.onboarding_progress), 'basics', 'the step is stored');
select is((select draft ->> 'name' from public.onboarding_progress), 'Ana', 'the draft is stored');
select ok((select reached ? 'basics' from public.onboarding_progress), 'the first visit to a step is stamped');

-- Moving on: furthest moves, a null draft keeps the stored one, and the first-reached stamp never changes.
reset role;
update public.onboarding_progress
set reached = jsonb_build_object('basics', '2020-01-01T00:00:00Z')
where user_id = (select id from ids where name = 'ana');
select pg_temp.login((select id from ids where name = 'ana'));
select public.save_onboarding_progress('identity', 'identity', null);
select public.save_onboarding_progress('basics', null, null);
select is((select step from public.onboarding_progress), 'basics', 'going back is remembered');
select is((select furthest from public.onboarding_progress), 'identity', 'a null furthest keeps the furthest step reached');
select is((select draft ->> 'name' from public.onboarding_progress), 'Ana', 'a null draft keeps the stored draft');
select is(
  (select reached ->> 'basics' from public.onboarding_progress), '2020-01-01T00:00:00Z',
  'revisiting a step keeps its first-reached time'
);
select ok((select reached ? 'identity' from public.onboarding_progress), 'every step reached is stamped');
select is((select count(*)::integer from public.onboarding_progress), 1, 'one row per member');

-- Bad input is refused.
select throws_ok(
  $$ select public.save_onboarding_progress('Basics!', null, null) $$, 'P0001', 'invalid_onboarding_step',
  'step ids are checked'
);
select throws_ok(
  $$ select public.save_onboarding_progress(null, null, null) $$, 'P0001', 'invalid_onboarding_step',
  'a step is required'
);
select throws_ok(
  $$ select public.save_onboarding_progress('basics', 'x y', null) $$, 'P0001', 'invalid_onboarding_step',
  'furthest is checked too'
);
select throws_ok(
  $$ select public.save_onboarding_progress('basics', null, '[1, 2]') $$, 'P0001', 'onboarding_draft_invalid',
  'a draft must be an object'
);
select throws_ok(
  $$ select public.save_onboarding_progress('basics', null, jsonb_build_object('name', repeat('a', 17000))) $$,
  'P0001', 'onboarding_draft_invalid', 'drafts are capped at 16 KB'
);

-- Owner-only: members can't see each other's rows or write the table directly.
reset role;
select pg_temp.login((select id from ids where name = 'ben'));
select public.save_onboarding_progress('identity', 'identity', '{"v": 1, "name": "Ben"}');
select is((select count(*)::integer from public.onboarding_progress), 1, 'members only see their own progress');
select is((select draft ->> 'name' from public.onboarding_progress), 'Ben', 'and it is theirs');
select throws_ok(
  $$ insert into public.onboarding_progress (user_id, step, furthest) values ((select id from ids where name = 'cat'), 'basics', 'basics') $$,
  '42501', null, 'members cannot insert rows directly'
);
select throws_ok(
  $$ update public.onboarding_progress set step = 'pledge' $$, '42501', null, 'members cannot update rows directly'
);
select throws_ok(
  $$ select public.same_page_answer_shares() $$, '42501', null, 'members cannot read answer shares'
);
reset role;

set local role anon;
select throws_ok(
  $$ select public.save_onboarding_progress('basics', null, null) $$, '42501', null, 'signed-out visitors cannot save'
);
reset role;

-- Once the profile is complete, drafts are emptied and only the step is kept.
update public.profiles set status = 'active', onboarded_at = now() where id = (select id from ids where name = 'ana');
select pg_temp.login((select id from ids where name = 'ana'));
select public.save_onboarding_progress('reveal', 'reveal', '{"v": 1, "name": "Ana"}');
select is((select draft from public.onboarding_progress), '{}'::jsonb, 'a complete profile keeps no draft');
select is((select step from public.onboarding_progress), 'reveal', 'but still records the step (the reveal funnel)');
reset role;

-- Suspended and banned members can't write.
update public.profiles set status = 'suspended' where id = (select id from ids where name = 'cat');
select pg_temp.login((select id from ids where name = 'cat'));
select throws_ok(
  $$ select public.save_onboarding_progress('basics', null, null) $$, 'P0001', 'account_not_active',
  'suspended members cannot save progress'
);
reset role;

-- Deleting the member deletes their progress.
delete from auth.users where id = (select id from ids where name = 'ben');
select is(
  (select count(*)::integer from public.onboarding_progress where user_id = (select id from ids where name = 'ben')), 0,
  'progress goes with the account'
);

-- ---------------------------------------------------------------------------
-- Same Page answer shares
-- ---------------------------------------------------------------------------
-- Two finished real members with known answers, and a demo profile that must never count.
update public.profiles set
  display_name = 'Ana', looking_for = 'long_term', kids = 'want', drinking = 'never', smoking = 'never',
  interests = array['coffee', 'hiking', 'onb_test_interest']
where id = (select id from ids where name = 'ana');
insert into ids values ('dee', pg_temp.new_user('onb-dee@test.local')), ('demo', pg_temp.new_user('onb-demo@test.local'));
update public.profiles set
  display_name = 'Dee', status = 'active', onboarded_at = now(), looking_for = 'short_term', kids = null,
  drinking = 'often', smoking = 'never', interests = array['onb_test_interest']
where id = (select id from ids where name = 'dee');
update public.profiles set
  display_name = 'Demo', status = 'active', onboarded_at = now(), is_demo = true, looking_for = 'long_term',
  interests = array['onb_test_interest', 'onb_demo_only']
where id = (select id from ids where name = 'demo');

create temp table expected as
select count(*)::numeric as n,
       count(*) filter (where looking_for = 'long_term')::numeric as long_term,
       count(*) filter (where drinking = 'often')::numeric as often,
       count(*) filter (where 'onb_test_interest' = any (interests))::numeric as tagged
from public.profiles
where status = 'active' and not is_demo and onboarded_at is not null;
grant all on expected to service_role;

set local role service_role;
select is(public.same_page_answer_shares((select n::integer + 1 from expected)), '{}'::jsonb, 'nothing is shared below the minimum sample');
select is(
  (public.same_page_answer_shares(1) -> 'looking_for' ->> 'long_term')::integer,
  (select round(100 * long_term / n)::integer from expected),
  'shares are whole percentages of all finished, real members'
);
select is(
  (public.same_page_answer_shares(1) -> 'drinking' ->> 'often')::integer,
  (select round(100 * often / n)::integer from expected),
  'every lifestyle answer is counted'
);
select is(
  (public.same_page_answer_shares(1) -> 'interests' ->> 'onb_test_interest')::integer,
  (select round(100 * tagged / n)::integer from expected),
  'interests are counted per member, and demo profiles never count'
);
select ok(
  not (public.same_page_answer_shares(1) -> 'interests' ? 'onb_demo_only'),
  'an answer only a demo profile gave does not appear'
);
select ok(
  public.same_page_answer_shares(1) ?& array['looking_for', 'kids', 'drinking', 'smoking', 'interests'],
  'every question is present'
);
reset role;

select * from finish();
rollback;
