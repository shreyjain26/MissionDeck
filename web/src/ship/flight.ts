import { MathUtils, Quaternion, Vector3 } from 'three'
import type { MutablePosition, Position } from '../world/coords'
import { copyInto, distanceBetween } from '../world/vec'
import { directionTo, faceDirection } from './facing'
import { axis, isHeld, pointer } from './input'
import { orbitAround } from './orbit'
import { type Hazard, limitMove, nearestHazard, zoneOf } from './safety'
import { MAX_SPEED_KM_S } from './timing'

// In "distances to the nearest surface" per second.
const SPEED_NEAR = 1.5 // close to a planet, where there is something to look at
const SPEED_FAR = 6 // in open space
const FAR = 100 // this many radii away counts as open space
const BOOST = 3
const LONGEST_MOVE = 0.5 // of the distance to the nearest surface, in one frame
const SLOWDOWN_IN_WARNING_ZONE = 0.35
const DAMPING = 5 // how quickly the ship reaches the wanted speed, and stops again
const TURN_SPEED = { pitch: 0.9, yaw: 0.9, roll: 1.2 } // radians per second
const TURN_DAMPING = 6
const ZOOM_SPEED = 10 // how quickly scrolling takes effect
const ORBIT_SPEED = 0.012 // radians per second: a full circle takes about 9 minutes

type Ship = {
  positionKm: MutablePosition
  velocityKmS: MutablePosition
  orientation: Quaternion
  spin: Vector3
}

/**
 * The rule that makes a huge universe flyable: the top speed depends on how far away the
 * nearest surface is. Slow near the Moon, faster in the open, but never above the ship's limit.
 */
export function maxSpeed(
  heightKm: number,
  radiusKm: number, // of that nearest body
  boost: boolean,
  inWarningZone: boolean,
): number {
  const openness = MathUtils.clamp(Math.log(heightKm / radiusKm) / Math.log(FAR), 0, 1)
  const pace = MathUtils.lerp(SPEED_NEAR, SPEED_FAR, openness)
  const speed = Math.max(1, heightKm) * pace * (boost ? BOOST : 1)
  return Math.min(MAX_SPEED_KM_S, speed) * (inWarningZone ? SLOWDOWN_IN_WARNING_ZONE : 1)
}

const facing = new Vector3()
const turn = new Quaternion()
const axisOfTurn = new Vector3()
const next: MutablePosition = [0, 0, 0]

/** Flies one frame with the controls. Returns what the ship nearly flew into, if anything. */
export function stepFree(
  ship: Ship,
  hazards: readonly Hazard[],
  delta: number,
  radiansPerPixel: number,
): Hazard | null {
  const { positionKm, velocityKmS, orientation, spin } = ship

  // Turning.
  spin.x = MathUtils.damp(spin.x, axis('pitchUp', 'pitchDown') * TURN_SPEED.pitch, TURN_DAMPING, delta)
  spin.y = MathUtils.damp(spin.y, axis('yawLeft', 'yawRight') * TURN_SPEED.yaw, TURN_DAMPING, delta)
  spin.z = MathUtils.damp(spin.z, axis('rollLeft', 'rollRight') * TURN_SPEED.roll, TURN_DAMPING, delta)
  turnBy(orientation, spin.x * delta, spin.y * delta, spin.z * delta)
  // The sky follows the pointer.
  turnBy(orientation, pointer.dragY * radiansPerPixel, pointer.dragX * radiansPerPixel, 0)

  // Moving.
  const nearest = nearestHazard(positionKm, hazards)
  const height = distanceBetween(positionKm, nearest.centreKm) - nearest.radiusKm
  const slowed = zoneOf(positionKm, nearest) !== 'clear'
  // On a slow computer each frame covers more time. Never move so far that the ship could
  // skip past something.
  const top = Math.min(
    maxSpeed(height, nearest.radiusKm, isHeld('boost'), slowed),
    (height * LONGEST_MOVE) / delta,
  )
  const wanted = axis('forward', 'back') * top
  const zoomed = zoomStep(delta, height) * height * (slowed ? SLOWDOWN_IN_WARNING_ZONE : 1)
  facing.set(0, 0, -1).applyQuaternion(orientation)

  // After leaving a fast place, such as deep space, the old speed may be far too high.
  const speed = Math.hypot(velocityKmS[0], velocityKmS[1], velocityKmS[2])
  const cap = speed > top ? top / speed : 1
  for (let i = 0; i < 3; i++) {
    const direction = facing.getComponent(i)
    velocityKmS[i] = MathUtils.damp(velocityKmS[i] * cap, direction * wanted, DAMPING, delta)
    next[i] = positionKm[i] + velocityKmS[i] * delta + direction * zoomed
  }
  const hit = limitMove(positionKm, next, hazards)
  copyInto(positionKm, next)
  return hit
}

/** Circles a body for one frame: slowly by itself, or as the visitor drags. */
export function stepOrbit(
  ship: Ship,
  centreKm: Position,
  radiusKm: number,
  hazards: readonly Hazard[],
  delta: number,
  radiansPerPixel: number,
  drifts: boolean,
): Hazard | null {
  const { positionKm, orientation } = ship
  const distance = distanceBetween(positionKm, centreKm)
  const height = distance - radiusKm

  // Slower near the surface, so the ground stays under the pointer.
  const grip = Math.min(height / radiusKm, 3) * radiansPerPixel
  const east = -pointer.dragX * grip + (drifts ? ORBIT_SPEED * delta : 0)
  orbitAround(positionKm, centreKm, east, pointer.dragY * grip, next)

  const zoomed = 1 - (zoomStep(delta, height) * height) / distance
  for (let i = 0; i < 3; i++) next[i] = centreKm[i] + (next[i] - centreKm[i]) * zoomed
  const hit = limitMove(positionKm, next, hazards)
  copyInto(positionKm, next)

  // Keep facing the middle. Turning smoothly also finishes any turn left from the trip.
  faceDirection(directionTo(positionKm, centreKm, facing), turn)
  orientation.slerp(turn, 1 - Math.exp(-12 * delta))
  return hit
}

/** The share of the height to move forward this frame, from scrolling. Always below 1. */
function zoomStep(delta: number, height: number): number {
  const now = pointer.zoom * (1 - Math.exp(-ZOOM_SPEED * delta))
  pointer.zoom -= now
  const fastest = (MAX_SPEED_KM_S * delta) / Math.max(1, height)
  return MathUtils.clamp(1 - Math.exp(-now), -Math.min(1, fastest), Math.min(0.9, fastest))
}

function turnBy(orientation: Quaternion, pitch: number, yaw: number, roll: number): void {
  axisOfTurn.set(pitch, yaw, roll)
  const angle = axisOfTurn.length()
  if (angle === 0) return
  orientation.multiply(turn.setFromAxisAngle(axisOfTurn.divideScalar(angle), angle)).normalize()
}
