# Onboarding

Onboarding is where a new member invests in Kismet: the answers, photos and prompts they put in here decide how good their first picks are and how likely those picks are to reply. The flow is built to get people to a complete, specific profile and their first real matches in one sitting, and to never lose their work if they leave halfway.

```
/signup ─► /onboarding (5 chapters + pledge) ─► complete_onboarding ─► /onboarding/welcome
                                                                        reveal ─► upgrade (optional) ─► verify (optional) ─► /today
```

## The chapters

| Chapter                | Steps (`?step=`)                                                   | Saved by                                                       |
| ---------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------- |
| 1. You                 | `basics`, `identity`, `location`, `details` (optional)             | `save_basics`, `save_identity`, `set_location`, profile update |
| 2. Your intentions     | `goal`, `kids` (optional)                                          | `set_intentions`                                               |
| 3. Your photos         | `photos` (3 required, 4+ encouraged)                               | the existing upload and moderation flow (`PhotoManager`)       |
| 4. Your prompts        | `prompts` (3 answers)                                              | `set_prompts`                                                  |
| 5. Your Same Page quiz | `drinking` (optional), `smoking` (optional), `interests` (3 to 10) | `set_intentions`, `set_interests`                              |
| Last step              | `pledge`                                                           | `complete_onboarding`                                          |

The step list, chapters, validation and resume rules live in `src/components/onboarding/flow-steps.ts` (pure, unit tested). The page is `src/app/onboarding/onboarding-flow.tsx`.

- **Progress:** "Chapter N of 5 · title" with a five-segment bar and, for chapters with several steps, "x of y".
- **Navigation:** every step has its own `?step=` URL. Continue pushes a history entry; Back (the button or the browser) returns through it, and Forward works. Nobody can jump past an unanswered required step by editing the URL.
- **Optional steps** show "Skip for now" until answered, then "Continue".
- **Accessibility:** answers are native radios and checkboxes inside labelled fieldsets (arrow keys, Space, screen-reader names), the heading takes focus on every step, the match-signal meter is a `role="meter"`, coaching and save status are announced politely, and every animation goes through `MotionConfig reducedMotion="user"`.

## Saved as you go

Nothing is lost on a refresh, a closed tab or a dropped connection:

1. **This tab:** every change is written synchronously to `sessionStorage` (`kismet:onboarding:<userId>`), so a refresh restores the exact keystrokes.
2. **The server:** a draft of the answers (not photos, which upload on their own) is saved to `onboarding_progress` 700 ms after typing stops, immediately on a step change, and flushed on `visibilitychange`, `pagehide` and `online`. Offline, the header says "Saved on this device" and it retries.
3. **On load:** the server renders from the saved profile plus the server draft; then, once on mount, the tab copy wins if it is newer (`savedAt`). The step resumes from `?step=` or the saved step, clamped to the furthest step the answers allow.
4. **Commits:** each group of steps is committed through its existing RPC when you Continue past it, but only if it changed. Edits made after going Back are committed before `complete_onboarding`.

The draft format is validated with zod (`src/components/onboarding/draft.ts`); retired prompts or interests are dropped on restore. Once the profile is complete the server empties the draft.

## Coaching (rule-based, never blocking)

**Prompt coach** (`prompt-coach.ts`): runs 650 ms after typing stops and shows one tip at a time, in this order:

1. **Generic** phrases ("I love to travel", "work hard play hard", "partner in crime", "foodie", "Netflix and chill", "just ask", "no drama", "live laugh love" and more) get a named, friendly tip.
2. **Too short** (under 25 characters or 5 words).
3. **No specifics** (mostly vague words and no names, places, numbers or quotes).
4. **No hook** (nothing that invites a reply), skipped for prompts that are hooks by design.
5. Otherwise: "Specific and easy to reply to. Nice."

