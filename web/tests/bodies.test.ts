import { expect, test } from 'vitest'
import { BODIES, getBody } from '../src/world/bodies'

test('has every planet and the Moon, with the Sun at the centre', () => {
  expect(BODIES.map((body) => body.id)).toEqual([
    'sun',
    'mercury',
    'venus',
    'earth',
    'moon',
    'mars',
    'jupiter',
    'saturn',
    'uranus',
    'neptune',
  ])
  expect(getBody('sun').positionKm).toEqual([0, 0, 0])
})

test('finds a body by its id', () => {
  expect(getBody('moon').radiusKm).toBeCloseTo(1737.4)
})
