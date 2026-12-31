import { Quaternion, Vector3 } from 'three'
import type { MutablePosition, Position } from '../world/coords'
import type { Destination } from '../world/destinations'
import { copyInto, distanceBetween } from '../world/vec'
import { directionTo, faceDirection } from './facing'
import { type Path, planPath, pointAt } from './path'
import { type Hazard, entryPoint, warningRadius } from './safety'
import { type TripStyle, styleFor, withoutSwoops } from './styles'
import {
  type Timing,
  cruised,
  distanceAt,
  planTiming,
  smooth,
  tripSeconds,
  warpAt,
  wormholeAt,
} from './timing'

export type Trip = {
  destination: Destination
  path: Path
  timing: Timing
  style: TripStyle
  curve: Position // where the turns of a long cruise lead to, sideways, in km. Zero: no turns
  secondsIn: number
  seconds: number
  startOrientation: Quaternion
  endOrientation: Quaternion
}

type Ship = {
  positionKm: MutablePosition
  orientation: Quaternion
  live: { warp: number; wormhole: number; shake: number; roll: number }
}

const NO_TRAVEL_KM = 1
const TURN_SECONDS = 1.5
const TURN_BEFORE_LEAVING = 0.5 // seconds to start turning before the ship moves off
const NO_CURVE: Position = [0, 0, 0]
const CURVE_STEEPNESS = 0.4 // about 22 degrees away from the straight line
const CURVE_BANK = 0.5 // radians to lean into those turns
const NORTH = new Vector3(0, 0, 1)

/** `plain` leaves out the swoops, for a small move around the same planet. */
export function planTrip(
  { positionKm, orientation }: Ship,
  destination: Destination,
  hazards: readonly Hazard[],
  plain = false,
): Trip {
  const from: MutablePosition = [...positionKm]
  const path = planPath(from, destination.arrivalKm, hazards)
  const timing = planTiming(
    path.length,
    closeness(from, hazards),
    destination.radiusKm === null
      ? closeness(destination.arrivalKm, hazards)
      : distanceBetween(destination.arrivalKm, destination.lookAtKm),
  )
  const stays = path.length < NO_TRAVEL_KM
  const style = styleFor(destination)
  const direction = directionTo(destination.arrivalKm, destination.lookAtKm, new Vector3())
  const trip: Trip = {
    destination,
    path,
    timing,
    style: plain ? withoutSwoops(style) : style,
    curve: stays ? NO_CURVE : planCurve(from, destination.arrivalKm, timing),
    secondsIn: 0,
    seconds: stays ? TURN_SECONDS : TURN_BEFORE_LEAVING + tripSeconds(timing),
    startOrientation: orientation.clone(),
    endOrientation: faceDirection(direction, new Quaternion()),
  }
  // The turns and swoops bend the planned path, so check the bent one too. Safety beats style.
  if (!stays && !isClear(trip, hazards)) trip.curve = NO_CURVE
  if (!stays && !isClear(trip, hazards)) trip.style = withoutSwoops(style)
  return trip
}

/** How far the turns of a long cruise lead away from the straight line, and in which direction. */
function planCurve(from: Position, to: Position, timing: Timing): Position {
  if (timing.turns === 0) return NO_CURVE
  const forward = directionTo(from, to, new Vector3())
  const side = new Vector3().crossVectors(forward, NORTH)
  if (side.lengthSq() < 0.01) side.set(1, 0, 0) // flying straight north
  side.normalize()
  const up = new Vector3().crossVectors(side, forward)
  const cruiseKm = timing.length - timing.leaveKm - timing.arriveKm
  side.addScaledVector(up, 0.4).normalize() // mostly sideways, and a little up and down
  const { x, y, z } = side.multiplyScalar((CURVE_STEEPNESS * cruiseKm) / (Math.PI * timing.turns))
  return [x, y, z]
}

/** -1 to 1: how far into a left or right turn the ship is. 0 at both ends of the cruise. */
function turnAt(timing: Timing, seconds: number): number {
  if (timing.turns === 0) return 0
  const done = cruised(timing, seconds)
  return Math.sin(Math.PI * timing.turns * done) * Math.sin(Math.PI * done)
}

const SAMPLES = 900

/** Does the trip, bends included, stay out of every warning zone it didn't start in? */
function isClear(trip: Trip, hazards: readonly Hazard[]): boolean {
  const before: MutablePosition = [0, 0, 0]
  const at: MutablePosition = [0, 0, 0]
  placeAt(trip, 0, before)
  const relevant = hazards.filter(
    (hazard) => distanceBetween(before, hazard.centreKm) > warningRadius(hazard),
  )
  const flying = tripSeconds(trip.timing)
  for (let i = 1; i <= SAMPLES; i++) {
    placeAt(trip, (i / SAMPLES) * flying, at)
    for (const hazard of relevant) {
      // The whole line since the last sample: at top speed it is longer than a planet is wide.
      if (entryPoint(before, at, hazard.centreKm, warningRadius(hazard)) !== null) return false
    }
    copyInto(before, at)
  }
  return true
}

