import { Vector3 } from 'three'
import { BODIES } from '../world/bodies'
import { KM_PER_PARSEC, type Position } from '../world/coords'
import type { StarData } from '../world/stars'
import { EXOPLANETS } from '../world/systems'

export type Picked = { body: string } | { star: number } | null

const WORLDS = [...BODIES, ...EXOPLANETS]
const FINGER_PX = 14 // how far off a click may be
const FAINTEST_VISIBLE = 6.5 // the shader hides fainter stars

/** What is under the pointer? `direction` points from the ship through that spot. */
export function pick(
  direction: Vector3,
  shipKm: Position,
  stars: StarData | undefined,
  radiansPerPixel: number,
): Picked {
  const finger = FINGER_PX * radiansPerPixel
  const to = new Vector3()

  // Planets first: they are in front of the stars. The nearest one wins.
  let body: string | null = null
  let nearest = Infinity
  for (const { id, positionKm, radiusKm } of WORLDS) {
    to.set(positionKm[0] - shipKm[0], positionKm[1] - shipKm[1], positionKm[2] - shipKm[2])
    const distance = to.length()
    // From far outside the solar system its bodies all sit in one spot, too small to see.
    const looksBig = Math.asin(Math.min(1, radiusKm / distance))
    if (looksBig < radiansPerPixel / 2 && id !== 'sun') continue
    if (to.angleTo(direction) < Math.max(looksBig, finger) && distance < nearest) {
      nearest = distance
      body = id
    }
  }
  if (body) return { body }
  if (!stars) return null

  const { positions, absoluteMagnitudes } = stars
  let star = -1
  let closest = finger
  for (let i = 0; i < absoluteMagnitudes.length - 1; i++) {
    to.set(
      positions[i * 3] - shipKm[0] / KM_PER_PARSEC,
      positions[i * 3 + 1] - shipKm[1] / KM_PER_PARSEC,
      positions[i * 3 + 2] - shipKm[2] / KM_PER_PARSEC,
    )
    const parsecs = to.length()
    if (absoluteMagnitudes[i] + 5 * Math.log10(parsecs / 10) > FAINTEST_VISIBLE) continue
    const angle = to.angleTo(direction)
    if (angle < closest) {
      closest = angle
      star = i
    }
  }
  return star === -1 ? null : { star }
}
