import type { Metadata } from 'next'
import Link from 'next/link'
import { DocPage, DraftNotice, Section } from '@/components/marketing/legal'
import { LEGAL_UPDATED } from '@/config/legal'
import { brand } from '@/config/brand'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Privacy Policy',
  description: `What ${brand.name} collects, why, who we share it with, and the choices you have.`,
  path: '/privacy',
})

export default function PrivacyPage() {
  const name = brand.name
  return (
    <DocPage
      eyebrow={`Last updated ${LEGAL_UPDATED}`}
      title="Privacy Policy"
      intro="Short version: we collect what it takes to match you and keep you safe, we never sell your data, your exact location never leaves your phone, and you can export or delete everything anytime."
    >
      <DraftNotice />

      <Section title="What we collect">
        <ul>
          <li>
            <strong>Account:</strong> your email address (or Google account email and first name) and your date of
            birth.
          </li>
          <li>
            <strong>Profile:</strong> first name, gender and who you want to see, photos, prompt answers, interests,
            height and job if you add them, and what you’re looking for (for example long-term or short-term).
          </li>
          <li>
            <strong>Verification selfie (optional):</strong> if you choose to get verified, you take a selfie copying a
            pose. A member of our review team compares it with your profile photos by eye; we don’t run facial
            recognition or create a face template. The selfie is never shown on your profile and is deleted as soon as
            it’s reviewed. We keep only the outcome (verified or not, and when).
          </li>
          <li>
            <strong>Optional lifestyle details:</strong> whether you want children, and how often you drink and smoke.
            You choose whether to share these, they’re shown on your profile and used only for matching, and you can
            remove them anytime in Edit profile. Some of what you share, like who you want to date, can reveal sensitive
            information such as your sexual orientation; we use it only to run {name} and never sell it.
          </li>
          <li>
            <strong>Location:</strong> the city you choose. If you tap “Use my location”, your device shares approximate
            coordinates (rounded to about 1 km) once so we can find the nearest city; we store only that city, never
            coordinates.
          </li>
          <li>
            <strong>Activity:</strong> likes, passes, matches, messages, reactions, reports and blocks, and when you
            were last active.
          </li>
          <li>
            <strong>Purchases:</strong> subscription status, plan and dates. Card details are handled by Stripe and
            never reach our servers.
          </li>
          <li>
            <strong>Device and logs:</strong> IP address, browser and device type, used for security, abuse prevention
            and rate limiting.
          </li>
        </ul>
        <p>Photos are re-encoded on upload, which removes embedded metadata such as GPS location and camera details.</p>
      </Section>

      <Section title="Sensitive information">
        <p>
          Your gender, who you want to see, and your photos can reveal information about your sex life, sexual
          orientation or other sensitive characteristics. We use this information only to provide the Service (showing
          you to compatible members and compatible members to you), and you choose what to share. By adding it to your
          profile you consent to this use; you can change or remove it at any time.
        </p>
      </Section>

      <Section title="How we use it">
        <ul>
          <li>To run your account and show your profile to compatible members.</li>
          <li>
            To calculate compatibility ({brand.signatureFeature}: what you’re looking for, lifestyle, shared interests
            and prompts) and rank who you see.
          </li>
          <li>To deliver messages and notifications, including email notifications you can turn off anytime.</li>
          <li>
            To keep the community safe: photo review, filtering openers, investigating reports, preventing spam and
            fraud.
          </li>
          <li>To process subscriptions and comply with legal obligations.</li>
          <li>To understand aggregate usage (for example daily active members) and improve the product.</li>
        </ul>
        <p>We do not sell or rent your personal information, and we don’t use it for third-party advertising.</p>
      </Section>

      <Section title="What other members see">
        <p>
          Your first name, age (never your birthday), approved photos, prompts, interests, what you’re looking for, the
          lifestyle details you chose to share, city, and an approximate, rounded distance between your city and theirs.
          Members never see your email, exact location or date of birth. Free members can’t see who liked them; a star
          (super like) is shown to the person you send it to.
        </p>
      </Section>

      <Section title="Who we share it with">
        <p>Service providers who process data on our behalf under contract, only to operate {name}:</p>
        <ul>
          <li>Supabase (database, authentication, file storage, realtime messaging)</li>
          <li>Vercel (website and app hosting)</li>
          <li>Stripe (payments and subscription billing)</li>
          <li>Resend (transactional email)</li>
          <li>Google (only if you choose Sign in with Google)</li>
        </ul>
        <p>
          We may also disclose information when required by law, to respond to valid legal process, to protect the
          safety of members or the public, or as part of a merger or acquisition (with notice to you).
        </p>
      </Section>

      <Section title="How long we keep it">
        <p>
          We keep your information while your account is active. When you delete your account we delete your profile,
          photos, matches and messages from our live systems right away; backups roll off within 30 days. We keep
          limited records longer where needed for safety or legal reasons, for example a one-way hash of the email of an
          account banned for serious violations so it can’t re-register, and records of reports and enforcement actions.
        </p>
      </Section>

      <Section title="Your choices and rights">
        <ul>
          <li>
            <strong>Access and portability:</strong> download your data anytime in Settings → Download my data.
          </li>
          <li>
            <strong>Correction:</strong> edit your profile anytime. Contact support to correct your date of birth.
          </li>
          <li>
            <strong>Deletion:</strong> Settings → Delete account removes your account and content permanently.
          </li>
          <li>
            <strong>Email:</strong> turn match and message emails off in Settings or with one click from any email.
          </li>
        </ul>
        <p>
          Depending on where you live (for example California under the CCPA/CPRA, or the EU/UK under the GDPR) you may
          have additional rights, including to know, correct, delete, limit the use of sensitive information, object to
          or restrict processing, and lodge a complaint with a regulator. We don’t discriminate against you for
          exercising them. To make a request, email <a href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a>.
        </p>
      </Section>

      <Section title="Security">
        <p>
          Data is encrypted in transit and at rest. Access is restricted by row-level security so members can only read
          what they are allowed to see, and staff access is limited and logged. No system is perfectly secure; tell us
          right away at <a href={`mailto:${brand.safetyEmail}`}>{brand.safetyEmail}</a> if you think your account was
          compromised.
        </p>
      </Section>

      <Section title="Children">
        <p>{name} is strictly for adults 18 and over. We delete accounts we believe belong to anyone under 18.</p>
      </Section>

      <Section title="International users">
        <p>
          We are based in the United States and process data there. If you use {name} from elsewhere, your information
          is transferred to the US under appropriate safeguards. [Counsel to confirm transfer mechanisms before
          launching outside the US.]
        </p>
      </Section>

      <Section title="Changes and contact">
        <p>
          We’ll notify you in the app or by email before material changes take effect. Questions or requests:{' '}
          <a href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a>. City data © GeoNames, licensed CC BY 4.0.
          See also our <Link href="/terms">Terms of Service</Link>.
        </p>
      </Section>
    </DocPage>
  )
}
