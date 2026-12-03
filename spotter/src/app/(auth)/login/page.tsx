import type { Metadata } from 'next'
import { Suspense } from 'react'
import { LoginForm } from './login-form'
import { AuthShell } from '@/components/auth/auth-shell'
import { pageMetadata } from '@/lib/seo'
import { brand } from '@/config/brand'

export const metadata: Metadata = pageMetadata({
  title: 'Sign in',
  description: `Sign in to ${brand.name} with Google or a one-time email code.`,
  path: '/login',
})

export default function LoginPage() {
  return (
    <AuthShell headline={<>Welcome back.</>} sub="Your matches missed you. Probably.">
      <Suspense fallback={<div className="h-72" />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  )
}
