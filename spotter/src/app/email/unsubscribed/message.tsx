'use client'

import { useSearchParams } from 'next/navigation'

export function UnsubscribedMessage() {
  const params = useSearchParams()
  const ok = params.get('status') === 'ok'
  const kind = params.get('kind')
  return (
    <>
      <h1 className="font-display text-6xl leading-[0.9] font-black uppercase">
        {ok ? 'Done. Inbox lighter.' : 'Link expired'}
      </h1>
      <p className="text-muted-foreground mt-4 text-lg">
        {ok
          ? `You won't get ${kind === 'match' ? 'new match' : kind === 'message' ? 'new message' : 'Spotter'} emails anymore. In-app notifications still work.`
          : "That unsubscribe link didn't work. You can change email settings in the app instead."}
      </p>
    </>
  )
}
