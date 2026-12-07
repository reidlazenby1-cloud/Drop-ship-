# Kismet

**Dating without the guesswork.** Kismet is a mobile-first dating web app that shows people what someone is looking for, what they have in common and how well they fit, _before_ they match. It's an installable PWA with a marketing site, dating guides, realtime chat, a paid tier (Kismet Plus), moderation tools and an admin dashboard.

- **Stack:** Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS v4 + shadcn/ui · Motion · Supabase (Postgres, RLS, Auth, Realtime, Storage, pg_cron, Vault) · Stripe · Resend · Vercel.
- **Deploying:** [docs/DEPLOY.md](docs/DEPLOY.md). **Before launch:** [docs/LAUNCH_CHECKLIST.md](docs/LAUNCH_CHECKLIST.md). **Releasing:** [docs/RELEASE.md](docs/RELEASE.md). **Every setting:** [.env.example](.env.example).
- **How each system works:** [Onboarding](docs/ONBOARDING.md) · [Referrals](docs/REFERRALS.md) · [Lifecycle reminders](docs/LIFECYCLE.md) · [Analytics and experiments](docs/ANALYTICS.md) · [Trust and safety](docs/SAFETY.md) · [Security](docs/SECURITY.md) · [SEO](docs/SEO.md).

---

## Contents

