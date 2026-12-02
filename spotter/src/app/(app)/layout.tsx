import { Suspense } from 'react'
import { SideNav, TabBar } from '@/components/app/nav'
import { CountsProvider, CountsSync } from '@/components/app/counts-provider'
import { ActivityHeartbeat } from '@/components/app/heartbeat'
import { createClient } from '@/lib/supabase/server'
import { getUnreadCounts } from '@/lib/data/app'

/**
 * App chrome is static (prerendered into the shell); unread badges stream in separately so they
 * never hold up the page.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <CountsProvider initial={{ notifications: 0, messages: 0, likes: 0 }}>
      <div className="flex min-h-dvh">
        <SideNav />
        <div className="min-w-0 flex-1 pb-[calc(env(safe-area-inset-bottom)+4.5rem)] lg:pb-0">{children}</div>
      </div>
      <TabBar />
      <ActivityHeartbeat />
      <Suspense fallback={null}>
        <CountsLoader />
      </Suspense>
    </CountsProvider>
  )
}

async function CountsLoader() {
  const supabase = await createClient()
  const counts = await getUnreadCounts(supabase)
  return <CountsSync counts={counts} />
}
