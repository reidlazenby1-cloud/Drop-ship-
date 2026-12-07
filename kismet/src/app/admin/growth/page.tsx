import type { Metadata } from 'next'
import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/auth/viewer'
import { getPacks } from '@/lib/server/billing'
import { compact } from '@/lib/format'
import { cn } from '@/lib/utils'
import { RangePicker } from '@/components/admin/range-picker'
import { ColumnChart, MeterList, SegmentedBar, TableToggle, TrendChart } from '@/components/admin/growth-charts'
import {
  GROWTH_DEFAULT_DAYS,
  GROWTH_PRESETS,
  PAYWALL_REASON_LABELS,
  funnelRows,
  growthRange,
  liquiditySummary,
  money,
  percent,
  rate,
  revenueSummary,
  shortDay,
  type Funnel,
  type Marketplace,
  type NorthStar,
  type PaywallRow,
  type Retention,
  type Revenue,
} from '@/lib/analytics/growth'

export const metadata: Metadata = { title: 'Growth' }

export default function AdminGrowthPage(props: PageProps<'/admin/growth'>) {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="font-display text-4xl leading-none font-semibold">Growth</h1>
      <p className="text-muted-foreground mt-1 text-sm">
        Activation, marketplace health, retention and revenue. Demo profiles are excluded from every number. Days are
        UTC.
      </p>
      <div className="mt-6">
        <Suspense fallback={<div className="skeleton h-[40rem] rounded-3xl" />}>
          <Growth searchParams={props.searchParams} />
        </Suspense>
      </div>
    </div>
  )
}

function unwrap<T>({ data, error }: { data: unknown; error: unknown }): T {
  if (error) throw error
  return data as T
}

async function Growth({ searchParams }: { searchParams: PageProps<'/admin/growth'>['searchParams'] }) {
  await requireAdmin()
  const range = growthRange((await searchParams).days)
  const supabase = await createClient()
  const args = { p_from: range.from, p_to: range.to }
  const [northStarRes, funnelRes, marketplaceRes, retentionRes, revenueRes, paywallRes, catalog] = await Promise.all([
    supabase.rpc('admin_growth_north_star', args),
    supabase.rpc('admin_growth_funnel', args),
    supabase.rpc('admin_growth_marketplace', args),
    supabase.rpc('admin_growth_retention', args),
    supabase.rpc('admin_growth_revenue', args),
    supabase.rpc('admin_growth_paywall', args),
    getPacks(),
  ])
  const northStar = unwrap<NorthStar>(northStarRes)
  const funnel = unwrap<Funnel>(funnelRes)
  const marketplace = unwrap<Marketplace>(marketplaceRes)
  const retention = unwrap<Retention>(retentionRes)
  const revenue = unwrap<Revenue>(revenueRes)
  const paywall = unwrap<PaywallRow[]>(paywallRes)
  const summary = revenueSummary(revenue, catalog.packs, range.days)

  return (
    <RangePicker presets={GROWTH_PRESETS} defaultDays={GROWTH_DEFAULT_DAYS}>
      <p className="text-muted-foreground mt-3 text-xs">
        {new Date(`${range.from}T00:00:00Z`).toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' })} to{' '}
        {new Date(`${range.to}T00:00:00Z`).toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' })} ·
        cohorts are members who signed up in this range
      </p>
      <NorthStarSection data={northStar} />
      <FunnelSection data={funnel} />
      <MarketplaceSection data={marketplace} />
      <RetentionSection data={retention} />
      <RevenueSection data={revenue} summary={summary} days={range.days} />
      <PaywallSection rows={paywall} />
    </RangePicker>
  )
}

// -----------------------------------------------------------------------------------------------------

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section aria-labelledby={id} className="mt-12 first-of-type:mt-6">
      <h2 id={id} className="font-display text-2xl leading-tight font-semibold">
        {title}
      </h2>
      <p className="text-muted-foreground mt-1 max-w-3xl text-sm">{description}</p>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="border-border bg-card rounded-3xl border p-4">
      <p className="text-muted-foreground text-xs font-bold">{label}</p>
      <p className="mt-1 text-3xl font-extrabold tracking-tight">{value}</p>
      {sub ? <p className="text-muted-foreground mt-1 text-xs">{sub}</p> : null}
    </div>
  )
}

