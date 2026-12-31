import type { Position } from '../world/coords'
import type { Destination } from '../world/destinations'
import { distanceBetween } from '../world/vec'

/** What the ship can do around the body it is at. */
export type Manoeuvre = 'orbit' | 'approach' | 'fly-by' | 'rendezvous'

const CLOSE = 1.9 // radii from the middle of a planet
const CLOSE_TO_STAR = 4.4 // a star's warning zone starts at 4 radii
const PAST = 1.5 // a fly-by ends this many times further out than the normal orbit

/**
 * The same place, but with another end point. The autopilot plans the way there like any
 * other trip, so it is just as safe.
 */
export function manoeuvreTo(from: Destination, how: Manoeuvre, shipKm: Position): Destination {
  const target = from.normally ?? from // an earlier manoeuvre must not change the usual orbit
  if (target.radiusKm === null || how === 'orbit' || how === 'rendezvous') return target
  const centre = target.lookAtKm
  const orbitKm = distanceBetween(target.arrivalKm, centre)
  const away = distanceBetween(shipKm, centre)
  // A fly-by passes close to the body, because the straight line to the far side is blocked.
  const isStar = target.kind === 'star' || target.id === 'sun'
  const close = target.radiusKm * (isStar ? CLOSE_TO_STAR : CLOSE)
  const wanted = how === 'approach' ? Math.min(close, orbitKm) : -PAST * orbitKm
  const at = (axis: 0 | 1 | 2) =>
    centre[axis] + ((shipKm[axis] - centre[axis]) / away) * wanted
  return { ...target, arrivalKm: [at(0), at(1), at(2)], normally: target }
}
