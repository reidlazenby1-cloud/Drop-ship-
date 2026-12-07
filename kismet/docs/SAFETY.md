# Trust & Safety

How Kismet spots scams and abuse, what happens to a member it flags, and what members and moderators see. Everything here runs on Postgres and the app itself. No paid vendor is required (see [Optional vendors](#optional-vendors)).

The database side is one migration, `supabase/migrations/20261206000500_safety.sql`, tested by `supabase/tests/database/11_safety.test.sql`. The app side lives in `src/lib/safety/`.

---

## 1. Message risk scanning

Every message is scanned as it's inserted. Scanning **never blocks** a message. It only tags it.

| Flag           | Catches                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------------------- |
| `off_platform` | Phone numbers, email addresses, app handles, "add me on WhatsApp/Telegram/Snap", "let's move this chat" |
| `money`        | "Send me money", gift cards and their codes, wire services, fees to pay, payment handles and links      |
| `crypto`       | Investment pitches, promised % returns, "my uncle trades", crypto and trading platforms                 |
| `link`         | Web addresses, short links and bare domains                                                             |

- **Database:** `messages_risk_scan` (BEFORE INSERT) writes `messages.risk_flags`. It is exception-safe: a scanner bug leaves the flags empty rather than failing the send.
- **Recipient:** sees a calm **"Be careful"** note under the message (`src/components/chat/message-safety-note.tsx`). The note has a link to the safety tips and a **"Does this bother you?"** button, which opens the report flow with that message attached.
- **Sender:** sees nothing different. Their risk score rises (see [Risk score](#3-behavioral-risk-score)).

### Changing the patterns

The patterns live in `src/lib/safety/patterns.ts`. The migration and the pgTAP test hold copies between markers. The TS file is the source of truth.

1. Edit `RISK_PATTERNS` in `patterns.ts`, and add cases to `risk-cases.ts` (a phrase plus the flags it should produce, including near-misses that must stay clean).
2. Run `npx vitest run src/lib/safety`. `parity.test.ts` fails and prints the expected SQL for:
   - `-- risk-patterns:start/end` in the migration
   - `-- risk-cases:start/end` in `11_safety.test.sql`
3. Paste the blocks, then ship the pattern change in a **new** migration that replaces the rows of `private.message_risk_patterns` (never edit an applied migration in production).
4. Run `npm run test:db`. The same cases run against the SQL scanner, so the TS mirror (`scanMessage`, used for the UI note) and the database can't drift.

Pattern rules that keep both engines in agreement:

- Text is normalized first: lowercased, NFD with accents stripped, and padded with spaces.
- Word boundaries are written as `[^a-z0-9]`, not `\b`, because Postgres ARE and JS treat `\b` differently.
- Patterns are grouped by flag set into one alternation per set, because Postgres caches only 32 compiled regexes. Scanning costs about 0.16 ms per message.

## 2. "Are you sure?"

Before a message is sent, `detectHarassment` (`src/lib/safety/harassment.ts`) checks for insults, threats, sexual pressure and self-harm wishes aimed at the other person. On a match, the composer shows **"Are you sure?"** with **Edit message** (default, refocuses the composer) and **Send anyway**. Nothing is logged or sent until the member decides. This is a nudge only; it runs on the client and nothing about it reaches the server.

## 3. Behavioral risk score

`private.compute_member_risk` sums these signals (capped at 100):

| Signal              | Window                       | Rule                                                                                | Points       |
| ------------------- | ---------------------------- | ----------------------------------------------------------------------------------- | ------------ |
| `swipe_ratio`       | 24 h                         | ≥100 swipes and >95% likes                                                          | 25           |
| `swipe_timing`      | last 61 swipes, gaps ≤10 min | ≥30 gaps with a coefficient of variation <0.15 (bot-like rhythm)                    | 35           |
| `duplicate_openers` | 7 d                          | Same first message to ≥5 / ≥10 matches                                              | 35 / 50      |
| `reports`           | 30 d, one per reporter       | Scam or fake profile 25, anything else 15                                           | capped at 75 |
| `flagged_messages`  | 7 d, counted per match       | off_platform 8 (max 4 matches), money 18 (max 3), crypto 20 (max 3), link 4 (max 3) | capped at 70 |

Duplicate openers ignore the suggested icebreakers the chat offers (`src/lib/safety/openers.ts`, seeded between `-- suggested-openers:` markers; `parity.test.ts` checks every icebreaker template is covered) and anything shorter than `MIN_OPENER_LENGTH`.

The score is reassessed when a flagged message or a first message is sent, on report, and on swipes (from the 31st swipe of the day, every 10th). Admins, demo accounts and inactive members are skipped.

Thresholds live in `private.risk_settings` (one row):

| Setting                 | Default | Meaning                                                    |
| ----------------------- | ------- | ---------------------------------------------------------- |
| `watch_threshold`       | 30      | Listed on the Risk page's **Watch** tab                    |
| `restrict_threshold`    | 60      | Shadow-restricted automatically and queued for **Review**  |
| `disclose_restrictions` | false   | Tell the member immediately (true) or after review (false) |

```sql
update private.risk_settings set restrict_threshold = 70, watch_threshold = 35;
```

### What a restriction does

A restricted member keeps using the app normally from their side. The restriction reuses `profiles.hidden_pending_review`, plus a hold on messages:

- **Discovery and picks:** hidden; today's picks that already include them are removed.
- **Likes and stars:** recorded but not delivered (no "likes you" entry, no notification).
- **Messages to new matches are held** in `private.held_messages`. "New" means matched after the restriction, or a match where the other person hasn't replied yet. Held messages:
  - are visible to the sender as sent;
  - are invisible to the recipient through RLS (`message_visible`), realtime broadcast, the match preview, unread counts, `mark_read` and notifications.
- Conversations the other person already took part in carry on.

A restricted profile stays hidden even if a report is dismissed or an admin unhides it elsewhere (`profiles_keep_risk_hidden`); only the risk decision lifts it.

### Admin Risk page (`/admin/risk`)

Tabs: **Review** (restricted, waiting), **Watch** (above the watch threshold) and **Decided**. Each row shows the score, the signals in plain words, reports and flagged messages. Actions:

- **Clear:** restores visibility (unless reports independently keep the profile hidden), delivers held messages in order, resets the score, and tells the member the limits were lifted.
- **Warn:** the same, plus a warning statement. Needs a reason of at least 10 characters.
- **Ban:** closes the account for fraud (also bans the auth user), sends the statement by email, and triggers fraud notices. Held messages are never delivered. Needs a reason.
- **Restrict:** for a member on the Watch tab.

Every decision is audited in `admin_actions`.

## 4. Statements of reasons (DSA Art. 17)

Every restriction, warning, suspension, ban, report-driven hide, photo rejection and verification revoke writes a row to `public.moderation_statements`. It records:

- the decision and its scope/duration;
- the facts and circumstances;
- the ground (the Community Guidelines section);
- whether detection and the decision were automated;
- redress options.

Members read theirs in **Settings → Safety → Account standing** (`/settings/safety#standing`) and on `/account-status` for bans and suspensions. Bans and suspensions are also emailed, because the member may not be able to sign in.

Automated restrictions stay undisclosed until review when `disclose_restrictions` is false. Art. 17(2) exempts deceptive high-volume commercial content, and telling a scam operation which accounts were caught helps it. Once a moderator decides, the hidden statement is revealed alongside the outcome.

## 5. Fraud-ban notices (Romance Scam Prevention Act)

When an account is banned with a fraud reason (from the Risk page, or any ban whose reason mentions scam, fraud, fake profile, catfish, false identity or romance), everyone who matched or messaged them in the last **90 days** gets:

- an in-app **Safety notice**;
- an email that names the account, says it may have used a false identity, warns never to send money, and links to the FTC (reportfraud.ftc.gov) and the FBI's IC3 (ic3.gov).

Notices are idempotent (one per banned member and recipient, enforced by a unique key). Banned recipients are skipped. The emails have no unsubscribe link because the notice is legally required. They go through the same queue as other notification emails: `/api/cron/notify` calls `processSafetyEmails` first, which claims them with `claim_safety_emails`.

## 6. Share My Date

From a chat's menu, **Share my date** creates a private link (`/s/<token>`) a friend can open without an account. It shows:

- the time, place and notes;
- the match's first name and first photo;
- what to do if they're worried.

| Property    | Value                                                                             |
| ----------- | --------------------------------------------------------------------------------- |
| Lifetime    | 48 hours, or until turned off (Settings → Safety, or the dialog)                  |
| Token       | 32 random bytes, base64url; only its SHA-256 hash is stored                       |
| Privacy     | `noindex, nofollow`, `Referrer-Policy: no-referrer`; nothing else about the match |
| Rate limits | 10 shares a day and 3 live per match; 60 views per IP per 10 minutes              |
| Cleanup     | `date-shares-prune` cron (daily 04:37 UTC) deletes old shares                     |

The page reads the share through `view_date_share`, which only the service role can call, and counts each view so the member can see whether their friend opened it.

## 7. Optional vendors

The rule-based defaults above work on their own. Each of these vendors is a later, optional upgrade behind a narrow interface, so it can be added without changing the flows. None of them is wired up today, and none needs a key to run Kismet.

| Vendor                                     | Would replace or extend                                          | Shape of the interface                                                                   |
| ------------------------------------------ | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| OpenAI moderation (`OPENAI_API_KEY`)       | `detectHarassment` for "Are you sure?"                           | `(text) => Promise<HarassmentKind \| null>`; on error or timeout, fall back to the rules |
| AWS Rekognition (`AWS_ACCESS_KEY_ID`, ...) | Photo review: explicit content and celebrity/stock-photo matches | Server action after upload adds a `risk` signal or queues the photo for review           |
| Fingerprint (`FINGERPRINT_SECRET_KEY`)     | Ban evasion: same device across accounts                         | Adds a `device` signal to `member_risk.signals` with points like the existing ones       |

Rules for any provider:

- The rule-based check stays the default and the fallback; a vendor outage must never block a message or sign-up.
- Vendor results are **signals**, never decisions: they add points or queue a review.
- Message text and photos only leave Kismet if the privacy policy names the vendor.

## 8. Changes to existing functions

The migration redefines four existing functions so held messages stay invisible. Anyone changing them later must keep the hold checks:

- `private.broadcast_message`: no realtime message for held messages.
- `public.mark_read`: doesn't mark held messages.
- `public.get_matches`: previews and "your turn" skip held messages.
- `public.get_unread_counts`: doesn't count held messages.

It also adds the enum values `safety_notice` and `moderation` to `notification_type`, and the `messages.risk_flags` column.

## 9. Tests

| Suite                                    | Covers                                                                                           |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `npx vitest run src/lib/safety`          | Detectors, harassment, emails, TS↔SQL parity                                                     |
| `npm run test:db` (`11_safety.test.sql`) | Scanner cases, scoring, restriction effects, decisions, statements, fraud notices, Share My Date |
| `npx playwright test e2e/safety.spec.ts` | The note, report shortcut, "Are you sure?", Share My Date end to end                             |
