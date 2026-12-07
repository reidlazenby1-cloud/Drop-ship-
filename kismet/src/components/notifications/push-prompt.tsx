'use client'

import { useEffect, useState } from 'react'
import { BellRing, X } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { IosInstallSheet } from '@/components/pwa/ios-install-sheet'
import { syncPushSubscription, usePushState } from '@/lib/client/push'
import { useCounts } from '@/components/app/counts-provider'

const DISMISS_KEY = 'kismet:push-prompt-dismissed'
const DISMISS_DAYS = 14

/**
 * Keeps this device's push subscription attached to the signed-in member, and mirrors unread counts
 * on the home-screen icon badge (installed app only; a no-op elsewhere).
 */
export function PushSync() {
  const { notifications } = useCounts()

  useEffect(() => {
    void syncPushSubscription().catch(() => undefined)
  }, [])

  useEffect(() => {
    const nav = navigator as Navigator & {
      setAppBadge?: (n?: number) => Promise<void>
      clearAppBadge?: () => Promise<void>
    }
    if (!nav.setAppBadge) return
    const update = notifications > 0 ? nav.setAppBadge(Math.min(notifications, 99)) : nav.clearAppBadge?.()
    void update?.catch(() => undefined)
  }, [notifications])

  return null
}

function dismissedRecently() {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY) ?? 0)
    return Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000
  } catch {
    return false
  }
}

/**
 * The soft ask: explains what we'll send before the browser's one-shot permission prompt. Shown only
 * while the browser hasn't been asked yet (or on iPhone before installing), and snoozed for 14 days
 * after "Not now".
 */
export function PushPrompt({ className }: { className?: string }) {
  const push = usePushState()
  const [hidden, setHidden] = useState(true)
  const [howTo, setHowTo] = useState(false)

  useEffect(() => {
    if (push.state === 'loading') return
    const askable =
      (push.state === 'off' && typeof Notification !== 'undefined' && Notification.permission === 'default') ||
      push.state === 'needs-install'
    // Reading localStorage and browser permission has to wait for the client.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHidden(!askable || dismissedRecently())
  }, [push.state])

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()))
    } catch {
      // Private mode: it'll just show again next time.
    }
    setHidden(true)
  }

  const install = push.state === 'needs-install'

  return (
    <>
      <AnimatePresence initial={false}>
        {!hidden ? (
          <motion.aside
            key="push-prompt"
            initial={{ opacity: 0, y: -8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -8, height: 0 }}
            transition={{ type: 'spring', visualDuration: 0.35, bounce: 0.15 }}
            className={className}
          >
            <div className="border-brand-500/25 from-brand-500/12 via-brand-500/5 relative overflow-hidden rounded-3xl border bg-gradient-to-br to-transparent p-4 pr-10">
              <button
                type="button"
                onClick={dismiss}
                aria-label="Not now"
                className="text-muted-foreground hover:text-foreground absolute top-3 right-3 rounded-full p-1 transition"
              >
                <X className="size-4" />
              </button>
              <div className="flex items-start gap-3">
                <span className="bg-primary text-primary-foreground shadow-glow flex size-10 shrink-0 items-center justify-center rounded-2xl">
                  <BellRing className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-bold">Never miss a reply</p>
                  <p className="text-muted-foreground mt-0.5 text-sm">
                    {install
                      ? 'On iPhone, notifications work once Kismet is on your Home Screen. It takes ten seconds.'
                      : 'Get a heads-up when you match or someone writes. You choose what we send in Settings.'}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      loading={push.busy}
                      onClick={async () => {
                        if (install) {
                          setHowTo(true)
                          return
                        }
                        try {
                          const next = await push.enable()
                          if (next === 'on') toast.success('Notifications are on.')
                          else if (next === 'blocked')
                            toast.error('Notifications are blocked in your browser settings.')
                          setHidden(true)
                        } catch {
                          toast.error('Couldn’t turn on notifications. Try again in a moment.')
                        }
                      }}
                    >
                      {install ? 'Show me how' : 'Turn on'}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={dismiss}>
                      Not now
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>
      {install ? <IosInstallSheet open={howTo} onOpenChange={setHowTo} /> : null}
    </>
  )
}
