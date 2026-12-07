import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { POSES, poseFor } from './verification'

describe('verification poses', () => {
  it('has copy for every pose the database hands out', () => {
    const sql = readFileSync(path.join(__dirname, '../../supabase/migrations/20261205000400_verification.sql'), 'utf8')
    const list = sql.match(/select array\[([^\]]+)\];/)?.[1]
    const ids = list?.split(',').map((s) => s.trim().replace(/'/g, ''))
    expect(ids?.sort()).toEqual(Object.keys(POSES).sort())
  })

  it('falls back to a known pose for unknown ids', () => {
    expect(poseFor('nope')).toEqual(POSES.peace_sign)
    expect(poseFor('ok_sign').emoji).toBe('👌')
  })
})
