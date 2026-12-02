'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { ChevronDown, ExternalLink, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/misc'
import { RelativeTime } from '@/components/ui/relative-time'
import { REPORT_REASONS } from '@/components/safety/safety-menu'
import { publicPhotoUrl } from '@/lib/photos'
import { resolveReportAction, reviewPhotoAction, setUserStatusAction } from '@/app/admin/actions'
import { cn } from '@/lib/utils'
import type { MiniCard } from '@/lib/types'

export type AdminReport = {
  id: string
  reason: string
  details: string | null
  source: string
  status: string
  created_at: string
  reported_id: string | null
  reporter_id: string | null
  photo_id: string | null
  priority: number
  reported: MiniCard | null
  reporter: MiniCard | null
  reported_snapshot: { name?: string }
  total_reports_against: number
  reported_status: string | null
  reported_hidden: boolean | null
  action_taken: string | null
  resolution_note: string | null
  evidence: {
    message?: { body: string | null; image_path: string | null; created_at: string }
    photo?: { id: string; path: string; thumb_path: string; url?: string | null }
    prompt?: { prompt_id: string; answer: string }
    recent_messages?: {
      sender: 'reported' | 'reporter'
      body: string | null
      image_path: string | null
      created_at: string
    }[]
  }
}

const REASON_LABEL = Object.fromEntries(REPORT_REASONS.map((r) => [r.value, r.label]))

export function ReportsQueue({ reports, status }: { reports: AdminReport[]; status: string }) {
  const [items, setItems] = useState(reports)
  if (items.length === 0) {
    return (
      <div className="border-border text-muted-foreground mt-8 rounded-3xl border-2 border-dashed p-10 text-center">
        {status === 'open' ? 'Queue clear. Nice work.' : 'Nothing here.'}
      </div>
    )
  }
  return (
    <ul className="mt-6 grid gap-4">
      {items.map((report) => (
        <ReportCard
          key={report.id}
          report={report}
          onDone={() => setItems((c) => c.filter((r) => r.id !== report.id))}
        />
      ))}
    </ul>
  )
}

