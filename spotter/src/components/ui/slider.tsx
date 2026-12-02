'use client'

import * as React from 'react'
import { Slider as Primitive } from 'radix-ui'
import { cn } from '@/lib/utils'

export function Slider({ className, ...props }: React.ComponentProps<typeof Primitive.Root>) {
  const thumbs = (props.value ?? props.defaultValue ?? [0]).length
  return (
    <Primitive.Root
      className={cn('relative flex w-full touch-none items-center py-2 select-none', className)}
      {...props}
    >
      <Primitive.Track className="bg-foreground/12 relative h-2 w-full grow overflow-hidden rounded-full">
        <Primitive.Range className="bg-primary absolute h-full" />
      </Primitive.Track>
      {Array.from({ length: thumbs }).map((_, i) => (
        <Primitive.Thumb
          key={i}
          className="border-primary bg-background block size-7 rounded-full border-4 shadow-lg transition-transform focus-visible:scale-110 focus-visible:outline-none active:scale-110"
        />
      ))}
    </Primitive.Root>
  )
}
