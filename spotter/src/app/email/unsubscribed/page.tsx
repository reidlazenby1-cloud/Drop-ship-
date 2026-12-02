import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { Logo } from '@/components/brand/logo'
import { Button } from '@/components/ui/button'
import { UnsubscribedMessage } from './message'

export const metadata: Metadata = { title: 'Email preferences', robots: { index: false } }

export default function UnsubscribedPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-6 py-10">
      <Link href="/">
        <Logo />
      </Link>
      <div className="flex flex-1 flex-col justify-center">
        <Suspense fallback={<h1 className="font-display text-6xl font-black uppercase">Email preferences</h1>}>
          <UnsubscribedMessage />
        </Suspense>
        <div className="mt-8 flex gap-3">
          <Button asChild>
            <Link href="/settings">Manage all email settings</Link>
          </Button>
        </div>
      </div>
    </main>
  )
}
