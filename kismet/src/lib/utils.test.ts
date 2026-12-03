import { describe, expect, it } from 'vitest'
import { ageFromBirthdate, formatCountdown, formatDistance, formatHeight, pluralize, timeAgo } from './utils'

describe('formatDistance (location privacy)', () => {
  it('never reveals an exact distance', () => {
    expect(formatDistance(0)).toBe('In your city')
    expect(formatDistance(2)).toBe('In your city')
    expect(formatDistance(3)).toBe('~5 mi away')
    expect(formatDistance(40)).toBe('~25 mi away')
    expect(formatDistance(42, 'km')).toBe('~40 km away')
    expect(formatDistance(7, 'km')).toBe('~5 km away')
  })

  it('returns null when distance is unknown', () => {
    expect(formatDistance(null)).toBeNull()
    expect(formatDistance(undefined)).toBeNull()
  })
})

describe('formatHeight', () => {
  it('converts to feet and inches for imperial users', () => {
    expect(formatHeight(180)).toBe(`5'11"`)
    expect(formatHeight(152)).toBe(`5'0"`)
  })
  it('keeps centimeters for metric users', () => {
    expect(formatHeight(180, 'km')).toBe('180 cm')
  })
  it('hides missing heights', () => {
    expect(formatHeight(null)).toBeNull()
  })
})

describe('formatCountdown', () => {
  const now = new Date('2026-12-02T12:00:00Z')
  it('counts down in the largest useful units', () => {
    expect(formatCountdown('2026-12-02T11:00:00Z', now)).toBe('now')
    expect(formatCountdown('2026-12-02T12:00:20Z', now)).toBe('1m')
    expect(formatCountdown('2026-12-02T12:30:00Z', now)).toBe('30m')
    expect(formatCountdown('2026-12-02T14:00:00Z', now)).toBe('2h')
    expect(formatCountdown('2026-12-02T14:15:00Z', now)).toBe('2h 15m')
    expect(formatCountdown('2026-12-04T15:00:00Z', now)).toBe('2d 3h')
  })
})

describe('timeAgo', () => {
  const now = new Date('2026-12-02T12:00:00Z')
  it('uses compact relative units', () => {
    expect(timeAgo('2026-12-02T11:59:40Z', now)).toBe('now')
    expect(timeAgo('2026-12-02T11:55:00Z', now)).toBe('5m')
    expect(timeAgo('2026-12-02T09:00:00Z', now)).toBe('3h')
    expect(timeAgo('2026-11-30T12:00:00Z', now)).toBe('2d')
    expect(timeAgo('2026-11-18T12:00:00Z', now)).toBe('2w')
  })
})

describe('ageFromBirthdate', () => {
  it('only counts a year once the birthday has passed', () => {
    const today = new Date('2026-12-02T12:00:00')
    expect(ageFromBirthdate('2008-12-02', today)).toBe(18)
    expect(ageFromBirthdate('2008-12-03', today)).toBe(17)
  })
})

describe('pluralize', () => {
  it('picks the right noun form', () => {
    expect(pluralize(1, 'like')).toBe('1 like')
    expect(pluralize(0, 'like')).toBe('0 likes')
    expect(pluralize(2, 'match', 'matches')).toBe('2 matches')
  })
})
