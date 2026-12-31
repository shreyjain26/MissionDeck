import { expect, test } from 'vitest'
import { hazardsAlong, hazardsNear } from '../src/ship/hazards'
import { KM_PER_PARSEC } from '../src/world/coords'
import { setLoadedStars } from '../src/world/stars'
import { fakeStars } from './fakeStars'

test('before the stars arrive, only the Sun and planets count', () => {
  expect(hazardsNear([0, 0, 0]).map(({ name }) => name)).toEqual(['Sun', 'Earth', 'Moon', 'Mars'])
})

test('adds the nearest star, and reuses the list until that changes', () => {
  setLoadedStars(fakeStars([10, 0, 0, 1, 1e6], [0, 10, 0, 1, 2e6]))
  const near = hazardsNear([9 * KM_PER_PARSEC, 0, 0])
  expect(near).toHaveLength(5)
  expect(near[4].radiusKm).toBe(1e6)
  expect(hazardsNear([8 * KM_PER_PARSEC, 0, 0])).toBe(near)
  expect(hazardsNear([0, 9 * KM_PER_PARSEC, 0])[4].radiusKm).toBe(2e6)
})

test('a trip takes in the stars close to its line, not the others', () => {
  setLoadedStars(fakeStars([10, 0, 0, 1, 1e6], [0, 10, 0, 1, 2e6], [30, 0, 0, 1, 3e6]))
  const hazards = hazardsAlong([0, 0, 0], [20 * KM_PER_PARSEC, 0, 0])
  expect(hazards.slice(4).map(({ radiusKm }) => radiusKm)).toEqual([1e6])
})
