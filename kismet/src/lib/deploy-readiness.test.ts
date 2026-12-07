import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * Keeps the deploy docs honest as the code changes: every environment variable the app reads is
 * documented, the Stripe webhook events in the docs are the ones the handler acts on, and every
 * scheduled job is listed where the deploy guide tells you to check them.
 */
const root = fileURLToPath(new URL('../..', import.meta.url))
const read = (file: string) => readFileSync(path.join(root, file), 'utf8')

function sourceFiles(dir: string): string[] {
  return readdirSync(path.join(root, dir)).flatMap((name) => {
    const rel = path.join(dir, name)
    if (statSync(path.join(root, rel)).isDirectory()) return sourceFiles(rel)
    return /\.(ts|tsx|mts)$/.test(name) && !/\.test\.ts$/.test(name) ? [rel] : []
  })
}

/** Set by Node, Next.js or the test runner itself; nobody configures these. */
const RUNTIME = new Set(['NODE_ENV', 'NEXT_RUNTIME', 'NEXT_PHASE', 'CI'])
/** Local testing knobs: documented in .env.example, irrelevant to a deployment. */
const TEST_ONLY = new Set(['E2E_BASE_URL', 'PLAYWRIGHT_CHROMIUM_PATH', 'E2E_SCREENSHOTS_DIR'])

function envVarsReadByCode() {
  const files = [
    ...sourceFiles('src'),
    ...sourceFiles('scripts'),
    ...sourceFiles('e2e'),
    'next.config.ts',
    'playwright.config.ts',
  ]
  const patterns = [
    /process\.env\.([A-Z][A-Z0-9_]*)/g,
    /process\.env\[['"]([A-Z][A-Z0-9_]*)['"]\]/g,
    /(?:serverEnv|optionalServerEnv)\(\s*['"]([A-Z][A-Z0-9_]*)['"]/g,
  ]
  const found = new Map<string, string>()
  for (const file of files) {
    const text = read(file)
    for (const pattern of patterns) {
      for (const match of text.matchAll(pattern)) if (!found.has(match[1]!)) found.set(match[1]!, file)
    }
  }
  // Server secrets are read through a typed key list in env.ts; count every key in it.
  const keys = read('src/lib/env.ts').match(/type ServerKey =([\s\S]*?)\n\n/)?.[1] ?? ''
  for (const match of keys.matchAll(/'([A-Z][A-Z0-9_]*)'/g))
    if (!found.has(match[1]!)) found.set(match[1]!, 'src/lib/env.ts')
  for (const name of RUNTIME) found.delete(name)
  return found
}

describe('deploy readiness', () => {
  const vars = envVarsReadByCode()

  it('finds the environment variables the app reads', () => {
    // A guard against the scan silently matching nothing.
    for (const name of [
      'NEXT_PUBLIC_SUPABASE_URL',
      'SUPABASE_SECRET_KEY',
      'APP_SECRET',
      'CRON_SECRET',
      'VAPID_PRIVATE_KEY',
    ]) {
      expect(vars.has(name), name).toBe(true)
    }
  })

  it('documents every environment variable in .env.example', () => {
    const documented = new Set([...read('.env.example').matchAll(/^#?\s*([A-Z][A-Z0-9_]*)=/gm)].map((m) => m[1]))
    const missing = [...vars]
      .filter(([name]) => !documented.has(name))
      .map(([name, file]) => `${name} (read in ${file})`)
    expect(missing).toEqual([])
  })

  it('mentions every deployment setting in docs/DEPLOY.md', () => {
    const guide = read('docs/DEPLOY.md')
    const missing = [...vars.keys()].filter((name) => !TEST_ONLY.has(name) && !guide.includes(`\`${name}\``))
    expect(missing).toEqual([])
  })

  it('subscribes the Stripe webhook to exactly the events the handler acts on', () => {
    const handled = [...read('src/app/api/stripe/webhook/route.ts').matchAll(/case '([a-z_.]+)':/g)].map((m) => m[1])
    const setup = read('scripts/stripe-setup.ts').match(/WEBHOOK_EVENTS[^=]*=\s*\[([\s\S]*?)\]/)?.[1] ?? ''
    const subscribed = [...setup.matchAll(/'([a-z_.]+)'/g)].map((m) => m[1])
    expect(handled.length).toBeGreaterThan(0)
    expect([...subscribed].sort()).toEqual([...handled].sort())

    const guide = read('docs/DEPLOY.md')
    for (const event of handled) expect(guide, `DEPLOY.md lists ${event}`).toContain(`\`${event}\``)
  })

  it('lists every scheduled job in docs/DEPLOY.md', () => {
    const migrations = readdirSync(path.join(root, 'supabase/migrations')).filter((f) => f.endsWith('.sql'))
    const jobs = new Set<string>()
    for (const file of migrations) {
      const sql = read(path.join('supabase/migrations', file))
      for (const match of sql.matchAll(/cron\.schedule\(\s*'([^']+)'/g)) jobs.add(match[1]!)
      for (const match of sql.matchAll(/cron\.unschedule\(\s*'([^']+)'/g)) jobs.delete(match[1]!)
    }
    expect(jobs.size).toBeGreaterThan(0)
    const guide = read('docs/DEPLOY.md')
    const missing = [...jobs].filter((job) => !guide.includes(`\`${job}\``))
    expect(missing).toEqual([])
  })
})