type Cell = React.ReactNode
function Table({ caption, head, rows }: { caption: string; head: string[]; rows: { key: string; cells: Cell[] }[] }) {
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead className="bg-muted text-muted-foreground text-left text-xs tracking-wider uppercase">
        <tr>
          {head.map((h, i) => (
            <th key={h} scope="col" className={cn('px-3 py-2 font-bold whitespace-nowrap', i > 0 && 'text-right')}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.length ? (
          rows.map((row) => (
            <tr key={row.key} className="border-border border-t">
              {row.cells.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="px-3 py-2 text-left font-semibold whitespace-nowrap">
                    {cell}
                  </th>
                ) : (
                  <td key={i} className="px-3 py-2 text-right whitespace-nowrap tabular-nums">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))
        ) : (
          <tr className="border-border border-t">
            <td colSpan={head.length} className="text-muted-foreground px-3 py-6 text-center">
              Nothing in this range yet.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  )
}

/** "45% (9/20)", or a dash when nobody is eligible yet. */
function Ratio({ n, d }: { n: number; d: number }) {
  if (d <= 0) return <span className="text-muted-foreground">–</span>
  return (
    <>
      {percent(n / d, 0)}
      <span className="text-muted-foreground ml-1.5 text-xs">
        {n.toLocaleString('en-US')}/{d.toLocaleString('en-US')}
      </span>
    </>
  )
}

const n = (value: number) => value.toLocaleString('en-US')
const weekLabel = (week: string) => `Week of ${shortDay(week)}`

// -----------------------------------------------------------------------------------------------------

function NorthStarSection({ data }: { data: NorthStar }) {
  const t = data.totals
  return (
    <Section
      id="north-star"
      title="North star"
      description="Members who finished onboarding and got their first match within 72 hours. Members still inside their first 72 hours are left out until their window closes."
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_1.7fr]">
        <div className="border-border bg-card flex flex-col justify-center rounded-3xl border p-6">
          <p className="text-muted-foreground text-sm font-bold">First match within 72 hours of onboarding</p>
          <p className="mt-2 text-6xl font-extrabold tracking-tight">{percent(rate(t.activated, t.eligible))}</p>
          <p className="text-muted-foreground mt-2 text-sm">
            {n(t.activated)} of {n(t.eligible)} onboarded members matched in time
            {t.median_hours != null ? ` · median ${t.median_hours} hours to first match` : ''}
          </p>
          <p className="text-muted-foreground mt-1 text-sm">
            {n(t.signups)} sign-ups · {n(t.onboarded)} onboarded · {n(t.pending)} still inside their 72 hours
          </p>
        </div>
        <div>
          <ColumnChart
            title="By weekly sign-up cohort"
            summary="Weeks start Monday"
            format="percent"
            emptyNote="No cohort has finished its first 72 hours yet"
            data={data.weeks.map((w) => ({
              key: w.week,
              label: weekLabel(w.week),
              value: rate(w.activated, w.eligible),
              note: `${n(w.activated)} of ${n(w.eligible)} matched in time${w.pending ? ` · ${n(w.pending)} pending` : ''}`,
            }))}
          />
          <TableToggle>
            <Table
              caption="North star by weekly sign-up cohort"
              head={['Week of', 'Sign-ups', 'Onboarded', 'Window over', 'Matched in 72h', 'Rate', 'Pending']}
              rows={[...data.weeks].reverse().map((w) => ({
                key: w.week,
                cells: [
                  shortDay(w.week),
                  n(w.signups),
                  n(w.onboarded),
                  n(w.eligible),
                  n(w.activated),
                  percent(rate(w.activated, w.eligible)),
                  n(w.pending),
                ],
              }))}
            />
          </TableToggle>
        </div>
      </div>
    </Section>
  )
}

function FunnelSection({ data }: { data: Funnel }) {
  const rows = funnelRows(data)
  return (
    <Section
      id="activation"
      title="Activation funnel"
      description="Sign-ups in the range, counted at each step only if they also reached every step before it. The second figure on each row is its share of sign-ups."
    >
      <div className="border-border bg-card rounded-3xl border p-5">
        <MeterList
          label="Activation funnel"
          rows={rows.map((row, i) => ({
            key: row.key,
            label: row.label,
            share: row.ofSignups,
            value: n(row.count),
            detail:
              i === 0
                ? undefined
                : [
                    `${percent(row.fromPrevious)} of the step before`,
                    row.reached !== row.count ? `${n(row.reached)} got here by any path` : null,
                  ]
                    .filter(Boolean)
                    .join(' · '),
          }))}
        />
      </div>
    </Section>
  )
}

function MarketplaceSection({ data }: { data: Marketplace }) {
  const liquidity = liquiditySummary(data)
  const latest = data.fairness[data.fairness.length - 1]
  return (
    <Section
      id="marketplace"
      title="Marketplace"
      description="Liquidity: of members active on a day, the share who received a like or star that day. Fairness: how unevenly likes spread across members active in each 7-day window (Gini, where 0 is perfectly even)."
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Liquidity"
          value={percent(liquidity.rate)}
          sub={`${compact(liquidity.liked)} of ${compact(liquidity.active)} active member-days got a like`}
        />
        <Stat
          label="Like Gini, last 7 days"
          value={latest?.gini != null ? latest.gini.toFixed(2) : '–'}
          sub={latest ? `${n(latest.likes)} likes across ${n(latest.receivers)} active members` : undefined}
        />
        <Stat
          label="Top 10% share, last 7 days"
          value={percent(latest?.top10_share ?? null)}
          sub="of likes went to the most-liked tenth"
        />
        <Stat
          label="Active member-days"
          value={compact(liquidity.active)}
          sub={`${data.liquidity.length} days in range`}
        />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <TrendChart
            title="Liquidity per day"
            summary="Share of active members liked"
            format="percent"
            emptyNote="No active members in this range"
            data={data.liquidity.map((d) => ({
              day: d.day,
              value: rate(d.liked, d.active),
              note: `${n(d.liked)} of ${n(d.active)} active members`,
            }))}
          />
          <TableToggle>
            <Table
              caption="Liquidity per day"
              head={['Day', 'Active', 'Got a like', 'Liquidity']}
              rows={[...data.liquidity].reverse().map((d) => ({
                key: d.day,
                cells: [shortDay(d.day), n(d.active), n(d.liked), percent(rate(d.liked, d.active))],
              }))}
            />
          </TableToggle>
        </div>
        <div>
          <ColumnChart
            title="Like Gini by week"
            summary="7-day windows ending on the last day"
            format="decimal"
            emptyNote="No likes in this range"
            data={data.fairness.map((w) => ({
              key: w.start,
              label: `${shortDay(w.start)} to ${shortDay(w.end)}`,
              value: w.gini,
              note: `${n(w.likes)} likes · top 10% got ${percent(w.top10_share)}`,
            }))}
          />
          <TableToggle>
            <Table
              caption="Like fairness by 7-day window"
              head={['Window', 'Active members', 'Likes', 'Gini', 'Top 10% share']}
              rows={[...data.fairness].reverse().map((w) => ({
                key: w.start,
                cells: [
                  `${shortDay(w.start)} to ${shortDay(w.end)}`,
                  n(w.receivers),
                  n(w.likes),
                  w.gini != null ? w.gini.toFixed(2) : '–',
                  percent(w.top10_share),
                ],
              }))}
            />
          </TableToggle>
        </div>
      </div>
    </Section>
  )
}

function RetentionSection({ data }: { data: Retention }) {
  const t = data.totals
  const tile = (day: 1 | 7 | 30, r: number, e: number) => (
    <Stat
      label={`Day ${day} retention`}
      value={percent(rate(r, e))}
      sub={e ? `${n(r)} of ${n(e)} came back on day ${day}` : `No sign-up is ${day} days old yet`}
    />
  )
  return (
    <Section
      id="retention"
      title="Retention"
      description="Classic day-N retention: the share of sign-ups who opened the app exactly 1, 7 and 30 days after the day they signed up. A member counts once that day is over."
    >
      <div className="grid grid-cols-3 gap-3">
        {tile(1, t.d1, t.d1_eligible)}
        {tile(7, t.d7, t.d7_eligible)}
        {tile(30, t.d30, t.d30_eligible)}
      </div>
      <div className="border-border mt-4 overflow-x-auto rounded-2xl border">
        <Table
          caption="Retention by weekly sign-up cohort"
          head={['Week of', 'Sign-ups', 'Day 1', 'Day 7', 'Day 30']}
          rows={[...data.cohorts].reverse().map((c) => ({
            key: c.week,
            cells: [
              shortDay(c.week),
              n(c.size),
              <Ratio key="d1" n={c.d1} d={c.d1_eligible} />,
              <Ratio key="d7" n={c.d7} d={c.d7_eligible} />,
              <Ratio key="d30" n={c.d30} d={c.d30_eligible} />,
            ],
          }))}
        />
      </div>
    </Section>
  )
}

function RevenueSection({
  data,
  summary,
  days,
}: {
  data: Revenue
  summary: ReturnType<typeof revenueSummary>
  days: number
}) {
  return (
    <Section
      id="revenue"
      title="Revenue"
      description="MRR is right now: active and past-due plans not set to cancel, normalized to a month. Packs, payers and plan changes are for the range; packs are valued at today's price."
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="MRR"
          value={money(summary.mrrCents)}
          sub={`${n(summary.subscribers)} subscribers${summary.trialing ? ` · ${n(summary.trialing)} in trial` : ''}`}
        />
        <Stat
          label={`Pack revenue, ${days}d`}
          value={money(summary.packRevenueCents)}
          sub={`${n(summary.packs.reduce((s, p) => s + p.purchases, 0))} packs from ${n(data.pack_buyers)} members`}
        />
        <Stat
          label="Paying members"
          value={percent(summary.payerRate)}
          sub={`${n(summary.payers)} of ${n(data.active_members)} active members paid`}
        />
        <Stat
          label="ARPPU"
          value={summary.arppuCents != null ? money(summary.arppuCents, { exact: true }) : '–'}
          sub="per paying member, per 30 days"
        />
      </div>

      <div className="border-border bg-card mt-4 rounded-3xl border p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm font-bold">MRR by tier</p>
          {summary.cancelingMrrCents ? (
            <p className="text-muted-foreground text-xs">
              Another {money(summary.cancelingMrrCents)} is set to cancel at period end
            </p>
          ) : null}
        </div>
        <div className="mt-3">
          <SegmentedBar
            label="MRR by tier"
            emptyNote="No paying subscribers yet"
            segments={summary.byTier.map((t) => ({
              key: t.tier,
              label: t.label,
              value: t.mrrCents,
              display: `${money(t.mrrCents)} · ${n(t.subscribers)} members`,
              tone: t.tier,
            }))}
          />
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[2fr_3fr]">
        <div className="border-border overflow-x-auto rounded-2xl border">
          <Table
            caption={`Packs sold in the last ${days} days`}
            head={['Pack', 'Purchases', 'Buyers', 'Revenue']}
            rows={summary.packs.map((p) => ({
              key: p.key,
              cells: [p.label, n(p.purchases), n(p.buyers), money(p.revenueCents)],
            }))}
          />
        </div>
        <div className="border-border overflow-x-auto rounded-2xl border">
          <Table
            caption={`Subscription changes in the last ${days} days`}
            head={['Tier', 'Started', 'Switched in', 'Canceled', 'Payment failed', 'Resumed', 'Ended']}
            rows={data.lifecycle.map((l) => ({
              key: l.tier,
              cells: [
                l.tier === 'select' ? 'Select' : 'Plus',
                n(l.started),
                n(l.changed_in),
                n(l.canceled),
                n(l.involuntary),
                n(l.resumed),
                n(l.ended),
              ],
            }))}
          />
        </div>
      </div>
    </Section>
  )
}

function PaywallSection({ rows }: { rows: PaywallRow[] }) {
  return (
    <Section
      id="paywall"
      title="Paywall"
      description="Views by what opened the paywall. A checkout start (Stripe opened) is credited to the member's latest paywall view in the 24 hours before it, a purchase to the latest view in the 72 hours before. Anything else is “No paywall view”."
    >
      <div className="border-border overflow-x-auto rounded-2xl border">
        <Table
          caption="Paywall views, checkout starts and purchases by reason"
          head={['Reason', 'Views', 'Viewers', 'Checkout starts', 'Purchases', 'View to checkout', 'View to purchase']}
          rows={rows.map((r) => ({
            key: r.reason,
            cells: [
              PAYWALL_REASON_LABELS[r.reason] ?? r.reason,
              n(r.views),
              n(r.viewers),
              n(r.checkouts),
              n(r.purchases),
              percent(rate(r.checkouts, r.views)),
              percent(rate(r.purchases, r.views)),
            ],
          }))}
        />
      </div>
    </Section>
  )
}