1. [What's in the product](#whats-in-the-product)
2. [Same Page, the signature feature](#same-page-the-signature-feature)
3. [Free, Kismet Plus and Kismet Select](#free-kismet-plus-and-kismet-select)
4. [Run it locally](#run-it-locally)
5. [Scripts](#scripts)
6. [Testing](#testing)
7. [Architecture](#architecture)
8. [Decisions we made](#decisions-we-made)
9. [Renaming the brand](#renaming-the-brand)
10. [The six-figure playbook](#the-six-figure-playbook)

---

## What's in the product

| Area           | What it does                                                                                                                                                                                                               | Where                                                                             |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Website        | Landing page (hero, how it works, Same Page demo, pricing, FAQ, CTA), safety center, community guidelines, terms, privacy, four long-form dating guides, sitemap, robots, OG images, structured data                       | `src/app/(marketing)`, `src/components/marketing`, `src/config/guides.ts`         |
| Sign-in        | Email one-time code (6 digits, 15 minutes), no passwords; optional Google sign-in; per-IP and per-email throttles                                                                                                          | `src/app/(auth)`, `src/app/auth`, `supabase/templates`                            |
| 18+ gate       | Date of birth at onboarding; anyone under 18 is deleted immediately and locked out for 24 hours; DOB can't be edited afterwards                                                                                            | `set_birthdate`, `src/lib/server/underage.ts`, `src/app/(auth)/age-restricted`    |
| Onboarding     | Five resumable chapters (you, intentions, photos, prompts, Same Page quiz) with a prompt coach and photo tips, then a reveal of your first real picks                                                                      | `src/app/onboarding`, `src/components/onboarding`                                 |
| Profiles       | Up to 6 photos (drag to reorder, cover photo first), 3 prompts, interests, lifestyle, intentions; pause your profile any time                                                                                              | `src/app/(app)/profile`, `src/components/profile`                                 |
| Discover       | Swipe deck and a grid view, tap-through photo slides, a details slide with the Same Page breakdown, pass / like / star, rewind (Plus)                                                                                      | `src/app/(app)/discover`, `src/components/discover`                               |
| Today          | Today's Kismet: the day's strongest Same Page matches with the reasons you fit, three free and six with Plus, refreshed at local midnight                                                                                  | `src/app/(app)/today`, `src/components/today`                                     |
| Likes          | Like with an optional comment on a photo or prompt; "Likes you" inbox (revealed with Plus, blurred teaser otherwise; stars are always revealed)                                                                            | `src/app/(app)/likes`, `swipe`, `get_likes_received`                              |
| Matches + chat | Match celebration ("It's kismet."), realtime chat with read receipts, reactions, photo messages after the first reply, icebreakers, unmatch                                                                                | `src/app/(app)/matches`, `src/components/chat`, `send_message`                    |
| Notifications  | In-app notification center, unread badges, web push (matches, messages, likes, stars; app-icon badge), email notifications batched by a worker, one-click unsubscribe                                                      | `src/app/(app)/notifications`, `src/app/api/push`, `src/app/api/cron/notify`      |
| Kismet Plus    | Stripe Checkout (monthly, quarterly, annual), Billing Portal, webhooks, entitlements in Postgres                                                                                                                           | `src/app/(app)/premium`, `src/app/api/stripe`, `scripts/stripe-setup.ts`          |
| Safety         | Report and block from any profile or chat, first-message filters, photo review queue, safety center, first-match safety tips                                                                                               | `report_user`, `block_user`, `assert_clean_opener`, `src/app/(marketing)/safety`  |
| Verification   | Selfie check with a random pose on the live camera, reviewed side by side with profile photos, selfie deleted after review; Verified badge on every card and chat, a free Verified-only filter and a small ranking lift    | `src/app/(app)/verify`, `src/app/api/verification`, `src/app/admin/verifications` |
| Referrals      | Personal invite links (`/i/<code>`): 3 stars each when the friend finishes onboarding, a boost when they verify; capped, fraud-guarded, reversed on early bans; `/invite` progress screen                                  | `src/app/(app)/invite`, `src/app/i`, [REFERRALS.md](docs/REFERRALS.md)            |
| Reminders      | Daily likes roundup, your-turn nudges, morning picks push, 3/7/14-day catch-up emails; quiet hours, 3-a-day push cap, a 7% holdout to measure lift, a switch for each in Settings                                          | `src/app/api/cron/lifecycle`, [LIFECYCLE.md](docs/LIFECYCLE.md)                   |
| Trust & safety | Scam-risk flags in chat with a "be careful" note, "Are you sure?" on harsh messages, Share My Date links, risk scoring with silent holds and an admin Risk queue, statements of reasons, fraud-ban notices to past matches | `src/lib/safety`, `src/app/s`, `src/app/admin/risk`, [SAFETY.md](docs/SAFETY.md)  |
| Analytics      | First-party event log, typed client events, server-side A/B experiments, a Growth dashboard (north star, funnel, retention, revenue, paywall conversion)                                                                   | `src/lib/analytics`, `src/app/admin/growth`, [ANALYTICS.md](docs/ANALYTICS.md)    |
| Admin          | Metrics, report queue, photo review, verification review, member search with suspend/ban/grant Plus, app settings (daily limits, photo auto-approve, signup throttle)                                                      | `src/app/admin`, `admin_*` functions                                              |
| Account        | Settings, email preferences, data export (JSON), account deletion (cancels Stripe subscriptions first)                                                                                                                     | `src/app/(app)/settings`, `src/app/api/account/export`                            |
| PWA            | Installable on Android and iOS (an "Add to Home Screen" sheet on iOS), offline page, shortcuts; the service worker only registers in production                                                                            | `src/app/manifest.ts`, `public/sw.js`, `src/components/pwa`                       |

## Same Page, the signature feature

Every member says what they want (relationship goal, kids, drinking, smoking), picks interests and answers prompts. Kismet turns that into a **0–100 Same Page score**, shown on every card with a breakdown:

| Part              | Weight | How it's scored                                                                                                                                                                       |
| ----------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Relationship goal | 40     | Same goal scores full marks; each step apart on the scale (long-term → long-term, open to short → figuring it out → short-term, open to long → short-term) drops to 70%, 40%, 15%, 0% |
| Lifestyle         | 25     | Kids stance (want / open / don't want) plus drinking and smoking habits; the same habit scores 1, adjacent 0.6, opposite 0.1, unknown 0.5                                             |
| Interests         | 25     | Overlap of chosen interests                                                                                                                                                           |
| Prompts           | 10     | Shared words across prompt answers (Postgres full-text search)                                                                                                                        |

The math lives in SQL (`compat_breakdown`, `goal_index`, `habit_fit`, `kids_stance` in `supabase/migrations/20261202000700_discovery_matching.sql`), is mirrored in `src/lib/compat.ts` for the UI and is covered by pgTAP tests with a hand-computed case.

## Free, Kismet Plus and Kismet Select

|                              | Free                                                             | Kismet Plus                                                         | Kismet Select                                |
| ---------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------- |
| Likes                        | 25 a day                                                         | Unlimited                                                           | Unlimited                                    |
| Daily picks                  | 3 (3 more teased)                                                | 6 (4 more teased)                                                   | All 10                                       |
| Stars (super likes)          | 1 a week                                                         | 5 a week                                                            | 10 a week                                    |
| See who likes you            | Blurred teaser (stars are revealed)                              | Everyone                                                            | Everyone                                     |
| Filters                      | Age, distance, who you want to see, relationship goal, interests | Plus dealbreakers: kids, drinking, smoking, minimum Same Page score | Same as Plus                                 |
| Rewind                       | No                                                               | Yes                                                                 | Yes                                          |
| Boost                        | Packs only                                                       | One a month (30 minutes at the front of the line)                   | One a week                                   |
| Priority likes               | No                                                               | No                                                                  | Sorted first in their Likes, lifted in decks |
| Chat, matching, safety tools | Full                                                             | Full                                                                | Full                                         |

Default prices: Plus $19.99 a month or $79.99 for 6 months (also $44.97 for 3 months and $119.88 a year behind "All plans"); Select $39.99 a month or $159.99 for 6 months. Star packs (3 for $4.99, 12 for $14.99, 30 for $29.99) and boost packs (1 for $3.99, 3 for $9.99, 10 for $24.99) are one-time purchases for anyone and never expire. All prices live in Stripe, keyed by lookup keys, so you can change them without a deploy. Weekly star allowances are editable in **Admin → Settings**; admins can also add goodwill stars and boosts from a member's page.

**How credits work.** Purchases go into an append-only `credit_ledger`, keyed on the Checkout session, so the webhook, its retries and the success page can all grant a pack and it lands exactly once. Weekly stars are spent first, then purchased ones; rewinding a paid star refunds it. A full refund in Stripe takes back whatever is left of that pack (never below zero). Members on Plus who pick Select switch through Stripe's confirm screen, which shows the prorated price.

## Run it locally

**Prerequisites:** Node.js 20.9 or newer (developed on Node 22), npm, and Docker (for the local Supabase stack).

```bash
cd kismet
npm install
npx supabase start                 # Postgres, Auth, Storage, Realtime, Mailpit
cp .env.example .env.local         # then fill in the values from: npx supabase status
npm run db:types                   # regenerate TypeScript types from the schema
npm run seed                       # 40 demo profiles around Austin, TX
npm run dev                        # http://localhost:3000
```

- **Sign-in codes** land in the local Mailpit inbox at http://127.0.0.1:54324.
- **Make yourself an admin** after signing up: `npm run make-admin -- you@example.com`, then open `/admin`.
- **See likes and matches right away:** `npm run seed -- --like you@example.com` makes about a dozen compatible demo profiles like you.
- **Email notifications locally:** `supabase/seed.sql` points the email worker at `http://host.docker.internal:3000` with `CRON_SECRET=local-dev-cron-secret`; set the same value in `.env.local`.
- **Payments locally (optional):** add Stripe test keys, run `npm run stripe:setup`, then forward webhooks with `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

## Scripts

| Command                                     | What it does                                                                                                                            |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                               | Next.js dev server                                                                                                                      |
| `npm run build` / `npm start`               | Production build / serve it                                                                                                             |
| `npm run check`                             | Typecheck, lint and unit tests (run before every commit)                                                                                |
| `npm run typecheck`                         | Route type generation + `tsc --noEmit`                                                                                                  |
| `npm run lint` / `npm run format`           | ESLint / Prettier                                                                                                                       |
| `npm test`                                  | Vitest unit tests (`src/**/*.test.ts`)                                                                                                  |
| `npm run test:db`                           | pgTAP database tests (`supabase/tests/database`) against the local stack                                                                |
| `npm run test:e2e`                          | Playwright end-to-end tests against the local stack and dev server                                                                      |
| `npm run db:start` / `db:stop` / `db:reset` | Start, stop or rebuild the local Supabase stack (reset re-runs migrations and `seed.sql`)                                               |
| `npm run db:types`                          | Regenerate `src/lib/supabase/database.types.ts`                                                                                         |
| `npm run seed`                              | Create 40 demo profiles (`--like you@example.com`, `--allow-remote` for a private preview)                                              |
| `npm run purge:demo`                        | Delete every demo profile and their photos, and hide demo profiles (`--dry-run` to preview)                                             |
| `npm run make-admin -- email`               | Grant the admin role (`--revoke` to remove it)                                                                                          |
| `npm run stripe:setup`                      | Create the Plus and Select products, star and boost packs, and the customer portal in Stripe (`--webhook-url` also creates the webhook) |
| `npm run vapid`                             | Generate the VAPID key pair for web push                                                                                                |
| `npm run icons`                             | Regenerate every app icon from the logo mark                                                                                            |

## Testing

- **Unit:** `npm test`, covering the Same Page scoring, plans, dates, push payloads and endpoint checks, and utilities.
- **Database:** `npm run test:db`. More than 850 pgTAP tests cover RLS, blocking, matching, rate limits, the opener filter, premium gating, moderation, the push queue and the scoring math.
- **End to end:** start the local stack and `npm run dev`, then run:

  ```bash
  STRIPE_WEBHOOK_SECRET=whsec_test_local_secret npm run test:e2e
  ```

  The dev server must run with the same `STRIPE_WEBHOOK_SECRET` (the premium spec signs its own webhook events), and `STRIPE_SECRET_KEY` can be any placeholder. The specs cover sign-up and onboarding, discovery and matching, chat, notifications, premium, admin, referrals, reminders, safety, security, analytics and an axe accessibility audit of every main screen in both themes. Set `E2E_BASE_URL` to test another host and `PLAYWRIGHT_CHROMIUM_PATH` to use a preinstalled Chromium.

## Architecture

```
kismet/
├─ src/app/
│  ├─ (marketing)/     website: landing, guides, safety, guidelines, terms, privacy
│  ├─ (auth)/          login, signup, age-restricted
│  ├─ (app)/           the product: discover, likes, matches, profile, notifications, premium, settings
│  ├─ onboarding/      the multi-step profile builder
│  ├─ admin/           metrics, reports, photo review, members, settings
│  ├─ api/             Stripe (checkout, portal, webhook), photos, chat images, push, cron, account export, unsubscribe
│  └─ auth/            code/link verification and sign-out
├─ src/components/     UI by feature; src/components/ui holds the design-system primitives
├─ src/config/         brand, plans, FAQ, guides, legal copy, report reasons
├─ src/lib/            Supabase clients, server helpers (billing, email, tokens), Same Page math, formatting
├─ src/proxy.ts        session refresh and route protection (Next.js 16's replacement for middleware)
├─ supabase/
│  ├─ migrations/      schema, RLS, functions, cron (applied in order)
│  ├─ templates/       sign-in and email-change email HTML
│  ├─ tests/database/  pgTAP tests
│  └─ seed.sql         local-only settings
├─ scripts/            seed, purge, make-admin, stripe-setup, vapid, icons
├─ e2e/                Playwright specs
└─ docs/               deploy, launch, release and per-system guides
```

| Migration                           | Contents                                                                                                          |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `000100_foundation`                 | Extensions, enums, `app_config`, cities table, helpers                                                            |
| `000200_cities_data`                | 28,569 cities (GeoNames, CC BY 4.0)                                                                               |
| `000300_catalog_data`               | Interests and prompts catalog                                                                                     |
| `000400_profiles`                   | Profiles, photos, prompts, interests; private columns; the DOB lock                                               |
| `000500_social`                     | Swipes, matches, blocks, reports, rate limiter                                                                    |
| `000600_onboarding_functions`       | Onboarding RPCs (`save_basics`, `set_birthdate`, `set_intentions`, ...)                                           |
| `000700_discovery_matching`         | Same Page scoring, `discover_profiles`, `swipe`, likes, rewind, boost, entitlements                               |
| `000800_chat_safety`                | Messages, `send_message`, opener filter, reactions, reporting and blocking                                        |
| `000900_realtime_storage`           | Realtime authorization, storage buckets and policies                                                              |
| `001000_admin`                      | Admin metrics, queues and actions                                                                                 |
| `001100_jobs_billing`               | Subscriptions, Stripe event log, email queue, pg_cron jobs                                                        |
| `001200_notifications_feed`         | Notification feed                                                                                                 |
| `20261205000100_push_notifications` | Push subscriptions, preferences, the push queue and its triggers                                                  |
| `20261205000200_discovery_v2`       | Two-sided ranking, exposure caps, cold-start floor, exploration, impressions log, member stats                    |
| `20261205000300_daily_picks`        | Today's picks: six curated matches a day (three free), locked teasers, no repeats within a week                   |
| `20261205000400_verification`       | Selfie verification: poses, private bucket, review queue, Verified badge, filter and ranking lift                 |
| `20261205000500_pricing`            | Select tier, weekly stars, credits ledger for star and boost packs, priority likes, tiered daily picks and boosts |
| `20261206000100_security_hardening` | Race-safe like caps, anonymous teasers, ordered Stripe events, scraping limits, column-level grants               |
| `20261206000200_referrals`          | Invite codes, referrals, rewards trigger, fraud guards, admin stats                                               |
| `20261206000300_analytics`          | Event log, event triggers, experiments, Growth dashboard functions                                                |
| `20261206000400_lifecycle`          | Time zones, reminder preferences, send log with holdout, lifecycle worker schedule                                |
| `20261206000500_safety`             | Message risk flags, risk scores, held messages, statements of reasons, fraud notices, Share My Date               |
| `20261206000600_onboarding`         | Resumable onboarding progress and Same Page answer shares                                                         |

**How data access works.** Every table has row-level security. The browser can read only what its policies allow (for example, approved photos of profiles you're allowed to see). Every write that has rules goes through a `security definer` function with a fixed `search_path` that checks the caller, the rules and the rate limits in one transaction: swiping and matching (`swipe`), messaging (`send_message`), onboarding (`set_birthdate`, `set_intentions`, ...), reporting (`report_user`) and admin actions (`admin_*`). Server-only work (Stripe webhooks, the email worker, account deletion) uses the secret key from route handlers and never reaches the browser.

**How discovery ranks.** `discover_profiles` filters by mutual preferences, distance, age, blocks and (for Plus) dealbreakers, keeps the 600 most promising candidates by a cheap prior, then ranks them with `private.rank_points`: 0.55 × the Same Page score, a big lift if they already like you (more for a star), recency, and three two-sided signals from `private.member_stats` (refreshed every 10 minutes): how often they like people (a picky person is less likely to like you back), how often they message their matches, and a capacity penalty for a backlog of unanswered likes, so a few popular profiles don't soak up everyone's attention. New members get a lift for their first 72 hours. One card in ten is a random exploration pick, and every served card is logged to `public.impressions` with its position, score, rank and model version (kept 90 days): the training data for a learned ranker later.

**Push notifications** are event-driven. When a match, message, like or star creates a notification for someone with a device subscribed, a trigger queues it and calls `/api/push/dispatch` through `pg_net` straight away (asynchronously, so it never slows the write). The route claims the queue with `SKIP LOCKED`, encrypts each payload with the VAPID keys and sends it to the browser's push service (Google, Apple, Mozilla or Microsoft only: other endpoints are refused, so members can't point the server at arbitrary URLs). Messages collapse into one notification per chat, likes buzz at most every 3 hours and never say who, whoever makes a match isn't buzzed about it, and pushes older than an hour are dropped. Dead devices are pruned when the push service says they're gone.

**Background jobs** run in Supabase, not on Vercel. `pg_cron` runs `email-worker` every minute (it calls `/api/cron/notify` through `pg_net`, authorized with the `cron_secret` in Vault), `push-sweeper` every minute (retries pushes a lost request left behind), `member-stats` every 10 minutes (ranking signals, impressions retention) and `maintenance` hourly (it lifts expired suspensions and boosts, deletes sign-ups that never entered their code after 7 days, and clears old notifications and rate-limit rows). Newer jobs: `lifecycle` every 5 minutes (reminders, see [LIFECYCLE.md](docs/LIFECYCLE.md)) and nightly cleanups (`daily-picks-prune`, `events-retention`, `referral-visits-prune`, `date-shares-prune`). [DEPLOY.md](docs/DEPLOY.md) lists every job, and a unit test fails if a migration schedules one it doesn't.

## Decisions we made

These are the calls a top-tier dating app would make. Each can be changed, and the reasoning is here so you know what you'd be trading.

- **Email codes instead of passwords.** There's nothing to leak or reuse, and sign-up is one field. The 6-digit code works on any device, including when the email is opened on a different one. Google sign-in is built in and appears once you enable it (`NEXT_PUBLIC_GOOGLE_SIGN_IN`). Phone sign-in can come later (it costs money per SMS and attracts fraud).
- **18+ is enforced, not just asked.** Members give a date of birth once. Anyone under 18 is deleted immediately and can't retry for 24 hours. The DOB can't be changed by the member afterwards, so nobody can age up after a ban. Staff can correct a genuine mistake in SQL:

  ```sql
  begin;
  set local app.allow_birthdate_change = 'on';
  update public.profiles set birthdate = '1994-06-15' where id = '<user uuid>';
  commit;
  ```

- **Intentions carry the most weight.** Mismatched goals are the top reason dates go nowhere, so the relationship goal is 40% of the score and is free to filter on.
- **Plus sells convenience and reach, never safety.** Blocking, reporting, chat and the core Same Page score are free for everyone. Plus unlocks seeing who liked you, unlimited likes, more picks and stars, rewind, a monthly boost and dealbreaker filters; Select adds priority likes, all ten picks and a weekly boost; packs cover the in-between. That's the proven three-step ladder in the category (subscription, premium tier, consumables).
- **First messages are filtered until there's a reply.** An opener can't contain links, phone numbers, email addresses, profanity or photos. That stops most scams and harassment without blocking real conversation; once the other person replies, normal messaging opens up.
- **Rate limits everywhere it matters.** Per IP and per email on sign-in codes; 20 messages a minute; 40 photo uploads and 60 chat images an hour; daily caps on reports; a global signups-per-minute circuit breaker (Admin → Settings).
- **Photos are reviewed before anyone sees them.** New photos wait in **Admin → Photos** until approved. Turn on auto-approve in Admin → Settings once you trust your volume (and ideally add an automated nudity filter).
- **Location is a city, never GPS.** Members pick a city; we store its centroid. Distances are approximate on purpose, so nobody can be triangulated.
- **Private data stays private.** Email, exact date of birth and billing details are never exposed to other members; profiles show age and city only. Blocked members disappear from each other entirely.
- **Demo data can't leak into production by accident.** Demo profiles are flagged `is_demo`, use reserved `@demo.example.test` emails and generated artwork, and are hidden unless `app_config.show_demo_profiles` is on. `npm run purge:demo` removes them and turns that off.
- **Legal pages are clearly marked as templates.** Terms, privacy and guidelines show a "Draft template, pending legal review" banner until you set `NEXT_PUBLIC_LEGAL_REVIEWED=true`. Have a lawyer review them first.
- **Web billing, not app stores.** Selling Plus on the web through Stripe keeps about 97% of revenue instead of 70–85%. The PWA installs like an app; native apps can come later.
- **Dark mode by default.** Dating apps are used at night; light mode and system theme are one tap away.

## Renaming the brand

The brand is centralized so a rename takes an hour, not a week:

1. **Copy and colors:** `src/config/brand.ts` (name, Plus name, tagline, emails, legal entity) and the brand scale in `src/app/globals.css`.
2. **Logo and icons:** the mark in `src/components/brand/logo.tsx`, then run `npm run icons` and commit the output.
3. **Emails:** the name and colors in `supabase/templates/*.html` and the subjects in `supabase/config.jsonc` (and in the Supabase dashboard for production; see the deploy guide).
4. **Stripe:** rerun `npm run stripe:setup`. Product names come from `brand.ts`, and existing prices are reused by lookup key.
5. **Everything else:** `EMAIL_FROM`, your domain and `NEXT_PUBLIC_SITE_URL`. The OG images and manifest read `brand.ts` automatically.

> **Trademark check before you spend on the name.** "Kismet" is a common word and other dating products have used it. Before you buy ads, print anything or file for app stores, search the USPTO, EUIPO and WIPO databases in class 045 (dating services) and classes 009/042 (apps and software), and get a clearance opinion from a trademark attorney. If there's a conflict, the steps above make the rename cheap.

## The six-figure playbook

The math, with the assumptions labeled:

- **$100k a year ≈ 420 Plus members paying $19.99 a month** (or a mix of plans averaging about $20). Stripe takes about 2.9% + 30¢ per charge; selling on the web avoids the 15–30% app-store cut.
- **Assumption: 3–8% of monthly active members pay.** That's typical for dating apps with a clear premium. At those rates, 420 paying members needs roughly **5,000–15,000 monthly active members**.
- **Density beats size.** A dating app with 300 active people in one city feels alive; 3,000 spread across a country feels empty. Launch one city or one community at a time, and only open the next when the first has enough people that a new member sees good profiles on day one.

**Getting the first members:**

- Partner with communities that already gather people: run clubs, climbing gyms, alumni groups, faith communities, coworking spaces. Offer their members a free month of Plus.
- Host small in-person events and use the app to match attendees beforehand.
- Short-form video about dating with intentions ("I asked 50 people what they're looking for"), linking to the city waitlist.
- SEO: the `/guides` pages target real searches (dating profile tips, first message ideas, first date ideas). Add a guide every week or two.
- Referrals: give a week of Plus for each friend who completes a profile.

**Metrics to watch weekly:**

| Metric                                                  | Healthy early target (assumption) |
| ------------------------------------------------------- | --------------------------------- |
| Activation: completed profile with 3+ photos            | 60%+ of sign-ups                  |
| Match rate: members with at least one match in week one | 50%+                              |
| Reply rate: matches with a reply to the opener          | 40%+                              |
| D7 / D30 retention                                      | 35% / 20%                         |
| Conversion to Plus (of monthly actives)                 | 3–8%                              |
| Monthly churn of Plus                                   | Under 15%                         |

**Pricing experiments:** test the quarterly plan as the default selection, a first-month discount for new members, and the daily like limit (25 is a reasonable start; lower it only if conversion stalls and matches stay healthy).
