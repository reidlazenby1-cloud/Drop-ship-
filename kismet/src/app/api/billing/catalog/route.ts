import { NextResponse } from 'next/server'
import { getPacks, getPlans } from '@/lib/server/billing'

/** Current plan and pack prices for in-app sheets (cached from Stripe; nothing personal). */
export async function GET() {
  const [{ plans, live }, { packs }] = await Promise.all([getPlans(), getPacks()])
  return NextResponse.json({ plans, packs, live }, { headers: { 'Cache-Control': 'private, max-age=300' } })
}
