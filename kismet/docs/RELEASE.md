# Release engineering notes

What the release pass checked and changed, how to repeat it, and what to fold into the README.

## Release gates

Run these on the commit you deploy (the launch checklist lists them as blockers):

| Gate                     | Command                                                                                              | What it covers                                                                                                                                          |
| ------------------------ | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typecheck, lint and unit | `npm run check`                                                                                      | Includes `src/lib/deploy-readiness.test.ts` (below)                                                                                                     |
| Database                 | `npm run test:db`                                                                                    | pgTAP: RLS, matching, billing, moderation                                                                                                               |
| Production build         | `npm run build`                                                                                      | Must succeed; marketing pages stay static (○), app screens partially prerendered (◐), only API and auth handlers dynamic (ƒ)                            |
| End to end               | `npm run dev`, then `STRIPE_WEBHOOK_SECRET=whsec_test_local_secret npm run test:e2e`                 | Sign-up, onboarding, discovery, chat, notifications, premium and packs, admin, verification, the phone menu, `/api/health`, and the accessibility audit |
| Accessibility only       | `npx playwright test e2e/a11y.spec.ts`                                                               | axe on 11 screens × dark and light, skip links, reduced motion                                                                                          |
| Lighthouse (mobile)      | `npx lighthouse <url> --chrome-flags="--headless --no-sandbox"` against `npm run build && npm start` | Run on an idle machine: simulated throttling scales measured CPU time, so a busy machine inflates Total Blocking Time and lowers the performance score  |

## What `src/lib/deploy-readiness.test.ts` enforces

It fails `npm run check` when:

- the code reads an environment variable (`process.env.X`, `serverEnv('X')`, `optionalServerEnv('X')` in `src`, `scripts`, `e2e` or the configs) that `.env.example` doesn't document, or that `docs/DEPLOY.md` doesn't mention (test-only knobs excepted);
- the Stripe webhook handler, `scripts/stripe-setup.ts` and `docs/DEPLOY.md` disagree on the webhook events;
- a migration schedules a `pg_cron` job that `docs/DEPLOY.md` doesn't list.

When it fails after a merge, document the new setting or job rather than loosening the test.

## Health check

`GET /api/health` (and `HEAD`) answers `200 {"status":"ok","database":"ok","latencyMs":N}` when the app is serving and Postgres answers through the Supabase API, `503` with `"database":"unreachable"` or `"not_configured"` otherwise. It reads one row of the public interests catalog with the publishable key (no secret, nothing private), times out after 3 seconds, never reports error details and is never cached (`no-store`, and it runs at request time under Cache Components). Point uptime monitors at it.

## Accessibility pass

`e2e/a11y.spec.ts` runs axe-core (WCAG 2.2 A and AA plus best practices) on the landing page, pricing, login, discover, today, likes, matches, a chat, profile, settings and premium, in dark and light. Serious and critical violations fail the run; milder ones are attached to the test report. Before the fixes, premium failed on two serious rules and every app screen lacked a main landmark; now every screen reports zero violations of any impact in both themes.

Fixed:

- No `<main>` landmark anywhere in the app: the `(app)` layout now wraps screens in `<main id="main">` and adds a skip link past the side navigation.
- Premium pack buttons had an `aria-label` that dropped their visible text (and read "Buy 1 boosts"); the accessible name now comes from the visible text plus screen-reader-only words ("Buy 12 stars for $14.99, $1.25 each, Popular").
- The membership comparison scrolls sideways on phones but couldn't be reached by keyboard; it is now a focusable, labelled group.
- Motion animations ignored the system reduce-motion setting (only CSS honored it): the app, onboarding and sign-up are wrapped in `MotionConfig reducedMotion="user"` (`src/components/providers/motion-provider.tsx`). The spec samples every frame of Today's entrance to prove cards no longer slide in.
- Navigation links mark the current screen with `aria-current="page"`; the top deck card's label now has a role so screen readers announce it.

Still worth a human pass (axe can't judge them): text over photos and gradients (axe reports these as "needs review"), VoiceOver and TalkBack on real phones, and keyboard-only flows. The launch checklist's Quality section lists them.

## Performance pass

Measured with Lighthouse 13.7 (mobile, simulated throttling) against `next start`.

| Page                  | Before                                             | After                                                    |
| --------------------- | -------------------------------------------------- | -------------------------------------------------------- |
| `/` JavaScript (gzip) | 191 KB                                             | 170 KB (−21 KB: the phone menu sheet loads on first use) |
| `/` idle machine      | Performance 98, LCP 1.2 s, TBT 140–170 ms, CLS 0   | —                                                        |
| `/` same load, A/B    | Performance 79, 79 (TBT 910–940 ms)                | Performance 94, 95, 92 (TBT 250–330 ms)                  |
| `/discover` idle      | Performance 84 / 76, LCP 3.1–3.7 s, TBT 400–530 ms | —                                                        |
| `/discover` same load | Performance 66, 75, 79                             | Performance 68, 63, 70 (within noise)                    |
| Accessibility score   | `/` 100, `/discover` 99                            | `/` 100, `/discover` 100                                 |

"Same load, A/B" alternated the two builds run by run on a shared, busy machine; compare within a row, not across rows. Landing LCP (1.2 s) and CLS (0) were already good: the hero is text, both fonts are preloaded with metric-matched fallbacks, and nothing shifts.

`/discover` is bound by hydration, not the network: its LCP image is now hinted (`fetchpriority="high"`, which Lighthouse confirms) but the paint waits on about 380 KB of gzipped JavaScript (React, the Supabase client with Realtime about 69 KB, Motion about 50 KB) and on the skeleton-to-content view transition. The next wins, if `/discover` needs them: load Motion through `LazyMotion` with `m` components (roughly halves its size), keep the Supabase Realtime client off the first paint, and skip the reveal transition on the first load (keep it for client navigations). Each touches the design system, so they belong with that team.

Checked and left alone: the Fraunces variable font (120 KB) carries the SOFT and optical-size axes the design uses; dropping the unused WONK axis saves only 0.2 KB. The route table has nothing accidentally dynamic: all four guides prerender, `/api/billing/catalog` is cached for a minute, `/api/health` is dynamic on purpose.

## Bugs fixed along the way

- `e2e/verify.spec.ts` hardcoded `http://localhost:3000` for the moderator's browser, so the spec failed against any other `E2E_BASE_URL`.

## For the README

Suggested additions to **Testing**:

- **Accessibility:** `e2e/a11y.spec.ts` (part of `npm run test:e2e`) runs axe on every primary screen in dark and light and fails on serious or critical issues; it also checks the skip links and reduced motion.
- **Deploy readiness:** `npm test` includes `src/lib/deploy-readiness.test.ts`, which fails when an environment variable, Stripe webhook event or scheduled job is missing from `.env.example` or `docs/DEPLOY.md`.
- **Health:** `GET /api/health` returns 200 when the app and database are up (503 otherwise); use it for uptime monitoring.

And to **What's in the product → Account / PWA** or **Architecture**: `src/app/api/health` (uptime and deploy checks). Add `docs/RELEASE.md` next to the deploy guide and launch checklist in the links at the top.
