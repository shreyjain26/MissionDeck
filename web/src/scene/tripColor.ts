import type { Color } from 'three'
import type { Trip } from '../ship/autopilot'
import { KM_PER_PARSEC } from '../world/coords'
import { loadedStars, nearestStar } from '../world/stars'

/** The colour of a trip. On the way to a star it is that star's own colour. */
export function tripColor({ destination, style }: Trip, out: Color) {
  const stars = loadedStars()
  if (destination.kind !== 'star' || !stars) {
    out.set(style.streaks)
    return
  }
  const [x, y, z] = destination.lookAtKm
  const star = nearestStar(stars, x / KM_PER_PARSEC, y / KM_PER_PARSEC, z / KM_PER_PARSEC)
  out.fromArray(stars.colors, star * 3)
}
