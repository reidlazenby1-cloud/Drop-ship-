-- pgTAP: selfie verification (poses, submission, review, badge, filter, ranking).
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

update public.app_config set show_demo_profiles = false where id = 1;

create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated, service_role;
insert into ids values
  ('vic', pg_temp.new_user('ver-vic@test.local')),
  ('wes', pg_temp.new_user('ver-wes@test.local')),
  ('xan', pg_temp.new_user('ver-xan@test.local')),
  ('mod', pg_temp.new_user('ver-mod@test.local'));
select pg_temp.onboard((select id from ids where name = 'vic'), 'Vic', 'woman', array['man']::public.gender[]);
select pg_temp.onboard((select id from ids where name = 'wes'), 'Wes', 'man', array['woman']::public.gender[]);
select pg_temp.onboard((select id from ids where name = 'xan'), 'Xan', 'man', array['woman']::public.gender[]);
select pg_temp.onboard((select id from ids where name = 'mod'), 'Mod', 'woman', array['man']::public.gender[]);
update public.profiles set role = 'admin' where id = (select id from ids where name = 'mod');

create temp table out (k text primary key, v jsonb);
grant all on out to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Starting: a random pose, fixed for 15 minutes
-- ---------------------------------------------------------------------------
select pg_temp.login((select id from ids where name = 'wes'));
select is((public.get_verification() ->> 'status'), 'none', 'members start unverified');
insert into out values ('start1', public.start_verification());
reset role;
select is((select v ->> 'status' from out where k = 'start1'), 'awaiting_photo', 'starting hands out a pose');
select ok(
  (select v ->> 'pose' from out where k = 'start1') = any (private.verification_poses()), 'the pose is one of the known poses'
);

select pg_temp.login((select id from ids where name = 'wes'));
insert into out values ('get1', public.get_verification());
insert into out values ('start2', public.start_verification());
reset role;
select is((select v ->> 'pose' from out where k = 'get1'), (select v ->> 'pose' from out where k = 'start1'), 'the open pose is shown again');
select isnt((select v ->> 'pose' from out where k = 'start2'), (select v ->> 'pose' from out where k = 'start1'), 'a restart never repeats the last pose');
select is(
  (select count(*)::integer from public.verifications where user_id = (select id from ids where name = 'wes') and status = 'awaiting_photo'),
  1, 'only one open attempt at a time'
);

-- Members can't read or write the table, or submit for themselves.
select pg_temp.login((select id from ids where name = 'wes'));
select throws_ok($$ select count(*) from public.verifications $$, '42501', null, 'members cannot read verifications');
select throws_ok(
  format($$ select public.submit_verification(%L, %L, %L) $$, (select id from ids where name = 'wes'), (select (v ->> 'id')::uuid from out where k = 'start2'), (select id from ids where name = 'wes') || '/x.jpg'),
  '42501', null, 'members cannot submit directly (only the server can)'
);
select throws_ok($$ update public.profiles set verified_at = now() where id = auth.uid() $$, '42501', null, 'members cannot mark themselves verified');
reset role;

-- ---------------------------------------------------------------------------
-- Submitting (as the server)
-- ---------------------------------------------------------------------------
set local role service_role;
select throws_ok(
  format($$ select public.submit_verification(%L, %L, %L) $$, (select id from ids where name = 'wes'), (select (v ->> 'id')::uuid from out where k = 'start2'), (select id from ids where name = 'xan') || '/x.jpg'),
  'P0001', 'invalid_path', 'the selfie must live in the member''s own folder'
);
select throws_ok(
  format($$ select public.submit_verification(%L, %L, %L) $$, (select id from ids where name = 'xan'), (select (v ->> 'id')::uuid from out where k = 'start2'), (select id from ids where name = 'xan') || '/x.jpg'),
  'P0001', 'verification_not_found', 'an attempt can only be submitted for its owner'
);
select lives_ok(
  format($$ select public.submit_verification(%L, %L, %L) $$, (select id from ids where name = 'wes'), (select (v ->> 'id')::uuid from out where k = 'start2'), (select id from ids where name = 'wes') || '/' || (select v ->> 'id' from out where k = 'start2') || '.jpg'),
  'the server submits the selfie'
);
reset role;

select pg_temp.login((select id from ids where name = 'wes'));
select is((public.get_verification() ->> 'status'), 'pending', 'the member sees it is in review');
select throws_ok($$ select public.start_verification() $$, 'P0001', 'verification_pending', 'no new pose while one is in review');
reset role;

-- Stale poses expire.
select pg_temp.login((select id from ids where name = 'xan'));
insert into out values ('xan1', public.start_verification());
reset role;
update public.verifications set created_at = now() - interval '16 minutes' where id = (select (v ->> 'id')::uuid from out where k = 'xan1');
set local role service_role;
select throws_ok(
  format($$ select public.submit_verification(%L, %L, %L) $$, (select id from ids where name = 'xan'), (select (v ->> 'id')::uuid from out where k = 'xan1'), (select id from ids where name = 'xan') || '/y.jpg'),
  'P0001', 'verification_expired', 'a pose older than 15 minutes cannot be submitted'
);
reset role;

