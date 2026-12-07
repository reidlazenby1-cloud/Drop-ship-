import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { buildIcebreakers } from '@/lib/icebreakers'
import type { CompatScore } from '@/lib/compat'
import type { CardPrompt } from '@/lib/types'
import { isSuggestedOpener, normalizeOpener, SUGGESTED_OPENERS } from './openers'
import { riskCasesSql, riskPatternsSql, sqlBlock, suggestedOpenersSql } from './sql'

const read = (path: string) => readFileSync(fileURLToPath(new URL(`../../../${path}`, import.meta.url)), 'utf8')
const migration = read('supabase/migrations/20261206000500_safety.sql')
const pgtap = read('supabase/tests/database/11_safety.test.sql')

// When one of these fails, paste the "expected" block between the markers it names.
describe('database copies of the safety data', () => {
  it('the migration seeds exactly the TypeScript patterns (-- risk-patterns:start/end)', () => {
    expect(sqlBlock(migration, 'risk-patterns')).toBe(riskPatternsSql())
  })

  it('the migration seeds exactly the suggested openers (-- suggested-openers:start/end)', () => {
    expect(sqlBlock(migration, 'suggested-openers')).toBe(suggestedOpenersSql())
  })

  it('pgTAP runs exactly the shared detector cases (-- risk-cases:start/end)', () => {
    expect(sqlBlock(pgtap, 'risk-cases')).toBe(riskCasesSql())
  })
})

describe('suggested openers', () => {
  // Every fixed line the chat offers must be exempt from the copy-paste signal, or members who tap an
  // icebreaker would look like spammers.
  const catalog = read('supabase/migrations/20261202000300_catalog_data.sql')
  const interests = [
    ...catalog
      .slice(catalog.indexOf('insert into public.interests'))
      .matchAll(/^\s+\('([a-z_]+)',\s+'((?:[^']|'')+)'/gm),
  ].map((m) => ({ id: m[1]!, label: m[2]!.replace(/''/g, "'") }))
  const label = (id: string) => interests.find((i) => i.id === id)?.label ?? id
  const score = (shared: string[], sameGoal = false) =>
    ({ shared_interests: shared, same_goal: sameGoal }) as unknown as CompatScore
  const twoTruths = [{ prompt_id: 'two_truths', answer: 'x' }] as unknown as CardPrompt[]

  it('finds the interest catalog', () => {
    expect(interests.length).toBeGreaterThan(40)
  })

  it('covers every fixed icebreaker line', () => {
    const lines = new Set<string>()
    for (const { id } of interests) for (const line of buildIcebreakers('Sam', [], score([id]), label)) lines.add(line)
    for (const line of buildIcebreakers('Sam', [], score([], true), label)) lines.add(line)
    for (const line of buildIcebreakers('Sam', [], null, label)) lines.add(line)
    for (const line of buildIcebreakers('Sam', twoTruths, null, label)) lines.add(line)
    const missing = [...lines].map((line) => normalizeOpener(line)).filter((line) => !isSuggestedOpener(line))
    expect(missing).toEqual([])
  })

  it('is stored normalized', () => {
    for (const line of SUGGESTED_OPENERS) expect(normalizeOpener(line)).toBe(line)
  })

  it('swaps the recipient name out', () => {
    expect(normalizeOpener('Hi Hana, you’re lovely!', 'Hana')).toBe('hi ~ youre lovely')
    expect(normalizeOpener('Hi Hana', null)).toBe('hi hana')
  })
})
