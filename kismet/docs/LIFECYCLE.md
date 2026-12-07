# Lifecycle messages

Kismet sends four kinds of reminder to bring members back. Each one has to point at something real that is waiting for the member, respect their settings and their sleep, and stay under a daily push budget. A fixed 7% of members never get any of them, so their effect on retention can be measured.

| Kind                                 | When (member's local time)                     | Channel                             | Links to                 | Settings switch     |
| ------------------------------------ | ---------------------------------------------- | ----------------------------------- | ------------------------ | ------------------- |
| Daily likes roundup (`likes_digest`) | 19:00–20:59, at most once a day                | push, or email if push isn't usable | `/likes`                 | Daily likes roundup |
| Your turn (`your_turn`)              | 24–72 h after the match's message, 08:00–21:59 | push, or email if push isn't usable | `/matches/<id>`          | Your turn           |
| Today's picks are ready (`picks`)    | 09:00–10:59                                    | push only                           | `/today`                 | Today's picks       |
| Catch-up emails (`winback`)          | 19:00–20:59 on day 3, 7 and 14 away, then stop | email only                          | chats, Likes or Discover | Catch-up emails     |

The code lives in three places:

- `supabase/migrations/20261206000400_lifecycle.sql` decides who is due, on which channel, and logs each send.
- `src/app/api/cron/lifecycle/route.ts` renders and delivers what the database hands it, then reports each result back.
- `src/lib/server/lifecycle.ts` holds the push and email copy. Emails use the same shell as match and message emails (`layout` in `src/lib/server/email.ts`).

## Rules that apply to everything

- **Who.** Only members whose profile is `active`. Paused, suspended, banned and deleted accounts get nothing, and neither do demo profiles. Email goes only to confirmed addresses.
- **Local time.** Each member's time zone comes from their city, which is precomputed in `private.city_timezones`. US, Canadian and Australian cities follow state and province rules; elsewhere the nearest tz-database zone in the same country is used. Members without a city default to `America/Chicago`.
- **Quiet hours.** Nothing is sent between 22:00 and 08:00 local time, including email.
- **Push budget.** A member gets at most 3 non-message pushes per local day. Lifecycle pushes count, and so do match, like and star pushes. Message pushes don't count, and nothing is ever taken away from them. When a member is at the cap, a send that can also go by email does so, and the rest are skipped.
- **Channel.** Push needs a registered device and the matching push switch in Settings: likes for the roundup, messages for Your turn. Email for Your turn also needs "Email me about new messages" to be on.
- **Switches.** Settings → Reminders has one switch per kind, all on by default. Every lifecycle email has a one-click unsubscribe link (RFC 8058 headers included) that turns off only its own switch. The "all emails" unsubscribe link turns off the three email kinds and leaves the picks push alone.
- **Once only.** Each send has a `ref`, and `(kind, ref)` is unique, so a send can never repeat even if two workers overlap.
- **Holdout.** A member is held out when `('x' || left(md5(user_id || 'lifecycle'), 8))::bit(32)::bigint % 100 < 7`. This is fixed per member and independent of any other experiment. Held-out members go through the same selection and are logged with status `holdout`, but nothing is delivered to them.

## Each kind in detail

### Daily likes roundup

- **Due when** the member has new likes or stars since the later of their last visit, their last roundup, and 7 days ago. They must have been active in the last 3 days, but not in the last 30 minutes. Likes are counted with the same filters as the Likes page: no blocks, no hidden or banned profiles, and no one they already answered.
- **Skipped** on a day the member got a catch-up email.
- **Free members** see an honest count with no names, e.g. "3 new people liked you". The email says that Kismet Plus shows who; stars are called out because free members can always see who sent them.
- **Plus and Select members** see up to three names, stars first, e.g. "Maya, Jo and 3 others liked you".
- **Ref:** `<user_id>:<local date>`.

### Your turn

- **Due when** the other person sent the latest message in a match 24 to 72 hours ago and the member hasn't answered.
- **Not sent** if the match is unmatched, either side blocked the other, or the other person is no longer `active` or `paused`. It also waits while the member has been active in the last 15 minutes.
- **One nudge per turn.** The ref is `<match_id>:<time of the member's own last message in that match>`, so a conversation can only be nudged again after the member replies and the other person writes back.
- **One per member per local day.** When several conversations qualify, the most recent one wins.
- **Content.** The email never includes message text; it shows the match's name and photo and links to the chat. The push replaces any notification already on screen for that chat (`tag: chat-<id>`).
- **Why the 72-hour limit.** Conversations older than that are left alone, so turning the feature on doesn't nudge everyone about stale chats at once.

### Today's picks are ready

- **Due when** the member has a push device, has been active in the last 14 days, has a location, and hasn't opened today's picks yet. Today is the same longitude-based day `get_daily_picks` uses.
- **Not sent** unless there is at least one person `get_daily_picks` could pick: someone who passes discovery's filters and wasn't a pick in the last 7 days.
- **Push only.**
- **Ref:** `<user_id>:<local date>`.

### Catch-up emails

- **Due** when the member has been away 3, 7 and 14 days. These are steps 1, 2 and 3.
- **Real content only.** The email lists what is waiting for the member, in this order:
  - chats waiting on their reply;
  - likes they haven't answered;
  - people who joined nearby since their last visit and would appear in their Discover.

  If none of these exist, nothing is sent.

- **Spacing.** At least 3 days between emails. Step 3 says it is the last email for a while, and points to pausing the profile.
- **Stops for good** after step 3, and once the member has been away 21 days. The ref is `<user_id>:<last_active_at>:<step>`, so a member who comes back and then leaves again starts a new series.
- **Skipped** on a day the member got a likes roundup.

## How it runs

```
pg_cron "lifecycle" (every 5 minutes, at :02, :07, ...)
  └─ private.invoke_lifecycle_worker()
       ├─ marks sends stuck in 'processing' for 30+ minutes as failed ('abandoned'); they are not retried
       ├─ deletes log rows older than 400 days
       └─ POST {app_url}/api/cron/lifecycle   (Authorization: Bearer {cron_secret}, both from Vault)
            └─ loops: claim_lifecycle_sends(40) → deliver → finish_lifecycle_send(id, sent|skipped|failed)
```

`claim_lifecycle_sends` takes an advisory lock, so only one claim runs at a time. It walks the kinds in this order: Your turn, then catch-up, then roundup, then picks. Earlier kinds count against the push budget of later ones. For each kind it picks the channel and inserts the log row before anything is sent.

Pushes are delivered in parallel to every device the member has, with `urgency: normal` and a TTL that ends before the moment would pass: 3 h for picks, 4 h for the roundup, 6 h for Your turn. Dead devices are pruned through `record_push_delivery`.

Emails are sent one at a time, about 2 a second, to stay under Resend's default rate limit. If the provider still says it is rate limiting, the email is tried once more after a pause. A new round starts only in the first 20 seconds of a run.

## The log: `public.lifecycle_sends`

| Column                   | Meaning                                                                                                                                         |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `user_id`, `kind`, `ref` | Who and what; `(kind, ref)` is unique.                                                                                                          |
| `channel`                | `push` or `email`.                                                                                                                              |
| `status`                 | `processing`, then `sent`, `skipped` or `failed`. `holdout` rows are held-out members.                                                          |
| `error`                  | Why a send was skipped or failed, e.g. `no_devices`, `push_not_configured`, `no_device_accepted`, `abandoned`, or the email provider's message. |
| `local_date`             | The member's local date when it was sent.                                                                                                       |
| `data`                   | What the message said: counts, match id, step, and so on.                                                                                       |
| `sent_at`, `finished_at` | When it was claimed and when the worker reported back.                                                                                          |

Members can't read the log. Staff can, through RLS (`is_admin()`). Switches live in `public.lifecycle_preferences`, one row per member who has changed any of them. Members read their own row, and change it only through `set_lifecycle_preference`.

## Measuring it

In the Supabase SQL Editor, or as an admin through RPC:

```sql
select jsonb_pretty(public.admin_lifecycle_report(28));
```

The report has two parts:

- **`sends`**, per kind over sends whose two-day window has closed:
  - how many were sent, held back, or not delivered;
  - `sent_return_pct` and `holdout_return_pct`, the share of each group that opened the app within two days.

  The gap between the two return rates is the lift of that message. Holdout rows are logged at the same point in the funnel, so the two groups are comparable.

- **`cohorts`**, D7 and D30 retention for members who joined in the window, split into `treatment` and `holdout`:
  - D7 means active on days 7 to 13 after joining.
  - D30 means active on days 30 to 36.
  - Only cohorts old enough to have a full window are counted.

  This is the number the feature exists to move. With a 7% holdout, the cohort comparison needs a few hundred held-out members before differences mean much. Read the per-send return rates first.

Other useful queries:

```sql
-- What went out today, and what didn't
select kind, channel, status, error, count(*)
from public.lifecycle_sends
where sent_at > now() - interval '1 day'
group by 1, 2, 3, 4 order by 1, 2, 3;

-- Unsubscribes and switches turned off
select count(*) filter (where not likes_digest) as roundup_off,
       count(*) filter (where not reminders) as your_turn_off,
       count(*) filter (where not picks_push) as picks_off,
       count(*) filter (where not winback_email) as catch_up_off
from public.lifecycle_preferences;

-- Who would be due right now, without sending anything
select * from private.lifecycle_candidates('likes_digest', now());
```

## Deploying

There are no new environment variables. The feature reuses everything the match and message notifications already need:

- `CRON_SECRET`, `APP_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM` and the VAPID keys in Vercel;
- the `app_url` and `cron_secret` secrets in Supabase Vault (docs/DEPLOY.md, step 7).

`npx supabase db push` applies the migration, which also schedules the job. Check that the job exists:

```sql
select jobname, schedule from cron.job where jobname = 'lifecycle';   -- '2-59/5 * * * *'
```

Then, a few minutes later, check that the calls are being accepted:

```sql
select status_code, content, created from net._http_response
where content like '%claimed%' order by created desc limit 5;
```

- `200` with `{"claimed":…}` means it works.
- `401` means the two `CRON_SECRET` values differ.

To stop every lifecycle message at once, without a deploy:

```sql
select cron.unschedule('lifecycle');
-- and to turn it back on:
select cron.schedule('lifecycle', '2-59/5 * * * *', 'select private.invoke_lifecycle_worker()');
```

## Troubleshooting

| Symptom                                                  | Check                                                                                                                                                                                           |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nothing in `lifecycle_sends` at all                      | `select * from cron.job where jobname = 'lifecycle'`, then `cron.job_run_details` and `net._http_response` as in docs/DEPLOY.md step 7. No HTTP calls means the Vault secrets are missing.      |
| Rows stay `processing`, then turn `failed` / `abandoned` | The route was called but didn't finish. Check the Vercel function logs for `/api/cron/lifecycle`; the function limit is 60 s.                                                                   |
| Pushes `skipped` / `push_not_configured`                 | The VAPID variables are missing in Vercel.                                                                                                                                                      |
| Pushes `failed` / `no_device_accepted`                   | Every device refused. Dead devices are removed automatically; `failures` and `last_success_at` in `public.push_subscriptions` show the rest, and the Vercel logs show the push service's reply. |
| Emails `failed` with a provider message                  | Resend refused the send. Check the domain and `EMAIL_FROM`, the daily quota, and the rate limit.                                                                                                |
| A member says they got nothing                           | They may be in the holdout: `select private.lifecycle_holdout('<user id>')`. Their switches are in `lifecycle_preferences`. `private.member_timezone('<user id>')` shows the time zone used.    |

## Scale

Pushes are cheap; one run delivers hundreds. Emails are the limit. At Resend's default 2 requests a second, one run sends about 40 emails. That is about 480 an hour, shared with match and message emails.

Members who are due but not reached stay due until their window closes:

- roundup and catch-up emails at 21:00 local; catch-up emails are tried again the next evening;
- Your turn until 72 hours after the message.

When catch-up emails outgrow this, raise the Resend rate limit, then lower `EMAIL_INTERVAL_MS` in the route, or switch the worker to Resend's batch endpoint.

## Testing

- `supabase/tests/database/10_lifecycle.test.sql` (pgTAP, `npx supabase test db`) covers:
  - time zones and the holdout;
  - every rule of every kind, including the windows, quiet hours, the push budget, channels, switches, blocks and account states;
  - idempotency and the claim and finish flow;
  - permissions.

  It drives `claim_lifecycle_sends(limit, at, array[user ids])` at fixed times, so it never depends on the clock and never touches anyone else's members.

- `src/lib/server/lifecycle.test.ts` covers the copy:
  - free and paid roundups;
  - escaping;
  - the catch-up steps;
  - TTLs;
  - which switch each unsubscribe link maps to.
- `src/app/api/cron/lifecycle/route.test.ts` covers the worker:
  - auth;
  - delivery and reporting back;
  - skips, failures and dead devices;
  - the rate-limit retry.
- `e2e/lifecycle.spec.ts` covers the Settings switches and the unsubscribe link end to end.

When trying selection logic by hand on a shared database, call `private.lifecycle_candidates` (read-only), or call `claim_lifecycle_sends` inside `begin; … rollback;`. Don't point the cron job at a dev server that other people's test accounts can reach.
