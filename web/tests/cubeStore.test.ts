import { expect, test } from 'vitest'
import { useCubeStore } from '../src/scene/cubeStore'

test('toggleSpin stops and restarts the cube', () => {
  expect(useCubeStore.getState().spinning).toBe(true)

  useCubeStore.getState().toggleSpin()
  expect(useCubeStore.getState().spinning).toBe(false)

  useCubeStore.getState().toggleSpin()
  expect(useCubeStore.getState().spinning).toBe(true)
})
