'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { publicPhotoUrl } from '@/lib/photos'
import { MATCHES_CHANGED_EVENT } from '@/components/app/realtime-listener'
import { NotificationBell } from '@/components/app/nav'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { MatchListItem } from '@/lib/types'
import { RelativeTime } from '@/components/ui/relative-time'
import { PushPrompt } from '@/components/notifications/push-prompt'
import { VerifiedBadge } from '@/components/cards/verified-badge'
import { springs } from '@/lib/motion'
import { VennMark } from '@/components/brand/venn-mark'
import { InvitePrompt } from '@/components/invite/invite-prompt'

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
    <div className="mx-auto w-full max-w-2xl px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-10 lg:px-8 lg:pt-6">
      <header className="flex items-center justify-between">
        <h1 className="font-display text-4xl leading-none font-semibold">Matches</h1>
        <NotificationBell className="lg:hidden" />
      </header>

      {matches.length > 0 ? <PushPrompt className="mt-5" /> : null}

      {matches.length === 0 ? (
        <div className="border-border mt-10 flex flex-col items-center rounded-[2rem] border-2 border-dashed px-6 py-12 text-center">
          <VennMark state="waiting" className="w-32" />
          <h2 className="font-display mt-5 text-3xl font-semibold">No matches yet</h2>
          <p className="text-muted-foreground mt-2 max-w-sm">Every great story starts with one like. Go find yours.</p>
          <Button asChild className="mt-5">
            <Link href="/discover">Start swiping</Link>
          </Button>
        </div>
      ) : null}

      {fresh.length > 0 ? (
        <section className="mt-6">
          <h2 className="text-muted-foreground mb-3 text-xs font-black tracking-widest uppercase">
            New matches · {fresh.length}
          </h2>
          <ul className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
            {fresh.map((m, i) => (
              <motion.li
                key={m.match_id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ ...springs.smooth, delay: i * 0.04 }}
                className="shrink-0"
              >
                <Link href={`/matches/${m.match_id}`} className="flex w-20 flex-col items-center gap-1.5">
                  <span className="bg-muted ring-primary ring-offset-background relative block size-20 overflow-hidden rounded-3xl ring-2 ring-offset-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={publicPhotoUrl(m.other.thumb_path) ?? ''}
                      alt=""
                      className="size-full object-cover"
                      style={
                        m.other.blur ? { backgroundImage: `url(${m.other.blur})`, backgroundSize: 'cover' } : undefined
                      }
                    />
                  </span>
                  <span className="w-full truncate text-center text-sm font-bold">
                    {m.other.name}
                    {m.other.verified ? <VerifiedBadge className="ml-0.5" /> : null}
                  </span>
                </Link>
              </motion.li>
            ))}
          </ul>
        </section>
      ) : null}

      {conversations.length > 0 ? (
        <section className="mt-6">
          <h2 className="text-muted-foreground mb-2 text-xs font-black tracking-widest uppercase">Conversations</h2>
          <ul className="flex flex-col">
            {conversations.map((m) => {
              const yourMove = !m.last_sender_is_me
              return (
                <li key={m.match_id}>
                  <Link
                    href={`/matches/${m.match_id}`}
                    className="hover:bg-foreground/5 flex items-center gap-3 rounded-2xl px-2 py-3 transition"
                  >
                    <span className="bg-muted relative size-14 shrink-0 overflow-hidden rounded-full">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={publicPhotoUrl(m.other.thumb_path) ?? ''} alt="" className="size-full object-cover" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className={cn('truncate text-base', m.unread_count ? 'font-black' : 'font-bold')}>
                          {m.other.name}
                          {m.other.verified ? <VerifiedBadge className="ml-1" /> : null}
                        </span>
                        <span className="text-muted-foreground shrink-0 text-xs font-semibold">
                          {m.last_message_at ? <RelativeTime date={m.last_message_at} /> : null}
                        </span>
                      </span>
                      <span className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            'truncate text-sm',
                            m.unread_count ? 'text-foreground font-bold' : 'text-muted-foreground',
                          )}
                        >
                          {m.last_sender_is_me ? 'You: ' : ''}
                          {m.preview}
                        </span>
                        {m.unread_count ? (
                          <span className="bg-primary text-primary-foreground shrink-0 rounded-full px-2 py-0.5 text-xs font-black">
                            {m.unread_count}
                          </span>
                        ) : yourMove ? (
                          <span className="bg-muted text-muted-foreground shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black tracking-wider uppercase">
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

      {/* After the first match: a gentle nudge to bring friends along. */}
      {matches.length > 0 ? <InvitePrompt variant="first-match" className="mt-8" /> : null}
    </div>
  )
}
