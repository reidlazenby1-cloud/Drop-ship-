# Deploying Kismet

This takes about an hour the first time. You'll set up four services, in this order:

| Service                          | What it does                                                    | Cost to start                                                                     |
| -------------------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| [Supabase](https://supabase.com) | Database, sign-in, photo storage, realtime chat, scheduled jobs | Free tier for testing; **Pro ($25/month) for launch** (daily backups, no pausing) |
| [Resend](https://resend.com)     | Sign-in codes and notification emails                           | Free up to 3,000 emails a month                                                   |
| [Stripe](https://stripe.com)     | Plus and Select memberships, star and boost packs               | No monthly fee; about 2.9% + 30¢ per charge                                       |
| [Vercel](https://vercel.com)     | Hosts the website and app                                       | Hobby is free but non-commercial; **Pro ($20/month) for launch**                  |

You also need a domain (for example from Cloudflare, Namecheap or Vercel) and a terminal with Node.js 20.9+ and this repository cloned.

Throughout, replace `yourdomain.com` with your domain and `<ref>` with your Supabase project reference (the `abcdefghijklmnop` part of `https://abcdefghijklmnop.supabase.co`).

---

## 1. Create the Supabase project

1. Go to supabase.com → **New project**. Pick the region closest to your first city (for example **East US** for New York or Austin). Generate a strong database password and save it in your password manager.
2. Wait for the project to finish provisioning (about two minutes).
3. Collect three values for later:
   - **Project URL:** Project Settings → Data API → Project URL.
   - **Publishable key** (`sb_publishable_...`): Project Settings → API Keys.
   - **Secret key** (`sb_secret_...`): Project Settings → API Keys → Secret keys. Treat it like a root password.

## 2. Apply the database migrations

From the `kismet` folder:

```bash
npx supabase login                          # opens the browser once
npx supabase link --project-ref <ref>       # asks for the database password
npx supabase db push                        # applies every file in supabase/migrations
```

This creates every table, security policy and function, plus the photo storage buckets, the realtime settings, the 28,569-city list and the scheduled jobs. `supabase/seed.sql` is for local development only and is **not** applied to your project.

Check it worked in the dashboard's **SQL Editor**:

```sql
select count(*) from public.cities;          -- 28569
select jobname, schedule from cron.job order by jobname;
-- email-worker (every minute), maintenance (hourly), lifecycle (every 5 minutes), plus the jobs below
```

You should see these jobs:

| Job                 | Schedule           | What it does                                                                           |
| ------------------- | ------------------ | -------------------------------------------------------------------------------------- |
| `daily-picks-prune` | daily at 04:41 UTC | Deletes daily picks older than 14 days                                                 |
| `events-retention`  | daily at 03:23 UTC | Deletes analytics events older than 400 days, in batches (see ANALYTICS.md)            |
| `date-shares-prune` | daily at 04:37 UTC | Deletes expired Share My Date links                                                    |
| `email-worker`      | every minute       | Sends batched notification emails through `/api/cron/notify` (needs step 7)            |
| `lifecycle`         | every 5 minutes    | Likes roundup, your-turn reminders, morning picks push, catch-up emails (needs step 7) |
| `maintenance`       | hourly             | Lifts expired suspensions and boosts, removes abandoned sign-ups, clears old rows      |
| `member-stats`      | every 10 minutes   | Refreshes the ranking signals and trims the impressions log                            |
| `push-sweeper`      | every minute       | Retries push notifications a lost request left behind (through `/api/push/dispatch`)   |
| `referral-visits-prune` | daily at 05:23 UTC | Deletes invite-link visit records used for rate limiting                           |

## 3. Set up Resend (email)

1. resend.com → **Domains** → **Add domain**. Use a subdomain such as `mail.yourdomain.com` so marketing tools can use the root domain later.
2. Add the DNS records Resend shows (SPF and DKIM) at your DNS provider, then click **Verify**. It usually takes a few minutes.
3. Also add a DMARC record at your DNS provider so mailbox providers trust you:

   | Type | Name                    | Value                                               |
   | ---- | ----------------------- | --------------------------------------------------- |
   | TXT  | `_dmarc.yourdomain.com` | `v=DMARC1; p=none; rua=mailto:dmarc@yourdomain.com` |

4. **API Keys** → **Create API key** with sending access. Save it.
5. Decide your sender, for example `Kismet <hello@mail.yourdomain.com>`. This is `EMAIL_FROM`.

## 4. Configure sign-in (Supabase Auth)

In the Supabase dashboard, under **Authentication**:

1. **URL Configuration**
   - Site URL: `https://yourdomain.com`
   - Redirect URLs: add `https://yourdomain.com/**`. If you'll test on Vercel's preview URLs, also add `https://*-yourteam.vercel.app/**`.
2. **Sign In / Providers → Email**: keep Email enabled and **Confirm email** on. Set **Email OTP Expiration** to `900` seconds and **Email OTP Length** to `6`.
3. **Emails → SMTP Settings**: turn on custom SMTP. Supabase's built-in sender is for testing only (a few emails an hour, and only to your team's addresses).

   | Field        | Value                       |
   | ------------ | --------------------------- |
   | Host         | `smtp.resend.com`           |
   | Port         | `465`                       |
   | Username     | `resend`                    |
   | Password     | your Resend API key         |
   | Sender email | `hello@mail.yourdomain.com` |
   | Sender name  | `Kismet`                    |

4. **Emails → Templates**. Kismet signs people in with a 6-digit code, so the templates must contain `{{ .Token }}`. For each template, paste the subject and the contents of the file into the body:

   | Template             | Subject                          | Body                                   |
   | -------------------- | -------------------------------- | -------------------------------------- |
   | Confirm signup       | `Your Kismet code: {{ .Token }}` | `supabase/templates/otp.html`          |
   | Magic link           | `Your Kismet code: {{ .Token }}` | `supabase/templates/otp.html`          |
   | Change email address | `Confirm your new Kismet email`  | `supabase/templates/email_change.html` |

5. **Rate Limits**: with custom SMTP in place, raise **emails sent per hour** to at least `100`. The app adds its own per-IP and per-email limits on top.

## 5. Set up Stripe (Kismet Plus)

Do this in **test mode** first; you'll repeat it in live mode at the end.

1. Stripe dashboard → **Developers → API keys** → copy the **Secret key** (`sk_test_...`).
2. From the `kismet` folder, create the product, the three prices, the customer portal and the webhook in one go:

   ```bash
   STRIPE_SECRET_KEY=sk_test_... npm run stripe:setup -- --webhook-url https://yourdomain.com/api/stripe/webhook
   ```

   It's safe to run again: it reuses what already exists. It creates:
   - the **Kismet Plus** product with prices `premium_monthly` ($19.99), `premium_semiannual` ($79.99 every 6 months), `premium_quarterly` ($44.97 every 3 months) and `premium_annual` ($119.88 a year);
   - the **Kismet Select** product with `select_monthly` ($39.99) and `select_semiannual` ($159.99 every 6 months);
   - **Stars** and **Boosts** products with one-time pack prices (`stars_3`, `stars_12`, `stars_30`, `boosts_1`, `boosts_3`, `boosts_10`);
   - all found by lookup key, so you can change amounts in Stripe later without a deploy (keep the keys; Select keys must start with `select_`);
   - a **customer portal** configuration (cancel at period end, switch plans and between Plus and Select with proration, update card, invoices);
   - a **webhook endpoint** at `/api/stripe/webhook` subscribed to exactly these six events (the ones the handler acts on):
     - `checkout.session.completed`
     - `checkout.session.async_payment_succeeded`
     - `customer.subscription.created`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
     - `charge.refunded`

     It prints the endpoint's **signing secret** (`whsec_...`); save it as `STRIPE_WEBHOOK_SECRET`. If you create the endpoint by hand in the Stripe dashboard instead, select the same six events.

   Already set up from an earlier version? Rerun the script to add the new products and prices, and add the two new events (`checkout.session.async_payment_succeeded`, `charge.refunded`) to your existing webhook endpoint in the Stripe dashboard.

3. Optional: **Settings → Branding** (logo, `#e11d52`) so checkout and receipts look like Kismet, and **Tax** if you need to collect sales tax (then set `STRIPE_AUTOMATIC_TAX=true` in step 6).

## 6. Deploy to Vercel

1. vercel.com → **Add New → Project** → import this GitHub repository.
2. **Root Directory**: click **Edit** and choose `kismet`. Framework: Next.js (detected automatically). Leave the build and install commands as they are.
3. **Environment Variables**: add these for Production (and Preview if you use preview deployments). Every key is explained in [`.env.example`](../.env.example).

   | Key                                    | Value                                                   |
   | -------------------------------------- | ------------------------------------------------------- |
   | `NEXT_PUBLIC_SITE_URL`                 | `https://yourdomain.com`                                |
   | `NEXT_PUBLIC_SUPABASE_URL`             | `https://<ref>.supabase.co`                             |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...`                                    |
   | `SUPABASE_SECRET_KEY`                  | `sb_secret_...`                                         |
   | `APP_SECRET`                           | output of `openssl rand -base64 32`                     |
   | `CRON_SECRET`                          | output of `openssl rand -base64 32` (a different value) |
   | `RESEND_API_KEY`                       | `re_...`                                                |
   | `EMAIL_FROM`                           | `Kismet <hello@mail.yourdomain.com>`                    |
   | `STRIPE_SECRET_KEY`                    | `sk_test_...` for now                                   |
   | `STRIPE_WEBHOOK_SECRET`                | `whsec_...` from step 5                                 |
   | `NEXT_PUBLIC_SUPPORT_EMAIL`            | `support@yourdomain.com`                                |
   | `NEXT_PUBLIC_SAFETY_EMAIL`             | `safety@yourdomain.com`                                 |
   | `NEXT_PUBLIC_LEGAL_ENTITY`             | your company's legal name                               |
   | `NEXT_PUBLIC_VAPID_PUBLIC_KEY`         | from `npm run vapid` (web push)                         |
   | `VAPID_PRIVATE_KEY`                    | from `npm run vapid`                                    |
   | `VAPID_SUBJECT`                        | `mailto:support@yourdomain.com`                         |

   Optional keys (the defaults are fine to launch with):

   | Key                          | Default | When to set it                                                                               |
   | ---------------------------- | ------- | -------------------------------------------------------------------------------------------- |
   | `STRIPE_AUTOMATIC_TAX`       | off     | `true` once Stripe Tax and your registrations are set up (step 5.3)                          |
   | `NEXT_PUBLIC_GOOGLE_SIGN_IN` | off     | `true` after the Google provider is enabled in Supabase (step 8)                             |
   | `NEXT_PUBLIC_LEGAL_REVIEWED` | off     | `true` only after a lawyer has reviewed the terms, privacy policy and guidelines             |
   | `OTP_RATE_LIMIT_PER_IP`      | `60`    | Sign-in codes per IP address per hour. Raise it if many members share one network (a campus) |
   | `OTP_RATE_LIMIT_PER_EMAIL`   | `6`     | Sign-in codes per email address per hour                                                     |

   Leave `MAILPIT_URL` unset in production (it is the local test inbox). Don't add `VERCEL_ENV`: Vercel sets it, and only `production` lets search engines index the site. Run `npm run vapid` once on your computer for the three web push values, and keep them: generating new ones later makes every member turn notifications on again.

4. Click **Deploy**. The first build takes about three minutes.
5. **Settings → Domains** → add `yourdomain.com` (and `www.yourdomain.com`, redirecting to the root). Add the DNS records Vercel shows.
6. If you changed any `NEXT_PUBLIC_` value after the first deploy, go to **Deployments → ⋯ → Redeploy**: those values are built into the bundle.
7. Check the deployment is live and can reach the database:

   ```bash
   curl -i https://yourdomain.com/api/health
   # HTTP/2 200 ... {"status":"ok","database":"ok","latencyMs":42}
   ```

   A `503` with `"database":"not_configured"` means the Supabase URL or publishable key is missing from this deployment; `"unreachable"` means Supabase didn't answer within 3 seconds (paused project, wrong URL or key, or an outage). The endpoint is public, reads no private data and is never cached, so it is also what your uptime monitor should watch (see the launch checklist).

## 7. Turn on the email worker and push notifications

Notification emails (new matches, messages) are sent by a Supabase cron job that calls your site every minute, and push notifications are sent the moment something happens by a database trigger that calls `/api/push/dispatch`. Both need the same two secrets in Supabase Vault. In the Supabase **SQL Editor**:

```sql
select vault.create_secret('https://yourdomain.com', 'app_url');
select vault.create_secret('<the same CRON_SECRET you set in Vercel>', 'cron_secret');
```

The same two Vault secrets drive the `lifecycle` job (every 5 minutes: the daily likes roundup, your-turn reminders, the morning picks push and catch-up emails; see [LIFECYCLE.md](LIFECYCLE.md)).

To change one later: `select vault.update_secret(id, 'new value') from vault.secrets where name = 'app_url';`

Check it's running a few minutes later:

```sql
select status, return_message, start_time
from cron.job_run_details order by start_time desc limit 10;

select status_code, content, created from net._http_response order by created desc limit 10;
```

`status_code` 200 means your site accepted the call; 401 means the two `CRON_SECRET` values don't match.

To check push, turn on notifications in **Settings → Push notifications** on your phone (on iPhone, add the site to your Home Screen first and open it from there), then have a second account like you. `select push_status, count(*) from public.notifications group by 1;` shows `sent` when it works; `skipped` everywhere usually means the VAPID variables are missing in Vercel.

## 8. Optional: Google sign-in

1. Google Cloud Console → **APIs & Services → OAuth consent screen**: set it up for external users with your app name, logo and privacy policy URL (`https://yourdomain.com/privacy`).
2. **Credentials → Create credentials → OAuth client ID** → Web application. Authorized redirect URI: `https://<ref>.supabase.co/auth/v1/callback`.
3. Supabase → **Authentication → Sign In / Providers → Google**: paste the client ID and secret and enable it.
4. In Vercel, set `NEXT_PUBLIC_GOOGLE_SIGN_IN=true` and redeploy. The "Continue with Google" button then appears on the sign-in and sign-up pages.

## 9. Make yourself an admin

Sign up on your live site with your own email, then in the Supabase **SQL Editor**:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@yourdomain.com');
```

Or from your terminal: `NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SECRET_KEY=sb_secret_... npm run make-admin -- you@yourdomain.com`

Then open `https://yourdomain.com/admin`. New photos wait in **Admin → Photos** until someone approves them, so check the queue daily (or turn on auto-approve in **Admin → Settings**).

## 10. Test everything, then go live

1. On a real iPhone (Safari) and a real Android phone (Chrome): sign up with a fresh email, finish onboarding, upload photos, approve them in the admin, like and match with a second test account, chat, report and block.
2. Buy Kismet Plus with Stripe's test card `4242 4242 4242 4242` (any future date, any CVC). Your profile should show Plus within seconds; cancel from the **Kismet Plus** page (**Manage subscription**) and confirm it shows the end date. Buy a star pack too: the stars appear on the success page and in **Top up anytime**.
3. Install the app from the browser (Android: Install prompt; iPhone: Share → Add to Home Screen) and open it from the home screen.
4. Switch Stripe to **live mode** and repeat step 5 with your `sk_live_...` key; put the live `STRIPE_SECRET_KEY` and the new `STRIPE_WEBHOOK_SECRET` in Vercel and redeploy.
5. Work through [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md).

### Private preview with demo profiles

To show the app to investors or testers before you have members, you can seed a **separate** Supabase project (never production) with the 40 demo profiles:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<preview-ref>.supabase.co SUPABASE_SECRET_KEY=sb_secret_... \
  npm run seed -- --allow-remote --like you@yourdomain.com
```

Remove them with `npm run purge:demo` (same variables) before real people use that project.

---

## Troubleshooting

| Symptom                                                          | Fix                                                                                                                                                                                                                                                        |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/api/health` returns 503                                        | `"not_configured"`: `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is missing from this deployment (set it and redeploy). `"unreachable"`: check the Supabase project is running (free projects pause) and the URL and key match it. |
| Sign-in email never arrives                                      | Check Supabase **Authentication → Logs**. Usually custom SMTP isn't set (step 4.3), the Resend domain isn't verified, or the hourly email rate limit was hit (step 4.5).                                                                                   |
| Email arrives but has no code                                    | The template doesn't contain `{{ .Token }}`. Repaste the templates (step 4.4).                                                                                                                                                                             |
| "Redirect URL not allowed" or Google sign-in loops back to login | The domain isn't in Supabase's Redirect URLs (step 4.1), or Site URL still says `localhost`.                                                                                                                                                               |
| Links in emails or the sitemap point to localhost                | `NEXT_PUBLIC_SITE_URL` was missing at build time. Set it and redeploy.                                                                                                                                                                                     |
| Checkout says "temporarily unavailable"                          | `STRIPE_SECRET_KEY` isn't set, or `npm run stripe:setup` wasn't run for this mode (test vs live).                                                                                                                                                          |
| Paid, but the profile isn't Plus                                 | Stripe → Developers → Webhooks → your endpoint → recent deliveries. A 400 means `STRIPE_WEBHOOK_SECRET` doesn't match this endpoint (test and live endpoints have different secrets).                                                                      |
| No push notifications                                            | The VAPID variables are missing or were changed (step 6), the Vault secrets are missing (step 7), or, on iPhone, the site wasn't opened from the Home Screen icon. Check `push_status` as in step 7.                                                       |
| No likes roundup, reminders or catch-up emails                   | Check the job exists: `select * from cron.job where jobname = 'lifecycle'`, then what it sent: `select kind, status, error, count(*) from public.lifecycle_sends group by 1,2,3`, then the Vault secrets (step 7).                                         |
| No notification emails                                           | Step 7: check `cron.job_run_details` and `net._http_response`. A 401 means the `CRON_SECRET` values differ; no rows means the Vault secrets are missing.                                                                                                   |
| Photos never appear on profiles                                  | They're waiting for approval in **Admin → Photos**.                                                                                                                                                                                                        |
| The site is missing from Google                                  | Only the production deployment is indexable (preview URLs send `noindex`). Submit `https://yourdomain.com/sitemap.xml` in Google Search Console.                                                                                                           |
