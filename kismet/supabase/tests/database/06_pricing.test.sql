-- pgTAP: pricing ladder (tiers, weekly stars, credit ledger, packs, boosts, priority likes).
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

update public.app_config set show_demo_profiles = false, free_weekly_stars = 1, plus_weekly_stars = 5, select_weekly_stars = 10 where id = 1;

create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated, service_role;
insert into ids values
  ('fay', pg_temp.new_user('price-fay@test.local')),
  ('gus', pg_temp.new_user('price-gus@test.local')),
  ('hal', pg_temp.new_user('price-hal@test.local')),
  ('ike', pg_temp.new_user('price-ike@test.local')),
  ('jon', pg_temp.new_user('price-jon@test.local')),
  ('kit', pg_temp.new_user('price-kit@test.local'));
select pg_temp.onboard((select id from ids where name = 'fay'), 'Fay', 'woman', array['man']::public.gender[]);
select pg_temp.onboard(id, initcap(name), 'man', array['woman']::public.gender[]) from ids where name <> 'fay';

create temp table out (k text primary key, v jsonb);
grant all on out to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Tiers
-- ---------------------------------------------------------------------------
select is(public.member_tier((select id from ids where name = 'gus')), 'free', 'members start free');
insert into public.subscriptions (user_id, stripe_customer_id, stripe_subscription_id, status, plan, current_period_end)
values
  ((select id from ids where name = 'hal'), 'cus_hal', 'sub_hal', 'active', 'premium_monthly', now() + interval '30 days'),
  ((select id from ids where name = 'ike'), 'cus_ike', 'sub_ike', 'active', 'select_monthly', now() + interval '30 days'),
  ((select id from ids where name = 'jon'), 'cus_jon', 'sub_jon', 'canceled', 'select_monthly', now() - interval '1 day');
select is(public.member_tier((select id from ids where name = 'hal')), 'plus', 'Plus plans are Plus');
select is(public.member_tier((select id from ids where name = 'ike')), 'select', 'select_ plans are Select');
select is(public.member_tier((select id from ids where name = 'jon')), 'free', 'a canceled Select plan is free');
update public.profiles set premium_comp_until = now() + interval '3 days' where id = (select id from ids where name = 'kit');
select is(public.member_tier((select id from ids where name = 'kit')), 'plus', 'comped members are Plus');

select pg_temp.login((select id from ids where name = 'gus'));
select throws_ok($$ select public.member_tier(auth.uid()) $$, '42501', null, 'members cannot look up anyone''s tier');
reset role;

-- ---------------------------------------------------------------------------
-- Weekly stars, then purchased ones
-- ---------------------------------------------------------------------------
create temp table men as select id, name from ids where name in ('hal', 'ike', 'jon', 'kit');
grant all on men to authenticated;

select pg_temp.login((select id from ids where name = 'fay'));
insert into out values ('ent0', public.get_entitlements());
insert into out values ('star1', public.swipe((select id from ids where name = 'hal'), 'superlike'));
insert into out values ('star2', public.swipe((select id from ids where name = 'ike'), 'superlike'));
reset role;
select is((select v ->> 'tier' from out where k = 'ent0'), 'free', 'entitlements carry the tier');
select is((select (v ->> 'superlikes_left')::integer from out where k = 'ent0'), 1, 'free members get 1 star a week');
select is((select v ->> 'status' from out where k = 'star1'), 'ok', 'the weekly star sends');
select is((select v ->> 'status' from out where k = 'star2'), 'limit_reached', 'then the week''s stars are used up');
select ok(
  (select (v ->> 'resets_at')::timestamptz between now() + interval '6 days 23 hours' and now() + interval '7 days 1 minute' from out where k = 'star2'),
  'stars refill a week after the first one was sent'
);

-- A pack, granted twice for the same Checkout session (webhook retry + success page): counted once.
set local role service_role;
insert into out values ('grant1', public.grant_credits((select id from ids where name = 'fay'), 'star', 3, 'cs_test_pack_1'));
insert into out values ('grant2', public.grant_credits((select id from ids where name = 'fay'), 'star', 3, 'cs_test_pack_1'));
reset role;
select is((select (v ->> 'granted')::boolean from out where k = 'grant1'), true, 'a purchase grants stars');
select is((select (v ->> 'granted')::boolean from out where k = 'grant2'), false, '...exactly once per Checkout session');
select is((select (v ->> 'balance')::integer from out where k = 'grant2'), 3, 'the balance is 3');

select pg_temp.login((select id from ids where name = 'fay'));
select throws_ok(
  format($$ select public.grant_credits(%L, 'star', 100, 'cs_fake') $$, (select id from ids where name = 'fay')),
  '42501', null, 'members cannot grant themselves credits'
);
select throws_ok($$ insert into public.credit_ledger (user_id, kind, delta, reason) values (auth.uid(), 'star', 50, 'grant') $$, '42501', null, 'members cannot write the ledger');
insert into out values ('ent1', public.get_entitlements());
insert into out values ('star3', public.swipe((select id from ids where name = 'ike'), 'superlike'));
insert into out values ('ent2', public.get_entitlements());
reset role;
select is((select (v ->> 'superlikes_left')::integer from out where k = 'ent1'), 3, 'purchased stars count as stars left');
select is((select (v ->> 'star_credits')::integer from out where k = 'ent1'), 3, '...and are shown separately');
select is((select v ->> 'status' from out where k = 'star3'), 'ok', 'with the weekly star gone, a purchased one is spent');
select is((select (v ->> 'star_credits')::integer from out where k = 'ent2'), 2, 'one purchased star is used');
select ok(
  (select paid_star from public.swipes where swiper_id = (select id from ids where name = 'fay') and target_id = (select id from ids where name = 'ike')),
  'the swipe remembers it was paid for'
);
select is(
  (select count(*)::integer from public.credit_ledger where user_id = (select id from ids where name = 'fay')),
  2, 'the ledger is append-only: a purchase and a spend'
);

