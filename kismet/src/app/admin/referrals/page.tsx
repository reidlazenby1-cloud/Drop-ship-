import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/auth/viewer'
import { publicPhotoUrl } from '@/lib/photos'
import { compact } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/misc'
import { RelativeTime } from '@/components/ui/relative-time'
import type { TopReferrers } from '@/components/invite/types'
import { REFERRAL_RULES } from '@/config/referrals'

export const metadata: Metadata = { title: 'Referrals' }

const RANGES = [7, 30, 90] as const

export default function AdminReferralsPage(props: PageProps<'/admin/referrals'>) {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="font-display text-4xl leading-none font-semibold">Referrals</h1>
      <p className="text-muted-foreground mt-1 text-sm">
        Invites by members, by the day the new member joined. Rewards: {REFERRAL_RULES.invitee_stars} stars each when
        the new member finishes onboarding, plus a boost for the inviter when they get verified; at most{' '}
        {REFERRAL_RULES.monthly_cap} rewarded invites per inviter a month.
      </p>
      <Suspense fallback={<div className="skeleton mt-6 h-96 rounded-3xl" />}>
        <Referrals searchParams={props.searchParams} />
      </Suspense>
    </div>
  )
}

async function Referrals({ searchParams }: { searchParams: PageProps<'/admin/referrals'>['searchParams'] }) {
  await requireAdmin()
  const params = await searchParams
  const requested = Number(Array.isArray(params.days) ? params.days[0] : params.days)
  const days = (RANGES as readonly number[]).includes(requested) ? requested : 30
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('admin_top_referrers', { p_days: days, p_limit: 50 })
  if (error) throw error
  const r = data as unknown as TopReferrers
  const t = r.totals
  const finishRate = t.joined ? Math.round((t.finished / t.joined) * 100) : 0

  return (
    <>
      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Date range">
        {RANGES.map((d) => (
          <Link
            key={d}
            href={`/admin/referrals?days=${d}`}
            aria-current={days === d ? 'page' : undefined}
            className={cn(
              'rounded-full border px-3 py-1.5 text-sm font-bold transition',
              days === d
                ? 'border-foreground bg-foreground text-background'
                : 'border-border hover:border-foreground/40',
            )}
          >
            Last {d} days
          </Link>
        ))}
      </nav>

      <section aria-label="Program totals" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Joined with an invite" value={compact(t.joined)} sub={`from ${compact(t.inviters)} members`} />
        <Stat label="Finished their profile" value={compact(t.finished)} sub={`${finishRate}% of those who joined`} />
        <Stat
          label="Rewarded invites"
          value={compact(t.rewarded)}
          sub={`${compact(t.capped)} over the cap · ${compact(t.ineligible)} without a reward`}
        />
        <Stat
          label="Reversed after a ban"
          value={compact(t.reversed)}
          sub={`${compact(r.granted.stars)} stars and ${compact(r.granted.boosts)} boosts granted, net`}
        />
      </section>

      <div className="border-border mt-6 overflow-x-auto rounded-3xl border">
        <table className="w-full text-sm">
          <caption className="sr-only">Top referrers, last {r.days} days</caption>
          <thead className="bg-muted text-muted-foreground text-left text-xs tracking-wider uppercase">
            <tr>
              <th scope="col" className="px-4 py-3">
                Member
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Opened
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Joined
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Finished
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Rewarded
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Capped
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Reversed
              </th>
              <th scope="col" className="px-4 py-3">
                Latest
              </th>
            </tr>
          </thead>
          <tbody>
            {r.referrers.map((u) => (
              <tr key={u.id} className="border-border hover:bg-foreground/5 border-t">
                <td className="px-4 py-3">
                  <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3">
                    {u.thumb_path ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={publicPhotoUrl(u.thumb_path) ?? ''}
                        alt=""
                        className="bg-muted size-10 rounded-full object-cover"
                      />
                    ) : (
                      <span className="bg-muted size-10 rounded-full" />
                    )}
                    <span>
                      <span className="block font-bold">
                        {u.display_name ?? '(no name)'}
                        {u.status !== 'active' ? (
                          <Badge
                            tone={u.status === 'banned' || u.status === 'suspended' ? 'red' : 'muted'}
                            className="ml-2"
                          >
                            {u.status}
                          </Badge>
                        ) : null}
                      </span>
                      <span className="text-muted-foreground block text-xs">
                        {u.email}
                        {u.city_label ? ` · ${u.city_label}` : ''}
                      </span>
                    </span>
                  </Link>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{u.opened}</td>
                <td className="px-4 py-3 text-right tabular-nums">{u.joined}</td>
                <td className="px-4 py-3 text-right tabular-nums">{u.finished}</td>
                <td className="px-4 py-3 text-right font-bold tabular-nums">{u.rewarded}</td>
                <td className="px-4 py-3 text-right tabular-nums">{u.capped}</td>
                <td className={cn('px-4 py-3 text-right tabular-nums', u.reversed > 0 && 'text-destructive font-bold')}>
                  {u.reversed}
                </td>
                <td className="text-muted-foreground px-4 py-3">
                  <RelativeTime date={u.last_joined_at} suffix=" ago" />
                </td>
              </tr>
            ))}
            {r.referrers.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-muted-foreground px-4 py-10 text-center">
                  Nobody joined with an invite in the last {r.days} days.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mt-3 text-xs">
        Opened counts distinct browsers over the life of each link. A high joined count with few finished profiles, or
        reversals, is worth a look.
      </p>
    </>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="border-border bg-card rounded-3xl border p-4">
      <p className="text-muted-foreground text-sm font-bold">{label}</p>
      <p className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums">{value}</p>
      <p className="text-muted-foreground mt-1 text-xs">{sub}</p>
    </div>
  )
}
