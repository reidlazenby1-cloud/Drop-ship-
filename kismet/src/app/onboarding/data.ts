import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { cleanShares, type AnswerShares } from '@/components/onboarding/flow-steps'

/**
 * Same Page answer shares for the quiz ("you and 34% of members said the same"). Aggregate, nothing
 * personal, so one copy is cached for an hour and shared by everyone. Empty until there are enough members;
 * if the database can't answer, the quiz simply shows no numbers and we retry in a few minutes.
 */
export async function getAnswerShares(): Promise<AnswerShares> {
  'use cache'
  cacheTag('answer-shares')
  try {
    const { data, error } = await createAdminClient().rpc('same_page_answer_shares')
    if (error) throw error
    cacheLife('hours')
    return cleanShares(data)
  } catch (error) {
    console.error('[onboarding] answer shares unavailable:', error instanceof Error ? error.message : error)
    cacheLife('minutes')
    return {}
  }
}
