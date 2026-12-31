import { expect, test } from 'vitest'
import {
  MAX_SPEED_KM_S,
  distanceAt,
  planTiming,
  tripSeconds,
  warpAt,
  wormholeAt,
} from '../src/ship/timing'

const hop = planTiming(1_500, 2_600, 2_600) // one landing site to another
const planet = planTiming(9e7, 23_000, 12_000) // Earth to Mars
const far = planTiming(4.5e9, 23_000, 90_000) // Earth to Neptune
const star = planTiming(5e15, 23_000, 2e9) // Earth to Betelgeuse
const all = [hop, planet, far, star]

/** Distance from the start, whichever end it is measured from. */
const done = (timing: typeof hop, seconds: number) => {
  const { km, from } = distanceAt(timing, seconds)
  return from === 'start' ? km : timing.length - km
}

test.each(all)('starts at the start, ends at the end, never goes back', (timing) => {
  const seconds = tripSeconds(timing)
  expect(done(timing, 0)).toBe(0)
  expect(done(timing, seconds)).toBe(timing.length)
  let before = 0
  for (let i = 1; i <= 400; i++) {
    const now = done(timing, (i / 400) * seconds)
    expect(now).toBeGreaterThanOrEqual(before)
    before = now
  }
})

test.each(all)('the parts of the trip fit together without a jump', (timing) => {
  for (const seam of [timing.leaving, timing.leaving + timing.middle]) {
    const jump = done(timing, seam + 1e-6) - done(timing, seam - 1e-6)
    expect(jump).toBeLessThan(1 + MAX_SPEED_KM_S * 2e-6)
  }
})

test('ten times as far at top speed takes about ten times as long', () => {
  const cruise = (km: number) => planTiming(km, 23_000, 23_000).middle
  expect(cruise(7.5e9) / cruise(2.8e9)).toBeCloseTo(7.5 / 2.8, 0)
  const seconds = [4e5, 9e7, 9e8, 4.5e9, 4e13, 5e15, 2.6e16].map((km) =>
    tripSeconds(planTiming(km, 23_000, 23_000)),
  )
  // Further always takes longer, on both sides of where wormholes begin.
  expect(seconds.slice(0, 4)).toEqual([...seconds.slice(0, 4)].sort((a, b) => a - b))
  expect(seconds.slice(4)).toEqual([...seconds.slice(4)].sort((a, b) => a - b))
  expect(seconds[3]).toBeGreaterThan(seconds[1] * 2)
  expect(seconds[5]).toBeGreaterThan(seconds[4] + 5) // Betelgeuse against Proxima Centauri
  expect(seconds[6]).toBeGreaterThan(seconds[5] + 5)
})

test.each([hop, planet, far, star])('never flies faster than the ship can', (timing) => {
  const step = 0.02
  for (let time = step; time < tripSeconds(timing); time += step) {
    if (wormholeAt(timing, time) >= 1 || wormholeAt(timing, time - step) >= 1) continue
    const speed = (done(timing, time) - done(timing, time - step)) / step
    expect(speed).toBeLessThan(MAX_SPEED_KM_S)
  }
})

test('a long cruise slows down in every turn', () => {
  const { leaving, middle, turns } = far
  expect(turns).toBeGreaterThan(1)
  const speedAt = (share: number) => {
    const time = leaving + middle * share
    return (done(far, time + 0.01) - done(far, time - 0.01)) / 0.02
  }
  for (let turn = 0; turn < turns; turn++) {
    expect(speedAt((turn + 0.5) / turns)).toBeLessThan(speedAt((turn + 0.02) / turns) * 0.5)
  }
  expect(planet.turns).toBe(0) // too short
})

test('only trips between the stars go through a wormhole: in, through, and out again', () => {
  expect([hop, planet, far, star].map(({ wormhole }) => wormhole)).toEqual([false, false, false, true])
  expect(wormholeAt(far, 20)).toBe(0)
  const { leaving, middle } = star
  expect(wormholeAt(star, 1)).toBe(0)
  expect(wormholeAt(star, leaving - 1)).toBeGreaterThan(0)
  expect(wormholeAt(star, leaving - 1)).toBeLessThan(1)
  expect(wormholeAt(star, leaving + middle / 2)).toBe(1)
  expect(wormholeAt(star, leaving + middle + 1)).toBeGreaterThan(1)
  expect(wormholeAt(star, tripSeconds(star))).toBe(0)
})

test('the streaks grow with the speed', () => {
  expect(warpAt(1_000)).toBe(0)
  expect(warpAt(MAX_SPEED_KM_S * 0.8)).toBe(1)
  expect(warpAt(MAX_SPEED_KM_S * 0.4)).toBeLessThan(warpAt(MAX_SPEED_KM_S * 0.6))
})
