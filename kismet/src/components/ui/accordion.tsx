'use client'

import * as React from 'react'
import { Accordion as Primitive } from 'radix-ui'
import { Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

export const Accordion = Primitive.Root

export function AccordionItem({ className, ...props }: React.ComponentProps<typeof Primitive.Item>) {
  return <Primitive.Item className={cn('border-border border-b', className)} {...props} />
}

export function AccordionTrigger({ className, children, ...props }: React.ComponentProps<typeof Primitive.Trigger>) {
  return (
    <Primitive.Header className="flex">
      <Primitive.Trigger
        className={cn(
          'group hover:text-link flex flex-1 items-center justify-between gap-4 py-5 text-left text-lg font-bold transition-colors [&[data-state=open]>svg]:rotate-45',
          className,
        )}
        {...props}
      >
        {children}
        <Plus className="size-5 shrink-0 transition-transform duration-200" aria-hidden />
      </Primitive.Trigger>
    </Primitive.Header>
  )
}

export function AccordionContent({ className, children, ...props }: React.ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Content
      className="text-muted-foreground data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down overflow-hidden"
      {...props}
    >
      <div className={cn('pb-5 text-base leading-relaxed', className)}>{children}</div>
    </Primitive.Content>
  )
}