function ReportCard({ report, onDone }: { report: AdminReport; onDone: () => void }) {
  const [pending, start] = useTransition()
  const [transcript, setTranscript] = useState(false)
  const name = report.reported?.name ?? report.reported_snapshot?.name ?? 'Deleted account'
  const open = report.status === 'open'

  const run = (label: string, task: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const result = await task()
      if (!result.ok) {
        toast.error(result.error ?? 'That did not work.')
        return
      }
      toast.success(label)
      onDone()
    })

  return (
    <li
      className={cn(
        'bg-card rounded-3xl border p-5',
        report.priority >= 3
          ? 'border-destructive'
          : report.priority === 2
            ? 'border-plate-yellow/60'
            : 'border-border',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {report.reported?.thumb_path ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={publicPhotoUrl(report.reported.thumb_path) ?? ''}
              alt=""
              className="bg-muted size-14 rounded-2xl object-cover"
            />
          ) : (
            <div className="bg-muted size-14 rounded-2xl" />
          )}
          <div>
            <p className="text-lg font-extrabold">
              {name}
              {report.reported?.age ? <span className="text-muted-foreground"> {report.reported.age}</span> : null}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <Badge tone={report.priority >= 3 ? 'red' : report.priority === 2 ? 'default' : 'muted'}>
                {report.priority >= 3 ? <ShieldAlert className="size-3" /> : null}
                {REASON_LABEL[report.reason] ?? report.reason}
              </Badge>
              <Badge tone="outline">from {report.source}</Badge>
              {report.total_reports_against > 1 ? (
                <Badge tone="outline">{report.total_reports_against} reports total</Badge>
              ) : null}
              {report.reported_hidden ? <Badge tone="muted">hidden pending review</Badge> : null}
              {report.reported_status && report.reported_status !== 'active' ? (
                <Badge tone="muted">{report.reported_status}</Badge>
              ) : null}
            </div>
          </div>
        </div>
        <div className="text-muted-foreground text-right text-xs">
          <RelativeTime date={report.created_at} suffix=" ago" />
          <p>by {report.reporter?.name ?? 'deleted account'}</p>
        </div>
      </div>

      {report.details ? <p className="bg-muted mt-4 rounded-2xl p-3 text-sm">“{report.details}”</p> : null}

      <div className="mt-4 grid gap-3 sm:grid-cols-[auto_1fr]">
        {report.evidence.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={report.evidence.photo.url ?? publicPhotoUrl(report.evidence.photo.path) ?? ''}
            alt="Reported photo"
            className="bg-muted h-48 w-40 rounded-2xl object-cover"
          />
        ) : null}
        <div className="grid gap-2 text-sm">
          {report.evidence.message ? (
            <p>
              <span className="text-muted-foreground text-xs font-bold tracking-wider uppercase">Reported message</span>
              <br />
              {report.evidence.message.body ?? '[photo]'}
            </p>
          ) : null}
          {report.evidence.prompt ? (
            <p>
              <span className="text-muted-foreground text-xs font-bold tracking-wider uppercase">Prompt answer</span>
              <br />
              {report.evidence.prompt.answer}
            </p>
          ) : null}
          {report.evidence.recent_messages?.length ? (
            <div>
              <button
                type="button"
                onClick={() => setTranscript((t) => !t)}
                className="text-link inline-flex items-center gap-1 text-xs font-bold"
              >
                <ChevronDown className={cn('size-3.5 transition', transcript && 'rotate-180')} />
                {transcript ? 'Hide' : 'Show'} conversation ({report.evidence.recent_messages.length} messages)
              </button>
              {transcript ? (
                <ol className="bg-muted mt-2 grid max-h-72 gap-1.5 overflow-y-auto rounded-2xl p-3">
                  {report.evidence.recent_messages.map((m, i) => (
                    <li
                      key={i}
                      className={cn(
                        'max-w-[85%] rounded-2xl px-3 py-1.5',
                        m.sender === 'reported' ? 'bg-destructive/15' : 'bg-background ml-auto',
                      )}
                    >
                      <span className="text-muted-foreground block text-[10px] font-bold uppercase">
                        {m.sender === 'reported' ? name : 'Reporter'}
                      </span>
                      {m.body ?? '[photo]'}
                    </li>
                  ))}
                </ol>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {open ? (
        <div className="mt-5 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="muted"
            disabled={pending}
            onClick={() => run('Dismissed.', () => resolveReportAction(report.id, 'dismissed', 'none'))}
          >
            Dismiss
          </Button>
          {report.evidence.photo && report.photo_id ? (
            <Button
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() =>
                run('Photo removed.', async () => {
                  const removed = await reviewPhotoAction(report.photo_id!, false, 'reported')
                  if (!removed.ok) return removed
                  return resolveReportAction(report.id, 'actioned', 'photo_removed')
                })
              }
            >
              Remove photo
            </Button>
          ) : null}
          {report.reported_id ? (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={pending}
                onClick={() =>
                  run('Suspended for 7 days.', async () => {
                    const suspended = await setUserStatusAction(
                      report.reported_id!,
                      'suspend',
                      REASON_LABEL[report.reason] ?? report.reason,
                      7,
                    )
                    if (!suspended.ok) return suspended
                    return resolveReportAction(report.id, 'actioned', 'suspended_7d')
                  })
                }
              >
                Suspend 7 days
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={pending}
                onClick={() => {
                  if (!window.confirm(`Ban ${name} permanently? Their email can never sign up again.`)) return
                  run('Banned.', () =>
                    setUserStatusAction(report.reported_id!, 'ban', REASON_LABEL[report.reason] ?? report.reason),
                  )
                }}
              >
                Ban
              </Button>
              <Button size="sm" variant="ghost" asChild>
                <Link href={`/admin/users/${report.reported_id}`}>
                  User <ExternalLink />
                </Link>
              </Button>
            </>
          ) : null}
        </div>
      ) : (
        <p className="text-muted-foreground mt-4 text-sm">
          {report.status} · {report.action_taken ?? 'no action'}
          {report.resolution_note ? ` · ${report.resolution_note}` : ''}
        </p>
      )}
    </li>
  )
}
