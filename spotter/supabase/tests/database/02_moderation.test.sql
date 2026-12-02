-- pgTAP: moderation, admin tools and notification privacy.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select * from no_plan();

create or replace function pg_temp.new_member(p_email text, p_name text, p_gender public.gender, p_show public.gender[])
returns uuid language plpgsql as $$
declare v_id uuid := gen_random_uuid();
begin
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values (v_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', p_email, '', now(), '{"provider":"email"}', '{"birthdate":"1994-04-04"}', now(), now());
  update public.profiles set display_name = p_name, gender = p_gender, show_me = p_show, city_id = 4671654,
    interests = array['coffee','dogs','hiking'], split = array['push','pull','legs','rest','push','pull','rest']::public.training_focus[],
    train_window = 'early', train_styles = array['powerlifting'], train_level = 'consistent', status = 'active', onboarded_at = now()
  where id = v_id;
  insert into public.photos (user_id, path, thumb_path, blur_data_url, width, height, position, status)
  values (v_id, v_id || '/p.jpg', v_id || '/p_t.jpg', 'data:,', 1080, 1350, 0, 'approved');
  return v_id;
end $$;

create or replace function pg_temp.login(p_id uuid)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;

create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated;
insert into ids values
  ('mod', pg_temp.new_member('mod@test.local', 'Moderator', 'woman', array['man']::public.gender[])),
  ('kim', pg_temp.new_member('kim@test.local', 'Kim', 'woman', array['man']::public.gender[])),
  ('lou', pg_temp.new_member('lou@test.local', 'Lou', 'man', array['woman']::public.gender[])),
  ('max', pg_temp.new_member('max@test.local', 'Max', 'man', array['woman']::public.gender[])),
  ('ned', pg_temp.new_member('ned@test.local', 'Ned', 'man', array['woman']::public.gender[])),
  ('ola', pg_temp.new_member('ola@test.local', 'Ola', 'woman', array['man']::public.gender[])),
  ('pia', pg_temp.new_member('pia@test.local', 'Pia', 'woman', array['man']::public.gender[]));
update public.profiles set role = 'admin' where id = (select id from ids where name = 'mod');

-- ---------------------------------------------------------------------------
-- Photo moderation
-- ---------------------------------------------------------------------------
insert into public.photos (user_id, path, thumb_path, blur_data_url, width, height, position, status)
values ((select id from ids where name = 'kim'), (select id from ids where name = 'kim') || '/pending.jpg', (select id from ids where name = 'kim') || '/pending_t.jpg', 'data:,', 1080, 1350, 1, 'pending');

select pg_temp.login((select id from ids where name = 'lou'));
select is((select count(*)::int from public.photos where user_id = (select id from ids where name = 'kim')), 1, 'pending photos are invisible to other members');
select throws_ok($$ select public.admin_photo_queue() $$, '42501', 'forbidden', 'members cannot open the photo queue');
reset role;

select pg_temp.login((select id from ids where name = 'mod'));
select ok(jsonb_array_length(public.admin_photo_queue()) >= 1, 'admins see the pending queue');
select is(
  public.admin_review_photo((select id from public.photos where path like '%/pending.jpg'), true) ->> 'status',
  'approved', 'approving a photo'
);
reset role;
select is((select status::text from public.photos where path like '%/pending.jpg'), 'approved', 'photo is approved');
select ok(exists (select 1 from public.notifications where user_id = (select id from ids where name = 'kim') and type = 'photo_approved'), 'owner is notified of approval');
select ok(exists (select 1 from public.admin_actions where action = 'photo.approve'), 'approval is audit-logged');

select pg_temp.login((select id from ids where name = 'mod'));
select is(
  public.admin_review_photo((select id from public.photos where path like '%/pending.jpg'), false, 'Text, links or contact info') ->> 'status',
  'rejected', 'rejecting deletes the photo row'
);
reset role;
select ok(not exists (select 1 from public.photos where path like '%/pending.jpg'), 'rejected photo is gone');
select ok(exists (select 1 from public.notifications where user_id = (select id from ids where name = 'kim') and type = 'photo_rejected'), 'owner is told why');

-- ---------------------------------------------------------------------------
-- Reports: auto-hide after 3 independent reports, underage hides immediately
-- ---------------------------------------------------------------------------
select pg_temp.login((select id from ids where name = 'kim'));
select lives_ok(format($$ select public.report_user(%L, 'spam_scam', 'asked for crypto', 'profile') $$, (select id from ids where name = 'lou')), 'first report');
reset role;
select is((select hidden_pending_review from public.profiles where id = (select id from ids where name = 'lou')), false, 'one report does not hide a profile');
select pg_temp.login((select id from ids where name = 'ola'));
select lives_ok(format($$ select public.report_user(%L, 'spam_scam', null, 'profile') $$, (select id from ids where name = 'lou')), 'second report');
reset role;
select pg_temp.login((select id from ids where name = 'pia'));
select lives_ok(format($$ select public.report_user(%L, 'harassment', null, 'profile') $$, (select id from ids where name = 'lou')), 'third report');
reset role;
select is((select hidden_pending_review from public.profiles where id = (select id from ids where name = 'lou')), true, 'three independent reports hide the profile pending review');

select pg_temp.login((select id from ids where name = 'ola'));
select lives_ok(format($$ select public.report_user(%L, 'underage', 'says they are 16', 'profile') $$, (select id from ids where name = 'max')), 'underage report');
reset role;
select is((select hidden_pending_review from public.profiles where id = (select id from ids where name = 'max')), true, 'a single underage report hides immediately');

select pg_temp.login((select id from ids where name = 'mod'));
select is((public.admin_reports('open') -> 0 ->> 'reason'), 'underage', 'underage reports sort to the top of the queue');
select lives_ok(
  format($$ select public.admin_resolve_report(%L, 'dismissed', 'none', 'ID checked') $$,
    (select id from public.reports where reported_id = (select id from ids where name = 'max'))),
  'dismissing the only open report'
);
reset role;
select is((select hidden_pending_review from public.profiles where id = (select id from ids where name = 'max')), false, 'dismissing the last open report lifts the automatic hide');

-- ---------------------------------------------------------------------------
-- Suspend / ban / reinstate
-- ---------------------------------------------------------------------------
select pg_temp.login((select id from ids where name = 'mod'));
select is(public.admin_set_user_status((select id from ids where name = 'ned'), 'suspend', 'spam', 7) ->> 'status', 'suspended', 'suspend for 7 days');
select throws_ok(format($$ select public.admin_set_user_status(%L, 'suspend', 'x', 0) $$, (select id from ids where name = 'ned')), 'P0001', 'invalid_duration', 'suspensions need a duration');
select is(public.admin_set_user_status((select id from ids where name = 'lou'), 'ban', 'scam') ->> 'status', 'banned', 'ban');
reset role;
select ok(exists (select 1 from private.banned_emails where email_hash = encode(extensions.digest('lou@test.local', 'sha256'), 'hex')), 'banned email is blocklisted');
select is((select count(*)::int from public.reports where reported_id = (select id from ids where name = 'lou') and status = 'open'), 0, 'banning resolves their open reports');

select pg_temp.login((select id from ids where name = 'kim'));
select is(public.get_profile((select id from ids where name = 'ned')), null, 'suspended members are invisible');
select is(
  (select count(*)::int from jsonb_array_elements(public.discover_profiles(50)) c where (c ->> 'id')::uuid = (select id from ids where name = 'ned')),
  0, 'suspended members are out of discovery'
);
reset role;

select pg_temp.login((select id from ids where name = 'ned'));
select throws_ok(format($$ select public.swipe(%L, 'like') $$, (select id from ids where name = 'pia')), 'P0001', 'account_not_active', 'suspended members cannot swipe');
reset role;

select pg_temp.login((select id from ids where name = 'mod'));
select is(public.admin_set_user_status((select id from ids where name = 'ned'), 'reinstate', 'appeal granted') ->> 'status', 'active', 'reinstate');
select throws_ok(format($$ select public.admin_set_user_status(%L, 'ban', 'x') $$, (select id from ids where name = 'mod')), 'P0001', 'cannot_moderate_self', 'admins cannot ban themselves');
select ok((public.admin_update_config('{"free_daily_likes": 30}') ).free_daily_likes = 30, 'admins can change config');
reset role;
select pg_temp.login((select id from ids where name = 'kim'));
select throws_ok($$ select public.admin_update_config('{"auto_approve_photos": true}') $$, '42501', 'forbidden', 'members cannot change config');
select throws_ok($$ update public.app_config set auto_approve_photos = true $$, '42501', null, 'members cannot write config directly');
reset role;

-- ---------------------------------------------------------------------------
-- Notification privacy: likes never reveal the liker in the feed
-- ---------------------------------------------------------------------------
select pg_temp.login((select id from ids where name = 'max'));
select is(public.swipe((select id from ids where name = 'pia'), 'like') ->> 'status', 'ok', 'Max likes Pia');
reset role;
select pg_temp.login((select id from ids where name = 'pia'));
select is(
  (select n -> 'actor' from jsonb_array_elements(public.get_notifications()) n where n ->> 'type' = 'like' limit 1),
  'null'::jsonb, 'a like notification never includes who liked you'
);
select is((select count(*)::int from public.notifications where type = 'like' and actor_id is not null), 0, 'like notifications do not store the liker');
reset role;

-- ---------------------------------------------------------------------------
-- Probing: members can't learn other members' billing or block status
-- ---------------------------------------------------------------------------
insert into public.blocks (blocker_id, blocked_id)
values ((select id from ids where name = 'ola'), (select id from ids where name = 'lou'))
on conflict do nothing;
select pg_temp.login((select id from ids where name = 'kim'));
select throws_ok(format($$ select public.is_premium(%L) $$, (select id from ids where name = 'max')), '42501', null, 'members cannot check whether someone else pays');
select is(public.is_blocked_pair((select id from ids where name = 'ola'), (select id from ids where name = 'lou')), false, 'members cannot probe blocks between other people');
reset role;
select set_config('request.jwt.claims', '', true);
select is(public.is_blocked_pair((select id from ids where name = 'ola'), (select id from ids where name = 'lou')), true, 'server-side checks still see the block');

select * from finish();
rollback;
