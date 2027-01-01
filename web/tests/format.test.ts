import { expect, test } from 'vitest'
import { formatCountdown, formatDistance, formatMissionTime, formatSpeed } from '../src/cockpit/format'

test('distances switch from km to light years', () => {
  expect(formatDistance(17_234)).toBe('17,200 km')
  expect(formatDistance(152_000_000)).toBe('152 million km')
  expect(formatDistance(4.01e13)).toBe('4.24 light years')
})

test('speeds switch from km/s to times the speed of light', () => {
  expect(formatSpeed(0)).toBe('Not moving')
  expect(formatSpeed(7_890)).toBe('7,890 km/s')
  expect(formatSpeed(6e11)).toBe('2 million × light speed')
})

test('mission time counts hours past 100, and fills up minutes and seconds', () => {
  expect(formatMissionTime(102 * 3600 + 45 * 60 + 59)).toBe('102:45:59')
  expect(formatMissionTime(3 * 3600 + 4)).toBe('3:00:04')
})

test('the countdown has minutes and seconds', () => {
  expect([0, 9, 1_070].map(formatCountdown)).toEqual(['0:00', '0:09', '17:50'])
})
