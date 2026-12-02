/**
 * Seeds ~40 demo profiles for LOCAL DEVELOPMENT ONLY.
 *
 *   npm run seed                              # 40 demo profiles around Austin, TX
 *   npm run seed -- --like you@example.com    # ...and ~10 of them already like you (instant matches + likes page)
 *
 * Every profile is flagged is_demo = true, uses @demo.spotter.local emails, and gets generated artwork
 * instead of real faces. Demo profiles are hidden unless app_config.show_demo_profiles is true (it is
 * only set by supabase/seed.sql locally). Remove them before launch with `npm run purge:demo`.
 *
 * Refuses to run against anything that isn't a local Supabase stack.
 */
import { createClient } from '@supabase/supabase-js'
import sharp from 'sharp'
import { randomUUID } from 'node:crypto'
import type { Database } from '../src/lib/supabase/database.types'

type Focus = Database['public']['Enums']['training_focus']
type Window = Database['public']['Enums']['training_window']
type Level = Database['public']['Enums']['training_level']
type Gender = Database['public']['Enums']['gender']

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const secret = process.env.SUPABASE_SECRET_KEY
if (!url || !secret) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY (run with --env-file=.env.local).')
  process.exit(1)
}
const host = new URL(url).hostname
if (!['localhost', '127.0.0.1', '0.0.0.0', 'host.docker.internal'].includes(host)) {
  console.error(`Refusing to seed demo profiles into ${host}. Demo data is for local development only.`)
  process.exit(1)
}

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
  const copy = [...list]
  const out: T[] = []
  while (out.length < n && copy.length) out.push(copy.splice(Math.floor(rand() * copy.length), 1)[0]!)
  return out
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

const SPLITS: Focus[][] = [
  ['push', 'pull', 'legs', 'push', 'pull', 'legs', 'rest'],
  ['push', 'pull', 'legs', 'rest', 'push', 'pull', 'rest'],
  ['upper', 'lower', 'rest', 'upper', 'lower', 'rest', 'rest'],
  ['upper', 'lower', 'run', 'upper', 'lower', 'rest', 'rest'],
  ['chest', 'back', 'shoulders', 'legs', 'arms', 'rest', 'rest'],
  ['full_body', 'rest', 'full_body', 'rest', 'full_body', 'rest', 'rest'],
  ['lower', 'run', 'upper', 'hiit', 'full_body', 'run', 'rest'],
  ['run', 'lower', 'run', 'mobility', 'run', 'run', 'rest'],
  ['legs', 'push', 'pull', 'rest', 'glutes', 'upper', 'rest'],
  ['skill', 'upper', 'lower', 'rest', 'skill', 'full_body', 'rest'],
  ['hiit', 'full_body', 'rest', 'hiit', 'full_body', 'sport', 'rest'],
  ['glutes', 'upper', 'rest', 'glutes', 'upper', 'cardio', 'rest'],
]
const WINDOWS: Window[] = ['early', 'early', 'morning', 'midday', 'evening', 'evening', 'late', 'afternoon']
const LEVELS: Level[] = ['new', 'consistent', 'consistent', 'advanced', 'advanced', 'competitor']
const STYLES = [
  'powerlifting',
  'bodybuilding',
  'olympic',
  'functional',
  'calisthenics',
  'running',
  'hybrid',
  'strongman',
  'yoga_pilates',
  'climbing',
  'combat',
  'cycling',
  'group_classes',
]
const INTERESTS = [
  'meal_prep',
  'macro_counting',
  'plant_based',
  'sauna',
  'cold_plunge',
  'mobility',
  'marathons',
  'trail_running',
  'hiking',
  'pickleball',
  'basketball',
  'soccer',
  'tennis',
  'golf',
  'surfing',
  'boxing',
  'bjj',
  'dance',
  'sports_fan',
  'coffee',
  'brunch',
  'cooking',
  'sushi',
  'tacos',
  'sober_curious',
  'craft_beer',
  'live_music',
  'festivals',
  'podcasts',
  'reading',
  'anime',
  'gaming',
  'movies',
  'true_crime',
  'comedy',
  'photography',
  'sneakers',
  'tattoos',
  'dogs',
  'cats',
  'travel',
  'beach',
  'camping',
  'road_trips',
  'entrepreneurship',
  'tech',
]
const JOBS = [
  'Physical therapist',
  'Software engineer',
  'Nurse',
  'Personal trainer',
  'Teacher',
  'Firefighter',
  'Product designer',
  'Chef',
  'Dietitian',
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
]

