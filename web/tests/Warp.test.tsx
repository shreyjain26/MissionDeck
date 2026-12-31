import { create } from '@react-three/test-renderer'
import { expect, test, vi } from 'vitest'
import Warp from '../src/scene/Warp'
import { useShipStore } from '../src/ship/shipStore'

async function streaksVisible(warp: number, reducedMotion: boolean) {
  vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }))
  useShipStore.getState().live.warp = warp
  const renderer = await create(<Warp />)
  await renderer.advanceFrames(1, 0.016)
  return renderer.scene.children[0].instance.visible as boolean
}

test('streaks show only in warp, and never with reduced motion', async () => {
  expect(await streaksVisible(0, false)).toBe(false)
  expect(await streaksVisible(1, false)).toBe(true)
  expect(await streaksVisible(1, true)).toBe(false)
})
