import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { useDisplayStore } from '../src/scene/displayStore'
import { releaseAll } from '../src/ship/input'
import { resetShip, useShipStore } from '../src/ship/shipStore'
import { setLoadedStars } from '../src/world/stars'

// Start every test with an empty page and a fresh store.
afterEach(() => {
  cleanup()
  useDisplayStore.setState(useDisplayStore.getInitialState())
  useShipStore.setState(useShipStore.getInitialState())
  resetShip()
  releaseAll()
  setLoadedStars(undefined)
})
