-- Local development only: runs on `supabase db reset`, never on hosted projects.
-- Demo profiles (created by `npm run seed`) are visible locally; production keeps this false.
update public.app_config set show_demo_profiles = true where id = 1;
