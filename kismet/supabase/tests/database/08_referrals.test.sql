-- pgTAP: referrals (codes, attaching, rewards, idempotency, monthly cap, guards, reversal, RLS, admin).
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
  insert into public.photos (user_id, path, thumb_path, blur_data_url, width, height, position, status)
  values (p_id, p_id || '/a.jpg', p_id || '/a_t.jpg', 'data:image/jpeg;base64,AAAA', 1080, 1350, 0, 'approved');
end $$;

-- Everything onboarding asks for, but not finished: the member still has to call complete_onboarding().
create or replace function pg_temp.prepare(p_id uuid, p_name text)
returns void language plpgsql as $$
begin
  update public.profiles set
    display_name = p_name, birthdate = '1996-03-03', gender = 'man', show_me = array['woman']::public.gender[],
    city_id = 5879400, interests = array['coffee','dogs','hiking'], looking_for = 'long_term'
  where id = p_id;
  insert into public.photos (user_id, path, thumb_path, blur_data_url, width, height, position, status)
  select p_id, p_id || '/' || i || '.jpg', p_id || '/' || i || '_t.jpg', 'data:,', 1080, 1350, i, 'approved'
  from generate_series(0, 2) i;
  insert into public.profile_prompts (user_id, position, prompt_id, answer) values
    (p_id, 0, 'first_date', 'Coffee that turns into a walk'),
    (p_id, 1, 'typical_sunday', 'Farmers market and a long run'),
    (p_id, 2, 'karaoke_song', 'Dancing Queen, with feeling');
end $$;

create or replace function pg_temp.stars(p_id uuid)
returns integer language sql as $$ select private.credit_balance(p_id, 'star') $$;
create or replace function pg_temp.boosts(p_id uuid)
returns integer language sql as $$ select private.credit_balance(p_id, 'boost') $$;
create or replace function pg_temp.ref(p_invitee uuid)
returns public.referrals language sql as $$ select * from public.referrals where invitee_id = p_invitee $$;

update public.app_config set show_demo_profiles = false, max_signups_per_minute = 1000 where id = 1;

create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated, service_role;
insert into ids values
  ('ana', pg_temp.new_user('ref-ana@test.local')),
  ('bea', pg_temp.new_user('ref-bea@test.local')),
  ('cal', pg_temp.new_user('ref-cal@test.local')),
  ('dov', pg_temp.new_user('ref-dov@test.local')),
  ('eli', pg_temp.new_user('ref-eli@test.local')),
  ('fin', pg_temp.new_user('ref-fin@test.local')),
  ('gil', pg_temp.new_user('ref-gil@test.local')),
  ('hux', pg_temp.new_user('ref-hux@test.local')),
  ('ivo', pg_temp.new_user('ref-ivo@test.local')),
  ('jem', pg_temp.new_user('ref-jem@test.local')),
  ('kai', pg_temp.new_user('ref-kai@test.local')),
  ('lev', pg_temp.new_user('ref-lev@test.local')),
  ('max', pg_temp.new_user('ref-max@test.local')),
  ('ned', pg_temp.new_user('ref-ned@test.local')),
  ('oz', pg_temp.new_user('ref-oz@test.local')),
  ('pia', pg_temp.new_user('ref-pia@test.local')),
  ('rex', pg_temp.new_user('ref-rex@test.local')),
  ('sam', pg_temp.new_user('ref-sam@test.local'));
-- Inviters are onboarded members; everyone else just signed up.
select pg_temp.onboard(id, initcap(name), 'woman', array['man']::public.gender[])
from ids where name in ('ana', 'bea', 'cal', 'dov', 'sam');
update public.profiles set role = 'admin' where id = (select id from ids where name = 'sam');

