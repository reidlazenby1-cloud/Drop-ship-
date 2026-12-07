import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/auth/viewer'
import { cn } from '@/lib/utils'
import { RiskQueue, type RiskQueueData } from './risk-queue'

export const metadata: Metadata = { title: 'Risk' }

const TABS = [
  { value: 'review', label: 'Needs review' },
  { value: 'watch', label: 'Watch list' },
  { value: 'decided', label: 'Decided' },
] as const
type View = (typeof TABS)[number]['value']

export default function RiskPage(props: PageProps<'/admin/risk'>) {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-display text-4xl leading-none font-semibold">Risk</h1>
      <p className="text-muted-foreground mt-1 text-sm">
        Accounts our checks shadow-restricted: hidden from discovery and picks, likes not delivered, new conversations
        held. Clear, warn or ban; the member gets a statement of reasons either way.
      </p>
      <Suspense fallback={<div className="skeleton mt-6 h-64 rounded-3xl" />}>
        <Risk searchParams={props.searchParams} />
      </Suspense>
    </div>
  )
}

async function Risk({ searchParams }: { searchParams: PageProps<'/admin/risk'>['searchParams'] }) {
  await requireAdmin()
  const params = await searchParams
  const view: View = TABS.some((t) => t.value === params.view) ? (params.view as View) : 'review'
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('admin_risk_queue', { p_view: view, p_limit: 100 })
  if (error) throw error
  const queue = data as unknown as RiskQueueData

  return (
    <>
      <nav aria-label="Risk queue" className="mt-6 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={`/admin/risk?view=${tab.value}`}
            aria-current={view === tab.value ? 'page' : undefined}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-bold',
              view === tab.value
                ? 'border-foreground bg-foreground text-background'
                : 'border-border hover:border-foreground/40',
            )}
          >
            {tab.label}
            <span className={cn('text-xs', view === tab.value ? 'opacity-70' : 'text-muted-foreground')}>
              {queue.counts[tab.value]}
            </span>
          </Link>
        ))}
      </nav>
      <p className="text-muted-foreground mt-3 text-xs">
        Restrict at {queue.settings.restrict_threshold} points, watch from {queue.settings.watch_threshold}.{' '}
        {queue.settings.disclose_restrictions
          ? 'Members are told when they’re restricted.'
          : 'Members are told when you decide (restrictions themselves stay quiet).'}
      </p>
      <RiskQueue key={view} items={queue.items} view={view} />
    </>
  )
}
