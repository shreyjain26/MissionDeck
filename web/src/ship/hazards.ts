import { BODIES } from '../world/bodies'
import { KM_PER_PARSEC, type Position } from '../world/coords'
import { loadedStars, nearestStar } from '../world/stars'
import type { Hazard } from './safety'

const BODY_HAZARDS: Hazard[] = BODIES.map((body) => ({
  name: body.name,
  centreKm: body.positionKm,
  radiusKm: body.radiusKm,
  isStar: body.id === 'sun',
}))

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
 * Everything the ship could hit from here: the Sun, the planets, the Moon and the nearest
 * star. The list is only rebuilt when another star becomes the nearest.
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
    current = [...BODY_HAZARDS, starHazard(star)]
  }
  return current
}

/** Everything close to the straight line between two points, for planning a trip. */
export function hazardsAlong(from: Position, to: Position): Hazard[] {
  const hazards = [...BODY_HAZARDS]
  const stars = loadedStars()
  if (!stars) return hazards

  const { positions, radiiKm } = stars
  const start = from.map((km) => km / KM_PER_PARSEC)
  const way = to.map((km, axis) => km / KM_PER_PARSEC - start[axis])
  const lengthSquared = way[0] ** 2 + way[1] ** 2 + way[2] ** 2
  for (let star = 0; star < radiiKm.length - 1; star++) {
    const x = positions[star * 3] - start[0]
    const y = positions[star * 3 + 1] - start[1]
    const z = positions[star * 3 + 2] - start[2]
    const along = lengthSquared > 0 ? (x * way[0] + y * way[1] + z * way[2]) / lengthSquared : 0
    const t = Math.max(0, Math.min(1, along))
    const miss = Math.hypot(x - way[0] * t, y - way[1] * t, z - way[2] * t)
    if (miss * KM_PER_PARSEC < radiiKm[star] * 100) hazards.push(starHazard(star))
  }
  return hazards
}
