import type { Metadata } from 'next'
import Link from 'next/link'
import { Logo } from '@/components/brand/logo'
import { Button } from '@/components/ui/button'
import { brand } from '@/config/brand'

export const metadata: Metadata = {
  title: 'Page not found',
}

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-6 py-10">
      <Link href="/" aria-label={`${brand.name} home`} className="self-start">
        <Logo />
      </Link>
      <div className="flex flex-1 flex-col justify-center">
        <p className="text-brand-600 dark:text-brand-400 text-sm font-semibold tracking-widest">404</p>
        <h1 className="font-display mt-3 text-5xl leading-[1.02] font-semibold text-balance">
          Not every link is <span className="text-brand-600 dark:text-brand-400">meant to be.</span>
        </h1>
        <p className="text-muted-foreground mt-6 text-lg text-pretty">
          This page doesn’t exist or has moved. Let’s get you somewhere better.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/">Back to home</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/guides">Read the dating guides</Link>
          </Button>
        </div>
      </div>
    </main>
  )
}
