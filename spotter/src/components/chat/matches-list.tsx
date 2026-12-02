'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import { MessageCircle } from 'lucide-react'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { publicPhotoUrl } from '@/lib/photos'
import { MATCHES_CHANGED_EVENT } from '@/components/app/realtime-listener'
import { NotificationBell } from '@/components/app/nav'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { MatchListItem } from '@/lib/types'
import { RelativeTime } from '@/components/ui/relative-time'

export function MatchesList({ initial }: { initial: MatchListItem[] }) {
  const [matches, setMatches] = useState(initial)

  useEffect(() => {
    const refresh = async () => {
      const { data } = await getSupabaseBrowser().rpc('get_matches')
      if (data) setMatches(data as unknown as MatchListItem[])
    }
    window.addEventListener(MATCHES_CHANGED_EVENT, refresh)
    return () => window.removeEventListener(MATCHES_CHANGED_EVENT, refresh)
  }, [])

  const fresh = matches.filter((m) => !m.last_message_at)
  const conversations = matches.filter((m) => m.last_message_at)

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-10 pt-[max(env(safe-area-inset-top),0.75rem)] lg:px-8 lg:pt-6">
      <header className="flex items-center justify-between">
        <h1 className="font-display text-4xl font-black uppercase leading-none">Matches</h1>
        <NotificationBell className="lg:hidden" />
      </header>

      {matches.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-[2rem] border-2 border-dashed border-border px-6 py-12 text-center">
          <MessageCircle className="size-10 text-muted-foreground" />
          <h2 className="mt-4 font-display text-3xl font-black uppercase">No matches yet</h2>
          <p className="mt-2 max-w-sm text-muted-foreground">Every superset starts with one spot. Get back on the floor.</p>
          <Button asChild className="mt-5">
            <Link href="/discover">Start swiping</Link>
          </Button>
        </div>
      ) : null}

      {fresh.length > 0 ? (
        <section className="mt-6">
          <h2 className="mb-3 text-xs font-black uppercase tracking-widest text-muted-foreground">New matches · {fresh.length}</h2>
          <ul className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
            {fresh.map((m, i) => (
              <motion.li
                key={m.match_id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.04, type: 'spring', stiffness: 400, damping: 25 }}
                className="shrink-0"
              >
                <Link href={`/matches/${m.match_id}`} className="flex w-20 flex-col items-center gap-1.5">
                  <span className="relative block size-20 overflow-hidden rounded-3xl bg-muted ring-2 ring-primary ring-offset-2 ring-offset-background">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={publicPhotoUrl(m.other.thumb_path) ?? ''}
                      alt=""
                      className="size-full object-cover"
                      style={m.other.blur ? { backgroundImage: `url(${m.other.blur})`, backgroundSize: 'cover' } : undefined}
                    />
                  </span>
                  <span className="w-full truncate text-center text-sm font-bold">{m.other.name}</span>
                </Link>
              </motion.li>
            ))}
          </ul>
        </section>
      ) : null}

      {conversations.length > 0 ? (
        <section className="mt-6">
          <h2 className="mb-2 text-xs font-black uppercase tracking-widest text-muted-foreground">Conversations</h2>
          <ul className="flex flex-col">
            {conversations.map((m) => {
              const yourMove = !m.last_sender_is_me
              return (
                <li key={m.match_id}>
                  <Link href={`/matches/${m.match_id}`} className="flex items-center gap-3 rounded-2xl px-2 py-3 transition hover:bg-foreground/5">
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-full bg-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={publicPhotoUrl(m.other.thumb_path) ?? ''} alt="" className="size-full object-cover" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className={cn('truncate text-base', m.unread_count ? 'font-black' : 'font-bold')}>{m.other.name}</span>
                        <span className="shrink-0 text-xs font-semibold text-muted-foreground">{m.last_message_at ? <RelativeTime date={m.last_message_at} /> : null}</span>
                      </span>
                      <span className="flex items-center justify-between gap-2">
                        <span className={cn('truncate text-sm', m.unread_count ? 'font-bold text-foreground' : 'text-muted-foreground')}>
                          {m.last_sender_is_me ? 'You: ' : ''}
                          {m.preview}
                        </span>
                        {m.unread_count ? (
                          <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-xs font-black text-primary-foreground">{m.unread_count}</span>
                        ) : yourMove ? (
                          <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                            Your move
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
