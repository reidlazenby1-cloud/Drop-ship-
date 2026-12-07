import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { ShieldAlert } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { Button } from '@/components/ui/button'
import { getViewer } from '@/lib/auth/viewer'
import { brand } from '@/config/brand'
import { createClient } from '@/lib/supabase/server'
import { automationLine, groundLine, type ModerationStatement } from '@/lib/safety/statements'

export const metadata: Metadata = { title: 'Account status', robots: { index: false } }

export default function AccountStatusPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-6 py-10">
      <Link href="/">
        <Logo />
      </Link>
      <Suspense fallback={<div className="skeleton mt-24 h-48" />}>
        <StatusContent />
      </Suspense>
    </main>
  )
}

async function StatusContent() {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')
  const { status, suspended_until, status_reason } = viewer.profile
  if (status !== 'banned' && status !== 'suspended') redirect('/discover')

  // The statement of reasons (DSA Art. 17) for this decision, when one was recorded.
  const supabase = await createClient()
  const { data: statements } = await supabase
    .from('moderation_statements')
    .select(
      'decision, category, summary, facts, ground, ground_detail, automated_detection, automated_decision, scope, ends_at, created_at',
    )
    .in('decision', ['account_suspension', 'account_ban'])
    .order('created_at', { ascending: false })
    .limit(1)
  const statement = (statements?.[0] ?? null) as ModerationStatement | null

  const until = suspended_until
    ? new Date(suspended_until).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })
    : null

  return (
    <div className="flex flex-1 flex-col justify-center">
      <ShieldAlert className="text-destructive size-12" />
      <h1 className="font-display mt-6 text-5xl leading-[1.02] font-semibold">
        {status === 'suspended' ? 'Account paused.' : 'Account closed.'}
      </h1>
      <p className="text-muted-foreground mt-5 text-lg">
        {status === 'suspended'
          ? `Your account is suspended${until ? ` until ${until}` : ''} for breaking our Community Guidelines.`
          : `Your account was closed for breaking our Community Guidelines. You can no longer use ${brand.name}.`}
      </p>
      {statement ? (
        <dl className="bg-muted mt-3 grid gap-1.5 rounded-2xl p-4 text-sm">
          <div>
            <dt className="inline font-bold">Why: </dt>
            <dd className="inline whitespace-pre-line">{statement.facts}</dd>
          </div>
          <div>
            <dt className="inline font-bold">Rule: </dt>
            <dd className="inline">{groundLine(statement)}</dd>
          </div>
          <div>
            <dt className="inline font-bold">How: </dt>
            <dd className="inline">{automationLine(statement)}</dd>
          </div>
        </dl>
      ) : status_reason && status_reason !== 'underage_self_reported' ? (
        <p className="bg-muted mt-3 rounded-2xl p-4 text-sm">Reason: {status_reason}</p>
      ) : null}
      <p className="text-muted-foreground mt-5 text-sm">
        Think we got it wrong? Email{' '}
        <a className="text-link font-semibold" href={`mailto:${brand.safetyEmail}`}>
          {brand.safetyEmail}
        </a>{' '}
        and a human will review it.
      </p>
      <form action="/auth/signout" method="post" className="mt-10">
        <Button type="submit" variant="outline" size="lg">
          Sign out
        </Button>
      </form>
    </div>
  )
}
