import * as React from 'react'
import { Slot } from 'radix-ui'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'relative inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap font-semibold transition-[transform,background-color,color,box-shadow,opacity] duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  {
    variants: {
      variant: {
        primary:
          'bg-primary text-primary-foreground shadow-[0_1px_0_rgb(255_255_255/0.25)_inset,0_8px_24px_-10px_rgb(225_29_82/0.55)] hover:bg-brand-700',
        secondary: 'bg-secondary text-secondary-foreground hover:opacity-90',
        outline:
          'border-2 border-foreground/15 bg-transparent text-foreground hover:border-foreground/40 hover:bg-foreground/5',
        ghost: 'bg-transparent text-foreground hover:bg-foreground/8',
        muted: 'bg-muted text-foreground hover:bg-foreground/10',
        destructive: 'bg-destructive text-destructive-foreground hover:opacity-90',
        link: 'h-auto rounded-none px-0 text-link underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-9 rounded-full px-4 text-sm [&_svg]:size-4',
        md: 'h-11 rounded-full px-5 text-[15px] [&_svg]:size-[18px]',
        lg: 'h-13 rounded-full px-7 text-base [&_svg]:size-5',
        xl: 'h-15 rounded-full px-8 text-lg [&_svg]:size-5',
        icon: 'size-11 rounded-full [&_svg]:size-5',
        'icon-sm': 'size-9 rounded-full [&_svg]:size-4',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean
  loading?: boolean
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button'
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={asChild ? undefined : disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading ? <Spinner className="size-4" /> : null}
          {children}
        </>
      )}
    </Comp>
  )
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cn('animate-spin', className)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export { buttonVariants }
