'use client'

import { useSearchParams } from 'next/navigation'
import { brand } from '@/config/brand'

/** What each unsubscribe link turned off. */
const TURNED_OFF: Record<string, string> = {
  match: 'new match emails',
  message: 'new message emails',
  likes_digest: 'the daily likes roundup',
  reminders: 'your-turn reminders',
  winback: 'catch-up emails',
}

export function UnsubscribedMessage() {
  const params = useSearchParams()
  const ok = params.get('status') === 'ok'
  const what = TURNED_OFF[params.get('kind') ?? ''] ?? `${brand.name} emails`
  return (
    <>
      <h1 className="font-display text-5xl leading-[1.02] font-semibold">
        {ok ? 'Done. Inbox lighter.' : 'Link expired'}
      </h1>
      <p className="text-muted-foreground mt-4 text-lg">
        {ok
          ? `You won't get ${what} anymore. In-app notifications still work, and you can change this any time in Settings.`
          : "That unsubscribe link didn't work. You can change email settings in the app instead."}
      </p>
    </>
  )
}
