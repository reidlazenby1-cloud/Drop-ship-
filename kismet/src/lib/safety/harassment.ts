/**
 * "Are you sure?" and "Does this bother you?": a small, client-side check for language aimed at the
 * other person. It only prompts (the sender can still send, the recipient can report in one tap); slurs
 * are already refused by the database (public.has_blocked_terms), so they are not repeated here.
 *
 * Patterns look for insults directed at "you", threats, telling someone to hurt themselves and
 * unwanted sexual demands. Swearing on its own ("this traffic is fucking awful"), self-talk ("I'm such
 * an idiot") and playful lines ("you're killing me") are left alone.
 */

export type HarassmentKind = 'insult' | 'threat' | 'self_harm' | 'sexual'

const INSULTS =
  'idiot|moron|loser|bitch|slut|whore|cunt|retard|skank|dumbass|dickhead|asshole|arsehole|prick|twat|wanker|hoe|thot|piece of shit|waste of space'
const ADJECTIVES = 'stupid|dumb|ugly|fat|disgusting|pathetic|worthless|useless|hideous|revolting|braindead|brain dead'
const NOUNS = 'bitch|cow|pig|loser|idiot|whore|slut|freak|creep|moron|cunt|thing'
const INTENSIFIERS =
  '(such an? |a |an |so |really |fucking |fuckin |fking |freaking |total |complete |absolute |literally |just |a fucking |an ugly |a stupid |a fat )*'

const RULES: { kind: HarassmentKind; re: RegExp }[] = [
  // "you're a loser", "you idiot", "your a bitch"
  { kind: 'insult', re: new RegExp(` (you|u|ya|youre|you re|you are|u r|ur|your) ${INTENSIFIERS}(${INSULTS}) `) },
  // "you're so ugly ..." (anything may follow once it's clearly about the person)
  { kind: 'insult', re: new RegExp(` (youre|you re|you are|u r|ya) ${INTENSIFIERS}(${ADJECTIVES}) `) },
  // "you ugly cow", "ur fat" at the end (never "your ugly sweater")
  { kind: 'insult', re: new RegExp(` (you|u|ur|your) ${INTENSIFIERS}(${ADJECTIVES})( (${NOUNS}))? $`) },
  { kind: 'insult', re: new RegExp(` (you|u) ${INTENSIFIERS}(${ADJECTIVES}) (${NOUNS}) `) },
  { kind: 'insult', re: / (fuck|screw) (you|u|off|yourself|urself) / },
  { kind: 'insult', re: / shut (the fuck )?up (you |u )?(bitch|slut|whore|idiot|loser|cunt) / },
  {
    kind: 'insult',
    re: / (no ?one|nobody) (will|would|could|is ever going to|is gonna) (ever )?(love|want|date|marry) (you|u) /,
  },
  { kind: 'insult', re: / (you|u) (deserve|deserved) to be (alone|single|hurt|raped|beaten) / },
  { kind: 'insult', re: / (too )?(ugly|fat) (to|for) (be )?(date|dating|love|loved|anyone) / },
  { kind: 'self_harm', re: / (kill|hang|off) (yourself|your self|urself) / },
  { kind: 'self_harm', re: / (kys|go die|you should die|u should die|go kill yourself) / },
  {
    kind: 'threat',
    re: / (i will|ill|i am going to|im going to|im gonna|i am gonna|i gonna) (kill|hurt|rape|stab|shoot|choke|strangle|punch) (you|u|your family|ur family) /,
  },
  { kind: 'threat', re: / (i|we) know where (you|u) (live|work|sleep) / },
  { kind: 'threat', re: / (you|u|youre|ur) (gonna|going to|will) (regret|pay for) (this|it|that) / },
  { kind: 'threat', re: / (watch|better watch) (your|ur) back / },
  {
    kind: 'sexual',
    re: / (send|show) (me )?(some |a |your |ur )?(nudes|noods|nude pics|nudez|tits|boobs|titties|pussy|dick|cock|naked pics) /,
  },
  { kind: 'sexual', re: / (sit on my (face|dick|cock)|suck my (dick|cock)|spread (your|ur) legs) / },
  { kind: 'sexual', re: / (i|ill|i will|i wanna|i want to|im gonna|im going to) (rape|pound) (you|u) / },
]

const LEET: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  $: 's',
  '!': 'i',
}

/** Lowercase words separated by single spaces; leetspeak undone and stretched letters ("stuuupid") squeezed. */
export function harassmentText(input: string): string {
  const words = input
    .slice(0, 2000)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['‘’`]/g, '')
    .split(/\s+/)
    .map((word) =>
      // Leetspeak only inside words that also have letters, so "2 cats" and "$40" stay as they are.
      /[a-z]/.test(word) ? word.replace(/[013457@$!]/g, (c) => LEET[c] ?? c) : word,
    )
    .join(' ')
  return ` ${words
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/([a-z])\1{2,}/g, '$1')
    .trim()} `
}

/** The first kind of hurtful language found, or null. */
export function detectHarassment(text: string | null | undefined): HarassmentKind | null {
  if (!text || !text.trim()) return null
  const normalized = harassmentText(text)
  for (const rule of RULES) if (rule.re.test(normalized)) return rule.kind
  return null
}

/** Copy for the sender's "Are you sure?" prompt. */
export const ARE_YOU_SURE_COPY: Record<HarassmentKind, string> = {
  insult: 'This might come across as hurtful. Want to say it differently?',
  threat: 'This could read as a threat. Messages like this break our guidelines and can get an account removed.',
  self_harm: 'Telling someone to hurt themselves breaks our guidelines and can get an account removed.',
  sexual: 'Explicit requests without an invitation are the most reported messages here. Want to say it differently?',
}
