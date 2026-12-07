/**
 * The prompt coach: plain rules, no model. It reads an answer as it's typed and suggests one thing at a
 * time, most useful first: say a little more, swap a phrase everyone uses, add a detail, give them
 * something to reply to. It never blocks saving; it only ever suggests.
 *
 * The ideas are written for each prompt in the catalog (supabase/migrations/*_catalog_data.sql). They're
 * starting points, never inserted for the member: a profile full of our examples would read like everyone
 * else's.
 */

export type CoachTipId = 'short' | 'generic' | 'specific' | 'hook'

export type CoachTip = {
  id: CoachTipId
  title: string
  body: string
  /** A rewrite idea to borrow from. */
  idea: string
}

export type CoachResult = { state: 'empty' } | { state: 'tip'; tip: CoachTip } | { state: 'strong'; message: string }

/** Under this many characters or words, an answer gives people too little to go on. */
export const SHORT_CHARS = 25
export const SHORT_WORDS = 5

type PromptMeta = {
  ideas: readonly [string, string, ...string[]]
  /** The prompt itself invites a reply (a game, a hot take, "ask me"), so it needs no extra hook. */
  hooked?: boolean
}

export const PROMPT_IDEAS: Record<string, PromptMeta> = {
  typical_sunday: {
    ideas: [
      'A long run by the river, then a very slow breakfast. What’s your go-to brunch order?',
      'Farmers market at 9, a nap by 2, and a pot of chili big enough for the whole street.',
    ],
  },
  weirdly_good_at: {
    ideas: [
      'Guessing the year a song came out, within two years. Test me.',
      'Parallel parking a van on the first try. Applause is welcome.',
    ],
  },
  friends_say: {
    ideas: [
      'The one with snacks, a phone charger and a backup plan for the backup plan.',
      '“Will text you the recipe, then ask how it turned out.”',
    ],
  },
  lately_obsessed: {
    ideas: [
      'Finding the crispiest dumplings in town. Current leader: a tiny place by the station. Recommendations?',
      'Throwing pottery. Six mugs in, and two of them hold water.',
    ],
  },
  happy_place: {
    ideas: [
      'Second row of a small comedy club on a Tuesday night.',
      'A porch, a thunderstorm and a book I can’t put down. What’s yours?',
    ],
  },
  proud_of: {
    ideas: [
      'Ran my first half marathon at 31, after years of saying I never would.',
      'Taught my grandma to video call. Now she rings every Sunday at 8 a.m. sharp.',
    ],
  },
  this_year: {
    ideas: [
      'Make fresh pasta without a recipe. Taste testers welcome.',
      'See the northern lights. Iceland in February, who’s in?',
    ],
  },
  little_things: {
    ideas: [
      'The first sip of coffee on a cold morning, and a dog that leans on you.',
      'When the barista remembers my order. Small-town fame.',
    ],
  },
  looking_for: {
    ideas: [
      'Gets competitive at board games but loses gracefully. Mostly.',
      'Wants to try the new ramen place on a Tuesday, just because.',
    ],
    hooked: true,
  },
  first_date: {
    ideas: [
      'Tacos from a truck, then a walk to find the best sunset spot. You pick dessert.',
      'A used bookstore where we each pick a book for the other, under $10.',
    ],
  },
  win_me_over: {
    ideas: [
      'You have a strong opinion about the best taco in town and you’re ready to prove it.',
      'You send me a song and tell me exactly which part to listen for.',
    ],
    hooked: true,
  },
  green_flags: {
    ideas: [
      'Texts when they say they will. Kind to waiters. Laughs at their own bad jokes.',
      'Has a friend they’ve known for twenty years.',
    ],
    hooked: true,
  },
  soft_dealbreaker: {
    ideas: ['Not liking dogs. Mine is very persuasive, though.', 'Thinking breakfast is optional. We’d need to talk.'],
    hooked: true,
  },
  love_language: {
    ideas: ['A playlist made just for your drive home.', 'Showing up with soup when you’re sick, no questions asked.'],
  },
  together_we: {
    ideas: [
      'Finally work through every bakery on my list. Yes, there’s a spreadsheet.',
      'Take a cooking class and pretend we didn’t burn the risotto.',
    ],
    hooked: true,
  },
  get_along_if: {
    ideas: [
      'You’re up for a last-minute road trip with no plan beyond snacks.',
      'You’ll do the Sunday crossword with me and not look up the answers.',
    ],
    hooked: true,
  },
  two_truths: {
    ideas: [
      'I’ve met an astronaut. I can juggle five balls. I’ve never seen Star Wars. Guess the lie.',
      'I won a pie-eating contest. I speak three languages. I’ve been to every state. Which one’s false?',
    ],
    hooked: true,
  },
  unpopular_opinion: {
    ideas: [
      'Breakfast for dinner beats dinner for dinner. Fight me.',
      'Summer is overrated. Give me sweater weather any day.',
    ],
    hooked: true,
  },
  food_take: {
    ideas: [
      'Pineapple on pizza is correct, and I will defend it on a first date.',
      'Cereal is a soup. Change my mind.',
    ],
    hooked: true,
  },
  karaoke_song: {
    ideas: [
      '“Total Eclipse of the Heart”, hair flip included. Duet partner wanted.',
      'Anything by ABBA. I take requests.',
    ],
  },
  ask_me_about: {
    ideas: [
      'The time I got lost in Lisbon and found the best pastry of my life.',
      'Why I own four different kinds of rice.',
    ],
    hooked: true,
  },
  comfort_show: {
    ideas: [
      'Any cozy mystery set in a small town. Third rewatch and counting.',
      'Baking competitions. I get emotional about soggy bottoms.',
    ],
  },
  bucket_list: {
    ideas: [
      'Seeing the northern lights from a hot tub. Who’s in?',
      'Learning to surf before I turn 35. First lesson is booked for June.',
    ],
  },
  dinner_guest: {
    ideas: [
      'My grandma, and she’s cooking. She’d quiz you, in a nice way.',
      'A famous chef, so they can tell me what I’m doing wrong.',
    ],
  },
}

