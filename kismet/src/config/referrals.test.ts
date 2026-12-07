import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { INVITE_CODE_PATTERN, normalizeInviteCode, plural, REFERRAL_RULES } from './referrals'

const migration = readFileSync(
  path.join(__dirname, '..', '..', 'supabase', 'migrations', '20261206000200_referrals.sql'),
  'utf8',
)

describe('referral rules', () => {
  it('match the database exactly', () => {
    const body = migration.match(/function private\.referral_rules\(\)[\s\S]*?jsonb_build_object\(([\s\S]*?)\);/)
    expect(body).not.toBeNull()
    const pairs = Object.fromEntries(
      [...body![1]!.matchAll(/'([a-z_]+)',\s*(\d+)/g)].map(([, key, value]) => [key, Number(value)]),
    )
    expect(pairs).toEqual(REFERRAL_RULES)
  })

  it('use the same code alphabet as the database', () => {
    expect(migration).toContain(`'^[a-hjkmnp-z2-9]{10}$'`)
    expect(INVITE_CODE_PATTERN.source).toBe('^[a-hjkmnp-z2-9]{10}$')
    // The generator's alphabet is exactly the characters the pattern allows.
    const alphabet = migration.match(/v_alphabet constant text := '([a-z0-9]+)'/)?.[1] ?? ''
    expect(alphabet).toHaveLength(31)
    expect([...alphabet].every((c) => INVITE_CODE_PATTERN.test(c.repeat(10)))).toBe(true)
    expect(new Set(alphabet).size).toBe(31)
  })
})

describe('normalizeInviteCode', () => {
  it('accepts codes in any case and trims them', () => {
    expect(normalizeInviteCode(' K7M2XQ9HPA ')).toBe('k7m2xq9hpa')
  })

  it('rejects anything else', () => {
    for (const bad of [
      null,
      undefined,
      '',
      'short',
      'k7m2xq9hpa1',
      'k7m2xq9hp0',
      'il1o0abcde',
      '../../etc/x',
      'k7m2xq9hp ',
    ]) {
      expect(normalizeInviteCode(bad)).toBeNull()
    }
  })
})

describe('plural', () => {
  it('counts', () => {
    expect(plural(1, 'star')).toBe('1 star')
    expect(plural(3, 'star')).toBe('3 stars')
    expect(plural(0, 'boost')).toBe('0 boosts')
  })
})
