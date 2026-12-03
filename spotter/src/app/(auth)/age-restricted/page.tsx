import type { Metadata } from 'next'
import Link from 'next/link'
import { Logo } from '@/components/brand/logo'
import { Button } from '@/components/ui/button'
import { brand } from '@/config/brand'

export const metadata: Metadata = {
  title: '18+ only',
  robots: { index: false },
}

export default function AgeRestrictedPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-6 py-10">
      <Link href="/">
        <Logo />
      </Link>
      <div className="flex flex-1 flex-col justify-center">
        <h1 className="font-display text-5xl leading-[1.02] font-semibold">
          18+ <span className="text-brand-600 dark:text-brand-400">only.</span>
        </h1>
        <p className="text-muted-foreground mt-6 text-lg">
          {brand.name} is for adults. We can&apos;t create an account for anyone under 18, no exceptions. We&apos;ll be
          here when you&apos;re 18.
        </p>
        <p className="text-muted-foreground mt-4 text-sm">
          If you entered your birthday by mistake, you can try again in 24 hours.
        </p>
        <div className="mt-10">
          <Button asChild variant="outline" size="lg">
            <Link href="/">Back to home</Link>
          </Button>
        </div>
      </div>
    </main>
  )
}
