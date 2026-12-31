import { BODIES, type World } from '../world/bodies'
import { KM_PER_PARSEC, type MutablePosition, type Position } from '../world/coords'
import { loadedStars, nearestStar } from '../world/stars'
import { EXOPLANETS, SYSTEMS } from '../world/systems'
import type { Hazard } from './safety'
import { WORMHOLE_FROM_KM } from './timing'

const toHazard = ({ id, name, positionKm, radiusKm }: World): Hazard => ({
  name,
  centreKm: positionKm,
  radiusKm,
  isStar: id === 'sun',
})
const BODY_HAZARDS = BODIES.map(toHazard)
const EXOPLANET_HAZARDS = EXOPLANETS.map(toHazard)

const NEAR_THE_LINE = 100 // radii: further from a trip's line than this can't matter
const WIDEST_CURVE = 0.15 // of its length: how far a trip can turn away from that line

export function starHazard(star: number): Hazard {
  const { positions, radiiKm } = loadedStars()!
  return {
    name: 'star',
    centreKm: [
      positions[star * 3] * KM_PER_PARSEC,
      positions[star * 3 + 1] * KM_PER_PARSEC,
      positions[star * 3 + 2] * KM_PER_PARSEC,
    ],
    radiusKm: radiiKm[star],
    isStar: true,
  }
}

let current: readonly Hazard[] = BODY_HAZARDS
let currentStar = -1

/**
 * Everything the ship could hit from here: the Sun, its planets, the Moon, the nearest star
 * and that star's planets. The list is only rebuilt when another star becomes the nearest.
 */
export function hazardsNear(positionKm: Position): readonly Hazard[] {
  const stars = loadedStars()
  if (!stars) return BODY_HAZARDS // the stars are still downloading
  const star = nearestStar(
    stars,
    positionKm[0] / KM_PER_PARSEC,
    positionKm[1] / KM_PER_PARSEC,
    positionKm[2] / KM_PER_PARSEC,
  )
  if (star !== currentStar) {
    currentStar = star
    const planets = SYSTEMS.find((system) => system.star === star)?.planets ?? []
    current = [...BODY_HAZARDS, starHazard(star), ...planets.map(toHazard)]
  }
  return current
}

/** Does the straight line between two points pass close to a ball, compared with its size? */
function isNearLine(centre: Position, radiusKm: number, from: Position, to: Position): boolean {
  const dx = to[0] - from[0]
  const dy = to[1] - from[1]
  const dz = to[2] - from[2]
  const x = centre[0] - from[0]
  const y = centre[1] - from[1]
  const z = centre[2] - from[2]
  const lengthSquared = dx * dx + dy * dy + dz * dz
  const along = lengthSquared > 0 ? (x * dx + y * dy + z * dz) / lengthSquared : 0
  const t = Math.max(0, Math.min(1, along))
  const away = Math.hypot(x - dx * t, y - dy * t, z - dz * t)
  if (away < radiusKm * NEAR_THE_LINE) return true
  const length = Math.sqrt(lengthSquared)
  return length <= WORMHOLE_FROM_KM && away < length * WIDEST_CURVE // the way there can curve
}

/** Everything close to the straight line between two points, for planning a trip. */
export function hazardsAlong(from: Position, to: Position): Hazard[] {
  const isNear = ({ centreKm, radiusKm }: Hazard) => isNearLine(centreKm, radiusKm, from, to)
  const hazards = [...BODY_HAZARDS, ...EXOPLANET_HAZARDS.filter(isNear)]
  const stars = loadedStars()
  if (!stars) return hazards

  const centre: MutablePosition = [0, 0, 0]
  for (let star = 0; star < stars.radiiKm.length - 1; star++) {
    for (let axis = 0; axis < 3; axis++) {
      centre[axis] = stars.positions[star * 3 + axis] * KM_PER_PARSEC
    }
    if (isNearLine(centre, stars.radiiKm[star], from, to)) hazards.push(starHazard(star))
  }
  return hazards
}
