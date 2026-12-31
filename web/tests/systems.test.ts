import { expect, test } from 'vitest'
import { KM_PER_PARSEC } from '../src/world/coords'
import { EXOPLANETS, SYSTEMS, systemAt } from '../src/world/systems'

test('has ten star systems with 40 planets', () => {
  expect(SYSTEMS).toHaveLength(10)
  expect(EXOPLANETS).toHaveLength(40)
})

test('knows which system the ship is in', () => {
  const trappist = SYSTEMS.find(({ id }) => id === 'trappist-1')!
  expect(systemAt(trappist.planets[6].positionKm)).toBe(trappist)
  const [x, y, z] = trappist.positionKm
  expect(systemAt([x + KM_PER_PARSEC, y, z])).toBeNull()
  expect(systemAt([0, 0, 0])).toBeNull()
})
