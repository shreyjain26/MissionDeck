import { expect, test } from 'vitest'
import { hazardsAlong, hazardsNear } from '../src/ship/hazards'
import { BODIES } from '../src/world/bodies'
import { KM_PER_PARSEC } from '../src/world/coords'
import { setLoadedStars } from '../src/world/stars'
import { SYSTEMS } from '../src/world/systems'
import { fakeStars } from './fakeStars'

test('before the stars arrive, only the Sun and planets count', () => {
  expect(hazardsNear([0, 0, 0]).map(({ name }) => name)).toEqual(BODIES.map(({ name }) => name))
})

test('adds the nearest star, and reuses the list until that changes', () => {
  setLoadedStars(fakeStars([10, 0, 0, 1, 1e6], [0, 10, 0, 1, 2e6]))
  const near = hazardsNear([9 * KM_PER_PARSEC, 0, 0])
  expect(near).toHaveLength(BODIES.length + 1)
  expect(near[BODIES.length].radiusKm).toBe(1e6)
  expect(hazardsNear([8 * KM_PER_PARSEC, 0, 0])).toBe(near)
  expect(hazardsNear([0, 9 * KM_PER_PARSEC, 0])[BODIES.length].radiusKm).toBe(2e6)
})

test('a trip takes in the stars close to its line, not the others', () => {
  setLoadedStars(fakeStars([10, 0, 0, 1, 1e6], [0, 10, 0, 1, 2e6], [30, 0, 0, 1, 3e6]))
  const hazards = hazardsAlong([0, 0, 0], [20 * KM_PER_PARSEC, 0, 0])
  expect(hazards.slice(BODIES.length).map(({ radiusKm }) => radiusKm)).toEqual([1e6])
})

test('around a star with planets, those planets count, even if the ship was far off at first', () => {
  const system = SYSTEMS.find(({ id }) => id === 'trappist-1')!
  const parsecs = system.positionKm.map((km) => km / KM_PER_PARSEC)
  // The star must sit at its own number in the list, so fill up with stars far away.
  const filler = Array.from({ length: system.star }, () => [900, 900, 900, 1, 1e6])
  setLoadedStars(fakeStars(...filler, [...parsecs, 1, system.radiusKm]))

  const [x, y, z] = system.positionKm
  const names = hazardsNear([x + 2 * KM_PER_PARSEC, y, z]).map(({ name }) => name)
  expect(names).toContain('TRAPPIST-1 e')
  expect(names).not.toContain('Proxima Centauri b')
})

test('a trip inside another star system watches out for its planets', () => {
  const [b, c] = SYSTEMS.find(({ id }) => id === 'trappist-1')!.planets
  const names = hazardsAlong(b.positionKm, c.positionKm).map(({ name }) => name)
  expect(names).toContain(b.name)
  expect(names).toContain(c.name)
  expect(names).not.toContain('Proxima Centauri b')
})
