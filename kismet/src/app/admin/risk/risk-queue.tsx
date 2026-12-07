'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { Ban, CircleCheck, EyeOff, MessageSquareWarning, ShieldAlert, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/misc'
import { Label, Textarea } from '@/components/ui/input'
import { RelativeTime } from '@/components/ui/relative-time'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { REPORT_REASON_LABEL } from '@/config/reports'
import { publicPhotoUrl } from '@/lib/photos'
import { RISK_COPY, isRiskFlag } from '@/lib/safety/detectors'
import { cn } from '@/lib/utils'
import type { MiniCard } from '@/lib/types'
import { decideRiskAction, type RiskDecision } from './actions'

type Signal = { points: number } & Record<string, number | string>
type Signals = Partial<
  Record<'swipe_ratio' | 'swipe_timing' | 'duplicate_openers' | 'reports' | 'flagged_messages', Signal>
>

export type RiskItem = {
  user_id: string
  member: MiniCard | null
  joined_at: string
  status: string
  hidden: boolean
  score: number
  signals: Signals
  assessed_at: string
  restricted_at: string | null
  restriction_reason: string | null
  restriction_signals: Signals | null
  automated: boolean
  review_status: 'none' | 'pending' | 'cleared' | 'warned' | 'banned'
  reviewed_at: string | null
  reviewed_by: string | null
  review_note: string | null
  warnings: number
  held_count: number
  match_count_7d: number
  notices_sent: number
  flagged: { id: string; body: string | null; flags: string[]; created_at: string; held: boolean }[]
  reports: { id: string; reason: string; details: string | null; status: string; created_at: string }[]
}

export type RiskQueueData = {
  items: RiskItem[]
  counts: Record<'review' | 'watch' | 'decided', number>
  settings: { restrict_threshold: number; watch_threshold: number; disclose_restrictions: boolean }
}

const SIGNAL_TEXT: Record<keyof Signals, (s: Signal) => string> = {
  swipe_ratio: (s) => `Liked ${s.likes} of ${s.swipes} profiles in 24 hours (${Math.round(Number(s.ratio) * 100)}%)`,
  swipe_timing: (s) =>
    `Machine-regular swiping: ${s.intervals} swipes about ${s.mean_seconds}s apart (variation ${Math.round(Number(s.variation) * 100)}%)`,
  duplicate_openers: (s) => `Same opener in ${s.matches} new matches: “${s.sample}”`,
  reports: (s) =>
    `Reported by ${Number(s.scam_or_fake) + Number(s.other)} members (${s.scam_or_fake} for scams or fakes)`,
  flagged_messages: (s) =>
    [
      Number(s.money) ? `money in ${s.money} chats` : null,
      Number(s.crypto) ? `crypto in ${s.crypto}` : null,
      Number(s.off_platform) ? `off-app contact in ${s.off_platform}` : null,
      Number(s.link) ? `links in ${s.link}` : null,
    ]
      .filter(Boolean)
      .join(', ')
      .replace(/^./, (c) => `Flagged messages: ${c}`),
}

export function RiskQueue({ items: initial, view }: { items: RiskItem[]; view: 'review' | 'watch' | 'decided' }) {
  const [items, setItems] = useState(initial)
  if (!items.length) {
    return (
      <div className="border-border text-muted-foreground mt-8 rounded-3xl border-2 border-dashed p-10 text-center">
        {view === 'review'
          ? 'Nobody waiting. The checks run on every opener, flagged message, report and swipe burst.'
          : 'Nothing here.'}
      </div>
    )
  }
  return (
    <ul className="mt-6 grid gap-4">
      {items.map((item) => (
        <RiskCard
          key={item.user_id}
          item={item}
          view={view}
          onDone={() => setItems((current) => current.filter((i) => i.user_id !== item.user_id))}
        />
      ))}
    </ul>
  )
}

