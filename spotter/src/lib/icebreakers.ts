import type { CardPrompt } from '@/lib/types'
import { FOCUS, WINDOWS, type SyncFacts } from '@/lib/training'

function clip(text: string, max = 48) {
  const clean = text
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!?]+$/, '')
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean
}

const TEMPLATES: Record<string, (answer: string) => string> = {
  pr_proudest: (a) => `"${clip(a)}" is a serious PR. What's the next one on the board?`,
  controversial_gym_take: (a) => `Hot take accepted: "${clip(a)}". Defend it over coffee?`,
  walkout_song: (a) => `${clip(a, 36)} as a walkout song is a statement. What lift do you save it for?`,
  lift_secretly_bad: (a) => `Respect for admitting "${clip(a)}". Want a spotter for that one?`,
  pre_workout_ritual: (a) => `"${clip(a)}" before every session? Walk me through the ritual.`,
  rest_day: (a) => `Rest day plan: ${clip(a)}. Is there room for one more?`,
  gym_green_flag: (a) => `"${clip(a)}" is the bar. What else makes the list?`,
  gym_red_flag: (a) => `"${clip(a)}" is criminal. What's the worst one you've seen in person?`,
  cardio_is: (a) => `Cardio is "${clip(a)}"? I need the full story.`,
  dont_talk_until: (a) => `Noted: no talking until ${clip(a, 40)}. When does the window open?`,
  gym_pet_peeve: (a) => `"${clip(a)}" would ruin my session too. Ever called someone out?`,
  post_workout_meal: (a) => `${clip(a, 40)} post-workout? Where's the best one in town?`,
  training_for: (a) => `Training for ${clip(a, 40)}? How's prep going?`,
  spot_me_while: (a) => `I'll spot you while you ${clip(a, 40).replace(/^I\s+/i, '')}. Deal?`,
  leg_day: (a) => `"${clip(a)}". What's your leg day non-negotiable?`,
  fall_for_you_if: (a) => `Challenge accepted: ${clip(a, 44)}. Where do I sign up?`,
  first_date: (a) => `"${clip(a)}" sounds like a perfect first date. This week?`,
  looking_for: (a) => `Someone who ${clip(a, 40).replace(/^someone who\s+/i, '')}. What does that look like for you?`,
  together_we_could: (a) => `Together we could ${clip(a, 40).replace(/^together we could\s+/i, '')}. When do we start?`,
  two_truths: () => `Okay, my guess for the lie in your two truths... Am I close?`,
  spot_me_if: (a) => `Spot you if I ${clip(a, 40).replace(/^you\s+/i, '')}? Checking boxes over here.`,
  non_gym_obsession: (a) => `"${clip(a)}" is a great obsession. How deep does it go?`,
  perfect_sunday: (a) => `${clip(a, 44)} is my kind of Sunday. Which part is non-negotiable?`,
  unpopular_opinion: (a) => `"${clip(a)}". Bold. I have follow-up questions.`,
  simple_pleasures: (a) => `"${clip(a)}" is underrated. What's another one?`,
  brag_all_day: (a) => `Brag away: ${clip(a, 44)}. Proof required.`,
}

/** Three openers built from the other person's prompts and your shared Split Sync facts. */
export function buildIcebreakers(name: string, prompts: CardPrompt[], facts: SyncFacts): string[] {
  const out: string[] = []
  for (const prompt of prompts) {
    const template = TEMPLATES[prompt.prompt_id]
    out.push(template ? template(prompt.answer) : `"${clip(prompt.answer)}". Tell me more, ${name}.`)
  }
  const syncLine = facts.sameDays.length
    ? `We both hit ${FOCUS[facts.sameDays[0]!.focus].label.toLowerCase()} on ${facts.sameDays[0]!.day}. Same gym or rival gyms?`
    : facts.sharedRest.length
      ? `We both rest on ${facts.sharedRest[0]}. Coffee on the next one?`
      : facts.sameWindow
        ? `Fellow member of the ${WINDOWS[facts.sameWindow].crew}. What's your go-to session?`
        : `Our splits barely overlap. Convince me yours is better.`
  return [out[0], syncLine, out[1] ?? out[2]].filter((x): x is string => Boolean(x)).slice(0, 3)
}
