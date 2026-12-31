import type { Destination } from '../world/destinations'

/** What makes the trip to one place look different from the trip to another. */
export type TripStyle = {
  streaks: string // colour of the warp streaks
  twist: number // how strongly the streaks spiral
  swing: number // radians to circle around the body while arriving
  dive: number // lowest point of a swoop before the final height, in radii (0: no swoop)
  rolls: number // full barrel rolls on the way in
  bank: number // radians to lean into the swing, like an aeroplane
  extraSeconds: number // time to enjoy it
}

const PLAIN: TripStyle = {
  streaks: '#c0dcff',
  twist: 0,
  swing: 0,
  dive: 0,
  rolls: 0,
  bank: 0,
  extraSeconds: 0,
}

const STYLES: Record<string, Partial<TripStyle>> = {
  // Coming home: a wide, calm turn with blue streaks.
  earth: { streaks: '#6db3ff', swing: 1.5, bank: 0.35, extraSeconds: 1.5 },
  // Like Apollo: a low pass over the surface, then up again.
  moon: { streaks: '#e8e8f0', swing: -1.8, dive: 2, bank: -0.25, extraSeconds: 2.5 },
  // A corkscrew through a spiral of red dust.
  mars: { streaks: '#ff7a45', twist: 1.6, swing: 1, rolls: 1, extraSeconds: 2 },
  // A slow, heavy curve through golden light.
  sun: { streaks: '#ffc24d', twist: 0.4, swing: -0.8, bank: -0.5, extraSeconds: 2 },
}
const STYLES_BY_KIND: Record<Destination['kind'], Partial<TripStyle>> = {
  body: {},
  site: { swing: 0.5, extraSeconds: 1 }, // a short, steady turn into the hover
  star: { swing: 1.2, twist: 0.8, bank: 0.4, extraSeconds: 1.5 },
  viewpoint: { streaks: '#b79cff' },
  constellation: {},
}

export function styleFor({ id, kind }: Destination): TripStyle {
  return { ...PLAIN, ...STYLES_BY_KIND[kind], ...STYLES[id] }
}

/** The same trip without the fancy flying. */
export function withoutSwoops(style: TripStyle): TripStyle {
  return { ...style, swing: 0, dive: 0 }
}
