import { brand } from '@/config/brand'

/**
 * Local and intent landing pages under /dating. Plain data so the pages render statically with no database.
 *
 * Metros are the launch area the demo data is built around (scripts/seed-demo.ts). Every city here is a row
 * in Kismet's own city list (supabase/migrations/*_cities_data.sql, GeoNames), and src/config/dating.test.ts
 * checks ids, names and coordinates against that file, so a page can never describe a place members can't pick.
 * No venues, neighborhoods or member counts: only what the app actually does in that city.
 */

/** Members' default maximum distance (profiles.pref_distance_km) and the range they can set (5–500 km). */
export const DEFAULT_DISTANCE_KM = 80
export const MIN_DISTANCE_KM = 5
export const MAX_DISTANCE_KM = 500
export const KM_PER_MI = 1.609344

export type Place = { id: number; name: string; lat: number; lng: number }

/**
 * `early`: open to everyone 18+, membership still growing (say so plainly).
 * `open`: the metro has the density the launch plan calls for (see docs/SEO.md before switching).
 */
export type LaunchStatus = 'early' | 'open'

export type Metro = Place & {
  kind: 'metro'
  slug: string
  /** Exactly as the city picker shows it. */
  label: string
  state: string
  status: LaunchStatus
  /**
   * The largest places in the city list within the default distance, largest first. Shown with their
   * distance, so people in the suburbs know they're in range.
   */
  nearby: Place[]
  /** How many places in the city list sit within the default distance (shown rounded, as "about N"). */
  placesInRange: number
  updated: string
}

export type Intent = {
  kind: 'intent'
  slug: string
  /** Short name for links and breadcrumbs. */
  name: string
  eyebrow: string
  title: string
  metaTitle: string
  description: string
  intro: string
  visual: 'goal-scale' | 'kids'
  points: { title: string; body: string }[]
  guides: string[]
  faq: { q: string; a: string }[]
  updated: string
}

export const METROS: Metro[] = [
  {
    kind: 'metro',
    slug: 'austin',
    id: 4671654,
    name: 'Austin',
    label: 'Austin, TX',
    state: 'Texas',
    lat: 30.26715,
    lng: -97.74306,
    status: 'early',
    nearby: [
      { id: 4724129, name: 'Round Rock', lat: 30.50826, lng: -97.6789 },
      { id: 4714131, name: 'New Braunfels', lat: 29.703, lng: -98.12445 },
      { id: 4679867, name: 'Cedar Park', lat: 30.5052, lng: -97.82029 },
      { id: 4693342, name: 'Georgetown', lat: 30.63269, lng: -97.67723 },
      { id: 4726491, name: 'San Marcos', lat: 29.88327, lng: -97.94139 },
      { id: 4718711, name: 'Pflugerville', lat: 30.43937, lng: -97.62 },
      { id: 4705708, name: 'Leander', lat: 30.57881, lng: -97.85307 },
      { id: 4703811, name: 'Kyle', lat: 29.98911, lng: -97.87723 },
    ],
    placesInRange: 32,
    updated: '2026-12-06',
  },
  {
    kind: 'metro',
    slug: 'houston',
    id: 4699066,
    name: 'Houston',
    label: 'Houston, TX',
    state: 'Texas',
    lat: 29.76328,
    lng: -95.36327,
    status: 'early',
    nearby: [
      { id: 4717782, name: 'Pasadena', lat: 29.69106, lng: -95.2091 },
      { id: 4718097, name: 'Pearland', lat: 29.56357, lng: -95.28605 },
      { id: 4705692, name: 'League City', lat: 29.50745, lng: -95.09493 },
      { id: 4736476, name: 'The Woodlands', lat: 30.15799, lng: -95.48938 },
      { id: 4734825, name: 'Sugar Land', lat: 29.61968, lng: -95.63495 },
      { id: 4672731, name: 'Baytown', lat: 29.7355, lng: -94.97743 },
      { id: 4711801, name: 'Missouri City', lat: 29.61857, lng: -95.53772 },
      { id: 4682991, name: 'Conroe', lat: 30.31188, lng: -95.45605 },
    ],
    placesInRange: 61,
    updated: '2026-12-06',
  },
  {
    kind: 'metro',
    slug: 'san-antonio',
    id: 4726206,
    name: 'San Antonio',
    label: 'San Antonio, TX',
    state: 'Texas',
    lat: 29.42412,
    lng: -98.49363,
    status: 'early',
    nearby: [
      { id: 4714131, name: 'New Braunfels', lat: 29.703, lng: -98.12445 },
      { id: 4726491, name: 'San Marcos', lat: 29.88327, lng: -97.94139 },
      { id: 4727326, name: 'Schertz', lat: 29.55217, lng: -98.26973 },
      { id: 4727756, name: 'Seguin', lat: 29.56884, lng: -97.96473 },
      { id: 4681462, name: 'Cibolo', lat: 29.56162, lng: -98.22696 },
      { id: 4683021, name: 'Converse', lat: 29.51801, lng: -98.31612 },
      { id: 4678901, name: 'Canyon Lake', lat: 29.87522, lng: -98.26251 },
      { id: 4738574, name: 'Universal City', lat: 29.54801, lng: -98.29112 },
    ],
    placesInRange: 24,
    updated: '2026-12-06',
  },
]

