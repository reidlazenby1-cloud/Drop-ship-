/**
 * One-time (idempotent) Stripe setup for memberships (Plus and Select) and star and boost packs.
 *
 *   npm run stripe:setup                                              # product + prices + portal
 *   npm run stripe:setup -- --webhook-url https://yourdomain.com/api/stripe/webhook
 *
 * Creates (or reuses) the Plus and Select products with their recurring prices, and the Stars and
 * Boosts products with one-time pack prices, all identified by lookup keys (the app finds prices by
 * lookup key, so you can change amounts later in Stripe without a deploy). Configures the customer
 * portal (cancel at period end, switch plans and tiers, update card, invoices), and optionally creates
 * the webhook endpoint and prints its signing secret.
 *
 * Uses STRIPE_SECRET_KEY from the environment. Run it once with your test key, once with live.
 */
import Stripe from 'stripe'
import { brand } from '../src/config/brand'
import { PLAN_DEFAULTS, PLAN_KEYS, formatMoney } from '../src/config/plans'
import { PACK_DEFAULTS, PACK_KEYS, packLabel } from '../src/config/packs'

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
  'checkout.session.async_payment_succeeded',
  'charge.refunded',
]

async function main() {
  const mode = key!.startsWith('sk_live') ? 'LIVE' : 'TEST'
  console.log(`Stripe ${mode} mode`)

  // Products are found by metadata rather than name, so renaming the brand never creates duplicates.
  async function ensureProduct(appProduct: string, name: string, description: string) {
    const found = await stripe.products.search({ query: `metadata['app_product']:'${appProduct}'` })
    const product =
      found.data[0] ?? (await stripe.products.create({ name, description, metadata: { app_product: appProduct } }))
    console.log(`Product ${appProduct}: ${product.id} (${product.name})`)
    return product
  }

  // Prices are found by lookup key; amounts can be changed in Stripe later without a deploy.
  // Stripe accepts at most 10 lookup keys per request.
  const existing = {
    data: [
      ...(await stripe.prices.list({ lookup_keys: [...PLAN_KEYS], active: true, limit: 20 })).data,
      ...(await stripe.prices.list({ lookup_keys: [...PACK_KEYS], active: true, limit: 20 })).data,
    ],
  }
  async function ensurePrice(
    product: Stripe.Product,
    lookupKey: string,
    amountCents: number,
    nickname: string,
    recurring?: { interval: 'month' | 'year'; interval_count: number },
  ) {
    const found = existing.data.find((p) => p.lookup_key === lookupKey)
    if (found) {
      console.log(`Price ${lookupKey}: ${found.id} (exists)`)
      return found
    }
    const created = await stripe.prices.create({
      product: product.id,
      currency: 'usd',
      unit_amount: amountCents,
      ...(recurring ? { recurring } : {}),
      lookup_key: lookupKey,
      transfer_lookup_key: true,
      nickname,
      tax_behavior: 'exclusive',
    })
    console.log(`Price ${lookupKey}: ${created.id} (created, ${formatMoney(amountCents)})`)
    return created
  }

  const tiers = {
    plus: await ensureProduct(
      'premium',
      brand.premiumName,
      'See who likes you, unlimited likes, 5 stars a week, a monthly boost, rewind and dealbreaker filters.',
    ),
    select: await ensureProduct(
      'select',
      brand.selectName,
      'Everything in Plus, with your likes seen first, 10 daily picks, 10 stars and a boost every week.',
    ),
  }
  const prices: Stripe.Price[] = []
  for (const lookupKey of PLAN_KEYS) {
    const plan = PLAN_DEFAULTS[lookupKey]
    const name = plan.tier === 'select' ? brand.selectName : brand.premiumName
    prices.push(
      await ensurePrice(tiers[plan.tier], lookupKey, plan.amountCents, `${name} · ${plan.label}`, {
        interval: plan.interval,
        interval_count: plan.intervalCount,
      }),
    )
  }

  const packProducts = {
    star: await ensureProduct('stars', 'Stars', 'Stars put you first in their likes, with your note.'),
    boost: await ensureProduct('boosts', 'Boosts', '30 minutes at the front of the line in your area.'),
  }
  for (const lookupKey of PACK_KEYS) {
    const pack = PACK_DEFAULTS[lookupKey]
    await ensurePrice(packProducts[pack.kind], lookupKey, pack.amountCents, packLabel(pack.kind, pack.quantity))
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
      // Members can switch between Plus and Select plans; changes are prorated.
      products: (['plus', 'select'] as const).map((tier) => ({
        product: tiers[tier].id,
        prices: prices.filter((p) => p.product === tiers[tier].id).map((p) => p.id),
      })),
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
