/**
 * Environment access. Public values are inlined at build time; server secrets are read lazily so a
 * missing optional integration (Stripe, Resend) fails loudly only where it is used.
 */
export const publicEnv = {
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
  supabasePublishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '',
  legalReviewed: process.env.NEXT_PUBLIC_LEGAL_REVIEWED === 'true',
  /** Show "Continue with Google" only once the Google provider is enabled in Supabase Auth. */
  googleSignIn: process.env.NEXT_PUBLIC_GOOGLE_SIGN_IN === 'true',
}

export function assertPublicEnv() {
  if (!publicEnv.supabaseUrl || !publicEnv.supabasePublishableKey) {
    throw new Error(
      'Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (see .env.example).',
    )
  }
}

type ServerKey =
  | 'SUPABASE_SECRET_KEY'
  | 'STRIPE_SECRET_KEY'
  | 'STRIPE_WEBHOOK_SECRET'
  | 'RESEND_API_KEY'
  | 'EMAIL_FROM'
  | 'CRON_SECRET'
  | 'APP_SECRET'

const hints: Record<ServerKey, string> = {
  SUPABASE_SECRET_KEY: 'Supabase secret (service role) key, server only.',
  STRIPE_SECRET_KEY: 'Stripe secret key (sk_live_... or sk_test_...).',
  STRIPE_WEBHOOK_SECRET: 'Signing secret of the Stripe webhook endpoint (whsec_...).',
  RESEND_API_KEY: 'Resend API key (re_...).',
  EMAIL_FROM: 'Verified sender, e.g. "Kismet <hello@yourdomain.com>".',
  CRON_SECRET: 'Random string that authorizes /api/cron/notify.',
  APP_SECRET: 'Random 32+ char string used to sign unsubscribe links and cookies.',
}

export function serverEnv(key: ServerKey): string {
  const value = process.env[key]
  if (!value) {
    throw new Error(`Missing environment variable ${key}. ${hints[key]} See .env.example.`)
  }
  return value
}

export function optionalServerEnv(key: ServerKey): string | undefined {
  return process.env[key] || undefined
}

export const isProduction = process.env.NODE_ENV === 'production'