export const INTENTS: Intent[] = [
  {
    kind: 'intent',
    slug: 'long-term-relationships',
    name: 'Long-term relationships',
    eyebrow: 'Long-term relationships',
    title: 'Dating for something that lasts.',
    metaTitle: 'A dating app for long-term relationships',
    description: `Meet people who want the same thing you do. On ${brand.name}, what you’re looking for is on every profile, it’s 40% of every ${brand.signatureFeature} score, and filtering by it is free.`,
    intro: `The fastest way to waste a month is to date someone who wants something different. On ${brand.name}, everyone says what they’re looking for before the first like, and the score you see is built around it.`,
    visual: 'goal-scale',
    points: [
      {
        title: 'Intentions are on every profile',
        body: 'Everyone picks one of five answers, from “a long-term partner” to “short-term fun”, and it shows on their profile. Nobody has to bring it up on the third date.',
      },
      {
        title: 'It’s the biggest part of the score',
        body: `What you’re looking for is 40 of the 100 points in ${brand.signatureFeature}. Same answer, full marks; each step apart on the scale drops it to 70%, 40%, 15%, then zero.`,
      },
      {
        title: 'Filter for it, free',
        body: `Show only the people who want what you want. The goal filter is free for everyone; ${brand.premiumName} adds dealbreakers for kids, drinking, smoking and a minimum score.`,
      },
      {
        title: 'Kids are part of the picture',
        body: 'Want them, open, not sure, don’t want them, or already have them: it’s on the profile and in the score, so the biggest question isn’t a surprise.',
      },
    ],
    guides: ['what-are-you-looking-for', 'first-message-ideas', 'first-date-ideas', 'dating-profile-tips'],
    faq: [
      {
        q: `Is ${brand.name} for serious relationships?`,
        a: `Yes, and for anyone who wants to be clear about what they want. Every member chooses what they’re looking for, it shows on their profile, and it’s the largest part of the ${brand.signatureFeature} score. You can filter to only see people looking for something long-term, for free.`,
      },
      {
        q: 'Will I see people who only want something casual?',
        a: 'Only if you want to. Set the “looking for” filter to long-term, and short-term profiles stay out of your deck and daily picks. If you leave it open, people further from your answer show a lower score, with their answer right on the profile.',
      },
      {
        q: 'What if I’m serious but not in a rush?',
        a: '“Long-term, open to short” is its own answer. It sits one step from “a long-term partner”, so the two still score 70% on that part of the score.',
      },
      {
        q: 'Can I change my answer later?',
        a: 'Yes. Change what you’re looking for from your profile at any time, and scores update to match.',
      },
    ],
    updated: '2026-12-06',
  },
  {
    kind: 'intent',
    slug: 'over-30',
    name: 'Dating over 30',
    eyebrow: 'Dating over 30',
    title: 'Dating over 30, with fewer surprises.',
    metaTitle: 'Dating over 30',
    description: `Dating in your 30s and beyond: say where you stand on kids (including if you already have them), set the age range you want, and see how well you fit before you match on ${brand.name}.`,
    intro: `By your 30s you know what you want, and you’d rather not spend three dates finding out someone doesn’t. ${brand.name} puts the big answers on the profile and turns them into a score, so your evenings go to the people worth meeting.`,
    visual: 'kids',
    points: [
      {
        title: 'Already have kids? Say so',
        body: '“Have kids, want more” and “have kids, don’t want more” are answers of their own. The score lines them up with people who want kids, or who don’t want more.',
      },
      {
        title: 'Your age range, both ways',
        body: 'Set any range from 18 to 99, free. You only see people whose range includes you, and they only see you if yours includes them.',
      },
      {
        title: 'Less swiping, more choosing',
        body: 'Today’s Kismet gives you a short list of your strongest matches each day, so you can open the app for five minutes and still meet the right people.',
      },
      {
        title: 'Private by default',
        body: 'Profiles show your age, never your birthday, and a rounded distance from your city, never where you are. Pause your profile whenever life gets busy.',
      },
    ],
    guides: ['what-are-you-looking-for', 'first-date-ideas', 'dating-profile-tips', 'first-message-ideas'],
    faq: [
      {
        q: 'Can I set the age range I want to see?',
        a: 'Yes, anywhere from 18 to 99, free for everyone. Age ranges work both ways: you see people whose range includes your age, and they see you if your range includes theirs.',
      },
      {
        q: 'How does the score handle people who already have kids?',
        a: `“Have kids, want more” counts the same as “want kids”, and “have kids, don’t want more” counts the same as “don’t want kids”. Clear answers that match score full marks on that part of ${brand.signatureFeature}; a clear yes and a clear no score zero.`,
      },
      {
        q: 'Will people see my birthday?',
        a: 'No. Other members see your age, never your date of birth. They also never see your email or exact location.',
      },
      {
        q: 'Can I take a break?',
        a: 'Pause your profile anytime to disappear from discovery while keeping your matches and chats. Unpause when you’re ready.',
      },
    ],
    updated: '2026-12-06',
  },
]

