import { expect, test } from 'vitest'
import { changeAltitude, orbitAround } from '../src/ship/orbit'
import type { Position } from '../src/world/coords'

const CENTRE: Position = [1000, 2000, 3000]
const distance = (a: Position, b: Position) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const expectAt = (actual: Position, expected: Position) =>
  expect(distance(actual, expected)).toBeLessThan(1e-6)

test('a quarter turn east, then north', () => {
  const start: Position = [1100, 2000, 3000]
  expectAt(orbitAround(start, CENTRE, Math.PI / 2, 0), [1000, 2100, 3000])
  const north = orbitAround(start, CENTRE, 0, Math.PI / 4)
  expect(north[2]).toBeGreaterThan(3070)
  expect(distance(north, CENTRE)).toBeCloseTo(100)
})

test('stops before going over a pole', () => {
  const [x, , z] = orbitAround([1100, 2000, 3000], CENTRE, 0, 10)
  expect(z).toBeLessThan(3100)
  expect(x).toBeGreaterThan(1000) // still on the side it came from
})

test('going closer changes the height, not the direction', () => {
  // 100 km from the centre of a ball with a 60 km radius: 40 km up, then 20.
  expectAt(changeAltitude([1100, 2000, 3000], CENTRE, 60, 0.5), [1080, 2000, 3000])
})

test('never reaches the surface', () => {
  let ship: Position = [1100, 2000, 3000]
  for (let i = 0; i < 100; i++) ship = changeAltitude(ship, CENTRE, 60, 0.5)
  expect(distance(ship, CENTRE)).toBeGreaterThan(61)
})
