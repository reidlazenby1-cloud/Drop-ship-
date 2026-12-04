'use client'

import { useEffect, useRef } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { getSupabaseBrowser } from '@/lib/supabase/client'

type Handlers = Record<string, (payload: Record<string, unknown>) => void>

/**
 * Subscribes to a private broadcast channel (authorized by RLS on realtime.messages) for as long as
 * the component is mounted. Handlers can change between renders without resubscribing.
 */
export function useBroadcastChannel(
  topic: string | null,
  handlers: Handlers,
  options?: {
    presenceKey?: string
    onPresence?: (keys: string[]) => void
    onReady?: (channel: RealtimeChannel) => void
  },
) {
  const handlersRef = useRef(handlers)
  const optionsRef = useRef(options)
  useEffect(() => {
    handlersRef.current = handlers
    optionsRef.current = options
  })

  useEffect(() => {
    if (!topic) return
    const supabase = getSupabaseBrowser()
    let channel: RealtimeChannel | null = null
    let cancelled = false

    void (async () => {
      await supabase.realtime.setAuth()
      if (cancelled) return
      const presenceKey = optionsRef.current?.presenceKey
      channel = supabase.channel(topic, {
        config: {
          private: true,
          broadcast: { self: false },
          presence: presenceKey ? { key: presenceKey, enabled: true } : undefined,
        },
      })
      const events = Object.keys(handlersRef.current)
      for (const event of events) {
        channel.on('broadcast', { event }, (message) => {
          handlersRef.current[event]?.((message.payload ?? {}) as Record<string, unknown>)
        })
      }
      if (presenceKey) {
        channel.on('presence', { event: 'sync' }, () => {
          const state = channel?.presenceState() ?? {}
          optionsRef.current?.onPresence?.(Object.keys(state))
        })
      }
      channel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED' && channel) {
          if (presenceKey) await channel.track({ online_at: new Date().toISOString() })
          optionsRef.current?.onReady?.(channel)
        }
      })
    })()

    return () => {
      cancelled = true
      if (channel) void supabase.removeChannel(channel)
    }
  }, [topic])
}
