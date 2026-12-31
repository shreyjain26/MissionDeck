import type { Destination } from '../world/destinations'
import { EXOPLANETS, type Look } from '../world/systems'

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
  // A quick, tight hook around the smallest planet.
  mercury: { streaks: '#d9cdb8', swing: 2.2, bank: 0.6, extraSeconds: 1 },
  // Everything runs backwards here, like Venus's own spin.
  venus: { streaks: '#ffdc8a', twist: -1, swing: -1.2, rolls: -1, extraSeconds: 2 },
  // Coming home: a wide, calm turn with blue streaks.
  earth: { streaks: '#6db3ff', swing: 1.5, bank: 0.35, extraSeconds: 1.5 },
  // Like Apollo: a low pass over the surface, then up again.
  moon: { streaks: '#e8e8f0', swing: -1.8, dive: 2, bank: -0.25, extraSeconds: 2.5 },
  // A corkscrew through a spiral of red dust.
  mars: { streaks: '#ff7a45', twist: 1.6, swing: 1, rolls: 1, extraSeconds: 2 },
  // It takes a long, wide sweep to get around the biggest planet.
  jupiter: { streaks: '#ffb98a', twist: 0.3, swing: 2.4, bank: 0.3, extraSeconds: 3 },
  // A glide that dips low over the rings.
  saturn: { streaks: '#f3dca4', swing: -1.4, dive: 3, bank: -0.6, extraSeconds: 3 },
  // Uranus lies on its side, so the ship does too for a while.
  uranus: { streaks: '#a5f2f0', swing: 1, bank: Math.PI / 2, extraSeconds: 2 },
  // A plunge through the fastest winds there are.
  neptune: { streaks: '#4d7dff', twist: 2.4, swing: 0.8, dive: 1.9, extraSeconds: 2.5 },
  // A slow, heavy curve through golden light.
  sun: { streaks: '#ffc24d', twist: 0.4, swing: -0.8, bank: -0.5, extraSeconds: 2 },
}
const STYLES_BY_KIND: Record<Destination['kind'], Partial<TripStyle>> = {
  body: {},
  site: { swing: 0.5, extraSeconds: 1 }, // a short, steady turn into the hover
  star: { swing: 1.2, twist: 0.8, bank: 0.4, extraSeconds: 1.5 },
  exoplanet: { swing: 1.2, extraSeconds: 1.5 },
  viewpoint: { streaks: '#b79cff' },
  constellation: {},
}

// Planets of other stars: one style for each kind of world.
const STYLES_BY_LOOK: Record<Look, Partial<TripStyle>> = {
  lava: { streaks: '#ff5a26', twist: 1.8, dive: 2.2, bank: 0.4 },
  rock: { streaks: '#d6b08c', swing: 1.8, bank: 0.3 },
  ocean: { streaks: '#5fd4ff', swing: -1.4, dive: 2.2, bank: -0.3 },
  ice: { streaks: '#e4f6ff', twist: 0.5, rolls: 1 },
  haze: { streaks: '#c8b6ff', twist: -0.7, swing: -1, bank: -0.5 },
  giant: { streaks: '#ffd0a0', swing: 2.2, bank: 0.3 },
  'hot-giant': { streaks: '#ff6f91', twist: 2, swing: 1.6, bank: 0.7 },
  'blue-giant': { streaks: '#3f6bff', twist: 3, swing: 1, rolls: 1 },
}
const LOOKS = new Map(EXOPLANETS.map(({ id, look }) => [id, look]))

export function styleFor({ id, kind }: Destination): TripStyle {
  const look = LOOKS.get(id)
  return {
    ...PLAIN,
    ...STYLES_BY_KIND[kind],
    ...(look && STYLES_BY_LOOK[look]),
    ...STYLES[id],
  }
}

/** The same trip without the fancy flying. */
export function withoutSwoops(style: TripStyle): TripStyle {
  return { ...style, swing: 0, dive: 0 }
}
