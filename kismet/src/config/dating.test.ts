import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { GUIDES } from '@/config/guides'
import {
  DATING_PAGES,
  DEFAULT_DISTANCE_KM,
  DEFAULT_DISTANCE_MI,
  distanceKm,
  getDatingPage,
  INTENTS,
  MAX_DISTANCE_MI,
  METROS,
  MIN_DISTANCE_MI,
  otherMetros,
  roughly,
  toMiles,
} from './dating'

/** Kismet's own city list: the same rows the city picker searches. */
function loadCities() {
  const dir = join(process.cwd(), 'supabase/migrations')
  const file = readdirSync(dir).find((f) => f.endsWith('_cities_data.sql'))!
  const row =
    /^\((\d+),'((?:[^']|'')*)','(?:[^']|'')*',(?:'(?:[^']|'')*'|null),(?:'[^']*'|null),'[A-Z]{2}','(?:[^']|'')*',\d+,(-?[\d.]+),(-?[\d.]+),'((?:[^']|'')*)'\)/
  const cities = new Map<number, { name: string; lat: number; lng: number; label: string }>()
  for (const line of readFileSync(join(dir, file), 'utf8').split('\n')) {
    const m = row.exec(line)
    if (m) cities.set(Number(m[1]), { name: m[2]!, lat: Number(m[3]), lng: Number(m[4]), label: m[5]! })
  }
  return cities
}

describe('dating pages config', () => {
  const cities = loadCities()

  it('reads the city list', () => {
    expect(cities.size).toBeGreaterThan(20_000)
  })

  it('describes only real places from the city list, with matching names and coordinates', () => {
    for (const metro of METROS) {
      const row = cities.get(metro.id)
      expect(row, metro.name).toBeDefined()
      expect(row!.name).toBe(metro.name)
      expect(row!.label).toBe(metro.label)
      expect(row!.lat).toBeCloseTo(metro.lat, 4)
      expect(row!.lng).toBeCloseTo(metro.lng, 4)
      for (const place of metro.nearby) {
        const near = cities.get(place.id)
        expect(near, place.name).toBeDefined()
        expect(near!.name).toBe(place.name)
        expect(near!.lat).toBeCloseTo(place.lat, 4)
        expect(near!.lng).toBeCloseTo(place.lng, 4)
      }
    }
  })

  it('lists nearby places that really are within the default distance', () => {
    for (const metro of METROS) {
      expect(metro.nearby.length).toBeGreaterThanOrEqual(4)
      expect(new Set(metro.nearby.map((p) => p.id)).size).toBe(metro.nearby.length)
      for (const place of metro.nearby) {
        expect(distanceKm(metro, place), `${place.name} from ${metro.name}`).toBeLessThanOrEqual(DEFAULT_DISTANCE_KM)
        expect(place.id).not.toBe(metro.id)
      }
    }
  })

  it('counts places in range from the city list', () => {
    for (const metro of METROS) {
      let count = 0
      for (const [id, city] of cities) if (id !== metro.id && distanceKm(metro, city) <= DEFAULT_DISTANCE_KM) count++
      expect(count, metro.name).toBe(metro.placesInRange)
    }
  })

  it('has unique slugs that are safe in URLs, and links only to guides that exist', () => {
    const slugs = DATING_PAGES.map((p) => p.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    const guides = new Set(GUIDES.map((g) => g.slug))
    for (const intent of INTENTS) {
      for (const slug of intent.guides) expect(guides.has(slug), slug).toBe(true)
      expect(intent.faq.length).toBeGreaterThanOrEqual(3)
      expect(intent.description.length).toBeLessThanOrEqual(200)
    }
    expect(getDatingPage('austin')?.kind).toBe('metro')
    expect(getDatingPage('over-30')?.kind).toBe('intent')
    expect(getDatingPage('nowhere')).toBeUndefined()
  })

  it('measures distances like the app shows them', () => {
    const austin = getDatingPage('austin')!
    const roundRock = METROS[0]!.nearby[0]!
    expect(austin.kind === 'metro' && toMiles(distanceKm(austin, roundRock))).toBe(17)
    expect(DEFAULT_DISTANCE_MI).toBe(50)
    expect(MIN_DISTANCE_MI).toBe(3)
    expect(MAX_DISTANCE_MI).toBe(311)
    expect(otherMetros(METROS[0]!).map((o) => o.metro.slug)).toEqual(['san-antonio', 'houston'])
    expect(roughly(32)).toBe(30)
    expect(roughly(61)).toBe(60)
    expect(roughly(2)).toBe(5)
  })
})
