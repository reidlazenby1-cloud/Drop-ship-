# Launch checklist

Work through this before you invite real members. Items marked **(blocker)** must be done; the rest can follow in the first weeks.

## Legal and trust

- [ ] **(blocker)** A lawyer has reviewed and adapted the terms, privacy policy and community guidelines (`src/config/legal.ts` and the pages under `src/app/(marketing)`) for your company, your launch states or countries and your data practices. Then set `NEXT_PUBLIC_LEGAL_REVIEWED=true` and redeploy to remove the draft banners.
- [ ] **(blocker)** Trademark clearance for "Kismet" (or your new name) in class 045 (dating services) and 009/042 (software). See the README's "Renaming the brand".
- [ ] **(blocker)** Company formed, and `NEXT_PUBLIC_LEGAL_ENTITY`, `NEXT_PUBLIC_SUPPORT_EMAIL` and `NEXT_PUBLIC_SAFETY_EMAIL` set to real, monitored addresses.
- [ ] The privacy policy matches what you actually use: Supabase, Vercel, Stripe, Resend, plus any analytics you add.
- [ ] Data export (**Settings → Download my data**) and account deletion tested end to end on production.
- [ ] Check the dating-app laws where you launch (for example safety-disclosure, background-check-notice or age-verification rules) and adjust the safety center and terms with your lawyer.

## Safety operations

- [ ] **(blocker)** Named people own the report queue (**Admin → Reports**) with a target response time (for example under 24 hours, under 1 hour for threats or minors).
- [ ] **(blocker)** Someone reviews **Admin → Photos** at least daily. Auto-approve (**Admin → Settings**) stays off until volume makes manual review impossible; then add an automated image-moderation service first.
- [ ] A written escalation process: suspend vs ban, preserving evidence (reports keep a snapshot automatically), and how you respond to law-enforcement requests.
- [ ] The safety email inbox is monitored daily.
- [ ] The safety center's crisis resources are right for every country you launch in.

## Product

