'use client'

import { Toaster as Sonner } from 'sonner'
import { useTheme } from 'next-themes'

export function Toaster() {
  const { resolvedTheme } = useTheme()
  return (
    <Sonner
      theme={resolvedTheme === 'light' ? 'light' : 'dark'}
      position="top-center"
      offset={16}
      toastOptions={{
        classNames: {
          toast: 'rounded-2xl! border! border-border! bg-popover! text-popover-foreground! font-sans! shadow-xl!',
          description: 'text-muted-foreground!',
          actionButton: 'bg-primary! text-primary-foreground! rounded-full! font-semibold!',
        },
      }}
    />
  )
}
