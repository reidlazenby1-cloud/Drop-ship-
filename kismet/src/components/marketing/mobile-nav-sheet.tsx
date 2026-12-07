'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { brand } from '@/config/brand'

const LINKS = [
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#same-page', label: brand.signatureFeature },
  { href: '/#pricing', label: 'Pricing' },
  { href: '/safety', label: 'Safety' },
  { href: '/guides', label: 'Dating guides' },
  { href: '/#faq', label: 'FAQ' },
]

/** The menu sheet itself. Loaded on first use, so the bottom-sheet code stays off first page loads. */
export function MobileNavSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const close = () => onOpenChange(false)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <SheetDescription className="sr-only">Pages on the {brand.name} website</SheetDescription>
        <nav aria-label="Site menu">
          <ul className="divide-border divide-y">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={close}
                  className="flex items-center justify-between py-4 text-lg font-bold"
                >
                  {link.label}
                  <ArrowRight aria-hidden className="text-muted-foreground size-5" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-6 grid gap-2">
          <Button asChild size="lg">
            <Link href="/signup" onClick={close}>
              Join free
            </Link>
          </Button>
          <Button asChild size="lg" variant="muted">
            <Link href="/login" onClick={close}>
              Sign in
            </Link>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
