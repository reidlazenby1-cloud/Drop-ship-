import { DEFAULT_DISTANCE_KM, distanceKm, KM_PER_MI, toMiles, type Metro } from '@/config/dating'

const KM_PER_DEG_LAT = 111.32

export type RadarPoint = {
  id: number
  name: string
  x: number
  y: number
  miles: number
  label: boolean
  anchor: 'start' | 'end'
}

/**
 * Places around a metro on a flat map centered on the metro (north up), scaled so the default distance
 * fills `radius`. Equirectangular is plenty accurate at 50 miles. Labels are placed greedily, biggest place
 * first, on the outer side of each dot, and skipped when they would collide.
 */
export function radarPoints(
  metro: Metro,
  radius: number,
  { fontSize = 12, maxLabels = 5 }: { fontSize?: number; maxLabels?: number } = {},
): RadarPoint[] {
  const scale = radius / DEFAULT_DISTANCE_KM
  const kmPerDegLng = KM_PER_DEG_LAT * Math.cos((metro.lat * Math.PI) / 180)
  const boxes: { x1: number; y1: number; x2: number; y2: number }[] = [
    // Keep clear of the metro's own name under the center dot.
    {
      x1: -metro.name.length * fontSize * 0.36,
      y1: 6,
      x2: metro.name.length * fontSize * 0.36,
      y2: 10 + fontSize * 1.4,
    },
  ]
  let labels = 0
  return metro.nearby.map((place) => {
    const x = (place.lng - metro.lng) * kmPerDegLng * scale
    const y = -(place.lat - metro.lat) * KM_PER_DEG_LAT * scale
    const anchor = x < 0 ? 'end' : 'start'
    const width = place.name.length * fontSize * 0.58
    const gap = 8
    const box =
      anchor === 'start'
        ? { x1: x + gap, y1: y - fontSize * 0.7, x2: x + gap + width, y2: y + fontSize * 0.7 }
        : { x1: x - gap - width, y1: y - fontSize * 0.7, x2: x - gap, y2: y + fontSize * 0.7 }
    const clear = boxes.every((b) => box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2)
    const label = clear && labels < maxLabels
    if (label) {
      boxes.push(box)
      labels++
    }
    return { id: place.id, name: place.name, x, y, miles: toMiles(distanceKm(metro, place)), label, anchor }
  })
}

/** Rings drawn on the radar, in miles, with their radius in the same units as `radarPoints`. */
export function radarRings(radius: number) {
  const scale = radius / DEFAULT_DISTANCE_KM
  return [10, 25, 50].map((miles) => ({ miles, r: Math.min(radius, miles * KM_PER_MI * scale) }))
}
