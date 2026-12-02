import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/auth/viewer'
import { ReportsQueue, type AdminReport } from '@/components/admin/reports-queue'
import { cn } from '@/lib/utils'

export const metadata: Metadata = { title: 'Reports' }

const TABS = [
  { value: 'open', label: 'Open' },
  { value: 'actioned', label: 'Actioned' },
  { value: 'dismissed', label: 'Dismissed' },
] as const

export default function ReportsPage(props: PageProps<'/admin/reports'>) {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-display text-5xl leading-none font-black uppercase">Reports</h1>
      <p className="text-muted-foreground mt-1 text-sm">
        Minors first, then harassment, hate and offline harm. Every action is audit-logged.
      </p>
      <Suspense fallback={<div className="skeleton mt-6 h-64 rounded-3xl" />}>
        <Reports searchParams={props.searchParams} />
      </Suspense>
    </div>
  )
}

async function Reports({ searchParams }: { searchParams: PageProps<'/admin/reports'>['searchParams'] }) {
  await requireAdmin()
  const params = await searchParams
  const status = TABS.some((t) => t.value === params.status)
    ? (params.status as (typeof TABS)[number]['value'])
    : 'open'
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('admin_reports', { p_status: status, p_limit: 200 })
  if (error) throw error
  const reports = (data as unknown as AdminReport[]) ?? []

  // Reported photos may still be in the private review bucket: give staff a signed URL.
  const reviewPaths = reports.map((r) => r.evidence.photo?.path).filter((p): p is string => Boolean(p))
  if (reviewPaths.length) {
    const { data: signed } = await createAdminClient().storage.from('photo-review').createSignedUrls(reviewPaths, 3600)
    const byPath = new Map((signed ?? []).filter((s) => !s.error && s.signedUrl).map((s) => [s.path, s.signedUrl]))
    for (const r of reports) if (r.evidence.photo) r.evidence.photo.url = byPath.get(r.evidence.photo.path) ?? null
  }

  return (
    <>
      <nav aria-label="Report status" className="mt-6 flex gap-2">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={`/admin/reports?status=${tab.value}`}
            className={cn(
              'rounded-full border px-3 py-1.5 text-sm font-bold',
              status === tab.value
                ? 'border-foreground bg-foreground text-background'
                : 'border-border hover:border-foreground/40',
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      <ReportsQueue reports={reports} status={status} />
    </>
  )
}
