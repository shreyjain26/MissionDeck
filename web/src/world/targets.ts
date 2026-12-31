import { Vector3 } from 'three'
import type { Hazard } from '../ship/safety'
import { type Constellation, middleOf } from './constellations'
import { KM_PER_PARSEC, type Position } from './coords'
import type { Destination } from './destinations'
import type { StarData } from './stars'
import { distanceBetween } from './vec'

// Destinations that depend on where the ship is. The fixed ones are in destinations.ts.

const STAR_DISTANCE = 5 // in radii, like STAR_DISTANCE in pipeline/routes.py
const VIEW_MARGIN = 0.5 // radians: roughly half of what fits on the screen
const BIG_ENOUGH_TO_BLOCK = 0.03 // radians

/** Any star in the sky, seen from close enough to be a ball. The ship stays on its own side. */
export function starDestination(
  stars: StarData,
  star: number,
  name: string,
  shipKm: Position,
): Destination {
  const centre = [0, 1, 2].map((axis) => stars.positions[star * 3 + axis] * KM_PER_PARSEC)
  const radiusKm = stars.radiiKm[star]
  const [x, y, z] = centre
  const back = (STAR_DISTANCE * radiusKm) / distanceBetween([x, y, z], shipKm)
  return {
    id: `star-${star}`,
    kind: 'star',
    group: 'Stars',
    fact: null,
    name,
    arrivalKm: [
      x + (shipKm[0] - x) * back,
      y + (shipKm[1] - y) * back,
      z + (shipKm[2] - z) * back,
    ],
    lookAtKm: [x, y, z],
    radiusKm,
    constellation: null,
  }
}

/**
 * Turns the ship to face a constellation. The ship stays where it is, unless a planet is in
 * the way: then it moves around to the other side of that planet, at the same height.
 */
export function constellationDestination(
  constellation: Constellation,
  stars: StarData,
  shipKm: Position,
  hazards: readonly Hazard[],
): Destination {
  const middle = middleOf(constellation, stars.positions).multiplyScalar(KM_PER_PARSEC)
  const facing = new Vector3(middle.x - shipKm[0], middle.y - shipKm[1], middle.z - shipKm[2])
  facing.normalize()

  let arrivalKm: Position = [...shipKm]
  for (const { centreKm, radiusKm } of hazards) {
    const toBody = new Vector3(
      centreKm[0] - shipKm[0],
      centreKm[1] - shipKm[1],
      centreKm[2] - shipKm[2],
    )
    const distance = toBody.length()
    const looksBig = Math.asin(Math.min(1, radiusKm / distance))
    if (looksBig < BIG_ENOUGH_TO_BLOCK) continue
    if (toBody.angleTo(facing) > looksBig + VIEW_MARGIN) continue
    arrivalKm = [
      centreKm[0] + facing.x * distance,
      centreKm[1] + facing.y * distance,
      centreKm[2] + facing.z * distance,
    ]
  }
  return {
    id: `constellation-${constellation.id}`,
    kind: 'constellation',
    group: 'Constellations',
    fact: null,
    name: constellation.name,
    arrivalKm,
    lookAtKm: [middle.x, middle.y, middle.z],
    radiusKm: null,
    constellation: constellation.id,
  }
}
