import type { MutablePosition, Position } from './coords'

// Small helpers for 64-bit positions. Three.js vectors would work too, but these keep
// true positions (plain arrays) and drawing positions (Vector3) easy to tell apart.

export function distanceBetween(a: Position, b: Position): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}

export function copyInto(out: MutablePosition, from: Position): void {
  out[0] = from[0]
  out[1] = from[1]
  out[2] = from[2]
}

/** centre + (point - centre) scaled so that its length is `distance`. */
export function setDistance(
  out: MutablePosition,
  centre: Position,
  point: Position,
  distance: number,
): void {
  const current = distanceBetween(point, centre)
  // Exactly in the centre there is no "outward", so pick a direction.
  const scale = current > 0 ? distance / current : 0
  const x = current > 0 ? (point[0] - centre[0]) * scale : distance
  const y = (point[1] - centre[1]) * scale
  const z = (point[2] - centre[2]) * scale
  out[0] = centre[0] + x
  out[1] = centre[1] + y
  out[2] = centre[2] + z
}
