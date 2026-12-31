import type { MutablePosition, Position } from '../world/coords'

const HIGHEST_LATITUDE = 1.55 // radians: stop just before the poles, where north has no meaning

/** Moves around a centre, keeping the distance. Angles in radians. The answer goes into `out`. */
export function orbitAround(
  shipKm: Position,
  centreKm: Position,
  east: number,
  north: number,
  out: MutablePosition,
): void {
  const x = shipKm[0] - centreKm[0]
  const y = shipKm[1] - centreKm[1]
  const z = shipKm[2] - centreKm[2]
  const distance = Math.hypot(x, y, z)
  const longitude = Math.atan2(y, x) + east
  const latitude = Math.max(
    -HIGHEST_LATITUDE,
    Math.min(HIGHEST_LATITUDE, Math.asin(z / distance) + north),
  )
  out[0] = centreKm[0] + distance * Math.cos(latitude) * Math.cos(longitude)
  out[1] = centreKm[1] + distance * Math.cos(latitude) * Math.sin(longitude)
  out[2] = centreKm[2] + distance * Math.sin(latitude)
}
