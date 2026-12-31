import { expect, test } from 'vitest'
import {
  type Hazard,
  entryPoint,
  keepOutside,
  limitMove,
  nearestHazard,
  safetyRadius,
  stepRebound,
  warningRadius,
  zoneOf,
} from '../src/ship/safety'
import type { MutablePosition } from '../src/world/coords'
import { distanceBetween } from '../src/world/vec'
import { makeRandom, randomDirection } from './random'

const planet: Hazard = { name: 'Planet', centreKm: [0, 0, 0], radiusKm: 1000, isStar: false }
const star: Hazard = { name: 'Star', centreKm: [1e7, 0, 0], radiusKm: 1e6, isStar: true }

test('a star keeps the ship much further away than a planet', () => {
  expect(safetyRadius(star) / star.radiusKm).toBeGreaterThan(
    (safetyRadius(planet) / planet.radiusKm) * 2,
  )
  expect(warningRadius(planet)).toBeGreaterThan(safetyRadius(planet))
})

test('knows which zone the ship is in', () => {
  expect(zoneOf([5000, 0, 0], planet)).toBe('clear')
  expect(zoneOf([1300, 0, 0], planet)).toBe('warning')
  expect(zoneOf([1100, 0, 0], planet)).toBe('danger')
})

test('the nearest hazard is the one with the nearest surface, not the nearest centre', () => {
  // 7,000,000 km from the star's centre but 6,000,000 from its surface.
  expect(nearestHazard([3e6, 0, 0], [planet, star]).name).toBe('Planet')
  expect(nearestHazard([6e6, 0, 0], [planet, star]).name).toBe('Star')
})

test('finds where a line enters a ball', () => {
  expect(entryPoint([-3, 0, 0], [3, 0, 0], [0, 0, 0], 1)).toBeCloseTo(1 / 3)
  expect(entryPoint([-3, 2, 0], [3, 2, 0], [0, 0, 0], 1)).toBeNull() // passes by
  expect(entryPoint([-3, 0, 0], [-2, 0, 0], [0, 0, 0], 1)).toBeNull() // stops short
  expect(entryPoint([2, 0, 0], [3, 0, 0], [0, 0, 0], 1)).toBeNull() // flies away
})

test('a move too fast to land inside still stops in front of the planet', () => {
  const to: MutablePosition = [50_000, 0, 0] // right through to the other side
  expect(limitMove([-50_000, 0, 0], to, [planet])).toBe(planet)
  expect(to[0]).toBeCloseTo(-safetyRadius(planet), 3)
})

test('no move ever ends inside a safety radius, or passes through one', () => {
  const random = makeRandom(1)
  for (let i = 0; i < 20_000; i++) {
    const from = randomDirection(random).map(
      (part) => part * safetyRadius(planet) * (1.0001 + random() ** 4 * 50),
    ) as MutablePosition
    const way = randomDirection(random).map((part) => part * 10 ** (random() * 7))
    const to = from.map((km, axis) => km + way[axis]) as MutablePosition
    limitMove(from, to, [planet, star])

    for (const hazard of [planet, star]) {
      const edge = safetyRadius(hazard)
      expect(distanceBetween(to, hazard.centreKm)).toBeGreaterThanOrEqual(edge)
      expect(entryPoint(from, to, hazard.centreKm, edge * 0.9999)).toBeNull()
    }
  }
})

test('a ship that is somehow inside comes straight out, even from the very centre', () => {
  const ship: MutablePosition = [0, 0, 0]
  expect(keepOutside(ship, [planet])).toBe(planet)
  expect(distanceBetween(ship, planet.centreKm)).toBeGreaterThanOrEqual(safetyRadius(planet))
})

test('a rebound moves outward only and ends clear of the warning zone within 3 seconds', () => {
  const ship: MutablePosition = [safetyRadius(planet), 0, 0]
  let seconds = 0
  let done = false
  while (!done && seconds < 10) {
    const before = ship[0]
    done = stepRebound(ship, { hazard: planet, secondsIn: 0 }, 1 / 60)
    expect(ship[0]).toBeGreaterThan(before)
    seconds += 1 / 60
  }
  expect(seconds).toBeLessThan(3)
  expect(zoneOf(ship, planet)).toBe('clear')
})
