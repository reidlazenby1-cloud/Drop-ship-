import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, CalendarHeart, CircleCheck, Scale, ShieldCheck } from 'lucide-react'
import { Reveal } from '@/components/app/reveal'
import { createClient } from '@/lib/supabase/server'
import { requireMember } from '@/lib/auth/viewer'
import { brand } from '@/config/brand'
import { RelativeTime } from '@/components/ui/relative-time'
import { DateShareList } from '@/components/chat/date-share-list'
import { FRAUD_REPORTING_LINKS } from '@/lib/safety/reporting'
import {
  automationLine,
  CATEGORY_LABELS,
  DECISION_LABELS,
  groundLine,
  REDRESS,
  type ModerationStatement,
} from '@/lib/safety/statements'
import type { DateShare } from '@/lib/safety/date-share'

export const metadata: Metadata = { title: 'Safety', robots: { index: false } }

type Notice = {
  id: string
  name: string
  interaction: 'matched' | 'messaged'
  last_interaction_at: string
  created_at: string
}
type SafetyData = {
  notices: Notice[]
  statements: (ModerationStatement & { id: string })[]
  shares: DateShare[]
}

export default function SafetySettingsPage() {
  return (
    <Reveal
      fallback={
        <div className="mx-auto max-w-2xl px-4 pt-4 lg:px-8 lg:pt-6">
          <div className="skeleton h-10 w-40" />
          <div className="skeleton mt-6 h-40 rounded-3xl" />
          <div className="skeleton mt-4 h-40 rounded-3xl" />
        </div>
      }
    >
      <SafetyLoader />
    </Reveal>
  )
}

async function SafetyLoader() {
  await requireMember('/settings/safety')
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_my_safety')
  if (error) throw error
  const { notices, statements, shares } = data as unknown as SafetyData

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-16 lg:px-8 lg:pt-6">
      <Link
        href="/settings"
        className="text-muted-foreground hover:text-foreground -ml-1 inline-flex min-h-10 items-center gap-1 text-sm font-bold"
      >
        <ArrowLeft className="size-4" aria-hidden /> Settings
      </Link>
      <h1 className="font-display mt-1 text-4xl leading-none font-semibold">Safety</h1>
      <p className="text-muted-foreground mt-2">
        Notices about people you’ve talked to, the plans you’ve shared, and where your account stands.
      </p>

      <section id="notices" aria-labelledby="notices-title" className="mt-8 scroll-mt-20">
        <h2 id="notices-title" className="flex items-center gap-2 text-lg font-extrabold">
          <ShieldCheck
            className="size-5 text-[color-mix(in_oklab,var(--color-gold)_70%,var(--foreground))]"
            aria-hidden
          />
          Safety notices
        </h2>
        {notices.length ? (
          <ul className="mt-3 grid gap-3">
            {notices.map((n) => (
              <li key={n.id} className="border-gold/40 bg-gold/8 rounded-3xl border p-4">
                <p className="font-extrabold">{n.name} was removed for fraud</p>
                <p className="text-muted-foreground mt-1 text-sm">
                  You {n.interaction === 'messaged' ? 'chatted with' : 'matched with'} {n.name}{' '}
                  <RelativeTime date={n.last_interaction_at} suffix=" ago" />. They may have been using a false identity
                  and may try to reach you somewhere else. Never send money, gift cards, crypto or bank details to
                  someone you met online.
                </p>
                <p className="text-muted-foreground mt-2 text-sm">
                  Sent money or shared financial details? Call your bank, then report it to the{' '}
                  <a className="text-link font-bold" href={FRAUD_REPORTING_LINKS.ftc} target="_blank" rel="noreferrer">
                    FTC
                  </a>{' '}
                  and the{' '}
                  <a className="text-link font-bold" href={FRAUD_REPORTING_LINKS.ic3} target="_blank" rel="noreferrer">
                    FBI’s IC3
                  </a>
                  .{' '}
                  <Link className="text-link font-bold" href="/safety#online">
                    Safety tips
                  </Link>
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground mt-2 text-sm">
            Nothing here. If we ever remove someone you’ve talked to for fraud, we’ll tell you here and by email.
          </p>
        )}
      </section>

      <section id="dates" aria-labelledby="dates-title" className="mt-10 scroll-mt-20">
        <h2 id="dates-title" className="flex items-center gap-2 text-lg font-extrabold">
          <CalendarHeart className="text-primary size-5" aria-hidden /> Shared date plans
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Share a plan from any chat (menu, then “Share my date”). Links work for 48 hours.
        </p>
        <DateShareList initial={shares} />
      </section>

      <section id="standing" aria-labelledby="standing-title" className="mt-10 scroll-mt-20">
        <h2 id="standing-title" className="flex items-center gap-2 text-lg font-extrabold">
          <Scale className="size-5" aria-hidden /> Account standing
        </h2>
        {statements.length ? (
          <ul className="mt-3 grid gap-3">
            {statements.map((s) => (
              <li key={s.id} className="border-border bg-card rounded-3xl border p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-extrabold">{DECISION_LABELS[s.decision]}</p>
                  <span className="text-muted-foreground shrink-0 text-xs font-semibold">
                    <RelativeTime date={s.created_at} suffix=" ago" />
                  </span>
                </div>
                <p className="mt-1 text-sm">{s.summary}</p>
                <dl className="text-muted-foreground mt-3 grid gap-1.5 text-sm">
                  <div>
                    <dt className="text-foreground inline font-bold">Why: </dt>
                    <dd className="inline whitespace-pre-line">{s.facts}</dd>
                  </div>
                  <div>
                    <dt className="text-foreground inline font-bold">Rule: </dt>
                    <dd className="inline">
                      {groundLine(s)} ({CATEGORY_LABELS[s.category]})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-foreground inline font-bold">How: </dt>
                    <dd className="inline">{automationLine(s)}</dd>
                  </div>
                  <div>
                    <dt className="text-foreground inline font-bold">Applies to: </dt>
                    <dd className="inline">
                      {s.scope}
                      {s.ends_at
                        ? `, until ${new Date(s.ends_at).toLocaleDateString('en-US', { dateStyle: 'medium' })}`
                        : ''}
                    </dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground mt-2 flex items-center gap-2 text-sm">
            <CircleCheck className="text-success size-4" aria-hidden /> Your account is in good standing.
          </p>
        )}
        <p className="text-muted-foreground mt-4 text-xs">
          {REDRESS} Read the{' '}
          <Link className="text-link font-bold" href="/guidelines">
            Community Guidelines
          </Link>{' '}
          or write to{' '}
          <a className="text-link font-bold" href={`mailto:${brand.safetyEmail}`}>
            {brand.safetyEmail}
          </a>
          .
        </p>
      </section>
    </div>
  )
}
