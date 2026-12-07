import { describe, expect, it } from 'vitest'
import { fraudNoticeEmail, statementEmail } from './emails'
import { formatPlanTime, mapsUrl, SHARE_TOKEN_RE } from './date-share'

describe('fraudNoticeEmail', () => {
  const email = fraudNoticeEmail({ to: 'amy@example.com', name: 'Sam <b>', interaction: 'messaged' })

  it('carries what the Romance Scam Prevention Act asks for', () => {
    expect(email.subject).toContain('Sam <b>')
    expect(email.text).toContain('removed their account for fraud')
    expect(email.text).toContain('false identity')
    expect(email.text).toMatch(/Never send money/)
    expect(email.text).toContain('https://reportfraud.ftc.gov')
    expect(email.text).toContain('https://www.ic3.gov')
    expect(email.unsubscribeUrl).toBeUndefined()
  })

  it('escapes names in HTML', () => {
    expect(email.html).toContain('Sam &lt;b&gt;')
    expect(email.html).not.toContain('Sam <b>')
  })
})

describe('statementEmail', () => {
  it('includes the facts, ground, automation and redress', () => {
    const email = statementEmail({
      to: 'sam@example.com',
      statement: {
        decision: 'account_ban',
        category: 'scam_fraud',
        summary: 'Your account was closed for fraud.',
        facts: 'Asked several matches for money.',
        ground: 'terms',
        ground_detail: 'Community Guidelines, 4. No scams, spam or selling',
        automated_detection: true,
        automated_decision: false,
        scope: 'Permanent',
        ends_at: null,
        created_at: new Date().toISOString(),
      },
    })
    expect(email.text).toContain('Asked several matches for money.')
    expect(email.text).toContain('4. No scams, spam or selling')
    expect(email.text).toContain('Detected by automated systems and decided by a person')
    expect(email.text).toContain('out-of-court dispute settlement')
  })
})

describe('date share helpers', () => {
  it('formats the plan in its own time zone', () => {
    expect(formatPlanTime('2026-12-12T03:30:00Z', 'America/Los_Angeles')).toBe('Fri, Dec 11, 7:30 PM PST')
    expect(formatPlanTime('2026-12-12T03:30:00Z', 'Not/AZone')).toBe('Sat, Dec 12, 3:30 AM UTC')
  })

  it('validates tokens and builds map links', () => {
    expect(SHARE_TOKEN_RE.test('GH9ENJbESJh9yM18tMTKfANRGX3e-wgkHIhdyBvXivQ')).toBe(true)
    expect(SHARE_TOKEN_RE.test('../etc/passwd')).toBe(false)
    expect(mapsUrl('Café & Bar')).toBe('https://www.google.com/maps/search/?api=1&query=Caf%C3%A9%20%26%20Bar')
  })
})