export type DatingPage = Metro | Intent

export const DATING_PAGES: DatingPage[] = [...METROS, ...INTENTS]

export function getDatingPage(slug: string): DatingPage | undefined {
  return DATING_PAGES.find((p) => p.slug === slug)
}

const EARTH_RADIUS_KM = 6371.0088
const rad = (deg: number) => (deg * Math.PI) / 180

/** Great-circle distance in km between two city centers (the app measures city to city, too). */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** Whole miles, as people say them. */
export const toMiles = (km: number) => Math.round(km / KM_PER_MI)

/** "about 30": counts from the city list are shown rounded, since the app measures on the spheroid. */
export const roughly = (n: number) => Math.max(5, Math.round(n / 5) * 5)

/** Default distance in the unit the app shows by default (miles): 80 km reads as 50 mi in the filters. */
export const DEFAULT_DISTANCE_MI = toMiles(DEFAULT_DISTANCE_KM)
export const MIN_DISTANCE_MI = toMiles(MIN_DISTANCE_KM)
export const MAX_DISTANCE_MI = toMiles(MAX_DISTANCE_KM)

/** Other metros, nearest first, with their distance from this one. */
export function otherMetros(metro: Metro) {
  return METROS.filter((m) => m.slug !== metro.slug)
    .map((m) => ({ metro: m, miles: toMiles(distanceKm(metro, m)) }))
    .sort((a, b) => a.miles - b.miles)
}
