import { describe, expect, it } from 'vitest'
import nextConfig from '../../../next.config'

type Header = { key: string; value: string }

async function headersFor(source: string): Promise<Map<string, string>> {
  const rules = (await nextConfig.headers!()) as { source: string; headers: Header[] }[]
  const rule = rules.find((r) => r.source === source)
  expect(rule, `a header rule for ${source}`).toBeDefined()
  return new Map(rule!.headers.map((h) => [h.key.toLowerCase(), h.value]))
}

function directives(csp: string): Map<string, string[]> {
  return new Map(
    csp
      .split(';')
      .map((d) => d.trim().split(/\s+/))
      .filter((parts) => parts[0])
      .map(([name, ...values]) => [name!, values]),
  )
}

describe('security headers', () => {
  it('sends the baseline hardening headers on every page', async () => {
    const h = await headersFor('/:path*')
    expect(h.get('x-content-type-options')).toBe('nosniff')
    expect(h.get('x-frame-options')).toBe('DENY')
    expect(h.get('referrer-policy')).toBe('strict-origin-when-cross-origin')
    expect(h.get('cross-origin-opener-policy')).toBe('same-origin')
    expect(h.get('x-permitted-cross-domain-policies')).toBe('none')
    expect(h.get('strict-transport-security')).toMatch(/max-age=\d{8,}; includeSubDomains/)
  })

  it('keeps powerful features to our own pages and opts out of ad topics', async () => {
    const policy = (await headersFor('/:path*')).get('permissions-policy')!
    expect(policy).toContain('camera=(self)')
    expect(policy).toContain('microphone=()')
    expect(policy).toContain('payment=()')
    expect(policy).toContain('browsing-topics=()')
    expect(policy).not.toContain('interest-cohort')
  })

  it('locks the CSP down: no framing, plugins, foreign scripts or base/form hijacks', async () => {
    const csp = directives((await headersFor('/:path*')).get('content-security-policy')!)
    expect(csp.get('default-src')).toEqual(["'self'"])
    expect(csp.get('frame-ancestors')).toEqual(["'none'"])
    expect(csp.get('frame-src')).toEqual(["'none'"])
    expect(csp.get('object-src')).toEqual(["'none'"])
    expect(csp.get('base-uri')).toEqual(["'self'"])
    // Scripts only from this origin (inline is needed for hydration without nonces; see SECURITY.md).
    expect(csp.get('script-src')!.filter((s) => !s.startsWith("'"))).toEqual([])
    // Forms post to us, or to Stripe's hosted checkout and billing portal: nowhere else.
    expect(csp.get('form-action')).toEqual(["'self'", 'https://checkout.stripe.com', 'https://billing.stripe.com'])
  })

  it('marks API responses same-origin only', async () => {
    expect((await headersFor('/api/:path*')).get('cross-origin-resource-policy')).toBe('same-origin')
  })
})
