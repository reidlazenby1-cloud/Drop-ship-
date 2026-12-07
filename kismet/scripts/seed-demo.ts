/**
 * Seeds 40 demo profiles for local development and private previews.
 *
 *   npm run seed                              # 40 demo profiles around Austin, TX
 *   npm run seed -- --like you@example.com    # ...and ~12 of them already like you (instant matches + likes page)
 *   npm run seed -- --allow-remote            # seed a hosted project (a private preview or staging, never production)
 *
 * Every profile is flagged is_demo = true, uses @demo.example.test emails (a reserved domain that can
 * never receive mail), and gets generated artwork instead of real faces. Demo profiles are hidden
 * unless app_config.show_demo_profiles is true; seeding turns it on, and `npm run purge:demo` removes the
 * profiles and turns it off.
 *
 * Refuses to run against anything but a local Supabase stack unless you pass --allow-remote. Demo profiles
 * on a hosted project are visible to everyone who signs up, so purge them before real members arrive.
 */
import { createClient } from '@supabase/supabase-js'
import sharp from 'sharp'
import { randomUUID } from 'node:crypto'
import type { Database } from '../src/lib/supabase/database.types'

type Enums = Database['public']['Enums']
type Gender = Enums['gender']
type Goal = Enums['relationship_goal']
type Kids = Enums['kids_plan']
type Habit = Enums['habit']

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const secret = process.env.SUPABASE_SECRET_KEY
if (!url || !secret) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY (run with --env-file=.env.local).')
  process.exit(1)
}
const host = new URL(url).hostname
const isLocal = ['localhost', '127.0.0.1', '0.0.0.0', 'host.docker.internal'].includes(host)
if (!isLocal && !process.argv.includes('--allow-remote')) {
  console.error(
    `Refusing to seed demo profiles into ${host}. Demo data is for local development; for a private preview, ` +
      'pass --allow-remote and run `npm run purge:demo` before launch.',
  )
  process.exit(1)
}
if (!isLocal) console.warn(`Seeding demo profiles into ${host}. Run \`npm run purge:demo\` before launch.`)

const supabase = createClient<Database>(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })
const likeEmailIndex = process.argv.indexOf('--like')
const likeEmail = likeEmailIndex > -1 ? process.argv[likeEmailIndex + 1] : undefined

// Deterministic pseudo-random so reseeding produces the same cast.
let seed = 42
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}
const pick = <T>(list: readonly T[]) => list[Math.floor(rand() * list.length)]!
const pickMany = <T>(list: readonly T[], n: number) => {
  const copy = [...new Set(list)]
  const out: T[] = []
  while (out.length < n && copy.length) out.push(copy.splice(Math.floor(rand() * copy.length), 1)[0]!)
  return out
}
/** Picks from [value, weight] pairs. */
const weighted = <T>(pairs: readonly (readonly [T, number])[]) => {
  const total = pairs.reduce((sum, [, w]) => sum + w, 0)
  let roll = rand() * total
  for (const [value, w] of pairs) {
    roll -= w
    if (roll < 0) return value
  }
  return pairs[pairs.length - 1]![0]
}

const CITIES = [
  { id: 4671654, weight: 18 }, // Austin
  { id: 4724129, weight: 3 }, // Round Rock
  { id: 4679867, weight: 2 }, // Cedar Park
  { id: 4718711, weight: 2 }, // Pflugerville
  { id: 4693342, weight: 1 }, // Georgetown
  { id: 4726491, weight: 2 }, // San Marcos
  { id: 4703811, weight: 1 }, // Kyle
  { id: 4705041, weight: 1 }, // Lakeway
  { id: 4726206, weight: 2 }, // San Antonio
  { id: 4699066, weight: 1 }, // Houston
]
const cityPool = CITIES.flatMap((c) => Array(c.weight).fill(c.id) as number[])

// Roughly what a general-audience dating app sees: most people want something lasting, many are open.
const GOAL_WEIGHTS: [Goal, number][] = [
  ['long_term', 30],
  ['long_term_open', 25],
  ['figuring_out', 20],
  ['short_term_open', 15],
  ['short_term', 10],
]
const KIDS_WEIGHTS: [Kids | null, number][] = [
  ['want', 25],
  ['open', 15],
  ['not_sure', 15],
  ['dont_want', 15],
  ['have_want_more', 5],
  ['have_done', 10],
  [null, 15],
]
const DRINKING_WEIGHTS: [Habit | null, number][] = [
  ['never', 15],
  ['sometimes', 55],
  ['often', 15],
  [null, 15],
]
const SMOKING_WEIGHTS: [Habit | null, number][] = [
  ['never', 75],
  ['sometimes', 10],
  ['often', 3],
  [null, 12],
]

