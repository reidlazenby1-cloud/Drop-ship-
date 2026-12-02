'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Ban, Flag, MoreHorizontal } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/input'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { friendlyError } from '@/lib/errors'
import { cn } from '@/lib/utils'
import type { Database } from '@/lib/supabase/database.types'

type Reason = Database['public']['Enums']['report_reason']

export const REPORT_REASONS: { value: Reason; label: string }[] = [
  { value: 'fake_profile', label: 'Fake profile or catfish' },
  { value: 'underage', label: 'Might be under 18' },
  { value: 'harassment', label: 'Harassment or threats' },
  { value: 'inappropriate_content', label: 'Nudity or sexual content' },
  { value: 'spam_scam', label: 'Spam, scam or selling something' },
  { value: 'hate_speech', label: 'Hate speech' },
  { value: 'offline_behavior', label: 'Something happened in person' },
  { value: 'other', label: 'Something else' },
]

export type ReportContext = {
  source: 'profile' | 'chat' | 'photo' | 'prompt' | 'message'
  matchId?: string
  messageId?: string
  photoId?: string
  promptId?: string
}

/** Report + block from anywhere. Reporting also blocks; both make the other person disappear for good. */
export function SafetyMenu({
  userId,
  name,
  context,
  onRemoved,
  triggerClassName,
}: {
  userId: string
  name: string
  context: ReportContext
  onRemoved: () => void
  triggerClassName?: string
}) {
  const [reportOpen, setReportOpen] = useState(false)
  const [blockOpen, setBlockOpen] = useState(false)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Safety options for ${name}`}
          className={cn(
            'inline-flex size-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur hover:bg-black/60',
            triggerClassName,
          )}
        >
          <MoreHorizontal className="size-5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setReportOpen(true)}>
            <Flag /> Report {name}
          </DropdownMenuItem>
          <DropdownMenuItem destructive onSelect={() => setBlockOpen(true)}>
            <Ban /> Block {name}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        userId={userId}
        name={name}
        context={context}
        onReported={onRemoved}
      />
      <AlertDialog open={blockOpen} onOpenChange={setBlockOpen}>
        <AlertDialogContent>
          <AlertDialogTitle>Block {name}?</AlertDialogTitle>
          <AlertDialogDescription>
            You won&apos;t see each other anywhere on Spotter again, and any match or chat disappears. They won&apos;t
            be told. This can&apos;t be undone.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              destructive
              onClick={async () => {
                const { error } = await getSupabaseBrowser().rpc('block_user', { p_target: userId })
                if (error) {
                  toast.error(friendlyError(error))
                  return
                }
                toast.success(`${name} is blocked.`)
                onRemoved()
              }}
            >
              Block
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export function ReportDialog({
  open,
  onOpenChange,
  userId,
  name,
  context,
  onReported,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
  name: string
  context: ReportContext
  onReported: () => void
}) {
  const [reason, setReason] = useState<Reason | null>(null)
  const [details, setDetails] = useState('')
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(false)
  const needsDetails = reason === 'other' || reason === 'offline_behavior'

  const close = (o: boolean) => {
    onOpenChange(o)
    if (!o) {
      if (done) onReported()
      setReason(null)
      setDetails('')
      setDone(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        {done ? (
          <>
            <DialogHeader>
              <DialogTitle>Thanks for speaking up</DialogTitle>
              <DialogDescription>
                {name} is blocked and won&apos;t see you again. Our team reviews every report, usually within 24 hours.
              </DialogDescription>
            </DialogHeader>
            {reason === 'offline_behavior' ? (
              <p className="bg-muted rounded-2xl p-4 text-sm">
                If you&apos;re in danger, call 911 (or your local emergency number) now. More resources are on our{' '}
                <Link href="/safety" className="text-link font-bold underline">
                  safety page
                </Link>
                .
              </p>
            ) : null}
            <Button onClick={() => close(false)}>Done</Button>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Report {name}</DialogTitle>
              <DialogDescription>It&apos;s anonymous. They won&apos;t know it was you.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-2" role="radiogroup" aria-label="Reason">
              {REPORT_REASONS.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  role="radio"
                  aria-checked={reason === r.value}
                  onClick={() => setReason(r.value)}
                  className={cn(
                    'rounded-2xl border-2 px-4 py-3 text-left text-sm font-semibold transition',
                    reason === r.value ? 'border-primary bg-primary/10' : 'border-border hover:border-foreground/30',
                  )}
                >
                  {r.label}
                </button>
              ))}
            </div>
            {reason ? (
              <Textarea
                placeholder={needsDetails ? 'What happened? (required)' : 'Anything else we should know? (optional)'}
                maxLength={1000}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                aria-label="Details"
              />
            ) : null}
            <Button
              variant="destructive"
              size="lg"
              disabled={!reason || (needsDetails && details.trim().length < 5)}
              loading={sending}
              onClick={async () => {
                if (!reason) return
                setSending(true)
                const { error } = await getSupabaseBrowser().rpc('report_user', {
                  p_target: userId,
                  p_reason: reason,
                  p_details: details.trim() || undefined,
                  p_source: context.source,
                  p_match_id: context.matchId,
                  p_message_id: context.messageId,
                  p_photo_id: context.photoId,
                  p_prompt_id: context.promptId,
                })
                setSending(false)
                if (error) {
                  toast.error(friendlyError(error))
                  return
                }
                setDone(true)
              }}
            >
              Report and block
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
