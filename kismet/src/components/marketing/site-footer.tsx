import Link from 'next/link'
import { cacheLife } from 'next/cache'
import { Logo } from '@/components/brand/logo'
import { brand } from '@/config/brand'
import { INTENTS, METROS } from '@/config/dating'

export function SiteFooter() {
  return (
    <footer className="border-border bg-background border-t">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
        <div className="col-span-2 md:col-span-1">
          <Logo />
          <p className="text-muted-foreground mt-4 max-w-xs text-sm">
            {brand.tagline} {brand.shortPitch}
          </p>
        </div>
        <FooterColumn
          title="Product"
          links={[
            { href: '/#how-it-works', label: 'How it works' },
            { href: '/#same-page', label: brand.signatureFeature },
            { href: '/#pricing', label: brand.premiumName },
            { href: '/#faq', label: 'FAQ' },
            { href: '/guides', label: 'Dating guides' },
            { href: '/signup', label: 'Create a profile' },
          ]}
        />
        <FooterColumn
          title="Dating"
          links={[
            ...METROS.map((m) => ({ href: `/dating/${m.slug}`, label: `Dating in ${m.name}` })),
            ...INTENTS.map((i) => ({ href: `/dating/${i.slug}`, label: i.name })),
            { href: '/dating', label: 'All cities' },
          ]}
        />
        <FooterColumn
          title="Safety"
          links={[
            { href: '/safety', label: 'Safety center' },
            { href: '/guidelines', label: 'Community Guidelines' },
            { href: `mailto:${brand.safetyEmail}`, label: 'Report a safety issue' },
          ]}
        />
        <FooterColumn
          title="Legal"
          links={[
            { href: '/terms', label: 'Terms of Service' },
            { href: '/privacy', label: 'Privacy Policy' },
            { href: `mailto:${brand.supportEmail}`, label: 'Contact' },
          ]}
        />
      </div>
      <div className="border-border border-t">
        <div className="text-muted-foreground mx-auto flex max-w-6xl flex-col gap-2 px-5 py-6 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <CopyrightYear /> {brand.legalEntity.replace(/\.$/, '')}. 18+ only. {brand.name} does not conduct criminal
            background checks.
          </p>
          <p>
            City data ©{' '}
            <a href="https://www.geonames.org" className="underline" rel="noopener noreferrer" target="_blank">
              GeoNames
            </a>{' '}
            (CC BY 4.0)
          </p>
        </div>
      </div>
    </footer>
  )
}

function FooterColumn({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <p className="text-muted-foreground text-xs font-extrabold tracking-widest uppercase">{title}</p>
      <ul className="mt-4 grid gap-2.5 text-sm font-semibold">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="hover:text-link">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

async function CopyrightYear() {
  'use cache'
  cacheLife('days')
  return <>{new Date().getFullYear()}</>
}
