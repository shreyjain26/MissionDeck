import type { MutablePosition, Position } from '../world/coords'
import { distanceBetween, setDistance } from '../world/vec'

/** Something the ship must not fly into. */
export type Hazard = {
  name: string
  centreKm: Position
  radiusKm: number
  isStar: boolean // stars are hot, so the ship keeps much further away
}

export type Zone = 'clear' | 'warning' | 'danger'

/** Closer than this: a warning, and forced slowing. */
export const warningRadius = (hazard: Hazard) => hazard.radiusKm * (hazard.isStar ? 4 : 1.4)
/** The ship is never allowed closer than this. */
export const safetyRadius = (hazard: Hazard) => hazard.radiusKm * (hazard.isStar ? 2.5 : 1.15)

export function zoneOf(positionKm: Position, hazard: Hazard): Zone {
  const distance = distanceBetween(positionKm, hazard.centreKm)
  if (distance <= safetyRadius(hazard)) return 'danger'
  return distance < warningRadius(hazard) ? 'warning' : 'clear'
}

/** The hazard whose surface is closest. */
export function nearestHazard(positionKm: Position, hazards: readonly Hazard[]): Hazard {
  let nearest = hazards[0]
  let shortest = Infinity
  for (const hazard of hazards) {
    const height = distanceBetween(positionKm, hazard.centreKm) - hazard.radiusKm
    if (height < shortest) {
      shortest = height
      nearest = hazard
    }
  }
  return nearest
}

/** How far along the straight line from `from` to `to` (0 to 1) it enters a ball, or null. */
export function entryPoint(
  from: Position,
  to: Position,
  centre: Position,
  radius: number,
): number | null {
  const dx = to[0] - from[0]
  const dy = to[1] - from[1]
  const dz = to[2] - from[2]
  const fx = from[0] - centre[0]
  const fy = from[1] - centre[1]
  const fz = from[2] - centre[2]
  const length = Math.hypot(dx, dy, dz)
  if (length === 0) return null

  const closest = -(fx * dx + fy * dy + fz * dz) / length // distance along the line
  if (closest <= 0) return null // flying away from it
  const miss = Math.hypot(
    fx + (dx / length) * closest,
    fy + (dy / length) * closest,
    fz + (dz / length) * closest,
  )
  if (miss >= radius) return null
  const entry = closest - Math.sqrt(radius * radius - miss * miss)
  return entry > length ? null : Math.max(0, entry) / length
}

/**
 * Every move goes through here. If the move from `from` to `to` would enter a safety
 * radius, it shortens it (by changing `to`) and returns what the ship nearly hit.
 */
export function limitMove(
  from: Position,
  to: MutablePosition,
  hazards: readonly Hazard[],
): Hazard | null {
  let hit: Hazard | null = null
  for (const hazard of hazards) {
    const entry = entryPoint(from, to, hazard.centreKm, safetyRadius(hazard))
    if (entry === null) continue
    for (let axis = 0; axis < 3; axis++) to[axis] = from[axis] + (to[axis] - from[axis]) * entry
    hit = hazard
  }
  return keepOutside(to, hazards) ?? hit
}

/** Moves a point that is inside a safety radius straight out to the edge. */
export function keepOutside(
  positionKm: MutablePosition,
  hazards: readonly Hazard[],
): Hazard | null {
  let hit: Hazard | null = null
  for (const hazard of hazards) {
    const edge = safetyRadius(hazard)
    if (distanceBetween(positionKm, hazard.centreKm) >= edge) continue
    // A hair further out, so rounding can't leave it just inside.
    setDistance(positionKm, hazard.centreKm, positionKm, edge * (1 + 1e-9))
    hit = hazard
  }
  return hit
}

export type Rebound = {
  hazard: Hazard
  secondsIn: number
}

const REBOUND_SPEED = 2.5 // how quickly it covers the remaining distance, per second

/** Pushes the ship outward for one frame. Returns true once it is clear of the warning zone. */
export function stepRebound(
  positionKm: MutablePosition,
  { hazard }: Rebound,
  delta: number,
): boolean {
  const clear = warningRadius(hazard) * 1.05
  const goal = clear * 1.05 // aim a little beyond, or it would never quite get there
  const distance = distanceBetween(positionKm, hazard.centreKm)
  const next = distance + (goal - distance) * (1 - Math.exp(-REBOUND_SPEED * delta))
  setDistance(positionKm, hazard.centreKm, positionKm, next)
  return next >= clear
}
