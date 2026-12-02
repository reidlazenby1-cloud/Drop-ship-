'use client'

import * as React from 'react'
import { Drawer } from 'vaul'
import { cn } from '@/lib/utils'

/** Mobile-first bottom sheet (vaul): drag to dismiss, snaps, respects safe areas. */
export const Sheet = Drawer.Root
export const SheetTrigger = Drawer.Trigger
export const SheetClose = Drawer.Close

export function SheetContent({ className, children, ...props }: React.ComponentProps<typeof Drawer.Content>) {
  return (
    <Drawer.Portal>
      <Drawer.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]" />
      <Drawer.Content
        className={cn(
          'border-border bg-popover text-popover-foreground fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-[2rem] border border-b-0 outline-none',
          className,
        )}
        {...props}
      >
        <div aria-hidden className="bg-foreground/20 mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full" />
        <div className="safe-bottom flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pt-3 pb-4">{children}</div>
      </Drawer.Content>
    </Drawer.Portal>
  )
}

export function SheetTitle({ className, ...props }: React.ComponentProps<typeof Drawer.Title>) {
  return <Drawer.Title className={cn('font-display text-2xl font-extrabold uppercase', className)} {...props} />
}

export function SheetDescription({ className, ...props }: React.ComponentProps<typeof Drawer.Description>) {
  return <Drawer.Description className={cn('text-muted-foreground text-sm', className)} {...props} />
}
