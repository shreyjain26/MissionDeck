import { Color } from 'three'
import { expect, test } from 'vitest'
import { starColor } from '../src/world/starColor'

test('hot stars are blue and cool stars are orange', () => {
  const rigel = starColor(-0.03, new Color())
  expect(rigel.b).toBeGreaterThan(rigel.r)

  const betelgeuse = starColor(1.5, new Color())
  expect(betelgeuse.r).toBeGreaterThan(betelgeuse.b)
})

test('blends halfway between two steps', () => {
  const low = starColor(0.65, new Color())
  const high = starColor(1.0, new Color())
  expect(starColor(0.825, new Color()).b).toBeCloseTo((low.b + high.b) / 2)
})

test('uses the end colours for values off the scale', () => {
  expect(starColor(-2, new Color()).getHexString()).toBe('9bb0ff')
  expect(starColor(5, new Color()).getHexString()).toBe('ff9c62')
})
