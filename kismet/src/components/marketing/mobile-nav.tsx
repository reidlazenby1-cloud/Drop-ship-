'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { brand } from '@/config/brand'

const LINKS = [
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#same-page', label: brand.signatureFeature },
  { href: '/#pricing', label: 'Pricing' },
  { href: '/safety', label: 'Safety' },
  { href: '/guides', label: 'Dating guides' },
  { href: '/#faq', label: 'FAQ' },
]

/** The site menu on phones: a bottom sheet, easy to reach with one thumb. */
export function MobileNav() {
  const [open, setOpen] = useState(false)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Menu" className="md:hidden">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <SheetDescription className="sr-only">Pages on the {brand.name} website</SheetDescription>
        <nav aria-label="Site menu">
          <ul className="divide-border divide-y">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setOpen(false)}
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
            <Link href="/signup" onClick={() => setOpen(false)}>
              Join free
            </Link>
          </Button>
          <Button asChild size="lg" variant="muted">
            <Link href="/login" onClick={() => setOpen(false)}>
              Sign in
            </Link>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
