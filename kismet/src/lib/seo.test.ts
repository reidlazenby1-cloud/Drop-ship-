import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import robots from '@/app/robots'
import sitemap from '@/app/sitemap'
import { brand, SITE_URL } from '@/config/brand'
import { DATING_PAGES } from '@/config/dating'
import { GUIDES } from '@/config/guides'
import {
  absoluteUrl,
  breadcrumbLd,
  faqLd,
  jsonLdGraph,
  jsonLdScript,
  NOINDEX,
  ORGANIZATION_ID,
  organizationLd,
  pageMetadata,
  webPageLd,
  WEBSITE_ID,
  websiteLd,
} from './seo'

const APP_DIR = join(__dirname, '..', 'app')
/** Top-level route folders in a route group, e.g. (app)/discover → /discover. */
const routesIn = (group: string) =>
  readdirSync(join(APP_DIR, group), { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('[') && !d.name.startsWith('('))
    .map((d) => `/${d.name}`)

describe('pageMetadata', () => {
  it('sets title, canonical and matching share cards with the default image', () => {
    const m = pageMetadata({ title: 'Dating by city', description: 'Desc', path: '/dating' })
    expect(m.title).toBe('Dating by city')
    expect(m.alternates?.canonical).toBe('/dating')
    expect(m.robots).toBeUndefined()
    expect(m.openGraph).toMatchObject({
      title: `Dating by city · ${brand.name}`,
      description: 'Desc',
      url: '/dating',
      type: 'website',
      siteName: brand.name,
    })
    // A page's openGraph replaces the root one, so the image must be named explicitly.
    expect(m.openGraph?.images).toEqual([
      expect.objectContaining({ url: '/opengraph-image', width: 1200, height: 630 }),
    ])
    expect(m.twitter).toMatchObject({ card: 'summary_large_image', title: `Dating by city · ${brand.name}` })
    expect(m.twitter?.images).toEqual([expect.objectContaining({ url: '/twitter-image' })])
  })

  it('supports articles, absolute titles and noindex', () => {
    const m = pageMetadata({
      title: `${brand.name} guide`,
      description: 'D',
      path: '/guides/x',
      article: { published: '2026-01-01', updated: '2026-02-01' },
      absoluteTitle: true,
      noindex: true,
    })
    expect(m.title).toEqual({ absolute: `${brand.name} guide` })
    expect(m.openGraph).toMatchObject({
      type: 'article',
      title: `${brand.name} guide`,
      publishedTime: '2026-01-01',
      modifiedTime: '2026-02-01',
    })
    expect(m.robots).toEqual(NOINDEX)
    expect(NOINDEX).toMatchObject({ index: false })
  })
})

describe('JSON-LD helpers', () => {
  it('escapes < so content can never close the script tag', () => {
    const { __html } = jsonLdScript({ name: '</script><script>alert(1)</script>' })
    expect(__html).not.toContain('<')
    expect(JSON.parse(__html)).toEqual({ name: '</script><script>alert(1)</script>' })
  })

  it('makes absolute URLs', () => {
    expect(absoluteUrl('/dating')).toBe(`${SITE_URL}/dating`)
    expect(absoluteUrl('dating')).toBe(`${SITE_URL}/dating`)
    expect(absoluteUrl('https://example.com/x')).toBe('https://example.com/x')
  })

  it('builds breadcrumbs from the home page with absolute items', () => {
    const ld = breadcrumbLd([
      { name: 'Dating', path: '/dating' },
      { name: 'Austin', path: '/dating/austin' },
    ])
    expect(ld['@type']).toBe('BreadcrumbList')
    expect(ld.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Dating', item: `${SITE_URL}/dating` },
      { '@type': 'ListItem', position: 3, name: 'Austin', item: `${SITE_URL}/dating/austin` },
    ])
  })

  it('builds FAQPage questions with plain-text answers', () => {
    const ld = faqLd([{ q: 'Is it free?', a: 'Yes.' }])
    expect(ld).toEqual({
      '@type': 'FAQPage',
      mainEntity: [{ '@type': 'Question', name: 'Is it free?', acceptedAnswer: { '@type': 'Answer', text: 'Yes.' } }],
    })
  })

  it('connects organization, website and page by @id', () => {
    const page = webPageLd({
      path: '/dating',
      name: 'N',
      description: 'D',
      type: 'CollectionPage',
      updated: '2026-12-06',
    })
    const graph = jsonLdGraph(organizationLd(), websiteLd(), page)
    expect(graph['@context']).toBe('https://schema.org')
    expect(organizationLd()['@id']).toBe(ORGANIZATION_ID)
    expect(websiteLd()).toMatchObject({ '@id': WEBSITE_ID, publisher: { '@id': ORGANIZATION_ID } })
    expect(page).toMatchObject({
      '@type': 'CollectionPage',
      '@id': `${SITE_URL}/dating#webpage`,
      url: `${SITE_URL}/dating`,
      isPartOf: { '@id': WEBSITE_ID },
      dateModified: '2026-12-06',
    })
    expect(page).not.toHaveProperty('about')
  })
})

describe('sitemap', () => {
  const entries = sitemap()
  const urls = entries.map((e) => e.url)

  it('lists unique absolute URLs on this site', () => {
    expect(new Set(urls).size).toBe(urls.length)
    for (const url of urls) expect(url.startsWith(`${SITE_URL}/`)).toBe(true)
  })

  it('includes every public marketing page, guide and dating page', () => {
    for (const route of routesIn('(marketing)')) expect(urls).toContain(`${SITE_URL}${route}`)
    for (const g of GUIDES) expect(urls).toContain(`${SITE_URL}/guides/${g.slug}`)
    for (const p of DATING_PAGES) {
      const entry = entries.find((e) => e.url === `${SITE_URL}/dating/${p.slug}`)
      expect(entry?.lastModified).toEqual(new Date(`${p.updated}T00:00:00Z`))
    }
  })

  it('never lists private, invite or share pages', () => {
    const privateRoutes = [...routesIn('(app)'), '/admin', '/onboarding', '/account-status', '/age-restricted']
    for (const url of urls) {
      const path = url.slice(SITE_URL.length)
      expect(path).not.toMatch(/^\/(i|s|api|auth|email)\//)
      for (const route of privateRoutes) expect(path === route || path.startsWith(`${route}/`)).toBe(false)
    }
  })
})

describe('robots', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('keeps every signed-in area out, but not invite and share links', () => {
    vi.stubEnv('VERCEL_ENV', 'production')
    const result = robots()
    const rule = Array.isArray(result.rules) ? result.rules[0] : result.rules
    const disallow = [rule.disallow ?? []].flat()
    const blocked = (path: string) => disallow.some((d) => path === d.replace(/\/$/, '') || path.startsWith(d))
    for (const route of [...routesIn('(app)'), '/admin', '/onboarding', '/api/x', '/auth/callback']) {
      expect(blocked(route), route).toBe(true)
    }
    // Crawlers must be able to fetch these to see their noindex and share cards.
    for (const path of ['/i/abc', '/s/abc', '/', '/dating/austin', '/guides', '/safety', '/signup']) {
      expect(blocked(path), path).toBe(false)
    }
    expect(result.sitemap).toBe(`${SITE_URL}/sitemap.xml`)
  })

  it('blocks everything outside production', () => {
    vi.stubEnv('VERCEL_ENV', 'preview')
    expect(robots().rules).toEqual({ userAgent: '*', disallow: '/' })
  })
})
