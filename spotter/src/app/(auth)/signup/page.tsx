import type { Metadata } from 'next'
import { AuthShell } from '@/components/auth/auth-shell'
import { SignupFlow } from './signup-flow'

export const metadata: Metadata = {
  title: 'Join Spotter',
  description: 'Create your Spotter profile. Dating for people who lift. 18+ only.',
}

export default function SignupPage() {
  return (
    <AuthShell
      headline={<>Get spotted.</>}
      sub="Two minutes to sign up. Your profile takes a few more, and it's worth it."
    >
      <SignupFlow />
    </AuthShell>
  )
}
