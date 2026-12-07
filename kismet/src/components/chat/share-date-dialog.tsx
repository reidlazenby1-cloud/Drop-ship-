'use client'

import { useCallback, useEffect, useState } from 'react'
import { Check, Copy, Link2Off, Share2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { FieldHint, Input, Label, Textarea } from '@/components/ui/input'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { safetyError } from '@/lib/safety/errors'
import { formatPlanTime, toLocalInputValue, type DateShare } from '@/lib/safety/date-share'

/**
 * Share My Date: the plan (time, place, notes) plus the match's first name and photo, on a private link
 * a friend can open without an account. Links last 48 hours and can be turned off at any time.
 */
export function ShareDateDialog({
  open,
  onOpenChange,
  matchId,
  name,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  matchId: string
  name: string
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share my date</DialogTitle>
          <DialogDescription>
            Send a trusted friend your plan with {name}. They don’t need an account, and the link stops working after 48
            hours.
          </DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so every visit starts from a fresh form. */}
        <ShareDateBody matchId={matchId} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function defaultWhen() {
  const next = new Date()
  next.setMinutes(0, 0, 0)
  next.setHours(next.getHours() + 2)
  return toLocalInputValue(next)
}

function ShareDateBody({ matchId, onDone }: { matchId: string; onDone: () => void }) {
  const supabase = getSupabaseBrowser()
  const [when, setWhen] = useState(defaultWhen)
  const [place, setPlace] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [created, setCreated] = useState<{ url: string; share: DateShare } | null>(null)
  const [copied, setCopied] = useState(false)
  const [shares, setShares] = useState<DateShare[]>([])
  const [limits] = useState(() => {
    const now = Date.now()
    return {
      min: toLocalInputValue(new Date(now - 12 * 3_600_000)),
      max: toLocalInputValue(new Date(now + 47 * 3_600_000)),
    }
  })

  const fetchLive = useCallback(
    async () =>
      (
        (await supabase.rpc('get_my_date_shares', { p_match_id: matchId })).data as unknown as DateShare[] | null
      )?.filter((s) => s.status === 'active') ?? [],
    [supabase, matchId],
  )
  const load = useCallback(async () => setShares(await fetchLive()), [fetchLive])

  useEffect(() => {
    let alive = true
    void fetchLive().then((live) => {
      if (alive) setShares(live)
    })
    return () => {
      alive = false
    }
  }, [fetchLive])

  const create = async () => {
    const startsAt = new Date(when)
    if (Number.isNaN(startsAt.getTime())) {
      toast.error('Pick a date and time.')
      return
    }
    setSaving(true)
    const { data, error } = await supabase.rpc('create_date_share', {
      p_match_id: matchId,
      p_starts_at: startsAt.toISOString(),
      p_place: place.trim(),
      p_notes: notes.trim() || undefined,
      p_time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    })
    setSaving(false)
    if (error || !data) {
      toast.error(safetyError(error))
      return
    }
    const share = data as unknown as DateShare & { token: string }
    setCreated({ url: `${window.location.origin}/s/${share.token}`, share })
    void load()
  }

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast.success('Link copied')
    } catch {
      toast.error('Couldn’t copy. Press and hold the link to copy it.')
    }
  }

  const share = async (url: string) => {
    try {
      await navigator.share({ title: 'My date plan', text: `Here’s my date plan, just so someone knows.`, url })
    } catch {
      // Dismissed share sheets are fine.
    }
  }

  const revoke = async (id: string) => {
    const { error } = await supabase.rpc('revoke_date_share', { p_id: id })
    if (error) {
      toast.error(safetyError(error))
      return
    }
    toast.success('Link turned off')
    if (created?.share.id === id) {
      setCreated(null)
      setCopied(false)
    }
    void load()
  }

  return (
    <>
      {created ? (
        <div className="grid gap-4">
          <div className="border-border bg-muted/50 rounded-2xl border p-4">
            <p className="flex items-center gap-2 text-sm font-extrabold">
              <ShieldCheck className="text-link size-4" aria-hidden /> Your link is ready
            </p>
            <p className="text-muted-foreground mt-1 text-sm">
              {formatPlanTime(created.share.starts_at, created.share.time_zone)} · {created.share.place}
            </p>
            <Input
              readOnly
              value={created.url}
              aria-label="Share link"
              data-testid="share-link"
              onFocus={(e) => e.currentTarget.select()}
              className="mt-3 font-mono text-xs"
            />
            <FieldHint className="mt-2">
              Only people with this link can see it. You won’t see this link again.
            </FieldHint>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => void copy(created.url)}>
              {copied ? <Check /> : <Copy />} {copied ? 'Copied' : 'Copy link'}
            </Button>
            {typeof navigator !== 'undefined' && 'share' in navigator ? (
              <Button onClick={() => void share(created.url)}>
                <Share2 /> Share
              </Button>
            ) : (
              <Button onClick={onDone}>Done</Button>
            )}
          </div>
        </div>
      ) : (
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            void create()
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor="share-when">When</Label>
            <Input
              id="share-when"
              type="datetime-local"
              required
              min={limits.min}
              max={limits.max}
              value={when}
              onChange={(e) => setWhen(e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="share-place">Where</Label>
            <Input
              id="share-place"
              required
              minLength={2}
              maxLength={120}
              placeholder="Café, bar or address"
              autoComplete="off"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="share-notes">Notes (optional)</Label>
            <Textarea
              id="share-notes"
              maxLength={500}
              placeholder="Plans after, how you're getting there, when you'll check in"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          <Button type="submit" size="lg" loading={saving} disabled={place.trim().length < 2 || !when}>
            Create link
          </Button>
        </form>
      )}

      {shares.length ? (
        <div className="border-border border-t pt-4">
          <p className="text-muted-foreground text-xs font-black tracking-widest uppercase">Live links</p>
          <ul className="mt-2 grid gap-2">
            {shares.map((s) => (
              <li key={s.id} className="flex items-center gap-3 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{s.place}</span>
                  <span className="text-muted-foreground block text-xs">
                    {formatPlanTime(s.starts_at, s.time_zone)} ·{' '}
                    {s.view_count === 1
                      ? 'Opened once'
                      : s.view_count
                        ? `Opened ${s.view_count} times`
                        : 'Not opened yet'}
                  </span>
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void revoke(s.id)}
                  aria-label={`Turn off the link for ${s.place}`}
                >
                  <Link2Off /> Turn off
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  )
}
