import { Vector3 } from 'three'
import data from '../../../data/out/constellations.json'

export type Constellation = {
  id: string
  name: string
  lines: number[][] // pairs of star indices
  center: number[] // direction, seen from the Sun
}

export const CONSTELLATIONS: Constellation[] = data

/** Star positions are x, y, z, x, y, z, ... */
const starAt = (positions: Float32Array, star: number) =>
  positions.subarray(star * 3, star * 3 + 3)

/**
 * The shapes for the graphics card. Each line is a thin rectangle with 4 corners,
 * because plain lines can only be 1 pixel wide. Every corner knows both ends.
 */
export function buildLines(constellations: Constellation[], positions: Float32Array) {
  const start: number[] = []
  const end: number[] = []
  const corner: number[] = [] // which end (0 or 1), which side (-1 or 1)
  const owner: number[] = [] // which constellation
  const triangles: number[] = []

  constellations.forEach(({ lines }, constellation) => {
    for (const [a, b] of lines) {
      const first = owner.length
      for (const [atEnd, side] of [[0, -1], [0, 1], [1, -1], [1, 1]]) {
        start.push(...starAt(positions, a))
        end.push(...starAt(positions, b))
        corner.push(atEnd, side)
        owner.push(constellation)
      }
      triangles.push(first, first + 1, first + 2, first + 2, first + 1, first + 3)
    }
  })
  return {
    start: new Float32Array(start),
    end: new Float32Array(end),
    corner: new Float32Array(corner),
    owner: new Float32Array(owner),
    triangles: new Uint16Array(triangles),
  }
}

/** One ring for each star that belongs to a constellation. */
export function buildRings(constellations: Constellation[], positions: Float32Array) {
  const ringPositions: number[] = []
  const owner: number[] = []
  constellations.forEach(({ lines }, constellation) => {
    for (const star of new Set(lines.flat())) {
      ringPositions.push(...starAt(positions, star))
      owner.push(constellation)
    }
  })
  return { positions: new Float32Array(ringPositions), owner: new Float32Array(owner) }
}

const NAME_STEPS = [-0.08, -0.04, 0, 0.04, 0.08] // radians to try around the middle, about 5 degrees

/** The middle of the shape, as far away as a typical star in it. In parsecs from the Sun. */
export function middleOf(constellation: Constellation, positions: Float32Array): Vector3 {
  const distances = [...new Set(constellation.lines.flat())]
    .map((star) => Math.hypot(...starAt(positions, star)))
    .sort((a, b) => a - b)
  const typical = distances[Math.floor(distances.length / 2)]
  return new Vector3(...constellation.center).multiplyScalar(typical)
}

/**
 * Where to put the name: near the middle of the shape, in the spot with the most room
 * between its stars, and as far away as a typical star in it.
 */
export function labelPosition(constellation: Constellation, positions: Float32Array): Vector3 {
  const directions = [...new Set(constellation.lines.flat())].map((star) =>
    new Vector3(...starAt(positions, star)).normalize(),
  )

  const middle = middleOf(constellation, positions)
  const distance = middle.length()
  middle.normalize()
  const east = new Vector3(0, 0, 1).cross(middle).normalize()
  const north = middle.clone().cross(east)

  let best = middle
  let mostRoom = -Infinity
  for (const right of NAME_STEPS) {
    for (const up of NAME_STEPS) {
      const spot = middle.clone().addScaledVector(east, right).addScaledVector(north, up)
      spot.normalize()
      const room = Math.min(...directions.map((star) => star.angleTo(spot)))
      const score = room - 0.3 * spot.angleTo(middle) // prefer the middle when it's close
      if (score > mostRoom) {
        mostRoom = score
        best = spot
      }
    }
  }
  return best.multiplyScalar(distance)
}
