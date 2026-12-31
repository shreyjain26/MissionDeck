import { expect, test } from 'vitest'
import { warningRadius } from '../src/ship/safety'
import { BODIES, getBody } from '../src/world/bodies'
import { KM_PER_PARSEC } from '../src/world/coords'
import { DESTINATIONS, getDestination } from '../src/world/destinations'
import { SITES } from '../src/world/sites'
import { EXOPLANETS, SYSTEMS } from '../src/world/systems'
import { distanceBetween } from '../src/world/vec'

test.each(DESTINATIONS.filter(({ radiusKm }) => radiusKm !== null))(
  '$name: the ship arrives outside the warning zone',
  ({ arrivalKm, lookAtKm, radiusKm, kind, id }) => {
    const isStar = kind === 'star' || id === 'sun'
    const hazard = { name: '', centreKm: lookAtKm, radiusKm: radiusKm!, isStar }
    expect(distanceBetween(arrivalKm, lookAtKm)).toBeGreaterThan(warningRadius(hazard) * 1.05)
  },
)

test('every landing site has a destination over the Moon', () => {
  for (const site of SITES) {
    expect(getDestination(site.id).lookAtKm).toEqual(getBody('moon').positionKm)
  }
})

test('the far view of Orion is 50 parsecs away and shows only Orion', () => {
  const far = getDestination('orion-from-50-parsecs')
  expect(Math.hypot(...far.arrivalKm) / KM_PER_PARSEC).toBeCloseTo(50)
  expect(far.constellation).toBe('Ori')
})

test('everything with a name label can be flown to', () => {
  for (const world of [...BODIES, ...SYSTEMS, ...EXOPLANETS]) {
    expect(getDestination(world.id).lookAtKm, world.name).toEqual(world.positionKm)
  }
})

test('every destination has a unique id and something to tell', () => {
  expect(new Set(DESTINATIONS.map(({ id }) => id)).size).toBe(DESTINATIONS.length)
  for (const { fact } of DESTINATIONS) expect(fact).toBeTruthy()
})
