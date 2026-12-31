import { expect, test } from 'vitest'
import type { World } from '../src/world/bodies'
import { chooseLabels } from '../src/world/labels'

const PIXEL = 0.001 // radians
const world = (name: string, radiusKm: number, ...positionKm: [number, number, number]): World => ({
  id: name,
  name,
  radiusKm,
  positionKm,
})
const labelled = (...worlds: World[]) => {
  const out: boolean[] = []
  chooseLabels(worlds, [0, 0, 0], PIXEL, out)
  return worlds.filter((_, i) => out[i]).map(({ name }) => name)
}

test('far planets get a name; a big one nearby and anything in another system do not', () => {
  expect(
    labelled(
      world('near', 1_000, 0, 0, 5_000),
      world('far', 900, 1e8, 0, 0),
      world('elsewhere', 800, 0, 1e14, 0),
    ),
  ).toEqual(['far'])
})

test('of two that look close together, only the larger gets a name', () => {
  expect(labelled(world('earth', 6_000, 1e8, 0, 0), world('moon', 1_700, 1e8, 4e5, 0))).toEqual([
    'earth',
  ])
  expect(labelled(world('earth', 6_000, 1e8, 0, 0), world('moon', 1_700, 1e8, 4e7, 0))).toEqual([
    'earth',
    'moon',
  ])
})

test('nothing shows through a planet, but things in front of it keep their name', () => {
  const planet = world('planet', 6_000, 0, 0, 15_000)
  expect(labelled(planet, world('behind', 10, 0, 0, 1e6))).toEqual([])
  expect(labelled(planet, world('in front', 10, 0, 0, 5_000))).toEqual(['in front'])
})

test('a small world up close hides a larger one behind it', () => {
  // At the Moon, Mars once showed through it.
  const mars = world('mars', 3_390, 0, 0, 1e8)
  const moon = world('moon', 1_737, 0, 0, 4_500)
  expect(labelled(mars, moon)).toEqual([])
})