const DIVE_FROM = 5 // seconds before the end when a dive begins
const LOWEST_AT = 2 // and when it is at its lowest

/** Where the ship is after some seconds of flying, turns and swoops included. */
export function placeAt(trip: Trip, seconds: number, out: MutablePosition): void {
  const { path, timing, style, destination, curve } = trip
  const now = distanceAt(timing, seconds)
  pointAt(path, now.km, now.from, out)

  const turned = turnAt(timing, seconds)
  if (turned !== 0) for (let axis = 0; axis < 3; axis++) out[axis] += curve[axis] * turned
  if (destination.radiusKm === null || (style.swing === 0 && style.dive === 0)) return

  // Only near the body, and gone again on arrival: 0 at the end, 0 far away.
  const secondsLeft = tripSeconds(timing) - seconds
  const left = (now.from === 'end' ? now.km : path.length - now.km) / timing.endScale
  const swoop =
    (left / (left + 0.6)) * Math.exp(-left / 6) * smooth((2.5 * seconds) / tripSeconds(timing))
  const dive =
    style.dive === 0
      ? 0
      : smooth((DIVE_FROM - secondsLeft) / (DIVE_FROM - LOWEST_AT)) * smooth(secondsLeft / LOWEST_AT)
  if (swoop < 1e-6 && dive === 0) return

  // Turning around the body and changing the height can't lead into the body itself.
  const [cx, cy, cz] = destination.lookAtKm
  // Around a giant star, even a small angle is a long way. The top speed still counts.
  const orbitKm = distanceBetween(destination.arrivalKm, destination.lookAtKm)
  const angle = style.swing * swoop * Math.min(1, timing.endScale / orbitKm)
  const x = out[0] - cx
  const y = out[1] - cy
  const z = out[2] - cz
  const distance = Math.hypot(x, y, z)
  const lowest = Math.min(distance, destination.radiusKm * style.dive)
  const height = dive === 0 ? 1 : (lowest / distance) ** dive // 1: unchanged
  out[0] = cx + (x * Math.cos(angle) - y * Math.sin(angle)) * height
  out[1] = cy + (x * Math.sin(angle) + y * Math.cos(angle)) * height
  out[2] = cz + z * height
}

/** The distance to the middle of the nearest hazard: what "close by" means here. */
function closeness(positionKm: readonly [number, number, number], hazards: readonly Hazard[]) {
  return Math.min(...hazards.map((hazard) => distanceBetween(positionKm, hazard.centreKm)))
}

const LOOK_AHEAD = 0.4 // seconds
const ahead: MutablePosition = [0, 0, 0]
const heading = new Vector3()
const toTarget = new Vector3()
const wanted = new Quaternion()

/** Flies one frame of a trip. Returns true on arrival. */
export function stepTrip(ship: Ship, trip: Trip, delta: number): boolean {
  trip.secondsIn += delta
  const { path, timing, style, destination, seconds, secondsIn } = trip
  if (secondsIn >= seconds) {
    copyInto(ship.positionKm, destination.arrivalKm)
    ship.orientation.copy(trip.endOrientation)
    ship.live.warp = 0
    ship.live.wormhole = 0
    ship.live.roll = 0
    return true
  }
  if (path.length < NO_TRAVEL_KM) {
    const turned = smooth(secondsIn / seconds)
    ship.orientation.slerpQuaternions(trip.startOrientation, trip.endOrientation, turned)
    return false
  }

  const flown = Math.max(0, secondsIn - TURN_BEFORE_LEAVING)
  const left = seconds - secondsIn
  const share = secondsIn / seconds
  placeAt(trip, flown, ship.positionKm)
  ship.live.wormhole = wormholeAt(timing, flown)

  // Look slightly ahead along the path, and towards the target near the end.
  placeAt(trip, flown + LOOK_AHEAD, ahead)
  const speed = distanceBetween(ship.positionKm, ahead) / LOOK_AHEAD
  ship.live.warp = ship.live.wormhole > 0 ? 0 : warpAt(speed)
  directionTo(ship.positionKm, ahead, heading)
  directionTo(ship.positionKm, destination.lookAtKm, toTarget)
  heading.lerp(toTarget, smooth((share - 0.5) / 0.3) * smooth((7 - left) / 4))
  if (heading.lengthSq() > 0.01) faceDirection(heading.normalize(), wanted)
  // Turn gently at first. Towards the end, stay locked on the target.
  const turnRate = 3 + 57 * smooth((share - 0.6) / 0.3) * smooth((4 - left) / 2.5)
  ship.orientation.slerp(wanted, 1 - Math.exp(-turnRate * delta))

  // Lean into every turn, like an aeroplane.
  const arriving = Math.max(0, Math.min(1, 1 - left / Math.min(6, seconds / 2)))
  ship.live.roll =
    style.bank * Math.sin(arriving * Math.PI) ** 2 +
    (trip.curve === NO_CURVE ? 0 : CURVE_BANK * turnAt(timing, flown))
  return false
}