- [ ] **(blocker)** No demo data in production: `npm run purge:demo -- --dry-run` against production reports 0 profiles, and `select show_demo_profiles from public.app_config;` returns `false`.
- [ ] **(blocker)** Full journey tested on a real iPhone (Safari) and Android phone (Chrome): sign-up, onboarding, photos, discover, like, match, chat, report, block, Plus purchase, cancellation, account deletion.
- [ ] PWA install tested on both platforms, including opening from the home screen.
- [ ] Push notifications tested on both platforms (iPhone: from the Home Screen app): a like, a match and a message each arrive within seconds, and tapping one opens the right screen.
- [ ] Limits reviewed in **Admin → Settings** (25 free likes a day; 1 free, 5 Plus and 10 Select stars a week by default).
- [ ] Enough real members in your launch city that a new member sees good profiles on day one (see the README's playbook).
- [ ] Optional: Google sign-in enabled (DEPLOY.md, step 8).

## Payments

- [ ] **(blocker)** Stripe in live mode: `npm run stripe:setup` run with the live key, and the live `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` set in Vercel.
- [ ] **(blocker)** The live webhook endpoint is subscribed to the six events listed in DEPLOY.md, step 5 (an endpoint created before packs existed is missing `checkout.session.async_payment_succeeded` and `charge.refunded`).
- [ ] **(blocker)** One real purchase made and refunded on production, and the webhook delivery shows 200 in Stripe.
- [ ] **(blocker)** One star pack bought on production: the stars appear on the success page, and a full refund in Stripe takes them back.
- [ ] A Plus member upgraded to Select through the confirm screen, and the prorated invoice looks right.
- [ ] Stripe Tax decided with your accountant (`STRIPE_AUTOMATIC_TAX=true` once registrations are set up).
- [ ] Refund policy written and linked from the terms; Stripe branding and receipts set.
- [ ] Stripe Radar left on, and email alerts set for disputes.

## Email

- [ ] **(blocker)** Custom SMTP through Resend configured in Supabase (DEPLOY.md, step 4) and sign-in codes arrive within a minute at Gmail, Outlook and iCloud addresses.
- [ ] SPF, DKIM and DMARC records in place; a test email lands in the inbox, not spam.
- [ ] Notification emails working: `net._http_response` shows 200s (DEPLOY.md, step 7).

## Infrastructure

- [ ] **(blocker)** Supabase on a paid plan (daily backups, no pausing). Consider the point-in-time recovery add-on once you have paying members.
- [ ] **(blocker)** Vercel on Pro (the Hobby plan is non-commercial).
- [ ] **(blocker)** `https://yourdomain.com/api/health` returns `200` with `"status":"ok"` on the production domain (DEPLOY.md, step 6.7).
- [ ] Uptime monitoring on `https://yourdomain.com/api/health` (alert on anything but 200; it checks the app and the database on every call and is never cached), for example Better Stack or UptimeRobot.
- [ ] The scheduled jobs are running: `select jobname, status, start_time from cron.job_run_details order by start_time desc limit 20;` shows recent `succeeded` runs for every job in DEPLOY.md, step 2.
- [ ] Error tracking. None is wired in; Sentry's Next.js SDK is the usual choice.
- [ ] Spend alerts set in Supabase, Vercel, Resend and Stripe.

## Security

- [ ] **(blocker)** Two-factor authentication on every account that can reach production: GitHub, Vercel, Supabase, Stripe, Resend, your domain registrar and your email.
- [ ] **(blocker)** On the commit you deploy: `npm run check`, `npm run test:db` and `npm run build` pass, and the end-to-end suite passes against the local stack (`npm run test:e2e`, which includes the accessibility audit in `e2e/a11y.spec.ts`).
- [ ] Secrets exist only in Vercel and your password manager; `APP_SECRET` and `CRON_SECRET` are unique to production.
- [ ] Admin access limited to the people who need it (`npm run make-admin -- email --revoke` to remove).
- [ ] Supabase network restrictions and SSL enforcement reviewed (Project Settings → Database).

## Quality

- [ ] **(blocker)** No serious or critical accessibility issues: `e2e/a11y.spec.ts` passes in dark and light (it runs axe on the landing page, pricing, sign-in and every main app screen).
- [ ] Keyboard-only pass on a laptop: skip link, sign-in, a like, a match and a chat message without a mouse, with a visible focus ring throughout.
- [ ] VoiceOver (iPhone) and TalkBack (Android) pass: the deck card, the Like/Pass buttons and the chat composer are announced by name.
- [ ] With "Reduce motion" on (iOS: Settings → Accessibility → Motion), the app works without slides, springs or looping animations.
- [ ] Lighthouse (mobile) on the production domain: Performance 90+ and Accessibility 100 on `/`; re-check `/discover` signed in after any change to the deck. Watch real-user Core Web Vitals once you have traffic (LCP under 2.5 s, INP under 200 ms, CLS under 0.1 at the 75th percentile).

## SEO and marketing

- [ ] Domain live with HTTPS; `www` redirects to the root (or the reverse).
- [ ] `https://yourdomain.com/sitemap.xml` submitted in Google Search Console and Bing Webmaster Tools.
- [ ] Share previews checked (paste the URL into iMessage, WhatsApp and LinkedIn): the Open Graph image and title look right.
- [ ] Analytics added. None is wired in; Vercel Web Analytics or Plausible are privacy-friendly and quick (update the privacy policy).
- [ ] A city waitlist or launch list ready for your first community partners.

## Go / no-go

Launch the first city when all blockers are checked and, in a closed beta of 50–100 people:

- [ ] 60%+ of sign-ups complete a profile with 3+ photos.
- [ ] Half of active members get a match in their first week.
- [ ] No unresolved safety report older than 24 hours.
- [ ] No open bugs in sign-in, matching, chat or payments.