create temp table out (k text primary key, v jsonb);
grant all on out to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Codes
-- ---------------------------------------------------------------------------
select pg_temp.login((select id from ids where name = 'ana'));
insert into out values ('ana1', public.get_my_invite());
insert into out values ('ana2', public.get_my_invite());
reset role;
select ok((select v ->> 'code' from out where k = 'ana1') ~ '^[a-hjkmnp-z2-9]{10}$', 'every member gets a 10-character invite code');
select is((select v ->> 'code' from out where k = 'ana2'), (select v ->> 'code' from out where k = 'ana1'), 'the code is stable');
select is((select (v ->> 'show_photo')::boolean from out where k = 'ana1'), false, 'the photo is off by default');
select is((select (v -> 'rules' ->> 'monthly_cap')::integer from out where k = 'ana1'), 10, 'the rules travel with the invite');
select is((select (v -> 'progress' ->> 'joined')::integer from out where k = 'ana1'), 0, 'nobody has joined yet');

select pg_temp.login((select id from ids where name = 'bea'));
insert into out values ('bea1', public.get_my_invite());
select is((select count(*)::integer from public.referral_codes), 1, 'members only read their own code');
select throws_ok($$ select * from public.referrals $$, '42501', null, 'members cannot read referrals at all');
select throws_ok($$ select * from private.referral_visits $$, '42501', null, 'or the visit log');
select throws_ok(
  $$ insert into public.referral_codes (user_id, code) values (auth.uid(), 'aaaaaaaaaa') $$, '42501', null,
  'members cannot write codes'
);
select throws_ok(
  format($$ select public.attach_referral(auth.uid(), %L) $$, (select v ->> 'code' from out where k = 'ana1')),
  '42501', null, 'members cannot attach a referral themselves'
);
select throws_ok(
  format($$ select public.lookup_invite(%L) $$, (select v ->> 'code' from out where k = 'ana1')),
  '42501', null, 'members cannot look up codes directly'
);
reset role;
select isnt((select v ->> 'code' from out where k = 'bea1'), (select v ->> 'code' from out where k = 'ana1'), 'codes are unique');

set local role anon;
select throws_ok($$ select public.get_my_invite() $$, '42501', null, 'anonymous visitors have no invite');
reset role;

-- Someone still onboarding can't make a code through the app.
select pg_temp.login((select id from ids where name = 'eli'));
select throws_ok($$ select public.get_my_invite() $$, 'P0001', 'account_not_active', 'invites are for onboarded members');
reset role;

-- ---------------------------------------------------------------------------
-- The public invite page
-- ---------------------------------------------------------------------------
set local role service_role;
insert into out values ('look1', public.lookup_invite((select upper(v ->> 'code') from out where k = 'ana1'), 'client-a', 'visitor-1', null));
insert into out values ('look2', public.lookup_invite((select v ->> 'code' from out where k = 'ana1'), 'client-a', 'visitor-1', null));
insert into out values ('look3', public.lookup_invite((select v ->> 'code' from out where k = 'ana1'), 'client-a', 'visitor-2', null));
insert into out values ('look-self', public.lookup_invite((select v ->> 'code' from out where k = 'ana1'), 'client-a', 'visitor-3', (select id from ids where name = 'ana')));
insert into out values ('look-bad', public.lookup_invite('zzzzzzzzzz', 'client-a', null, null));
insert into out values ('look-junk', public.lookup_invite('../etc', 'client-a', null, null));
reset role;
select is((select v ->> 'status' from out where k = 'look1'), 'ok', 'a code resolves (case-insensitive)');
select is((select v ->> 'name' from out where k = 'look1'), 'Ana', 'the page shows the inviter''s first name');
select is((select v ->> 'photo' from out where k = 'look1'), null, 'and no photo unless they opt in');
select is((select v ->> 'status' from out where k = 'look-bad'), 'invalid', 'an unknown code is invalid');
select is((select v ->> 'status' from out where k = 'look-junk'), 'invalid', 'so is anything that isn''t a code');
select is((select (v ->> 'is_self')::boolean from out where k = 'look-self'), true, 'members opening their own link are told so');
select is(
  (select open_count from public.referral_codes where user_id = (select id from ids where name = 'ana')), 2,
  'opens count each browser once, and never your own'
);

