import type { World } from './bodies'
import type { Position } from './coords'
import { distanceBetween } from './vec'

const FURTHEST_KM = 3e10 // 200 times the distance from Earth to the Sun
const NO_LABEL_NEEDED_PX = 40 // a planet this big speaks for itself
const TOO_CLOSE_PX = 70 // names closer together than this would overlap

/**
 * Which worlds get a name on the screen? Fills `out` with yes or no for each of them.
 * `worlds` must be sorted from large to small: where two are close together, the larger wins.
 */
export function chooseLabels(
  worlds: readonly World[],
  shipKm: Position,
  radiansPerPixel: number,
  out: boolean[],
): void {
  for (let i = 0; i < worlds.length; i++) {
    const { positionKm, radiusKm } = worlds[i]
    const distance = distanceBetween(positionKm, shipKm)
    out[i] = distance < FURTHEST_KM && radiusKm / distance < NO_LABEL_NEEDED_PX * radiansPerPixel
    for (let j = 0; j < worlds.length && out[i]; j++) {
      if (j === i) continue
      const other = worlds[j]
      const otherDistance = distanceBetween(other.positionKm, shipKm)
      const angle = angleBetween(positionKm, other.positionKm, shipKm, distance * otherDistance)
      const looksBig = Math.asin(Math.min(1, other.radiusKm / otherDistance))
      // Even a small world hides a larger one, if it is in front of it.
      const hiddenBehind = otherDistance < distance && angle < looksBig
      const overlapsLarger = j < i && out[j] && angle < TOO_CLOSE_PX * radiansPerPixel
      if (hiddenBehind || overlapsLarger) out[i] = false
    }
  }
}

function angleBetween(a: Position, b: Position, eye: Position, lengths: number): number {
  const dot =
    (a[0] - eye[0]) * (b[0] - eye[0]) +
    (a[1] - eye[1]) * (b[1] - eye[1]) +
    (a[2] - eye[2]) * (b[2] - eye[2])
  return Math.acos(Math.max(-1, Math.min(1, dot / lengths)))
}
