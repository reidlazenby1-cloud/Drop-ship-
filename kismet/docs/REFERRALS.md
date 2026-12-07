# Referrals

Members invite friends with a personal link. When a friend finishes onboarding, both get stars; when the friend gets verified, the inviter also gets a boost. Everything that pays out happens in the database, so the browser can't fake or repeat a reward.

## The rules

| What                            | Amount              | When                                                            |
| ------------------------------- | ------------------- | --------------------------------------------------------------- |
| Welcome gift for the new member | 3 stars             | They finish onboarding (`profiles.onboarded_at` is set)         |
| Inviter reward                  | 3 stars             | Same moment                                                     |
| Inviter bonus                   | 1 boost             | The new member gets verified (`profiles.verified_at` is set)    |
| Monthly cap                     | 10 rewarded invites | Per inviter, per calendar month in UTC                          |
| Reversal window                 | 14 days             | A ban within 14 days of finishing onboarding takes rewards back |
| Invite cookie                   | 30 days             | How long a device remembers an opened link                      |

The numbers live in two places that must agree: `private.referral_rules()` in `supabase/migrations/20261206000200_referrals.sql` (the source of truth, used by every function) and `REFERRAL_RULES` in `src/config/referrals.ts` (copy for the UI). `src/config/referrals.test.ts` reads the migration and fails if they drift. To change a number, add a migration that replaces `private.referral_rules()` and update the config in the same commit.

Credits are rows in `public.credit_ledger` with `reason = 'grant'` and a `ref` of `referral:<referral id>:invitee`, `:inviter` or `:boost`. A unique index (`credit_ledger_referral_once`) on `(ref, kind)` makes each grant happen at most once, however often a trigger or function runs.

## How a referral flows

1. **Code.** Every active member gets a stable, unguessable code the first time they open `/invite` (10 characters from a 31-letter alphabet without look-alikes such as `0/o` and `1/l/i`, about 49 bits, generated in the database from `gen_random_bytes`). Codes live in `public.referral_codes`; members can read only their own.
2. **Landing page.** `/i/<code>` is public and shows the inviter's first name, their cover photo only if they turned on "Show my photo" (off by default), the Same Page pitch and a join button. The page is `noindex, nofollow` (meta tag and `X-Robots-Tag`) and `Cache-Control: private, no-store`. `robots.txt` deliberately does not block `/i/`, so crawlers see the noindex and chat apps can still build link previews.
3. **Cookie.** The proxy (`src/lib/supabase/proxy.ts`) sets an httpOnly, SameSite=Lax, 30-day cookie `kismet_invite` holding the code on every visit to `/i/<code>`. The latest link opened wins. The proxy is the only place a plain GET can set a cookie in this app.
4. **Attach.** The server attaches the cookie's code to the account right after sign-in, using the service role (`public.attach_referral`, never callable by members):
   - email code: the sign-in form posts to `/i/claim` (a Route Handler, because the proxy redirects signed-in visitors away from `/login` and `/signup`);
   - magic link: `/auth/confirm`; OAuth: `/auth/callback`;
   - and the landing page's "Finish your profile" button for someone already mid-onboarding.

   The database accepts it only for an account that is still onboarding, has no referrer yet, isn't the inviter, and whose inviter is active or paused. The answer is never shown to the browser. The cookie is cleared afterwards, except when rate limited (it then stays for the next sign-in).

5. **Rewards.** The trigger `profiles_referral_events` on `public.profiles` runs:
   - `private.qualify_referral` when `onboarded_at` goes from empty to set: welcome stars for the new member; stars for the inviter unless they are inactive or over the monthly cap; a boost straight away if the new member was already verified;
   - `private.reward_verified_referral` when `verified_at` is set: the boost, only for a rewarded (not capped) invite;
   - `private.reverse_referral` when `status` becomes `banned`.

   This works with any version of `complete_onboarding` and with no change to the onboarding screens.

6. **Notifications.** Rewards create a `referral` notification (`notification_type` value added by the migration). The new member's says who invited them; the inviter's never names who joined. `src/components/notifications/notification-center.tsx` renders them.

Referral statuses: `pending` (joined, still onboarding), `rewarded`, `capped` (new member rewarded, inviter over the monthly cap), `ineligible` (with `status_reason` `repeat_invitee`, `inviter_inactive` or `invitee_banned`) and `reversed`.

## Fraud guards

