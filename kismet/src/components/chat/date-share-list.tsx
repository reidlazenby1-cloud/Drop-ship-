'use client'

import { useState } from 'react'
import { Link2Off } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { safetyError } from '@/lib/safety/errors'
import { formatPlanTime, type DateShare } from '@/lib/safety/date-share'
import { cn } from '@/lib/utils'

const STATUS_LABEL: Record<DateShare['status'], string> = { active: 'Live', expired: 'Expired', revoked: 'Turned off' }

/** The member's shared date plans from the last week, with a way to turn live links off. */
export function DateShareList({ initial }: { initial: DateShare[] }) {
  const [shares, setShares] = useState(initial)
  const [busy, setBusy] = useState<string | null>(null)

  if (!shares.length) {
    return <p className="text-muted-foreground mt-3 text-sm">No plans shared in the last week.</p>
  }

  const revoke = async (id: string) => {
    setBusy(id)
    const { data, error } = await getSupabaseBrowser().rpc('revoke_date_share', { p_id: id })
    setBusy(null)
    if (error || !data) {
      toast.error(safetyError(error))
      return
    }
    const updated = data as unknown as DateShare
    setShares((current) => current.map((s) => (s.id === id ? updated : s)))
    toast.success('Link turned off')
  }

  return (
    <ul className="mt-3 grid gap-2">
      {shares.map((s) => (
        <li key={s.id} className="border-border bg-card flex items-center gap-3 rounded-2xl border p-3">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold">
              {s.other_name} · {s.place}
            </span>
            <span className="text-muted-foreground block text-xs">
              {formatPlanTime(s.starts_at, s.time_zone)} ·{' '}
              {s.view_count === 1 ? 'opened once' : s.view_count ? `opened ${s.view_count} times` : 'not opened yet'}
            </span>
          </span>
          {s.status === 'active' ? (
            <Button
              size="sm"
              variant="ghost"
              loading={busy === s.id}
              onClick={() => void revoke(s.id)}
              aria-label={`Turn off the link for ${s.place}`}
            >
              <Link2Off /> Turn off
            </Button>
          ) : (
            <span className={cn('text-muted-foreground bg-muted shrink-0 rounded-full px-2.5 py-1 text-xs font-bold')}>
              {STATUS_LABEL[s.status]}
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}
