'use client'

import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { useBroadcastChannel } from '@/lib/client/realtime'
import { useCounts } from './counts-provider'
import { actionsCopy } from '@/config/brand'

export const MATCHES_CHANGED_EVENT = 'app:matches-changed'
export const NOTIFICATIONS_CHANGED_EVENT = 'app:notifications-changed'

/**
 * One private channel per member (user:{id}) for the whole app: keeps badges live and nudges with
 * in-app toasts when something happens outside the screen you're on.
 */
export function RealtimeListener() {
  const [userId, setUserId] = useState<string | null>(null)
  const { setCounts } = useCounts()
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    const supabase = getSupabaseBrowser()
    void supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null))
    return () => sub.subscription.unsubscribe()
  }, [])

  const refreshCounts = async () => {
    const { data } = await getSupabaseBrowser().rpc('get_unread_counts')
    const counts = (data ?? {}) as { notifications?: number; messages?: number; likes?: number }
    setCounts(() => ({
      notifications: counts.notifications ?? 0,
      messages: counts.messages ?? 0,
      likes: counts.likes ?? 0,
    }))
  }

  useBroadcastChannel(userId ? `user:${userId}` : null, {
    notification: (payload) => {
      void refreshCounts()
      window.dispatchEvent(new CustomEvent(NOTIFICATIONS_CHANGED_EVENT))
      if (payload.read) return
      const type = payload.type as string
      const matchId = payload.match_id as string | null
      if (type === 'message' && matchId && pathname !== `/matches/${matchId}`) {
        toast('New message', {
          description: 'Someone you matched with just texted you.',
          action: { label: 'Open', onClick: () => router.push(`/matches/${matchId}`) },
        })
      } else if (type === 'match' && matchId && !/^\/(discover|likes|u\/)/.test(pathname)) {
        // On swipe surfaces the full-screen celebration already covers it.
        toast.success(actionsCopy.match.title, {
          description: 'You have a new match.',
          action: { label: 'Say hi', onClick: () => router.push(`/matches/${matchId}`) },
        })
      } else if (type === 'superlike') {
        toast('Someone starred you', { action: { label: 'See who', onClick: () => router.push('/likes') } })
      } else if (type === 'verification') {
        // The broadcast carries no details: send them to the result.
        toast('Your verification was reviewed.', {
          action: { label: 'See result', onClick: () => router.push('/verify') },
        })
      } else if (type === 'photo_rejected') {
        toast.error("A photo didn't pass review.", {
          action: { label: 'Fix it', onClick: () => router.push('/profile/edit') },
        })
      }
    },
    match_updated: () => {
      void refreshCounts()
      window.dispatchEvent(new CustomEvent(MATCHES_CHANGED_EVENT))
    },
  })

  return null
}
