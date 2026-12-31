import { expect, test } from 'vitest'
import { formatDistance, formatSpeed } from '../src/cockpit/format'

test('distances switch from km to light years', () => {
  expect(formatDistance(17_234)).toBe('17,200 km')
  expect(formatDistance(152_000_000)).toBe('152 million km')
  expect(formatDistance(4.01e13)).toBe('4.24 light years')
})

test('speeds switch from km/s to times the speed of light', () => {
  expect(formatSpeed(0)).toBe('Not moving')
  expect(formatSpeed(7_890)).toBe('7,890 km/s')
  expect(formatSpeed(6e11)).toBe('2 million × the speed of light')
})
