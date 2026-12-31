import type { Position } from '../world/coords'

const HIGHEST_LATITUDE = 1.55 // radians: stop just before the poles, where north has no meaning
const LOWEST_ALTITUDE = 0.02 // in radii
const FURTHEST_KM = 2e10

/** Moves the ship around a centre, keeping its distance. Angles in radians. */
export function orbitAround(
  shipKm: Position,
  centreKm: Position,
  east: number,
  north: number,
): Position {
  const x = shipKm[0] - centreKm[0]
  const y = shipKm[1] - centreKm[1]
  const z = shipKm[2] - centreKm[2]
  const distance = Math.hypot(x, y, z)
  const longitude = Math.atan2(y, x) + east
  const latitude = Math.max(
    -HIGHEST_LATITUDE,
    Math.min(HIGHEST_LATITUDE, Math.asin(z / distance) + north),
  )
  return [
    centreKm[0] + distance * Math.cos(latitude) * Math.cos(longitude),
    centreKm[1] + distance * Math.cos(latitude) * Math.sin(longitude),
    centreKm[2] + distance * Math.sin(latitude),
  ]
}

/** Multiplies the ship's height above the surface by `factor`, without ever touching it. */
export function changeAltitude(
  shipKm: Position,
  centreKm: Position,
  radiusKm: number,
  factor: number,
): Position {
  const x = shipKm[0] - centreKm[0]
  const y = shipKm[1] - centreKm[1]
  const z = shipKm[2] - centreKm[2]
  const distance = Math.hypot(x, y, z)
  const altitude = Math.max(radiusKm * LOWEST_ALTITUDE, (distance - radiusKm) * factor)
  const scale = Math.min(FURTHEST_KM, radiusKm + altitude) / distance
  return [centreKm[0] + x * scale, centreKm[1] + y * scale, centreKm[2] + z * scale]
}
