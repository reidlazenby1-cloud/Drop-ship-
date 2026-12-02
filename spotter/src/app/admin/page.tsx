import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { AlertTriangle, ArrowUpRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/auth/viewer'
import { DailyChart, MetricsTable } from '@/components/admin/charts'
import { compact } from '@/lib/format'
import { RangePicker } from '@/components/admin/range-picker'
import { cn } from '@/lib/utils'

export const metadata: Metadata = { title: 'Overview' }

type Metrics = {
  days: number
  series: {
    day: string
    signups: number
    onboarded: number
    dau: number
    matches: number
    messages: number
    conversions: number
  }[]
  totals: {
    users: number
    active_profiles: number
    paying: number
    ever_paid: number
    conversion_rate: number
    mrr_cents: number
    dau: number
    wau: number
    mau: number
    open_reports: number
    pending_photos: number
    hidden_profiles: number
  }
}

export default function AdminOverviewPage(props: PageProps<'/admin'>) {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="font-display text-5xl leading-none font-black uppercase">Overview</h1>
      <p className="text-muted-foreground mt-1 text-sm">Demo profiles are excluded from every number.</p>
      <div className="mt-6">
        <Suspense fallback={<div className="skeleton h-96 rounded-3xl" />}>
          <Overview searchParams={props.searchParams} />
        </Suspense>
      </div>
    </div>
  )
}

async function Overview({ searchParams }: { searchParams: PageProps<'/admin'>['searchParams'] }) {
  await requireAdmin()
  const params = await searchParams
  const requested = Number(Array.isArray(params.days) ? params.days[0] : params.days)
  const days = [7, 30, 90].includes(requested) ? requested : 30
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('admin_metrics', { p_days: days })
  if (error) throw error
  const m = data as unknown as Metrics
  const t = m.totals
  const mrr = (t.mrr_cents / 100).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  })
  const sum = (key: keyof Metrics['series'][number]) => m.series.reduce((s, r) => s + Number(r[key]), 0)

  return (
    <RangePicker>
      <section className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_2fr]">
        <div className="border-border bg-card rounded-3xl border p-6">
          <p className="text-muted-foreground text-sm font-bold">Monthly recurring revenue</p>
          <p className="mt-2 text-6xl font-extrabold tracking-tight">{mrr}</p>
          <p className="text-muted-foreground mt-2 text-sm">
            {t.paying.toLocaleString('en-US')} paying members · {t.conversion_rate}% of members have ever paid
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat label="Members" value={compact(t.users)} sub={`${compact(t.active_profiles)} active profiles`} />
          <Stat
            label="Free → paid"
            value={`${t.conversion_rate}%`}
            sub={`${t.ever_paid.toLocaleString('en-US')} converted`}
          />
          <Stat label="Daily active" value={compact(t.dau)} sub={`WAU ${compact(t.wau)} · MAU ${compact(t.mau)}`} />
          <Stat
            label={`Signups, ${days}d`}
            value={compact(sum('signups'))}
            sub={`${compact(sum('onboarded'))} finished onboarding`}
          />
          <Stat
            label={`Matches, ${days}d`}
            value={compact(sum('matches'))}
            sub={`${compact(sum('messages'))} messages`}
          />
          <Stat label={`New paid, ${days}d`} value={compact(sum('conversions'))} sub="first payments" />
        </div>
      </section>

      <section aria-label="Moderation queues" className="mt-4 grid gap-3 sm:grid-cols-3">
        <QueueTile href="/admin/reports" label="Open reports" value={t.open_reports} />
        <QueueTile href="/admin/photos" label="Photos waiting for review" value={t.pending_photos} />
        <QueueTile href="/admin/users?status=active" label="Profiles hidden pending review" value={t.hidden_profiles} />
      </section>

      <section aria-label="Daily trends" className="mt-6 grid gap-4 md:grid-cols-2">
        <DailyChart
          title="Signups per day"
          unit="signups"
          data={m.series.map((r) => ({ day: r.day, value: r.signups }))}
        />
        <DailyChart
          title="Daily active members"
          unit="members"
          data={m.series.map((r) => ({ day: r.day, value: r.dau }))}
        />
        <DailyChart
          title="Matches per day"
          unit="matches"
          data={m.series.map((r) => ({ day: r.day, value: r.matches }))}
        />
        <DailyChart
          title="Messages per day"
          unit="messages"
          data={m.series.map((r) => ({ day: r.day, value: r.messages }))}
        />
      </section>

      <MetricsTable
        rows={m.series}
        columns={[
          { key: 'day', label: 'Day' },
          { key: 'signups', label: 'Signups' },
          { key: 'onboarded', label: 'Onboarded' },
          { key: 'dau', label: 'DAU' },
          { key: 'matches', label: 'Matches' },
          { key: 'messages', label: 'Messages' },
          { key: 'conversions', label: 'New paid' },
        ]}
      />
    </RangePicker>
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

function QueueTile({ href, label, value }: { href: string; label: string; value: number }) {
  const attention = value > 0
  return (
    <Link
      href={href}
      className={cn(
        'group hover:bg-foreground/5 flex items-center justify-between rounded-3xl border p-4 transition',
        attention ? 'border-plate-yellow/60' : 'border-border',
      )}
    >
      <span>
        <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-bold">
          {attention ? <AlertTriangle className="text-plate-yellow size-3.5" aria-label="Needs attention" /> : null}
          {label}
        </span>
        <span className="mt-1 block text-3xl font-extrabold">{value.toLocaleString('en-US')}</span>
      </span>
      <ArrowUpRight className="text-muted-foreground group-hover:text-foreground size-5 transition" />
    </Link>
  )
}
