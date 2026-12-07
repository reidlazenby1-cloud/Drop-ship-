# Analytics

Kismet measures itself with a first-party event log in Postgres, server-side experiments, and an admin **Growth**
dashboard. No third-party analytics SDK runs in the browser. Everything below lives in
`supabase/migrations/20261206000300_analytics.sql` and `src/lib/analytics/`.

- [The event log](#the-event-log)
- [Event catalog](#event-catalog)
- [Recording events from code](#recording-events-from-code)
- [Experiments](#experiments)
- [The Growth dashboard: metric definitions](#the-growth-dashboard-metric-definitions)
- [Privacy and retention](#privacy-and-retention)
- [Optional: exporting to PostHog or Statsig](#optional-exporting-to-posthog-or-statsig)

## The event log

`public.events` is append-only:

| column       | type          | notes                                                                                                                                      |
| ------------ | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`         | `bigint`      | identity, increasing (use it as an export cursor)                                                                                          |
| `user_id`    | `uuid`        | the member the event is about; set to null when the account is deleted                                                                     |
| `name`       | `text`        | `^[a-z][a-z0-9_]{1,47}$`                                                                                                                   |
| `props`      | `jsonb`       | an object, 4 KB at most. Rows from `track_event` carry `source: server`, rows from the client `source: client`; trigger rows carry neither |
| `created_at` | `timestamptz` | taken from the source row when there is one (a match's `created_at`, etc.)                                                                 |

Indexes: BRIN on `created_at` (time ranges, exports, pruning), B-trees on `(name, created_at)` and
`(user_id, created_at)`, and a partial unique index that allows one `experiment_exposure` per member per experiment.

**Members can't read or write it.** RLS is on with no policies and every privilege is revoked from `anon` and
`authenticated`. Writes go through three paths only:

1. **Database triggers** on the tables that already record each action. This is where almost every event comes from,
   so every client, retry, admin tool and backfill is covered, and none of it can be faked from a browser.
2. **`public.track_event(user, name, props)`** for the server (service role only), via `trackServerEvent()`.
3. **`POST /api/events`** for a short allowlist of client-only moments (a paywall was seen, a plan was tapped).

Triggers are cheap (one insert, a few index probes) and failure-safe: each catches its own errors and raises a
warning, so a broken analytics write can never block a like, a message or a payment. pgTAP proves this by making
every insert into `events` fail and checking that likes and matches are still saved.

## Event catalog

### Server events (triggers)

| event                    | fires when                                                  | props                                                                             |
| ------------------------ | ----------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `account_created`        | a profile row is created                                    | `provider`                                                                        |
| `onboarding_completed`   | `profiles.onboarded_at` is first set                        | `minutes` since sign-up                                                           |
| `photo_approved`         | a photo is inserted approved, or moves to approved          | `photo_id`, `position`, `auto` (approved on upload)                               |
| `like` / `star` / `pass` | a swipe (`superlike` is logged as `star`)                   | `comment` (a note was attached), `paid` (a purchased star)                        |
| `match`                  | a match is created, once for each member                    | `match_id`                                                                        |
| `first_message`          | the first message in a match                                | `match_id`, `from_like` (sent with a like's context)                              |
| `first_reply`            | the other member's first message in that match              | `match_id`, `seconds` after the first message                                     |
| `subscription_started`   | a subscription becomes active or trialing                   | `plan`, `tier`, `amount_cents`, `currency`, `interval`, `interval_count`, `trial` |
| `subscription_changed`   | a paid subscription moves to another plan                   | as above, plus `from_plan`, `from_tier`                                           |
| `subscription_canceled`  | cancel at period end is set, or a paid plan ends without it | as above, plus `scheduled`, `involuntary` (payment failed)                        |
| `subscription_resumed`   | cancel at period end is undone                              | as above                                                                          |
| `subscription_ended`     | a paid plan stops being paid                                | as above, plus `status`                                                           |
| `pack_purchased`         | a `credit_ledger` row with reason `purchase`                | `pack` (`stars_12`), `kind`, `quantity`, `checkout_session`                       |
| `verification_approved`  | a selfie verification is approved                           | `verification_id`, `review_minutes`                                               |
| `report_filed`           | a report is filed (attributed to the reporter)              | `reason`, `source`                                                                |
| `experiment_exposure`    | a member's first assignment in a running experiment         | `experiment`, `variant`                                                           |

### Server events (route handlers)

| event            | where                                                                 | props                                                                         |
| ---------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `checkout_start` | `src/app/api/stripe/checkout/route.ts`, once Stripe returns a session | `plan` or `pack`, `flow` (`checkout`, or `switch` for the plan-change portal) |

### Client events (`POST /api/events`)

The allowlist is `src/lib/analytics/events.ts`: exactly these names with exactly these props (strict schemas, unknown
keys rejected).

| event            | props                                                                                           | sent from                                                                |
| ---------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `paywall_view`   | `reason` (likes, superlikes, rewind, boost, filters, likes-you, picks, select, premium), `tier` | the paywall sheet opening; `/premium` opened directly                    |
| `paywall_cta`    | `reason`, `upsell` (plus, select)                                                               | "See plans" in the paywall sheet                                         |
| `plan_selected`  | `plan`                                                                                          | picking a plan on `/premium`                                             |
| `checkout_start` | `plan` or `pack`                                                                                | submitting a checkout form (the server logs its own when Stripe answers) |
| `pack_click`     | `pack`, `reason`                                                                                | a star or boost pack button                                              |
| `install_prompt` | `platform` (ios, android, desktop), `outcome` (shown, accepted, dismissed)                      | the install prompt                                                       |
| `push_prompt`    | `outcome` (shown, granted, denied, dismissed)                                                   | the notification permission prompt                                       |

When `/premium` is opened from the paywall sheet the link carries `?from=<reason>` and the page logs no second view,
so a purchase is credited to the reason that opened the sheet.

The route accepts only same-origin requests (`Origin` / `Sec-Fetch-Site`), `application/json`, 8 KB and 20 events per
request, from a signed-in member, attributed to the session's member (never to anything in the body). The database
then re-checks the batch, caps props at 1 KB each and rate limits each member to 60 events a minute and 600 an hour
(`429` with `Retry-After`).

## Recording events from code

Browser:

```ts
import { track } from '@/lib/analytics/client'

track('push_prompt', { outcome: 'granted' })
// Right before the page navigates away (a form submit), send immediately:
track('checkout_start', { plan: 'premium_semiannual' }, { now: true })
```

`track` is typed against the allowlist. Events queue for 1.5 seconds and go out in one `sendBeacon` (falling back to
`fetch` with `keepalive`), and the queue flushes when the page is hidden or unloads. Import constants from
`src/lib/analytics/constants.ts`, never `events.ts`, in client code: `events.ts` carries the validation schemas.

Server (route handlers, server actions, webhooks):

```ts
import { after } from 'next/server'
import { trackServerEvent } from '@/lib/analytics/server'

after(() => trackServerEvent(userId, 'checkout_start', { plan: plan.key, flow: 'checkout' }))
```

`trackServerEvent` never throws. Prefer a trigger whenever a table already records the action.

**Adding a client event:** add it with a strict schema to `CLIENT_EVENT_SCHEMAS`, add a case to
`src/lib/analytics/events.test.ts`, and list it in the catalog above. Never put names, emails, message text, photos or
another member's id in props.

## Experiments

Admins manage experiments at **/admin/experiments**: a name, 2 to 6 variants (the first is the control), notes, and a
running/paused switch. Every change is audit-logged.

Assignment is a pure function: `variants[1 + (first 32 bits of md5("<experiment>:<user id>") mod n)]`
(`public.experiment_variant`). The same member always gets the same variant, the split is uniform, and different
experiments are independent. pgTAP checks fixed vectors, determinism and the split over 6,000 ids.

Reading a variant on the server:

```ts
import { getVariant } from '@/lib/analytics/experiments'

const copy = await getVariant(supabase, 'paywall_copy', ['control', 'social_proof'] as const)
if (copy === 'social_proof') {
  // ...
}
```

`getVariant` returns `null` (show the current experience) when the experiment is a draft, paused, missing, or returns a
variant the code doesn't list. The first call for a member logs an `experiment_exposure` event; later calls don't.
From SQL, use `private.assign_experiment(user, name)`; on a member's behalf from the service role,
`public.get_experiment_variant_for(user, name)`.

Rules the database enforces:

- Variants are locked once anyone has been exposed (changing them would move people between groups). To change a test,
  start a new name (`paywall_copy_v2`), which also re-randomizes.
- Only drafts (no exposures) can be deleted.

Reading results: the page shows, per variant, members exposed and the share who **matched** and who **purchased** (a
plan started or changed, or a pack) after their first exposure, the lift against control in percentage points, and a
two-sided two-proportion z-test. It flags a **sample ratio mismatch** (chi-square, p < 0.001, from 100 exposures) when
exposures don't split evenly: fix the assignment or logging path before trusting anything else. Decide the sample size
before starting and don't stop the moment p dips below 0.05.

## The Growth dashboard: metric definitions

**/admin/growth**, over the last 7, 30, 90 (default) or 180 UTC days. All numbers exclude demo profiles. A "sign-up"
is a non-demo profile whose email is confirmed or who has signed in. Weeks start Monday (ISO).

| metric                   | definition                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **North star**           | Of sign-ups in the range who finished onboarding at least 72 hours ago, the share whose first match (with a non-demo member) came within 72 hours of finishing onboarding. Members inside their window are "pending" and left out. Shown in total and by weekly sign-up cohort, with the median hours to first match.                                                        |
| **Activation funnel**    | Sign-ups in the range at each step: signed up → finished onboarding → 4+ photos → sent a like or star → matched → sent a message → got a reply (a two-way conversation) → a 10-message, two-way conversation. Counts are strict (each step requires every step before it); "got here by any path" shows the step on its own. Conversations only count with non-demo members. |
| **Liquidity**            | Per UTC day, of members active that day (`user_activity`), the share who received at least one like or star from a non-demo member that day. The tile pools member-days over the range.                                                                                                                                                                                      |
| **Fairness**             | For 7-day windows ending on the range's last day, the Gini coefficient of likes and stars received across every member active in the window (zeros included), and the share that went to the top 10%. 0 is perfectly even; a rising Gini means attention is concentrating.                                                                                                   |
| **Retention**            | Classic day-N: the share of a weekly sign-up cohort active exactly 1, 7 and 30 days after their UTC sign-up day. A member counts toward day N once that day is over.                                                                                                                                                                                                         |
| **MRR by tier**          | Now: active and past-due subscriptions not set to cancel, normalized to a month (an annual plan is 1/12), by tier (Select is any plan whose key starts with `select_`). MRR set to cancel at period end is shown separately; trials are counted, not valued.                                                                                                                 |
| **Pack revenue**         | Pack purchases in the range (`credit_ledger` reason `purchase`), valued at the current catalog price, or the list price for a pack no longer sold.                                                                                                                                                                                                                           |
| **Paying members**       | Members who paid in the range (a subscription paid at some point and active, or whose period overlapped the range, or a pack bought in the range) over members active in the range.                                                                                                                                                                                          |
| **ARPPU**                | (MRR + pack revenue normalized to 30 days) / paying members: average revenue per paying member per month.                                                                                                                                                                                                                                                                    |
| **Subscription changes** | Per tier in the range: started, switched in from the other tier, canceled (and of those, payment failures), resumed, ended.                                                                                                                                                                                                                                                  |
| **Paywall**              | `paywall_view` events by reason, with distinct viewers. A server `checkout_start` is credited to the member's latest paywall view in the 24 hours before it; a purchase (subscription started or changed, pack bought) to the latest view in the 72 hours before it. Everything else is "No paywall view".                                                                   |

Each section's figures come from one admin-only RPC (`admin_growth_north_star`, `_funnel`, `_marketplace`,
`_retention`, `_revenue`, `_paywall`), all taking `(p_from date, p_to date)`, limited to 400 days, and checking the
admin role in SQL. The rate, money and significance math lives in `src/lib/analytics/growth.ts` (unit tested).

## Privacy and retention

- Props never carry names, emails, message text, photos or another member's id (a match id or photo id at most).
- Deleting an account sets `user_id` to null on its events (`on delete set null`), so what remains is anonymous.
- Raw events are kept **400 days** (13 months, so year-over-year comparisons work). The pg_cron job
  `events-retention` runs `private.prune_events()` daily at 03:23 UTC, deleting in batches of 50,000 rows, at most 20
  batches a night, so a backlog drains over several nights without long locks.
- If volume grows past what fits comfortably in the primary (tens of millions of rows), partition `events` by month and
  drop old partitions instead of deleting, and move long-term aggregates to a warehouse via the export below.

## Optional: exporting to PostHog or Statsig

Nothing is sent to a third party today. If you later want PostHog funnels or Statsig's experiment analysis, export
from the log rather than adding a browser SDK, so the numbers stay identical and nothing is fakeable:

1. Run a scheduled job (a Vercel cron route protected like `src/app/api/cron/*`, or a pg_cron + `pg_net` call) with the
   service role.
2. Keep a cursor: the last exported `events.id`. Read the next batch in order:
   `select id, user_id, name, props, created_at from public.events where id > $cursor order by id limit 1000`.
   Store the new cursor only after the destination accepts the batch (at-least-once; both tools dedupe on an event
   id you pass).
3. Map each row:
   - **PostHog** `POST https://<region>.i.posthog.com/batch/` with `{ api_key, batch: [{ event: name, distinct_id:
user_id, timestamp: created_at, properties: { ...props, $insert_id: id } }] }`.
   - **Statsig** `POST https://events.statsigapi.net/v1/log_event` with header `statsig-api-key` and
     `{ events: [{ eventName: name, user: { userID: user_id }, time: <epoch ms>, metadata: props }] }`.
     Skip rows with a null `user_id` or send them with a placeholder id, per the tool's guidance.
4. For experiments, either keep analysis in Kismet, or send `experiment_exposure` events as the tool's exposure
   events. Because assignment is a pure function of `md5("<experiment>:<user id>")`, the tool can reproduce it
   exactly if you configure the same bucketing, or you can simply trust the exported exposures.
5. Put the API key in the server environment (never in the browser) and add the host to your network allowlist.
