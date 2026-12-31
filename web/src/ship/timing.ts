// How fast a trip goes, second by second.
//
// Leaving and arriving, the speed grows in step with the distance to the planet, so both ends
// stay slow enough to see. In between, the ship cruises at its top speed, which is the same on
// every trip: twice as far takes twice as long. On a long cruise it slows down for each turn.
//
// Even at that speed the nearest star is days away. Trips that far go through a wormhole.

import { KM_PER_PARSEC } from '../world/coords'

/** Nothing flies faster than this, by hand or on autopilot: 1,000 times the speed of light. */
export const MAX_SPEED_KM_S = 3e8

const GROWTH = 1.3 // near a planet the speed multiplies by e^1.3 (3.7 times) every second
const EASE_SECONDS = 0.9 // how long it takes to get going, and to come to rest
const CRUISE_KM_S = MAX_SPEED_KM_S * 0.86 // curves are longer than the straight line they follow
const SLOW_FOR_TURN = 0.6 // the share of the speed that is lost in the middle of a turn
const SECONDS_PER_TURN = 5
const SHORTEST_CRUISE = 2 // seconds: below this there is no time for a turn
const MOST_TURNS = 4

/** Longer trips go through a wormhole. */
export const WORMHOLE_FROM_KM = 8e9 // further than any trip between the planets of the Sun
const WORMHOLE_LEAVE = 5 // seconds until the ship is inside
const WORMHOLE_ARRIVE = 6 // seconds from the exit to the end of the trip
const WORMHOLE_OPENS = 2.2 // seconds the entrance takes to grow around the ship
const WORMHOLE_CLOSES = 1.6 // the same for the exit
const LIGHT_YEARS_PER_PARSEC = 3.2616

export type Timing = {
  length: number // km
  startScale: number // how far counts as "close" at the start, in km
  endScale: number // and at the end
  leaving: number // seconds of speeding up
  middle: number // seconds of cruising, or inside the wormhole
  arriving: number // seconds of slowing down
  leaveKm: number // how far the ship gets while speeding up
  arriveKm: number // and while slowing down
  turns: number // during the cruise
  wormhole: boolean
}

/** How many times (as a power of e) the distance has grown after some seconds of leaving. */
const growth = (seconds: number) =>
  GROWTH * (seconds - EASE_SECONDS * (1 - Math.exp(-seconds / EASE_SECONDS)))

/** The other way round: how many seconds that takes. */
function secondsFor(wanted: number): number {
  let low = 0
  let high = wanted / GROWTH + EASE_SECONDS
  for (let i = 0; i < 50; i++) {
    const middle = (low + high) / 2
    if (growth(middle) < wanted) low = middle
    else high = middle
  }
  return high
}

export function planTiming(length: number, startScale: number, endScale: number): Timing {
  if (length > WORMHOLE_FROM_KM) return planWormhole(length, startScale, endScale)

  const start = Math.min(startScale, length, CRUISE_KM_S / GROWTH / 3)
  const end = Math.min(endScale, length, CRUISE_KM_S / GROWTH / 3)
  // Speed up until the top speed, or until it is time to slow down again.
  const topScale = Math.min(CRUISE_KM_S / GROWTH, (length + start + end) / 2)
  const leaveKm = topScale - start
  const arriveKm = topScale - end
  const cruiseKm = Math.max(0, length - leaveKm - arriveKm)

  const straight = cruiseKm / CRUISE_KM_S // seconds
  const turns =
    straight < SHORTEST_CRUISE
      ? 0
      : Math.max(1, Math.min(MOST_TURNS, Math.round(straight / SECONDS_PER_TURN)))
  return {
    length,
    startScale: start,
    endScale: end,
    leaving: secondsFor(Math.log(topScale / start)),
    middle: turns === 0 ? straight : straight / (1 - SLOW_FOR_TURN / 2),
    arriving: secondsFor(Math.log(topScale / end)),
    leaveKm,
    arriveKm,
    turns,
    wormhole: false,
  }
}

