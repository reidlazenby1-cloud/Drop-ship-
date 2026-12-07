import { describe, expect, it, vi } from 'vitest'
import { checkHealth } from './check'

const base = { supabaseUrl: 'https://project.supabase.co', publishableKey: 'sb_publishable_test' }

function respond(status: number) {
  return vi.fn<typeof fetch>(async () => new Response(null, { status, headers: { 'content-range': '0-0/*' } }))
}

describe('checkHealth', () => {
  it('reports ok when the database answers', async () => {
    const fetch = respond(200)
    const report = await checkHealth({ ...base, fetch })
    expect(report).toMatchObject({ status: 'ok', database: 'ok' })
    expect(report.latencyMs).toBeGreaterThanOrEqual(0)

    // One cheap, public read with the publishable key: no secret, no private table.
    expect(fetch).toHaveBeenCalledTimes(1)
    const [url, init] = fetch.mock.calls[0]!
    expect(String(url)).toBe('https://project.supabase.co/rest/v1/interests?select=id&limit=1')
    expect(init?.method).toBe('HEAD')
    expect(new Headers(init?.headers).get('apikey')).toBe('sb_publishable_test')
  })

  it('reports unreachable when the database returns an error', async () => {
    const report = await checkHealth({ ...base, fetch: respond(503) })
    expect(report).toMatchObject({ status: 'unavailable', database: 'unreachable' })
  })

  it('reports unreachable when the network fails, without leaking the error', async () => {
    const failing = vi.fn<typeof fetch>(async () => {
      throw new TypeError('getaddrinfo ENOTFOUND internal-db.example')
    })
    const report = await checkHealth({ ...base, fetch: failing })
    expect(report).toMatchObject({ status: 'unavailable', database: 'unreachable' })
    expect(JSON.stringify(report)).not.toContain('internal-db')
  })

  it('gives up on a hung database after the timeout', async () => {
    const hang = vi.fn<typeof fetch>(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
        }),
    )
    const started = Date.now()
    const report = await checkHealth({ ...base, fetch: hang, timeoutMs: 50 })
    expect(report).toMatchObject({ status: 'unavailable', database: 'unreachable' })
    expect(Date.now() - started).toBeLessThan(2_000)
  })

  it('reports not configured without calling out when Supabase settings are missing', async () => {
    const fetch = respond(200)
    const report = await checkHealth({ supabaseUrl: '', publishableKey: '', fetch })
    expect(report).toEqual({ status: 'unavailable', database: 'not_configured', latencyMs: 0 })
    expect(fetch).not.toHaveBeenCalled()
  })
})
