'use client'

import { useSearchParams } from 'next/navigation'
import { brand } from '@/config/brand'

export function UnsubscribedMessage() {
  const params = useSearchParams()
  const ok = params.get('status') === 'ok'
  const kind = params.get('kind')
  return (
    <>
      <h1 className="font-display text-5xl leading-[1.02] font-semibold">
        {ok ? 'Done. Inbox lighter.' : 'Link expired'}
      </h1>
      <p className="text-muted-foreground mt-4 text-lg">
        {ok
          ? `You won't get ${kind === 'match' ? 'new match' : kind === 'message' ? 'new message' : brand.name} emails anymore. In-app notifications still work.`
          : "That unsubscribe link didn't work. You can change email settings in the app instead."}
      </p>
    </>
  )
}