function RiskCard({ item, view, onDone }: { item: RiskItem; view: string; onDone: () => void }) {
  const [pending, start] = useTransition()
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [confirmBan, setConfirmBan] = useState(false)
  const name = item.member?.name ?? 'Deleted account'
  const signals = (view === 'decided' ? item.restriction_signals : null) ?? item.signals
  const entries = Object.entries(signals ?? {}) as [keyof Signals, Signal][]
  const reasonOk = reason.trim().length >= 10

  const decide = (action: RiskDecision) =>
    start(async () => {
      const result = await decideRiskAction(item.user_id, action, reason, note)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      const done: Record<RiskDecision, string> = {
        clear: `${name} cleared${result.released ? `, ${result.released} held message${result.released === 1 ? '' : 's'} delivered` : ''}.`,
        warn: `${name} warned.`,
        ban: `${name} banned. ${result.notices ?? 0} people notified.`,
        restrict: `${name} restricted.`,
      }
      toast.success(done[action])
      onDone()
    })

  return (
    <li className="border-border bg-card rounded-3xl border p-4 sm:p-5" data-testid="risk-item">
      <div className="flex items-start gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={publicPhotoUrl(item.member?.thumb_path) ?? ''}
          alt=""
          className="bg-muted size-14 shrink-0 rounded-2xl object-cover"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/admin/users/${item.user_id}`} className="truncate text-lg font-extrabold hover:underline">
              {name}
              {item.member?.age ? `, ${item.member.age}` : ''}
            </Link>
            {item.hidden ? (
              <Badge tone="muted">
                <EyeOff className="size-3" /> hidden
              </Badge>
            ) : null}
            {item.held_count ? <Badge tone="muted">{item.held_count} held</Badge> : null}
            {item.warnings ? (
              <Badge tone="muted">
                {item.warnings} warning{item.warnings === 1 ? '' : 's'}
              </Badge>
            ) : null}
            {item.status !== 'active' ? <Badge tone="muted">{item.status}</Badge> : null}
          </div>
          <p className="text-muted-foreground mt-0.5 text-xs">
            Joined <RelativeTime date={item.joined_at} suffix=" ago" /> · {item.match_count_7d} matches this week
            {item.restricted_at ? (
              <>
                {' '}
                · restricted <RelativeTime date={item.restricted_at} suffix=" ago" />
                {item.automated ? ' automatically' : ' by a moderator'}
              </>
            ) : null}
          </p>
        </div>
        <ScoreDial score={item.score} />
      </div>

      {entries.length ? (
        <ul className="mt-4 grid gap-1.5">
          {entries.map(([key, signal]) => (
            <li key={key} className="flex items-start gap-2 text-sm">
              <span className="bg-muted mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-black tabular-nums">
                +{signal.points}
              </span>
              <span className="[overflow-wrap:anywhere]">{SIGNAL_TEXT[key]?.(signal) ?? key}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground mt-4 text-sm">{item.restriction_reason ?? 'No live signals.'}</p>
      )}

      {item.flagged.length ? (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-bold">
            <MessageSquareWarning className="mr-1 inline size-4" aria-hidden />
            Flagged messages ({item.flagged.length})
          </summary>
          <ul className="mt-2 grid gap-2">
            {item.flagged.map((m) => (
              <li key={m.id} className="bg-muted rounded-2xl p-3 text-sm">
                <p className="[overflow-wrap:anywhere] whitespace-pre-wrap">{m.body}</p>
                <p className="text-muted-foreground mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                  {m.flags.filter(isRiskFlag).map((f) => (
                    <span key={f} className="bg-gold/20 rounded-full px-2 py-0.5 font-bold">
                      {RISK_COPY[f].label}
                    </span>
                  ))}
                  {m.held ? <span className="bg-foreground/10 rounded-full px-2 py-0.5 font-bold">held</span> : null}
                  <RelativeTime date={m.created_at} suffix=" ago" />
                </p>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {item.reports.length ? (
        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-bold">
            <ShieldAlert className="mr-1 inline size-4" aria-hidden />
            Reports ({item.reports.length})
          </summary>
          <ul className="mt-2 grid gap-2">
            {item.reports.map((r) => (
              <li key={r.id} className="bg-muted rounded-2xl p-3 text-sm">
                <p className="font-bold">
                  {REPORT_REASON_LABEL[r.reason] ?? r.reason}{' '}
                  <span className="text-muted-foreground text-xs font-semibold">
                    · {r.status} · <RelativeTime date={r.created_at} suffix=" ago" />
                  </span>
                </p>
                {r.details ? <p className="mt-1 [overflow-wrap:anywhere]">{r.details}</p> : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {view === 'decided' ? (
        <p className="text-muted-foreground border-border mt-4 border-t pt-3 text-sm">
          <span className="text-foreground font-bold capitalize">{item.review_status}</span>
          {item.reviewed_by ? ` by ${item.reviewed_by}` : ''}
          {item.reviewed_at ? (
            <>
              {' '}
              <RelativeTime date={item.reviewed_at} suffix=" ago" />
            </>
          ) : null}
          {item.review_status === 'banned' ? ` · ${item.notices_sent} fraud notices sent` : ''}
          {item.review_note ? <span className="mt-1 block">Note: {item.review_note}</span> : null}
        </p>
      ) : (
        <div className="border-border mt-4 grid gap-3 border-t pt-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor={`reason-${item.user_id}`}>Reason for the member</Label>
              <Textarea
                id={`reason-${item.user_id}`}
                rows={2}
                maxLength={500}
                placeholder="Required to warn or ban. They’ll read this."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={`note-${item.user_id}`}>Internal note</Label>
              <Textarea
                id={`note-${item.user_id}`}
                rows={2}
                maxLength={1000}
                placeholder="Only moderators see this."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {view === 'watch' ? (
              <Button size="sm" variant="outline" loading={pending} onClick={() => decide('restrict')}>
                <EyeOff /> Restrict
              </Button>
            ) : null}
            <Button size="sm" variant="outline" disabled={pending} onClick={() => decide('clear')}>
              <CircleCheck /> Clear
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={pending || !reasonOk}
              title={reasonOk ? undefined : 'Write a reason first'}
              onClick={() => decide('warn')}
            >
              <TriangleAlert /> Warn
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={pending || !reasonOk}
              title={reasonOk ? undefined : 'Write a reason first'}
              onClick={() => setConfirmBan(true)}
            >
              <Ban /> Ban for fraud
            </Button>
          </div>
        </div>
      )}

      <AlertDialog open={confirmBan} onOpenChange={setConfirmBan}>
        <AlertDialogContent>
          <AlertDialogTitle>Ban {name} for fraud?</AlertDialogTitle>
          <AlertDialogDescription>
            Their account closes for good and they get your reason by email. Everyone who matched or chatted with them
            in the last 90 days gets a fraud notice in the app and by email.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction destructive onClick={() => decide('ban')}>
              Ban and notify
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  )
}

function ScoreDial({ score }: { score: number }) {
  const tone =
    score >= 60
      ? 'text-destructive'
      : score >= 30
        ? 'text-[color-mix(in_oklab,var(--color-gold)_70%,var(--foreground))]'
        : 'text-muted-foreground'
  return (
    <div className="flex shrink-0 flex-col items-center" aria-label={`Risk score ${score} out of 100`}>
      <span className={cn('font-display text-3xl leading-none font-semibold tabular-nums', tone)}>{score}</span>
      <span className="text-muted-foreground text-[10px] font-black tracking-widest uppercase">risk</span>
    </div>
  )
}
