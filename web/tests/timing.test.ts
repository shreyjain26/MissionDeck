import { expect, test } from 'vitest'
import { distanceAt, planTiming, tripSeconds, warpAt } from '../src/ship/timing'

const short = planTiming(1_500, 2_600, 2_600) // one landing site to another
const long = planTiming(5e15, 20_000, 2e9) // Earth to Betelgeuse

/** Distance from the start, whichever end it is measured from. */
const done = (timing: typeof long, time: number) => {
  const { km, from } = distanceAt(timing, time)
  return from === 'start' ? km : timing.length - km
}

test.each([short, long])('starts at the start, ends at the end, never goes back', (timing) => {
  expect(done(timing, 0)).toBe(0)
  expect(done(timing, 1)).toBe(timing.length)
  let before = 0
  for (let time = 0.01; time <= 1; time += 0.01) {
    expect(done(timing, time)).toBeGreaterThanOrEqual(before)
    before = done(timing, time)
  }
})

test('the two halves of the trip meet in the middle', () => {
  const halfway = Math.log1p(long.length / 2 / long.startScale) / long.stretch
  let low = 0
  let high = 1
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2
    if (middle * middle * (3 - 2 * middle) < halfway) low = middle
    else high = middle
  }
  expect(done(long, low - 1e-9) / long.length).toBeCloseTo(0.5, 5)
  expect(done(long, high + 1e-9) / long.length).toBeCloseTo(0.5, 5)
})

test('a long trip starts and ends gently', () => {
  expect(done(long, 0.05)).toBeLessThan(long.startScale)
  expect(distanceAt(long, 0.95).km).toBeLessThan(long.endScale)
})

test('trips take between 2 and 7 seconds', () => {
  expect(tripSeconds(short)).toBeGreaterThanOrEqual(2)
  expect(tripSeconds(short)).toBeLessThan(3)
  expect(tripSeconds(long)).toBeGreaterThan(5)
  expect(tripSeconds(long)).toBeLessThanOrEqual(7)
})

test('only the middle of a long trip has warp', () => {
  expect(warpAt(long, 0.5)).toBe(1)
  expect(warpAt(long, 0.05)).toBe(0)
  expect(warpAt(long, 0.95)).toBe(0)
  expect(warpAt(short, 0.5)).toBe(0)
})
