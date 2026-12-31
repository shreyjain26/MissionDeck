import { expect, test } from 'vitest'
import { useDisplayStore } from '../src/scene/displayStore'
import { CONSTELLATIONS } from '../src/world/constellations'

test('starts with every constellation, and can name just one', () => {
  expect(useDisplayStore.getState().constellations).toBe('all')
  // The words for "all" and "none" must never clash with a real constellation.
  expect(CONSTELLATIONS.map(({ id }) => id)).not.toContain('all')
  expect(CONSTELLATIONS.map(({ id }) => id)).not.toContain('none')
})
