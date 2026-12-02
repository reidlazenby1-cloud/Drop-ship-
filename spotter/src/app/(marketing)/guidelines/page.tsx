import type { Metadata } from 'next'
import Link from 'next/link'
import { DocPage, DraftNotice, LEGAL_UPDATED, Section } from '@/components/marketing/legal'
import { brand } from '@/config/brand'

export const metadata: Metadata = {
  title: 'Community Guidelines',
  description: 'The house rules for Spotter: be real, be respectful, keep it clean, and keep each other safe.',
  alternates: { canonical: '/guidelines' },
}

export default function GuidelinesPage() {
  return (
    <DocPage
      eyebrow={`Last updated ${LEGAL_UPDATED}`}
      title="House rules"
      intro={`${brand.name} works because everyone follows the same rules a good gym does: respect the space, respect the people, re-rack your weights.`}
    >
      <DraftNotice />

      <Section title="1. Be real">
        <ul>
          <li>You must be 18 or older. We remove anyone we believe is under 18, immediately.</li>
          <li>Use your real first name, your real age and recent photos of yourself. One account per person.</li>
          <li>
            No impersonating anyone, no catfishing, no AI-generated or heavily filtered photos that misrepresent you.
          </li>
          <li>Your cover photo must show your face clearly. Group shots are fine later in your profile, not first.</li>
        </ul>
      </Section>

      <Section title="2. Respect people">
        <ul>
          <li>No harassment, threats, intimidation or bullying, on or off the app.</li>
          <li>
            No hate speech or slurs targeting race, ethnicity, national origin, religion, disability, sex, gender
            identity, sexual orientation, age or any other protected characteristic.
          </li>
          <li>
            A no, an unmatch or silence is an answer. Don’t keep contacting someone who has moved on, including on other
            platforms.
          </li>
          <li>No body shaming. Every body in every stage of training belongs here.</li>
        </ul>
      </Section>

      <Section title="3. Keep it clean">
        <ul>
          <li>
            No nudity or sexually explicit photos. Gym photos are welcome; underwear or swimwear is fine in an
            appropriate context.
          </li>
          <li>
            No unsolicited sexual messages or photos. Openers are filtered until the other person replies, and photos
            unlock only after a reply.
          </li>
          <li>No photos of minors on their own, and no photos of people who haven’t agreed to be on your profile.</li>
          <li>No graphic violence, weapons displayed to intimidate, or illegal drugs.</li>
        </ul>
      </Section>

      <Section title="4. No scams, spam or selling">
        <ul>
          <li>Never ask anyone for money, gift cards, crypto or financial help.</li>
          <li>No advertising, coaching sales, supplement promotion, OnlyFans links, MLMs or follower farming.</li>
          <li>No bots or automated accounts. Spotter is for real people looking for real connections.</li>
        </ul>
      </Section>

      <Section title="5. Safety first">
        <ul>
          <li>Never share someone else’s private information (doxxing), including where they train.</li>
          <li>No sexual activity with anyone who hasn’t clearly consented. Consent can be withdrawn at any time.</li>
          <li>
            Report anything that breaks these rules. You can report from any profile or chat, and it also blocks the
            person. See the <Link href="/safety">Safety center</Link>.
          </li>
        </ul>
      </Section>

      <Section title="How we enforce">
        <p>
          Our team reviews reports and photos. Depending on what happened we may remove content, warn you, suspend your
          account (for example 7 or 30 days) or ban you permanently. Serious harms like threats, sexual exploitation,
          minors on the platform or violence get a permanent ban and, where appropriate, a report to law enforcement.
          Banned members may not create new accounts.
        </p>
        <p>
          Think we got it wrong? Email <a href={`mailto:${brand.safetyEmail}`}>{brand.safetyEmail}</a> within 30 days
          and a different moderator will review your appeal.
        </p>
      </Section>
    </DocPage>
  )
}