// Interest ids from the catalog (supabase/migrations/*_catalog_data.sql). Popular ones appear more often.
const POPULAR_INTERESTS = [
  'coffee',
  'travel',
  'dogs',
  'hiking',
  'live_music',
  'cooking',
  'foodie',
  'movies',
  'reading',
  'tacos',
  'brunch',
  'wine',
]
const OTHER_INTERESTS = [
  'gym',
  'running',
  'yoga',
  'pilates',
  'climbing',
  'cycling',
  'swimming',
  'tennis',
  'pickleball',
  'soccer',
  'basketball',
  'golf',
  'surfing',
  'snow_sports',
  'dance',
  'sports_fan',
  'baking',
  'sushi',
  'pizza',
  'plant_based',
  'cocktails',
  'craft_beer',
  'sober_curious',
  'festivals',
  'theater',
  'museums',
  'art',
  'photography',
  'writing',
  'podcasts',
  'comedy',
  'anime',
  'gaming',
  'board_games',
  'true_crime',
  'reality_tv',
  'fashion',
  'thrifting',
  'cats',
  'beach',
  'camping',
  'road_trips',
  'plants',
  'languages',
  'volunteering',
  'entrepreneurship',
  'investing',
  'tech',
  'meditation',
  'astrology',
  'nightlife',
  'karaoke',
]
function pickInterests() {
  const popular = pickMany(POPULAR_INTERESTS, 2 + Math.floor(rand() * 3))
  const other = pickMany(OTHER_INTERESTS, 2 + Math.floor(rand() * 4))
  return [...popular, ...other]
}

const JOBS = [
  'Physical therapist',
  'Software engineer',
  'Nurse',
  'Teacher',
  'Firefighter',
  'Product designer',
  'Chef',
  'Architect',
  'Paramedic',
  'Barber',
  'Marketing lead',
  'Electrician',
  'Grad student',
  'Real estate agent',
  'Pilot',
  'Musician',
  'Data analyst',
  'Small business owner',
  'Veterinarian',
  'Lawyer',
  'Photographer',
  'Social worker',
]

