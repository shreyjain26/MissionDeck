import { Vector3 } from 'three'
import { expect, test } from 'vitest'
import { pick } from '../src/ship/pick'
import { getBody } from '../src/world/bodies'
import { KM_PER_PARSEC, type Position } from '../src/world/coords'
import { EXOPLANETS } from '../src/world/systems'
import { fakeStars } from './fakeStars'

const PIXEL = 0.001 // radians
const stars = fakeStars([0, 0, 100, 0, 1e6], [0, 100, 0, 9, 1e6]) // the second is too faint
const farAway: Position = [0, 0, 50 * KM_PER_PARSEC]
const [x, y, z] = getBody('moon').positionKm
const nearMoon: Position = [x, y, z - 10_000]

test('a click on the Moon picks the Moon, even with a star behind it', () => {
  expect(pick(new Vector3(0, 0.1, 1).normalize(), nearMoon, stars, PIXEL)).toEqual({ body: 'moon' })
})

test('a click close to a star picks it; a click on empty sky picks nothing', () => {
  expect(pick(new Vector3(0, 0.01, 1).normalize(), farAway, stars, PIXEL)).toEqual({ star: 0 })
  expect(pick(new Vector3(0, 0.1, 1).normalize(), farAway, stars, PIXEL)).toBeNull()
})

test('stars too faint to see cannot be picked', () => {
  const ship: Position = [0, 0, 0]
  expect(pick(new Vector3(0, 1, 0), [ship[0] + 1e12, 0, 0], stars, PIXEL)).toBeNull()
})

test('from far away, clicking the Sun picks the Sun and not a planet beside it', () => {
  expect(pick(new Vector3(0, 0, -1), farAway, stars, PIXEL)).toEqual({ body: 'sun' })
})

test('planets of other stars can be picked too', () => {
  const planet = EXOPLANETS.find(({ id }) => id === 'trappist-1-e')!
  const [px, py, pz] = planet.positionKm
  expect(pick(new Vector3(0, 0, 1), [px, py, pz - 50_000], stars, PIXEL)).toEqual({ body: planet.id })
})
