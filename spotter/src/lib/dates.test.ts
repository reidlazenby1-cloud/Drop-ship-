import { describe, expect, it } from 'vitest'
import { formatDob, parseDob } from './dates'

const on = (iso: string) => new Date(`${iso}T12:00:00`)

describe('parseDob (the 18+ gate)', () => {
  it('parses a valid birthday into an ISO date and age', () => {
    expect(parseDob({ month: '04', day: '12', year: '1995' }, on('2026-12-02'))).toEqual({ iso: '1995-04-12', age: 31 })
  })

  it('turns 18 on the birthday itself, not a day earlier', () => {
    expect(parseDob({ month: '12', day: '02', year: '2008' }, on('2026-12-02'))).toMatchObject({ age: 18 })
    expect(parseDob({ month: '12', day: '03', year: '2008' }, on('2026-12-02'))).toMatchObject({ age: 17 })
  })

  it('treats a leap-day birthday as March 1 in common years', () => {
    expect(parseDob({ month: '02', day: '29', year: '2008' }, on('2026-02-28'))).toMatchObject({ age: 17 })
    expect(parseDob({ month: '02', day: '29', year: '2008' }, on('2026-03-01'))).toMatchObject({ age: 18 })
  })

  it('rejects dates that do not exist', () => {
    expect(parseDob({ month: '02', day: '30', year: '1999' })).toEqual({ error: "That date doesn't exist." })
    expect(parseDob({ month: '13', day: '01', year: '1999' })).toEqual({ error: "That date doesn't exist." })
    expect(parseDob({ month: '02', day: '29', year: '1999' })).toEqual({ error: "That date doesn't exist." })
  })

  it('asks for the full birthday when parts are missing', () => {
    expect(parseDob({ month: '04', day: '12', year: '95' })).toEqual({ error: 'Enter your full birthday.' })
    expect(parseDob({ month: '', day: '12', year: '1995' })).toEqual({ error: 'Enter your full birthday.' })
  })

  it('rejects future and implausibly old birthdays', () => {
    expect(parseDob({ month: '01', day: '01', year: '2030' }, on('2026-12-02'))).toHaveProperty('error')
    expect(parseDob({ month: '01', day: '01', year: '1900' }, on('2026-12-02'))).toHaveProperty('error')
  })
})

describe('formatDob', () => {
  it('formats without shifting the day across time zones', () => {
    expect(formatDob('1995-04-12')).toBe('April 12, 1995')
    expect(formatDob('2000-01-01')).toBe('January 1, 2000')
  })
})
