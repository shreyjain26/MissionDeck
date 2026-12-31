import { Matrix4, Quaternion, Vector3 } from 'three'
import type { BodyData } from './bodies'

/**
 * A place on a globe's surface, in the globe's own axes: y is its north pole
 * and x is latitude 0, longitude 0. This matches how Three.js wraps our maps.
 */
export function latLonToVector3(lat: number, lon: number, radius: number): Vector3 {
  const latitude = (lat * Math.PI) / 180
  const longitude = (lon * Math.PI) / 180
  return new Vector3(
    radius * Math.cos(latitude) * Math.cos(longitude),
    radius * Math.sin(latitude),
    -radius * Math.cos(latitude) * Math.sin(longitude),
  )
}

/** The turn that tilts a globe the way it really pointed when Apollo 11 landed. */
export function globeOrientation(body: BodyData): Quaternion {
  const x = new Vector3(...body.primeMeridian)
  const y = new Vector3(...body.pole)
  const z = new Vector3().crossVectors(x, y)
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z))
}

/** The direction straight up from a place on a body, in the same axes as the stars. */
export function upFrom(body: BodyData, lat: number, lon: number): Vector3 {
  return latLonToVector3(lat, lon, 1).applyQuaternion(globeOrientation(body))
}
