import { describe, expect, it } from 'vitest'
import { safeNextClient } from './navigation'

describe('safeNextClient', () => {
  it('keeps same-site relative paths', () => {
    expect(safeNextClient('/matches/abc?x=1', '/discover')).toBe('/matches/abc?x=1')
  })

  it.each(['https://evil.com', '//evil.com', '/\\evil.com', '/\t/evil.com', '/\n/evil.com', 'evil.com', '', null])(
    'rejects %j',
    (value) => {
      expect(safeNextClient(value, '/discover')).toBe('/discover')
    },
  )
})