const ANSWERS: Record<string, string[]> = {
  pr_proudest: [
    '405 deadlift the week I turned 30',
    'First strict pull-up after a year of negatives',
    'Sub-4 marathon in the Texas heat',
    'Squatted my bodyweight for 10 the day after a breakup',
  ],
  controversial_gym_take: [
    'Curls in the squat rack are fine if nobody is waiting',
    'Machines build muscle too. Free weights are not a personality',
    'Cardio before lifting is a crime',
    'Mirror selfies are a form of progress tracking',
  ],
  walkout_song: [
    'Till I Collapse. Every heavy single',
    'Lose Yourself, but only for deadlifts',
    'Anything by Kendrick at max volume',
    'The Rocky theme, unironically',
  ],
  lift_secretly_bad: [
    'Overhead press and I are not on speaking terms',
    'Bulgarian split squats humble me weekly',
    'Hip thrusts. My form is a war crime',
    'Pull-ups. Working on it, 3 sets at a time',
  ],
  pre_workout_ritual: [
    'Two scoops, one playlist, zero conversation',
    'Cold brew and a 10 minute walk',
    'Foam roll, stretch, then pretend I warmed up',
    'Banana in the car, headphones on in the lot',
  ],
  rest_day: [
    'Sauna, long walk, unreasonable brunch',
    'Farmers market then a nap I earned',
    'Mobility flow and a whole season of a show',
    'Lake day with the dog',
  ],
  gym_green_flag: [
    'You re-rack your weights without being asked',
    'You wipe down the bench and say thanks for the spot',
    'You track your lifts in an actual notebook',
    'You hype strangers on a PR',
  ],
  gym_red_flag: [
    'Filming in the only squat rack at 6pm',
    'Grunting on a 20lb lateral raise',
    'Leaving 45s on the leg press',
    'Unsolicited form advice',
  ],
  cardio_is: [
    'A love language I am still learning',
    'Non-negotiable. Zone 2 or bust',
    'Something I do so I can eat tacos',
    'Fine as long as it is a pickup game',
  ],
  dont_talk_until: ['My last working set is done', 'I finish my coffee', 'I hit my step count', 'After the deadlifts'],
  post_workout_meal: [
    'A burrito the size of a dumbbell',
    'Greek yogurt bowl, extra honey',
    'Four eggs and a mountain of rice',
    'Pho. Always pho',
  ],
  training_for: [
    'My first powerlifting meet in March',
    'A half marathon and looking good doing it',
    'Muscle-up by summer',
    'Staying strong enough to carry all the groceries in one trip',
  ],
  spot_me_while: [
    'I attempt a bench PR and tell you my life story',
    'I finally try a muscle-up',
    'I pick the next podcast',
    'I convince you leg day is fun',
  ],
  leg_day: [
    'Committed. Long term. Complicated on Mondays',
    'Twice a week, no excuses',
    'It is the only day that matters',
    'We are in therapy',
  ],
  fall_for_you_if: [
    'You can out-plank me and still laugh about it',
    'You split the chicken breasts and the bill',
    'You send me workout memes at 5am',
    'You show up. To the gym, to dinner, to life',
  ],
  first_date: [
    'A partner workout followed by tacos',
    'Coffee walk on the trail, then breakfast',
    'Climbing gym then a brewery',
    'Farmers market and a cooking contest',
  ],
  looking_for: [
    'Someone who shows up, consistently',
    'A training partner who also likes slow Sundays',
    'Someone who gets why I sleep at 9:30',
    'A real one. No games, just reps',
  ],
  together_we_could: [
    'Split the grocery bill and the protein',
    'Run the Austin half together',
    'Meal prep like a couple of pros',
    'Find the best breakfast taco in town',
  ],
  two_truths: [
    'I have run a marathon. I hate burpees. I have never skipped leg day',
    'I can deadlift twice my weight. I cried at Up. I have a twin',
    'I coach kids soccer. I have 3 dogs. I love cardio',
  ],
  spot_me_if: [
    'You have a dog, a passport and a shaker bottle',
    'You can make a good playlist',
    'You know your macros and your coffee order',
    'You like early mornings',
  ],
  non_gym_obsession: [
    'Ranking every taco spot in town',
    'Vinyl records and a bad turntable',
    'Building furniture I do not need',
    'True crime podcasts on long runs',
  ],
  perfect_sunday: [
    'Long run, farmers market, nap, repeat',
    'Sleep in until 7, which is late for me',
    'Cooking for friends and a sunset walk',
    'Hike, swim, eat, nap',
  ],
  unpopular_opinion: [
    'Pineapple belongs on pizza and in pre-workout',
    'Rest days are the most important days',
    'Running is not punishment, it is meditation',
    'Breakfast for dinner beats dinner',
  ],
  simple_pleasures: [
    'A fresh tub of chalk and an empty platform',
    'Clean sheets after a leg day',
    'The first sip of cold brew',
    'A deload week',
  ],
  brag_all_day: [
    'My meal prep has a following',
    'I can fix anything with zip ties',
    'I have not missed a Monday in two years',
    'My dog can do a down stay for 10 minutes',
  ],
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

const PALETTES = [
  ['#D4FF3A', '#0B0B0C'],
  ['#E5342B', '#171717'],
  ['#2F6FEB', '#0B0B0C'],
  ['#F5C518', '#1C1C1E'],
  ['#22A55A', '#0B0B0C'],
  ['#8B5CF6', '#171717'],
  ['#F97316', '#1C1C1E'],
  ['#14B8A6', '#0B0B0C'],
]
const FOCUS_COLORS: Partial<Record<Focus, string>> = {
  push: '#E5342B',
  chest: '#E5342B',
  shoulders: '#F97316',
  arms: '#F97316',
  pull: '#2F6FEB',
  back: '#2F6FEB',
  upper: '#8B5CF6',
  legs: '#F5C518',
  lower: '#F5C518',
  glutes: '#F59E0B',
  full_body: '#D4FF3A',
  core: '#14B8A6',
  cardio: '#22A55A',
  hiit: '#22A55A',
  run: '#16A34A',
  sport: '#06B6D4',
  mobility: '#EC4899',
  skill: '#6366F1',
}

function esc(s: string) {
  return s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]!)
}

