import type { MutablePosition, Position } from '../world/coords'
import { distanceBetween } from '../world/vec'
import { type Hazard, entryPoint, warningRadius } from './safety'

// A trip is a chain of straight lines and arcs. Where a planet is in the way, the path
// goes around it like a string pulled tight around a ball: straight, along the ball, straight.

type Line = { kind: 'line'; length: number; from: Position; to: Position }
type Arc = {
  kind: 'arc'
  length: number
  centre: Position
  radius: number
  start: Position // direction from the centre to where the arc begins
  side: Position // direction the arc sets off in
}
export type Path = { pieces: (Line | Arc)[]; length: number }

/** Trips stay just outside the warning zone. */
const KEEP_OUT = 1.05
const MOST_DETOURS = 8

type Vec = [number, number, number]
const minus = (a: Position, b: Position): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const plus = (a: Position, b: Position, by = 1): Vec => [
  a[0] + b[0] * by,
  a[1] + b[1] * by,
  a[2] + b[2] * by,
]
const dot = (a: Position, b: Position) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const unit = (a: Position): Vec => {
  const length = Math.hypot(...a)
  return [a[0] / length, a[1] / length, a[2] / length]
}
/** The part of `a` at a right angle to the direction `b`. */
const across = (a: Position, b: Position): Vec => plus(a, b, -dot(a, b))

const line = (from: Position, to: Position): Line => ({
  kind: 'line',
  length: distanceBetween(from, to),
  from,
  to,
})

export function planPath(from: Position, to: Position, hazards: readonly Hazard[]): Path {
  const pieces: Path['pieces'] = []
  let point = from

  // Setting off from inside a keep-out ball: first go straight up, out of it.
  for (const { hazard, radius } of keepOutBalls(hazards)) {
    if (distanceBetween(point, hazard.centreKm) >= radius) continue
    const out = plus(hazard.centreKm, unit(minus(point, hazard.centreKm)), radius * 1.0001)
    pieces.push(line(point, out))
    point = out
  }

  for (let detour = 0; detour < MOST_DETOURS; detour++) {
    const blocked = firstBlocked(point, to, hazards)
    if (!blocked) break
    const around = goAround(point, to, blocked.hazard.centreKm, blocked.radius)
    pieces.push(line(point, around.onto), around.arc)
    point = around.off
  }
  pieces.push(line(point, to))

  const real = pieces.filter((piece) => piece.length > 0)
  return { pieces: real, length: real.reduce((sum, piece) => sum + piece.length, 0) }
}

/**
 * The place at a distance along the path. Near the end, pass how far is left instead:
 * after billions of km, "3 km to go" is far more precise than "9,999,999,997 km done".
 */
export function pointAt(
  path: Path,
  distance: number,
  measuredFrom: 'start' | 'end',
  out: MutablePosition,
): void {
  const { pieces } = path
  if (pieces.length === 0) return
  const backwards = measuredFrom === 'end'
  let left = distance
  let index = backwards ? pieces.length - 1 : 0
  const last = backwards ? 0 : pieces.length - 1
  while (left > pieces[index].length && index !== last) {
    left -= pieces[index].length
    index += backwards ? -1 : 1
  }
  const piece = pieces[index]
  left = Math.min(left, piece.length)

  if (piece.kind === 'line') {
    const near = backwards ? piece.to : piece.from
    const far = backwards ? piece.from : piece.to
    const share = left / piece.length
    for (let axis = 0; axis < 3; axis++) {
      out[axis] = near[axis] + (far[axis] - near[axis]) * share
    }
    return
  }
  const angle = (backwards ? piece.length - left : left) / piece.radius
  for (let axis = 0; axis < 3; axis++) {
    out[axis] =
      piece.centre[axis] +
      piece.radius * (piece.start[axis] * Math.cos(angle) + piece.side[axis] * Math.sin(angle))
  }
}

function keepOutBalls(hazards: readonly Hazard[]) {
  return hazards.map((hazard) => ({ hazard, radius: warningRadius(hazard) * KEEP_OUT }))
}

function firstBlocked(from: Position, to: Position, hazards: readonly Hazard[]) {
  let first: { hazard: Hazard; radius: number } | null = null
  let earliest = Infinity
  for (const ball of keepOutBalls(hazards)) {
    // Slightly smaller, so a path that only touches the ball counts as clear.
    const entry = entryPoint(from, to, ball.hazard.centreKm, ball.radius * 0.999)
    if (entry !== null && entry < earliest) {
      earliest = entry
      first = ball
    }
  }
  return first
}

/** The tight string around one ball. */
function goAround(from: Position, to: Position, centre: Position, radius: number) {
  const a = minus(from, centre)
  const b = minus(to, centre)
  const towardsA = unit(a)
  let side = across(unit(b), towardsA)
  // Straight through the middle, every way round is as short. Pick one.
  if (Math.hypot(...side) < 1e-9) side = across([0, 0, 1], towardsA)
  if (Math.hypot(...side) < 1e-9) side = across([0, 1, 0], towardsA)
  side = unit(side)

  const between = Math.atan2(dot(b, side), dot(b, towardsA))
  const touchA = Math.acos(Math.min(1, radius / Math.hypot(...a)))
  const touchB = between - Math.acos(Math.min(1, radius / Math.hypot(...b)))
  const direction = (angle: number): Vec =>
    plus(
      [towardsA[0] * Math.cos(angle), towardsA[1] * Math.cos(angle), towardsA[2] * Math.cos(angle)],
      side,
      Math.sin(angle),
    )
  const start = direction(touchA)
  const arc: Arc = {
    kind: 'arc',
    length: Math.max(0, touchB - touchA) * radius,
    centre,
    radius,
    start,
    side: direction(touchA + Math.PI / 2),
  }
  return {
    onto: plus(centre, start, radius),
    arc,
    off: plus(centre, direction(Math.max(touchA, touchB)), radius),
  }
}
