// How a trip speeds up and slows down.
//
// The ship starts 20,000 km from Earth and may have 5,000,000,000,000,000 km to go. At a
// steady speed the start and the end would flash past in no time. So the speed doubles again
// and again until halfway, then halves again and again: each second covers the same share of
// the way, and both ends stay slow enough to see.

export type Timing = {
  length: number
  startScale: number // how far counts as "close" at the start, in km
  endScale: number // and at the end
  stretch: number // how many times the scale grows and shrinks: rises slowly with distance
}

export function planTiming(length: number, startScale: number, endScale: number): Timing {
  return {
    length,
    startScale,
    endScale,
    stretch: Math.log1p(length / 2 / startScale) + Math.log1p(length / 2 / endScale),
  }
}

/** 2 to 7 seconds, however far it is. Some destinations add a little: see styles.ts. */
export function tripSeconds({ stretch }: Timing): number {
  return Math.min(7, 2 + stretch * 0.17)
}

/** Slow at both ends. Goes from 0 to 1. */
export function smooth(t: number): number {
  const x = Math.max(0, Math.min(1, t))
  return x * x * (3 - 2 * x)
}

type Progress = { km: number; from: 'start' | 'end' }
const result: Progress = { km: 0, from: 'start' } // reused, because this runs every frame

/**
 * Where the ship is after a share of the trip's time (0 to 1): the distance from the
 * start in the first half, or the distance still to go in the second.
 */
export function distanceAt(timing: Timing, time: number): Progress {
  const { length, startScale, endScale, stretch } = timing
  const progress = smooth(time) * stretch
  if (progress < Math.log1p(length / 2 / startScale)) {
    result.km = startScale * Math.expm1(progress)
    result.from = 'start'
    return result
  }
  result.km = Math.min(length, endScale * Math.expm1(stretch - progress))
  result.from = 'end'
  return result
}

const WARP_FROM = 9 // short hops, such as from Earth to the Moon, have no warp

/** 0 to 1: how strong the warp effect is. Only the fast middle of a long trip has any. */
export function warpAt(timing: Timing, time: number): number {
  if (timing.stretch < WARP_FROM) return 0
  return smooth((time - 0.12) / 0.2) * (1 - smooth((time - 0.68) / 0.2))
}
