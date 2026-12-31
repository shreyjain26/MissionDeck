import { expect, test } from 'vitest'
import { apparentRadiusPx } from '../src/world/apparentSize'

test('a ball that fills the view is half the screen high', () => {
  // With a 90 degree view, a radius equal to the distance reaches the edge.
  expect(apparentRadiusPx(5, 5, 90, 720)).toBeCloseTo(360)
})

test('twice as far away looks half as big', () => {
  expect(apparentRadiusPx(1, 200, 50, 720)).toBeCloseTo(apparentRadiusPx(1, 100, 50, 720) / 2)
})
