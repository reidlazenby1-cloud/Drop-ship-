import { describe, expect, it } from 'vitest'
import { explainRisk, hasPhoneNumber, isRiskFlag, scanMessage, scanText } from './detectors'
import { RISK_PATTERNS } from './patterns'
import { RISK_CASES } from './risk-cases'

describe('scanMessage', () => {
  it.each(RISK_CASES)('$text -> $flags', ({ text, flags }) => {
    expect(scanMessage(text)).toEqual(flags)
  })

  it('returns nothing for empty input', () => {
    expect(scanMessage(null)).toEqual([])
    expect(scanMessage('   ')).toEqual([])
  })

  it('sees through filter dodges', () => {
    expect(scanMessage('W​hatsApp me')).toEqual(['off_platform'])
    expect(scanMessage('add me on Télégram')).toEqual(['off_platform'])
    expect(scanMessage('t e l e g r a m me')).toEqual(['off_platform'])
  })
})

describe('scanText', () => {
  it('normalizes like the database', () => {
    expect(scanText('  W h a t s A p p   ME  ')).toBe(' whatsapp me ')
    expect(scanText('Café ‘Zoë’')).toBe(' cafe zoe ')
    expect(scanText('line one\nline\ttwo')).toBe(' line one line two ')
  })
})

describe('hasPhoneNumber', () => {
  it('needs ten digits in one run', () => {
    expect(hasPhoneNumber(scanText('call 555 123 4567'))).toBe(true)
    expect(hasPhoneNumber(scanText('+1 (555) 123-4567'))).toBe(true)
    expect(hasPhoneNumber(scanText('12/14/2026 at 8:30'))).toBe(false)
    expect(hasPhoneNumber(scanText('I ran 5 10k races in 2024'))).toBe(false)
  })
})

describe('patterns', () => {
  it('have unique ids and compile', () => {
    const ids = RISK_PATTERNS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const p of RISK_PATTERNS) expect(() => new RegExp(p.source)).not.toThrow()
  })

  it('stay within what both regex engines read the same way', () => {
    for (const p of RISK_PATTERNS) {
      expect(p.source, p.id).not.toMatch(/\\[bBdDsSwWmMyY]/)
      expect(p.source, p.id).not.toMatch(/\(\?<|\(\?[a-z]/)
      expect(p.source, p.id).not.toMatch(/[A-Z]/)
    }
  })

  it('explains which rules matched', () => {
    expect(explainRisk('my cashapp is $jessk').map((h) => h.id)).toContain('payment_handle')
    expect(explainRisk('call me 555-123-4567').map((h) => h.id)).toContain('phone')
  })

  it('recognizes flag names', () => {
    expect(isRiskFlag('money')).toBe(true)
    expect(isRiskFlag('weather')).toBe(false)
  })
})
