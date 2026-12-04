import type { CompatScore } from '@/lib/compat'
import type { CardPrompt } from '@/lib/types'

function clip(text: string, max = 48) {
  const clean = text
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!?…]+$/, '')
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean
}

/** "Is curious and kind" reads as "is curious and kind" mid-sentence; "I" and names keep their capitals. */
function lowerFirst(text: string) {
  return /^[A-Z][a-z]/.test(text) && !/^I\b/.test(text) ? text[0]!.toLowerCase() + text.slice(1) : text
}

/** Answers often repeat the prompt ("Someone who..."); drop that so the opener reads naturally. */
function glue(answer: string, lead: RegExp, max = 40) {
  return lowerFirst(clip(answer.replace(lead, ''), max))
}

const TEMPLATES: Record<string, (answer: string) => string> = {
  typical_sunday: (a) => `"${clip(a, 44)}" sounds like a great Sunday. Which part is non-negotiable?`,
  weirdly_good_at: (a) => `Weirdly good at ${glue(a, /^i'?m\s+/i)}? I'm going to need a demonstration.`,
  friends_say: (a) => `"${clip(a)}" is high praise. What's the story your friends would tell to prove it?`,
  lately_obsessed: (a) => `Obsessed with ${glue(a, /^(i'?m\s+)?obsessed with\s+/i)}? Okay, sell me on it.`,
  happy_place: (a) => `"${clip(a)}" sounds perfect. When were you last there?`,
  proud_of: (a) => `"${clip(a)}" is a big deal. How did that happen?`,
  this_year: (a) => `How's "${clip(a, 44)}" going so far?`,
  little_things: (a) => `"${clip(a)}". Same. What else is on the list?`,
  looking_for: (a) => `Someone who ${glue(a, /^someone who\s+/i)}. What does that look like day to day?`,
  first_date: (a) => `"${clip(a, 44)}" sounds like a great first date. Where would you take me?`,
  win_me_over: (a) => `Noted: ${glue(a, /^(you'?ll win me over )?if\s+/i, 44)}. How am I doing so far?`,
  green_flags: (a) => `"${clip(a)}" are great green flags. Which one matters most to you?`,
  soft_dealbreaker: (a) => `"${clip(a)}" as a soft dealbreaker. How soft are we talking?`,
  love_language: (a) => `"${clip(a)}" is a lovely love language. What's the best one you've ever received?`,
  together_we: (a) => `Together we could ${glue(a, /^together we could\s+/i)}. Where do we start?`,
  get_along_if: (a) => `We'll get along if ${glue(a, /^(we'?ll get along )?if\s+/i)}? I think I qualify.`,
  two_truths: () => `I have a guess for the lie in your two truths. Want to hear it?`,
  unpopular_opinion: (a) => `"${clip(a)}". Bold. I have follow-up questions.`,
  food_take: (a) => `"${clip(a)}"? We need to settle this over dinner.`,
  karaoke_song: (a) => `${clip(a, 40)} at karaoke is a power move. Do you do the choreography too?`,
  ask_me_about: (a) => `Okay, I'm asking: ${glue(a, /^ask me about\s+/i, 44)}. Go.`,
  comfort_show: (a) => `${clip(a, 40)} on repeat? Which episode do you always start with?`,
  bucket_list: (a) => `"${clip(a)}" is a great one. What's stopping you?`,
  dinner_guest: (a) => `${clip(a, 40)} as a dinner guest is a great call. What would you ask first?`,
}

/** Openers for the most common shared interests; everything else gets the generic line below. */
const SHARED: Record<string, string> = {
  coffee: 'Fellow coffee person. Where do you get your best cup in town?',
  dogs: "We're both dog people. Is there a dog in your life, or just in your dreams?",
  cats: 'Cat people unite. Do you have one? Pictures are mandatory.',
  travel: "We're both into travel. Best place you've been, and where's next?",
  hiking: "We both love a hike. What's the best trail you've done near here?",
  live_music: "We both love live music. Best show you've ever been to?",
  cooking: "We both cook. What's the dish you'd make to impress someone?",
  baking: "Fellow baker. What's your signature bake?",
  foodie: "We're both into new restaurants. What's the best one you've tried lately?",
  brunch: 'Brunch people. Sweet or savory, and where?',
  reading: "We both read. What's the best book you've finished this year?",
  movies: 'Movie people. What could you rewatch forever?',
  board_games: 'Board game people. What game turns you competitive?',
  wine: "We both love wine. Red, white or whatever's open?",
  running: "Fellow runner. What's your favorite route around here?",
  gym: 'Gym people. Early riser or after-work crowd?',
  yoga: 'Yoga people. Studio regular or living room flow?',
  tacos: "We're both into tacos. Where's the best taco in town? Choose wisely.",
  pizza: "We're both into pizza. Hot take: what's the best slice in town?",
  karaoke: "We both like karaoke. What's your go-to song?",
  road_trips: "Road trip people. What's the best one you've done?",
  comedy: "We both like stand-up. Who's the funniest comic you've seen live?",
  gaming: 'Fellow gamer. What are you playing right now?',
  plants: 'Plant people. How many do you have, and how many are thriving?',
  beach: "Beach people. What's your favorite beach, and why?",
  camping: 'We both camp. Tent, van or cabin with Wi-Fi?',
  podcasts: "We both love podcasts. What's the one you'd recommend to everyone?",
  sushi: "We're both into sushi. Omakase or your go-to roll?",
  festivals: "Festival people. Best one you've been to?",
  photography: 'Fellow photographer. What do you love to shoot?',
  art: "We both love art. Who's an artist you'd travel to see?",
  museums: "Museum people. What's the best exhibit you've seen?",
  true_crime: "We're both into true crime. Which case can you not stop thinking about?",
  reality_tv: 'Reality TV people. Which show are you watching right now? No judgment.',
}

/**
 * Up to three openers: one from their first prompt, one from what you have in common (a shared
 * interest, or being on the same page about what you want), and one from another prompt.
 */
export function buildIcebreakers(
  name: string,
  prompts: CardPrompt[],
  score: CompatScore | null,
  interestLabel: (id: string) => string,
): string[] {
  const fromPrompts = prompts.map((prompt) => {
    const template = TEMPLATES[prompt.prompt_id]
    return template ? template(prompt.answer) : `"${clip(prompt.answer)}". Tell me more, ${name}.`
  })

  const shared = score?.shared_interests ?? []
  const favorite = shared.find((id) => SHARED[id]) ?? shared[0]
  const sharedLine = favorite
    ? (SHARED[favorite] ?? `We're both into ${interestLabel(favorite).toLowerCase()}. How did you get into it?`)
    : score?.same_goal
      ? "Looks like we're on the same page about what we want. What does a great first date look like to you?"
      : "What's the best thing that happened to you this week?"

  return [fromPrompts[0], sharedLine, fromPrompts[1] ?? fromPrompts[2]]
    .filter((line): line is string => Boolean(line))
    .slice(0, 3)
}
