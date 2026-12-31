import { expect, test } from 'vitest'
import { BODIES, getBody } from '../src/world/bodies'

test('has the four bodies, with the Sun at the centre', () => {
  expect(BODIES.map((body) => body.id)).toEqual(['sun', 'earth', 'moon', 'mars'])
  expect(getBody('sun').positionKm).toEqual([0, 0, 0])
})

test('finds a body by its id', () => {
  expect(getBody('moon').radiusKm).toBeCloseTo(1737.4)
})
