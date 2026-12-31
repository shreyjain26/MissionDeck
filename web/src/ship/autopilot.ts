import { Quaternion, Vector3 } from 'three'
import type { MutablePosition } from '../world/coords'
import type { Destination } from '../world/destinations'
import { distanceBetween } from '../world/vec'
import { directionTo, faceDirection } from './facing'
import { type Path, planPath, pointAt } from './path'
import { type Hazard, warningRadius } from './safety'
import { type TripStyle, styleFor, withoutSwoops } from './styles'
import {
  type Timing,
  distanceAt,
  planTiming,
  smooth,
  tripSeconds,
  warpAt,
} from './timing'

export type Trip = {
  destination: Destination
  path: Path
  timing: Timing
  style: TripStyle
  secondsIn: number
  seconds: number
  startOrientation: Quaternion
  endOrientation: Quaternion
}

type Ship = {
  positionKm: MutablePosition
  orientation: Quaternion
  live: { warp: number; shake: number; roll: number }
}

const NO_TRAVEL_KM = 1
const TURN_SECONDS = 1.5
const TURN_BEFORE_LEAVING = 0.5 // seconds to start turning before the ship moves off

export function planTrip(
  { positionKm, orientation }: Ship,
  destination: Destination,
  hazards: readonly Hazard[],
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
    style,
    secondsIn: 0,
    seconds: stays
      ? TURN_SECONDS
      : TURN_BEFORE_LEAVING + tripSeconds(timing) + style.extraSeconds,
    startOrientation: orientation.clone(),
    endOrientation: faceDirection(direction, new Quaternion()),
  }
  // The swoops bend the planned path, so check the bent one too. Safety beats style.
  if (!stays && !isClear(trip, hazards)) trip.style = withoutSwoops(style)
  return trip
}

const SAMPLES = 600

/** Does the trip, swoops included, stay out of every warning zone it didn't start in? */
function isClear(trip: Trip, hazards: readonly Hazard[]): boolean {
  const at: MutablePosition = [0, 0, 0]
  placeAt(trip, 0, at)
  const relevant = hazards.filter(
    (hazard) => distanceBetween(at, hazard.centreKm) > warningRadius(hazard),
  )
  for (let i = 1; i <= SAMPLES; i++) {
    placeAt(trip, i / SAMPLES, at)
    for (const hazard of relevant) {
      if (distanceBetween(at, hazard.centreKm) < warningRadius(hazard)) return false
    }
  }
  return true
}

const LOWEST_AT = 0.82 // the share of the trip's time when a dive is at its lowest

/** Where the ship is after a share of the trip's time (0 to 1), swoops included. */
export function placeAt(trip: Trip, time: number, out: MutablePosition): void {
  const { path, timing, style, destination } = trip
  const now = distanceAt(timing, time)
  pointAt(path, now.km, now.from, out)
  if (destination.radiusKm === null || (style.swing === 0 && style.dive === 0)) return

  // Only near the body, and gone again on arrival: 0 at the end, 0 far away.
  const left = (now.from === 'end' ? now.km : path.length - now.km) / timing.endScale
  const swoop = (left / (left + 0.6)) * Math.exp(-left / 6) * smooth(time * 2.5)
  const dive =
    style.dive === 0
      ? 0
      : smooth((time - 0.55) / (LOWEST_AT - 0.55)) * (1 - smooth((time - LOWEST_AT) / (1 - LOWEST_AT)))
  if (swoop < 1e-6 && dive === 0) return

  // Turning around the body and changing the height can't lead into the body itself.
  const [cx, cy, cz] = destination.lookAtKm
  const angle = style.swing * swoop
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

const ahead: MutablePosition = [0, 0, 0]
const heading = new Vector3()
const toTarget = new Vector3()
const wanted = new Quaternion()

/** Flies one frame of a trip. Returns true on arrival. */
export function stepTrip(ship: Ship, trip: Trip, delta: number): boolean {
  trip.secondsIn += delta
  const { path, timing, style, destination, seconds, secondsIn } = trip
  if (secondsIn >= seconds) {
    for (let axis = 0; axis < 3; axis++) ship.positionKm[axis] = destination.arrivalKm[axis]
    ship.orientation.copy(trip.endOrientation)
    ship.live.warp = 0
    ship.live.roll = 0
    return true
  }
  if (path.length < NO_TRAVEL_KM) {
    const turned = smooth(secondsIn / seconds)
    ship.orientation.slerpQuaternions(trip.startOrientation, trip.endOrientation, turned)
    return false
  }

  const flying = seconds - TURN_BEFORE_LEAVING
  const time = Math.max(0, secondsIn - TURN_BEFORE_LEAVING) / flying
  placeAt(trip, time, ship.positionKm)
  ship.live.warp = warpAt(timing, time)
  // Whole rolls end the right way up. Leaning comes and goes.
  const arriving = Math.max(0, (time - 0.5) / 0.5)
  ship.live.roll =
    style.rolls * Math.PI * 2 * smooth(arriving) + style.bank * Math.sin(arriving * Math.PI) ** 2

  // Look slightly ahead along the path, and towards the target near the end.
  placeAt(trip, Math.min(1, time + 0.05), ahead)
  directionTo(ship.positionKm, ahead, heading)
  directionTo(ship.positionKm, destination.lookAtKm, toTarget)
  heading.lerp(toTarget, smooth((time - 0.5) / 0.3))
  if (heading.lengthSq() > 0.01) faceDirection(heading.normalize(), wanted)
  // Turn gently at first. Towards the end, stay locked on the target.
  const turnRate = 5 + 55 * smooth((time - 0.6) / 0.3)
  ship.orientation.slerp(wanted, 1 - Math.exp(-turnRate * delta))
  return false
}
