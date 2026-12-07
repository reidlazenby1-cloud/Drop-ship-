import { MAX_PHOTOS, MIN_PHOTOS } from '@/lib/photos'

/**
 * Photo coaching. We can't see faces without a vision service, so the coach only says what it can know
 * for certain (how many photos there are) or measure on the device (brightness, near-duplicates), and
 * everything else is phrased as a tip, never as a check that passed.
 */

/** Three to continue, four or more for a profile that tells people enough. */
export const RECOMMENDED_PHOTOS = 4

export type PhotoGuidance = {
  tone: 'required' | 'encourage' | 'good' | 'full'
  title: string
  body: string
}

export function photoGuidance(count: number): PhotoGuidance {
  if (count <= 0) {
    return {
      tone: 'required',
      title: 'Start with a clear photo of you',
      body: `Add ${MIN_PHOTOS} to continue. The first one is your cover, so make it your face.`,
    }
  }
  if (count < MIN_PHOTOS) {
    const left = MIN_PHOTOS - count
    return {
      tone: 'required',
      title: `${left} more to go`,
      body: `You need ${MIN_PHOTOS} to continue. ${RECOMMENDED_PHOTOS} or more is even better.`,
    }
  }
  if (count < RECOMMENDED_PHOTOS) {
    return {
      tone: 'encourage',
      title: 'Good start. Add a fourth?',
      body: 'One more gives people a fuller picture of you. A photo of you doing something you love works well.',
    }
  }
  if (count < MAX_PHOTOS) {
    return {
      tone: 'good',
      title: 'Looking good',
      body: `Room for ${MAX_PHOTOS - count} more if you have a great one. Drag to put your best first.`,
    }
  }
  return { tone: 'full', title: 'Full house', body: 'Six photos. Drag them into your favorite order.' }
}

export const PHOTO_TIPS = [
  { id: 'cover', text: 'Make your cover a clear, solo photo of your face.' },
  { id: 'smile', text: 'Smile, and skip the sunglasses in at least one.' },
  { id: 'light', text: 'Daylight beats heavy filters.' },
  { id: 'doing', text: 'Show something you love doing.' },
  { id: 'full', text: 'Add one full-length photo.' },
  { id: 'recent', text: 'Keep them recent, from the last couple of years.' },
] as const

/** Brightness below this (0 to 1) reads as a dark photo on a phone screen. */
export const DARK_LUMINANCE = 0.2
/** Difference hashes this close (of 64 bits) are near-identical shots. */
export const SIMILAR_BITS = 8

/** Mean relative luminance (Rec. 709) of RGBA pixels, 0 to 1. Transparent pixels are skipped. */
export function meanLuminance(rgba: ArrayLike<number>): number {
  let sum = 0
  let count = 0
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    if (rgba[i + 3]! === 0) continue
    sum += 0.2126 * rgba[i]! + 0.7152 * rgba[i + 1]! + 0.0722 * rgba[i + 2]!
    count++
  }
  return count ? sum / count / 255 : 0
}

/**
 * Difference hash: the image shrunk to 9x8 in grayscale, one bit per pixel saying whether it's brighter
 * than its right-hand neighbor. Near-identical photos give near-identical hashes. Returns 16 hex chars.
 */
export function differenceHash(rgba: ArrayLike<number>, width = 9, height = 8): string {
  if (width < 2 || rgba.length < width * height * 4) throw new Error('differenceHash needs a width x height RGBA image')
  const gray = (x: number, y: number) => {
    const i = (y * width + x) * 4
    return 0.299 * rgba[i]! + 0.587 * rgba[i + 1]! + 0.114 * rgba[i + 2]!
  }
  let bits = ''
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width - 1; x++) bits += gray(x, y) > gray(x + 1, y) ? '1' : '0'
  }
  let hex = ''
  for (let i = 0; i < bits.length; i += 4) hex += parseInt(bits.slice(i, i + 4).padEnd(4, '0'), 2).toString(16)
  return hex
}

export function hammingDistance(a: string, b: string): number {
  if (a.length !== b.length) return Number.POSITIVE_INFINITY
  let distance = 0
  for (let i = 0; i < a.length; i++) {
    let x = parseInt(a[i]!, 16) ^ parseInt(b[i]!, 16)
    while (x) {
      distance += x & 1
      x >>= 1
    }
  }
  return distance
}

export type PhotoAnalysis = { id: string; luminance: number; hash: string }

export type PhotoObservation = { id: string; text: string }

/**
 * What the device could measure, in photo order: dark photos, and pairs that look like the same shot.
 * `order` is the photo ids as they appear on the profile (1-based numbers in the copy).
 */
export function photoObservations(order: string[], analyses: ReadonlyMap<string, PhotoAnalysis>): PhotoObservation[] {
  const out: PhotoObservation[] = []
  const known = order.flatMap((id, i) => {
    const a = analyses.get(id)
    return a ? [{ ...a, number: i + 1 }] : []
  })
  for (const photo of known) {
    if (photo.luminance < DARK_LUMINANCE) {
      out.push({
        id: `dark-${photo.id}`,
        text: `Photo ${photo.number} looks a little dark. Photos in daylight usually read better on a phone.`,
      })
    }
  }
  const paired = new Set<string>()
  for (let i = 0; i < known.length; i++) {
    for (let j = i + 1; j < known.length; j++) {
      const a = known[i]!
      const b = known[j]!
      if (paired.has(a.id) || paired.has(b.id)) continue
      if (hammingDistance(a.hash, b.hash) <= SIMILAR_BITS) {
        paired.add(a.id)
        paired.add(b.id)
        out.push({
          id: `similar-${a.id}-${b.id}`,
          text: `Photos ${a.number} and ${b.number} look alike. A different setting tells more of your story.`,
        })
      }
    }
  }
  return out
}
