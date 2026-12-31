import { Vector3 } from 'three'
import type { Constellation } from './constellations'
import type { StarData } from './stars'

// A map of the whole sky on a disc, tilted like a hologram on a table. The sky's north pole is
// in the middle, its south pole is the whole edge, and east runs the way a clock runs backwards,
// because we look at the sky from the inside.
export const MAP_WIDTH = 360
export const MAP_HEIGHT = 156
const HALF_WIDTH = 174
const HALF_HEIGHT = 72

const BRIGHT = 2.2 // magnitude: stars at least this bright get a bigger dot
const STEPS = 6 // a line between two stars bends on this map, so it is drawn in short parts
const TORN_APART = 60 // only a line over the south pole jumps this far in one step

/** Where a direction is on the map. */
export function toMap({ x, y, z }: Vector3): [x: number, y: number] {
  const around = Math.atan2(y, x)
  const out = Math.atan2(Math.hypot(x, y), z) / Math.PI // 0 in the north, 1 in the south
  return [
    MAP_WIDTH / 2 + HALF_WIDTH * out * Math.cos(around),
    MAP_HEIGHT / 2 - HALF_HEIGHT * out * Math.sin(around),
  ]
}

/** The other way round: which direction is this spot on the map? */
export function fromMap(mapX: number, mapY: number): Vector3 {
  const x = (mapX - MAP_WIDTH / 2) / HALF_WIDTH
  const y = (MAP_HEIGHT / 2 - mapY) / HALF_HEIGHT
  const fromNorth = Math.min(1, Math.hypot(x, y)) * Math.PI
  const around = Math.atan2(y, x)
  return new Vector3(
    Math.sin(fromNorth) * Math.cos(around),
    Math.sin(fromNorth) * Math.sin(around),
    Math.cos(fromNorth),
  )
}

/** Rings and spokes, to make the disc look like one. */
export const MAP_RINGS = [0.25, 0.5, 0.75, 1].map((out) => [HALF_WIDTH * out, HALF_HEIGHT * out])
export const MAP_SPOKES = Array.from({ length: 24 }, (_, hour) => {
  const angle = (hour / 24) * 2 * Math.PI
  const x = MAP_WIDTH / 2 + HALF_WIDTH * Math.cos(angle)
  const y = MAP_HEIGHT / 2 + HALF_HEIGHT * Math.sin(angle)
  return `M${MAP_WIDTH / 2} ${MAP_HEIGHT / 2}L${x.toFixed(1)} ${y.toFixed(1)}`
}).join('')

export type SkyShape = {
  id: string
  name: string
  path: string // its lines, ready for an SVG <path>
  stars: Vector3[] // the direction of each of its stars
}

export type SkyMap = { shapes: SkyShape[]; brightStars: string; otherStars: string }

const point = ([x, y]: [number, number]) => `${x.toFixed(1)} ${y.toFixed(1)}`

/** One line between two stars. */
function line(a: Vector3, b: Vector3): string {
  let path = `M${point(toMap(a))}`
  let before = toMap(a)
  const between = new Vector3()
  for (let step = 1; step <= STEPS; step++) {
    const now = toMap(between.lerpVectors(a, b, step / STEPS))
    const torn = Math.hypot(now[0] - before[0], now[1] - before[1]) > TORN_APART
    path += `${torn ? 'M' : 'L'}${point(now)}`
    before = now
  }
  return path
}

/** Draws the sky as seen from the ship. `offset` is where the Sun is from there, in parsecs. */
export function drawSkyMap(
  constellations: readonly Constellation[],
  { positions, absoluteMagnitudes }: StarData,
  offset: Vector3,
): SkyMap {
  const dots = { bright: '', other: '' }
  const shapes = constellations.map(({ id, name, lines }) => {
    const directions = new Map<number, Vector3>()
    for (const star of new Set(lines.flat())) {
      const direction = new Vector3().fromArray(positions, star * 3).add(offset)
      const magnitude = absoluteMagnitudes[star] + 5 * Math.log10(direction.length() / 10)
      directions.set(star, direction.normalize())
      // A line of no length with round ends is a dot.
      dots[magnitude <= BRIGHT ? 'bright' : 'other'] += `M${point(toMap(direction))}h0`
    }
    const path = lines
      .map(([a, b]) => line(directions.get(a)!, directions.get(b)!))
      .join('')
    return { id, name, path, stars: [...directions.values()] }
  })
  return { shapes, brightStars: dots.bright, otherStars: dots.other }
}

/** The constellation with a star closest to this direction. */
export function nearestShape(shapes: readonly SkyShape[], direction: Vector3): SkyShape {
  let nearest = shapes[0]
  let closest = -Infinity
  for (const shape of shapes) {
    for (const star of shape.stars) {
      const closeness = star.dot(direction)
      if (closeness > closest) {
        closest = closeness
        nearest = shape
      }
    }
  }
  return nearest
}
