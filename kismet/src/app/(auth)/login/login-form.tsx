'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { GoogleButton } from '@/components/auth/google-button'
import { OtpForm } from '@/components/auth/otp-form'
import { OrDivider } from '@/components/auth/auth-shell'
import { safeNextClient } from '@/lib/navigation'
import { publicEnv } from '@/lib/env'
import { brand } from '@/config/brand'

const ERRORS: Record<string, string> = {
  link: 'That sign-in link expired or was already used. Sign in again.',
  oauth: 'Google sign-in was cancelled or failed. Try again.',
  closed: 'This account is closed.',
}

export function LoginForm() {
  const params = useSearchParams()
  const next = safeNextClient(params.get('next'), '/discover')
  const error = params.get('error')
  return (
    <div>
      {error && ERRORS[error] ? (
        <p role="alert" className="bg-destructive/10 text-destructive mb-5 rounded-2xl p-4 text-sm font-medium">
          {ERRORS[error]}
        </p>
      ) : null}
      {publicEnv.googleSignIn ? (
        <>
          <GoogleButton next={next} />
          <OrDivider />
        </>
      ) : null}
      <OtpForm intent="login" next={next} />
      <p className="text-muted-foreground mt-8 text-center text-sm">
        New here?{' '}
        <Link href="/signup" className="text-link font-bold hover:underline">
          Join {brand.name}
        </Link>
      </p>
    </div>
  )
}