// Prompt ids from the catalog, grouped by category so every profile gets one of each.
const ANSWERS = {
  about: {
    typical_sunday: [
      'Farmers market, a long walk and an overambitious recipe',
      'Slow coffee, the crossword and a nap I fully planned',
      'Brunch with friends, then a movie I fall asleep during',
      'A long run, then the couch and whatever game is on',
    ],
    weirdly_good_at: [
      'Parallel parking on the first try',
      'Guessing the total at the grocery store to the dollar',
      'Remembering the name of every dog I have ever met',
      'Building furniture without the instructions',
    ],
    friends_say: [
      'The one who plans the trip and packs the snacks',
      'Loyal, loud and always ten minutes early',
      'The friend who sends a voice memo instead of a text',
      'Calm in a crisis, chaotic at karaoke',
    ],
    lately_obsessed: [
      'Finding the best dumplings in the city',
      'Sourdough. My starter has a name',
      'Learning to surf, badly',
      'A podcast I will tell you about whether you ask or not',
    ],
    happy_place: [
      'A window seat, a good book and nowhere to be',
      'The lake on a weekday morning',
      'The front row of a tiny venue',
      'My kitchen with music on and something in the oven',
    ],
    proud_of: [
      'Running my first half marathon after swearing I never would',
      'Teaching my grandma to video call',
      'Paying off my student loans',
      'Keeping a fiddle leaf fig alive for three years',
    ],
    this_year: [
      'Learn to make proper pasta from scratch',
      'Finally take the trip to Japan',
      'Say yes to more things that scare me a little',
      'Read thirty books and actually finish them',
    ],
    little_things: [
      'Fresh sheets, a good playlist, a dog saying hi',
      'The first sip of coffee in the morning',
      'When the barista remembers my order',
      'Catching every green light on the way home',
    ],
  },
  dating: {
    looking_for: [
      'Is curious, kind and a little competitive at board games',
      'Texts back and means what they say',
      'Wants to build something real, at a good pace',
      'Laughs easily and loves their people',
    ],
    first_date: [
      'Coffee that turns into a walk that turns into dinner',
      'Tacos and a live show',
      'A bookstore, then a drink next door',
      'Trivia night where we get way too competitive',
    ],
    win_me_over: [
      'You have strong opinions about the best taco in town',
      'You ask good questions and actually listen to the answers',
      'You make the playlist for the road trip',
      'You are kind to waiters and great with dogs',
    ],
    green_flags: [
      'Kind to waiters, texts back, laughs easily',
      'Close with their friends and family',
      'Knows how to say sorry',
      'Has a hobby they light up talking about',
    ],
    soft_dealbreaker: [
      'Not liking dogs. We can talk about it',
      'Being rude to waiters',
      'Never wanting to leave the house',
      'Thinking breakfast is optional',
    ],
    love_language: [
      'Sending you a song that made me think of you',
      'Quality time, phones down',
      'Feeding you. Constantly',
      'Remembering the little things you mention once',
    ],
    together_we: [
      'Finally work through every bakery on my list',
      'Plan an unreasonably ambitious road trip',
      'Host the best dinner parties in town',
      'Win trivia night at least once',
    ],
    get_along_if: [
      'You are always up for a spontaneous road trip',
      'You like long walks with no destination',
      'You can handle a little friendly trash talk',
      'You think brunch is a personality trait',
    ],
  },
  fun: {
    two_truths: [
      'I have met a movie star. I can juggle. I have never seen Star Wars',
      'I have a twin. I speak three languages. I do not like chocolate',
      'I have been skydiving. I cannot whistle. I once won a pie eating contest',
      'I grew up on a farm. I have run a marathon. I am afraid of ducks',
    ],
    unpopular_opinion: [
      'Breakfast for dinner beats dinner for dinner',
      'Summer is overrated. Give me fall',
      'Mornings are the best part of the day',
      'Board game night beats going out',
    ],
    food_take: [
      'Pineapple on pizza is correct',
      'Cilantro is the best herb and I will not be taking questions',
      'Cereal is a soup',
      'Brisket over everything',
    ],
    karaoke_song: ['Dancing Queen', "Don't Stop Believin'", 'Mr. Brightside', 'Anything I can belt with zero shame'],
    ask_me_about: [
      'The time I got lost in Lisbon and found the best pastry of my life',
      'My failed attempt at becoming a beekeeper',
      'Why I own four different coffee makers',
      'The road trip where everything went wrong',
    ],
    comfort_show: ['The Office', 'Gilmore Girls', 'The Great British Bake Off', 'Parks and Recreation'],
    bucket_list: [
      'Seeing the northern lights from a hot tub',
      'A food tour through Mexico City',
      'Learning to scuba dive',
      'Walking part of the Camino',
    ],
    dinner_guest: [
      "My grandma, and she's cooking",
      'Whoever invented tacos',
      'My favorite author, to ask about the ending',
      'My future self, for a few tips',
    ],
  },
} as const satisfies Record<string, Record<string, readonly string[]>>

function pickPrompts() {
  const chosen = (Object.keys(ANSWERS) as (keyof typeof ANSWERS)[]).map((category) => {
    const options = ANSWERS[category] as Record<string, readonly string[]>
    const promptId = pick(Object.keys(options))
    return { prompt_id: promptId, answer: pick(options[promptId]!) }
  })
  // Lead with whichever category, so profiles don't all read in the same order.
  return pickMany(chosen, chosen.length)
}

type Person = { name: string; gender: Gender; showMe: Gender[] }
const PEOPLE: Person[] = [
  ...[
    'Maya',
    'Sofia',
    'Ava',
    'Priya',
    'Jasmine',
    'Elena',
    'Chloe',
    'Nia',
    'Hannah',
    'Leah',
    'Camila',
    'Zoe',
    'Imani',
    'Grace',
    'Isabel',
    'Mei',
    'Rachel',
    'Tessa',
  ].map((name, i): Person => ({
    name,
    gender: 'woman',
    showMe: i % 6 === 0 ? ['woman'] : i % 5 === 0 ? ['man', 'woman', 'nonbinary'] : ['man'],
  })),
  ...[
    'Marcus',
    'Diego',
    'Ethan',
    'Andre',
    'Kai',
    'Noah',
    'Jamal',
    'Lucas',
    'Owen',
    'Mateo',
    'Theo',
    'Darius',
    'Ryan',
    'Arjun',
    'Caleb',
    'Jonah',
    'Sam',
    'Wes',
  ].map((name, i): Person => ({
    name,
    gender: 'man',
    showMe: i % 6 === 0 ? ['man'] : i % 7 === 0 ? ['man', 'woman', 'nonbinary'] : ['woman'],
  })),
  ...['River', 'Quinn', 'Rowan', 'Sage'].map((name): Person => ({
    name,
    gender: 'nonbinary',
    showMe: ['man', 'woman', 'nonbinary'],
  })),
]

