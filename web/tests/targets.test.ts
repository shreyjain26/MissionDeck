import { Vector3 } from 'three'
import { expect, test } from 'vitest'
import { hazardsNear } from '../src/ship/hazards'
import { CONSTELLATIONS } from '../src/world/constellations'
import { getBody } from '../src/world/bodies'
import { KM_PER_PARSEC, type Position } from '../src/world/coords'
import { constellationDestination, starDestination } from '../src/world/targets'
import { distanceBetween } from '../src/world/vec'
import { fakeStars } from './fakeStars'

test('a star is seen from 5 of its radii, on the side the ship came from', () => {
  const stars = fakeStars([0, 100, 0, 1, 1e8])
  const { arrivalKm, lookAtKm } = starDestination(stars, 0, 'Test', [0, 300 * KM_PER_PARSEC, 0])
  expect(distanceBetween(arrivalKm, lookAtKm) / 1e8).toBeCloseTo(5, 3)
  expect(arrivalKm[1]).toBeGreaterThan(lookAtKm[1])
})

const orion = CONSTELLATIONS.find(({ id }) => id === 'Ori')!
// Enough stars for Orion's line numbers. Only their distance matters here.
const stars = fakeStars(...Array.from({ length: 9_100 }, () => [0, 100, 0, 1, 1e6]))
const earth = getBody('earth')

test('facing a constellation leaves the ship where it is', () => {
  const ship: Position = [...earth.positionKm.slice(0, 1), 0, 1e9] as unknown as Position
  expect(constellationDestination(orion, stars, ship, hazardsNear(ship)).arrivalKm).toEqual(ship)
})

test('with Earth in the way, the ship moves around it at the same height', () => {
  const direction = new Vector3(...orion.center)
  const [x, y, z] = earth.positionKm
  const ship: Position = [
    x - direction.x * 20_000,
    y - direction.y * 20_000,
    z - direction.z * 20_000,
  ]
  const { arrivalKm } = constellationDestination(orion, stars, ship, hazardsNear(ship))
  expect(distanceBetween(arrivalKm, earth.positionKm)).toBeCloseTo(20_000, 1)
  const fromEarth = new Vector3(arrivalKm[0] - x, arrivalKm[1] - y, arrivalKm[2] - z)
  expect(fromEarth.angleTo(direction)).toBeLessThan(0.01)
})
