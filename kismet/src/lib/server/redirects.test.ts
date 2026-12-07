import { describe, expect, it } from 'vitest'
import { safeNext } from '@/lib/auth/request'

// The auth callback and confirm routes redirect to `${origin}${next}`: anything that a browser could
// read as another host must fall back to the default.
describe('safeNext (server redirects after sign-in)', () => {
  it('keeps same-site paths, query and hash', () => {
    expect(safeNext('/matches')).toBe('/matches')
    expect(safeNext('/chat/123?from=push#latest')).toBe('/chat/123?from=push#latest')
  })

  it.each([
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '\\\\evil.example',
    '/\t/evil.example',
    '/\n/evil.example',
    ' /discover',
    'javascript:alert(1)',
    'discover',
    '',
  ])('falls back for %j', (next) => {
    expect(safeNext(next, '/discover')).toBe('/discover')
  })

  it('falls back when missing', () => {
    expect(safeNext(null)).toBe('/discover')
    expect(safeNext(undefined, '')).toBe('')
  })
})
