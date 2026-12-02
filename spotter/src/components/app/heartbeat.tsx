'use client'

import { useEffect } from 'react'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { fire } from '@/lib/client/fire'

/** Marks the member active (DAU + "active today") on load and every 5 minutes while visible. */
export function ActivityHeartbeat() {
  useEffect(() => {
    const supabase = getSupabaseBrowser()
    const ping = () => {
      if (document.visibilityState === 'visible') fire(supabase.rpc('touch_activity'))
    }
    ping()
    const interval = setInterval(ping, 5 * 60 * 1000)
    document.addEventListener('visibilitychange', ping)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', ping)
    }
  }, [])
  return null
}