select pg_temp.login((select id from ids where name = 'ana'));
select is(public.set_invite_photo(true), true, 'members can show their photo on the invite page');
reset role;
set local role service_role;
insert into out values ('look-photo', public.lookup_invite((select v ->> 'code' from out where k = 'ana1'), 'client-a', null, null));
reset role;
select is((select v ->> 'photo' from out where k = 'look-photo'), (select id from ids where name = 'ana') || '/a_t.jpg', 'then their cover photo shows');
select pg_temp.login((select id from ids where name = 'ana'));
select is(public.set_invite_photo(false), false, 'and hide it again');
reset role;

-- Lookups are rate limited per client: 120 an hour.
set local role service_role;
select public.lookup_invite('zzzzzzzzzz', 'client-flood', null, null) from generate_series(1, 120);
insert into out values ('look-flood', public.lookup_invite('zzzzzzzzzz', 'client-flood', null, null));
insert into out values ('look-other', public.lookup_invite('zzzzzzzzzz', 'client-b', null, null));
reset role;
select is((select v ->> 'status' from out where k = 'look-flood'), 'rate_limited', 'the 121st lookup in an hour is refused');
select is((select v ->> 'status' from out where k = 'look-other'), 'invalid', 'other clients are unaffected');

-- ---------------------------------------------------------------------------
-- Attaching a code to a new account
-- ---------------------------------------------------------------------------
create temp table codes as
select name, (select v ->> 'code' from out where k = name || '1') as code from ids where name in ('ana', 'bea');
grant all on codes to service_role;

