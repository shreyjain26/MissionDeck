import { expect, test } from 'vitest'
import { SITES } from '../src/world/sites'

test('has all six Apollo landings, on the side facing Earth', () => {
  expect(SITES.map((site) => site.mission)).toEqual(
    [11, 12, 14, 15, 16, 17].map((number) => `Apollo ${number}`),
  )
  for (const site of SITES) expect(Math.abs(site.lon)).toBeLessThan(90)
})
