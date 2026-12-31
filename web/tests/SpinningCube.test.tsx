import { create } from '@react-three/test-renderer'
import type { BoxGeometry, Mesh, MeshStandardMaterial } from 'three'
import { expect, test } from 'vitest'
import { useCubeStore } from '../src/scene/cubeStore'
import SpinningCube from '../src/scene/SpinningCube'

async function renderCube() {
  const renderer = await create(<SpinningCube size={2} color="#ff0000" />)
  const mesh = renderer.scene.children[0].instance as Mesh<BoxGeometry, MeshStandardMaterial>
  return { renderer, mesh }
}

test('uses the size and color props', async () => {
  const { mesh } = await renderCube()

  expect(mesh.geometry.parameters).toMatchObject({ width: 2, height: 2, depth: 2 })
  expect(mesh.material.color.getHexString()).toBe('ff0000')
})

test('turns the same amount per second at any frame rate', async () => {
  const slow = await renderCube()
  await slow.renderer.advanceFrames(30, 1 / 30)
  const fast = await renderCube()
  await fast.renderer.advanceFrames(120, 1 / 120)

  expect(slow.mesh.rotation.y).toBeCloseTo(0.6)
  expect(fast.mesh.rotation.y).toBeCloseTo(0.6)
})

test('stays still when spinning is off', async () => {
  const { renderer, mesh } = await renderCube()
  useCubeStore.getState().toggleSpin()
  await renderer.advanceFrames(10, 0.1)

  expect(mesh.rotation.y).toBe(0)
})
