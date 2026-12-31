import { Vector3 } from 'three'
import { expect, test } from 'vitest'
import {
  CONSTELLATIONS,
  buildLines,
  buildRings,
  labelPosition,
} from '../src/world/constellations'

// Three stars in a row, 10 parsecs away along x, and one constellation joining them.
const positions = new Float32Array([10, -1, 0, 10, 0, 0, 10, 1, 0])
const row = { id: 'Row', name: 'Row', lines: [[0, 1], [1, 2]], center: [1, 0, 0] }

test('the real file has all 88 constellations', () => {
  expect(CONSTELLATIONS).toHaveLength(88)
})

test('each line is a rectangle whose corners know both ends', () => {
  const lines = buildLines([row], positions)
  expect(lines.owner).toHaveLength(8)
  expect(lines.triangles).toHaveLength(12)
  expect([...lines.start.slice(12, 15)]).toEqual([10, 0, 0]) // second line: from star 1
  expect([...lines.end.slice(12, 15)]).toEqual([10, 1, 0]) // to star 2
  expect(Math.max(...lines.triangles)).toBe(7)
})

test('a star on two lines gets one ring', () => {
  const rings = buildRings([row, row], positions)
  expect([...rings.owner]).toEqual([0, 0, 0, 1, 1, 1])
})

test('the name keeps clear of the stars but stays close to the shape', () => {
  const name = labelPosition(row, positions)
  expect(name.length()).toBeCloseTo(10, 0)
  expect(name.angleTo(new Vector3(1, 0, 0))).toBeGreaterThan(0.03) // star 1 is in the middle
  expect(name.angleTo(new Vector3(1, 0, 0))).toBeLessThan(0.12)
})
