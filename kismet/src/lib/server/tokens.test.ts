import { beforeEach, describe, expect, it, vi } from 'vitest'
import { unsubscribeToken, verifyUnsubscribeToken } from './tokens'

const USER = '6f1c2b52-4b0e-4f7f-9a43-2c1f7d2f9e10'

describe('unsubscribe tokens (RFC 8058 one-click links)', () => {
  beforeEach(() => {
    vi.stubEnv('APP_SECRET', 'unit-test-secret-0123456789abcdef0123456789')
  })

  it('round-trips the user and email kind', () => {
    expect(verifyUnsubscribeToken(unsubscribeToken(USER, 'message'))).toEqual({ userId: USER, kind: 'message' })
    expect(verifyUnsubscribeToken(unsubscribeToken(USER, 'all'))).toEqual({ userId: USER, kind: 'all' })
  })

  it('round-trips the lifecycle switches', () => {
    for (const kind of ['likes_digest', 'reminders', 'winback'] as const) {
      expect(verifyUnsubscribeToken(unsubscribeToken(USER, kind))).toEqual({ userId: USER, kind })
    }
  })

  it('rejects a lifecycle token re-labelled as a different switch', () => {
    const [, , signature] = Buffer.from(unsubscribeToken(USER, 'winback'), 'base64url').toString('utf8').split(':')
    expect(verifyUnsubscribeToken(Buffer.from(`${USER}:likes_digest:${signature}`).toString('base64url'))).toBeNull()
    expect(verifyUnsubscribeToken(Buffer.from(`${USER}:picks_push:${signature}`).toString('base64url'))).toBeNull()
  })

  it('rejects a token whose user or kind was swapped', () => {
    const token = unsubscribeToken(USER, 'match')
    const [, , signature] = Buffer.from(token, 'base64url').toString('utf8').split(':')
    const otherUser = Buffer.from(`00000000-0000-0000-0000-000000000000:match:${signature}`).toString('base64url')
    const otherKind = Buffer.from(`${USER}:all:${signature}`).toString('base64url')
    expect(verifyUnsubscribeToken(otherUser)).toBeNull()
    expect(verifyUnsubscribeToken(otherKind)).toBeNull()
  })

  it('rejects tokens signed with a different secret', () => {
    const token = unsubscribeToken(USER, 'match')
    vi.stubEnv('APP_SECRET', 'a-completely-different-secret-value-000000')
    expect(verifyUnsubscribeToken(token)).toBeNull()
  })

  it('rejects garbage without throwing', () => {
    expect(verifyUnsubscribeToken('')).toBeNull()
    expect(verifyUnsubscribeToken('not-a-token')).toBeNull()
    expect(verifyUnsubscribeToken(Buffer.from(`${USER}:sms:abc`).toString('base64url'))).toBeNull()
  })
})
