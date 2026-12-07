'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  grantCreditsAction,
  grantPremiumAction,
  revokeVerificationAction,
  setUserStatusAction,
} from '@/app/admin/actions'
import { brand } from '@/config/brand'

export function UserActions({
  userId,
  status,
  hidden,
  premiumCompUntil,
  verified,
}: {
  userId: string
  status: string
  hidden: boolean
  premiumCompUntil: string | null
  verified: boolean
}) {
  const [reason, setReason] = useState('')
  const [days, setDays] = useState(7)
  const [pending, start] = useTransition()

  const run = (label: string, task: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const result = await task()
      if (result.ok) toast.success(label)
      else toast.error(result.error ?? 'That did not work.')
    })

  return (
    <div className="border-border bg-card grid gap-3 rounded-3xl border p-4">
      <p className="text-muted-foreground text-xs font-black tracking-widest uppercase">Moderation</p>
      <Input
        placeholder="Reason (shown to the member)"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        aria-label="Reason"
      />
      <div className="flex items-center gap-2">
        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          aria-label="Suspension length"
          className="border-input bg-card h-9 rounded-full border-2 px-3 text-sm"
        >
          {[1, 3, 7, 30].map((d) => (
            <option key={d} value={d}>
              {d} day{d > 1 ? 's' : ''}
            </option>
          ))}
        </select>
        <Button
          size="sm"
          variant="outline"
          disabled={pending || !reason}
          onClick={() => run('Suspended.', () => setUserStatusAction(userId, 'suspend', reason, days))}
        >
          Suspend
        </Button>
      </div>
      <Button
        size="sm"
        variant="destructive"
        disabled={pending || !reason || status === 'banned'}
        onClick={() => {
          if (window.confirm('Ban permanently? They are signed out and their email can never sign up again.'))
            run('Banned.', () => setUserStatusAction(userId, 'ban', reason))
        }}
      >
        Ban permanently
      </Button>
      {status === 'banned' || status === 'suspended' || hidden ? (
        <Button
          size="sm"
          variant="muted"
          disabled={pending}
          onClick={() => run('Reinstated.', () => setUserStatusAction(userId, 'reinstate', reason || 'reinstated'))}
        >
          Reinstate
        </Button>
      ) : null}
      <Button
        size="sm"
        variant="muted"
        disabled={pending}
        onClick={() =>
          run(hidden ? 'Visible again.' : 'Hidden from discovery.', () =>
            setUserStatusAction(userId, hidden ? 'unhide' : 'hide', reason || 'review'),
          )
        }
      >
        {hidden ? 'Unhide from discovery' : 'Hide from discovery'}
      </Button>

      {verified ? (
        <Button
          size="sm"
          variant="outline"
          disabled={pending || !reason}
          onClick={() => {
            if (window.confirm('Remove their Verified badge? They can verify again with a new selfie.'))
              run('Badge removed.', () => revokeVerificationAction(userId, reason))
          }}
        >
          Remove Verified badge
        </Button>
      ) : null}

      <p className="text-muted-foreground mt-2 text-xs font-bold tracking-widest uppercase">Comp {brand.premiumName}</p>
      <p className="text-muted-foreground text-xs">
        {premiumCompUntil && new Date(premiumCompUntil) > new Date()
          ? `Comped until ${new Date(premiumCompUntil).toLocaleDateString()}`
          : 'Not comped'}
      </p>
      <div className="flex flex-wrap gap-2">
        {[30, 365].map((d) => (
          <Button
            key={d}
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => run(`Comped ${d} days.`, () => grantPremiumAction(userId, d))}
          >
            +{d}d
          </Button>
        ))}
        <Button
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={() => run('Comp removed.', () => grantPremiumAction(userId, 0))}
        >
          Remove
        </Button>
      </div>

      <p className="text-muted-foreground mt-2 text-xs font-bold tracking-widest uppercase">Goodwill credits</p>
      <p className="text-muted-foreground text-xs">
        Added to their balance and logged in the audit trail. They never expire.
      </p>
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['star', 5, '+5 stars'],
            ['boost', 1, '+1 boost'],
          ] as const
        ).map(([kind, amount, label]) => (
          <Button
            key={kind}
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => run(`${label.slice(1)} added.`, () => grantCreditsAction(userId, kind, amount))}
          >
            {label}
          </Button>
        ))}
      </div>
    </div>
  )
}
