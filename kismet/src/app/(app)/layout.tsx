import { Suspense } from 'react'
import { SideNav, SideNavFallback, TabBar, TabBarFallback } from '@/components/app/nav'
import { CountsProvider, CountsSync } from '@/components/app/counts-provider'
import { MotionProvider } from '@/components/providers/motion-provider'
import { ActivityHeartbeat } from '@/components/app/heartbeat'
import { RealtimeListener } from '@/components/app/realtime-listener'
import { InstallBanner } from '@/components/pwa/install-banner'
import { PushSync } from '@/components/notifications/push-prompt'
import { createClient } from '@/lib/supabase/server'
import { getUnreadCounts } from '@/lib/data/app'

/**
 * App chrome is static (prerendered into the shell); unread badges stream in separately so they
 * never hold up the page.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <MotionProvider>
      <CountsProvider initial={{ notifications: 0, messages: 0, likes: 0 }}>
        {/* Keyboard users skip the side navigation (desktop) straight to the screen. */}
        <a
          href="#main"
          className="focus:bg-primary focus:text-primary-foreground sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        <div className="flex min-h-dvh">
          <Suspense fallback={<SideNavFallback />}>
            <SideNav />
          </Suspense>
          <main id="main" className="min-w-0 flex-1 pb-[calc(env(safe-area-inset-bottom)+4.5rem)] lg:pb-0">
            {children}
          </main>
        </div>
        <Suspense fallback={<TabBarFallback />}>
          <TabBar />
        </Suspense>
        <ActivityHeartbeat />
        <PushSync />
        <Suspense fallback={null}>
          <RealtimeListener />
        </Suspense>
        <Suspense fallback={null}>
          <CountsLoader />
        </Suspense>
        <Suspense fallback={null}>
          <InstallBanner />
        </Suspense>
      </CountsProvider>
    </MotionProvider>
  )
}

async function CountsLoader() {
  const supabase = await createClient()
  const counts = await getUnreadCounts(supabase)
  return <CountsSync counts={counts} />
}
