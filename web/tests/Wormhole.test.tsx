import { create } from '@react-three/test-renderer'
import type { Mesh, ShaderMaterial } from 'three'
import { expect, test, vi } from 'vitest'
import Wormhole from '../src/scene/Wormhole'
import { useShipStore } from '../src/ship/shipStore'

async function draw(stage: number, reducedMotion = false) {
  vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }))
  useShipStore.getState().live.wormhole = stage
  const renderer = await create(<Wormhole />)
  await renderer.advanceFrames(1, 0.016)
  return renderer.scene.children[0].instance as Mesh
}

test('is only there during a wormhole trip', async () => {
  expect((await draw(0)).visible).toBe(false)
  const mesh = await draw(1.5)
  expect(mesh.visible).toBe(true)
  expect((mesh.material as ShaderMaterial).uniforms.uStage.value).toBe(1.5)
})

test('is calm for visitors who want less motion', async () => {
  const calm = async (reduced: boolean) =>
    ((await draw(1, reduced)).material as ShaderMaterial).uniforms.uCalm.value
  expect([await calm(false), await calm(true)]).toEqual([0, 1])
})