Every tip comes with a concrete rewrite idea from a curated list (two per catalog prompt, "Another idea" cycles them). Nothing here ever disables Continue. There is also a gentle note when all three prompts come from the same category.

**Photo coaching** (`photo-coach.ts`, `photo-step.tsx`): the minimum stays at three; a live guide encourages a fourth ("Good start. Add a fourth?") with a six-slot meter. On-device checks of each thumbnail (no upload, no vendor) flag photos that look very dark and pairs that look nearly identical (a 64-bit difference hash). These read as "What we noticed", never as failures. Six standing photo tips sit underneath.

## The Same Page quiz

Each quiz step explains how that answer counts in the Same Page score, matching the scoring in the database: what you're looking for is 40 of 100 points (same answer in full, one step apart keeps 70%), lifestyle 25 (kids 12.5, drinking and smoking 6.25 each), shared interests 25, prompts 10; an unanswered question counts as a neutral half. A **Match signal** meter fills as answers come in.

"You and N% of members said the same" appears only when there are real numbers: `same_page_answer_shares()` counts active, onboarded, non-demo members, returns nothing below 100 of them, is callable only with the service role, and is cached for an hour (`src/app/onboarding/data.ts`).

## The reveal, the upgrade moment and verification

`/onboarding/welcome` runs after `complete_onboarding`, because daily picks only exist for active members.

- **Reveal:** the Same Page orb animates to today's strongest real score from `get_daily_picks`, and up to three of today's picks are previewed as cards like the Today page. Locked picks are summarized honestly ("N more picks today, scores up to X"). No picks yet shows a friendly empty state, and a note explains photos still under review.
- **Upgrade (free and Plus members only):** an optional comparison of Plus and Select built from the real allowances and the cheapest real price, with links to `/premium?tier=plus|select`. "Not now" is as prominent as the plans; no timers, no fake scarcity, and "Nothing is charged unless you choose a plan."
- **Verify (unless already verified or pending):** what the selfie check involves, who sees it, and what it earns (the badge, showing up for verified-only members, a small ranking lift), linking to `/verify`. "Later" takes them in.
- **Landing:** `/today` if there are picks, otherwise `/discover?welcome=1`.

Every part degrades on its own: missing prices hide prices, a failed picks query shows the empty state, and nothing can block getting into the app.

## Data: migration `20261206000600_onboarding`

- `public.onboarding_progress` (one row per member, owner can read, no direct writes): `step`, `furthest`, `draft` (16 KB cap), `reached` (`{"<step>": "<first reached at>"}`), timestamps. Deleted with the profile.
- `public.save_onboarding_progress(p_step, p_furthest default null, p_draft default null)`: the only writer, for members who are onboarding, active or paused. The welcome steps record `reveal`, `upgrade`, `verify` and `done`.
- `public.same_page_answer_shares(p_min_sample default 100)`: aggregate answer shares, service role only.
- Tests: `supabase/tests/database/12_onboarding.test.sql`.

### Funnel query

Where people drop off, from the first time each step was reached:

```sql
select step, count(*) as members
from public.onboarding_progress, jsonb_object_keys(reached) as step
where created_at > now() - interval '30 days'
group by step
order by members desc;
```

Median time from first step to a complete profile:

```sql
select percentile_cont(0.5) within group (
  order by (reached->>'pledge')::timestamptz - (reached->>'basics')::timestamptz
) as median_time_to_pledge
from public.onboarding_progress
where reached ? 'pledge' and reached ? 'basics';
```

## Tests

- Unit (`npm run test`): `flow-steps`, `draft`, `prompt-coach` and `photo-coach` in `src/components/onboarding/`.
- Database: `12_onboarding.test.sql`.
- End to end (`e2e/onboarding.spec.ts`): under-18 block; every chapter; back and forward; the coach (short, generic, strong); resume after a refresh and in a brand-new tab before pressing Continue; the reveal with a real pick; the upgrade and verify steps; the saved profile and funnel rows.
