import type { Destination } from '../world/destinations'
import { EXOPLANETS, type Look } from '../world/systems'

/** What makes arriving at one place look different from arriving at another. */
export type TripStyle = {
  streaks: string // colour of the warp streaks, and of the wormhole
  swing: number // radians: how strongly the last part of the way curves around the body
  dive: number // lowest point of a swoop before the final height, in radii (0: no swoop)
  bank: number // radians to lean into the swing, like an aeroplane
}

const PLAIN: TripStyle = { streaks: '#c0dcff', swing: 0, dive: 0, bank: 0 }

// The curves are gentle on purpose: circling around a planet on arrival looked wrong.
const STYLES: Record<string, Partial<TripStyle>> = {
  // A quick, tight hook around the smallest planet.
  mercury: { streaks: '#d9cdb8', swing: 0.9, bank: 0.5 },
  // From the other side, because Venus itself spins backwards.
  venus: { streaks: '#ffdc8a', swing: -0.8, bank: -0.3 },
  // Coming home: a calm, wide turn.
  earth: { streaks: '#6db3ff', swing: 0.6, bank: 0.25 },
  // Like Apollo: a low pass over the surface, then up again.
  moon: { streaks: '#e8e8f0', swing: -0.5, dive: 2, bank: -0.2 },
  // A steep turn, low over the dust.
  mars: { streaks: '#ff7a45', swing: 0.7, dive: 2.4, bank: 0.45 },
  // The widest curve, around the biggest planet.
  jupiter: { streaks: '#ffb98a', swing: 1, bank: 0.3 },
  // A glide that dips low over the rings.
  saturn: { streaks: '#f3dca4', swing: -0.6, dive: 3, bank: -0.4 },
  // Uranus lies on its side, so the ship leans over a long way too.
  uranus: { streaks: '#a5f2f0', swing: 0.5, bank: 0.9 },
  // A plunge through the fastest winds there are.
  neptune: { streaks: '#4d7dff', swing: 0.4, dive: 1.9, bank: 0.2 },
  // A slow, heavy curve through golden light.
  sun: { streaks: '#ffc24d', swing: -0.6, bank: -0.35 },
}
const STYLES_BY_KIND: Record<Destination['kind'], Partial<TripStyle>> = {
  body: {},
  site: { swing: 0.3 }, // a short, steady turn into the hover
  star: { swing: 0.6, bank: 0.3 },
  exoplanet: { swing: 0.6 },
  viewpoint: { streaks: '#b79cff' },
  constellation: {},
}

// Planets of other stars: one style for each kind of world.
const STYLES_BY_LOOK: Record<Look, Partial<TripStyle>> = {
  lava: { streaks: '#ff5a26', dive: 2.2, bank: 0.4 },
  rock: { streaks: '#d6b08c', swing: 0.8, bank: 0.3 },
  ocean: { streaks: '#5fd4ff', swing: -0.6, dive: 2.2, bank: -0.3 },
  ice: { streaks: '#e4f6ff', swing: 0.4, bank: 0.15 },
  haze: { streaks: '#c8b6ff', swing: -0.7, bank: -0.4 },
  giant: { streaks: '#ffd0a0', swing: 1, bank: 0.3 },
  'hot-giant': { streaks: '#ff6f91', swing: 0.9, bank: 0.5 },
  'blue-giant': { streaks: '#3f6bff', swing: 0.7, dive: 2.4, bank: 0.3 },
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
