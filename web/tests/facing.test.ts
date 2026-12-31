import { Quaternion, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { directionTo, faceDirection, headingOf } from '../src/ship/facing'

const looks = (orientation: Quaternion) => new Vector3(0, 0, -1).applyQuaternion(orientation)

test('looks in the direction, with north up', () => {
  const orientation = faceDirection(new Vector3(1, 0, 0), new Quaternion())
  expect(looks(orientation).x).toBeCloseTo(1)
  expect(new Vector3(0, 1, 0).applyQuaternion(orientation).z).toBeCloseTo(1)
})

test('can look straight north', () => {
  expect(looks(faceDirection(new Vector3(0, 0, 1), new Quaternion())).z).toBeCloseTo(1)
})

test('keeps its direction over the distance to a star', () => {
  const direction = directionTo([1e8, 0, 0], [1e8, 5e15, 0], new Vector3())
  expect(direction.toArray()).toEqual([0, 1, 0])
})

test('the heading grows when turning right', () => {
  expect(headingOf(new Vector3(1, 0, 0))).toBeCloseTo(0)
  expect(headingOf(new Vector3(0, -1, 0))).toBeCloseTo(90) // north is up, so -y is to the right
  expect(headingOf(new Vector3(1, 0.1, 0))).toBeGreaterThan(350)
})
