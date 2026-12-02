import Link from 'next/link'
import { Logo } from '@/components/brand/logo'
import { Button } from '@/components/ui/button'
import { brand } from '@/config/brand'

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col px-6 py-8">
      <Logo />
      <div className="flex flex-1 flex-col justify-center">
        <h1 className="font-display text-7xl leading-[0.85] font-black uppercase">{brand.tagline}</h1>
        <p className="text-muted-foreground mt-4 max-w-xl text-lg">{brand.description}</p>
        <div className="mt-8 flex gap-3">
          <Button asChild size="lg">
            <Link href="/signup">Get spotted</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      </div>
    </main>
  )
}
