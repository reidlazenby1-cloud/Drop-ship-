-- Local development only: runs on `supabase db reset`, never on hosted projects.
-- Demo profiles (created by `npm run seed`) are visible locally; production keeps this false.
update public.app_config set show_demo_profiles = true where id = 1;

-- Local email worker: pg_cron calls the Next.js dev server every minute (emails land in Mailpit,
-- http://127.0.0.1:54324). The secret must match CRON_SECRET in .env.local.
select vault.create_secret('http://host.docker.internal:3000', 'spotter_app_url')
where not exists (select 1 from vault.secrets where name = 'spotter_app_url');
select vault.create_secret('local-dev-cron-secret', 'spotter_cron_secret')
where not exists (select 1 from vault.secrets where name = 'spotter_cron_secret');
