import type { Metadata } from 'next'
import Link from 'next/link'
import {
  Ban,
  Camera,
  Eye,
  Flag,
  Lock,
  MapPinned,
  MessageSquareWarning,
  Phone,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import { DocPage, Section } from '@/components/marketing/legal'
import { FirstDateSafetyTips } from '@/components/safety/first-date-safety'
import { brand } from '@/config/brand'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Safety center',
  description: `How ${brand.name} keeps you safe: photo review, filtered openers, report and block, and dating safety tips for meeting in person.`,
  path: '/safety',
})

const BUILT_IN = [
  {
    icon: Camera,
    title: 'Every photo is reviewed',
    body: 'New photos stay private until a moderator approves them. Location data is stripped from every upload.',
  },
  {
    icon: MessageSquareWarning,
    title: 'Clean openers',
    body: 'Until someone replies, messages can’t contain links, contact info, photos, profanity or slurs.',
  },
  {
    icon: MapPinned,
    title: 'City-level location only',
    body: 'We never store your exact location. Distances are measured city to city and rounded.',
  },
  {
    icon: Lock,
    title: 'Your details stay yours',
    body: 'Other members see your age, never your birthday. Never your email.',
  },
  {
    icon: Ban,
    title: 'Blocking is total',
    body: 'Block or report someone and you disappear from each other everywhere, instantly and for good.',
  },
  {
    icon: Flag,
    title: 'Reports reach humans',
    body: 'Every report is reviewed by our team. Reports of minors hide a profile immediately pending review.',
  },
]

export default function SafetyPage() {
  return (
    <DocPage
      eyebrow="Safety center"
      title="Date with confidence"
      intro={`${brand.name} is built around a simple idea: you should feel safe from the first like to the first date, and know exactly what to do if something feels off.`}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {BUILT_IN.map(({ icon: Icon, title, body }) => (
          <div key={title} className="border-border bg-card rounded-3xl border p-5">
            <Icon className="text-link size-6" />
            <p className="mt-3 text-lg font-extrabold">{title}</p>
            <p className="text-muted-foreground mt-1 text-sm">{body}</p>
          </div>
        ))}
      </div>

      <Section id="online" title="Before you meet">
        <ul>
          <li>
            <strong>Keep it on {brand.name} until you’re ready.</strong> Moving to text or social media early gives away
            your number and handles. There’s no rush.
          </li>
          <li>
            <strong>Never send money</strong>, gift cards, crypto or “investment” help to someone you haven’t met, no
            matter the story. That’s a scam, every time. Report it.
          </li>
          <li>
            <strong>Video call first.</strong> A two-minute call confirms they’re the person in the photos.
          </li>
          <li>
            <strong>Protect your details.</strong> Don’t share your home address, workplace, daily routine or the places
            you go every week until you trust someone.
          </li>
          <li>
            <strong>Watch for red flags:</strong> refusing to video chat, pushing to meet somewhere private, pressure,
            inconsistent stories, or asking for intimate photos.
          </li>
        </ul>
      </Section>

      <Section id="first-date" title="First date checklist">
        <FirstDateSafetyTips tone="default" />
        <ul>
          <li>Keep your drink in sight and stay clear-headed. It’s okay to leave at any point, for any reason.</li>
          <li>
            Save the hike or the home-cooked dinner for later. For a first meet, pick a busy public place you know.
          </li>
          <li>Consent is ongoing and can be withdrawn anytime. No means no; only yes means yes.</li>
        </ul>
      </Section>

      <Section id="report" title="How to report or block">
        <p>
          On any profile or chat, tap the <strong>⋯</strong> menu and choose <strong>Report</strong> or{' '}
          <strong>Block</strong>. Reporting also blocks automatically. They are never told who reported them.
        </p>
        <ul>
          <li>Reports are reviewed by our team, usually within 24 hours.</li>
          <li>We act on behavior on and off the app, including what happens on dates.</li>
          <li>
            If something happened in person, you can also email{' '}
            <a href={`mailto:${brand.safetyEmail}`}>{brand.safetyEmail}</a>.
          </li>
        </ul>
      </Section>

      <Section id="resources" title="Get help now">
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { name: 'Emergency', detail: 'Call 911 (US) or your local emergency number', icon: Phone },
            { name: 'RAINN Sexual Assault Hotline', detail: '800-656-4673 · online.rainn.org', icon: ShieldCheck },
            {
              name: 'National Domestic Violence Hotline',
              detail: '1-800-799-7233 · text START to 88788',
              icon: UserCheck,
            },
            { name: '988 Suicide & Crisis Lifeline', detail: 'Call or text 988', icon: Eye },
            { name: 'Crisis Text Line', detail: 'Text HOME to 741741', icon: MessageSquareWarning },
            { name: 'FBI Internet Crime (romance scams)', detail: 'ic3.gov', icon: Flag },
          ].map(({ name, detail, icon: Icon }) => (
            <div key={name} className="bg-muted flex gap-3 rounded-2xl p-4">
              <Icon className="text-link mt-0.5 size-5 shrink-0" />
              <div>
                <p className="font-bold">{name}</p>
                <p className="text-muted-foreground text-sm">{detail}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section id="verification" title="Photo verification">
        <p>
          Members can get a <strong>Verified</strong> badge by taking a selfie that copies a random pose. A real person
          on our team checks that it matches their profile photos, and the selfie is deleted once reviewed. You can turn
          on <strong>Verified only</strong> in your filters to see just verified people. A badge means someone looks
          like their photos at the time they verified. It isn’t an ID check or a background check, so keep using the
          tips above.
        </p>
      </Section>

      <Section id="disclosure" title="Background checks">
        <p>
          <strong>
            {brand.name} does not conduct criminal background checks or government ID verification on its members.
          </strong>{' '}
          Use the tips above, trust your judgment, and report anything that feels off. Read our{' '}
          <Link href="/guidelines">Community Guidelines</Link> to see what we don’t allow.
        </p>
      </Section>
    </DocPage>
  )
}