set local role service_role;
insert into out values ('att-bad', to_jsonb(public.attach_referral((select id from ids where name = 'eli'), 'not a code')));
insert into out values ('att-unknown', to_jsonb(public.attach_referral((select id from ids where name = 'eli'), 'zzzzzzzzzz')));
insert into out values ('att-eli', to_jsonb(public.attach_referral((select id from ids where name = 'eli'), (select upper(code) from codes where name = 'ana'))));
insert into out values ('att-eli2', to_jsonb(public.attach_referral((select id from ids where name = 'eli'), (select code from codes where name = 'bea'))));
insert into out values ('att-late', to_jsonb(public.attach_referral((select id from ids where name = 'cal'), (select code from codes where name = 'ana'))));
reset role;
select is((select v #>> '{}' from out where k = 'att-bad'), 'invalid_code', 'junk is not a code');
select is((select v #>> '{}' from out where k = 'att-unknown'), 'invalid_code', 'an unknown code attaches nothing');
select is((select v #>> '{}' from out where k = 'att-eli'), 'attached', 'a new account takes the code');
select is((select v #>> '{}' from out where k = 'att-eli2'), 'already_referred', 'one referrer per account, set once');
select is((pg_temp.ref((select id from ids where name = 'eli'))).inviter_id, (select id from ids where name = 'ana'), '...and it stays the first one');
select is((select v #>> '{}' from out where k = 'att-late'), 'too_late', 'onboarded members cannot be referred');
select is((pg_temp.ref((select id from ids where name = 'eli'))).status, 'pending', 'the referral waits for onboarding');
select is(
  (pg_temp.ref((select id from ids where name = 'eli'))).invitee_email_hash,
  encode(extensions.digest('ref-eli@test.local', 'sha256'), 'hex'),
  'the invitee''s email is remembered as a hash only'
);

-- No self-referral: a new account with a code of its own.
select private.ensure_invite_code((select id from ids where name = 'fin'));
set local role service_role;
insert into out values ('att-self', to_jsonb(public.attach_referral(
  (select id from ids where name = 'fin'),
  (select code from public.referral_codes where user_id = (select id from ids where name = 'fin'))
)));
reset role;
select is((select v #>> '{}' from out where k = 'att-self'), 'self', 'nobody can refer themselves');

-- Inviters must be in good standing.
update public.profiles set status = 'suspended' where id = (select id from ids where name = 'bea');
set local role service_role;
insert into out values ('att-susp', to_jsonb(public.attach_referral((select id from ids where name = 'fin'), (select code from codes where name = 'bea'))));
reset role;
update public.profiles set status = 'active' where id = (select id from ids where name = 'bea');
select is((select v #>> '{}' from out where k = 'att-susp'), 'inviter_inactive', 'suspended members cannot invite');

-- Guessing codes through the cookie is throttled: 5 tries an hour per account.
set local role service_role;
select public.attach_referral((select id from ids where name = 'fin'), 'zzzzzzzzzz') from generate_series(1, 4);
insert into out values ('att-flood', to_jsonb(public.attach_referral((select id from ids where name = 'fin'), (select code from codes where name = 'bea'))));
reset role;
select is((select v #>> '{}' from out where k = 'att-flood'), 'rate_limited', 'too many tries and even a real code is refused for an hour');

-- ---------------------------------------------------------------------------
-- Rewards: finishing onboarding (the real RPC), then verification
-- ---------------------------------------------------------------------------
select pg_temp.prepare((select id from ids where name = 'eli'), 'Eli');
select pg_temp.login((select id from ids where name = 'eli'));
select is(public.complete_onboarding(), 'active', 'the invitee finishes onboarding');
reset role;
select is(pg_temp.stars((select id from ids where name = 'eli')), 3, 'the new member gets 3 stars');
select is(pg_temp.stars((select id from ids where name = 'ana')), 3, 'the inviter gets 3 stars');
select is((pg_temp.ref((select id from ids where name = 'eli'))).status, 'rewarded', 'the referral is rewarded');
select is(
  (select count(*)::integer from public.credit_ledger where ref like 'referral:%' and reason = 'grant'
     and user_id in (select id from ids where name in ('ana', 'eli'))),
  2, 'one ledger row each, as a grant'
);
select is(
  (select data ->> 'role' from public.notifications where user_id = (select id from ids where name = 'ana') and type = 'referral'),
  'inviter', 'the inviter is notified'
);
select is(
  (select data ->> 'name' from public.notifications where user_id = (select id from ids where name = 'eli') and type = 'referral'),
  'Ana', 'the new member is welcomed with the inviter''s name'
);
select is(
  (select data ? 'name' from public.notifications where user_id = (select id from ids where name = 'ana') and type = 'referral'),
  false, 'the inviter is never told who joined'
);

-- Idempotent: replaying the trigger, the function or the grant never pays twice.
update public.profiles set onboarded_at = null where id = (select id from ids where name = 'eli');
update public.profiles set onboarded_at = now() where id = (select id from ids where name = 'eli');
select private.qualify_referral((select id from ids where name = 'eli'));
select is(
  private.grant_referral_credit(
    (select id from ids where name = 'ana'), 'star', 3, 'referral:' || (pg_temp.ref((select id from ids where name = 'eli'))).id || ':inviter'
  ),
  false, 'a referral grant with the same ref is refused'
);
select is(pg_temp.stars((select id from ids where name = 'ana')), 3, 'the inviter still has exactly 3 stars');
select is(pg_temp.stars((select id from ids where name = 'eli')), 3, 'and the new member exactly 3');

-- Verified: the inviter gets a boost, once.
update public.profiles set verified_at = now() where id = (select id from ids where name = 'eli');
select is(pg_temp.boosts((select id from ids where name = 'ana')), 1, 'a verified invitee earns the inviter a boost');
update public.profiles set verified_at = null where id = (select id from ids where name = 'eli');
update public.profiles set verified_at = now() where id = (select id from ids where name = 'eli');
select is(pg_temp.boosts((select id from ids where name = 'ana')), 1, 'only once, even if verification is redone');
select is(
  (select count(*)::integer from public.notifications where user_id = (select id from ids where name = 'ana') and type = 'referral'),
  2, 'the inviter hears about each reward once'
);

-- Verified before finishing onboarding: the boost comes with the stars.
set local role service_role;
select public.attach_referral((select id from ids where name = 'gil'), (select code from codes where name = 'ana'));
reset role;
update public.profiles set verified_at = now() where id = (select id from ids where name = 'gil');
select is(pg_temp.boosts((select id from ids where name = 'ana')), 1, 'no boost before the invitee finishes onboarding');
select pg_temp.onboard((select id from ids where name = 'gil'), 'Gil', 'man', array['woman']::public.gender[]);
select is(pg_temp.stars((select id from ids where name = 'ana')), 6, 'stars when they finish');
select is(pg_temp.boosts((select id from ids where name = 'ana')), 2, 'and the boost with them');

-- What the Invite screen shows.
select pg_temp.login((select id from ids where name = 'ana'));
insert into out values ('ana3', public.get_my_invite());
reset role;
select is((select (v -> 'progress' ->> 'joined')::integer from out where k = 'ana3'), 2, 'joined counts invitees');
select is((select (v -> 'progress' ->> 'rewarded')::integer from out where k = 'ana3'), 2, 'rewarded counts paid invites');
select is((select (v -> 'progress' ->> 'this_month')::integer from out where k = 'ana3'), 2, 'and this month''s');
select is((select (v -> 'earned' ->> 'stars')::integer from out where k = 'ana3'), 6, 'stars earned');
select is((select (v -> 'earned' ->> 'boosts')::integer from out where k = 'ana3'), 2, 'boosts earned');
select is((select v -> 'referred_by' from out where k = 'ana3'), 'null'::jsonb, 'Ana joined on her own');
select pg_temp.login((select id from ids where name = 'eli'));
insert into out values ('eli1', public.get_my_invite());
reset role;
select is((select v -> 'referred_by' ->> 'name' from out where k = 'eli1'), 'Ana', 'the invitee sees who invited them');
select is((select (v -> 'referred_by' ->> 'stars')::integer from out where k = 'eli1'), 3, 'and their welcome stars');

-- ---------------------------------------------------------------------------
-- Monthly cap: 10 rewarded invites per inviter per calendar month
-- ---------------------------------------------------------------------------
insert into public.referrals (inviter_id, code, status, joined_at, qualified_at, inviter_reward_at)
select (select id from ids where name = 'bea'), (select code from codes where name = 'bea'), 'rewarded', now(), now(), now()
from generate_series(1, 10);
select private.ensure_invite_code((select id from ids where name = 'cal'));
insert into public.referrals (inviter_id, code, status, joined_at, qualified_at, inviter_reward_at)
values (
  (select id from ids where name = 'cal'),
  (select code from public.referral_codes where user_id = (select id from ids where name = 'cal')),
  'rewarded', now() - interval '40 days', now() - interval '40 days', date_trunc('month', now(), 'UTC') - interval '1 day'
);

set local role service_role;
select public.attach_referral((select id from ids where name = 'hux'), (select code from codes where name = 'bea'));
select public.attach_referral((select id from ids where name = 'ivo'), (select code from public.referral_codes where user_id = (select id from ids where name = 'cal')));
reset role;
select pg_temp.onboard((select id from ids where name = 'hux'), 'Hux', 'man', array['woman']::public.gender[]);
select pg_temp.onboard((select id from ids where name = 'ivo'), 'Ivo', 'man', array['woman']::public.gender[]);
select is((pg_temp.ref((select id from ids where name = 'hux'))).status, 'capped', 'the 11th invite this month is capped');
select is(pg_temp.stars((select id from ids where name = 'bea')), 0, 'the capped inviter earns nothing more');
select is(pg_temp.stars((select id from ids where name = 'hux')), 3, 'but the new member still gets their welcome stars');
select is((pg_temp.ref((select id from ids where name = 'ivo'))).status, 'rewarded', 'last month''s invites don''t count toward the cap');
select is(pg_temp.stars((select id from ids where name = 'cal')), 3, 'so that inviter is paid');
update public.profiles set verified_at = now() where id = (select id from ids where name = 'hux');
select is(pg_temp.boosts((select id from ids where name = 'bea')), 0, 'a capped invite earns no boost either');

-- ---------------------------------------------------------------------------
-- Guards at reward time
-- ---------------------------------------------------------------------------
-- The same email earned before (a deleted account): nobody is paid again.
insert into public.referrals (inviter_id, invitee_id, code, invitee_email_hash, status, joined_at, qualified_at, invitee_reward_at, inviter_reward_at)
values (
  (select id from ids where name = 'dov'), null, 'deletedacc', encode(extensions.digest('ref-jem@test.local', 'sha256'), 'hex'),
  'rewarded', now() - interval '60 days', now() - interval '60 days', now() - interval '60 days', now() - interval '60 days'
);
set local role service_role;
select public.attach_referral((select id from ids where name = 'jem'), (select code from codes where name = 'ana'));
reset role;
select pg_temp.onboard((select id from ids where name = 'jem'), 'Jem', 'man', array['woman']::public.gender[]);
select is((pg_temp.ref((select id from ids where name = 'jem'))).status, 'ineligible', 'an email that already earned can''t earn again');
select is((pg_temp.ref((select id from ids where name = 'jem'))).status_reason, 'repeat_invitee', '...and says why');
select is(pg_temp.stars((select id from ids where name = 'jem')), 0, 'no welcome stars the second time');
select is(pg_temp.stars((select id from ids where name = 'ana')), 6, 'and nothing for the inviter');

-- The inviter was suspended after the invite: the new member is still welcomed, the inviter isn't paid.
set local role service_role;
select public.attach_referral((select id from ids where name = 'kai'), (select code from public.referral_codes where user_id = (select id from ids where name = 'cal')));
reset role;
update public.profiles set status = 'suspended' where id = (select id from ids where name = 'cal');
select pg_temp.onboard((select id from ids where name = 'kai'), 'Kai', 'man', array['woman']::public.gender[]);
update public.profiles set status = 'active' where id = (select id from ids where name = 'cal');
select is((pg_temp.ref((select id from ids where name = 'kai'))).status_reason, 'inviter_inactive', 'only members in good standing earn');
select is(pg_temp.stars((select id from ids where name = 'cal')), 3, 'the suspended inviter got nothing for it');
select is(pg_temp.stars((select id from ids where name = 'kai')), 3, 'the new member still got their stars');

-- ---------------------------------------------------------------------------
-- Reversal: banned within 14 days
-- ---------------------------------------------------------------------------
-- Ana spends one of her 6 referral stars, then buys a pack of 3: balance 8.
insert into public.credit_ledger (user_id, kind, delta, reason, ref) values ((select id from ids where name = 'ana'), 'star', -1, 'spend', 'test');
set local role service_role;
select public.grant_credits((select id from ids where name = 'ana'), 'star', 3, 'cs_test_ref_pack');
reset role;
select is(pg_temp.stars((select id from ids where name = 'ana')), 8, 'setup: 6 earned, 1 spent, 3 bought');

-- Gil is banned: Ana loses what's left of that invite's rewards, never the stars she bought.
update public.profiles set status = 'banned' where id = (select id from ids where name = 'gil');
select is((pg_temp.ref((select id from ids where name = 'gil'))).status, 'reversed', 'banning the invitee within 14 days reverses the invite');
select is(pg_temp.stars((select id from ids where name = 'ana')), 5, 'the inviter''s unspent stars from it are taken back');
select is(pg_temp.boosts((select id from ids where name = 'ana')), 1, 'and the unspent boost');
select is(pg_temp.stars((select id from ids where name = 'gil')), 0, 'the banned member''s welcome stars too');

-- Eli (the older invite) is banned: of its 3 stars, 1 was spent (credits go oldest first), so 2 are
-- taken back and the purchased 3 stay. Ana already used the remaining boost: nothing below zero.
insert into public.credit_ledger (user_id, kind, delta, reason, ref) values ((select id from ids where name = 'ana'), 'boost', -1, 'spend', 'boost');
update public.profiles set status = 'banned' where id = (select id from ids where name = 'eli');
select is(pg_temp.stars((select id from ids where name = 'ana')), 3, 'only the unspent part comes back; purchased stars are never taken');
select is(pg_temp.boosts((select id from ids where name = 'ana')), 0, 'never below zero');
select is(
  (select -sum(delta)::integer from public.credit_ledger
   where reason = 'reversal' and kind = 'star' and user_id = (select id from ids where name = 'ana')
     and ref = 'referral:' || (pg_temp.ref((select id from ids where name = 'eli'))).id || ':inviter'),
  2, 'exactly the 2 unspent stars of that invite'
);
select ok(
  (select count(*) from public.credit_ledger where reason = 'reversal' and ref like 'referral:%' and delta > 0) = 0,
  'reversals only ever take'
);

-- Replaying the ban never takes twice.
update public.profiles set status = 'active' where id = (select id from ids where name = 'eli');
update public.profiles set status = 'banned' where id = (select id from ids where name = 'eli');
select is(pg_temp.stars((select id from ids where name = 'ana')), 3, 'a second ban changes nothing');

-- After 14 days the rewards stand.
update public.referrals set qualified_at = now() - interval '15 days' where invitee_id = (select id from ids where name = 'ivo');
update public.profiles set status = 'banned' where id = (select id from ids where name = 'ivo');
select is((pg_temp.ref((select id from ids where name = 'ivo'))).status, 'rewarded', 'a ban after 14 days keeps the rewards');
select is(pg_temp.stars((select id from ids where name = 'cal')), 3, 'the inviter keeps their stars');

-- Banned before finishing onboarding: the invite can never pay out.
set local role service_role;
select public.attach_referral((select id from ids where name = 'lev'), (select code from codes where name = 'bea'));
reset role;
update public.profiles set status = 'banned' where id = (select id from ids where name = 'lev');
update public.profiles set status = 'onboarding' where id = (select id from ids where name = 'lev');
select pg_temp.onboard((select id from ids where name = 'lev'), 'Lev', 'man', array['woman']::public.gender[]);
select is((pg_temp.ref((select id from ids where name = 'lev'))).status_reason, 'invitee_banned', 'a pending invite dies with a ban');
select is(pg_temp.stars((select id from ids where name = 'lev')), 0, 'and pays nothing later');

-- Deleting an account keeps the record (so the email can't earn twice) without the person.
delete from auth.users where id = (select id from ids where name = 'kai');
select is(
  (select count(*)::integer from public.referrals where invitee_id is null and invitee_email_hash = encode(extensions.digest('ref-kai@test.local', 'sha256'), 'hex')),
  1, 'a deleted invitee leaves an anonymous record behind'
);

-- ---------------------------------------------------------------------------
-- Admin
-- ---------------------------------------------------------------------------
select pg_temp.login((select id from ids where name = 'ana'));
select throws_ok(
  format($$ select public.admin_referral_summary(%L) $$, (select id from ids where name = 'ana')), '42501', null,
  'members cannot read referral stats'
);
select throws_ok($$ select public.admin_top_referrers() $$, '42501', null, 'or the leaderboard');
reset role;
select pg_temp.login((select id from ids where name = 'sam'));
insert into out values ('adm-ana', public.admin_referral_summary((select id from ids where name = 'ana')));
insert into out values ('adm-eli', public.admin_referral_summary((select id from ids where name = 'eli')));
insert into out values ('adm-top', public.admin_top_referrers(30, 25));
reset role;
select is((select (v -> 'totals' ->> 'joined')::integer from out where k = 'adm-ana'), 3, 'staff see how many joined');
select is((select (v -> 'totals' ->> 'reversed')::integer from out where k = 'adm-ana'), 2, 'and how many were reversed');
select is((select jsonb_array_length(v -> 'invitees') from out where k = 'adm-ana'), 3, 'and who, for review');
select is((select v -> 'referred_by' ->> 'name' from out where k = 'adm-eli'), 'Ana', 'staff see who referred a member');
select is(
  (select v -> 'referrers' -> 0 ->> 'id' from out where k = 'adm-top'),
  (select id::text from ids where name = 'bea'),
  'the top referrer leads the leaderboard'
);
select ok((select (v -> 'totals' ->> 'joined')::integer from out where k = 'adm-top') >= 17, 'program totals cover the window');

select * from finish();
rollback;
