'use client'

import { Share, SquarePlus } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { LogoMark } from '@/components/brand/logo'
import { brand } from '@/config/brand'

const STEPS = [
  { icon: Share, text: 'Tap the Share button in your browser’s toolbar.' },
  { icon: SquarePlus, text: 'Scroll down and tap Add to Home Screen.' },
  { icon: null, text: 'Tap Add. That’s it.' },
] as const

/** iPhone and iPad have no install prompt, so we walk people through Share > Add to Home Screen. */
export function IosInstallSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <div className="flex items-center gap-3">
          <LogoMark className="size-12" />
          <div>
            <SheetTitle>Add {brand.name} to your Home Screen</SheetTitle>
            <SheetDescription>It opens full screen, one tap away, like any other app.</SheetDescription>
          </div>
        </div>
        <ol className="mt-6 grid gap-3">
          {STEPS.map(({ icon: Icon, text }, i) => (
            <li key={text} className="bg-muted flex items-center gap-3 rounded-2xl p-4">
              <span className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold">
                {i + 1}
              </span>
              <span className="flex-1 font-semibold">{text}</span>
              {Icon ? <Icon aria-hidden className="text-link size-5 shrink-0" /> : null}
            </li>
          ))}
        </ol>
        <Button size="lg" variant="muted" className="mt-6" onClick={() => onOpenChange(false)}>
          Got it
        </Button>
      </SheetContent>
    </Sheet>
  )
}
