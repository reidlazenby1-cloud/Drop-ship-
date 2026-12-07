import type { Metadata } from 'next'
import { AuthShell } from '@/components/auth/auth-shell'
import { SignupFlow } from './signup-flow'
import { MotionProvider } from '@/components/providers/motion-provider'
import { pageMetadata } from '@/lib/seo'
import { brand } from '@/config/brand'

export const metadata: Metadata = pageMetadata({
  title: `Join ${brand.name}`,
  description: `Create your ${brand.name} profile. ${brand.tagline} 18+ only.`,
  path: '/signup',
})

export default function SignupPage() {
  return (
    <AuthShell
      headline={<>Meet someone on your page.</>}
      sub="Two minutes to sign up. Your profile takes a few more, and it's worth it."
    >
      <MotionProvider>
        <SignupFlow />
      </MotionProvider>
    </AuthShell>
  )
}