/** Through a wormhole: about 18 seconds to the nearest star, and 35 to the furthest planets. */
function planWormhole(length: number, startScale: number, endScale: number): Timing {
  const lightYears = (length / KM_PER_PARSEC) * LIGHT_YEARS_PER_PARSEC
  const slowEnough = (seconds: number) => CRUISE_KM_S / GROWTH / Math.exp(growth(seconds))
  const start = Math.min(startScale, slowEnough(WORMHOLE_LEAVE))
  const end = Math.min(endScale, slowEnough(WORMHOLE_ARRIVE))
  return {
    length,
    startScale: start,
    endScale: end,
    leaving: WORMHOLE_LEAVE,
    middle: 6 + 0.35 * Math.sqrt(lightYears),
    arriving: WORMHOLE_ARRIVE,
    leaveKm: start * Math.expm1(growth(WORMHOLE_LEAVE)),
    arriveKm: end * Math.expm1(growth(WORMHOLE_ARRIVE)),
    turns: 0,
    wormhole: true,
  }
}

export const tripSeconds = ({ leaving, middle, arriving }: Timing) => leaving + middle + arriving

/** Slow at both ends. Goes from 0 to 1. */
export function smooth(t: number): number {
  const x = Math.max(0, Math.min(1, t))
  return x * x * (3 - 2 * x)
}

type Progress = { km: number; from: 'start' | 'end' }
const result: Progress = { km: 0, from: 'start' } // reused, because this runs every frame

/**
 * Where the ship is after some seconds: the distance from the start, or near the end the
 * distance still to go. (After billions of km, the small number is the more precise one.)
 */
export function distanceAt(timing: Timing, seconds: number): Progress {
  const { length, startScale, endScale, leaving, middle, arriving, leaveKm, arriveKm } = timing
  const left = leaving + middle + arriving - seconds
  result.from = 'start'
  if (seconds < leaving) {
    result.km = Math.min(length, startScale * Math.expm1(growth(Math.max(0, seconds))))
  } else if (left < arriving) {
    result.from = 'end'
    result.km = Math.min(length, endScale * Math.expm1(growth(Math.max(0, left))))
  } else if (timing.wormhole) {
    // Nobody can see out, so only the two ends matter. The distance grows many times
    // over until halfway, then shrinks again, so it is precise at both ends.
    const share = smooth((seconds - leaving) / middle)
    const half = length / 2
    if (share < 0.5) result.km = leaveKm * (half / leaveKm) ** (share * 2)
    else {
      result.from = 'end'
      result.km = arriveKm * (half / arriveKm) ** ((1 - share) * 2)
    }
  } else {
    result.km = leaveKm + (length - leaveKm - arriveKm) * cruised(timing, seconds)
  }
  return result
}

/** 0 to 1: how much of the cruise is done. The ship slows down once in every turn. */
export function cruised({ leaving, middle, turns }: Timing, seconds: number): number {
  if (middle === 0) return 0 // a short hop has no cruise
  const share = Math.max(0, Math.min(1, (seconds - leaving) / middle))
  if (turns === 0) return share
  const lost = SLOW_FOR_TURN / 2
  const wave = 2 * Math.PI * turns
  return (share * (1 - lost) + (lost * Math.sin(wave * share)) / wave) / (1 - lost)
}

/** Where a wormhole trip is: 0 outside, 0 to 1 entering, 1 inside, 1 to 2 leaving it. */
export function wormholeAt({ wormhole, leaving, middle }: Timing, seconds: number): number {
  if (!wormhole) return 0
  const entered = Math.max(0, Math.min(1, (seconds - leaving + WORMHOLE_OPENS) / WORMHOLE_OPENS))
  const left = Math.max(0, (seconds - leaving - middle) / WORMHOLE_CLOSES)
  return left >= 1 ? 0 : entered + left
}

/** 0 to 1: how strong the streaks are at a speed. Only close to the top speed. */
export const warpAt = (speedKmS: number) => smooth((speedKmS / MAX_SPEED_KM_S - 0.08) / 0.7)