// [gradient start, gradient end, ink for text and shapes]
const PALETTES: [string, string, string][] = [
  ['#e11d52', '#120e0f', '#ffffff'],
  ['#fb7190', '#8b5cf6', '#ffffff'],
  ['#f5b70a', '#e11d52', '#ffffff'],
  ['#8b5cf6', '#120e0f', '#ffffff'],
  ['#fbf8f6', '#fda4b4', '#120e0f'],
  ['#14b8a6', '#120e0f', '#ffffff'],
  ['#f97316', '#e11d52', '#ffffff'],
  ['#0ea5e9', '#8b5cf6', '#ffffff'],
]

function esc(s: string) {
  return s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]!)
}

/** Generated poster artwork: obviously not a real person, but it exercises the whole photo pipeline. */
function artwork(kind: number, name: string, palette: [string, string, string]) {
  const [a, b, ink] = palette
  const W = 1080
  const H = 1350
  const sans = 'DejaVu Sans, Arial, sans-serif'
  const serif = 'DejaVu Serif, Georgia, serif'
  const base = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/>`
  // Inset from the left: swipe cards are taller than 4:5, so object-cover crops about 12% off each side.
  const demo = `<rect x="170" y="96" width="190" height="64" rx="32" fill="rgba(0,0,0,0.55)"/><text x="265" y="140" font-family="${sans}" font-size="34" font-weight="700" fill="#fff" text-anchor="middle" letter-spacing="4">DEMO</text>`
  let body = ''
  if (kind === 0) {
    // A big initial on a soft disc, like an avatar.
    body = `<circle cx="540" cy="620" r="340" fill="${ink}" fill-opacity="0.16"/><text x="540" y="790" font-family="${serif}" font-size="480" font-weight="700" fill="${ink}" fill-opacity="0.92" text-anchor="middle">${esc(name.charAt(0))}</text>`
  } else if (kind === 1) {
    // Two overlapping circles and a hello.
    body = `<circle cx="430" cy="600" r="260" fill="none" stroke="${ink}" stroke-opacity="0.85" stroke-width="26"/><circle cx="650" cy="600" r="260" fill="none" stroke="${ink}" stroke-opacity="0.85" stroke-width="26"/><text x="540" y="1060" font-family="${serif}" font-size="92" font-weight="700" fill="${ink}" text-anchor="middle">Hi, I'm ${esc(name)}</text>`
  } else {
    // A sunset over hills: "a place I love".
    body = `<circle cx="540" cy="760" r="230" fill="${ink}" fill-opacity="0.85"/><path d="M0 900 Q 270 760 540 880 T 1080 840 V 1350 H 0 Z" fill="#120e0f" fill-opacity="0.55"/><path d="M0 1040 Q 300 930 620 1030 T 1080 1000 V 1350 H 0 Z" fill="#120e0f" fill-opacity="0.75"/>`
  }
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${base}${body}${demo}</svg>`)
}

async function uploadPhoto(userId: string, svg: Buffer) {
  const full = await sharp(svg).jpeg({ quality: 82, mozjpeg: true }).toBuffer()
  const thumb = await sharp(svg).resize(360, 450).jpeg({ quality: 74 }).toBuffer()
  const blur = await sharp(svg).resize(16, 20).blur(1.2).jpeg({ quality: 45 }).toBuffer()
  const id = randomUUID()
  const path = `${userId}/${id}.jpg`
  const thumbPath = `${userId}/${id}_t.jpg`
  const storage = supabase.storage.from('photos')
  const [u1, u2] = await Promise.all([
    storage.upload(path, full, { contentType: 'image/jpeg', cacheControl: '31536000' }),
    storage.upload(thumbPath, thumb, { contentType: 'image/jpeg', cacheControl: '31536000' }),
  ])
  if (u1.error || u2.error) throw u1.error ?? u2.error
  const { error } = await supabase.rpc('register_photo', {
    p_user: userId,
    p_path: path,
    p_thumb_path: thumbPath,
    p_blur: `data:image/jpeg;base64,${blur.toString('base64')}`,
    p_width: 1080,
    p_height: 1350,
    p_force_status: 'approved',
  })
  if (error) throw error
}

async function findUserIdByEmail(email: string): Promise<string | null> {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 })
    if (error) throw error
    const found = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())
    if (found) return found.id
    if (data.users.length < 200) return null
  }
  return null
}

const LIKE_NOTES = [
  'Okay, I need to hear about the tacos',
  'Your Sunday sounds perfect',
  'Looks like we are on the same page',
  'You had me at board games',
]

async function main() {
  console.log(`Seeding ${PEOPLE.length} demo profiles into ${url}…`)
  const created: string[] = []
  for (let i = 0; i < PEOPLE.length; i++) {
    const person = PEOPLE[i]!
    const email = `demo${String(i + 1).padStart(2, '0')}@demo.example.test`
    const age = 21 + Math.floor(rand() * 20)
    const birth = new Date()
    birth.setFullYear(birth.getFullYear() - age, Math.floor(rand() * 12), 1 + Math.floor(rand() * 27))
    const birthdate = birth.toISOString().slice(0, 10)

    let userId = await findUserIdByEmail(email)
    if (userId) {
      console.log(`  ${email} exists, skipping`)
      created.push(userId)
      continue
    }
    const { data: user, error: userError } = await supabase.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: { birthdate, given_name: person.name },
    })
    if (userError || !user.user) throw userError ?? new Error('createUser failed')
    userId = user.user.id
    created.push(userId)

    const lastActive = new Date(Date.now() - Math.floor(rand() * 10 * 24 * 60) * 60 * 1000)
    // Older members are more likely to already have kids.
    const kids =
      age >= 34 && rand() < 0.35
        ? weighted<Kids>([
            ['have_done', 2],
            ['have_want_more', 1],
          ])
        : weighted(KIDS_WEIGHTS)

    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        display_name: person.name,
        gender: person.gender,
        show_me: person.showMe,
        city_id: pick(cityPool),
        interests: pickInterests(),
        looking_for: weighted(GOAL_WEIGHTS),
        kids,
        drinking: weighted(DRINKING_WEIGHTS),
        smoking: weighted(SMOKING_WEIGHTS),
        height_cm: person.gender === 'man' ? 170 + Math.floor(rand() * 22) : 155 + Math.floor(rand() * 20),
        job_title: rand() > 0.25 ? pick(JOBS) : null,
        status: 'active',
        onboarded_at: new Date().toISOString(),
        guidelines_accepted_at: new Date().toISOString(),
        is_demo: true,
        last_active_at: lastActive.toISOString(),
        pref_age_min: Math.max(18, age - 8),
        pref_age_max: Math.min(99, age + 9),
        pref_distance_km: 120,
      })
      .eq('id', userId)
    if (profileError) throw profileError

    const { error: promptError } = await supabase
      .from('profile_prompts')
      .insert(pickPrompts().map((prompt, position) => ({ user_id: userId!, position, ...prompt })))
    if (promptError) throw promptError

    const palette = pick(PALETTES)
    const photoCount = 3 + Math.floor(rand() * 2)
    for (let k = 0; k < photoCount; k++) {
      await uploadPhoto(userId, artwork(k % 3, person.name, k === 0 ? palette : pick(PALETTES)))
    }
    process.stdout.write(`  ${person.name.padEnd(8)} ${person.gender.padEnd(9)} ${age}  ✓\n`)
  }

  await supabase.from('app_config').update({ show_demo_profiles: true }).eq('id', 1)

  if (likeEmail) {
    const target = await findUserIdByEmail(likeEmail)
    if (!target) {
      console.warn(`No user with email ${likeEmail}; skipping demo likes.`)
    } else {
      const { data: targetProfile } = await supabase
        .from('profiles')
        .select('gender, show_me')
        .eq('id', target)
        .single()
      const { data: candidates } = await supabase.from('profiles').select('id, gender, show_me').in('id', created)
      const compatible = (candidates ?? [])
        .filter(
          (c) =>
            targetProfile?.gender &&
            c.show_me.includes(targetProfile.gender) &&
            c.gender &&
            targetProfile.show_me.includes(c.gender),
        )
        .map((c) => c.id)
      const likers = pickMany(compatible, 12)
      let count = 0
      for (const liker of likers) {
        const { error } = await supabase.from('swipes').upsert(
          {
            swiper_id: liker,
            target_id: target,
            action: count % 4 === 0 ? 'superlike' : 'like',
            comment: count % 3 === 0 ? pick(LIKE_NOTES) : null,
          },
          { onConflict: 'swiper_id,target_id' },
        )
        if (!error) count++
      }
      console.log(`${count} demo profiles now like ${likeEmail}. Like them back for instant matches.`)
    }
  }
  console.log(
    isLocal
      ? 'Done. Demo profiles are visible (app_config.show_demo_profiles = true).'
      : `Done. Demo profiles are visible on ${host} until you run \`npm run purge:demo\`.`,
  )
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
