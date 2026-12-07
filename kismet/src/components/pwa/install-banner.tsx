'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LogoMark } from '@/components/brand/logo'
import { brand } from '@/config/brand'
import { IosInstallSheet } from './ios-install-sheet'
import { promptInstall, snoozeInstall, useInstallSnoozed, useInstallState } from './install'
import { springs } from '@/lib/motion'

/**
 * Offered on the screens people come back to (likes, matches, notifications, profile), never on top of the swipe
 * deck, a chat or onboarding. Dismissing it snoozes it for three weeks; Settings always has an install row.
 */
const SHOW_ON = /^\/(likes|matches|notifications|profile)\/?$/

export function InstallBanner() {
  const pathname = usePathname()
  const state = useInstallState()
  const snoozed = useInstallSnoozed()
  const [howTo, setHowTo] = useState(false)
  const visible = SHOW_ON.test(pathname) && !snoozed && (state === 'available' || state === 'ios')

  return (
    <>
      <AnimatePresence>
        {visible ? (
          <motion.aside
            aria-label={`Install ${brand.name}`}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ ...springs.sheet, delay: 0.6 }}
            className="border-border bg-popover text-popover-foreground fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-30 mx-auto flex max-w-md items-center gap-3 rounded-3xl border p-3 pr-2 shadow-2xl lg:inset-x-auto lg:right-6 lg:bottom-6 lg:w-96"
          >
            <LogoMark className="size-11 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-bold">Get the {brand.name} app</p>
              <p className="text-muted-foreground text-sm leading-snug">Full screen, one tap from your home screen.</p>
            </div>
            <Button
              size="sm"
              onClick={() => {
                if (state === 'ios') setHowTo(true)
                else void promptInstall()
              }}
            >
              {state === 'ios' ? 'How' : 'Install'}
            </Button>
            <Button size="icon-sm" variant="ghost" aria-label="Not now" onClick={snoozeInstall}>
              <X />
            </Button>
          </motion.aside>
        ) : null}
      </AnimatePresence>
      <IosInstallSheet open={howTo} onOpenChange={setHowTo} />
    </>
  )
}
