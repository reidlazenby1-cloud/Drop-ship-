import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Badge } from '@/components/ui/misc'
import { RelativeTime } from '@/components/ui/relative-time'
import type { AdminReferralSummary } from '@/components/invite/types'

const STATUS: Record<string, { label: string; tone: 'brand' | 'muted' | 'red' | 'outline' }> = {
  pending: { label: 'Onboarding', tone: 'muted' },
  rewarded: { label: 'Rewarded', tone: 'brand' },
  capped: { label: 'Over monthly cap', tone: 'outline' },
  ineligible: { label: 'No inviter reward', tone: 'outline' },
  reversed: { label: 'Reversed', tone: 'red' },
}

const REASON: Record<string, string> = {
  repeat_invitee: 'same person earned before',
  inviter_inactive: 'inviter not in good standing',
  invitee_banned: 'banned',
}

export function ReferralStatus({ status, reason }: { status: string; reason?: string | null }) {
  const s = STATUS[status] ?? { label: status, tone: 'muted' as const }
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <Badge tone={s.tone}>{s.label}</Badge>
      {reason ? <span className="text-muted-foreground text-xs">{REASON[reason] ?? reason}</span> : null}
    </span>
  )
}

/** The Referrals section of a member's admin page: their code, who invited them and who they invited. */
export async function MemberReferrals({ userId }: { userId: string }) {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('admin_referral_summary', { p_user: userId })
  if (error) throw error
  const r = data as unknown as AdminReferralSummary
  const stats = [
    ['Opened link', r.opened],
    ['Joined', r.totals.joined],
    ['Rewarded', r.totals.rewarded],
    ['Over cap', r.totals.capped],
    ['No reward', r.totals.ineligible],
    ['Reversed', r.totals.reversed],
    ['Stars earned', r.earned.stars],
    ['Boosts earned', r.earned.boosts],
  ] as const

  return (
    <section aria-labelledby="referrals-heading">
      <h2 id="referrals-heading" className="text-muted-foreground mb-2 text-xs font-black tracking-widest uppercase">
        Referrals
      </h2>
      <div className="border-border rounded-3xl border p-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p>
            <span className="text-muted-foreground">Invite code </span>
            {r.code ? <code className="bg-muted rounded-md px-1.5 py-0.5 font-mono">{r.code}</code> : 'not created yet'}
            {r.code ? (
              <span className="text-muted-foreground"> · photo {r.show_photo ? 'shown' : 'hidden'}</span>
            ) : null}
          </p>
          <p>
            {r.referred_by ? (
              <>
                <span className="text-muted-foreground">Invited by </span>
                {r.referred_by.inviter_id ? (
                  <Link href={`/admin/users/${r.referred_by.inviter_id}`} className="font-bold hover:underline">
                    {r.referred_by.name ?? '(no name)'}
                  </Link>
                ) : (
                  <span className="font-bold">a deleted account</span>
                )}{' '}
                <ReferralStatus status={r.referred_by.status} reason={r.referred_by.status_reason} />
              </>
            ) : (
              <span className="text-muted-foreground">Joined without an invite</span>
            )}
          </p>
        </div>
        <dl className="mt-4 grid grid-cols-4 gap-2">
          {stats.map(([label, value]) => (
            <div key={label} className="bg-muted rounded-2xl px-3 py-2">
              <dt className="text-muted-foreground text-xs">{label}</dt>
              <dd className="font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        {r.invitees.length ? (
          <ul className="mt-4 grid gap-1">
            {r.invitees.map((i, index) => (
              <li
                key={i.invitee_id ?? `deleted-${index}`}
                className="border-border flex flex-wrap items-center justify-between gap-2 border-t py-2"
              >
                <span>
                  {i.invitee_id ? (
                    <Link href={`/admin/users/${i.invitee_id}`} className="font-bold hover:underline">
                      {i.name ?? '(no name yet)'}
                    </Link>
                  ) : (
                    <span className="text-muted-foreground font-bold">Deleted account</span>
                  )}
                  {i.profile_status ? <span className="text-muted-foreground"> · {i.profile_status}</span> : null}
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  <ReferralStatus status={i.status} reason={i.status_reason} />
                  {i.boost_reward_at ? <Badge tone="outline">boost</Badge> : null}
                  <span className="text-muted-foreground text-xs">
                    joined <RelativeTime date={i.joined_at} suffix=" ago" />
                  </span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground mt-4">Nobody has joined with their link yet.</p>
        )}
      </div>
    </section>
  )
}
