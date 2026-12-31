import { expect, test } from 'vitest'
import { useDisplayStore } from '../src/scene/displayStore'

test('toggleConstellations hides and shows them', () => {
  const shown = useDisplayStore.getState().showConstellations
  useDisplayStore.getState().toggleConstellations()
  expect(useDisplayStore.getState().showConstellations).toBe(!shown)
  useDisplayStore.getState().toggleConstellations()
  expect(useDisplayStore.getState().showConstellations).toBe(shown)
})
