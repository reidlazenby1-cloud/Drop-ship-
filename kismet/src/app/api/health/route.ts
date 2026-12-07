import { connection, NextResponse } from 'next/server'
import { publicEnv } from '@/lib/env'
import { checkHealth } from './check'

/**
 * Liveness and readiness for uptime monitors and deploy checks: 200 when the app is serving and the
 * database answers, 503 otherwise. Public, secret-free, and never cached anywhere, so every request
 * really reaches the database.
 */
const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' }

async function run() {
  // Answer at request time: a prerendered (build-time) health check would always say "ok".
  await connection()
  return checkHealth({ supabaseUrl: publicEnv.supabaseUrl, publishableKey: publicEnv.supabasePublishableKey })
}

export async function GET() {
  const report = await run()
  return NextResponse.json(report, { status: report.status === 'ok' ? 200 : 503, headers: NO_STORE })
}

/** Some monitors only send HEAD: same check, no body. */
export async function HEAD() {
  const report = await run()
  return new Response(null, { status: report.status === 'ok' ? 200 : 503, headers: NO_STORE })
}
