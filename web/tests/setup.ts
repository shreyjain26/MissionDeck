import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { useCubeStore } from '../src/scene/cubeStore'

// Start every test with an empty page and a fresh store.
afterEach(() => {
  cleanup()
  useCubeStore.setState(useCubeStore.getInitialState())
})
