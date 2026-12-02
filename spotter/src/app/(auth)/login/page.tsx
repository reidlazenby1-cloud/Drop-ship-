import type { Metadata } from 'next'
import { Suspense } from 'react'
import { LoginForm } from './login-form'
import { AuthShell } from '@/components/auth/auth-shell'

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to Spotter with Google or a one-time email code.',
}

export default function LoginPage() {
  return (
    <AuthShell headline={<>Welcome back.</>} sub="Your matches missed you. Probably.">
      <Suspense fallback={<div className="h-72" />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  )
}
