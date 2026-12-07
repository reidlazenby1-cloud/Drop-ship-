import { describe, expect, it } from 'vitest'
import {
  DARK_LUMINANCE,
  differenceHash,
  hammingDistance,
  meanLuminance,
  photoGuidance,
  photoObservations,
  type PhotoAnalysis,
} from './photo-coach'

/** A width x height RGBA image from a function of (x, y) giving a gray level. */
function image(width: number, height: number, level: (x: number, y: number) => number) {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const v = level(x, y)
      data[i] = v
      data[i + 1] = v
      data[i + 2] = v
      data[i + 3] = 255
    }
  }
  return data
}

describe('photo guidance', () => {
  it('requires three and encourages four or more', () => {
    expect(photoGuidance(0).tone).toBe('required')
    expect(photoGuidance(2)).toMatchObject({ tone: 'required', title: '1 more to go' })
    expect(photoGuidance(3).tone).toBe('encourage')
    expect(photoGuidance(4).tone).toBe('good')
    expect(photoGuidance(6).tone).toBe('full')
  })
})

describe('image measurements', () => {
  it('measures brightness from 0 to 1', () => {
    expect(meanLuminance(image(4, 4, () => 0))).toBe(0)
    expect(meanLuminance(image(4, 4, () => 255))).toBeCloseTo(1)
    expect(meanLuminance(image(2, 1, (x) => (x === 0 ? 0 : 255)))).toBeCloseTo(0.5)
  })

  it('skips transparent pixels', () => {
    const data = image(2, 1, () => 255)
    data[7] = 0
    data[4] = 0
    expect(meanLuminance(data)).toBeCloseTo(1)
  })

  it('hashes gradients by direction', () => {
    const falling = differenceHash(image(9, 8, (x) => 255 - x * 20))
    const rising = differenceHash(image(9, 8, (x) => x * 20))
    expect(falling).toBe('ffffffffffffffff')
    expect(rising).toBe('0000000000000000')
    expect(hammingDistance(falling, rising)).toBe(64)
    expect(hammingDistance(falling, falling)).toBe(0)
    expect(hammingDistance('f0', 'f')).toBe(Number.POSITIVE_INFINITY)
  })

  it('refuses an image smaller than the hash grid', () => {
    expect(() => differenceHash(new Uint8ClampedArray(8))).toThrow()
  })
})

describe('photo observations', () => {
  const analyses = new Map<string, PhotoAnalysis>([
    ['a', { id: 'a', luminance: 0.5, hash: 'ffffffffffffffff' }],
    ['b', { id: 'b', luminance: DARK_LUMINANCE - 0.05, hash: '0000000000000000' }],
    ['c', { id: 'c', luminance: 0.6, hash: 'fffffffffffffff0' }],
  ])

  it('points out dark photos and look-alikes by their position', () => {
    const notes = photoObservations(['a', 'b', 'c'], analyses).map((o) => o.text)
    expect(notes).toEqual([
      'Photo 2 looks a little dark. Photos in daylight usually read better on a phone.',
      'Photos 1 and 3 look alike. A different setting tells more of your story.',
    ])
  })

  it('follows the current order and ignores photos not measured yet', () => {
    const notes = photoObservations(['c', 'x', 'a'], analyses).map((o) => o.text)
    expect(notes).toEqual(['Photos 1 and 3 look alike. A different setting tells more of your story.'])
  })
})