-- Members can read their own ledger and nobody else's.
select pg_temp.login((select id from ids where name = 'gus'));
select is((select count(*)::integer from public.credit_ledger), 0, 'members only see their own ledger');
reset role;

-- Rewinding a paid star gives it back (Plus can rewind).
update public.profiles set premium_comp_until = now() + interval '1 day' where id = (select id from ids where name = 'fay');
select pg_temp.login((select id from ids where name = 'fay'));
insert into out values ('rewind', public.rewind_last_swipe());
reset role;
select is((select v ->> 'status' from out where k = 'rewind'), 'ok', 'Plus rewinds the last swipe');
select is(private.credit_balance((select id from ids where name = 'fay'), 'star'), 3, 'a rewound paid star is refunded');
update public.profiles set premium_comp_until = null where id = (select id from ids where name = 'fay');

-- A refund takes back what's unspent, once.
set local role service_role;
select is(public.reverse_credits('cs_test_pack_1'), 3, 'a refund reverses the unspent stars');
select is(public.reverse_credits('cs_test_pack_1'), 0, '...only once');
reset role;
select is(private.credit_balance((select id from ids where name = 'fay'), 'star'), 0, 'the balance never goes below zero');

-- Plus and Select get more stars a week.
select pg_temp.login((select id from ids where name = 'hal'));
insert into out values ('hal_ent', public.get_entitlements());
reset role;
select pg_temp.login((select id from ids where name = 'ike'));
insert into out values ('ike_ent', public.get_entitlements());
reset role;
select is((select (v ->> 'superlikes_left')::integer from out where k = 'hal_ent'), 5, 'Plus gets 5 stars a week');
select is((select (v ->> 'superlikes_left')::integer from out where k = 'ike_ent'), 10, 'Select gets 10 stars a week');
select is((select v -> 'allowances' ->> 'select_stars' from out where k = 'ike_ent'), '10', 'allowances list every tier');

-- ---------------------------------------------------------------------------
-- Boosts
-- ---------------------------------------------------------------------------
select pg_temp.login((select id from ids where name = 'gus'));
insert into out values ('b_free', public.activate_boost());
reset role;
select is((select v ->> 'status' from out where k = 'b_free'), 'no_boosts', 'free members have no included boost');

set local role service_role;
select public.grant_credits((select id from ids where name = 'gus'), 'boost', 1, 'cs_test_boost_1');
reset role;
select pg_temp.login((select id from ids where name = 'gus'));
insert into out values ('b_paid', public.activate_boost());
reset role;
select is((select v ->> 'source' from out where k = 'b_paid'), 'credit', 'anyone can use a purchased boost');
select is(private.credit_balance((select id from ids where name = 'gus'), 'boost'), 0, '...which is spent');

select pg_temp.login((select id from ids where name = 'hal'));
insert into out values ('b_plus1', public.activate_boost());
reset role;
update public.profiles set boost_ends_at = now() - interval '1 minute' where id = (select id from ids where name = 'hal');
select pg_temp.login((select id from ids where name = 'hal'));
insert into out values ('b_plus2', public.activate_boost());
reset role;
select is((select v ->> 'source' from out where k = 'b_plus1'), 'included', 'Plus includes a boost');
select is((select v ->> 'status' from out where k = 'b_plus2'), 'cooldown', '...once a month');
select ok(
  (select (v ->> 'available_at')::timestamptz > now() + interval '29 days' from out where k = 'b_plus2'),
  'the next included Plus boost is a month away'
);

select pg_temp.login((select id from ids where name = 'ike'));
insert into out values ('b_sel', public.activate_boost());
reset role;
update public.boosts set started_at = now() - interval '8 days' where user_id = (select id from ids where name = 'ike');
update public.profiles set boost_ends_at = null where id = (select id from ids where name = 'ike');
select pg_temp.login((select id from ids where name = 'ike'));
insert into out values ('b_sel2', public.activate_boost());
reset role;
select is((select v ->> 'status' from out where k = 'b_sel2'), 'ok', 'Select gets a boost every week');

-- ---------------------------------------------------------------------------
-- Priority likes from Select members
-- ---------------------------------------------------------------------------
insert into public.swipes (swiper_id, target_id, action, created_at) values
  ((select id from ids where name = 'ike'), (select id from ids where name = 'fay'), 'like', now() - interval '2 hours'),
  ((select id from ids where name = 'kit'), (select id from ids where name = 'fay'), 'like', now() - interval '1 hour');
update public.profiles set premium_comp_until = now() + interval '1 day' where id = (select id from ids where name = 'fay');
select pg_temp.login((select id from ids where name = 'fay'));
insert into out values ('likes', public.get_likes_received(20));
reset role;
select is(
  (select v -> 'items' -> 0 -> 'profile' ->> 'name' from out where k = 'likes'), 'Ike',
  'a Select member''s like is shown first, even when older'
);
select is((select v -> 'items' -> 0 ->> 'priority' from out where k = 'likes'), 'true', '...and marked as priority');

select * from finish();
rollback;
