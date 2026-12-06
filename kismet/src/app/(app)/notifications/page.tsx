import type { Metadata } from 'next'
import { Reveal } from '@/components/app/reveal'
import { createClient } from '@/lib/supabase/server'
import { requireMember } from '@/lib/auth/viewer'
import { NotificationCenter, type FeedItem } from '@/components/notifications/notification-center'

export const metadata: Metadata = { title: 'Notifications' }

export default function NotificationsPage() {
  return (
    <Reveal
      fallback={
        <div className="mx-auto max-w-2xl px-4 pt-4 lg:px-8 lg:pt-6">
          <h1 className="font-display text-4xl leading-none font-semibold">Notifications</h1>
          <div className="mt-6 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton h-16 rounded-2xl" />
            ))}
          </div>
        </div>
      }
    >
      <NotificationsLoader />
    </Reveal>
  )
}

async function NotificationsLoader() {
  await requireMember('/notifications')
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_notifications', { p_limit: 80 })
  if (error) throw error
  return <NotificationCenter initial={(data as unknown as FeedItem[]) ?? []} />
}