- **No self-referral:** the database refuses your own code, and a check constraint keeps `inviter_id <> invitee_id`.
- **One referrer per account, set once:** `invitee_id` is unique, and attaching only works while the account is still onboarding.
- **Only real, active accounts earn:** nothing is paid until the new member finishes onboarding, and nothing to an inviter who isn't active or paused. Demo and hidden profiles' links show as expired.
- **One reward per person:** the invitee's email is stored as a SHA-256 hash. If that email has been rewarded before (for example, someone deleted their account and signed up again), the new referral is marked `ineligible / repeat_invitee` and pays nothing.
- **Monthly cap:** at most 10 rewarded invites per inviter per calendar month (UTC), counted under an advisory lock so two simultaneous sign-ups can't both slip past the cap. Friends who join after the cap still get their welcome stars.
- **Rate limits:** invite lookups are limited to 120 an hour per network address (hashed), and attach attempts to 5 an hour per account, using the existing `rate_limit_hit`.
- **Reversal:** if the new member is banned within 14 days of finishing onboarding, `private.reverse_referral` takes back whatever is still unspent of that invite's rewards, from both sides, and marks the referral `reversed`. A ban before onboarding marks it `ineligible / invitee_banned`, so it never pays.

### Reversal math

For each grant from the referral (`ref like 'referral:<id>:%'`), the function locks the holder's balance (the same `stars:<user>` advisory lock the like flow takes, or the profile row for boosts), then works out how much of the grant is still unspent:

```
later  = credits of the same kind added after the grant that are still there
         (later grants and purchases, net of their own reversals)
take   = least(grant, greatest(balance - later, 0))
```

Spending is treated as first in, first out: later credits sit on top of the referral grant, so a member who bought a pack after being rewarded keeps everything they paid for, and a balance never goes below zero. The reversal is a ledger row with `reason = 'reversal'` and the same `ref`, so it is recorded once and audited like refunds.

## Privacy

- Inviters see only counts (opened, joined, rewarded, this month), never who joined or who opened their link.
- "Opened" counts distinct browsers: a keyed hash (HMAC with `APP_SECRET`, falling back to the rate-limit hash) of address and user agent, stored in `private.referral_visits` and deleted after 30 days by the `referral-visits-prune` cron job. Crawlers and link-preview bots, and the inviter's own visits, aren't counted.
- The invitee's email is kept only as a hash, for the repeat check.
- `public.referrals` has row level security on and no member access at all; members read their summary through `get_my_invite()`.
- When an account is deleted, its side of a referral becomes `null` so the other member's history and the reward audit trail stay intact.
- "Download my data" includes the member's invite code, whether they joined with an invite and how many invites they sent, without anyone else's identity.

## Where it shows up

| Place                           | What                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------ |
| `/i/<code>`                     | Public landing page (`src/app/i/[code]`, `src/components/invite/invite-landing.tsx`)       |
| `/invite`                       | Share link (Web Share API, copy fallback), progress, photo setting, plain-language terms   |
| Profile and Settings            | "Invite friends" links                                                                     |
| Matches list, Likes empty state | A dismissible prompt (remembered per device) after a first match and when no one likes you |
| Notifications                   | "You earned 3 stars", "You earned a boost", "3 stars, on Robin"                            |
| `/admin/users/<id>`             | Referrals section: code, who invited them, totals, the people they invited with statuses   |
| `/admin/referrals`              | Totals and top referrers for the last 7, 30 or 90 days                                     |

## Database objects

All added by `supabase/migrations/20261206000200_referrals.sql`; no existing function is redefined.

- Tables: `public.referral_codes`, `public.referrals`, `private.referral_visits`.
- Member functions: `get_my_invite()`, `set_invite_photo(boolean)`.
- Admin functions: `admin_referral_summary(uuid)`, `admin_top_referrers(days, limit)`.
- Service-role functions: `attach_referral(uuid, text)`, `lookup_invite(code, client, visitor, viewer)`.
- Internal: `private.referral_rules`, `new_invite_code`, `ensure_invite_code`, `grant_referral_credit`, `qualify_referral`, `reward_verified_referral`, `reverse_referral`, `prune_referral_visits`.
- Also: the `referral` notification type, the `credit_ledger_referral_once` index, the `profiles_referral_events` trigger and the `referral-visits-prune` cron job.

## Testing

- Database: `supabase/tests/database/08_referrals.test.sql` (pgTAP, run with `npx supabase test db`) covers codes, lookups and their rate limit, every attach outcome, rewards through the real `complete_onboarding`, idempotency, the verified boost, the monthly cap, repeat and inactive guards, reversal (including after spending and after buying more), and row level security.
- End to end: `e2e/referrals.spec.ts` opens a member's link in a fresh browser, signs up, finishes onboarding with the pledge, and checks both members' rewards, progress, notifications, the verified boost and the admin pages.
- Unit: `src/config/referrals.test.ts` keeps the UI's numbers and code format in line with the migration.
