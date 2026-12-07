/**
 * Opening-message normalization for the "same opener to many matches" signal.
 *
 * Copy-pasting one opener to every match is how scam scripts and spam bots work, so the database
 * (private.normalize_opener, a mirror of normalizeOpener) groups a member's openers after stripping
 * case, accents, punctuation and the recipient's name. The app's own suggested openers are the same for
 * everyone, so they never count; that list is seeded into private.suggested_openers from here and
 * parity.test.ts fails if an icebreaker line changes without it.
 */

/** Openers shorter than this (normalized) are too generic to say anything: "hey", "hi how are you". */
export const MIN_OPENER_LENGTH = 20

/** "We're both into {interest}. How did you get into it?" for any interest without its own line. */
export const SUGGESTED_OPENER_TEMPLATE = '^were both into [a-z0-9 ]+ how did you get into it$'

/** Fixed icebreaker lines (src/lib/icebreakers.ts), normalized. */
export const SUGGESTED_OPENERS: readonly string[] = [
  'beach people whats your favorite beach and why',
  'board game people what game turns you competitive',
  'brunch people sweet or savory and where',
  'cat people unite do you have one pictures are mandatory',
  'fellow baker whats your signature bake',
  'fellow coffee person where do you get your best cup in town',
  'fellow gamer what are you playing right now',
  'fellow photographer what do you love to shoot',
  'fellow runner whats your favorite route around here',
  'festival people best one youve been to',
  'gym people early riser or after work crowd',
  'i have a guess for the lie in your two truths want to hear it',
  'looks like were on the same page about what we want what does a great first date look like to you',
  'movie people what could you rewatch forever',
  'museum people whats the best exhibit youve seen',
  'plant people how many do you have and how many are thriving',
  'reality tv people which show are you watching right now no judgment',
  'road trip people whats the best one youve done',
  'we both camp tent van or cabin with wi fi',
  'we both cook whats the dish youd make to impress someone',
  'we both like karaoke whats your go to song',
  'we both like stand up whos the funniest comic youve seen live',
  'we both love a hike whats the best trail youve done near here',
  'we both love art whos an artist youd travel to see',
  'we both love live music best show youve ever been to',
  'we both love podcasts whats the one youd recommend to everyone',
  'we both love wine red white or whatevers open',
  'we both read whats the best book youve finished this year',
  'were both dog people is there a dog in your life or just in your dreams',
  'were both into new restaurants whats the best one youve tried lately',
  'were both into pizza hot take whats the best slice in town',
  'were both into sushi omakase or your go to roll',
  'were both into tacos wheres the best taco in town choose wisely',
  'were both into travel best place youve been and wheres next',
  'were both into true crime which case can you not stop thinking about',
  'whats the best thing that happened to you this week',
  'yoga people studio regular or living room flow',
]

function fold(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['‘’`´]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Lowercase words only, with the recipient's name replaced by "~" so "Hi Anna" and "Hi Ben" match. */
export function normalizeOpener(body: string, recipientName?: string | null): string {
  const text = ` ${fold(body)} `
  const name = fold(recipientName ?? '')
  return (name ? text.split(` ${name} `).join(' ~ ') : text).trim()
}

const TEMPLATE_RE = new RegExp(SUGGESTED_OPENER_TEMPLATE)

/** True for the app's own icebreakers, which many members send word for word. */
export function isSuggestedOpener(normalized: string): boolean {
  return SUGGESTED_OPENERS.includes(normalized) || TEMPLATE_RE.test(normalized)
}