-- ---------------------------------------------------------------------------
-- Review
-- ---------------------------------------------------------------------------
select pg_temp.login((select id from ids where name = 'vic'));
select throws_ok($$ select public.admin_verification_queue(10) $$, null, null, 'members cannot see the queue');
reset role;

select pg_temp.login((select id from ids where name = 'mod'));
insert into out values ('queue', public.admin_verification_queue(10));
reset role;
create temp table q as
  select e as item from out, jsonb_array_elements(v) e where k = 'queue' and e ->> 'user_id' = (select id::text from ids where name = 'wes');
select is((select count(*)::integer from q), 1, 'the queue holds the submitted selfie');
select is((select item ->> 'display_name' from q), 'Wes', '...with who sent it');
select is(jsonb_array_length((select item -> 'photos' from q)), 1, '...and their profile photos to compare');

select pg_temp.login((select id from ids where name = 'mod'));
select throws_ok(
  format($$ select public.admin_review_verification(%L, false, null) $$, (select (v ->> 'id')::uuid from out where k = 'start2')),
  'P0001', 'reason_required', 'a rejection needs a reason'
);
insert into out values ('review', public.admin_review_verification((select (v ->> 'id')::uuid from out where k = 'start2'), true));
reset role;
select is(
  (select v ->> 'path' from out where k = 'review'),
  (select id from ids where name = 'wes') || '/' || (select v ->> 'id' from out where k = 'start2') || '.jpg',
  'review returns the selfie path so the server can delete it'
);
select ok((select verified_at is not null from public.profiles where id = (select id from ids where name = 'wes')), 'approval verifies the member');
select is(
  (select selfie_path from public.verifications where id = (select (v ->> 'id')::uuid from out where k = 'start2')),
  null, 'the selfie path is forgotten once reviewed'
);
select ok(
  exists (select 1 from public.notifications where user_id = (select id from ids where name = 'wes') and type = 'verification' and data ->> 'status' = 'approved'),
  'the member is told'
);
select ok(
  exists (select 1 from public.admin_actions where action = 'verification.approve' and target_user_id = (select id from ids where name = 'wes')),
  'the decision is audited'
);

select pg_temp.login((select id from ids where name = 'mod'));
select throws_ok(
  format($$ select public.admin_review_verification(%L, true) $$, (select (v ->> 'id')::uuid from out where k = 'start2')),
  'P0001', 'verification_not_pending', 'a selfie is reviewed once'
);
reset role;

select pg_temp.login((select id from ids where name = 'wes'));
select is((public.get_verification() ->> 'status'), 'approved', 'verified members see their badge');
select throws_ok($$ select public.start_verification() $$, 'P0001', 'already_verified', 'verified members cannot start again');
reset role;

-- ---------------------------------------------------------------------------
-- Badge, filter and ranking
-- ---------------------------------------------------------------------------
select pg_temp.login((select id from ids where name = 'vic'));
insert into out values ('deck1', public.discover_profiles(20));
reset role;
select is(
  (select (c ->> 'verified')::boolean from out, jsonb_array_elements(v) c where k = 'deck1' and c ->> 'name' = 'Wes'),
  true, 'cards carry the badge'
);
select is(
  (select (c ->> 'verified')::boolean from out, jsonb_array_elements(v) c where k = 'deck1' and c ->> 'name' = 'Xan'),
  false, '...and only for verified members'
);

select pg_temp.login((select id from ids where name = 'vic'));
update public.profiles set pref_verified_only = true where id = auth.uid();
insert into out values ('deck2', public.discover_profiles(20));
reset role;
select is(
  (select array_agg(c ->> 'name') from out, jsonb_array_elements(v) c where k = 'deck2'),
  array['Wes'], 'the verified-only filter is free and hides everyone else'
);

-- Revoking
select pg_temp.login((select id from ids where name = 'mod'));
select throws_ok(
  format($$ select public.admin_revoke_verification(%L, '') $$, (select id from ids where name = 'wes')),
  'P0001', 'reason_required', 'revoking needs a reason'
);
select lives_ok(
  format($$ select public.admin_revoke_verification(%L, 'Confirmed fake profile report') $$, (select id from ids where name = 'wes')),
  'staff can remove a badge'
);
reset role;
select ok((select verified_at is null from public.profiles where id = (select id from ids where name = 'wes')), 'the badge is gone');
select pg_temp.login((select id from ids where name = 'wes'));
select is((public.get_verification() ->> 'status'), 'none', 'they can verify again');
reset role;

select * from finish();
rollback;