const FALLBACK: PromptMeta = {
  ideas: [
    'Name a real place, a person or a number: details are what people reply to.',
    'Tell a tiny story: where you were, what happened, how it ended.',
  ],
}

export function promptIdeas(promptId: string): readonly string[] {
  return (PROMPT_IDEAS[promptId] ?? FALLBACK).ideas
}

/** Phrases that appear on so many profiles they stop meaning anything, each with a better direction. */
const GENERIC: { pattern: RegExp; title: string; body: string; idea: string }[] = [
  {
    pattern:
      /\b(love|like|enjoy|into|passion for)\s+(to\s+)?travel(l?ing)?\b|\bwanderlust\b|\btravel(l?ing)? is (my|life)\b/,
    title: 'Everyone loves to travel',
    body: 'Name one trip only you took, or the next one you’re planning.',
    idea: 'Still thinking about a night market in Taipei. Where should I go next?',
  },
  {
    pattern: /\bwork hard,?\s*(and\s+)?play hard(er)?\b/,
    title: '“Work hard, play hard” is on a lot of profiles',
    body: 'Say what the playing part actually looks like.',
    idea: 'Weekdays are spreadsheets. Saturdays are a 6 a.m. trail run and a huge breakfast.',
  },
  {
    pattern: /\bpartners? in crime\b/,
    title: 'Partner in crime for what?',
    body: 'Name the plan you want company for.',
    idea: 'Looking for someone to split dessert with and take the long way home.',
  },
  {
    pattern: /\b(love|like|loves|likes)\s+to\s+laugh\b|\bmakes? me laugh\b|\b(good|great)\s+sense of humou?r\b/,
    title: 'Everyone likes to laugh',
    body: 'Show your sense of humor instead of naming it.',
    idea: 'Anyone who can do a decent impression of their mom.',
  },
  {
    pattern: /\bfoodie\b/,
    title: 'Name the dish',
    body: 'What would you cross town for?',
    idea: 'I’ll drive 40 minutes for good dumplings. Current favorite: pork and chive.',
  },
  {
    pattern: /\bnetflix\s+and\s+chill\b/,
    title: 'Give them more than Netflix',
    body: 'Which show, and what would you argue about?',
    idea: 'Third rewatch of a cozy mystery. Taking recommendations for the fourth.',
  },
  {
    pattern: /\bjust ask\b|^\s*ask( me)?[.!]*\s*$/,
    title: '“Just ask” hands the work back',
    body: 'Give them the first question for free.',
    idea: 'Ask me about the time I got lost in Lisbon.',
  },
  {
    pattern: /\b(good|positive|great)\s+vibes(\s+only)?\b/,
    title: 'Vibes are hard to picture',
    body: 'Describe one moment that has the vibe.',
    idea: 'Windows down, a good playlist and nowhere to be on a Sunday.',
  },
  {
    pattern: /\bno drama\b|\bdrama[- ]free\b|\bno games\b/,
    title: 'Lead with what you want',
    body: 'What you don’t want reads like a warning. Say what you do want.',
    idea: 'Someone who texts back and means it when they say “let’s do this again”.',
  },
  {
    pattern: /\bfluent in sarcasm\b|\bsarcasm is my\b/,
    title: 'Show the wit',
    body: 'One funny line proves it better than saying so.',
    idea: 'My most-used kitchen appliance is the smoke alarm.',
  },
  {
    pattern: /\blive,?\s*laugh,?\s*love\b/,
    title: 'Make it yours',
    body: 'Swap the slogan for something that happened to you.',
    idea: 'Last month I learned to make bread. The neighbors now know me as the bread person.',
  },
  {
    pattern: /\b(love|like|looking for|up for|seeking)\s+(an?\s+|new\s+)?adventures?\b|\badventurous\b/,
    title: 'Adventurous how?',
    body: 'Name the last adventure, big or small.',
    idea: 'Last month: a sunrise hike, then a diner breakfast by 9.',
  },
  {
    pattern: /\bgo(ing)? out\b.*\bstay(ing)? in\b|\bstay(ing)? in\b.*\bgo(ing)? out\b/,
    title: 'Most people like both',
    body: 'Pick the best version of one and describe it.',
    idea: 'A perfect night in: homemade pizza, a board game and someone who’s a sore winner.',
  },
  {
    pattern: /\b(easy[- ]?going|laid[- ]?back|down[- ]to[- ]earth)\b/,
    title: 'Show it, don’t say it',
    body: 'What does easygoing look like on a Saturday?',
    idea: 'Plans fell through? Great, there’s a taco truck around the corner.',
  },
  {
    pattern:
      /\b(honest|loyal|kind|genuine|caring|nice|respectful|trustworthy)\b.*\b(honest|loyal|kind|genuine|caring|nice|respectful|trustworthy)\b/,
    title: 'Almost everyone asks for this',
    body: 'Pick one small, real thing you notice in someone.',
    idea: 'Texts when they say they will. Kind to waiters.',
  },
  {
    pattern: /\b(family|friends|family and friends)\s+(is|are|means)\s+(everything|important|my world)\b/,
    title: 'Tell a family story instead',
    body: 'A small scene says more than “family is everything”.',
    idea: 'Sunday dinner at my sister’s: loud, long and absolutely mandatory.',
  },
  {
    pattern: /\b(i'?m\s+|i am\s+)?(just\s+)?an?\s+simple\s+(guy|girl|man|woman|person)\b/,
    title: 'Simple how?',
    body: 'Name the simple thing that makes your day.',
    idea: 'Give me a hammock, a cold drink and a podcast about shipwrecks.',
  },
  {
    pattern: /\bhere for a good time\b/,
    title: 'What’s a good time to you?',
    body: 'Describe one.',
    idea: 'Live music in a tiny bar, then pancakes at midnight.',
  },
  {
    pattern:
      /\b(not sure what to (put|write|say)|idk|i don'?t know( what to (put|write|say))?)\b|^\s*(anything|everything|whatever|the usual|nothing|n\/?a|lol|haha)[.!]*\s*$/,
    title: 'Not sure what to say?',
    body: 'Start with last weekend: where you were and the best part.',
    idea: 'Saturday I finally tried climbing. My forearms are still recovering.',
  },
]

/** Words that sound nice but paint no picture. An answer made mostly of these needs one concrete detail. */
const VAGUE = new Set([
  'fun',
  'funny',
  'nice',
  'good',
  'great',
  'cool',
  'awesome',
  'amazing',
  'interesting',
  'things',
  'thing',
  'stuff',
  'everything',
  'anything',
  'something',
  'someone',
  'somebody',
  'people',
  'person',
  'life',
  'new',
  'different',
  'chill',
  'vibes',
  'vibe',
  'kind',
  'genuine',
  'real',
  'honest',
  'loyal',
  'positive',
  'happy',
  'happiness',
  'cute',
  'sweet',
  'smart',
  'caring',
  'adventures',
  'adventure',
  'experiences',
  'moments',
  'memories',
  'times',
  'time',
  'lots',
  'lot',
  'whatever',
  'random',
  'normal',
  'simple',
  'outgoing',
  'friendly',
  'spontaneous',
  'open',
  'minded',
  'passionate',
  'ambitious',
  'fine',
])

const STOP = new Set([
  'a',
  'an',
  'the',
  'and',
  'or',
  'but',
  'so',
  'to',
  'of',
  'in',
  'on',
  'at',
  'for',
  'with',
  'from',
  'by',
  'as',
  'about',
  'into',
  'i',
  'im',
  "i'm",
  'me',
  'my',
  'mine',
  'myself',
  'you',
  'your',
  'we',
  'us',
  'our',
  'they',
  'them',
  'it',
  'its',
  'is',
  'am',
  'are',
  'was',
  'were',
  'be',
  'been',
  'being',
  'do',
  'does',
  'did',
  'have',
  'has',
  'had',
  'that',
  'this',
  'these',
  'those',
  'who',
  'what',
  'which',
  'when',
  'where',
  'how',
  'just',
  'really',
  'very',
  'too',
  'also',
  'all',
  'some',
  'any',
  'can',
  'will',
  'would',
  'should',
  'could',
  'like',
  'love',
  'enjoy',
  'want',
  'get',
  'go',
  'going',
  'make',
  'more',
  'most',
  'much',
  'always',
  'never',
  'not',
  'no',
  'yes',
  'if',
  'then',
  'than',
  'there',
  'here',
  'up',
  'out',
])

/** Signals that a reply is invited: a question, talking to the reader, a dare or a debate. */
const HOOK =
  /\?|\b(you|your|you're|youre|yours|we|we're|let's|lets|us|together|guess|bet|dare|convince|change my mind|fight me|prove|debate|teach me|show me|tell me|recommend|recommendations|best|worst|better than|overrated|underrated|hot take|controversial|vs\.?|versus|who's in|whos in|race you|challenge)\b/i

function words(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}']+/gu) ?? []
}

/** Digits, quoted titles, or a capitalized word that doesn't start a sentence (a place, a name, a band). */
export function hasConcreteDetail(answer: string): boolean {
  if (/\d/.test(answer)) return true
  if (/["“”].{2,}["“”]/.test(answer)) return true
  const tokens = answer.split(/\s+/).filter(Boolean)
  return tokens.some((token, i) => {
    if (i === 0) return false
    if (/[.!?:;]["”')]*$/.test(tokens[i - 1]!)) return false
    const word = token.replace(/^["“'(]+|[^\p{L}]+$/gu, '')
    // "Lisbon", "ABBA"; never the pronoun I.
    return /^\p{Lu}(\p{Ll}|\p{Lu}+$)/u.test(word) && word !== 'I' && !/^I'/.test(word)
  })
}

/** True when most of the meaningful words are vague ones and nothing concrete anchors them. */
export function isVague(answer: string): boolean {
  if (hasConcreteDetail(answer)) return false
  const content = words(answer).filter((w) => !STOP.has(w))
  if (content.length === 0) return false
  const vague = content.filter((w) => VAGUE.has(w)).length
  return vague / content.length >= 0.5
}

export function hasHook(answer: string): boolean {
  return HOOK.test(answer)
}

/** Picks the idea to show, rotating with `seed` so "another idea" can cycle through them. */
/**
 * A rewrite idea for this prompt. Ideas too close to what's already written are skipped, and `prefer` narrows
 * the list (for the hook tip, to ideas that themselves invite a reply) when anything is left.
 */
function ideaFor(promptId: string, seed: number, answer = '', prefer?: (idea: string) => boolean): string {
  const all = promptIdeas(promptId)
  const key = (text: string) =>
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '')
      .slice(0, 24)
  const fresh = answer ? all.filter((idea) => key(idea) !== key(answer)) : all
  const base = fresh.length ? fresh : all
  const preferred = prefer ? base.filter(prefer) : base
  const ideas = preferred.length ? preferred : base
  return ideas[Math.abs(seed) % ideas.length]!
}

/**
 * One suggestion for an answer, or a nod when it's already strong.
 * @param seed rotates the rewrite idea (the "another idea" button)
 */
export function coachAnswer(promptId: string, rawAnswer: string, seed = 0): CoachResult {
  const answer = rawAnswer.replace(/\s+/g, ' ').trim()
  if (!answer) return { state: 'empty' }
  const normalized = answer.toLowerCase().replace(/[’]/g, "'")

  const generic = GENERIC.find((g) => g.pattern.test(normalized))
  if (generic) {
    return {
      state: 'tip',
      tip: {
        id: 'generic',
        title: generic.title,
        body: generic.body,
        idea: seed % 2 === 0 ? generic.idea : ideaFor(promptId, seed, answer),
      },
    }
  }

  if (answer.length < SHORT_CHARS || words(answer).length < SHORT_WORDS) {
    return {
      state: 'tip',
      tip: {
        id: 'short',
        title: 'Give them a little more',
        body: 'One more detail turns an answer into an opener.',
        idea: ideaFor(promptId, seed, answer),
      },
    }
  }

  if (isVague(answer)) {
    return {
      state: 'tip',
      tip: {
        id: 'specific',
        title: 'Add one detail only you would say',
        body: 'A place, a name, a number or a tiny story is what people reply to.',
        idea: ideaFor(promptId, seed, answer),
      },
    }
  }

  if (!PROMPT_IDEAS[promptId]?.hooked && !hasHook(answer)) {
    return {
      state: 'tip',
      tip: {
        id: 'hook',
        title: 'Leave them an opening',
        body: 'End with a question, a hot take or a dare, so replying is easy.',
        idea: ideaFor(promptId, seed, answer, hasHook),
      },
    }
  }

  return { state: 'strong', message: 'Specific and easy to reply to. Nice.' }
}

/** A gentle nudge when all three prompts come from the same category. */
export function promptMixTip(categories: (string | null | undefined)[]): string | null {
  const picked = categories.filter((c): c is string => Boolean(c))
  if (picked.length < 3) return null
  return new Set(picked).size === 1
    ? 'Mix it up: one about you, one about dating and one just for fun gives people more ways in.'
    : null
}
