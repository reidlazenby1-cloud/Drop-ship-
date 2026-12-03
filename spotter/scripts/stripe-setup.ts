/**
 * One-time (idempotent) Stripe setup for the premium membership (brand.premiumName).
 *
 *   npm run stripe:setup                                              # product + prices + portal
 *   npm run stripe:setup -- --webhook-url https://yourdomain.com/api/stripe/webhook
 *
 * Creates (or reuses) the premium product and three recurring prices identified by lookup
 * keys (the app finds prices by lookup key, so you can change amounts later in Stripe without a
 * deploy), configures the customer portal (cancel at period end, switch plans, update card,
 * invoices), and optionally creates the webhook endpoint and prints its signing secret.
 *
 * Uses STRIPE_SECRET_KEY from the environment. Run it once with your test key, once with live.
 */
import Stripe from 'stripe'
import { brand } from '../src/config/brand'
import { PLAN_DEFAULTS, PLAN_KEYS } from '../src/config/plans'

const key = process.env.STRIPE_SECRET_KEY
if (!key) {
  console.error('Set STRIPE_SECRET_KEY (sk_test_... or sk_live_...) first.')
  process.exit(1)
}
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '')
const webhookIndex = process.argv.indexOf('--webhook-url')
const webhookUrl = webhookIndex > -1 ? process.argv[webhookIndex + 1] : undefined
const stripe = new Stripe(key, { appInfo: { name: `${brand.name} setup` } })

const WEBHOOK_EVENTS: Stripe.WebhookEndpointCreateParams.EnabledEvent[] = [
  'checkout.session.completed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
]

async function main() {
  const mode = key!.startsWith('sk_live') ? 'LIVE' : 'TEST'
  console.log(`Stripe ${mode} mode`)

  // Product. Found by metadata rather than name, so renaming the brand later never creates a duplicate.
  const products = await stripe.products.search({ query: "metadata['app_product']:'premium'" })
  const product =
    products.data[0] ??
    (await stripe.products.create({
      name: brand.premiumName,
      description:
        'See who likes you, unlimited likes, more stars every day, a weekly boost, rewind and dealbreaker filters.',
      metadata: { app_product: 'premium' },
    }))
  console.log(`Product: ${product.id} (${product.name})`)

  // Prices (by lookup key)
  const existing = await stripe.prices.list({ lookup_keys: [...PLAN_KEYS], active: true, limit: 10 })
  const prices: Stripe.Price[] = []
  for (const lookupKey of PLAN_KEYS) {
    const found = existing.data.find((p) => p.lookup_key === lookupKey)
    if (found) {
      prices.push(found)
      console.log(`Price ${lookupKey}: ${found.id} (exists)`)
      continue
    }
    const plan = PLAN_DEFAULTS[lookupKey]
    const created = await stripe.prices.create({
      product: product.id,
      currency: 'usd',
      unit_amount: plan.amountCents,
      recurring: { interval: plan.interval, interval_count: plan.intervalCount },
      lookup_key: lookupKey,
      transfer_lookup_key: true,
      nickname: `${brand.premiumName} · ${plan.label}`,
      tax_behavior: 'exclusive',
    })
    prices.push(created)
    console.log(`Price ${lookupKey}: ${created.id} (created, $${(plan.amountCents / 100).toFixed(2)})`)
  }

  // Customer portal
  const portalFeatures: Stripe.BillingPortal.ConfigurationCreateParams.Features = {
    customer_update: { enabled: true, allowed_updates: ['email', 'address'] },
    invoice_history: { enabled: true },
    payment_method_update: { enabled: true },
    subscription_cancel: {
      enabled: true,
      mode: 'at_period_end',
      cancellation_reason: {
        enabled: true,
        options: ['too_expensive', 'missing_features', 'switched_service', 'unused', 'other'],
      },
    },
    subscription_update: {
      enabled: true,
      default_allowed_updates: ['price'],
      proration_behavior: 'create_prorations',
      products: [{ product: product.id, prices: prices.map((p) => p.id) }],
    },
  }
  const businessProfile = {
    headline: `Manage your ${brand.premiumName} membership`,
    privacy_policy_url: `${siteUrl}/privacy`,
    terms_of_service_url: `${siteUrl}/terms`,
  }
  const configs = await stripe.billingPortal.configurations.list({ is_default: true, limit: 1 })
  if (configs.data[0]) {
    await stripe.billingPortal.configurations.update(configs.data[0].id, {
      business_profile: businessProfile,
      features: portalFeatures,
      default_return_url: `${siteUrl}/settings`,
    })
    console.log(`Customer portal: updated default configuration ${configs.data[0].id}`)
  } else {
    const created = await stripe.billingPortal.configurations.create({
      business_profile: businessProfile,
      features: portalFeatures,
      default_return_url: `${siteUrl}/settings`,
    })
    console.log(`Customer portal: created configuration ${created.id}`)
  }

  // Webhook endpoint
  if (webhookUrl) {
    const endpoints = await stripe.webhookEndpoints.list({ limit: 100 })
    const match = endpoints.data.find((e) => e.url === webhookUrl)
    if (match) {
      await stripe.webhookEndpoints.update(match.id, { enabled_events: WEBHOOK_EVENTS })
      console.log(
        `Webhook ${match.id} already exists for ${webhookUrl} (events updated). Find its signing secret in the Stripe dashboard.`,
      )
    } else {
      const endpoint = await stripe.webhookEndpoints.create({
        url: webhookUrl,
        enabled_events: WEBHOOK_EVENTS,
        description: `${brand.name} subscriptions`,
      })
      console.log(`Webhook created: ${endpoint.id}`)
      console.log(`\n  STRIPE_WEBHOOK_SECRET=${endpoint.secret}\n`)
      console.log('Add that to your Vercel environment variables, then redeploy.')
    }
  } else {
    console.log('\nNext: create the webhook endpoint with')
    console.log('  npm run stripe:setup -- --webhook-url https://YOUR_DOMAIN/api/stripe/webhook')
    console.log('or for local testing: stripe listen --forward-to localhost:3000/api/stripe/webhook')
  }
  console.log(
    '\nDone. Prices are read by lookup key, so the app picks them up within the hour (or on the next deploy).',
  )
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
