import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { useDisplayStore } from '../src/scene/displayStore'
import { useShipStore } from '../src/ship/shipStore'

// Start every test with an empty page and a fresh store.
afterEach(() => {
  cleanup()
  useDisplayStore.setState(useDisplayStore.getInitialState())
  useShipStore.setState(useShipStore.getInitialState())
})