/** Generated "poster" artwork: obviously not a real person, still lets you test the full UI. */
function artwork(kind: number, name: string, split: Focus[], palette: string[]) {
  const [a, b] = palette as [string, string]
  const W = 1080
  const H = 1350
  const base = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/>`
  const demo = `<rect x="48" y="96" width="190" height="64" rx="32" fill="rgba(0,0,0,0.55)"/><text x="143" y="140" font-family="DejaVu Sans, Arial, sans-serif" font-size="34" font-weight="700" fill="#fff" text-anchor="middle" letter-spacing="4">DEMO</text>`
  let body = ''
  if (kind === 0) {
    body = `<circle cx="540" cy="560" r="330" fill="rgba(255,255,255,0.18)"/><text x="540" y="720" font-family="DejaVu Sans, Arial, sans-serif" font-size="460" font-weight="900" fill="rgba(255,255,255,0.92)" text-anchor="middle">${esc(name.charAt(0))}</text>`
  } else if (kind === 1) {
    const bars = split
      .map((f, i) => {
        const x = 110 + i * 125
        const color = f === 'rest' ? 'rgba(255,255,255,0.15)' : FOCUS_COLORS[f]
        const h = f === 'rest' ? 200 : 560
        return `<rect x="${x}" y="${1000 - h}" width="95" height="${h}" rx="26" fill="${color}"/><text x="${x + 47}" y="1080" font-family="DejaVu Sans, Arial, sans-serif" font-size="40" font-weight="700" fill="#fff" text-anchor="middle">${'MTWTFSS'[i]}</text>`
      })
      .join('')
    body = `<text x="540" y="300" font-family="DejaVu Sans, Arial, sans-serif" font-size="88" font-weight="900" fill="#fff" text-anchor="middle" letter-spacing="4">MY SPLIT</text>${bars}`
  } else {
    body = `<rect x="160" y="620" width="760" height="70" rx="35" fill="rgba(255,255,255,0.9)"/><rect x="220" y="430" width="110" height="450" rx="40" fill="rgba(255,255,255,0.75)"/><rect x="750" y="430" width="110" height="450" rx="40" fill="rgba(255,255,255,0.75)"/><rect x="345" y="500" width="60" height="310" rx="24" fill="rgba(255,255,255,0.55)"/><rect x="675" y="500" width="60" height="310" rx="24" fill="rgba(255,255,255,0.55)"/>`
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

async function main() {
  console.log(`Seeding ${PEOPLE.length} demo profiles into ${url}…`)
  const created: string[] = []
  for (let i = 0; i < PEOPLE.length; i++) {
    const person = PEOPLE[i]!
    const email = `demo${String(i + 1).padStart(2, '0')}@demo.spotter.local`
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

    const split = pick(SPLITS)
    const prompts = pickMany(Object.keys(ANSWERS), 3)
    const lastActive = new Date(Date.now() - Math.floor(rand() * 10 * 24 * 60) * 60 * 1000)

    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        display_name: person.name,
        gender: person.gender,
        show_me: person.showMe,
        city_id: pick(cityPool),
        interests: pickMany(INTERESTS, 4 + Math.floor(rand() * 5)),
        split,
        train_window: pick(WINDOWS),
        train_styles: pickMany(STYLES, 1 + Math.floor(rand() * 3)),
        train_level: pick(LEVELS),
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
      .insert(
        prompts.map((promptId, position) => ({
          user_id: userId!,
          position,
          prompt_id: promptId,
          answer: pick(ANSWERS[promptId]!),
        })),
      )
    if (promptError) throw promptError

    const palette = pick(PALETTES)
    const photoCount = 3 + Math.floor(rand() * 2)
    for (let k = 0; k < photoCount; k++) {
      await uploadPhoto(userId, artwork(k % 3, person.name, split, k === 0 ? palette : pick(PALETTES)))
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
        const action = count % 4 === 0 ? 'superlike' : 'like'
        const { error } = await supabase.from('swipes').upsert(
          {
            swiper_id: liker,
            target_id: target,
            action,
            comment:
              count % 3 === 0
                ? pick(['That split is elite', 'Leg day twins?', 'Your walkout song is a statement'])
                : null,
          },
          { onConflict: 'swiper_id,target_id' },
        )
        if (!error) count++
      }
      console.log(`${count} demo profiles now like ${likeEmail}. Spot them back for instant matches.`)
    }
  }
  console.log('Done. Demo profiles are visible locally only (app_config.show_demo_profiles = true).')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
