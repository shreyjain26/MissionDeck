import { Vector3 } from 'three'
import { expect, test } from 'vitest'
import type { Constellation } from '../src/world/constellations'
import { drawSkyMap, fromMap, nearestShape, toMap } from '../src/world/skyMap'
import { fakeStars } from './fakeStars'

const near = (actual: number[], expected: number[]) =>
  actual.forEach((value, i) => expect(value).toBeCloseTo(expected[i], 4))

test('north is in the middle, south is the edge, and east runs anticlockwise', () => {
  near(toMap(new Vector3(0, 0, 1)), [180, 78])
  near(toMap(new Vector3(1, 0, 0)), [267, 78])
  near(toMap(new Vector3(0, 1, 0)), [180, 42]) // 6 hours further east
  near(toMap(new Vector3(1e-9, 0, -1)), [354, 78])
})

test('a spot on the map leads back to the same direction', () => {
  for (const [x, y] of [[100, 60], [181, 78], [300, 100], [77, 81]]) {
    near(toMap(fromMap(x, y)), [x, y])
  }
})

const shape = (id: string, ...lines: number[][]): Constellation => ({
  id,
  name: id,
  lines,
  center: [1, 0, 0],
})
const HERE = new Vector3()

test('a line bends with the map, and is torn only over the south pole', () => {
  const stars = fakeStars([10, 0, 0, 0, 1], [0, 10, 0, 0, 1], [1, 0, -9, 0, 1], [-1, 0, -9, 0, 1])
  const [normal, south] = drawSkyMap([shape('a', [0, 1]), shape('b', [2, 3])], stars, HERE).shapes
  expect(normal.path.match(/L/g)).toHaveLength(6)
  expect(normal.path.match(/M/g)).toHaveLength(1)
  expect(south.path.match(/M/g)!.length).toBeGreaterThan(1)
})

test('stars move on the map when the ship does, and bright ones get a bigger dot', () => {
  const stars = fakeStars([10, 0, 0, 0, 1], [10, 10, 0, 9, 1])
  const lines = [shape('a', [0, 1])]
  const fromSun = drawSkyMap(lines, stars, HERE)
  expect(fromSun.brightStars).toBe('M267.0 78.0h0')
  expect(fromSun.otherStars).toBe('M241.5 52.5h0')
  // 10 parsecs further along x, the second star is straight to the side.
  const elsewhere = drawSkyMap(lines, stars, new Vector3(-10, 0, 1))
  expect(elsewhere.otherStars).toBe('M180.0 44.3h0')
})

test('finds the constellation closest to a direction', () => {
  const stars = fakeStars([10, 0, 0, 0, 1], [10, 1, 0, 0, 1], [0, 0, 10, 0, 1], [0, 1, 10, 0, 1])
  const { shapes } = drawSkyMap([shape('a', [0, 1]), shape('b', [2, 3])], stars, HERE)
  expect(nearestShape(shapes, new Vector3(1, 0, 0.5)).id).toBe('a')
  expect(nearestShape(shapes, new Vector3(0.2, 0, 1)).id).toBe('b')
})
