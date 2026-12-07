import type { Metadata } from 'next'
import Link from 'next/link'
import { DocPage, DraftNotice, Section } from '@/components/marketing/legal'
import { LEGAL_UPDATED } from '@/config/legal'
import { brand, SITE_URL } from '@/config/brand'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Terms of Service',
  description: `The terms that govern your use of ${brand.name}: who can join, your account, subscriptions and billing, community rules and how disputes work.`,
  path: '/terms',
})

export default function TermsPage() {
  const name = brand.name
  const entity = brand.legalEntity
  return (
    <DocPage eyebrow={`Last updated ${LEGAL_UPDATED}`} title="Terms of Service">
      <DraftNotice />

      <Section title="1. Agreement">
        <p>
          These Terms are a contract between you and {entity} (“{name}”, “we”, “us”) for your use of the {name} website
          and apps at {SITE_URL} (the “Service”). By creating an account you agree to these Terms, our{' '}
          <Link href="/privacy">Privacy Policy</Link> and our <Link href="/guidelines">Community Guidelines</Link>. If
          you don’t agree, don’t use the Service.
        </p>
      </Section>

      <Section title="2. Eligibility">
        <ul>
          <li>You must be at least 18 years old (or the age of majority where you live, if higher).</li>
          <li>
            You must not be prohibited from using the Service under applicable law, and must not have been removed from{' '}
            {name} before.
          </li>
          <li>
            You must not have been convicted of, or plead no contest to, a felony or any crime involving violence or a
            sexual offense, and must not be required to register as a sex offender.
          </li>
          <li>You may hold only one account.</li>
        </ul>
      </Section>

      <Section title="3. Safety disclosure">
        <p>
          <strong>
            {name} does not conduct criminal background checks or government ID verification on its members, and does
            not inquire into the backgrounds of its members. Optional photo verification only indicates that a member
            resembled their profile photos when they verified.
          </strong>{' '}
          You are solely responsible for your interactions with other members, online and in person. Please read our{' '}
          <Link href="/safety">Safety center</Link> before meeting anyone.
        </p>
      </Section>

      <Section title="4. Your account">
        <p>
          You sign in with Google or a one-time code sent to your email. Keep access to that email secure; you are
          responsible for activity on your account. Your date of birth is set once and can only be corrected by support.
          You can pause or delete your account at any time in Settings.
        </p>
      </Section>

      <Section title="5. Your content">
        <p>
          You own the photos, prompt answers, messages and other content you post (“Your Content”). You grant {name} a
          worldwide, non-exclusive, royalty-free license to host, store, reproduce, modify (for example resize or crop),
          display and distribute Your Content solely to operate, improve and promote the Service. This license ends when
          you delete the content or your account, except for copies retained as described in the Privacy Policy or
          required by law. You confirm you have the rights to everything you post and that it follows the Community
          Guidelines.
        </p>
        <p>
          We review photos before they are shown to other members and may remove any content or account that we believe
          violates these Terms or the Community Guidelines, or harms members or the Service.
        </p>
      </Section>

      <Section title="6. Rules of conduct">
        <p>
          You agree not to: harass, threaten, defame or harm anyone; post anything illegal, sexually explicit, hateful
          or violent; solicit money or advertise; impersonate anyone; use bots, scrapers or automation; attempt to
          access accounts or data that aren’t yours; reverse engineer or interfere with the Service; or use the Service
          for any commercial purpose without our written permission.
        </p>
      </Section>

      <Section title="7. Subscriptions and purchases">
        <ul>
          <li>
            {brand.premiumName} and {brand.selectName} are optional, auto-renewing subscriptions billed through our
            payment processor, Stripe. Prices, billing period and taxes are shown before you pay.
          </li>
          <li>
            If you switch between plans or memberships, the change takes effect right away and Stripe shows the prorated
            charge or credit before you confirm.
          </li>
          <li>
            <strong>Your subscription renews automatically</strong> at the end of each billing period at the
            then-current price until you cancel. You can cancel anytime in Settings → Manage; cancellation takes effect
            at the end of the current period and you keep premium features until then.
          </li>
          <li>
            Except where required by law, payments are non-refundable and there are no refunds or credits for partially
            used periods. Some jurisdictions give you the right to cancel within a few days of purchase for a refund;
            where that applies, we honor it.
          </li>
          <li>We may change prices with advance notice; changes apply from your next renewal.</li>
          <li>Daily and weekly allowances (likes, stars, included boosts) have no cash value and don’t carry over.</li>
          <li>
            Star and boost packs are one-time purchases of a limited license to use those features. They don’t expire
            while your account is open, have no cash value, can’t be transferred, and are lost if your account is
            deleted or terminated. If a pack purchase is refunded, any unused stars or boosts from it are removed.
          </li>
        </ul>
      </Section>

      <Section title="8. Termination">
        <p>
          You can stop using {name} and delete your account at any time. We may suspend or terminate your account if you
          violate these Terms or the Community Guidelines, if required by law, or to protect members. If we terminate
          your account for a violation, you are not entitled to a refund of subscription fees.
        </p>
      </Section>

      <Section title="9. Disclaimers">
        <p>
          The Service is provided “as is” and “as available”. To the fullest extent permitted by law, {name} disclaims
          all warranties, express or implied, including merchantability, fitness for a particular purpose and
          non-infringement. We don’t guarantee matches, dates or relationships, and we are not responsible for the
          conduct of any member, online or offline.
        </p>
      </Section>

      <Section title="10. Limitation of liability">
        <p>
          To the fullest extent permitted by law, {name} will not be liable for any indirect, incidental, special,
          consequential or punitive damages, or any loss of data, use or goodwill, arising from your use of the Service
          or interactions with other members. Our total liability for any claim is limited to the greater of the amount
          you paid us in the 12 months before the claim or US $100. Some jurisdictions don’t allow these limits, so they
          may not apply to you.
        </p>
      </Section>

      <Section title="11. Disputes">
        <p>
          These Terms are governed by the laws of the State of Delaware, without regard to conflict-of-law rules.
          [Counsel to confirm governing law, venue, and whether to include an arbitration agreement and class-action
          waiver, including any required opt-out window and consumer carve-outs.] Nothing here limits rights you have
          under consumer protection laws where you live.
        </p>
      </Section>

      <Section title="12. Changes and contact">
        <p>
          We may update these Terms. If changes are material we’ll notify you in the app or by email before they take
          effect. Questions: <a href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a>.
        </p>
      </Section>
    </DocPage>
  )
}
