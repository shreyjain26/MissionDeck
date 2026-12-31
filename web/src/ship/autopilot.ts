import { Quaternion, Vector3 } from 'three'
import type { MutablePosition } from '../world/coords'
import type { Destination } from '../world/destinations'
import { distanceBetween } from '../world/vec'
import { directionTo, faceDirection } from './facing'
import { type Path, planPath, pointAt } from './path'
import type { Hazard } from './safety'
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
  secondsIn: number
  seconds: number
  startOrientation: Quaternion
  endOrientation: Quaternion
}

type Ship = {
  positionKm: MutablePosition
  orientation: Quaternion
  live: { warp: number; shake: number }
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
  const direction = directionTo(destination.arrivalKm, destination.lookAtKm, new Vector3())
  return {
    destination,
    path,
    timing,
    secondsIn: 0,
    seconds: stays ? TURN_SECONDS : TURN_BEFORE_LEAVING + tripSeconds(timing),
    startOrientation: orientation.clone(),
    endOrientation: faceDirection(direction, new Quaternion()),
  }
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
  const { path, timing, destination, seconds, secondsIn } = trip
  if (secondsIn >= seconds) {
    for (let axis = 0; axis < 3; axis++) ship.positionKm[axis] = destination.arrivalKm[axis]
    ship.orientation.copy(trip.endOrientation)
    ship.live.warp = 0
    return true
  }
  if (path.length < NO_TRAVEL_KM) {
    const turned = smooth(secondsIn / seconds)
    ship.orientation.slerpQuaternions(trip.startOrientation, trip.endOrientation, turned)
    return false
  }

  const flying = seconds - TURN_BEFORE_LEAVING
  const time = Math.max(0, secondsIn - TURN_BEFORE_LEAVING) / flying
  const now = distanceAt(timing, time)
  pointAt(path, now.km, now.from, ship.positionKm)
  ship.live.warp = warpAt(timing, time)

  // Look slightly ahead along the path, and towards the target near the end.
  const soon = distanceAt(timing, Math.min(1, time + 0.05))
  pointAt(path, soon.km, soon.from, ahead)
  directionTo(ship.positionKm, ahead, heading)
  directionTo(ship.positionKm, destination.lookAtKm, toTarget)
  heading.lerp(toTarget, smooth((time - 0.5) / 0.3))
  if (heading.lengthSq() > 0.01) faceDirection(heading.normalize(), wanted)
  ship.orientation.slerp(wanted, 1 - Math.exp(-5 * delta))
  // Whatever is left of the turn disappears over the last stretch.
  ship.orientation.slerp(trip.endOrientation, smooth((time - 0.8) / 0.2) * 0.3)
  return false
}
