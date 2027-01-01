import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { usePanelStore } from '../src/cockpit/panelStore'
import { useSoundStore } from '../src/cockpit/soundStore'
import { useDisplayStore } from '../src/scene/displayStore'
import { useStartup } from '../src/scene/startupStore'
import { releaseAll } from '../src/ship/input'
import { closeMission } from '../src/mission/player'
import { resetShip, useShipStore } from '../src/ship/shipStore'
import { setLoadedStars } from '../src/world/stars'

// Start every test with an empty page and a fresh store.
afterEach(() => {
  cleanup()
  useDisplayStore.setState(useDisplayStore.getInitialState())
  useStartup.setState(useStartup.getInitialState())
  useShipStore.setState(useShipStore.getInitialState())
  usePanelStore.setState(usePanelStore.getInitialState())
  useSoundStore.setState(useSoundStore.getInitialState())
  closeMission()
  resetShip()
  releaseAll()
  setLoadedStars(undefined)
})
