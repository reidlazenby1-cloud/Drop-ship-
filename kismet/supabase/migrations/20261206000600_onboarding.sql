-- =============================================================================
-- Onboarding v2: progress that survives a refresh, a closed tab or a new device, and the
-- real numbers behind the Same Page quiz.
--
-- - public.onboarding_progress: one row per member. The step they're on, the furthest step they've
--   reached, their unsaved input (owner-only, cleared once the profile is complete) and when they first
--   reached each step (the activation funnel, see docs/ONBOARDING.md).
-- - public.save_onboarding_progress(): the only way to write it.
-- - public.same_page_answer_shares(): what share of members gave each quiz answer, for "you and 34% of
--   members said the same". Server-only (service role), real members only, never below a minimum sample.
-- =============================================================================

create table public.onboarding_progress (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  step text not null check (step ~ '^[a-z][a-z_]{0,31}$'),
  furthest text not null check (furthest ~ '^[a-z][a-z_]{0,31}$'),
  draft jsonb not null default '{}'::jsonb
    check (jsonb_typeof(draft) = 'object' and octet_length(draft::text) <= 16384),
  -- {"<step>": "<first reached at>"}: where people drop off, without an analytics vendor.
  reached jsonb not null default '{}'::jsonb check (jsonb_typeof(reached) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index onboarding_progress_updated_idx on public.onboarding_progress (updated_at desc);

alter table public.onboarding_progress enable row level security;
revoke all on public.onboarding_progress from anon, authenticated;

-- Members read their own row (the page loader does); writes go through the function below. The draft
-- holds unsaved, unmoderated text, so not even staff read it through the API.
grant select on public.onboarding_progress to authenticated;
create policy "onboarding_progress: read own" on public.onboarding_progress
  for select to authenticated
  using (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- Save where the member is. Called on every step change and, debounced, while they type.
--   p_step      the step on screen (also stamped into `reached` the first time)
--   p_furthest  the furthest step reached; null keeps the stored value
--   p_draft     unsaved input as a JSON object (max 16 KB); null keeps the stored draft
-- Once the profile is complete the draft is always emptied: the steps after that (the reveal) only
-- record where the member is.
-- -----------------------------------------------------------------------------
create or replace function public.save_onboarding_progress(
  p_step text,
  p_furthest text default null,
  p_draft jsonb default null
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_status public.profile_status;
  v_draft jsonb := p_draft;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  -- A plain read, not private.require_member(): this runs while people type, so it must not lock the profile row.
  select status into v_status from public.profiles where id = v_uid;
  if v_status is null then
    raise exception 'profile_missing' using errcode = 'P0001';
  end if;
  if v_status not in ('onboarding', 'active', 'paused') then
    raise exception 'account_not_active' using errcode = 'P0001';
  end if;
  if p_step is null or p_step !~ '^[a-z][a-z_]{0,31}$' then
    raise exception 'invalid_onboarding_step' using errcode = 'P0001';
  end if;
  if p_furthest is not null and p_furthest !~ '^[a-z][a-z_]{0,31}$' then
    raise exception 'invalid_onboarding_step' using errcode = 'P0001';
  end if;
  if v_status <> 'onboarding' then
    v_draft := '{}'::jsonb;
  elsif v_draft is not null and (jsonb_typeof(v_draft) <> 'object' or octet_length(v_draft::text) > 16384) then
    raise exception 'onboarding_draft_invalid' using errcode = 'P0001';
  end if;

  insert into public.onboarding_progress as o (user_id, step, furthest, draft, reached)
  values (v_uid, p_step, coalesce(p_furthest, p_step), coalesce(v_draft, '{}'::jsonb), jsonb_build_object(p_step, now()))
  on conflict (user_id) do update
  set step = excluded.step,
      furthest = coalesce(p_furthest, o.furthest),
      draft = coalesce(v_draft, o.draft),
      reached = case when o.reached ? p_step then o.reached else o.reached || jsonb_build_object(p_step, now()) end,
      updated_at = now();
end;
$$;

-- -----------------------------------------------------------------------------
-- Answer shares for the Same Page quiz: the percentage of members (active, finished onboarding, never
-- demo profiles) who gave each answer, rounded to whole percent. Returns an empty object until there are
-- at least p_min_sample members, so a small community never shows misleading or identifying numbers.
-- Percentages are of all those members, so "34% of members said the same" reads literally.
-- Service role only: the app caches it server-side for an hour.
-- -----------------------------------------------------------------------------
create or replace function public.same_page_answer_shares(p_min_sample integer default 100)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with members as materialized (
    select p.looking_for::text as looking_for, p.kids::text as kids, p.drinking::text as drinking,
           p.smoking::text as smoking, p.interests
    from public.profiles p
    where p.status = 'active' and not p.is_demo and p.onboarded_at is not null
  ),
  total as (select count(*)::numeric as n from members),
  answers as (
    select 'looking_for' as question, looking_for as answer from members where looking_for is not null
    union all select 'kids', kids from members where kids is not null
    union all select 'drinking', drinking from members where drinking is not null
    union all select 'smoking', smoking from members where smoking is not null
    union all select 'interests', i from members m, unnest(m.interests) i
  ),
  shares as (
    select a.question, a.answer, round(100 * count(*) / t.n)::integer as pct
    from answers a, total t
    group by a.question, a.answer, t.n
  )
  select case
    when (select n from total) = 0 or (select n from total) < greatest(coalesce(p_min_sample, 100), 1) then '{}'::jsonb
    else (
      select jsonb_build_object(
        'looking_for', '{}'::jsonb, 'kids', '{}'::jsonb, 'drinking', '{}'::jsonb, 'smoking', '{}'::jsonb,
        'interests', '{}'::jsonb
      ) || coalesce(jsonb_object_agg(q.question, q.answers), '{}'::jsonb)
      from (select question, jsonb_object_agg(answer, pct) as answers from shares group by question) q
    )
  end;
$$;

revoke all on function public.save_onboarding_progress(text, text, jsonb) from public, anon;
revoke all on function public.same_page_answer_shares(integer) from public, anon, authenticated;
grant execute on function public.save_onboarding_progress(text, text, jsonb) to authenticated;
grant execute on function public.same_page_answer_shares(integer) to service_role;
