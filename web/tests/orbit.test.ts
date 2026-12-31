import { expect, test } from 'vitest'
import { orbitAround } from '../src/ship/orbit'
import type { MutablePosition, Position } from '../src/world/coords'
import { distanceBetween } from '../src/world/vec'

const CENTRE: Position = [1000, 2000, 3000]
const START: Position = [1100, 2000, 3000]
const orbit = (east: number, north: number) => {
  const out: MutablePosition = [0, 0, 0]
  orbitAround(START, CENTRE, east, north, out)
  return out
}

test('a quarter turn east, then north', () => {
  expect(distanceBetween(orbit(Math.PI / 2, 0), [1000, 2100, 3000])).toBeLessThan(1e-6)
  const north = orbit(0, Math.PI / 4)
  expect(north[2]).toBeGreaterThan(3070)
  expect(distanceBetween(north, CENTRE)).toBeCloseTo(100)
})

test('stops before going over a pole', () => {
  const [x, , z] = orbit(0, 10)
  expect(z).toBeLessThan(3100)
  expect(x).toBeGreaterThan(1000) // still on the side it came from
})
