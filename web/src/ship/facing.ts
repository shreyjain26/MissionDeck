import { MathUtils, Matrix4, type Quaternion, Vector3 } from 'three'
import type { Position } from '../world/coords'

const NORTH = new Vector3(0, 0, 1) // in our data, z points to Earth's north
const SIDEWAYS = new Vector3(0, 1, 0)
const HERE = new Vector3(0, 0, 0)
const matrix = new Matrix4()

/** The direction (length 1) from one true position to another. */
export function directionTo(from: Position, to: Position, out: Vector3): Vector3 {
  return out.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize()
}

/** The orientation that looks in a direction, with north up. */
export function faceDirection(direction: Vector3, out: Quaternion): Quaternion {
  // Looking straight north, "north up" has no meaning, so use another direction.
  const up = Math.abs(direction.z) > 0.9999 ? SIDEWAYS : NORTH
  return out.setFromRotationMatrix(matrix.lookAt(HERE, direction, up))
}

/** Which way the ship points, in degrees from 0 to 360. Turning right makes it grow. */
export function headingOf(direction: Vector3): number {
  return MathUtils.euclideanModulo(-Math.atan2(direction.y, direction.x) * MathUtils.RAD2DEG, 360)
}
